'use strict';
const $=s=>document.querySelector(s),card=$('#card'),movie=$('#cinema'),screenBox=$('#screen'),end=$('#end');
let player=null,embed=null,cutoff=false,loadTimer;
function prepareMovie(){
 const src=FILM.src;
 if(!src)return;
 $('#openFilm').href=src;
 if(/^https:\/\/(?:www\.)?vimeo\.com\//.test(src)){
  const [id,hash]=new URL(src).pathname.split('/').filter(Boolean);
  embed='https://player.vimeo.com/video/'+id+'?dnt=1&loop=0&title=0&portrait=0&byline=0&autoplay=1&playsinline=1'+(hash?'&h='+encodeURIComponent(hash):'');
  return
 }
 player=document.createElement('video');player.setAttribute('aria-label',FILM.title);player.setAttribute('playsinline','');
 player.preload='none';player.controls=true;player.playsInline=true;player.src=src;player.onended=finished;
 player.onerror=()=>{$('#problem').hidden=false};
 screenBox.append(player)
}
reviewReady.then(()=>{
 // Only a private invitation can unlock the full film before release.
 if(!FILM.src){
  FILM.src='/showreel/one-more-preview.mp4?v=notes1';
  $('#play span').textContent=$('#studio span').textContent='Watch teaser';
  $('#openFilm').textContent='Open teaser ↗';
  movie.setAttribute('aria-label','Teaser')
 }
 prepareMovie();$('#play').hidden=false
});
function vimeo(method,value){if(embed)player?.contentWindow?.postMessage({method,value},'https://player.vimeo.com')}
window.addEventListener('message',e=>{
 if(!embed||!player||e.origin!=='https://player.vimeo.com'||e.source!==player.contentWindow)return;
 let m=e.data;if(typeof m==='string'){try{m=JSON.parse(m)}catch{return}}
 if(m?.event==='ready'||m?.method==='ping'){
  clearTimeout(loadTimer);$('#problem').hidden=true;
  vimeo('setLoop',false);for(let t of ['timeupdate','ended','error'])vimeo('addEventListener',t)
 }
 if(m?.event==='timeupdate'&&m.data?.duration>1){
  const {duration,seconds}=m.data;
  if((cutoff&&seconds<.6)||seconds>=duration-.07)return finished();
  cutoff=seconds>duration-.65
 }
 if(m?.event==='ended')finished();
 if(m?.event==='error'&&m.data?.name!=='NotAllowedError')$('#problem').hidden=false
});
function play(){
 if(!movie.hidden||!FILM.src)return;
 card.hidden=true;end.hidden=true;movie.hidden=false;release();cutoff=false;
 if(embed){
  loadTimer=setTimeout(()=>{$('#problem').hidden=false},10000);
  player=document.createElement('iframe');player.title=FILM.title;player.allow='autoplay; fullscreen; picture-in-picture';player.allowFullscreen=true;
  player.src=embed;player.onload=()=>vimeo('ping');screenBox.replaceChildren(player)
 }else{
  player.currentTime=0;
  player.play().catch(e=>{if(!movie.hidden&&e.name!=='NotAllowedError'&&e.name!=='AbortError')$('#problem').hidden=false})
 }
 $('#stop').focus({preventScroll:true})
}
function hideMovie(){
 clearTimeout(loadTimer);
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(embed){screenBox.replaceChildren();player=null}
 else{if(player.webkitDisplayingFullscreen)player.webkitExitFullscreen();player.pause()}
 movie.hidden=true;$('#problem').hidden=true
}
function finished(){if(movie.hidden)return;hideMovie();end.hidden=false;$('#end a').focus({preventScroll:true})}
function goBack(){hideMovie();end.hidden=true;card.hidden=false;restoreCard();$('#play').focus({preventScroll:true})}
$('#play').onclick=$('#studio').onclick=play;$('#stop').onclick=goBack;$('#replay').onclick=play;$('#return').onclick=goBack;
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&card.hidden)goBack()});
window.addEventListener('pagehide',()=>{if(!movie.hidden)goBack()});
