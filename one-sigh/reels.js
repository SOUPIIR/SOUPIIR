'use strict';
const clamp=v=>Math.max(0,Math.min(1,v));
const options=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const read=(k,fallback='')=>{try{return localStorage.getItem('oneSigh.'+k)||fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem('oneSigh.'+k,v)}catch{}};
const languages=['fr','en'];
function locale(){
 const chosen=[options.get('lang'),read('lang')].find(v=>languages.includes(v));
 if(chosen)return chosen;
 // Local timezone handles travel. Language breaks ties in multilingual regions.
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
 const tags=(navigator.languages?.length?navigator.languages:[navigator.language||'en']).map(s=>s.toLowerCase());
 const primary=tags[0],preferred=tags.map(s=>s.split('-')[0]).find(s=>languages.includes(s));
 if(/^(Europe\/(Paris|Monaco)|America\/(Guadeloupe|Martinique|Cayenne|Miquelon|Marigot|St_Barthelemy)|Indian\/(Reunion|Mayotte)|Pacific\/(Noumea|Tahiti|Marquesas|Gambier|Wallis))$/.test(zone))return 'fr';
 if(/^(Europe\/(Brussels|Zurich|Luxembourg|Andorra)|America\/(Toronto|Montreal|Moncton|Halifax|Blanc-Sablon|Vancouver|Edmonton|Winnipeg|Iqaluit)|Africa\/|Indian\/Mauritius)/.test(zone))return preferred||'en';
 if(/^(Europe\/(London|Dublin)|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit)|Australia\/|Pacific\/(Auckland|Honolulu)|Asia\/(Tokyo|Singapore|Hong_Kong))/.test(zone))return 'en';
 if(/-(fr|mc|gp|mq|re|gf|pf|nc|yt)$/.test(primary))return 'fr';
 if(/-(us|gb|ie|au|nz)$/.test(primary))return 'en';
 return preferred||'en'
}
let lang=locale();
const say=(fr,en)=>lang==='fr'?fr:en;
const titlePairs=[['L’affiche','The poster'],['Le dossard','The bib'],['Le jury','The judges'],['Le tirage','The draw'],['Sur le fil','Photo finish'],['La nuée','The flock'],['Le relais','The relay'],['La fanfare','The brass band'],['Le lévrier','The greyhound'],['Heures sup.','Overtime']];
const media=['01','02','03','04','05','06','07-pool','08-lift','09-hound','10-office'];
const all=titlePairs.map((_,i)=>i),num=i=>String(i+1).padStart(2,'0');
const nameOf=i=>say(...titlePairs[i]);
const roll=a=>a[Math.floor(Math.random()*a.length)];
// Shuffle all ten without repeats, even at the boundary between two rounds.
const openings=all;
function draw(){
 const last=Number(read('last','-1'));
 let bag=[...new Set(read('cast38').split(',').filter(Boolean).map(Number).filter(i=>openings.includes(i)))];
 if(!bag.length)bag=openings.slice();
 const i=roll(bag.length>1?bag.filter(v=>v!==last):bag);
 save('last',i);save('cast38',bag.filter(v=>v!==i).join(','));return i
}
const forced=Number(options.get('scene'))-1;
const first=openings.includes(forced)?forced:options.get('more')==='1'?roll(all):draw();
let game=options.get('more')==='1',scene=game&&all.includes(forced)?forced:first,mode='ready',start=0;
const clock=$('#count'),gallery=$('#gallery'),help=$('#help'),picture=$('#picture');
const mic=$('#mic'),choice=$('#inputChoice'),bars=[...document.querySelectorAll('#meter i')];
const completed=new Set(read('seen').split(',').filter(Boolean).map(Number).filter(i=>all.includes(i)));
const mark=[1.22,1.26,.74,2.04,2.13,1.39,2.31,1.72,1.35,2.32];
let holdTimer,cutTimer,offlineTimer,tickTimer;
let bufferedURL,preloadRequest,idle,take,still,wished=false,serial=0,audio=null,sfx=null,muted=false;
let micWanted=false,ignoreTapUntil=0;
let micMode='off',notice='',lastDevice='',quietTimer=0,staleTap=false;
const label=(el,text)=>el.setAttribute('aria-label',text);
function movieText(){
 const film=preview?say('Extrait','Teaser'):'Showreel';
 $('#play span').textContent=film;
 label(movie,preview?say('Extrait','Teaser'):'Showreel');
 $('#openFilm').textContent=preview?say('Ouvrir l’extrait ↗','Open teaser ↗'):say('Ouvrir sur Vimeo ↗','Open on Vimeo ↗');
 $('#unmute span').textContent=soundHelp.hasAttribute('data-play')?say('Lire avec le son','Play with sound'):say('Activer le son','Enable sound');
 label($('#stop'),say('Fermer la vidéo','Close film'));
 $('#end a').textContent='soupiir.com ↗';
 $('.last .reset').textContent='2027';
 $('.last h2').textContent=say('Bonne année.','Happy New Year.');
 $('#encore').textContent=say('Les dix prises','All ten takes');
 $('#replay').textContent=say('Revoir le film','Watch again');
 $('#return').textContent=say('Retour à la carte','Back to the card')
}
document.addEventListener('filmready',movieText);
function micCopy(){
 const live=micMode==='listening',on=micMode!=='off';
 const err={
  request:say('Autorisez le micro. Aucun enregistrement.','Allow mic access. Nothing is recorded.'),
  denied:say('Micro bloqué.','Mic blocked.'),blocked:say('Micro bloqué.','Mic blocked.'),
  missing:say('Aucun micro détecté.','No microphone found.'),
  unsupported:say('Ouvrez ce lien dans votre navigateur.','Open this link in your browser.'),
  silent:say('Aucun signal. Vérifiez le micro.','No signal. Check the mic.'),
  disconnected:say('Micro déconnecté.','Mic disconnected.'),
  busy:say('Micro déjà utilisé.','Microphone busy.'),
  noanswer:say('Délai dépassé. Réessayez.','Timed out. Try again.'),
  suspended:say('Son interrompu. Réactivez le micro.','Audio paused. Enable the mic again.'),
  unavailable:say('Micro indisponible.','Microphone unavailable.'),
  weak:say('Encore un peu.','A little more.')
 };
 $('#message').textContent=err[notice]||'';
 $('#settings').hidden=!['denied','blocked','unsupported','unavailable','busy'].includes(notice);
 $('#settings').textContent=say('Réglages ↗','Mic settings ↗');
 $('#sources span').textContent=say('Changer de micro ▾','Switch mic ▾');
 label(choice,say('Choix du micro','Choose microphone'));
 $('#micLabel').textContent=live?say('Micro activé','Mic on'):micMode==='prep'?say('Réglage…','Calibrating…'):on?say('Annuler','Cancel'):say('Activer le micro','Enable mic');
 label(mic,live?say('Micro activé. Couper le micro','Mic on. Turn mic off'):on?say('Annuler','Cancel'):say('Activer le micro','Enable mic'));
 mic.setAttribute('aria-pressed',String(live));
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 card.dataset.micState=micMode;
 picture.setAttribute('aria-disabled',String(on||mode!=='ready'));
 label(picture,on?nameOf(scene):nameOf(scene)+' — '+say('Passer en 2027 sans micro','Enter 2027 without a mic'));
 $('#prompt').textContent=say('Sans micro','Skip mic');
 const heading=mode==='flight'?(wished&&!game?say('Bonne année.','Happy New Year.'):''):
   micMode==='prep'?say('Un instant…','One moment…'):
   live?say('Soufflez.','Breathe out.'):
   game?'':say('À un soupir de 2027.','One sigh to go.');
 if($('#cue').textContent!==heading)$('#cue').textContent=heading
}
function labels(){
 document.documentElement.lang=lang;
 document.title=say('À un soupir de 2027 — SOUPIIR','One sigh to go — SOUPIIR 2027');
 label($('#langs'),say('Langue','Language'));
 for(const code of languages)$('#'+code).setAttribute('aria-pressed',String(lang===code));
 label($('#prev'),say('Scène précédente','Previous scene'));label($('#next'),say('Scène suivante','Next scene'));
 label($('#catalog'),say('Choisir une scène','Pick a scene'));
 $('#position').textContent=num(scene)+' / 10';
 $('#more .txt').textContent=game?say('La carte','Back to card'):say('10 prises','10 takes');
 $('#more').setAttribute('aria-haspopup',game?'false':'dialog');
 label($('#more'),game?say('Retour à la carte','Back to card'):say('Voir les dix prises','See all ten takes'));
 label($('#sound'),muted?say('Activer le son','Sound on'):say('Couper le son','Mute'));
 $('#sound').setAttribute('aria-pressed',String(!muted));
 $('#galleryTitle').textContent=say('Dix prises.','Ten takes.');
 label($('#dismissGallery'),say('Fermer','Close'));
 $('#shuffle').textContent=say('Au hasard ↗','At random ↗');
 label($('#help .close'),say('Fermer','Close'));
 $('#helpTitle').textContent=say('Le micro','Mic settings');
 $('#retry').textContent=say('Réessayer','Try again');$('#dismiss').textContent=say('Continuer sans micro','Continue without mic');
 micCopy();movieText()
}
for(const code of languages)$('#'+code).onclick=()=>{lang=code;save('lang',code);labels()};
function enableAudio(){
 try{
  if(!audio||audio.state==='closed')audio=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state!=='running')audio.resume().catch(()=>{});
  return audio
 }catch{return null}
}
function hush(){
 if(sfx){sfx.onended=null;try{sfx.stop()}catch{}sfx.disconnect();sfx=null}
}
let foley;
function playFoley(){
 const key=serial;
 if(muted||!audio||!foley)return;
 foley.then(data=>data&&audio.decodeAudioData(data.slice(0))).then(buf=>{
  if(!buf||key!==serial||mode!=='flight'||muted||card.hidden||document.hidden)return;
  const offset=take.currentTime;
  if(offset>=buf.duration)return;
  hush();const sound=audio.createBufferSource();sfx=sound;sound.buffer=buf;sound.connect(audio.destination);
  sound.onended=()=>{sound.disconnect();if(sfx===sound)sfx=null};sound.start(0,offset)
 }).catch(()=>{})
}
$('#sound').onclick=()=>{muted=!muted;if(muted)hush();else enableAudio();labels()};
function note(code,ms=0){
 clearTimeout(quietTimer);notice=code;micCopy();if(code)card.removeAttribute('data-quiet');
 if(ms)quietTimer=setTimeout(()=>{notice='';micCopy()},ms)
}
// Pressure has a low visual threshold, then a separate release threshold.
// Replay only the unfinished part of the actual shot, never the reveal.
const yearRail=$('#yearRail');
const range=[.58,.51,.36,.66,.40,.41,.38,.72,.74,.72];
let effort=0,aim=0,lastAir=0,lastStep=0,animation=0,lastSeek=0,weakPuffs=0;
function resetPull(carry=false){
 cancelAnimationFrame(animation);animation=0;
 effort=aim=lastAir=lastStep=lastSeek=0;
 if(take)take.onseeked=null;
 if(idle&&idle.playbackRate!==1)idle.playbackRate=1;
 if(!carry){
   yearRail.style.removeProperty('transform');
   card.removeAttribute('data-pull');framing.press(null);
   if(mode==='ready'&&take?.paused&&take.currentTime>.009)try{take.currentTime=0}catch{}
 }
}
function tug(now){
 animation=0;
 if(mode!=='ready'||micMode!=='listening'||document.hidden||gallery.open||help.open||card.hidden){
  resetPull();return
 }
 const dt=Math.max(1,Math.min(140,now-(lastStep||now-22)));lastStep=now;
 if(now-lastAir>735){resetPull();return}
 if(lastSeek&&now-lastAir>94)aim=0;
 if(now-lastAir>150)aim=0;
 effort+=(aim-effort)*(1-Math.exp(-dt/(aim>effort?50:165)));
 if(effort<.018&&aim<.018){resetPull();return}
 if(!card.hasAttribute('data-pull'))card.setAttribute('data-pull','');
 yearRail.style.transform='translate3d(0,'+(-100*(.195+.64*effort))+'%,0)';
 const rolling=[1,4,8].includes(scene);
 if(rolling){
   // Keep the tracking shots moving in the right direction.
   const rate=1+1.6*effort;
   if(Math.abs(idle.playbackRate-rate)>.05)idle.playbackRate=rate
 }else if(!take.seeking&&take.readyState>=2&&take.paused&&now-lastSeek>39){
   const next=range[scene]*effort;
   if(Math.abs(take.currentTime-next)>.022){
    lastSeek=now;
    const token=serial;
    take.onseeked=()=>{
      if(token===serial&&mode==='ready'&&effort>.016&&micMode==='listening'&&take.readyState>=2)framing.press(take)
    };
    try{take.currentTime=next}catch{}
   }
 }
 animation=requestAnimationFrame(tug)
}
function pushAir(v){
 if(reduced.matches||micMode!=='listening'||mode!=='ready'||v<.05)return;
 const t=performance.now();
 aim=Math.max(v,aim*Math.exp(-(t-lastAir)/82));lastAir=t;
 if(!animation)animation=requestAnimationFrame(tug)
}

