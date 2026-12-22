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
const titlePairs=[['L’affiche','The poster'],['Le dossard','The bib'],['Le jury','The judges'],['Le départ','Departures'],['Sur le fil','Photo finish'],['Le journal','The paper'],['Le relais','The relay'],['La fanfare','The brass band'],['Le mouton noir','Black sheep'],['Heures sup.','Overtime']];
const lines=[
 ['Place à la suite.','On with the show.'],
 ['À votre rythme.','At your own pace.'],
 ['À l’unanimité.','Unanimous.'],
 ['Il était temps.','About time.'],
 ['D’un souffle.','By a nose.'],
 ['Édition spéciale.','Special edition.'],
 ['On refait surface.','Up for air.'],
 ['En toute discrétion.','Quietly, of course.'],
 ['On a recompté.','We counted twice.'],
 ['Le dernier éteint.','Last one out.']
];
const media=['01','02','03','04-flap','05','06-paper','07-pool','08-lift','08','10-office'];
const thumbnail=i=>'takes/thumb/'+media[i]+'.webp';
const poses=new Map();
function pose(i){
 if(!poses.has(i)){
  const img=new Image();img.alt='';img.src='cycles/'+num(i)+'.webp?v=40';poses.set(i,img)
 }
 return poses.get(i)
}
const all=titlePairs.map((_,i)=>i),num=i=>String(i+1).padStart(2,'0');
const nameOf=i=>say(...titlePairs[i]);
const roll=a=>a[Math.floor(Math.random()*a.length)];
// Keep track of presented takes separately from successful reveals.
// Explicit selections count too. Opening the contact sheet does not.
const valid=k=>[...new Set(read(k).split(',').filter(Boolean).map(Number).filter(i=>all.includes(i)))];
const completed=new Set(valid('played40'));
let bag=valid('cast40'),previous=Number(read('last','-1')),pending=-1;
function choose(except=previous){
 const pool=bag.filter(i=>i!==except);
 const left=pool.length?pool:all.filter(i=>i!==except);
 const unplayed=left.filter(i=>!completed.has(i));
 return roll(unplayed.length?unplayed:left)
}
function remember(i){
 if(!bag.length)bag=all.slice();
 bag=bag.filter(v=>v!==i);previous=i;
 save('cast40',bag.join(','));save('last',i)
}
const forced=Number(options.get('scene'))-1;
let game=options.get('more')==='1';
let scene=all.includes(forced)?forced:choose(),mode='ready',start=0;
const clock=$('#count'),gallery=$('#gallery'),help=$('#help'),picture=$('#picture');
const mic=$('#mic'),choice=$('#inputChoice'),bars=[...document.querySelectorAll('#meter i')];
const again=$('#again');
let holdTimer,cutTimer,offlineTimer,tickTimer;
let track,still,wished=false,serial=0,audio=null,sfx=null,muted=false;
let micWanted=false,ignoreTapUntil=0;
let micMode='off',notice='',lastDevice='',quietTimer=0,staleTap=false;
const label=(el,text)=>el.setAttribute('aria-label',text);
function movieText(){
 const film=preview?say('Extrait','Teaser'):'Showreel';
 $('#play span').textContent=film;
 label(movie,preview?say('Extrait','Teaser'):'Showreel');
 $('#openFilm').textContent=preview?say('Ouvrir l’extrait ↗','Open teaser ↗'):say('Ouvrir sur Vimeo ↗','Open on Vimeo ↗');
 $('#unmute span').textContent=soundHelp.hasAttribute('data-play')?say('Lire avec le son','Play with sound'):say('Activer le son','Enable sound');
 label($('#stop'),say('Fermer et jouer une autre prise','Close and play another take'));
 $('#stop span').textContent=say('Autre prise','Next take');
 $('#end a').textContent='soupiir.com ↗';
 $('.last .reset').textContent='2027';
 $('.last h2').textContent=say('Une belle année à vous.','Here’s to a good year.');
 $('#encore').textContent=say('Jouer une autre prise →','Play another take →');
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
  weak:say('Un peu plus longtemps.','A little longer.')
 };
 $('#message').textContent=err[notice]||'';
 $('#settings').hidden=!['denied','blocked','unsupported','unavailable','busy'].includes(notice);
 $('#settings').textContent=say('Réglages ↗','Mic settings ↗');
 $('#sources span').textContent=say('Changer de micro ▾','Switch mic ▾');
 label(choice,say('Choix du micro','Choose microphone'));
 $('#micLabel').textContent=live?say('Micro activé','Mic on'):micMode==='prep'?say('Réglage…','Calibrating…'):on?say('Annuler','Cancel'):game?say('Jouer au micro','Play with mic'):say('Activer le micro','Enable mic');
 label(mic,live?say('Micro activé. Couper le micro','Mic on. Turn mic off'):on?say('Annuler','Cancel'):game?say('Jouer au micro','Play with mic'):say('Activer le micro','Enable mic'));
 mic.setAttribute('aria-pressed',String(live));
 $('.micicon').toggleAttribute('hidden',on);$('.cancel').toggleAttribute('hidden',!on);
 card.dataset.micState=micMode;
 picture.setAttribute('aria-disabled',String(on||mode==='flight'));
 label(picture,mode==='after'?say('Prise suivante','Next take'):on?nameOf(scene):nameOf(scene)+' — '+say('Passer en 2027 sans micro','Enter 2027 without a mic'));
 $('#prompt').textContent=mode==='after'?say('Suivante','Next'):say('Sans micro','Skip mic');
 $('#again span').textContent=live?say('Soufflez encore','Sigh again'):say('Encore une','One more');
 const heading=mode==='after'?'':mode==='flight'?(wished?say(...lines[scene]):''):
   micMode==='prep'?say('Un instant…','One moment…'):
   live?say('Un soupir suffit.','Just a sigh.'):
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
 $('#position').textContent=nameOf(scene);
 $('#again span').textContent=say('Encore une','One more');
 label(again,say('Jouer une autre prise','Play another take'));
 $('#backCard').hidden=!game;
 $('#backCard').textContent=say('La carte','The card');
 $('#more .txt').textContent=game?completed.size+' / 10':say('Jouer les 10 prises','Play all 10');
 $('#more').setAttribute('aria-haspopup','dialog');
 label($('#more'),game?say('Toutes les prises, '+completed.size+' sur 10 jouées','All takes, '+completed.size+' of 10 played'):say('Jouer les dix prises','Play all ten takes'));
 label($('#sound'),muted?say('Activer le son','Sound on'):say('Couper le son','Mute'));
 $('#sound').setAttribute('aria-pressed',String(!muted));
 $('#galleryTitle').textContent=say('Dix prises','Ten takes');
 $('#galleryHint').textContent=say('Un soupir par prise.','One sigh per take.');
 $('#status').textContent=game?nameOf(scene)+say('. Prise ','. Take ')+num(scene)+say(' sur dix.',' of ten.'):'';

 label($('#dismissGallery'),say('Fermer','Close'));
 $('#shuffle').textContent=say('Jouer au hasard →','Shuffle →');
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
function playFoley(offset){
 const key=serial;
 if(muted||!audio||!foley)return;
 foley.then(data=>data&&audio.decodeAudioData(data.slice(0))).then(buf=>{
  if(!buf||key!==serial||mode!=='flight'||muted||card.hidden||document.hidden)return;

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
let effort=0,aim=0,lastAir=0,lastStep=0,animation=0,weakPuffs=0;
function resetPull(carry=false){
 cancelAnimationFrame(animation);animation=0;
 effort=aim=lastAir=lastStep=0;
 track?.pressure(0);
 if(!carry){yearRail.style.removeProperty('transform');card.removeAttribute('data-pull')}
}
function tug(now){
 animation=0;
 if(mode!=='ready'||micMode!=='listening'||document.hidden||gallery.open||help.open||card.hidden){
  resetPull();return
 }
 const dt=Math.max(1,Math.min(140,now-(lastStep||now-22)));lastStep=now;
 if(now-lastAir>735){resetPull();return}

 if(now-lastAir>150)aim=0;
 effort+=(aim-effort)*(1-Math.exp(-dt/(aim>effort?50:165)));
 if(effort<.018&&aim<.018){resetPull();return}
 if(!card.hasAttribute('data-pull'))card.setAttribute('data-pull','');
 yearRail.style.transform='translate3d(0,'+(-100*(.195+.64*effort))+'%,0)';
 track?.pressure(effort);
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
 canListen:()=>!drag&&!document.hidden&&(mode==='ready'||mode==='after')&&!card.hidden&&!gallery.open&&!help.open,
 fire:()=>trigger(true)
});
function listen(){if(mode==='flight'||card.hidden)return;input.listen(enableAudio(),lastDevice);if(!game)primeMovie()}
// Remember the choice only within this visit. Release the hardware during
// the film and when hidden, then re-open it when the card becomes active.
function restoreMic(){
 if(micWanted&&!input.active&&!document.hidden&&!card.hidden&&mode!=='flight')listen()
}
function turnOff(){micWanted=false;input.close();revealCard()}
mic.onclick=e=>{
 e.stopPropagation();ignoreTapUntil=performance.now()+500;
 clearTimeout(holdTimer);if(input.active)turnOff();else listen()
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

// Only the visible take owns a frame cache.
function stopTimers(){[holdTimer,cutTimer,offlineTimer,tickTimer].forEach(clearTimeout)}
function detachFootage(){
 resetPull();weakPuffs=0;framing.stop();
 track?.stop();track=null
}
function release(){
 ++serial;stopTimers();detachFootage();hush();
 if(input.active)input.close()
}
function counter(s){
 if(clock.textContent===s)return;
 clock.textContent=s;clock.classList.remove('tick');void clock.offsetWidth;clock.classList.add('tick')
}
function resumeLoop(){
 if(!card.hidden&&!document.hidden&&!gallery.open)track?.resume()
}
function showScene(index,record=true){
 if(record)remember(index);pending=-1;again.hidden=true;
 cancelSwipe();
 const rev=++serial;
 picture.style.visibility='';
 stopTimers();hush();
 detachFootage();
 if(gallery.open)gallery.close();
 scene=index;mode='ready';wished=false;card.dataset.take=num(scene);
 card.querySelector('header').inert=false;card.querySelector('footer').inert=false;$('#strip').inert=false;
 card.dataset.phase=mode;
 card.removeAttribute('data-cut');card.removeAttribute('data-wish');card.removeAttribute('data-quiet');
 card.toggleAttribute('data-game',game);$('#strip').hidden=!game;
 picture.removeAttribute('aria-disabled');$('#console').inert=false;$('#langs').inert=false;
 counter(reduced.matches?'23:59:60':'23:59:59');
 tickTimer=setTimeout(()=>{if(mode==='ready')counter('23:59:60')},900);
 const path='takes/'+media[scene];
 still=pose(scene);still.fetchPriority='high';
 if(game&&!navigator.connection?.saveData){
  setTimeout(()=>{if(rev===serial&&!card.hidden){
   for(const i of [(scene+1)%10,(scene+9)%10])pose(i)
  }},320)
 }
 picture.classList.remove('fresh');picture.replaceChildren(framing.canvas);
 framing.start(scene,still);void picture.offsetWidth;picture.classList.add('fresh');
 track=motionTrack(index,'cycles/'+num(scene)+'.mp4?v=40',
  offset=>{if(rev===serial)playFoley(offset)},
  ()=>{if(rev===serial)wish()},
  ()=>{if(rev===serial&&mode==='flight')finishScene()},
  ()=>{if(rev===serial)failSoft()});
 foley=fetch(path+'.mp3',{credentials:'same-origin'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 labels();if(input.active)input.rearm();else restoreMic();revealCard();resumeLoop()
}
function trigger(actual=false){
 if(mode==='after'&&game&&!card.hidden&&!gallery.open&&!help.open&&!document.hidden){
  goTo(pending>=0?pending:choose(scene));
  if(actual){
   // A second deliberate breath should play the next take in one go.
   // First show its starting pose. Any navigation cancels the carry.
   const rev=serial;
   holdTimer=setTimeout(()=>{
    if(serial===rev&&mode==='ready'&&micMode==='listening'&&!card.hidden&&!document.hidden&&!gallery.open&&!help.open)trigger(true)
   },920)
  }
  return true
 }
 if(mode!=='ready'||card.hidden||gallery.open||help.open||document.hidden)return false;
 const rev=serial;

 cancelSwipe();start=performance.now();mode='flight';card.dataset.phase=mode;
 clearTimeout(quietUI);card.removeAttribute('data-quiet');
 resetPull(true);
 card.querySelector('header').inert=true;card.querySelector('footer').inert=true;$('#strip').inert=true;
 picture.setAttribute('aria-disabled','true');$('#console').inert=true;$('#langs').inert=true;
 clearTimeout(tickTimer);
 if(!game){if(input.active)input.close();primeMovie()}
 if(!actual)enableAudio();
 micCopy();
 offlineTimer=setTimeout(()=>{if(rev===serial&&mode==='flight'&&!document.hidden)failSoft()},14000);
 track.release();
 return true
}
function wish(){
 if(wished||mode!=='flight')return;
 wished=true;yearRail.style.removeProperty('transform');card.removeAttribute('data-pull');counter('00:00:00');card.setAttribute('data-wish','');micCopy();
 completed.add(scene);save('played40',[...completed].join(','));
 if(game){pending=choose(scene);$('#again img').src=thumbnail(pending);pose(pending)}
}
function failSoft(){
 if(mode!=='flight'||document.hidden)return;
 clearTimeout(offlineTimer);wish();
 holdTimer=setTimeout(finishScene,900)
}
function finishScene(){
 if(mode!=='flight'||card.hasAttribute('data-cut')||document.hidden)return;
 clearTimeout(offlineTimer);clearTimeout(holdTimer);wish();
 if(game){
  // Let the new year live for as long as the visitor likes. A fresh
  // exhalation, a tap without the mic, or a swipe goes to the next take.
  mode='after';card.dataset.phase=mode;
  card.querySelector('header').inert=false;card.querySelector('footer').inert=false;
  $('#strip').inert=false;$('#console').inert=false;$('#langs').inert=false;
  again.hidden=false;labels();
  if(input.active)input.rearm();else restoreMic();
  revealCard()
  return
 }
 card.setAttribute('data-cut','');
 const rev=serial;
 cutTimer=setTimeout(()=>filmReady.then(()=>{
  if(serial!==rev||mode!=='flight')return;
  picture.style.visibility='';play()
 }),reduced.matches?80:460)
}
function restoreCard(toCard=false){
 game=!toCard;
 showScene(choose(scene))
}
function goTo(i){
 if(!movie.hidden||!end.hidden)return;
 game=true;showScene((i+10)%10);
 if(!matchMedia('(pointer:coarse)').matches)picture.focus({preventScroll:true})
}
function openGallery(){
 if(mode==='flight'||gallery.open)return;
 clearTimeout(holdTimer);cancelSwipe();
 track?.pause();
 if(embed&&player&&movie.hidden){screenBox.replaceChildren();player=null;playerReady=false}
 $('#tiles').replaceChildren(...all.map(i=>{
  const button=document.createElement('button'),fig=document.createElement('figure'),img=new Image(),id=document.createElement('span');
  img.alt='';img.src=completed.has(i)?'takes/revealed/'+num(i)+'.webp':thumbnail(i);fig.append(img);
  const title=document.createElement('span');title.textContent=nameOf(i);title.className='shotName';
  const played=completed.has(i);
  button.classList.toggle('seen',played);
  id.textContent=num(i);id.className='num';
  button.append(fig,id,title);label(button,num(i)+' — '+nameOf(i)+(played?say(', déjà jouée',', played'):''));
  button.classList.toggle('current',game&&scene===i);
  button.onclick=()=>goTo(i);return button
 }));
 gallery.showModal();gallery.scrollTop=0
}
gallery.onclose=()=>{if(!gallery.open){if(previous!==scene)remember(scene);$('#tiles').replaceChildren();if(input.active)input.rearm();revealCard();resumeLoop()}};
$('#dismissGallery').onclick=()=>gallery.close();
$('#shuffle').onclick=()=>goTo(choose(scene));
$('#catalog').onclick=openGallery;$('#prev').onclick=()=>goTo(scene-1);$('#next').onclick=()=>goTo(scene+1);
$('#more').onclick=openGallery;
$('#backCard').onclick=()=>restoreCard(true);
$('#encore').onclick=()=>goBack();
again.onclick=()=>trigger(false);
$('#sigh').onclick=()=>{if(!['prep','request'].includes(micMode))trigger(false)};
// Once armed, leave the frame alone. Touching it only recalls navigation.
let quietUI;
function revealCard(){
 clearTimeout(quietUI);card.removeAttribute('data-quiet');
 if(micMode==='listening'&&mode==='ready')quietUI=setTimeout(()=>{
  if(micMode==='listening'&&mode==='ready'&&!gallery.open&&!help.open&&!notice&&!card.hidden)
   card.setAttribute('data-quiet','')
 },game?3500:2900)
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
// The same canvas follows the finger. Render the neighbouring pose with its
// portrait crop so the incoming frame and the film share the same composition.
const neighbour=$('#neighbour');
let drag=null,slide=0,peek=-1;
function cancelSwipe(){
 drag=null;peek=-1;slide++;
 for(const el of [picture,neighbour]){
  el.getAnimations?.().forEach(a=>a.cancel());
  el.style.removeProperty('transform')
 }
 neighbour.replaceChildren();neighbour.hidden=true;
 card.removeAttribute('data-drag')
}
function posterAt(i){
 if(peek===i)return;
 peek=i;const img=pose(i),target=document.createElement('canvas');
 const key=slide;
 function show(){if(key===slide&&peek===i){
  framing.preview(target,img,i);
  neighbour.replaceChildren(target)
 }}
 if(img.complete&&img.naturalWidth)show();else img.addEventListener('load',show,{once:true});
 neighbour.hidden=false
}
function move(x){return 'translate3d('+x+'px,0,0)'}
picture.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||!game||mode==='flight')return;
 clearTimeout(holdTimer);
 cancelSwipe();staleTap=false;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,at:e.timeStamp,v:0,dx:0};
 try{picture.setPointerCapture(e.pointerId)}catch{}
});
picture.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.dx&&Math.abs(dx)<7)return;
 if(!drag.dx&&Math.abs(dx)<Math.abs(dy)*1.1){cancelSwipe();return}
 const dt=e.timeStamp-drag.at;
 if(dt>0)drag.v=.3*drag.v+.7*(e.clientX-drag.last)/dt;
 drag.at=e.timeStamp;drag.last=e.clientX;drag.dx=dx;
 card.setAttribute('data-drag','');
 const direction=dx<0?1:-1;
 if(reduced.matches)return;
 posterAt((scene+direction+10)%10);
 picture.style.transform=move(dx);
 neighbour.style.transform=move(dx+direction*picture.offsetWidth);
});
function endSwipe(e){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 const x=e.clientX-d.x,y=e.clientY-d.y;
 if(!d.dx&&Math.abs(x)<9){cancelSwipe();return}
 staleTap=true;const guard=++slide;setTimeout(()=>{if(slide>=guard)staleTap=false},360);
 const w=picture.offsetWidth,dir=x<0?1:-1;
 const fast=e.timeStamp-d.at<85&&Math.abs(d.v)>.46&&d.v*x>0;
 const commit=e.type==='pointerup'&&Math.abs(x)>Math.abs(y)*1.08&&
   (Math.abs(x)>Math.min(88,w*.16)||fast&&Math.abs(x)>18);
 if(commit){
  const next=(scene+dir+10)%10;
  goTo(next);
  if(!reduced.matches&&d.dx){
   picture.classList.remove('fresh');
   picture.animate([{transform:move(dir*Math.max(0,w-Math.abs(x)))},{transform:move(0)}],
    {duration:Math.min(240,110+140*(1-Math.abs(x)/w)),easing:'cubic-bezier(.15,.83,.3,1)'})
  }
 }else{
  cancelSwipe();
  if(d.dx&&!reduced.matches)picture.animate([{transform:move(d.dx)},{transform:move(0)}],
   {duration:175,easing:'cubic-bezier(.18,.75,.22,1)'})
 }
}
picture.addEventListener('pointercancel',endSwipe);
picture.addEventListener('pointerup',endSwipe);
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||card.hidden||gallery.open||help.open||e.altKey||e.ctrlKey||e.metaKey||e.target===choice)return;
 if(e.key==='Escape'){if(input.active)turnOff();else if(game&&mode!=='flight')restoreCard(true)}
 if(game&&mode!=='flight'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();goTo(scene+(e.key==='ArrowRight'?1:-1))}
 if((e.key===' '||e.key==='Enter')&&e.target===document.body){e.preventDefault();if(tapEnabled())trigger(false)}
});
function suspend(){
 if(mode==='ready')clearTimeout(holdTimer);
 if(input.active)input.close();
 track?.pause();hush()
}
document.addEventListener('visibilitychange',()=>{
 if(card.hidden)return;
 if(document.hidden){suspend();return}
 resumeLoop();
 if(mode!=='flight')restoreMic();
 else if(!card.hasAttribute('data-cut')){
  clearTimeout(offlineTimer);
  offlineTimer=setTimeout(failSoft,14000)
 }
});
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',e=>{if(e.persisted&&!card.hidden)showScene(scene,false)});

const directGrid=game&&!all.includes(forced);
showScene(scene,!directGrid);
if(directGrid)openGallery();
