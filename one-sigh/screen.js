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
const sceneLength=()=>game?2.36:noMotion.matches?1.12:crossing;
let game=false,scene=0,pendingAir=null,gameToken=0;
const more=$('#more'),encore=$('#encore');
const lines=['Here’s to more room to breathe.','More overdressing.','Less gravity.','More double takes.','Less small talk.','More night swimming.','More dancing on Tuesdays.','One more.','Happy 2027.'];
const alt=['2,027 figures form the year 2027. Move through them.','A figure walks into a headwind. Move up to lift the train.','Two giant wings carry a small figure. Move up to lift it.','An eye follows your pointer. Drag to move it.','Two profiles exchange a red breath. Move a finger to steer it.','A jellyfish pulses in the dark. Slide to steer it.','The cast dances. Slide left or right to turn the dancer.','A small figure balances the moon on a sigh. Move up to lift it.','The figures form the SOUPIIR signature.'];
const canListen=()=>mode==='ready'||game;
const moveHint=$('#moveHint'),cue=$('#cue'),micButton=$('#mic');
const motions=['scatter the figures','lift the train','raise the wings','guide the eye','bend the breath','steer the jellyfish','turn the dancer','lift the moon','scatter the letters'];
let hintTimer=0,sceneDirection=1,sceneChanged=false;
let pressureTrail=[0,0,0,0],roll=null,cueAction=null,countAction=null;
const bars=[...document.querySelectorAll('#meter i')];
function say(line){
 if(cue.textContent===line)return;
 cue.textContent=line;
 cueAction?.cancel();
 if(!noMotion.matches&&!card.hidden&&!game&&mode==='ready'&&cue.animate)
   cueAction=cue.animate([{transform:'translateY(-42%)',opacity:.36},{transform:'translateY(-50%)',opacity:1}],{duration:192,easing:'cubic-bezier(.18,.72,.25,1)'})
}
function writeCount(s,direction=0){
 if(clock.textContent===s)return;
 clock.textContent=s;
 countAction?.cancel();
 if(direction&&!noMotion.matches&&!card.hidden&&clock.animate)
   countAction=clock.animate([{transform:game?'translateX('+direction*8+'px)':'translateY(4px)',opacity:.52},{transform:'none',opacity:1}],{duration:175,easing:'cubic-bezier(.16,.76,.23,1)'})
}
function clearMove(){
 clearTimeout(hintTimer);moveHint.classList.remove('show')
}
function teachMove(){
 clearMove();
 if(!game||noMotion.matches||card.hidden)return;
 moveHint.textContent=(touchMode()?'Drag':'Move')+' to '+motions[scene]+'.';
 if(micButton===document.activeElement&&input.active&&scene===0)return;
 moveHint.classList.add('show');
 hintTimer=setTimeout(clearMove,3600)
}
const wantsGame=new URLSearchParams(location.search).get('more')==='1';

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
 if(!noMotion.matches)clockTimer=setTimeout(()=>{if(mode==='ready')writeCount('23:59:60',1)},930)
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
   if(!blocked||card.hidden||document.hidden||help.open||input.active||!canListen()){mic.stop();return}
   track.hush();input.listen(track.enable(),'',new MediaStream([mic]))
  };
  recovery.onerror=()=>{if(blocked&&!card.hidden&&!document.hidden)micHelp()};
  recovery.oncancel=()=>{if(blocked&&!card.hidden)note('Mic blocked.')}
 }catch{canRecover=false}
}
function labels(){
 const ready=canListen(),final=!game&&mode==='after';
 if(game)writeCount('0'+(scene+1)+' / 09',sceneDirection);
 more.firstElementChild.textContent=game?'Back to card':'Play the game';
 more.setAttribute('aria-label',game?'Back to card':'Play the game');
 if(!input.active)$('#mic').setAttribute('aria-label',game?'Enable mic to play with your breath':'Enable mic for one sigh');
 card.toggleAttribute('data-finale',final);
 $('#sigh').hidden=final;$('#studio').hidden=!final;$('#reset').hidden=!final;
 const recover=blocked&&canRecover&&!input.active&&ready;
 recovery.hidden=!recover;$('#mic').hidden=recover||final;
 settings.hidden=!blocked||!ready;guide();
 card.toggleAttribute('data-recover',recover);
 card.dataset.input=ready?(touchMode()?'touch':'mouse'):'';
 promptLine.textContent=!loaded?'Reload the card':queued?'One moment':game?'Next scene':'or '+action().toLowerCase()+(innerHeight<=550&&innerWidth<=725&&innerWidth>innerHeight?'':' anywhere');
 $('#sigh').setAttribute('aria-label',loaded&&!queued?(game?'Next scene':'Enter 2027 without a microphone'):promptLine.textContent)
}
function note(text,delay=0){
 clearTimeout(msgTimer);$('#notice').hidden=!text;$('#message').textContent=text;guide();
 if(delay)msgTimer=setTimeout(()=>note(''),delay)
}
const sources=$('#sources'),choice=$('#inputChoice');
let preferredMic='',meterLevel=0,lastMicHint='';
let headset=false;
function micPrompt(){return headset?'Headset mic on.':game?'Sigh to change the scene.':''}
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
 if(on){snapBack(false);stopDemo();clearMove()}
 if(!on){pressureTrail.fill(0);for(const b of bars)b.style.removeProperty('transform');pendingAir=null;hot=0;cast?.exhale(0);meterLevel=0;$('#meter').style.removeProperty('--level');sources.hidden=true;headset=false;choice.replaceChildren();lastMicHint='';if(reason)preferredMic=''}
 card.dataset.mic=live?'on':'off';
 $('#mic').setAttribute('aria-pressed',String(live));
 $('#mic').setAttribute('aria-label',live?'Mic on. Turn microphone off':on?'Cancel mic activation':'Enable mic for one sigh');
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 $('#micLabel').textContent=live?'Mic on':on?'Cancel':'Enable mic';
 say(live?'Breathe out gently.':'One sigh to go.');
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
 if(mode!=='ready'||!cast||!w||!h||document.hidden||card.hidden||pull)return;
 if(amount<.012||noMotion.matches){
  lift.style.removeProperty('transform');
  if(previewing){frame.style.visibility='hidden';still.hidden=false;previewing=false}
  return
 }
 const ms=performance.now();
 if(ms-puffAt<15)return;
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
  hot=input.active?mix(hot,level,level>hot?.49:.23):0;
  if(hot<.003)hot=0;
  cast?.exhale(hot);
  puff(hot);
  meterLevel=input.active?Math.max(signal,meterLevel*.76):0;
  if(input.active&&!noMotion.matches){
   pressureTrail.pop();pressureTrail.unshift(meterLevel);
   for(let i=0;i<bars.length;i++){
    const j=Math.abs(i-3);
    const v=.15+(3-j)*.045+pressureTrail[j]*(1.03-.185*j);
    bars[i].style.transform='scaleY('+v.toFixed(3)+')'
   }
  }
 },
 nudge:()=>{
  const t=performance.now();
  if(mode!=='flight'&&t-hintAt>4400){
   hintAt=t;
   note('Try closer to the mic.',2000)
  }
 },
 fire:value=>{
  if(queued||card.hidden||document.hidden||help.open)return false;
  if(game){
   if(mode==='flight'){
    if(performance.now()-start<sceneLength()*1000-550)return false;
    pendingAir=value;return true
   }
   nextScene(.5,requestedByKeyboard,value);return true
  }
  if(mode!=='ready')return false;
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
function gameCaption(){
 $('#wish').textContent=lines[scene];$('#status').textContent=alt[scene]
}
function landGame(){
 clearTimeout(failsafe);clearInterval(safetyClock);
 gameCaption();phase('after');
 if(sceneChanged&&!wind)teachMove();
 sceneChanged=false;
 if(last)$('#sigh').focus({preventScroll:true});
 if(pendingAir!==null){
  const air=pendingAir,token=gameToken;pendingAir=null;
  setTimeout(()=>{if(game&&token===gameToken&&mode==='after'&&input.active&&!card.hidden&&!document.hidden)nextScene(.5,false,air)},220)
 }
}
function nextScene(x=.5,keyboard=false,force=null,dir=1){
 if(!game||card.hidden||document.hidden||queued||help.open)return;
 if(mode==='flight'&&force!==null)return;
 if(input.requesting)input.close();
 const target=(scene+dir+lines.length)%lines.length;
 if((target===6||target===8)&&!moves.length){
  const token=++gameToken;queued={x,keyboard,force};labels();
  prepareMoves().then(()=>{
   if(token!==gameToken||!game)return;
   queued=null;nextScene(x,keyboard,force,dir)
  }).catch(()=>{
   if(token!==gameToken||!game)return;
   queued=null;scene=target;nextScene(x,keyboard,force,dir)
  });
  return
 }
 gameToken++;pendingAir=null;last=keyboard;wind=null;note('');clearMove();sceneChanged=true;sceneDirection=dir;
 scene=target;track.warm((scene+1)%lines.length);
 const power=force===null?.55:Math.max(.13,force);
 cast.startScene(scene,x,power,0,scene===0);phase('flight');start=performance.now();then=0;guard();run();
 try{if(input.active&&noMotion.matches)track.hush();else track.sound(scene,power,input.active,sceneLength())}catch{track.hush()}
}
function toggleGame(e){
 if(!cast||!loaded)return;
 stopDemo();release();clearTimeout(clockTimer);
 sceneChanged=false;sceneDirection=1;game=!game;$('#return').textContent=game?'Back to game':'Back to the card';scene=0;wind=null;pendingAir=null;previewing=false;
 card.classList.remove('dark');card.toggleAttribute('data-game',game);
 card.removeAttribute('data-wish');lift.style.removeProperty('transform');
 card.hidden=false;end.hidden=true;
 document.documentElement.classList.remove('screening');theme.content=paperColor;
 if(!game){for(const c of [frame,surface])c.getAnimations?.().forEach(a=>a.cancel());resetScene();viewport();if(!e?.detail)more.focus({preventScroll:true});return}
 // Enter at the completed year, so the first extra sigh gets a new scene.
 track.warm(1);prepareMoves().catch(()=>{});
 cast.startScene(0,.5,.5);start=performance.now()-6000;then=0;last=false;
 gameCaption();phase('after');viewport();run();teachMove();
 // Open in the artwork. Every control stays live during the approach.
 if(!noMotion.matches&&card.animate){
   for(const c of [frame,surface]){
    c.getAnimations?.().forEach(a=>a.cancel());
    c.animate([{transform:'scale(1.115)'},{transform:'scale(1)'}],{duration:440,easing:'cubic-bezier(.14,.83,.21,1)'})
   }
 }
 if(!e?.detail)$('#mic').focus({preventScroll:true})
}
more.onclick=toggleGame;
$('#prev').onclick=e=>nextScene(.33,false,null,-1);
$('#next').onclick=e=>nextScene(.67,false,null,1);
encore.onclick=e=>{
 if(!game){toggleGame(e);return}
 goBack();nextScene(.5,!e.detail)
};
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
   try{render(performance.now())}finally{if(mode==='flight'){if(game)landGame();else enterMovie()}}
 },Math.max(100,sceneLength()*1000+120-elapsed));
}
function run(){if(mode!=='ready'&&!loop&&!document.hidden&&!card.hidden&&cast)loop=requestAnimationFrame(render)}
function render(ms){
 loop=0;if(mode==='ready'||!cast||card.hidden||document.hidden)return;
 const elapsed=(ms-start)*.001,dt=then?(ms-then)*.001:.016;
 const step=(mode==='flight'||wind||hot>.08) ? (accelerator ? .0125 : .023) : (accelerator ? .029 : .045);
 // Only throttle subsequent frames. A new scene must always draw immediately.
 if(then && dt<step){run();return}
 then=ms;
 // Hold the final tableau just long enough to read the wish.
 const real=Math.max(0,elapsed);
 const time=noMotion.matches?10:game?real*1.36:real*1.22+Math.max(0,real-.81)*1.57;
 if(game){
  card.classList.toggle('dark',cast.isDark(time));
  if(mode==='flight'&&(real>=sceneLength()||noMotion.matches))landGame()
 }else{
 if(mode==='flight'&&real>.31&&clock.textContent!=='00:00:00'){
  clock.textContent='00:00:00';$('#year').setAttribute('aria-label','2027')
 }
 if(mode==='flight'&&(real>=resolveYear||noMotion.matches))reveal();
  if(mode==='flight'&&real>=sceneLength()){enterMovie();return}
 }
 if(!noMotion.matches&&mode==='flight'&&time>.38&&dt>.057&&dt<.20)slow++;
 else slow=Math.max(0,slow-.4);
 if(slow>=7&&quality>.68&&Math.max(w,h)>1024){quality*=.817;slow=0;viewport()}
 if(wind&&ms>wind.until)wind=null;
 if(wind?.free){
   const damp=Math.exp(-Math.min(.075,dt)*13);
   wind.x+=wind.vx*(1-damp)/13;wind.y+=wind.vy*(1-damp)/13;
   wind.vx*=damp;wind.vy*=damp;wind.force*=Math.pow(damp,.38);
   if(wind.force>.21)cast.touch(wind.x/w,wind.y/h,false,(ms-breathClock)*.001,'move',w/h)
 }
 const gpu=cast.shot(view,w,h,(ms-breathClock)*.001,time,wind,Math.min(.075,dt),noMotion.matches);
 if(surface.hidden===gpu)surface.hidden=!gpu;
 if(frame.style.visibility==='hidden'){frame.style.visibility='visible';still.hidden=true}
 if(!noMotion.matches||mode==='flight')run()
}
function begin(x=.5,keyboard=false,force=null){
 if(card.hidden||document.hidden||queued||help.open)return;
 if(game){nextScene(x,keyboard,force);return}
 if(mode==='after'){play();return}
 if(mode==='flight')return;
 if(!loaded){location.reload();return}
 if(!cast){
  stopDemo();track.enable();queued={x,keyboard,force};
  if(input.active)input.close();
  labels();return
 }
 // Stop the microphone before starting the score.
 const actual=force!==null;
 const power=actual?Math.max(.09,force):Math.min(.9,.43+Math.abs(x-.5)*.8+Math.random()*.17);
 last=keyboard;wind=null;previewing=false;
 const handoff=Math.max(hot,pull?.level||0);
 const turn=slot.getBoundingClientRect(),box=$('.reel').getBoundingClientRect();
 const offset=box.height?(turn.top-box.top)/box.height:0;
 stopDemo();snapBack(false);
 if(input.active)input.close();
 blocked=false;note('');clearTimeout(clockTimer);
 lift.style.removeProperty('transform');
 cast.startScene(0,x,power,handoff);phase('flight');start=performance.now();then=0;
 primeMovie();
 if(!noMotion.matches&&slot.animate){
  slot.animate([{transform:'translateY('+Math.min(0,offset*50)+'%)'},{transform:'translateY(-50%)'}],{duration:330,easing:'cubic-bezier(.16,.76,.35,1)'})
 }
 $('#status').textContent='';guard();run();
 try{track.sound(0,power,actual,sceneLength())}catch{track.hush()}
}
$('#mic').onclick=e=>{
 if(input.active){input.close();return}
 if(!canListen()||queued)return;
 if(blocked){micHelp();return}
 requestedByKeyboard=e.detail===0;
 track.hush();input.listen(track.enable(),preferredMic)
};
$('#reset').onclick=e=>{resetScene();if(!e.detail)$('#sigh').focus({preventScroll:true})};
$('#sigh').onclick=e=>begin(e.detail?e.clientX/innerWidth:.5,e.detail===0);
// A finger can stand in for the missing breeze. Keep the movement reversible
// until release. Short taps and the microphone do not require a drag.
let pull=null,returnFrame=0;
function snapBack(rebound=true){
 const saved=pull;
 pull=null;cancelAnimationFrame(returnFrame);returnFrame=0;
 if(!saved&&!card.hasAttribute('data-pull')){still.style.removeProperty('scale');lift.style.removeProperty('transform');return}
 if(rebound&&mode==='ready')say(input.active?'Breathe out gently.':'One sigh to go.');
 card.removeAttribute('data-pull');
 if(gesture)gesture.grip=false;
 if(!rebound||mode!=='ready'||card.hidden||game||!saved||noMotion.matches){
  lift.style.removeProperty('transform');still.style.removeProperty('scale');
  if(!demoFrame)demo.hidden=true;
  return
 }
 const from=performance.now(),level=saved.level;
 say(input.active?'Breathe out gently.':'One sigh to go.');
 demo.hidden=true;
 function settle(t){
  if(pull||mode!=='ready'||card.hidden||game||input.active||t-from>=212){
   still.style.removeProperty('scale');lift.style.removeProperty('transform');returnFrame=0;return
  }
  const q=level*(1-smooth((t-from)/210));
  lift.style.transform='translateY('+(-100*q)+'%)';still.style.scale=1+.09*q;
  returnFrame=requestAnimationFrame(settle)
 }
 returnFrame=requestAnimationFrame(settle)
}
function steer(e,dx,dy,dist){
 if(!pull){
  stopDemo();cancelAnimationFrame(returnFrame);
  if(previewing){frame.style.visibility='hidden';still.hidden=false;previewing=false}
  const W=card.clientWidth,H=card.clientHeight,side=still.offsetWidth;
  const rate=Math.min(2,devicePixelRatio||1);
  pull={W,H,side,rate,cx:W*.5,cy:H*(W/H<=1.064?.452:.408)-side*.026,
   level:0,len:0,t:gesture.t,velocity:0,ready:false,limit:Math.min(128,side*.26)};
  card.setAttribute('data-pull','');
  if(!noMotion.matches){
   demo.width=Math.round(W*rate);demo.height=Math.round(H*rate);
   demo.hidden=false
  }
  try{card.setPointerCapture(e.pointerId)}catch{}
 }
 const p=pull,t=performance.now(),dt=Math.max(7,t-p.t);
 if(e.type==='pointermove'||dt>75)p.velocity=mix(p.velocity,(dist-p.len)/dt,dt>75?1:.6);
 p.t=t;p.len=dist;
 p.level=clamp(dist/p.limit);
 const enough=dist>=p.limit*.76||(dist>p.limit*.39&&p.velocity>.58);
 if(p.ready!==enough){p.ready=enough;say(enough?'Release for 2027.':input.active?'Breathe out gently.':'One sigh to go.')}
 if(noMotion.matches)return;
 lift.style.transform='translateY('+(-100*p.level)+'%)';
 still.style.scale=1+.09*p.level;
 if(!demoSheet)return;
 const ctx=demo.getContext('2d'),rate=p.rate,amount=p.level;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,demo.width,demo.height);
 const x=e.clientX,y=e.clientY,L=Math.hypot(x-p.cx,y-p.cy);
 const ux=(x-p.cx)/(L||1),uy=(y-p.cy)/(L||1);
 const rng=randomSource(487);
 for(let i=0;i<42;i++){
  const q=(i+1)/43,amp=Math.sin(q*PI),z=.28+.72*rng(),speed=rng()*TWOPI;
  const flutter=amp*p.side*(.05+.14*rng())*Math.sin(q*8+speed+dist*.027);
  const a=3.1*speed+amount*1.72+q*PI,s=p.side*(.011+.061*z*z)*(.43+.74*amount)*(.72+amp*.48);
  const X=mix(p.cx,x,q)-uy*flutter,Y=mix(p.cy,y,q)+ux*flutter-p.side*.1*amp;
  const body=Math.floor(rng()*8),pose=Math.floor(rng()*18+dist*.075)%18;
  const white=Math.hypot(X-p.cx,Y-p.cy)<p.side*.333&&q>.12;
  const atlas=white&&paperFlock?paperFlock:demoSheet,n=atlas.width/18;
  const co=Math.cos(a)*rate,si=Math.sin(a)*rate;
  ctx.setTransform(co,si,-si,co,X*rate,Y*rate);ctx.globalAlpha=(.28+.72*z)*clamp(amount*2)*(.63+.37*amp);
  ctx.drawImage(atlas,pose*n,body*n,n,n,-s*.5,-s*.55,s,s)
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1
}