const meterScale=[.32,.68,.85,1,.77,.53,.27];
const input=microphone({
 state(v,reason){
  micMode=v;
  if(v==='prep'||v==='listening')micWanted=true;
  if(v==='listening')revealCard();else card.removeAttribute('data-quiet');
  if(reason)micWanted=false;
  if(reason==='suspended'&&audio){
   audio.close().catch(()=>{});audio=null
  }
  if(v==='off'){if(mode==='ready')resetPull();bars.forEach(b=>b.style.removeProperty('transform'));$('#sources').hidden=true;choice.replaceChildren();if(reason)lastDevice=''}
  note(reason||(v==='request'?'request':''),reason&&reason!=='denied'&&reason!=='blocked'?7000:0)
 },
 devices(devices,id){
  $('#sources').hidden=devices.length<2;
  choice.replaceChildren();
  if(!id)choice.add(new Option(say('Par défaut','Default'),''));
  devices.forEach((v,i)=>choice.add(new Option(v.label||'Mic '+(i+1),v.deviceId)));
  choice.value=id
 },
 meter(level,raw=0){
  if(micMode!=='listening'||mode!=='ready')return;
  pushAir(level);const v=clamp(Math.max(level,raw*.8));
  bars.forEach((b,i)=>b.style.transform='scaleY('+(.13+.85*meterScale[i]*Math.min(1,v*1.7))+')')
 },
 nudge(){if(!notice&&mode==='ready'&&++weakPuffs===2){note('weak',1350);weakPuffs=0;revealCard()}},
 signal(ok){if(!ok)note('silent');else if(notice==='silent')note('')},
 canListen:()=>!document.hidden&&mode==='ready'&&!card.hidden&&!gallery.open&&!help.open,
 fire:()=>trigger(true)
});
function listen(){if(mode!=='ready'||card.hidden)return;input.listen(enableAudio(),lastDevice);if(!game)primeMovie()}
// Remember the choice only within this visit. Release the hardware during
// the film and when hidden, then re-open it when the card becomes active.
function restoreMic(){
 if(micWanted&&!input.active&&!document.hidden&&!card.hidden&&mode==='ready')listen()
}
function turnOff(){micWanted=false;input.close()}
mic.onclick=e=>{
 e.stopPropagation();ignoreTapUntil=performance.now()+500;
 if(input.active)turnOff();else listen()
};
choice.onchange=()=>{lastDevice=choice.value;input.close();listen()};
$('#settings').onclick=()=>{
 const app=/Instagram|FBAN|FBAV|GSA\/|; wv\)|WhatsApp|Snapchat|LinkedIn/.test(navigator.userAgent)||window.top!==window;
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform);
 $('#steps').textContent=app?say('Ouvrez ce lien dans Safari ou Chrome depuis le menu de l’application.','Open this link in Safari or Chrome from the app menu.'):
  apple?say('Dans Safari, ouvrez le menu de la page, puis les réglages du site. Pour le microphone, choisissez « Autoriser ».','In Safari, open the page menu, then Website Settings. Set Microphone to Allow.'):
  say('Ouvrez les paramètres du site à côté de la barre d’adresse. Autorisez le micro pour soupiir.com.','Open site settings beside the address bar. Allow microphone access for soupiir.com.');
 $('#systemHelp').textContent=say('Vérifiez aussi l’accès de votre navigateur au micro dans les réglages de l’appareil. Le souffle est analysé sur place, sans enregistrement.','Also check the microphone permission for your browser in device settings. Your breath is analysed on this device. Nothing is recorded.');
 help.showModal()
};
$('#retry').onclick=()=>{help.close();lastDevice='';listen()};
$('#dismiss').onclick=e=>{e.preventDefault();help.close();trigger(false)};
for(const d of [gallery,help])d.onclick=e=>{if(e.target===d)d.close()};

