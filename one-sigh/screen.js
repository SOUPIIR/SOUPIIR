'use strict';
const frame=$('#scene'),view=frame.getContext('2d',{alpha:false,willReadFrequently:true}),still=$('#still'),promptLine=$('#prompt');
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'),tapDevice=matchMedia('(pointer:coarse)');
const make=(w,h)=>{const a=document.createElement('canvas');a.getContext('2d',{willReadFrequently:true});a.width=w;a.height=h;return a};
const lines=['Here’s to more room to breathe.','More time to waste.','More double takes.','More dancing on Tuesdays.','Happy 2027.'];
const alt=['2,027 figures form the year 2027. Move through them.','The cast forms a clock set to local time. Drag around its face to wind the hands.','An eye follows your pointer. Tap to blink.','The cast dances. Slide left or right to turn the dancer.','The figures form the SOUPIIR signature.'];
let breathClock=0,cast=null,mode='ready',current=-1,loop=0,then=0,start=0,last=false,freeze=0,wind=null,dpr=1,w=0,h=0,queued=null;
let msgTimer=0,loaded=true,requestedByKeyboard=false,hot=0;
const track=score(),surface=$('#crowd'),rest=$('#rest');
let accelerator=null,slow=0,quality=1,token=0,restState=false;
const sceneLength=()=>current===0?4.97:current===4?6.58:3.13;
function restCue(visible){
 if(visible===restState)return;
 restState=visible;rest.hidden=!visible;
 if(visible)$('#status').textContent='The dancers form a quarter rest. A beat of silence. In French, a soupir.'
}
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
function labels(){
 const listening=card.dataset.mic==='on';
 const final=mode==='after'&&current===4;
 $('#sigh').hidden=final;$('#studio').hidden=!final;$('#reset').hidden=!final;$('#mic').hidden=final;
 $('#count').textContent=mode==='ready'?'2027':'0'+(current+1)+' / 05';

 promptLine.textContent=!loaded?'Reload the card':queued?'One moment':listening?action()+' instead':mode==='ready'?action()+' as you sigh.':'Sigh again';
}
function note(text,delay=0){
 clearTimeout(msgTimer);$('#notice').hidden=!text;$('#message').textContent=text;
 if(delay)msgTimer=setTimeout(()=>note(''),delay)
}
function micState(state,reason){
 const on=state!=='off';
 card.dataset.mic=on?'on':'off';
 $('#mic').setAttribute('aria-pressed',String(on));
 $('#mic').setAttribute('aria-label',on?'Stop microphone':'Use microphone for this sigh');
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 $('#micLabel').textContent=on?'Cancel':'Use mic';
 if(on){
  note(state==='request'?'Mic access for one sigh. Nothing recorded.':state==='prep'?'Getting ready…':'Sigh now. Nothing is recorded.');
  if(state==='listening'){
   $('#inhale span:first-child').textContent='Sigh';$('#inhale span:last-child').textContent='now.';
   if(mode==='after')$('#wish').textContent='Sigh now.';
   note('Mic on. Nothing recorded.')
  }
 }else{
  const browser=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)?'Safari':'your browser';
  const hints={
    timeout:'No sigh detected. Try closer or '+action().toLowerCase()+'.',
    denied:'Mic blocked. Allow it in site settings or '+action().toLowerCase()+'.',
    unsupported:'For the mic, open this link in '+browser+'.',
    blocked:'Mic restricted here. Open the link in '+browser+'.',
    missing:'No microphone found. '+action()+' to continue.',
    busy:'Mic busy. Close other audio apps or '+action().toLowerCase()+'.',
    silent:'No mic signal. Check your input or '+action().toLowerCase()+'.',
    noanswer:'Mic access timed out. Try again or '+action().toLowerCase()+'.',
    unavailable:'Couldn’t start the mic. '+action()+' to continue.'
  };
  note(reason?hints[reason]||hints.unavailable:'',reason?7200:0);
  $('#inhale span:first-child').textContent='Take a';$('#inhale span:last-child').textContent='breath.';
  if(mode==='after')$('#wish').textContent=lines[current]
 }
 labels()
}
const input=microphone({
 state:micState,
 meter:level=>{
  hot=level?hot*.46+level*.54:0;
  card.style.setProperty('--pressure',String(1+hot*.061));
  $('#meter').style.setProperty('--level',hot.toFixed(3));
 },
 fire:value=>begin(.5,requestedByKeyboard,value)
});
$('#play .time').textContent=FILM.duration;frame.style.visibility='hidden';labels();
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
  clearTimeout(failsafe);clearInterval(safetyClock);restCue(false);
  $('#wish').textContent=lines[current];phase('after');$('#status').textContent=alt[current];
  if(last)(current===4?$('#studio'):$('#sigh')).focus({preventScroll:true})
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
 const step=input.active ? .10 : (mode==='flight'||wind) ? (accelerator ? .0155 : .028) : current===3 ? .031 : current===1 ? .067 : .049;
 // Only throttle subsequent frames. A new scene must always draw immediately.
 if(then && dt<step){run();return}
 then=ms;
 const time=noMotion.matches?10:Math.max(0,elapsed);
 if(current===4)restCue(time>1.41&&time<4.13&&!noMotion.matches);
 if(!noMotion.matches&&mode==='flight'&&time>.38&&dt>.057&&dt<.20)slow++;
 else slow=Math.max(0,slow-.4);
 if(slow>=7&&quality>.68&&Math.max(w,h)>1024){quality*=.817;slow=0;viewport()}
 if(mode==='flight')card.classList.toggle('dark',current===2&&time>1.3||current===3&&time<1.27);
 if(time>sceneLength()&&mode==='flight')finishFlight();
 if(wind&&ms>wind.until)wind=null;
 const gpu=cast.shot(view,w,h,(ms-breathClock)*.001,time,wind,Math.min(.075,dt),noMotion.matches);
 if(surface.hidden===gpu)surface.hidden=!gpu;
 if(frame.style.visibility==='hidden'){frame.style.visibility='visible';still.hidden=true}
 if(!noMotion.matches)run()
}
function begin(x=.5,keyboard=false,force=null){
 if(mode==='flight'||card.hidden)return;
 if(input.active)input.close();note('');
 if(!loaded){location.reload();return}
 if(!cast){track.enable();queued={x,keyboard,force};labels();return}
 if(current===2&&!moves.length){
  if(queued)return;
  const wait=++token;queued={x,keyboard,force};labels();
  prepareMoves().then(()=>{if(token===wait&&!card.hidden){queued=null;begin(x,keyboard,force)}})
    .catch(()=>{if(wait===token){queued=null;labels();note('Couldn’t load the dance. Try again.',4400)}});
  return
 }
 if(current===4){resetScene();return}
 const actual=force!==null;
 const power=actual?Math.max(.09,force):Math.min(.9,.43+Math.abs(x-.5)*.8+Math.random()*.17);
 last=keyboard;wind=null;current++;
 if(current===0||current===1)prepareMoves().catch(()=>{});
 if(current<4)track.warm(current+1);
 cast.startScene(current,x,power);phase('flight');start=performance.now();then=0;
 $('#status').textContent='';guard();run();try{track.sound(current,power,actual)}catch{track.hush()}
}
$('#mic').onclick=e=>{
 if(mode==='flight'||current===4)return;
 requestedByKeyboard=e.detail===0;
 if(input.active){input.close();return}
 track.hush();input.listen(track.enable())
};
$('#reset').onclick=e=>{resetScene();if(!e.detail)$('#sigh').focus({preventScroll:true})};
$('#sigh').onclick=e=>begin(e.detail?e.clientX/innerWidth:.5,e.detail===0);
card.addEventListener('click',e=>{
 if(e.target.closest('button,a'))return;
 if(mode==='flight'){skipMotion();return}
 if(mode!=='ready')return;
 begin(e.clientX/innerWidth)
});
function skipMotion(){
 if(mode!=='flight'||performance.now()-start<325)return;
 start=performance.now()-(sceneLength()+.03)*1000;then=0;track.hush();run()
}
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
 if(card.hidden)return;
 if(mode==='flight'&&!e.repeat&&(e.key===' '||e.key==='Enter')&&!e.target.closest?.('button,a')){e.preventDefault();skipMotion();return}
 if(e.key==='Escape'){if(input.active){input.close();return}if(mode!=='ready')resetScene();return}
 if((e.key===' '||e.key==='Enter')&&e.target===document.body&&!e.repeat){e.preventDefault();begin(.5,true)}
});
function resetScene(){
 token++;restCue(false);surface.hidden=true;clearTimeout(failsafe);clearInterval(safetyClock);input.close();current=-1;queued=null;phase('ready');card.classList.remove('dark');
 frame.style.visibility='hidden';still.hidden=false;breathClock=performance.now();wind=null;track.hush();$('#status').textContent=''
}
function release(){token++;clearTimeout(failsafe);clearInterval(safetyClock);input.close();cancelAnimationFrame(loop);loop=0;track.hush();queued=null;cast?.releasePoint()}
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
