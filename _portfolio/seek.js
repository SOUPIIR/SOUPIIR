'use strict';
// Seek by intent, not by the number of completed round-trips to the iframe.
function soupiirSeek(sdk,controls,enabled,fr=false){
 let duration=Infinity,at=0,target=null,timer,expiry,lastSent=null;
 const valid=n=>Number.isFinite(n)&&n>=0;
 const setLength=n=>{if(valid(n)&&n>0)duration=n};
 const clamp=n=>Math.min(Math.max(0,duration-.25),Math.max(0,n));
 function clear(){
  clearTimeout(timer);clearTimeout(expiry);target=null;lastSent=null;
  controls.removeAttribute('aria-busy')
 }
 function sync(e){
  setLength(e.duration);
  if(!valid(e.seconds))return;
  at=e.seconds;
  if(target!==null&&target===lastSent&&Math.abs(at-target)<.45)clear()
 }
 sdk.on('timeupdate',sync);
 sdk.on('seeked',sync);
 sdk.on('durationchange',e=>setLength(e.duration));
 sdk.on('ended',()=>{clear();at=0});
 sdk.getDuration().then(setLength).catch(()=>{});
 function send(){
  if(!enabled()||target===null){clear();return}
  target=clamp(target);
  const position=lastSent=target;
  // Do not block later taps on a missing seeked event or a failed SDK call.
  clearTimeout(expiry);expiry=setTimeout(clear,3200);
  sdk.setCurrentTime(position).then(seconds=>{
   if(position===target&&valid(seconds)&&Math.abs(seconds-position)<.45){
    at=seconds;clear()
   }
  }).catch(()=>{if(position===target)clear()})
 }
 function skip(delta){
  if(!enabled())return;
  target=clamp((target??at)+delta);
  clearTimeout(timer);
  controls.setAttribute('aria-busy','true');
  timer=setTimeout(send,70)
 }
 for(const delta of [-10,10]){
  const b=document.createElement('button');
  b.type='button';
  b.title=fr?(delta<0?'Reculer de 10 secondes':'Avancer de 10 secondes'):(delta<0?'Back 10 seconds':'Forward 10 seconds');
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-keyshortcuts',delta<0?'ArrowLeft':'ArrowRight');
   b.innerHTML='<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'+(delta>0?' transform="translate(28 0) scale(-1 1)"':'')+'><path d="M5 10a10.6 10.6 0 1 1-1 9M5 4v6h6"/></g><text x="14" y="18.2" fill="currentColor" text-anchor="middle" font-family="Arial, sans-serif" font-weight="600" font-size="10">10</text></svg>';
  b.onclick=()=>{
   skip(delta);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    b.querySelector('svg').animate?.([{transform:'rotate('+(delta<0?-28:28)+'deg)'},{transform:'rotate(0)'}],{duration:225,easing:'ease-out'})
  };
  controls.append(b)
 }
 return skip
}