// Separate native loops keep 2027 out of sight even when timers are throttled.
function stopTimers(){[holdTimer,cutTimer,offlineTimer,tickTimer].forEach(clearTimeout)}
function detachFootage(){
 resetPull();weakPuffs=0;framing.stop();
 preloadRequest?.abort();preloadRequest=null;
 if(bufferedURL){URL.revokeObjectURL(bufferedURL);bufferedURL=null}
 for(const v of [idle,take]){
  if(!v)continue;
  v.onended=v.onplaying=v.onerror=v.ontimeupdate=null;
  v.pause();v.removeAttribute('src');v.load()
 }
}
function release(){
 ++serial;stopTimers();detachFootage();hush();
 if(input.active)input.close()
}
function counter(s){
 if(clock.textContent===s)return;
 clock.textContent=s;clock.classList.remove('tick');void clock.offsetWidth;clock.classList.add('tick')
}
function video(src,previous,defer=false){
 const v=previous||document.createElement('video');v.muted=v.defaultMuted=true;v.playsInline=true;
 inline(v);v.setAttribute('muted','');
 v.preload=defer?'none':'auto';v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.src=src;return v
}
function resumeLoop(){
 if(mode==='ready'&&!card.hidden&&!document.hidden&&!reduced.matches&&!gallery.open)idle.play().catch(()=>{})
}
function showScene(index){
 const rev=++serial;
 picture.style.visibility='';
 stopTimers();hush();
 detachFootage();
 if(gallery.open)gallery.close();
 scene=index;mode='ready';wished=false;card.dataset.take=num(scene);
 card.querySelector('header').inert=false;card.querySelector('footer').inert=false;$('#strip').inert=false;
 card.dataset.phase=mode;
 card.removeAttribute('data-cut');card.removeAttribute('data-wish');
 card.toggleAttribute('data-game',game);$('#strip').hidden=!game;
 picture.removeAttribute('aria-disabled');$('#console').inert=false;$('#langs').inert=false;
 counter(reduced.matches?'23:59:60':'23:59:59');
 tickTimer=setTimeout(()=>{if(mode==='ready')counter('23:59:60')},900);
 const path='takes/'+media[scene];
 still=new Image();still.alt='';still.fetchPriority='high';still.src=path+'.webp';
 idle=video(path+'-loop.mp4',idle);idle.loop=true;
 take=video(path+'.mp4',take,game);take.className='action';
 // In the game the same decoder switches clips often. Buffer one complete
 // release locally so a stalled range request cannot interrupt the reveal.
 if(game&&window.AbortController&&URL.createObjectURL){
  preloadRequest=new AbortController();
  fetch(path+'.mp4',{signal:preloadRequest.signal}).then(r=>r.ok?r.blob():null).then(file=>{
   if(!file?.size||rev!==serial||mode!=='ready')return;
   bufferedURL=URL.createObjectURL(file);
   take.src=bufferedURL;take.preload='auto'
  }).catch(()=>{}) // A tap can still start the regular URL.
 }
 idle.onplaying=()=>{if(serial===rev&&!take.classList.contains('playing'))framing.run(idle)};
 take.onplaying=()=>{
  if(serial!==rev||mode!=='flight')return;
  if(take.classList.contains('playing')){framing.run(take);return}
  clearTimeout(offlineTimer);
  idle.pause();take.classList.add('playing');framing.press(null);framing.run(take);
  idle.onplaying=null;idle.removeAttribute('src');idle.load();
  playFoley();
  offlineTimer=setTimeout(()=>{if(serial===rev)finishScene()},7200)
 };
 take.ontimeupdate=()=>{if(serial===rev&&mode==='flight'&&take.currentTime>=mark[scene])wish()};
 take.onended=()=>{if(rev===serial)finishScene()};
 take.onerror=()=>{
  if(rev!==serial)return;
  if(bufferedURL){
   URL.revokeObjectURL(bufferedURL);bufferedURL=null;take.src=path+'.mp4';
   if(mode==='flight')take.play().catch(()=>{if(rev===serial)failSoft()})
  }else if(mode==='flight')failSoft()
 };
 picture.classList.remove('fresh');picture.replaceChildren(framing.canvas,idle,take);framing.start(scene,still);void picture.offsetWidth;picture.classList.add('fresh');
 foley=fetch(path+'.mp3',{credentials:'same-origin'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 labels();if(input.active)input.rearm();else restoreMic();revealCard();resumeLoop()
}
function trigger(actual=false){
 if(mode!=='ready'||card.hidden||gallery.open||help.open||document.hidden)return false;
 const rev=serial;
 if(game&&!bufferedURL)preloadRequest?.abort();
 start=performance.now();mode='flight';card.dataset.phase=mode;
 resetPull(true);
 card.querySelector('header').inert=true;card.querySelector('footer').inert=true;$('#strip').inert=true;
 picture.setAttribute('aria-disabled','true');$('#console').inert=true;$('#langs').inert=true;
 clearTimeout(tickTimer);
 if(!game){if(input.active)input.close();primeMovie()}
 if(!actual)enableAudio();
 micCopy();
 if(reduced.matches)idle.pause();
 offlineTimer=setTimeout(()=>{if(rev===serial)failSoft()},4800);
 take.play().catch(()=>{if(rev===serial&&mode==='flight'&&!document.hidden)failSoft()});
 return true
}
function wish(){
 if(wished||mode!=='flight')return;
 wished=true;yearRail.style.removeProperty('transform');card.removeAttribute('data-pull');counter('00:00:00');card.setAttribute('data-wish','');micCopy();
 if(game){completed.add(scene);save('seen',[...completed].join(','))}
}
function failSoft(){
 if(mode!=='flight')return;
 idle.pause();take.pause();wish();clearTimeout(offlineTimer);
 picture.style.visibility='hidden';holdTimer=setTimeout(finishScene,900)
}
function finishScene(){
 if(mode!=='flight'||card.hasAttribute('data-cut')||document.hidden)return;
 clearTimeout(offlineTimer);clearTimeout(holdTimer);wish();
 if(game){
  holdTimer=setTimeout(()=>{
   picture.style.visibility='';
   let n=(scene+1)%10;
   if(completed.size<10)while(completed.has(n))n=(n+1)%10;
   showScene(n)
  },350);
  return
 }
 card.setAttribute('data-cut','');
 const rev=serial;
 cutTimer=setTimeout(()=>filmReady.then(()=>{
  if(serial!==rev||mode!=='flight')return;
  picture.style.visibility='';play()
 }),reduced.matches?80:520)
}
function restoreCard(){
 picture.style.visibility='';showScene(game?scene:first)
}
function goTo(i){
 if(!movie.hidden)return;
 game=true;showScene((i+10)%10);
 if(!matchMedia('(pointer:coarse)').matches)picture.focus({preventScroll:true})
}
function openGallery(){
 if(mode!=='ready'||gallery.open)return;
 idle.pause();
 if(embed&&player&&movie.hidden){screenBox.replaceChildren();player=null;playerReady=false}
 $('#tiles').replaceChildren(...all.map(i=>{
  const button=document.createElement('button'),fig=document.createElement('figure'),img=new Image(),id=document.createElement('span');
  img.alt='';img.src='takes/thumb/'+media[i]+'.webp';fig.append(img);
  id.textContent=num(i);id.className='num';
  button.append(fig,id);label(button,num(i)+' — '+nameOf(i));
  button.classList.toggle('current',game&&scene===i);
  button.onclick=()=>goTo(i);return button
 }));
 gallery.showModal()
}
gallery.onclose=()=>{if(!gallery.open){$('#tiles').replaceChildren();if(input.active)input.rearm();revealCard();resumeLoop()}};
$('#dismissGallery').onclick=()=>gallery.close();
$('#shuffle').onclick=()=>goTo(roll(all.filter(i=>i!==scene)));
$('#catalog').onclick=openGallery;$('#prev').onclick=()=>goTo(scene-1);$('#next').onclick=()=>goTo(scene+1);
$('#more').onclick=()=>{
 if(!game){openGallery();return}
 game=false;picture.style.visibility='';showScene(first)
};
$('#encore').onclick=()=>{goBack();openGallery()};
$('#sigh').onclick=()=>{if(!['prep','request'].includes(micMode))trigger(false)};
// Once armed, leave the frame alone. Touching it only recalls navigation.
let quietUI;
function revealCard(){
 clearTimeout(quietUI);card.removeAttribute('data-quiet');
 if(micMode==='listening'&&mode==='ready')quietUI=setTimeout(()=>{
  if(micMode==='listening'&&mode==='ready'&&!gallery.open&&!help.open&&!notice&&!card.hidden)
   card.setAttribute('data-quiet','')
 },2550)
}
card.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&micMode==='listening')revealCard()});
card.addEventListener('pointerdown',()=>{if(micMode==='listening')revealCard()});
card.addEventListener('focusin',()=>{if(micMode==='listening')revealCard()});
window.addEventListener('keydown',e=>{if(e.key==='Tab'&&micMode==='listening')revealCard()});
function tapEnabled(){return !input.active&&!staleTap&&performance.now()>=ignoreTapUntil}
picture.onclick=()=>{if(tapEnabled())trigger(false)};
card.addEventListener('click',e=>{
 if(e.target.closest('button,a,select,label,nav,#guidance')||!tapEnabled())return;
 trigger(false)
});
let origin=null;
picture.addEventListener('pointerdown',e=>{staleTap=false;origin=game&&mode==='ready'?[e.clientX,e.clientY]:null});
picture.addEventListener('pointercancel',()=>origin=null);
picture.addEventListener('pointerup',e=>{
 if(!origin)return;
 const x=e.clientX-origin[0],y=e.clientY-origin[1];origin=null;
 if(Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.3){staleTap=true;setTimeout(()=>staleTap=false,380);goTo(scene+(x<0?1:-1))}
});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||card.hidden||gallery.open||help.open||e.altKey||e.ctrlKey||e.metaKey||e.target===choice)return;
 if(e.key==='Escape'){if(input.active)turnOff();else if(game)$('#more').click()}
 if(game&&mode==='ready'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();goTo(scene+(e.key==='ArrowRight'?1:-1))}
 if((e.key===' '||e.key==='Enter')&&e.target===document.body){e.preventDefault();if(tapEnabled())trigger(false)}
});
function suspend(){
 if(input.active)input.close();
 idle.pause();take.pause();hush()
}
document.addEventListener('visibilitychange',()=>{
 if(card.hidden)return;
 if(document.hidden){suspend();return}
 if(mode==='ready'){resumeLoop();restoreMic()}
 else if(take.ended||take.error||picture.style.visibility==='hidden')finishScene();
 else take.play().catch(failSoft)
});
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',e=>{if(e.persisted&&!card.hidden)restoreCard()});
reduced.addEventListener?.('change',()=>reduced.matches?idle.pause():resumeLoop());
showScene(scene);
if(game&&!all.includes(forced))openGallery();