let gesture=null;
const controls='button,a,select,label,input,microphone';
card.addEventListener('pointerdown',e=>{
 if(!e.isPrimary){if(gesture)gesture.dragged=true;snapBack();return}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:!!e.target.closest(controls)};
 if(!gesture.dragged&&e.button===0&&mode==='ready'&&cast&&!queued&&!help.open){
   snapBack();gesture.grip=true;gesture.t=performance.now()
 }
},{capture:true,passive:true});
function measureTravel(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,dist=Math.hypot(dx,dy);
 if(dist>10)gesture.dragged=true;
 if(gesture.grip&&gesture.dragged&&mode==='ready'&&e.isPrimary){
   if(e.type==='pointermove'&&e.buttons===0){snapBack();gesture.grip=false;return}
   steer(e,dx,dy,dist);
   if(e.type==='pointerup'){
    gesture.grip=false;
    const commit=pull?.ready;
    if(commit)begin(e.clientX/innerWidth);else snapBack()
   }
 }
}
for(const ev of ['pointermove','pointerup'])card.addEventListener(ev,measureTravel,{capture:true,passive:true});
card.addEventListener('pointercancel',()=>{gesture=null;snapBack()});
card.addEventListener('click',e=>{
 const drag=gesture?.dragged;gesture=null;
 if(e.defaultPrevented||e.target.closest(controls)||drag&&e.detail)return;
 begin(e.clientX/innerWidth)
});
function stir(e){
 if(!(mode==='after'||game&&mode==='flight')||noMotion.matches||e.target!==frame||!e.isPrimary)return;
 const press=e.buttons!==0,box=frame.getBoundingClientRect();
 const x=e.clientX-box.left,y=e.clientY-box.top;
 if(e.type==='pointerdown'){try{frame.setPointerCapture(e.pointerId)}catch{}}
 const t=performance.now(),dt=Math.max(9,t-(wind?.t||0))*.001;
 let vx=0,vy=0;
 if(wind&&dt<.09&&e.type!=='pointerdown'){
  vx=mix(wind.vx||0,Math.max(-2.5*w,Math.min(2.5*w,(x*dpr-wind.x)/dt)),.43);
  vy=mix(wind.vy||0,Math.max(-2.5*h,Math.min(2.5*h,(y*dpr-wind.y)/dt)),.43)
 }
 if(press||Math.hypot(vx,vy)>.16*w)clearMove();
 wind={x:x*dpr,y:y*dpr,t,vx,vy,until:t+(press?360:210),force:press?1.52:1};
 cast.touch(x/box.width,y/box.height,press,now()-breathClock*.001,e.type==='pointerdown'?'down':'move',box.width/box.height);run()
}
for(const ev of ['pointermove','pointerdown'])frame.addEventListener(ev,stir);
for(const ev of ['pointerup','pointerleave','pointercancel','lostpointercapture'])frame.addEventListener(ev,()=>{cast?.releasePoint();if(wind&&!wind.free){wind.until=performance.now()+240;wind.free=true;if(performance.now()-wind.t>85)wind.vx=wind.vy=0}});
$('#dismiss').onclick=()=>{help.close();begin()};
$('#sound').onclick=()=>{
 const audible=track.toggle();$('#sound').setAttribute('aria-pressed',String(audible));$('#sound span').textContent=audible?'Sound on':'Sound off'
};
window.addEventListener('keydown',e=>{
 if(card.hidden||help.open)return;
 if(e.key==='Escape'){if(pull)snapBack();else if(input.active)input.close();else if(game)toggleGame();return}
 if(game&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('select,input')&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();if(!e.repeat)nextScene(.5,false,null,e.key==='ArrowLeft'?-1:1);return
 }
 if((e.key===' '||e.key==='Enter')&&!e.target.closest?.(controls)&&!e.repeat){e.preventDefault();begin(.5,true)}
});
function resetScene(){
 if(input.active)input.close();
 note('');previewing=false;surface.hidden=true;clearTimeout(failsafe);clearInterval(safetyClock);
 queued=null;card.removeAttribute('data-wish');phase('ready');midnight();
 frame.style.visibility='hidden';still.hidden=false;breathClock=performance.now();wind=null;track.hush();$('#status').textContent='';startDemo()
}
function release(){snapBack(false);clearMove();stopDemo();gameToken++;pendingAir=null;if(help.open)help.close();clearTimeout(failsafe);clearInterval(safetyClock);input.close();cancelAnimationFrame(loop);loop=0;track.hush();queued=null;cast?.releasePoint();labels()}
function restoreCard(){
 if(game){start=performance.now()-6000;then=0;last=false;landGame();viewport();run();return}
 if(mode==='ready')resetScene();
 else{finishFlight();then=0;start=performance.now()-6000;run()}
 viewport()
}
window.addEventListener('resize',()=>{if(demoFrame)stopDemo();if(pull)snapBack();viewport()});
window.addEventListener('pagehide',release);
window.addEventListener('pageshow',()=>{run();guard()});
window.addEventListener('blur',()=>{if(card.dataset.mic==='on'&&document.hidden)input.close()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){freeze=performance.now();release()}
 else if(!card.hidden){if(freeze&&mode!=='ready')start+=performance.now()-freeze;freeze=0;viewport();guard()}
});
noMotion.addEventListener?.('change',viewport);
// The mouth makes one silent attempt. No microphone request or sound on load.
const demo=$('#demo');
let demoSheet=null,demoFrame=0,demoMove=null,paperFlock=null;
function stopDemo(){
 cancelAnimationFrame(demoFrame);demoFrame=0;demo.hidden=true;
 demoMove?.cancel();demoMove=null;roll?.cancel();roll=null
}
function startDemo(){
 if(!demoSheet||noMotion.matches||input.active||document.hidden||card.hidden||game||mode!=='ready')return;
 stopDemo();
 const ctx=demo.getContext('2d'),rate=Math.min(devicePixelRatio||1,2);
 const W=card.clientWidth,H=card.clientHeight,side=still.offsetWidth;
 const to=$('.reel').getBoundingClientRect();
 const cx=W*.5,cy=H*(W/H<=1.064?.452:.408)-side*.026;
 const tx=to.left+to.width*.47,ty=to.bottom-to.height*.035;
 const portrait=W/H<=1.064;
 demo.width=Math.round(W*rate);demo.height=Math.round(H*rate);
 const rng=randomSource(7727);
 const group=Array.from({length:43},(_,i)=>({
   u:rng(),a:TWOPI*rng(),delay:i*.0075+(.065*rng()),twist:rng()*1.75-1,
   row:Math.floor(rng()*8),pose:Math.floor(rng()*18),z:rng()
 })).sort((a,b)=>a.z-b.z);
 const light=make(18*64,8*64),ink=light.getContext('2d');
 ink.drawImage(demoSheet,0,0,light.width,light.height);
 ink.globalCompositeOperation='source-in';ink.fillStyle=paper;ink.fillRect(0,0,light.width,light.height);paperFlock=light;
 // A very small push in on the intake. The cast leaves the opening in depth.
 const t0=performance.now();
 // The airborne cast reaches the digit, lifts it and loses its grip once.
 if(slot.animate){
  roll?.cancel();
  roll=slot.animate([
   {transform:'translateY(0)',offset:0},
   {transform:'translateY(0)',offset:.51,easing:'cubic-bezier(.24,.23,.42,1)'},
   {transform:'translateY(-31%)',offset:.725,easing:'ease-out'},
   {transform:'translateY(-27%)',offset:.76},
   {transform:'translateY(-29%)',offset:.79,easing:'cubic-bezier(.61,.04,.89,.54)'},
   {transform:'translateY(0)',offset:.89,easing:'ease-out'},
   {transform:'translateY(-3%)',offset:.934,easing:'ease-in'},
   {transform:'translateY(0)',offset:1}
  ],{duration:2240})
 }
 demoMove=still.animate([
  {transform:'perspective(840px) translateZ(0px)',offset:0},
  {transform:'perspective(840px) translateZ(46px)',offset:.33,easing:'ease-in-out'},
  {transform:'perspective(840px) translateZ(-23px)',offset:.62,easing:'ease-in-out'},
  {transform:'perspective(840px) translateZ(0px)',offset:1}
 ],{duration:2220,easing:'linear'});
 let thenDemo=0;
 function draw(ms){
  const t=(ms-t0)*.001;
  if(mode!=='ready'||game||input.active||document.hidden||card.hidden||noMotion.matches||t>2.25){stopDemo();return}
  demoFrame=requestAnimationFrame(draw);
  if(t<.586||ms-thenDemo<13)return;
  thenDemo=ms;
  demo.hidden=false;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,demo.width,demo.height);
  for(const p of group){
   const f=(t-.586-p.delay)/(.786+.21*p.u);
   if(f<=0||f>=1)continue;
   const arc=Math.sin(PI*f),depth=1/(1.42-.9*arc*p.z);
   const phi=p.a+f*2.35;
   const flow=arc*side*(.04+.033*depth)*Math.sin(phi);
   const X=mix(cx+(p.u-.5)*side*.135,tx,f)+(portrait?.158:.062)*side*arc+flow;
   const Y=mix(cy,ty,f)-(portrait?.004:.203)*side*arc+arc*side*.075*Math.cos(phi);
   const scale=side*(.017+.046*p.z)*depth*(.51+arc*.77);
   const a=p.a+f*3.48*p.twist,co=rate*Math.cos(a),si=rate*Math.sin(a);
   ctx.setTransform(co,si,-si,co,rate*X,rate*Y);
   const frame=(p.pose+Math.floor(f*15))%18;
   const darkness=Math.hypot((X-cx)/side,(Y-cy)/side);
   const white=darkness>(portrait?.067:.09)&&darkness<(portrait?.316:.338);
   const atlas=white?light:demoSheet,n=atlas.width/18;
   ctx.globalAlpha=smooth(f/.18)*smooth((1-f)/.24)*(.57+.43*p.z);
   ctx.drawImage(atlas,frame*n,p.row*n,n,n,-scale*.5,-scale*.54,scale,scale)
  }
 }
 demoFrame=requestAnimationFrame(draw)
}

async function prepare(){
 try{
  breathClock=performance.now();const sheet=new Image();sheet.src='media/air.webp';
  await Promise.all([still.decode(),sheet.decode()]);
  const created=company(still,sheet,make);cast=created;viewport();
  tryAccelerator(sheet);
  if(!accelerator)await created.cacheArt();
  viewport();
  demoSheet=sheet;more.hidden=encore.hidden=false;
  if(!queued&&!card.hidden){if(wantsGame)toggleGame({detail:1});else startDemo()}
  if(queued&&!card.hidden&&!document.hidden){const {x,keyboard,force}=queued;queued=null;begin(x,keyboard,force)}
 }catch(e){
  const committed=!!queued;
  queued=null;loaded=false;labels();input.close();$('#mic').disabled=true;
  if(committed&&!card.hidden&&!document.hidden)reviewReady.then(play);
  $('#status').textContent='Could not load the scene. The showreel is still available.'
 }
}
prepare();
