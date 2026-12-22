'use strict';
const $=s=>document.querySelector(s),card=$('#card'),movie=$('#cinema'),screenBox=$('#screen'),end=$('#end');
const soundHelp=$('#unmute'),theme=$('meta[name="theme-color"]'),paperColor=theme.content;
const vimeoOrigin='https://player.vimeo.com';
let player=null,embed=null,cutoff=false,loadTimer,playerReady=false,checkAudio=false;
function vimeo(method,value){
 if(embed)player?.contentWindow?.postMessage({method,value},vimeoOrigin)
}
function mountVimeo(){
 const iframe=document.createElement('iframe');
 iframe.title=FILM.title;iframe.allow='autoplay; fullscreen \'none\'; picture-in-picture \'none\'';iframe.setAttribute('inert','');iframe.tabIndex=-1;iframe.setAttribute('aria-hidden','true');
 iframe.src=embed;iframe.onload=()=>{if(player===iframe)vimeo('ping')};
 playerReady=false;player=iframe;screenBox.replaceChildren(iframe)
}
function primeMovie(){
 if(embed&&!player)mountVimeo();
 else if(!embed&&player&&player.preload==='none')player.preload='auto'
}
function prepareMovie(){
 const src=FILM.src;
 $('#openFilm').href=src;
 if(/^https:\/\/(?:www\.)?vimeo\.com\//.test(src)){
  const [id,hash]=new URL(src).pathname.split('/').filter(Boolean);
  const opts=new URLSearchParams(hash?{h:hash}:{});
  for(const [key,value] of Object.entries({dnt:1,controls:0,progress_bar:0,play_button_position:'bottom',fullscreen:0,volume:0,quality_selector:0,chapters:0,pip:0,autopip:0,chromecast:0,airplay:0,speed:0,badge:0,keyboard:0,loop:0,title:0,portrait:0,byline:0,transparent:0,autoplay:0,muted:0,playsinline:1,preload:navigator.connection?.saveData?'metadata':'auto'}))opts.set(key,value);
  embed=vimeoOrigin+'/video/'+id+'?'+opts;
  // Prepare the player without playing anything behind the card.
  const network=navigator.connection;
  if(new URLSearchParams(location.search).get('more')!=='1'&&!network?.saveData&&!['slow-2g','2g'].includes(network?.effectiveType)&&!document.hidden)mountVimeo();
  return
 }
 player=document.createElement('video');inline(player);player.setAttribute('aria-label',FILM.title);player.setAttribute('playsinline','');
 player.preload='none';player.controls=false;player.disablePictureInPicture=true;player.tabIndex=-1;player.playsInline=true;player.src=src;player.onended=finished;
 player.onplaying=playing;player.onpause=()=>{if(!player.ended)pauseState(true)};
 player.onvolumechange=()=>{if(!movie.hidden&&!player.muted&&player.volume>0)soundHelp.hidden=true};
 player.onerror=()=>{if(!movie.hidden)showProblem()};
 screenBox.append(player);projectLocal(player)
}
// Keep the local teaser on the same plain image surface as the takes.
// The decoder can play inline without exposing its transport controls.
function projectLocal(v){
 const surface=document.createElement('canvas'),ctx=surface.getContext('2d',{alpha:false});
 if(!ctx)return;
 surface.setAttribute('aria-hidden','true');
 v.className='decoder';screenBox.append(surface);
 let ticket=0;
 function draw(){
  if(!v.videoWidth||v.readyState<2)return;
  if(surface.width!==v.videoWidth||surface.height!==v.videoHeight){
   surface.width=v.videoWidth;surface.height=v.videoHeight
  }
  ctx.drawImage(v,0,0)
 }
 v.addEventListener('playing',()=>{
  const id=++ticket;
  function paint(){
   if(id!==ticket||movie.hidden||v.paused||v.ended)return;
   draw();
   if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(paint);
   else requestAnimationFrame(paint)
  }
  paint()
 });
 v.addEventListener('pause',()=>{ticket++;draw()})
}
let preview=false;
const filmReady=reviewReady.then(()=>{
 // Only a private invitation can unlock the full film before release.
 if(!FILM.src){
  FILM.src='/showreel/one-more-preview.mp4?v=cut4b';
  preview=true
 }
 prepareMovie();$('#play').hidden=false;
 document.dispatchEvent(new Event('filmready'))
});
let revealTimer;
function revealExit(){
 clearTimeout(revealTimer);
 movie.setAttribute('data-interaction','');
 revealTimer=setTimeout(()=>movie.removeAttribute('data-interaction'),1350)
}
function pauseState(paused){
 if(movie.hidden)return;
 movie.toggleAttribute('data-paused',paused);
 screenBox.setAttribute('aria-label',paused?say('Reprendre','Resume'):say('Mettre en pause','Pause'));
 if(!paused){clearTimeout(revealTimer);movie.removeAttribute('data-interaction')}
}
function togglePlayback(){
 if(movie.hidden)return;
 if(soundHelp.hasAttribute('data-play')){soundHelp.click();return}
 if(!screenBox.hasAttribute('data-started')){if(!$('#problem').hidden)goBack();else revealExit();return}
 const resume=movie.hasAttribute('data-paused');
 if(embed)vimeo(resume?'play':'pause');
 else if(resume)player.play().catch(showProblem);
 else player.pause()
}
// The entire frame responds to a tap. Keep player chrome out of the picture.
screenBox.onclick=togglePlayback;
screenBox.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!movie.hidden)revealExit()
});
screenBox.oncontextmenu=e=>e.preventDefault();
screenBox.onkeydown=e=>{
 if(e.key===' '||e.key==='Enter'){
  e.preventDefault();if(!e.repeat)togglePlayback()
 }
};
function playerLoaded(){
 clearTimeout(loadTimer);screenBox.removeAttribute('data-loading');$('#problem').hidden=true
}
function showProblem(){
 if(movie.hidden)return;
 clearTimeout(soundTimer);clearTimeout(loadTimer);waitingToPlay=false;
 screenBox.removeAttribute('data-loading');soundHelp.hidden=true;$('#problem').hidden=false
}
let soundTimer=0,waitingToPlay=false,quietStart=false,retryingMuted=false;
function offerAudio(){
 soundHelp.removeAttribute('data-play');
 $('#unmute span').textContent=say('Activer le son','Enable sound');
 soundHelp.hidden=false
}
function mutedFallback(){
 if(movie.hidden||!waitingToPlay)return;
 if(quietStart||retryingMuted){playPrompt();return}
 retryingMuted=true;clearTimeout(soundTimer);
 soundTimer=setTimeout(playPrompt,1750);
 if(embed){vimeo('setMuted',true);vimeo('play')}
 else{player.muted=true;player.play().then(playing).catch(playPrompt)}
}
function playPrompt(){
 clearTimeout(soundTimer);
 if(movie.hidden||!waitingToPlay||!$('#problem').hidden)return;
 screenBox.removeAttribute('data-loading');
 soundHelp.setAttribute('data-play','');$('#unmute span').textContent=say('Lire avec le son','Play with sound');soundHelp.hidden=false
}
function playing(){
 if(movie.hidden)return;
 screenBox.setAttribute('data-started','');pauseState(false);
 if(!waitingToPlay)return;
 clearTimeout(soundTimer);waitingToPlay=false;playerLoaded();
 if(soundHelp.hasAttribute('data-play'))soundHelp.hidden=true;
 $('#unmute span').textContent=say('Activer le son','Enable sound');
 soundHelp.removeAttribute('data-play');
 if(quietStart||retryingMuted)offerAudio();
 if(retryingMuted)revealExit()
}
function startWithSound(){
 clearTimeout(loadTimer);$('#problem').hidden=true;
 screenBox.setAttribute('data-loading','');
 loadTimer=setTimeout(showProblem,15000);
 // Some browsers require a tap after a mic-triggered transition.
 clearTimeout(soundTimer);waitingToPlay=true;soundTimer=setTimeout(playPrompt,6100);
 vimeo('setMuted',quietStart);vimeo('play');if(!quietStart)vimeo('getVolume')
}
function soundState(muted,volume){
 if(!checkAudio&&soundHelp.hidden)return;
 if(muted===false&&volume>0&&!waitingToPlay){checkAudio=false;soundHelp.hidden=true}
 else if(muted===true||volume===0){soundHelp.hidden=false;$('#problem').hidden=true}
}
soundHelp.onclick=()=>{
 quietStart=retryingMuted=false;
 if(!embed){
  player.muted=false;soundHelp.hidden=true;
  waitingToPlay=true;player.play().then(playing).catch(showProblem);return
 }
 checkAudio=true;
 soundHelp.hidden=true;
 vimeo('setMuted',false);vimeo('setVolume',1);vimeo('play');
 vimeo('getMuted');vimeo('getVolume')
};
window.addEventListener('message',e=>{
 if(!embed||!player||e.origin!==vimeoOrigin||e.source!==player.contentWindow)return;
 let m=e.data;if(typeof m==='string'){try{m=JSON.parse(m)}catch{return}}
 if(m?.event==='ready'||m?.method==='ping'){
  if(playerReady)return;
  playerReady=true;vimeo('setLoop',false);
  for(const name of ['playing','pause','timeupdate','volumechange','ended','error'])vimeo('addEventListener',name);
  if(!movie.hidden)startWithSound();
  return
 }
 if(movie.hidden||!m)return;
 if(m.event==='pause'&&screenBox.hasAttribute('data-started'))pauseState(true);
 if(m.event==='playing'){
  // Keep the poster and any transient loading UI behind black until time advances.
  if(!waitingToPlay)playing();
  else{
   clearTimeout(soundTimer);
   if(soundHelp.hasAttribute('data-play'))soundHelp.hidden=true
  }
  playerLoaded();
  if(checkAudio&&!retryingMuted)vimeo('getMuted')
 }
 if(m.method==='getVolume'&&checkAudio&&!retryingMuted&&m.value===0){
  checkAudio=false;soundHelp.hidden=false;vimeo('setVolume',1);vimeo('setMuted',false)
 }
 if(m.method==='getMuted'){
  if(m.value===true&&checkAudio)soundHelp.hidden=false;
  if(m.value===false&&!quietStart&&!retryingMuted&&!waitingToPlay)soundHelp.hidden=true
 }
 if(m.event==='volumechange'){
  if(m.data?.muted===false&&m.data.volume>0&&!waitingToPlay){
   quietStart=retryingMuted=false;soundHelp.hidden=true
  }
  if(!quietStart&&!retryingMuted)soundState(m.data?.muted,m.data?.volume)
 }
 if(m.event==='timeupdate'&&m.data?.duration>1){
  const {duration,seconds}=m.data;
  if(seconds>.01&&(waitingToPlay||!screenBox.hasAttribute('data-started'))){playing();playerLoaded()}
  if((cutoff&&seconds<.6)||seconds>=duration-.07)return finished();
  if(seconds>1.5)checkAudio=false;
  cutoff=seconds>duration-.65
 }
 if(m.event==='ended')finished();
 if(m.event==='error'){
  if(m.data?.name==='NotAllowedError'&&m.data?.method==='play')mutedFallback();
  else if(m.data?.method==='play'&&m.data?.name==='AbortError')playPrompt();
  else if(m.data?.method==='setMuted'||m.data?.method==='setVolume')soundHelp.hidden=false;
  else if(!['NotAllowedError','AbortError'].includes(m.data?.name))showProblem()
 }
});
function play(){
 if(!movie.hidden||!FILM.src)return;
 quietStart=$('#sound').getAttribute('aria-pressed')==='false';retryingMuted=false;
 card.hidden=true;end.hidden=true;movie.hidden=false;release();cutoff=false;
 document.documentElement.classList.add('screening');theme.content='#000000';
 if(embed){
  checkAudio=!quietStart;
  if(!player)mountVimeo();
  if(playerReady)startWithSound();
  else{screenBox.setAttribute('data-loading','');loadTimer=setTimeout(showProblem,20000)}
 }else{
  player.muted=quietStart;player.currentTime=0;waitingToPlay=true;
  screenBox.setAttribute('data-loading','');loadTimer=setTimeout(showProblem,15000);soundTimer=setTimeout(playPrompt,6100);
  player.play().then(playing).catch(e=>{if(e.name==='NotAllowedError')mutedFallback();else if(e.name!=='AbortError')showProblem()})
 }
 pauseState(false);screenBox.focus({preventScroll:true})
}
function hideMovie(){
 clearTimeout(revealTimer);movie.removeAttribute('data-paused');movie.removeAttribute('data-interaction');
 screenBox.removeAttribute('data-started');
 clearTimeout(soundTimer);waitingToPlay=false;soundHelp.removeAttribute('data-play');$('#unmute span').textContent=say('Activer le son','Enable sound');
 playerLoaded();soundHelp.hidden=true;checkAudio=false;
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(embed){screenBox.replaceChildren();player=null;playerReady=false}
 else{if(player.webkitDisplayingFullscreen)player.webkitExitFullscreen();player.pause()}
 movie.hidden=true
}
function finished(){if(movie.hidden)return;hideMovie();end.hidden=false;$('#end a').focus({preventScroll:true})}
function goBack(dest='game'){
 hideMovie();end.hidden=true;card.hidden=false;document.documentElement.classList.remove('screening');theme.content=paperColor;
 restoreCard(dest==='card');$(game?'#catalog':'#play').focus({preventScroll:true})
}
$('#play').onclick=play;$('#stop').onclick=goBack;$('#replay').onclick=play;$('#return').onclick=()=>goBack('card');
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&card.hidden&&!e.repeat){e.preventDefault();goBack()}});
window.addEventListener('pagehide',()=>{if(!movie.hidden){hideMovie();end.hidden=false}});
