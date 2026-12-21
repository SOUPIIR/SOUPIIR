'use strict';
const frame=$('#scene'),view=frame.getContext('2d',{alpha:false,willReadFrequently:true}),still=$('#still'),promptLine=$('#prompt');
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'),tapDevice=matchMedia('(pointer:coarse)');
const make=(w,h)=>{const a=document.createElement('canvas');a.getContext('2d',{willReadFrequently:true});a.width=w;a.height=h;return a};
const lines=['Here’s to more room to breathe.','More overdressing.','Less gravity.','More double takes.','Less small talk.','More night swimming.','More dancing on Tuesdays.','One more.','Happy 2027.'];
const alt=['2,027 figures form the year 2027. Move through them.','A figure walks into a headwind. Move up to lift the train.','Two giant wings carry a small figure. Move up to lift it.','An eye follows your pointer. Drag to move it.','Two profiles exchange a red breath. Move a finger to steer it.','A jellyfish pulses in the dark. Slide to steer it.','The cast dances. Slide left or right to turn the dancer.','A small figure balances the moon on a sigh. Move up to lift it.','The figures form the SOUPIIR signature.'];
const finale=lines.length-1;
let breathClock=0,cast=null,mode='ready',current=-1,loop=0,then=0,start=0,last=false,freeze=0,wind=null,dpr=1,w=0,h=0,queued=null;
let msgTimer=0,loaded=true,requestedByKeyboard=false,hot=0;
const track=score(),surface=$('#crowd');
let accelerator=null,slow=0,quality=1,token=0,pass=0;
const sceneLength=()=>current===0?4.97:3.13;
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
const openingLeft=$('#inhale span:first-child').textContent,openingRight=$('#inhale span:last-child').textContent;
const recovery=$('#recover'),settings=$('#settings'),help=$('#help');
let blocked=false,canRecover=false;
const finalPrompt=()=>$('#studio span').textContent==='Watch reel'?'Sigh to play the reel.':'Sigh to play the teaser.';
function helpText(){
 const ua=navigator.userAgent;
 const apple=/iPhone|iPad|iPod/.test(ua)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform);
 const mac=/Mac/.test(navigator.platform);
 const inApp=/Instagram|FBAN|FBAV|GSA\/|; wv\)|WhatsApp|Snapchat|LinkedIn/.test(ua)||window.top!==window||
  (apple&&!/Safari|CriOS|FxiOS|EdgiOS/.test(ua));
 let steps,system;
 if(inApp){
  steps='Open this link in '+(apple?'Safari':'your browser')+' from the app menu. Then choose Use mic and allow access.';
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
   if(!blocked||card.hidden||document.hidden||help.open||input.active||mode==='flight'){mic.stop();return}
   track.hush();input.listen(track.enable(),'',new MediaStream([mic]))
  };
  recovery.onerror=()=>{if(blocked&&!card.hidden&&!document.hidden)micHelp()};
  recovery.oncancel=()=>{if(blocked&&!card.hidden)note('Mic blocked.')}
 }catch{canRecover=false}
}
function labels(){
 const listening=card.dataset.mic==='on';
 const final=mode==='after'&&current===finale;
 card.toggleAttribute('data-finale',final);
 $('#sigh').hidden=final;$('#studio').hidden=!final;$('#reset').hidden=!final;
 const recover=blocked&&canRecover&&!listening&&mode!=='flight';
 recovery.hidden=!recover;$('#mic').hidden=recover;
 settings.hidden=!blocked||mode==='flight';
 card.toggleAttribute('data-recover',recover);
 $('#count').textContent=mode==='ready'?'2027':'0'+(current+1)+' / 0'+lines.length;

 const ready=loaded&&!queued&&mode==='ready';
 card.dataset.input=ready?(touchMode()?'touch':'mouse'):'';
 promptLine.textContent=!loaded?'Reload the card':queued?'One moment':mode==='ready'?action()+' anywhere':action()+' again';
 $('#sigh').setAttribute('aria-label',ready?action()+' to start manually':promptLine.textContent);
}
function note(text,delay=0){
 clearTimeout(msgTimer);$('#notice').hidden=!text;$('#message').textContent=text;
 if(delay)msgTimer=setTimeout(()=>note(''),delay)
}
const sources=$('#sources'),choice=$('#inputChoice');
let preferredMic='',meterLevel=0,lastMicHint='';
let headset=false;
function micPrompt(){return headset?'Sigh into your headset mic.':'Sigh towards the mic.'}
function offerDevices(available,activeId,label){
 if(!input.active)return;
 const wasPrompt=$('#message').textContent===micPrompt();
 headset=/headset|headphones?|airpods?|earbuds?|earphones?|casque|écouteurs|galaxy buds|freebuds|hands.free|bluetooth/i.test(label||'');
 if(wasPrompt)note(micPrompt(),3600);
 choice.replaceChildren();
 sources.hidden=available.length<2;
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
 const on=state!=='off';
 blocked=!on&&['denied','blocked','unsupported'].includes(reason);
 if(!on){meterLevel=0;clearPickup();sources.hidden=true;headset=false;choice.replaceChildren();lastMicHint='';if(reason)preferredMic=''}
 card.dataset.mic=on?'on':'off';
 $('#mic').setAttribute('aria-pressed',String(on));
 $('#mic').setAttribute('aria-label',on?'Turn microphone off':'Use microphone for repeated sighs');
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 $('#micLabel').textContent=!on?'Use mic':state==='request'?'Cancel':'Mic on';
 if(on){
  note(state==='request'?'Allow mic access. Nothing is recorded.':state==='prep'?'Getting ready…':current===finale?finalPrompt():micPrompt(),state==='listening'&&current!==finale?3600:0);
  if(state==='listening'){
   $('#inhale span:first-child').textContent='Sigh';$('#inhale span:last-child').textContent='now.'
  }
 }else{
  const browser=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)?'Safari':'your browser';
  const hints={
    idle:'Mic off after two minutes of inactivity.',
    denied:'Mic blocked.',
    suspended:'Audio paused. Tap Use mic to retry.',
    unsupported:'For the mic, open this link in '+browser+'.',
    blocked:'Mic restricted here.',
    missing:'No microphone found. '+action()+' to continue.',
    disconnected:'Mic disconnected. Select Use mic to reconnect.',
    busy:'Mic busy. Close other audio apps or '+action().toLowerCase()+'.',
    silent:'No mic signal. Check your input or '+action().toLowerCase()+'.',
    noanswer:'Mic access timed out. Try again or '+action().toLowerCase()+'.',
    unavailable:'Couldn’t start the mic. '+action()+' to continue.'
  };
  note(reason?hints[reason]||hints.unavailable:'',reason&&!blocked?7200:0);
  $('#inhale span:first-child').textContent=openingLeft;$('#inhale span:last-child').textContent=openingRight;
  if(mode==='after')$('#wish').textContent=lines[current]
 }
 labels()
}
// Catch a new exhale at the end of a cut without letting speaker
// playback advance the next one. Earlier air just drives the cloth and spin.
let pickup=null,pickupTimer=0;
function clearPickup(){clearTimeout(pickupTimer);pickup=null}
let puffAt=-1e3,previewing=false,hintAt=-1e4;
function puff(amount){
 if(mode!=='ready'||!cast||!w||!h||document.hidden||card.hidden)return;
 if(amount<.012||noMotion.matches){
  if(previewing){frame.style.visibility='hidden';still.hidden=false;previewing=false}
  return
 }
 const ms=performance.now();
 if(ms-puffAt<29)return;
 puffAt=ms;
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
   note(current===finale?'A little more air to play.':'A little more air.',2200)
  }
 },
 fire:value=>{
  if(queued||card.hidden||document.hidden)return false;
  if(mode==='flight'){
   if(performance.now()-start<sceneLength()*1000-390)return false;
   pickup=value;return true
  }
  begin(.5,requestedByKeyboard,value);return true
 }
});
frame.style.visibility='hidden';labels();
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
function finishFlight(){
  clearTimeout(failsafe);clearInterval(safetyClock);
  $('#wish').textContent=lines[current];phase('after');$('#status').textContent=current===6&&pass%2===0?'Two dancers turn in counterpoint. Slide to turn them.':alt[current];
  if(input.active&&current===finale)note(finalPrompt());
  if(pickup!==null)pickupTimer=setTimeout(()=>{
   if(input.active&&mode==='after'&&!card.hidden&&!document.hidden)begin(.5,false,pickup)
  },350);
  if(last)(current===finale?$('#studio'):$('#sigh')).focus({preventScroll:true})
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
   try{render(performance.now())}finally{if(mode==='flight')finishFlight()}
 },Math.max(100,sceneLength()*1000+315-elapsed));
}
function run(){if(mode!=='ready'&&!loop&&!document.hidden&&!card.hidden&&cast)loop=requestAnimationFrame(render)}
function render(ms){
 loop=0;if(mode==='ready'||!cast||card.hidden||document.hidden)return;
 const elapsed=(ms-start)*.001,dt=then?(ms-then)*.001:.016;
 const step=(mode==='flight'||wind||hot>.08) ? (accelerator ? .0155 : .029) : (current!==0&&current!==finale) ? .031 : .048;
 // Only throttle subsequent frames. A new scene must always draw immediately.
 if(then && dt<step){run();return}
 then=ms;
 const time=noMotion.matches?10:Math.max(0,elapsed);
 if(!noMotion.matches&&mode==='flight'&&time>.38&&dt>.057&&dt<.20)slow++;
 else slow=Math.max(0,slow-.4);
 if(slow>=7&&quality>.68&&Math.max(w,h)>1024){quality*=.817;slow=0;viewport()}
 if(mode==='flight')card.classList.toggle('dark',cast.isDark(time));
 if(time>sceneLength()&&mode==='flight')finishFlight();
 if(wind&&ms>wind.until)wind=null;
 const gpu=cast.shot(view,w,h,(ms-breathClock)*.001,time,wind,Math.min(.075,dt),noMotion.matches);
 if(surface.hidden===gpu)surface.hidden=!gpu;
 if(frame.style.visibility==='hidden'){frame.style.visibility='visible';still.hidden=true}
 if(!noMotion.matches)run()
}
function begin(x=.5,keyboard=false,force=null){
 if(card.hidden||document.hidden||queued||help.open)return;
 // One deliberate tap is one cut, even while the preceding scene is moving.
 if(mode==='flight'&&(force!==null||performance.now()-start<300))return;
 clearPickup();if(input.requesting)input.close();
 note('');
 if(!loaded){location.reload();return}
 if(!cast){track.enable();queued={x,keyboard,force};labels();return}
 if(current===5&&!moves.length){
  if(queued)return;
  const wait=++token;queued={x,keyboard,force};labels();
  prepareMoves().then(()=>{if(token===wait&&!card.hidden){queued=null;begin(x,keyboard,force)}})
    .catch(()=>{if(wait===token){queued=null;labels();note('Couldn’t load the dance. Try again.',4400)}});
  return
 }
 if(current===finale){play();return}
 const actual=force!==null;
 const power=actual?Math.max(.09,force):Math.min(.9,.43+Math.abs(x-.5)*.8+Math.random()*.17);
 last=keyboard;wind=null;current++;if(current===0)pass++;
 if(current===2||current===3)prepareMoves().catch(()=>{});
 previewing=false;track.warm(current===finale?0:current+1);
 cast.startScene(current,x,power);phase('flight');start=performance.now();then=0;
 $('#status').textContent='';guard();run();try{if(input.active&&noMotion.matches)track.hush();else track.sound(current,power,actual||input.active)}catch{track.hush()}
}
$('#mic').onclick=e=>{
 if(input.active){input.close();return}
 if(mode==='flight')return;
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
$('#sound').onclick=()=>{
 const audible=track.toggle();$('#sound').setAttribute('aria-pressed',String(audible));$('#sound span').textContent=audible?'Sound on':'Sound off'
};
window.addEventListener('keydown',e=>{
 if(card.hidden||help.open)return;
 if(e.key==='Escape'){if(input.active){input.close();return}if(mode!=='ready')resetScene();return}
 if((e.key===' '||e.key==='Enter')&&!e.target.closest?.(controls)&&!e.repeat){e.preventDefault();begin(.5,true)}
});
function resetScene(){
 clearPickup();note('');token++;previewing=false;surface.hidden=true;clearTimeout(failsafe);clearInterval(safetyClock);current=-1;queued=null;phase('ready');card.classList.remove('dark');
 frame.style.visibility='hidden';still.hidden=false;breathClock=performance.now();wind=null;track.hush();$('#status').textContent=''
}
function release(){if(help.open)help.close();token++;clearTimeout(failsafe);clearInterval(safetyClock);input.close();cancelAnimationFrame(loop);loop=0;track.hush();queued=null;cast?.releasePoint();labels()}
function restoreCard(){resetScene();viewport()}
window.addEventListener('resize',viewport);
window.addEventListener('pagehide',release);
window.addEventListener('pageshow',run);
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
  queued=null;loaded=false;labels();input.close();$('#mic').disabled=true;
  $('#status').textContent='Could not load the scene. The showreel is still available.'
 }
}
prepare();
