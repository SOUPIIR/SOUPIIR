'use strict';
const frame=$('#scene'),view=frame.getContext('2d',{alpha:false,willReadFrequently:true}),still=$('#still'),promptLine=$('#prompt');
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'),tapDevice=matchMedia('(pointer:coarse)');
const make=(w,h)=>{const a=document.createElement('canvas');a.getContext('2d',{willReadFrequently:true});a.width=w;a.height=h;return a};
// The first breath commits the whole sequence. No further input required.
const resolveYear=2.36, crossing=3.36;
let breathClock=0,cast=null,mode='ready',loop=0,then=0,start=0,last=false,freeze=0,wind=null,dpr=1,w=0,h=0,queued=null;
let msgTimer=0,loaded=true,requestedByKeyboard=false,hot=0;
const track=score(),surface=$('#crowd');
let accelerator=null,slow=0,quality=1;
const sceneLength=()=>noMotion.matches?1.12:crossing;
function runOriginal(){
 accelerator=null;surface.hidden=true;cast?.useBatch(null);then=0;run()
}
function tryAccelerator(sheet){
 if(noMotion.matches)return;
 try{
  accelerator=swarm(surface,sheet,runOriginal);
  if(accelerator)cast.useBatch(accelerator)
 }catch{runOriginal()}
}
const touchMode=()=>tapDevice.matches||navigator.maxTouchPoints&&innerWidth<960;
const action=()=>touchMode()?'Tap':'Click';
const now=()=>performance.now()*.001;
const clock=$('#count'),slot=$('.digits'),lift=$('.lift');
let clockTimer=0;
function midnight(){
 clearTimeout(clockTimer);
 $('#year').setAttribute('aria-label','2026');
 clock.textContent=noMotion.matches?'23:59:60':'23:59:59';
 if(!noMotion.matches)clockTimer=setTimeout(()=>{if(mode==='ready')clock.textContent='23:59:60'},930)
}
const recovery=$('#recover'),settings=$('#settings'),help=$('#help');
let blocked=false,canRecover=false;
function helpText(){
 const ua=navigator.userAgent;
 const apple=/iPhone|iPad|iPod/.test(ua)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform);
 const mac=/Mac/.test(navigator.platform);
 const inApp=/Instagram|FBAN|FBAV|GSA\/|; wv\)|WhatsApp|Snapchat|LinkedIn/.test(ua)||window.top!==window||
  (apple&&!/Safari|CriOS|FxiOS|EdgiOS/.test(ua));
 let steps,system;
 if(inApp){
  steps='Open this link in '+(apple?'Safari':'your browser')+' from the app menu. Then choose Enable mic and allow access.';
 }else if(apple){
  steps=/CriOS|FxiOS|EdgiOS/.test(ua)?'In Settings, open Apps and choose your browser. Turn on Microphone, then come back and try again.':'In Safari, open the page menu beside the address. Choose Website Settings, then Microphone and Allow.';
 }else if(/Android/.test(ua)){
  steps='Tap the icon beside the website address. Open Permissions and allow Microphone.';
  system='If needed, allow microphone access for your browser in Android app permissions.';
 }else if(/Firefox/.test(ua)){
  steps='Click the permissions icon in the address bar. Remove the microphone block with ×, then try again and choose Allow.';
 }else if(/Safari/.test(ua)&&!/Chrome|Chromium|Edg/.test(ua)){
  steps='In Safari settings, go to Websites, then Microphone. Set soupiir.com to Allow.';
 }else{
  steps='Click the site controls icon to the left of the address. Allow Microphone for soupiir.com. Reload if asked, then try again.';
 }
 if(!inApp&&!apple&&mac)system='Still blocked? In System Settings, open Privacy & Security, then Microphone. Allow your browser.';
 if(!inApp&&/Win/.test(navigator.platform))system='Still blocked? In Windows Settings, check microphone access for desktop apps under Privacy.';
 $('#steps').textContent=steps;$('#systemHelp').hidden=!system;$('#systemHelp').textContent=system||''
}
function micHelp(){
 if(card.hidden||help.open)return;
 helpText();help.showModal()
}
settings.onclick=micHelp;
help.onclick=e=>{if(e.target===help)help.close()};
$('#retry').onclick=()=>{help.close();preferredMic='';track.hush();input.listen(track.enable())};
// Use the browser's own mic-only recovery prompt where available.
// No camera access. A late track is stopped if the user moved on.
if('HTMLMicrophoneElement' in window&&'ontrack' in recovery){
 try{
  recovery.setConstraints({echoCancellation:{ideal:false},noiseSuppression:{ideal:false},autoGainControl:{ideal:false},channelCount:{ideal:1}});
  canRecover=true;
  recovery.ontrack=()=>{
   const mic=recovery.track;
   if(!mic||mic.kind!=='audio'||mic.readyState==='ended'){mic?.stop();micHelp();return}
   if(!blocked||card.hidden||document.hidden||help.open||input.active||mode!=='ready'){mic.stop();return}
   track.hush();input.listen(track.enable(),'',new MediaStream([mic]))
  };
  recovery.onerror=()=>{if(blocked&&!card.hidden&&!document.hidden)micHelp()};
  recovery.oncancel=()=>{if(blocked&&!card.hidden)note('Mic blocked.')}
 }catch{canRecover=false}
}
function labels(){
 const ready=mode==='ready',final=mode==='after';
 card.toggleAttribute('data-finale',final);
 $('#sigh').hidden=final;$('#studio').hidden=!final;$('#reset').hidden=!final;
 const recover=blocked&&canRecover&&!input.active&&ready;
 recovery.hidden=!recover;$('#mic').hidden=recover||final;
 settings.hidden=!blocked||!ready;guide();
 card.toggleAttribute('data-recover',recover);
 card.dataset.input=ready?(touchMode()?'touch':'mouse'):'';
 promptLine.textContent=!loaded?'Reload the card':queued?'One moment':'or '+action().toLowerCase()+' anywhere';
 $('#sigh').setAttribute('aria-label',loaded&&!queued?'Enter 2027 without a microphone':promptLine.textContent)
}
function note(text,delay=0){
 clearTimeout(msgTimer);$('#notice').hidden=!text;$('#message').textContent=text;guide();
 if(delay)msgTimer=setTimeout(()=>note(''),delay)
}
const sources=$('#sources'),choice=$('#inputChoice');
let preferredMic='',meterLevel=0,lastMicHint='';
let headset=false;
function micPrompt(){return headset?'Headset mic on.':''}
function guide(){
 card.toggleAttribute('data-hint',!$('#notice').hidden||!sources.hidden||!settings.hidden)
}
function offerDevices(available,activeId,label){
 if(!input.active)return;
 const wasPrompt=$('#message').textContent===micPrompt()||(!$('#message').textContent&&card.dataset.mic==='on');
 headset=/headset|headphones?|airpods?|earbuds?|earphones?|casque|écouteurs|galaxy buds|freebuds|hands.free|bluetooth/i.test(label||'');
 if(wasPrompt&&card.dataset.micState==='listening')note(micPrompt(),3200);
 choice.replaceChildren();
 sources.hidden=available.length<2;guide();
 if(sources.hidden)return;
 const index=available.findIndex(d=>d.deviceId===activeId);
 if(index<0)choice.add(new Option('System default',''));
 available.forEach((d,i)=>choice.add(new Option(d.label||'Microphone '+(i+1),d.deviceId)));
 choice.value=index>=0?activeId:'';
}
choice.onchange=()=>{
 const id=choice.value;
 input.close();preferredMic=id;track.hush();input.listen(track.enable(),id)
};
function micState(state,reason){
 const on=state!=='off',live=state==='listening';
 card.dataset.micState=state;
 blocked=!on&&['denied','blocked','unsupported'].includes(reason);
 if(!on){hot=0;cast?.exhale(0);meterLevel=0;$('#meter').style.removeProperty('--level');sources.hidden=true;headset=false;choice.replaceChildren();lastMicHint='';if(reason)preferredMic=''}
 card.dataset.mic=live?'on':'off';
 $('#mic').setAttribute('aria-pressed',String(live));
 $('#mic').setAttribute('aria-label',live?'Mic on. Turn microphone off':on?'Cancel mic activation':'Enable mic for one sigh');
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 $('#micLabel').textContent=live?'Mic on':on?'Cancel':'Enable mic';
 $('#cue').textContent=live?'Just one sigh.':'A sigh should do it.';
 if(on){
  note(state==='request'?'Allow mic access. Nothing is recorded.':live?micPrompt():'',live?3200:0);
 }else{
  const browser=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)?'Safari':'your browser';
  const hints={
    idle:'Mic off after two minutes of inactivity.',
    denied:'Mic blocked. '+action()+' anywhere.',
    suspended:'Audio paused. Tap Enable mic to retry.',
    unsupported:'For the mic, open this link in '+browser+'.',
    blocked:'Mic unavailable. '+action()+' anywhere.',
    missing:'No microphone found. '+action()+' to continue.',
    disconnected:'Mic disconnected. Select Enable mic to reconnect.',
    busy:'Mic busy. Close other audio apps or '+action().toLowerCase()+'.',
    silent:'No mic signal. Check your input or '+action().toLowerCase()+'.',
    noanswer:'Mic access timed out. Try again or '+action().toLowerCase()+'.',
    unavailable:'Couldn’t start the mic. '+action()+' to continue.'
  };
  note(reason?hints[reason]||hints.unavailable:'',reason&&!blocked?7200:0);
 }
 labels()
}
let puffAt=-1e3,previewing=false,hintAt=-1e4;
function puff(amount){
 if(mode!=='ready'||!cast||!w||!h||document.hidden||card.hidden)return;
 if(amount<.012||noMotion.matches){
  lift.style.removeProperty('transform');
  if(previewing){frame.style.visibility='hidden';still.hidden=false;previewing=false}
  return
 }
 const ms=performance.now();
 if(ms-puffAt<29)return;
 puffAt=ms;
 lift.style.transform='translateY('+(-Math.min(.33,amount*.45)*100)+'%)';
 cast.prelude(view,w,h,(ms-breathClock)*.001,amount);
 frame.style.visibility='visible';still.hidden=true;previewing=true
}
const input=microphone({
 state:micState,
 devices:offerDevices,
 signal:present=>{
  if(!present){
   lastMicHint=headset?(sources.hidden?'Headset silent. Check mute.':'Headset silent. Try the built-in mic.'):sources.hidden?'No signal. Check your mic input.':'No signal. Try another mic.';
   note(lastMicHint)
  }else if(lastMicHint&&$('#message').textContent===lastMicHint)note('')
 },
 meter:(level,signal=0)=>{
  hot=input.active?hot*.735+level*.265:0;
  if(hot<.003)hot=0;
  cast?.exhale(hot);
  puff(hot);
  meterLevel=input.active?Math.max(signal,meterLevel*.76):0;
  $('#meter').style.setProperty('--level',meterLevel.toFixed(3));
 },
 nudge:()=>{
  const t=performance.now();
  if(mode!=='flight'&&t-hintAt>4400){
   hintAt=t;
   note('A little more air.',1800)
  }
 },
 fire:value=>{
  if(queued||mode!=='ready'||card.hidden||document.hidden||help.open)return false;
  begin(.5,requestedByKeyboard,value);return true
 }
});
frame.style.visibility='hidden';labels();midnight();
function phase(next){card.dataset.phase=mode=next;$('#out').hidden=mode!=='after';labels()}
function viewport(){
 if(card.hidden||!cast)return;
 const cap=accelerator?1980:1570;
 dpr=Math.max(.56,quality*Math.min(devicePixelRatio||1,2.2,cap/Math.max(card.clientWidth,card.clientHeight)));
 if(w===Math.round(card.clientWidth*dpr)&&h===Math.round(card.clientHeight*dpr)){then=0;run();return}
 w=frame.width=Math.round(card.clientWidth*dpr);h=frame.height=Math.round(card.clientHeight*dpr);
 wind=null;labels();then=0;run()
}
let failsafe=0,safetyClock=0;
function reveal(){
 if(card.hasAttribute('data-wish'))return;
 clock.textContent='00:00:00';$('#year').setAttribute('aria-label','2027');
 $('#wish').textContent='Happy New Year.';$('#out').hidden=false;
 $('#status').textContent='Happy 2027.';
 card.setAttribute('data-wish','')
}
function enterMovie(){
 if(mode!=='flight'||card.hidden||document.hidden)return;
 clearTimeout(failsafe);clearInterval(safetyClock);
 // The player can be late, but closing it must never replay the crossing.
 reveal();
 if(FILM.src)play();
 else reviewReady.then(()=>{if(mode==='flight'&&!card.hidden&&!document.hidden)play()})
}
function finishFlight(){
 clearTimeout(failsafe);clearInterval(safetyClock);
 reveal();phase('after');
 $('#status').textContent='Happy 2027. Move through the figures or watch the reel.';
 if(last)$('#studio').focus({preventScroll:true})
}
function guard(){
 clearTimeout(failsafe);clearInterval(safetyClock);
 if(mode!=='flight'||document.hidden||card.hidden)return;
 const elapsed=performance.now()-start;
 // Only refresh stalled, visible transitions. Keep the rest on the audio beat.
 safetyClock=setInterval(()=>{
  if(card.hidden||document.hidden||mode!=='flight')return;
  const t=performance.now();
  if(t-Math.max(start,then)>110){
   cancelAnimationFrame(loop);loop=0;render(t)
  }
 },70);
 failsafe=setTimeout(()=>{
   if(mode!=='flight'||document.hidden||card.hidden)return;
   cancelAnimationFrame(loop);loop=0;then=0;
   try{render(performance.now())}finally{if(mode==='flight')enterMovie()}
 },Math.max(100,sceneLength()*1000+120-elapsed));
}
function run(){if(mode!=='ready'&&!loop&&!document.hidden&&!card.hidden&&cast)loop=requestAnimationFrame(render)}
function render(ms){
 loop=0;if(mode==='ready'||!cast||card.hidden||document.hidden)return;
 const elapsed=(ms-start)*.001,dt=then?(ms-then)*.001:.016;
 const step=(mode==='flight'||wind||hot>.08) ? (accelerator ? .0155 : .029) : .048;
 // Only throttle subsequent frames. A new scene must always draw immediately.
 if(then && dt<step){run();return}
 then=ms;
 // Hold the final tableau just long enough to read the wish.
 const real=Math.max(0,elapsed);
 const time=noMotion.matches?10:real*1.22+Math.max(0,real-.81)*1.57;
 if(mode==='flight'&&real>.31&&clock.textContent!=='00:00:00'){
  clock.textContent='00:00:00';$('#year').setAttribute('aria-label','2027')
 }
 if(mode==='flight'&&(real>=resolveYear||noMotion.matches))reveal();
 if(!noMotion.matches&&mode==='flight'&&time>.38&&dt>.057&&dt<.20)slow++;
 else slow=Math.max(0,slow-.4);
 if(slow>=7&&quality>.68&&Math.max(w,h)>1024){quality*=.817;slow=0;viewport()}
 if(mode==='flight'&&real>=sceneLength()){enterMovie();return}
 if(wind&&ms>wind.until)wind=null;
 const gpu=cast.shot(view,w,h,(ms-breathClock)*.001,time,wind,Math.min(.075,dt),noMotion.matches);
 if(surface.hidden===gpu)surface.hidden=!gpu;
 if(frame.style.visibility==='hidden'){frame.style.visibility='visible';still.hidden=true}
 if(!noMotion.matches||mode==='flight')run()
}
function begin(x=.5,keyboard=false,force=null){
 if(card.hidden||document.hidden||queued||help.open)return;
 if(mode==='after'){play();return}
 if(mode==='flight')return;
 if(!loaded){location.reload();return}
 if(!cast){
  track.enable();queued={x,keyboard,force};
  if(input.active)input.close();
  labels();return
 }
 // Stop the microphone before starting the score.
 const actual=force!==null;
 const power=actual?Math.max(.09,force):Math.min(.9,.43+Math.abs(x-.5)*.8+Math.random()*.17);
 last=keyboard;wind=null;previewing=false;
 const turn=slot.getBoundingClientRect(),box=$('.reel').getBoundingClientRect();
 const offset=box.height?(turn.top-box.top)/box.height:0;
 if(input.active)input.close();
 blocked=false;note('');clearTimeout(clockTimer);
 lift.style.removeProperty('transform');
 cast.startScene(0,x,power);phase('flight');start=performance.now();then=0;
 primeMovie();
 if(!noMotion.matches&&slot.animate){
  slot.animate([{transform:'translateY('+Math.min(0,offset*50)+'%)'},{transform:'translateY(-50%)'}],{duration:330,easing:'cubic-bezier(.16,.76,.35,1)'})
 }
 $('#status').textContent='';guard();run();
 try{track.sound(0,power,actual,sceneLength())}catch{track.hush()}
}
$('#mic').onclick=e=>{
 if(input.active){input.close();return}
 if(mode!=='ready'||queued)return;
 if(blocked){micHelp();return}
 requestedByKeyboard=e.detail===0;
 track.hush();input.listen(track.enable(),preferredMic)
};
$('#reset').onclick=e=>{resetScene();if(!e.detail)$('#sigh').focus({preventScroll:true})};
$('#sigh').onclick=e=>begin(e.detail?e.clientX/innerWidth:.5,e.detail===0);
// A drag still steers the artwork. A short press anywhere advances it.
let gesture=null;
const controls='button,a,select,label,input,microphone';
card.addEventListener('pointerdown',e=>{
 if(!e.isPrimary){if(gesture)gesture.dragged=true;return}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:!!e.target.closest(controls)}
},{capture:true,passive:true});
function measureTravel(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>11)gesture.dragged=true
}
for(const ev of ['pointermove','pointerup'])card.addEventListener(ev,measureTravel,{capture:true,passive:true});
card.addEventListener('pointercancel',()=>{gesture=null});
card.addEventListener('click',e=>{
 const drag=gesture?.dragged;gesture=null;
 if(e.defaultPrevented||e.target.closest(controls)||drag&&e.detail)return;
 begin(e.clientX/innerWidth)
});
function stir(e){
 if(mode!=='after'||noMotion.matches||e.target!==frame)return;
 const press=e.buttons!==0,box=frame.getBoundingClientRect();
 const x=e.clientX-box.left,y=e.clientY-box.top;
 if(e.type==='pointerdown'){try{frame.setPointerCapture(e.pointerId)}catch{}}
 wind={x:x*dpr,y:y*dpr,until:performance.now()+(press?360:190),force:press?1.52:1};
 cast.touch(x/box.width,y/box.height,press,now()-breathClock*.001,e.type==='pointerdown'?'down':'move',box.width/box.height);run()
}
for(const ev of ['pointermove','pointerdown'])frame.addEventListener(ev,stir);
for(const ev of ['pointerup','pointerleave','pointercancel','lostpointercapture'])frame.addEventListener(ev,()=>{cast?.releasePoint();if(wind)wind.until=performance.now()+155});
$('#dismiss').onclick=()=>{help.close();begin()};
$('#sound').onclick=()=>{
 const audible=track.toggle();$('#sound').setAttribute('aria-pressed',String(audible));$('#sound span').textContent=audible?'Sound on':'Sound off'
};
window.addEventListener('keydown',e=>{
 if(card.hidden||help.open)return;
 if(e.key==='Escape'){if(input.active)input.close();return}
 if((e.key===' '||e.key==='Enter')&&!e.target.closest?.(controls)&&!e.repeat){e.preventDefault();begin(.5,true)}
});
function resetScene(){
 if(input.active)input.close();
 note('');previewing=false;surface.hidden=true;clearTimeout(failsafe);clearInterval(safetyClock);
 queued=null;card.removeAttribute('data-wish');phase('ready');midnight();
 frame.style.visibility='hidden';still.hidden=false;breathClock=performance.now();wind=null;track.hush();$('#status').textContent=''
}
function release(){if(help.open)help.close();clearTimeout(failsafe);clearInterval(safetyClock);input.close();cancelAnimationFrame(loop);loop=0;track.hush();queued=null;cast?.releasePoint();labels()}
function restoreCard(){
 if(mode==='ready')resetScene();
 else{finishFlight();then=0;start=performance.now()-6000;run()}
 viewport()
}
window.addEventListener('resize',viewport);
window.addEventListener('pagehide',release);
window.addEventListener('pageshow',()=>{run();guard()});
window.addEventListener('blur',()=>{if(card.dataset.mic==='on'&&document.hidden)input.close()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){freeze=performance.now();release()}
 else if(!card.hidden){if(freeze&&mode!=='ready')start+=performance.now()-freeze;freeze=0;viewport();guard()}
});
noMotion.addEventListener?.('change',viewport);
async function prepare(){
 try{
  breathClock=performance.now();const sheet=new Image();sheet.src='media/air.webp';
  await Promise.all([still.decode(),sheet.decode()]);
  const created=company(still,sheet,make);cast=created;viewport();
  tryAccelerator(sheet);
  if(!accelerator)await created.cacheArt();
  viewport();
  if(queued&&!card.hidden&&!document.hidden){const {x,keyboard,force}=queued;queued=null;begin(x,keyboard,force)}
 }catch(e){
  const committed=!!queued;
  queued=null;loaded=false;labels();input.close();$('#mic').disabled=true;
  if(committed&&!card.hidden&&!document.hidden)reviewReady.then(play);
  $('#status').textContent='Could not load the scene. The showreel is still available.'
 }
}
prepare();
