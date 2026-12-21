'use strict';
// A single screen drives the opening strip and the complete contact sheet.
let projection=null;
// Share the same minimum viewing time across hover, touch and automatic playback.
// Don't let a missing or slow poster block the animation indefinitely.
const stillUntil=new WeakMap();
function posterWait(plane){
 return Math.max(0,Math.ceil((stillUntil.get(plane)||0)-performance.now()))
}
// All grid stills share a basename with their responsive variants. A
// replacement cover uses its native width for the large projection too.
function gridPreview(cover,size){
 return cover.replace(/^grid\//,'/preview/2/'+size+'/')
}
const sheetsIcon='<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true">'+Array.from({length:9},(_,i)=>'<rect x="'+(1+i%3*7.5)+'" y="'+(1+Math.floor(i/3)*7.5)+'" width="5" height="5"/>').join('')+'</svg>';
const crossIcon='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg>';
const cinemaPlay='<svg viewBox="0 0 64 64" aria-hidden="true" class="cinema-play"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M26 21 44 32 26 43Z" fill="currentColor"/></svg>';
const cineArrow='<svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 11h19M13 3l8 8-8 8"/></svg>';
function projectionMarkup(full){
 const note=full?'<p class="cine-note"></p>':'';
 const lead='<div class="deck"><a data-route class="projector"><div class="negative"></div><div class="burn"></div><div class="cine-info"><span class="cine-line"></span><h1></h1></div>'+cinemaPlay+'</a><div class="frame-controls"><button class="prev-frame" aria-label="Previous project">'+cineArrow+'</button><output class="frame-tally"></output><button class="next-frame" aria-label="Next project">'+cineArrow+'</button></div>'+note+'</div>';
 return '<section class="cinema '+(full?'contact-sheet index':'feature')+'" aria-label="'+(full?'Project index':'Selected films')+'">'+lead+'<div class="proofs"><div class="frames" id="results"></div></div></section>'
}
function mountProjection(items,full,startN){
 const shell=$('.cinema'),strip=shell.querySelector('.frames'),deck=shell.querySelector('.deck'),screen=deck.querySelector('.projector'),box=screen.querySelector('.negative'),title=screen.querySelector('h1'),line=screen.querySelector('.cine-line'),tally=deck.querySelector('.frame-tally');
 let data=[],at=-1,pending=0,hot=0,selection=0,destroyed=false,swipe=null,suppress=0;
 const arrows=deck.querySelectorAll('.frame-controls button');
 const enableMotion=()=>!blocked()&&typeof screen.animate==='function';
 const visible=()=>{const r=screen.getBoundingClientRect();return r.top<innerHeight-60&&r.bottom>document.querySelector('header').getBoundingClientRect().bottom+50};
 function resume(delay=125,once=false){
  clearTimeout(pending);
  const c=box.lastElementChild;
  if(!c||!visible()||!allowHover()||blocked()||document.hidden||viewer.open)return;
  function start(){
   pending=0;
   if(destroyed||!c.isConnected||c!==box.lastElementChild||!visible()||activePreview)return;
   const wait=posterWait(c);
   if(wait>0){pending=setTimeout(start,wait);return}
   preview(c,once||touch.matches)
  }
  pending=setTimeout(start,Math.max(delay,posterWait(c)))
 }
 function revealCell(cell,smooth=false){
  if(!cell)return;
  const r=cell.getBoundingClientRect();
  if(!full){
   if(r.left<0||r.right>innerWidth||touch.matches){
    strip.scrollTo({left:cell.offsetLeft-(strip.clientWidth-cell.offsetWidth)/2,behavior:enableMotion()&&smooth?'smooth':'instant'})
   }
   return
  }
  const ceiling=(innerWidth<=820?deck:document.querySelector('header')).getBoundingClientRect().bottom+4;
  if(r.top<ceiling||r.bottom>innerHeight-5)window.scrollBy({top:r.top-ceiling-20,behavior:enableMotion()&&smooth?'smooth':'instant'})
 }
 function setFrame(i,options={}){
  if(!data.length||destroyed)return;
  i=(i+data.length)%data.length;
  if(i===at){
   if(options.play&&activePreview?.card!==box.lastElementChild)resume(75,!!options.once);
   return
  }
  const old=at,way=options.dir||(i>old?1:-1),first=old===-1,p=data[i];
  at=i;selection++;
  const seq=selection;
  clearTimeout(pending);clearTimeout(hot);
  stopPreview(false);
  const cell=strip.children[i];
  strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
  cell.setAttribute('aria-current','true');
  screen.dataset.n=p.n;
  screen.href=tileLink(p);
  screen.setAttribute('aria-label',(p.main?'Play ':'Open ')+p.title);
  screen.classList.toggle('photographs',!p.main);
  deck.querySelectorAll('.cine-info h1,.cine-line').forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
  if(full){
   const note=deck.querySelector('.cine-note');
   note.textContent=p.desc;note.hidden=!p.desc;
   if(!first&&enableMotion()&&innerWidth>820){
    note.getAnimations().forEach(a=>a.cancel());
    note.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'})
   }
  }
  title.innerHTML=filmTitle(p.title);
  title.classList.toggle('paired',p.title.includes(' — '));
  title.classList.toggle('long',p.title.length>24);
  line.innerHTML='<span>'+esc(names[p.cat])+'</span>'+(count(p)?'<i></i><span>'+esc(count(p))+'</span>':'');
  tally.textContent=pad(i+1)+' / '+pad(data.length);
  const plane=document.createElement('div');plane.className='emulsion';plane.dataset.n=p.n;
  const picture=new Image();picture.alt=p.title;picture.draggable=false;picture.fetchPriority='high';// Serve one still at the size of the selected frame. Never hydrate the entire strip in HD.
  const net=navigator.connection, width=screen.getBoundingClientRect().width;
  const pixels=width*Math.min(devicePixelRatio||1,2.5);
  const wide=!p.coverWidth&&p.n>=0&&p.n<56&&width>=555&&pixels>(p.n<12?1280:p.n===24?1060:960)
    &&!net?.saveData&&!['slow-2g','2g','3g'].includes(net?.effectiveType)&&!(net?.downlink>0&&net.downlink<4);
  const hold=p.n===99991?0:first?1500:700,limit=performance.now()+hold+1000;
  stillUntil.set(plane,limit);
  const loaded=()=>{
   stillUntil.set(plane,Math.min(limit,performance.now()+hold));
   if(!destroyed&&seq===selection&&pending)resume(0,first||!!options.once)
  };
  picture.addEventListener('load',loaded,{once:true});
  if(wide)picture.onerror=()=>{picture.onerror=null;picture.src=p.cover};
  picture.src=wide?'/preview/2/wide/'+p.n+'.webp':p.cover;
  plane.append(picture);
  const oldPlane=box.lastElementChild;
  for(const other of Array.from(box.children))if(other!==oldPlane)other.remove();
  if(oldPlane){oldPlane.getAnimations().forEach(a=>a.cancel());oldPlane.getAnimations({subtree:true}).forEach(a=>a.cancel())}
  box.append(plane);
  if(enableMotion()&&!first){
   const dur=options.offset?265:options.scrub?200:410;
   const opts={duration:dur,fill:'backwards',easing:'cubic-bezier(.2,.76,.17,1)'};
   const remaining=100-(options.offset||0);
   const edge=way>0?'inset(0 0 0 '+remaining+'%)':'inset(0 '+remaining+'% 0 0)';
   const cut=plane.animate([{clipPath:edge},{clipPath:'inset(0 0 0 0)'}],opts);
   if(!options.offset)picture.animate([{transform:'translateX('+way*6+'%) scale(1.035)'},{transform:'translateX(0) scale(1)'}],opts);
   oldPlane?.animate([{transform:'translateX('+(-way*(options.offset||0))+'%)'},{transform:'translateX('+(-way*(options.offset?100:5))+'%)'}],opts);
   title.animate([{opacity:.1,transform:'translateY(38%)'},{opacity:1,transform:'none'}],{...opts,duration:Math.min(360,dur)});
   cut.onfinish=()=>{if(seq===selection)oldPlane?.remove()}
  }else oldPlane?.remove();
  if(options.reveal)revealCell(cell,true);
  if(options.play)resume(options.scrub?130:105,!!options.once);
  else if(first&&!history.state?.sy)resume(p.n===99991?0:440,true);
 }
 function populate(subset,chosen){
  clearTimeout(pending);clearTimeout(hot);stopPreview(true);
  data=subset;at=-1;box.replaceChildren();deck.hidden=!data.length;arrows.forEach(a=>a.disabled=data.length<2);
  if(!data.length){strip.replaceChildren();return}
  strip.innerHTML=data.map((p,i)=>'<a draggable="false" class="frame" style="--i:'+i+'" href="'+esc(tileLink(p))+'" data-route data-i="'+i+'" data-n="'+p.n+'" aria-label="'+esc(p.title)+'"><img draggable="false" '+(i<12?'':'loading="lazy" ')+'alt="'+esc(p.title)+'" decoding="async" src="'+(p.n<1000?gridPreview(p.cover,'strip'):p.cover)+'"></a>').join('');
  const i=Math.max(0,data.findIndex(p=>p.n===chosen));setFrame(i);
  if(!full)revealCell(strip.children[i])
 }
 function show(i,dir){
  if(!data.length)return;
  setFrame(i,{play:true,reveal:true,dir})
 }
 arrows[0].onclick=()=>show(at-1,-1);arrows[1].onclick=()=>show(at+1,1);
 strip.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch'||swipe)return;
  const link=e.target.closest('.frame');if(!link)return;
  clearTimeout(hot);hot=setTimeout(()=>setFrame(+link.dataset.i,{play:true,scrub:true}),full?50:60)
 });
 strip.addEventListener('pointerleave',()=>clearTimeout(hot));
 strip.addEventListener('focusin',e=>{
  const link=e.target.closest('.frame');if(link&&link.matches(':focus-visible'))setFrame(+link.dataset.i,{play:true})
 });
 screen.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')resume(90)});
 screen.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!enableMotion()||full||swipe)return;
  const b=screen.getBoundingClientRect();
  screen.style.setProperty('--cx',((e.clientX-b.left)/b.width-.5)*16+'px');
  screen.style.setProperty('--cy',((e.clientY-b.top)/b.height-.5)*16+'px')
 });
 screen.addEventListener('pointerleave',()=>{screen.style.setProperty('--cx','0px');screen.style.setProperty('--cy','0px')});
 shell.addEventListener('pointerleave',e=>{
  if(e.pointerType==='touch'||touch.matches)return;
  clearTimeout(pending);pending=0;clearTimeout(hot);if(box.contains(activePreview?.card||null))stopPreview()
 });
 function press(e){
  if(!e.isPrimary||e.button!==0||data.length<2){swipe=null;return}
  if(!e.target.closest('.projector,.frame'))return;
  clearTimeout(hot);
  const isLead=!!e.target.closest('.projector');
  if(!isLead&&e.pointerType!=='touch')return;
  if(full&&isLead&&e.clientX<=52)return;
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY,start:at,time:e.timeStamp,onScreen:isLead,moved:false};
  if(!isLead&&full){
   const cell=e.target.closest('.frame');
   clearTimeout(hot);hot=setTimeout(()=>{if(swipe&&!swipe.moved){swipe.hold=true;setFrame(+cell.dataset.i,{play:true,scrub:true})}},270)
  }
 }
 function move(e){
  if(!swipe||swipe.id!==e.pointerId)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(!swipe.moved){
   if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){swipe=null;return}
   if(Math.abs(dx)<9)return;
   if(!swipe.onScreen&&full&&!swipe.hold){clearTimeout(hot);swipe=null;return}
   swipe.moved=true;
   if(!swipe.onScreen&&!full)return;
   try{shell.setPointerCapture(e.pointerId)}catch{}
  }
  if(!swipe.onScreen){
   const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('.frame');
   if(cell&&full)setFrame(+cell.dataset.i,{play:true,scrub:true});
   return
  }
  if(enableMotion()){
   const dir=dx<0?1:-1;
   if(swipe.direction!==dir){
    swipe.direction=dir;
    const adjacent=data[(swipe.start+dir+data.length)%data.length];
    screen.style.backgroundImage='url("'+adjacent.cover+'")'
   }
   box.style.transform='translate3d('+Math.max(-screen.clientWidth*.86,Math.min(screen.clientWidth*.86,dx*.88))+'px,0,0)'
  }
 }
 function release(e){
  const s=swipe;if(!s||s.id!==e.pointerId)return;
  swipe=null;
  if(shell.hasPointerCapture?.(s.id))shell.releasePointerCapture(s.id);
  const dx=e.clientX-s.x,ms=Math.max(1,e.timeStamp-s.time);
  if(s.moved){
   if(s.onScreen){
    const from=box.style.transform;box.style.transform='';
    screen.style.backgroundImage='';
    if(enableMotion()&&from)box.animate([{transform:from},{transform:'none'}],{duration:280,easing:'cubic-bezier(.16,.78,.28,1)'});
    if(e.type==='pointerup'&&(Math.abs(dx)>Math.min(screen.clientWidth*.17,96)||Math.abs(dx)>22&&Math.abs(dx)/ms>.52)){
     const dir=dx<0?1:-1;
     box.getAnimations().forEach(a=>a.cancel());
     const offset=100*Math.min(.86,Math.abs(dx*.88)/screen.clientWidth);
     setFrame(s.start+dir,{play:true,reveal:true,dir,offset})
    }
   }
   suppress=performance.now()+240
  }else if(!s.onScreen&&e.type==='pointerup'&&e.pointerType==='touch'){
   const cell=e.target.closest('.frame');
   if(cell&&(!full||ms>300)){
    setFrame(+cell.dataset.i,{play:true,reveal:!full});suppress=performance.now()+200
   }
  }
 }
 shell.addEventListener('click',e=>{
  if(performance.now()<suppress&&e.detail!==0&&e.target.closest('.frame,.projector')){e.preventDefault();e.stopPropagation()}
 },true);
 shell.addEventListener('dragstart',e=>{if(e.target.closest('.frame,.projector'))e.preventDefault()});
 shell.addEventListener('pointerdown',press);shell.addEventListener('pointermove',move);
 shell.addEventListener('pointerup',release);shell.addEventListener('pointercancel',release);
 const key=e=>{
  if(viewer.open||!data.length||!visible()||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(dir){e.preventDefault();show(at+dir,dir);if(strip.contains(document.activeElement))strip.children[at].focus({preventScroll:true})}
  else if(e.key==='Enter'&&e.target===stage){e.preventDefault();screen.click()}
 };
 document.addEventListener('keydown',key);
 const resize=()=>{if(!full&&data.length)revealCell(strip.children[at])};
 window.addEventListener('resize',resize,{passive:true});
 populate(items,startN);
 return {
  get selected(){return data[at]?.n},
  reveal(){revealCell(strip.children[at])},
  follow(i){if(!swipe&&full)setFrame(i,{play:true,scrub:true,once:true})},
  play(){resume(80,true)},
  dispose(){destroyed=true;clearTimeout(pending);clearTimeout(hot);document.removeEventListener('keydown',key);window.removeEventListener('resize',resize)}
 }
}
