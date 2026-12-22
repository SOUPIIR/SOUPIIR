'use strict';
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const stage=$('#stage'),viewer=$('#viewer'),contact=$('#contact');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width: 700px), (pointer:coarse)');
const quiet=()=>reduced.matches || navigator.connection?.saveData || ['slow-2g','2g'].includes(navigator.connection?.effectiveType);
/* SHARE_ROUTES */
const portfolioInfo=portfolioSearch(WORK,STUDIO,SHARE_ROUTES,BOOK);
const CONTACT=portfolioInfo.contact;
const audience=window.soupiirCounts||{hit(){},view(){},film(){},observe(){}};
const byNumber=new Map(WORK.map(p=>[p.n,p]));
const bySlug=new Map(WORK.map(p=>[p.url,p]));
const getProject=n=>byNumber.get(n);
let selectedCut=null;
function setShareMeta(path){
 const item=SHARE_ROUTES[path];
 if(!item){document.title='404 — SOUPIIR';return}
 const [title,desc,photo,alt]=item, image=new URL(photo,'https://soupiir.com').href, address='https://soupiir.com'+path;
 document.title=title;
 const graph=document.getElementById('portfolio-schema');
 if(graph&&graph.dataset.page!==path){
  graph.textContent=JSON.stringify(portfolioInfo.schema(path));
  graph.dataset.page=path
 }
 for(const [rel,href] of Object.entries({canonical:address,image_src:image})){
  const link=$('link[rel="'+rel+'"]');if(link)link.href=href
 }
 const fields={'og:locale':'en_US','description':desc,'og:title':title,'og:description':desc,'og:url':address,'og:image':image,'og:image:secure_url':image,'og:image:alt':alt,'twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':alt,'twitter:url':address};
 for(const [k,v] of Object.entries(fields)){
  const tag=document.head.querySelector('meta['+(k.startsWith('og:')?'property':'name')+'="'+k+'"]');
  if(tag)tag.content=v
 }
}

const highQuality=new Set([0,1,3,5,6,9,13,48]);
let moving=null,previewClock,previewNode;
function stopPreview(){
  clearTimeout(previewClock);
  if(moving){moving.pause();moving.remove();moving.removeAttribute('src');moving.load()}
  previewNode=moving=null;
}
function preview(node,delay=700){
  if(!node || node.dataset.preview==='one' || quiet() || previewNode===node)return;
  stopPreview();
  previewNode=node;
  previewClock=setTimeout(()=>{
    if(!node.isConnected||document.hidden||viewer.open||contact.open||quiet()){stopPreview();return}
    const rect=node.getBoundingClientRect();
    if(rect.top>innerHeight-30||rect.bottom<70){stopPreview();return}
    const n=+node.dataset.preview;
    const video=document.createElement('video');
    moving=video;
    video.className='motion';
    video.defaultMuted=true;video.muted=true;video.playsInline=true;video.disablePictureInPicture=true;
    video.setAttribute('aria-hidden','true');
    video.addEventListener('playing',()=>video.classList.add('visible'),{once:true});
    video.onended=()=>{
      video.classList.remove('visible');
      setTimeout(()=>{if(moving===video)stopPreview()},360);
    };
    video.onerror=()=>{if(moving===video)stopPreview()};
    ($('.picture',node)||node).append(video);
    const legacy=getProject(n)?.loop;
    if(n>=1000&&!/^[0-9]+$/.test(legacy)){stopPreview();return}
    video.src=n>=1000?'/assets/videos/optimized/'+legacy+'.mp4':n===3?'/v55/cut/3.mp4':(highQuality.has(n)?'/preview/2/hd/':'/peeks/')+n+'.mp4';
    video.play().catch(()=>{if(moving===video)stopPreview()});
  },delay);
}
function gestures(node,change,signal){
  let start;
  node.addEventListener('touchstart',e=>{
    start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;
  },{passive:true,signal});
  node.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start[0],y=e.changedTouches[0].clientY-start[1];
    if(Math.abs(x)>34&&Math.abs(x)>Math.abs(y)*1.35)change(x>0?-1:1);
    start=null;
  },{passive:true,signal});
}
function dive(signal){
  if(quiet())return;
  const spread=$('.spread'),lock=$('.lock'),band=$('.triptych'),area=$('.dive'),canvas=$('canvas',lock);
  const ctx=canvas.getContext('2d'),frames=Array(68),portrait=matchMedia('(max-aspect-ratio: 1/1)');
  let last=-1,frame=0,inside=false;
  function load(n){
    if(n<0||n>=frames.length||frames[n])return;
    const im=new Image();
    frames[n]=im;
    im.onload=update;
    im.src='/v55/frames/'+String(n+1).padStart(3,'0')+'.webp';
  }
  function draw(){
    frame=0;
    if(!inside||signal.aborted)return;
    const block=portrait.matches?band:lock;
    const box=(portrait.matches?spread:area).getBoundingClientRect();
    const length=box.height-block.offsetHeight;
    if(length<1)return;
    const amount=(parseFloat(getComputedStyle(block).top)-box.top)/length;
    const i=Math.round(67*Math.max(0,Math.min(1,amount)));
    load(i);
    for(let k=1;k<=10;k++){load(i+k);load(i-k)}
    if(frames[i]?.naturalWidth&&i!==last){ctx.drawImage(frames[i],0,0,640,360);last=i}
  }
  function update(){if(inside&&!signal.aborted&&!frame)frame=requestAnimationFrame(draw)}
  const observer=new IntersectionObserver(entries=>{
    inside=entries[0].isIntersecting;
    if(inside)update();
  },{rootMargin:'90% 0px'});
  observer.observe(spread);
  addEventListener('scroll',update,{passive:true,signal});
  addEventListener('resize',update,{signal});
  signal.addEventListener('abort',()=>{
    observer.disconnect();cancelAnimationFrame(frame);frames.forEach(f=>f.onload=null);frames.length=0;
  });
}
function playerSrc(m){
  const q=new URLSearchParams({autoplay:'1',title:'0',byline:'0',portrait:'0',dnt:'1',playsinline:'1',autopause:'1',controls:'1'});
  if(m.h)q.set('h',m.h);
  return 'https://player.vimeo.com/video/'+(m.embedId||m.id)+'?'+q;
}
function fileURL(path){return esc(path)}
function display(m){
  if(m.id)return `<iframe title="${esc(m.title||'Film')}" src="${esc(playerSrc(m))}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>`;
  if(m.music)return `<div class="record">${image(m.src,m.title,'eager')}<audio src="${fileURL(m.music)}" controls autoplay></audio></div>`;
  if(m.mp4)return `<video src="${fileURL(m.mp4)}" poster="${esc(m.src)}" controls playsinline autoplay ${m.silent?'muted':''}></video>`;
  return image(m.src,m.title,'eager');
}
let group=[],position=0,parentProject,seriesName;
const panel=$('#screen');
function present(items,at,label,p){
  stopPreview();
  group=items;position=at;seriesName=label;parentProject=p;
  if(p&&items[at]!==p.main)audience.hit('extras',p.url);
  if(!viewer.open)viewer.showModal();
  showMedia(0);
}
function showMedia(step){
  if(!group.length)return;
  position=(position+step+group.length)%group.length;
  const m=group[position];
  const title=group.length===1&&parentProject&&parentProject.main===m?parentProject.title:(m.title||seriesName);
  $('#label').textContent=title;
  panel.innerHTML=display(m);
  const frame=$('iframe',panel);
  if(frame&&window.Vimeo?.Player&&parentProject){
    try{
      const sdk=new Vimeo.Player(frame);
      audience.film(sdk,m!==parentProject.main,()=>frame.isConnected,parentProject.url);
    }catch{}
  }
  panel.classList.toggle('still',!(m.id||m.mp4||m.music));
  const controls=$('#controls'),was=controls.contains(document.activeElement)?document.activeElement?.dataset?.step:null;
  const fallback=parentProject?'<button class="shareMedia" data-share>Share</button>':'';
  controls.innerHTML=group.length>1?`<button data-step="-1">Previous</button><div class="status">${position+1} / ${group.length} ${fallback}</div><button data-step="1">Next</button>`:`<span></span>${fallback}<span></span>`;
  if(was)$(`[data-step="${was}"]`,controls)?.focus();
  const element=panel.firstElementChild;
  if(m.mp4||m.music)($('video,audio',panel)).addEventListener('error',()=>{
    if(element.isConnected)panel.innerHTML=image(m.src,title,'eager');
  },{once:true});
}
viewer.addEventListener('close',()=>{panel.replaceChildren();group=[];parentProject=null});
viewer.addEventListener('keydown',e=>{
  if(e.target.matches('input,video,audio,iframe'))return;
  if(e.key==='ArrowRight')showMedia(1);
  if(e.key==='ArrowLeft')showMedia(-1);
});
panel.addEventListener('click',()=>{if(panel.classList.contains('still'))showMedia(1)});
gestures(panel,step=>{if(panel.classList.contains('still'))showMedia(step)});
function signature(){
  const logo=$('.brand'),video=$('video',logo);
  video.onplaying=()=>logo.classList.add('writing');
  function stop(){
    logo.classList.remove('writing');
    video.pause();
  }
  logo.onpointerenter=e=>{
    if(e.pointerType==='touch'||quiet())return;
    video.play().catch(stop);
  };
  logo.onpointerleave=stop;video.onended=stop;
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview();stop()}});
}


// Keep the full poster artwork intact throughout the grid and the index.
const highlights=portfolioInfo.leads.map(p=>p.n);
const featured=[null,...highlights];
const selection=portfolioInfo.selected.filter(p=>!highlights.includes(p.n));
const editOrder=[...new Set([...portfolioInfo.selected,...portfolioInfo.orderedWorks('all')])].map(p=>p.n);
const subjects={6:'Dancers on the shore beneath a whale’s tail',0:'Two otters against pink'};
const focal={0:'37% 50%',6:'51% 50%'};
const cats={ads:'Ads',short:'Films',music:'Music'};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const href=p=>'/work/'+p.url+'/';
const time=n=>n?[Math.floor(n/60),Math.floor(n%60)].map(x=>String(x).padStart(2,'0')).join(':'):'';
const pic=p=>p.cover;
const dot='<span class="dot" aria-hidden="true"></span>';
const play='<svg viewBox="0 0 34 34" fill="currentColor" aria-hidden="true"><path d="M12 8.5v17L26 17Z"/></svg>';
const bookIcon='<svg viewBox="0 0 23 22" width="21" height="20" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M1 4c4-1.6 7.3-.9 10.5 1.1C15 3 18 2.4 22 4v14c-3.8-1.4-7.5-.8-10.5 1-3.3-1.8-6.6-2.4-10.5-1ZM11.5 5v14"/></svg>';
function image(src,alt='',priority='lazy',extra=''){
  return `<img src="${esc(src)}" alt="${esc(alt)}" loading="${priority}" decoding="async" ${extra}>`;
}
function footer(){
  return `<footer>${CONTACT}<nav><a href="/">Work</a><a href="/work/">Index</a><a href="/sketchbook/">Sketchbook</a><a href="/studio/">Studio</a></nav></footer>`;
}
function filters(value,index=false,narrow=false){
  const first=index?'All':narrow?'Work':'Selected';
  return `<div class="filterline"><div class="filters" role="group" aria-label="Filter projects">${Object.entries({all:first,...cats}).map(([key,title])=>
    `<a href="${pathForCategory(key,index)}" data-filter="${key}" ${key===value?'aria-current="page"':''}>${title}</a>`).join('')}</div>
    <a class="toBook" href="/sketchbook/">${bookIcon}Sketchbook</a>
    ${index?'<span class="result" aria-live="polite"></span>':'<a class="allLink" href="/work/">All projects <sup>'+WORK.length+'</sup></a>'}</div>`;
}
function hero(active){
  return `<h1 class="sr">SOUPIIR — Selected work</h1><section class="reel" aria-label="Featured projects">${featured.map((n,i)=>{
    const open=i===active;
    if(n===null)return `<article class="cut teaser${open?' open':''}" data-i="${i}" data-preview="one" aria-label="One More — Showreel, coming soon" tabindex="-1">
      ${teaserPicture(true)}
      <button class="slit" aria-label="Feature One More" ${open?'hidden':''}><span>One More</span></button>
      <div class="tease">Coming soon</div>
    </article>`;
    const p=getProject(n);
    const [title,subtitle,spine]=({
      6:['Bleu Mort','Short film','Bleu Mort'],
      0:['QoQa','Otty','QoQa']
    })[n]||[esc(p.title),cats[p.cat],esc(p.title)];
    return `<article class="cut${open?' open':''}" style="--pos:${focal[n]||"50%"}" data-i="${i}" data-preview="${n}">
      ${image(pic(p),subjects[n],'eager',open?'fetchpriority="high"':'')}
      <button class="slit" aria-label="Feature ${esc(p.title)}" ${open?'hidden':''}><span>${spine}</span></button>
      <a class="story" href="${href(p)}" aria-label="Explore ${esc(p.title)}" ${!open?'hidden':''}>
        <div class="bill"><small>${subtitle} ${dot} ${time(p.main.s)}</small><h2>${title}</h2></div>
      </a>
      <button class="cue" data-play="${n}" aria-label="Play ${esc(p.title)}" ${!open?'hidden':''}>${play}</button>
    </article>`;
  }).join('')}</section>`;
}
// The two playable features stay reachable by scrolling on touch screens.
const mobileOrder=[5,2,1,4,0,6,3,9,13,10,12,7,8];
const mobileEdit=[...portfolioInfo.selected].sort((a,b)=>mobileOrder.indexOf(a.n)-mobileOrder.indexOf(b.n));
const shortNames={0:'QoQa — Otty',3:'DJ Snake × Don Toliver',5:'Say It With Your Chest',13:'Cambrure',4:'L’Île Bleue'};
const briefNames={0:'QoQa',1:'Idle Kings',3:'DJ Snake',5:'Say It With Your Chest',13:'Cambrure',4:'L’Île Bleue',51:'Last Summer',48:'Beauty Interrupted',2:'Air France',12:'Drake',7:'Pippin'};
function teaserPicture(priority){
  return `<div class="picture">${image('/showreel/one-more-cover.webp?v=loop2','One More',priority?'eager':'lazy',priority?'fetchpriority="high"':'')}<video class="motion" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video></div>`;
}
function swan(slide=false){
  return `<article class="${slide?'slide':'tile'} teaser" data-preview="one" aria-label="One More — Showreel, coming soon">
    ${teaserPicture(slide)}
    <div class="tease">Coming soon</div>
  </article>`;
}
function mobileHero(slot){
  const frames=featured.map(n=>{
    if(n===null)return swan(true);
    const p=getProject(n),title=n===0?'QoQa':p.title;
    const label=n===0?'Otty':'Short film';
    return `<article class="slide" data-preview="${p.n}">
      <div class="picture">${image(pic(p),subjects[n],'eager')}</div>
      <a href="${href(p)}" class="slideTitle" aria-label="Explore ${esc(p.title)}">
        <small>${label} ${dot} ${time(p.main.s)}</small>
        <h2>${esc(title)}</h2>
      </a>
      <button class="cue" data-play="${n}" aria-label="Play ${esc(p.title)}">${play}</button>
    </article>`;
  }).join('');
  return `<section class="feature" aria-label="Featured work" aria-roledescription="carousel">
    <div class="films" tabindex="0" aria-label="Swipe to change project">${frames}</div>
    <div class="markers" style="--count:${featured.length}" role="group" aria-label="Featured projects">
      ${featured.map((n,i)=>`<button data-slot="${i}" aria-label="Show ${n===null?'One More':esc(getProject(n).title)}" aria-pressed="${slot===i}"></button>`).join('')}
    </div>
  </section>`;
}
function worksIn(category,mode){
  if(category==='all' && mode==='work')return selection;
  return portfolioInfo.orderedWorks(category);
}
function tile(p,i){
  const title=briefNames[p.n]||p.title.split(' — ')[0];
  const fullName=shortNames[p.n]||p.title;
  return `<a class="tile" href="${href(p)}" data-preview="${p.n}" aria-label="${esc(p.title)}">
    <div class="picture" style="--pos:${focal[p.n]||'50%'}">${image(pic(p),subjects[p.n]||'',i<3?'eager':'lazy')}</div>
    <div class="caption"><span class="fullName">${esc(fullName)}</span><span class="shortName">${esc(title)}</span><small>${p.main?time(p.main.s)||'Film':'Photography'}</small></div>
  </a>`;
}
function mosaic(value,narrow=false){
  const all=value==='all';
  const projects=narrow&&all?mobileEdit:worksIn(value,'work');
  const posters=projects.map(tile);
  return `<section class="mosaic${all?' selected':''}" aria-label="Projects">${posters.join('')}</section>`;
}
function home(state,narrow=false){
  const all=state.filter==='all';
  const label='<h1 class="sr">SOUPIIR — Work</h1>';
  const opener=narrow?label+filters(state.filter,false,true)+(all?mobileHero(state.slot||0):''):(all?hero(state.active):label)+filters(state.filter);
  return `${opener}<div id="results">${mosaic(state.filter,narrow)}</div>
  <div class="outro"><a href="/work/">Project index<sup>${WORK.length}</sup></a><a href="/sketchbook/">Sketchbook</a></div>${footer()}`;
}

function indexBody(value){
  const projects=worksIn(value,'index');
  return `<div class="catalogue"><div class="rows">${projects.map((p,i)=>
    `<a class="row${!i?' focus':''}" data-row="${p.n}" href="${href(p)}">${image(pic(p),'','lazy')}
      <span>${esc(p.title)}</span><small>${cats[p.cat]}</small><small>${p.main?time(p.main.s)||'Film':'Photo'}</small></a>`).join('')}</div>
    <aside class="sample" aria-hidden="true">${projects.length?sample(projects[0]):''}</aside></div>`;
}
function sample(p){
  return `<a href="${href(p)}" tabindex="-1" data-preview="${p.n}"><div class="picture">${image(pic(p),'','eager')}</div></a>`;
}
function indexPage(state){
  return `<h1 class="sr">Project index</h1>${filters(state.filter,true)}<div id="results">${indexBody(state.filter)}</div>${footer()}`;
}
const research = BOOK.flatMap((s,group)=>s.items.map((m,i)=>({...m,group,title:s.name,number:i+1})));
const initialBook=Array.from({length:Math.max(...BOOK.map(s=>s.items.length))},(_,j)=>research.map((m,i)=>m.number===j+1?i:null).filter(n=>n!==null)).flat();
function wall(order){
  return order.map((k,i)=>{
    const m=research[k];
    return `<button class="folio" data-book="${i}" aria-label="View ${esc(m.title)} ${m.number}">${image(m.src,m.title,i<6?'eager':'lazy')}${m.mp4?'<span class="mini">'+play+'</span>':''}<span class="paper">${esc(m.title)}</span></button>`;
  }).join('');
}
function sketchbook(state){
  return `<section class="book"><header class="spreadTitle"><h1>Sketchbook</h1>
    <button id="shuffle"><svg viewBox="0 0 28 28" stroke="currentColor" stroke-width="1.5" width="23" height="23" fill="none" aria-hidden="true"><path d="M4 3h16v16H4z" transform="rotate(-17 12 11)" fill="#090909"/><path d="M8 8h16v16H8z" transform="rotate(9 16 16)" fill="#090909"/><circle cx="16" cy="16" r="2" fill="currentColor"/></svg>Shuffle</button></header>
    <div class="wall">${wall(state.order)}</div></section>${footer()}`;
}
function studio(){
  return `<article class="studio"><h1 class="sr">Studio</h1>
    <video src="grey.mp4" poster="grey.webp" preload="none" muted playsinline loop aria-hidden="true"></video>
    <div class="manifest"><p>${esc(STUDIO[0])}</p>${CONTACT}</div>
    <div class="prose">${STUDIO.slice(1).map(t=>'<p>'+esc(t)+'</p>').join('')}</div>
  </article><a class="booklink" href="/sketchbook/"><span>Sketchbook</span><div>${[0,2,4,6].map(i=>image(BOOK[i].items[0].src)).join('')}</div></a>`;
}

// Project spreads
function credits(p){
  return p.credit.length?`<dl>${p.credit.map(([key,val])=>`<div><dt>${esc(key)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>`:'';
}
function chapter(p,s,opts={}){
  const section=p.sections[s],items=section.items;
  const count=items.length;
  const portrait=items.filter(m=>m.r<.95).length>count/2;
  const cols=opts.cols||Math.min(count,portrait?(count%4===0?4:5):count%3===0?3:count===5?3:2);
  return `<section class="chapter${portrait?' vertical':''}${count===1?' single':''} ${opts.style||''}">
    <h2>${esc(opts.name||section.name)}</h2>
    <div class="items" style="--cols:${cols}">${items.map((m,i)=>{
      const action=m.id||m.mp4||m.music, name=m.title||section.name+' '+(i+1);
      return `<button data-set="${s}" data-at="${i}" aria-label="${action?'Play':'View'} ${esc(name)}">
        <span class="mat" style="--r:${m.r}">${image(m.src,'')}${action?'<span class="mini">'+play+'</span>':''}</span>
        ${m.title&&(action||opts.titles)?`<span class="caption"><span>${esc(m.title)}</span><small>${time(m.s)}</small></span>`:''}</button>`;
    }).join('')}</div></section>`;
}
function allChapters(p){return p.sections.map((_,i)=>chapter(p,i)).join('')}
function bleu(p){
  const frame=(set,at)=>`<button data-set="${set}" data-at="${at}" aria-label="View Bleu Mort sequence">${image(p.sections[set].items[at].src)}</button>`;
  return `<div class="spread"><div class="triptych">
    <div class="pair">${frame(0,1)}${frame(0,2)}</div>
    <div class="dive"><div class="lock">${image('/v55/frames/033.webp','A circle of dancers at the waterline')}
      <canvas width="640" height="360" aria-hidden="true"></canvas></div></div>
    <div class="pair">${frame(1,4)}${frame(1,1)}</div>
  </div></div>
  <div class="whale">${frame(1,7)}</div>
  <details><summary>All sequences <sup>16</sup></summary>${allChapters(p)}</details>`;
}
function snake(p){
  return `<section class="chapter comparison">
     <h2><span>On set</span><span>Final cut</span></h2>
     <div class="wipe">${image('/v55/stills/crowd.webp','Dancers in the final music video')}${image('snake/58.webp','Stage, rigging and lighting on set')}
       <span aria-hidden="true"></span>
       <input type="range" min="0" max="100" value="48" aria-label="Reveal the set or the final cut">
     </div>
   </section>
   ${chapter(p,1,{cols:5})}${chapter(p,0)}${chapter(p,2)}${chapter(p,3)}`;
}
const matches=[0,1,2,4,5,6,7];
function printToFilm(n){
  const p=getProject(0),poster=p.sections[2].items[n],short=p.sections[1].items[n];
  return `<button data-set="2" data-at="${n}" aria-label="View ${esc(poster.title)}">${image(poster.src,poster.title,'eager')}</button>
    <button data-set="1" data-at="${n}" aria-label="Play ${esc(short.title)}">${image(short.src,short.title,'eager')}<span class="cue">${play}</span></button>`;
}
function qoqa(p){
  return `${chapter(p,0,{name:'More campaign films'})}
    <section class="chapter campaign"><h2>From print to motion</h2>
      <div class="otty"><div class="prints">${printToFilm(0)}</div>
        <div class="picker" role="group" aria-label="Matching artworks">${matches.map(n=>`<button data-pair="${n}" aria-pressed="${n===0}">${esc(p.sections[1].items[n].title)}</button>`).join('')}</div>
      </div>
    </section>
    ${chapter(p,1,{cols:6})}${chapter(p,2,{cols:5})}`;
}
function idle(p){
  return `<section class="chapter episodes"><h2>Episodes</h2>
    <div class="items" style="--cols:2">${p.sections[0].items.map((m,i)=>
      `<button data-set="0" data-at="${i}" aria-label="Play episode ${i+1}, ${esc(m.title)}">
        <span class="mat" style="--r:${m.r}">${image(m.src,'')}</span>
        <span class="caption"><span>${play}Episode ${i+1}</span><small>${time(m.s)}</small></span>
      </button>`).join('')}</div>
  </section>`;
}
function detail(p){
  const special=({0:qoqa,1:idle,3:snake,6:bleu})[p.n];
  const next=getProject(editOrder[(editOrder.indexOf(p.n)+1)%editOrder.length]);
  const feature=selectedCut||p.main;
  const frame=selectedCut?.src||([0,1,3,6,13].includes(p.n)?p.cover:feature?.src||p.cover);
  return `<article class="project" data-project="${p.n}">
    <div class="screening${feature&&feature.r<1?' tall':''}">
      <button ${feature?'data-play="'+p.n+'"':'data-set="0" data-at="0"'} aria-label="${feature?'Play':'View'} ${esc(p.title)}" style="--r:${feature?.r||1.7778}">
        ${image(frame,p.title,'eager','fetchpriority="high"')}
        ${feature?'<span class="cue">'+play+'</span>':''}
      </button>
    </div>
    <div class="filmline"><span>${selectedCut?esc(selectedCut.title||cats[p.cat]):p.n===1?"Full film":cats[p.cat]} ${dot} ${feature?time(feature.s)||'Film':'Photography'}</span>
      <div class="filmActions"><button id="share" data-share>Share</button><button data-scroll="about">${p.n===1?'Episodes':p.n===3?'On set':p.n===0?'Campaign':p.n===6?'Explore':'Project'}</button></div></div>
    <div class="intro" id="about">
      <h1>${esc(p.title).replace(' — ','<br>')}</h1>
      <div><p>${esc(p.desc||p.title)}</p>${credits(p)}${portfolioInfo.press(p)||''}</div>
    </div>
    ${special?special(p):allChapters(p)}
    <div class="continue">
      <a href="${href(next)}" class="next" data-preview="${next.n}">
        <div class="picture">${image(pic(next))}</div><div class="nextTitle"><small>Next project</small><span>${esc(next.title)}</span></div>
      </a>
    </div>
  </article>${footer()}`;
}


let view,controller,activeProject,section,photosObserver;
const saved=new Map();
let serial=0;
function closeDialogs(){
  if(viewer.open)viewer.close();
  if(contact.open)contact.close();
}
function heroEvents(signal){
  const cuts=$$('.cut'),strip=$('.reel');
  let intent,freeze=0;
  function choose(i,focus=false){
    clearTimeout(intent);
    const index=(i+cuts.length)%cuts.length;
    if(index===view.active)return;
    const retainFocus=focus||strip.contains(document.activeElement);
    view.active=index;
    freeze=performance.now()+570;
    cuts.forEach((cut,j)=>{
      const active=j===index;
      cut.classList.toggle('open',active);
      $('.slit',cut).hidden=active;
      if(cut.classList.contains('teaser'))cut.dispatchEvent(new Event('featurechange'));
      else $('.story',cut).hidden=$('.cue',cut).hidden=!active;
    });
    if(retainFocus)($('.story',cuts[index])||cuts[index]).focus({preventScroll:true});
    if(cuts[index].dataset.preview==='one')stopPreview();
    else preview(cuts[index]);
  }
  cuts.forEach((cut,i)=>{
    cut.onpointerenter=e=>{
      if(e.pointerType!=='mouse'||compact.matches||performance.now()<freeze)return;
      if(i!==view.active)intent=setTimeout(()=>choose(i),240);
      else if(performance.now()-startTime>2000)preview(cut);
    };
    cut.onpointerleave=()=>clearTimeout(intent);
    $('.slit',cut).onclick=()=>choose(i);
  });
  const startTime=performance.now();
  signal.addEventListener('abort',()=>clearTimeout(intent));
  strip.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();choose(view.active+(e.key==='ArrowRight'?1:-1),true);
    }
  };
  gestures(strip,d=>choose(view.active+d),signal);
  if(!view.y)preview(cuts[view.active],1500);
}
const phoneMode=matchMedia('(max-width:860px), (pointer:coarse) and (max-height:520px)');
let featureTimer=0;
function bindFilmstrip(signal){
  const rail=$('.films'),slides=$$('.slide',rail),keys=$$('[data-slot]');
  let current=view.slot||0;
  let touchStart=0,skipUntil=0;
  const setMarker=i=>{
    current=i;
    view.slot=i;
    keys.forEach((key,k)=>key.setAttribute('aria-pressed',String(i===k)));
    slides.forEach((slide,k)=>{
      slide.inert=k!==i;
      slide.setAttribute('aria-hidden',String(k!==i));
    });
  };
  function align(i,smooth=true){
    if(i<0||i>=slides.length)return;
    const dist=Math.abs(i-current);
    rail.scrollTo({left:rail.clientWidth*i,behavior:smooth&&!reduced.matches&&dist===1?'smooth':'instant'});
    if(!smooth||dist!==1||reduced.matches)setMarker(i);
  }
  align(current,false);
  setMarker(current);
  const sizes=new ResizeObserver(()=>align(current,false));
  sizes.observe(rail);
  function fresh(){
    if(!rail.clientWidth)return;
    const slide=Math.min(slides.length-1,Math.max(0,Math.round(rail.scrollLeft/rail.clientWidth)));
    if(slide===current)return;
    setMarker(slide);
    if(previewNode?.matches('.slide'))stopPreview();
    clearTimeout(featureTimer);
    featureTimer=setTimeout(()=>{if(!signal.aborted)preview(slides[current],550)},150);
  }
  rail.addEventListener('scroll',fresh,{passive:true,signal});
  rail.addEventListener('touchstart',e=>{touchStart=e.touches[0].clientX},{passive:true,signal});
  rail.addEventListener('touchend',e=>{
    if(Math.abs(e.changedTouches[0].clientX-touchStart)>12)skipUntil=performance.now()+340;
  },{passive:true,signal});
  rail.addEventListener('click',e=>{
    if(performance.now()<skipUntil){e.preventDefault();e.stopPropagation()}
  },{capture:true,signal});
  keys.forEach((b,i)=>b.onclick=()=>align(i));
  $('.feature').onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const to=(current+(e.key==='ArrowRight'?1:-1)+slides.length)%slides.length;
      e.preventDefault();keys[to].focus({preventScroll:true});align(to);
    }
  };
  signal.addEventListener('abort',()=>{sizes.disconnect();clearTimeout(featureTimer)});
}
function mountTeaser(signal){
  const film=$('.teaser video');
  if(!film)return;
  const panel=film.closest('.cut');
  let visible=false;
  film.defaultMuted=film.muted=true;
  // Buffer this small, silent clip once. A few decoders otherwise discard
  // queued frames when they seek over HTTP at the end of each cycle.
  const source='/showreel/one-more-preview.mp4?v=loop2';
  let requested=false;
  function direct(){
    if(signal.aborted)return;
    film.loop=true;
    film.src=source;
    sync();
  }
  async function prepare(){
    requested=true;
    try{
      const response=await fetch(source,{signal});
      if(!response.ok||response.status===206)throw Error('Incomplete preview');
      const data=await response.blob();
      if(signal.aborted)return;
      const local=URL.createObjectURL(data);
      signal.addEventListener('abort',()=>URL.revokeObjectURL(local),{once:true});
      film.loop=false;
      film.src=local;
      film.addEventListener('ended',sync,{signal});
      if(film.requestVideoFrameCallback){
        // Seek as the final eased pose is presented, before the decoder drains.
        const frame=(_,info)=>{
          if(signal.aborted||film.loop)return;
          if(!film.paused&&info.mediaTime>=film.duration-.04)film.currentTime=0;
          film.requestVideoFrameCallback(frame);
        };
        film.requestVideoFrameCallback(frame);
      }
    }catch{return direct()}
    sync();
  }

  const sync=()=>{
    if(signal.aborted)return;
    if(!visible||(panel&&!panel.classList.contains('open'))||document.hidden||contact.open||viewer.open||quiet()){
      film.pause();
      if(quiet())film.classList.remove('visible');
      return;
    }
    if(!requested)return prepare();
    if(!film.hasAttribute('src'))return;
    if(film.paused)film.play().catch(()=>{});
  };
  film.onplaying=()=>film.classList.add('visible');
  film.onerror=()=>{
    film.classList.remove('visible');
    if(film.src.startsWith('blob:'))direct();
  };
  const observer=new IntersectionObserver(events=>{
    const row=events[events.length-1];
    visible=row.isIntersecting&&row.intersectionRatio>.15;
    sync();
  },{threshold:[0,.16,.5]});
  observer.observe(film);
  panel?.addEventListener('featurechange',sync,{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  document.addEventListener('pointerup',sync,{passive:true,signal});
  reduced.addEventListener('change',sync,{signal});
  for(const dialog of [viewer,contact]){
    dialog.addEventListener('close',sync,{signal});
    dialog.addEventListener('toggle',sync,{signal});
  }
  signal.addEventListener('abort',()=>{observer.disconnect();film.pause()});
}
function connectMedia(){
  photosObserver?.disconnect();
  const tiles=$$('.tile:not(.teaser),.next');
  for(const a of tiles){
    a.onpointerenter=e=>{if(e.pointerType==='mouse')preview(a)};
    a.onpointerleave=()=>{if(previewNode===a&&a.dataset.preview!=='one')stopPreview()};
    a.onfocus=()=>{if(a.matches(':focus-visible'))preview(a)};
    a.onblur=()=>{if(previewNode===a)stopPreview()};
  }
  if(quiet())return;
  const strip=$('.films');
  if(!phoneMode.matches&&!compact.matches)return;
  const visible=new Set();
  let first=true;
  const findPreview=()=>{
    if(document.hidden||viewer.open||contact.open||!stage.isConnected)return;
    const box=strip?.getBoundingClientRect();
    const featureVisible=box&&box.height>0&&box.bottom>$('#head').offsetHeight+box.height*.52&&box.top<innerHeight*.72;
    const center=el=>Math.abs(el.getBoundingClientRect().top+el.offsetHeight/2-innerHeight*.49);
    const active=featureVisible?strip.children[view.slot||0]:Array.from(visible).filter(el=>el!==strip&&el.isConnected).sort((a,b)=>center(a)-center(b))[0];
    if(active&&active.dataset.preview!=='one')preview(active,first?1500:active.matches('.slide')?700:1150);
    else if(previewNode?.matches('.tile,.next,.slide'))stopPreview();
    first=false;
  };
  if(!tiles.length&&!strip)return;
  photosObserver=new IntersectionObserver(events=>{
    for(const entry of events){
      if(entry.isIntersecting&&entry.intersectionRatio>.25)visible.add(entry.target);
      else visible.delete(entry.target);
    }
    findPreview();
  },{rootMargin:'-10% 0px -24% 0px',threshold:[0,.26,.4,.52,.65,.78,.95]});
  if(strip)photosObserver.observe(strip);
  tiles.forEach(t=>photosObserver.observe(t));
  const signal=controller.signal;
  for(const name of ['visibilitychange','pageshow'])document.addEventListener(name,findPreview,{signal});
  for(const dialog of [viewer,contact])dialog.addEventListener('close',findPreview,{signal});
}

function connectRows(){
  const rows=$$('.row'),aside=$('.sample');
  $('.result').textContent=rows.length+' projects';
  let last=rows[0];
  function select(row){
    if(row===last||!aside.offsetWidth)return;
    last.classList.remove('focus');last=row;row.classList.add('focus');
    const p=getProject(+row.dataset.row);
    aside.innerHTML=sample(p);
    preview(aside.firstElementChild);
  }
  for(const row of rows){row.onpointerenter=()=>select(row);row.onfocus=()=>select(row)}
  if(aside.offsetWidth&&aside.firstElementChild)preview(aside.firstElementChild,1500);
}

function shuffled(arr){
  const a=arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
// Public URLs stay addressable directly, via the old links and via history.
const categoryPaths={all:'/',ads:'/ads/',short:'/shorts/',music:'/music/'};
const pathForCategory=(cat,index)=>index?'/work/'+(cat==='all'?'':'?category='+cat):categoryPaths[cat];
function resolveRoute(){
  const url=new URL(location.href),s=url.searchParams;
  let path=url.pathname.replace(/\/index\.html$/,'/').replace(/^\/short\/$/,'/shorts/');
  if(path==='/'){
    const hash=url.hash.slice(1);
    const slug=s.get('film')||(hash.startsWith('film/')?hash.slice(5):'');
    if(slug&&bySlug.has(slug))path=href(bySlug.get(slug));
    else if(s.has('studio')||hash==='studio')path='/studio/';
    else if(hash==='sketchbook')path='/sketchbook/';
    else if(s.get('view')==='index'||hash==='index')path='/work/';
    else if(Object.hasOwn(categoryPaths,s.get('category')))path=categoryPaths[s.get('category')];
    if(path!=='/'){
      if(path!=='/work/')s.delete('category');
      for(const k of ['film','view','studio'])s.delete(k);
      if(['studio','sketchbook','index'].includes(hash)||hash.startsWith('film/'))url.hash='';
    }
  }
  if(path!==url.pathname&&Object.hasOwn(SHARE_ROUTES,path)){
    url.pathname=path;
    history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }
  const slug=path.match(/^\/work\/([a-z0-9-]+)\/$/)?.[1];
  const p=bySlug.get(slug);
  const kind=p?'film':({'/work/':'index','/studio/':'studio','/sketchbook/':'sketchbook','/showreel/':'reel'})[path]||'work';
  const filter=Object.keys(categoryPaths).find(k=>categoryPaths[k]===path)||
    (kind==='index'&&Object.hasOwn(categoryPaths,s.get('category'))?s.get('category'):'all');
  return {path,p,kind,filter,s};
}
function shareProject(button,p){
  const url=new URL(href(p),'https://soupiir.com/').href;
  if(navigator.share){
    navigator.share({title:p.title+' — SOUPIIR',url}).catch(e=>{if(e.name!=='AbortError')window.prompt('Project link',url)});
  }else if(navigator.clipboard){
    const original=button.textContent;
    navigator.clipboard.writeText(url).then(()=>{
      button.textContent='Link copied';setTimeout(()=>button.textContent=original,2000);
    }).catch(()=>window.prompt('Project link',url));
  }else window.prompt('Project link',url);
}
function reelPage(){
  return `<article class="reelPage"><h1 class="sr">ONE MORE — Showreel</h1>${swan()}</article>${footer()}`;
}
function render(reflow=false){
  closeDialogs();stopPreview();photosObserver?.disconnect();controller?.abort();
  controller=new AbortController();
  const {signal}=controller;
  const {path,p,kind,filter,s}=resolveRoute();
  if(!Object.hasOwn(SHARE_ROUTES,path)){location.replace('/');return}
  activeProject=p;section=kind;
  view=saved.get(history.state?.uid)||{y:0,active:0,slot:0,order:initialBook};
  if(reflow){
    if(phoneMode.matches)view.slot=view.active;
    else view.active=view.slot;
  }
  view.filter=filter;
  saved.set(history.state.uid,view);
  stage.dataset.section=section;
  $('#head').dataset.section=section;
  const back=$('[data-page=work]');
  back.textContent=p?'Close':'Work';
  back.href=p?(history.state.origin||'/'):'/';
  for(const a of $$('[data-page]')){
    if(a.dataset.page===section)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  setShareMeta(path);
  const clip=s.get('clip');
  selectedCut=clip&&p?p.sections.flatMap(sec=>sec.items).find(m=>m.id===clip):null;
  stage.innerHTML=p?detail(p):({work:home,index:indexPage,sketchbook,studio,reel:reelPage})[section](view,phoneMode.matches);
  if(section==='work'&&filter==='all'){
    if(phoneMode.matches)bindFilmstrip(signal);
    else heroEvents(signal);
  }
  if(section==='index')connectRows();
  if(section==='studio'&&!quiet())$('.studio video').play().catch(()=>{});
  if(p?.n===6){
    if(quiet())$('.spread').classList.add('stillSpread');else dive(signal);
  }
  if(p?.n===3){
    const range=$('.wipe input');
    range.oninput=()=>range.parentElement.style.setProperty('--split',range.value+'%');
  }
  if(document.activeElement!==document.body)stage.focus({preventScroll:true});
  if(view.details&&$('details'))$('details').open=true;
  scrollTo(0,view.y);
  if(p&&!view.y){
    const deepLink=s.get('section');
    let node;
    if(deepLink!==null&&/^\d+$/.test(deepLink)){
      node=$('button[data-set="'+Number(deepLink)+'"]')?.closest('.chapter');
      if(node?.closest('details'))node.closest('details').open=true;
    }else if(['#about','#details'].includes(location.hash))node=$('#about');
    else if(location.hash==='#extras')node=$('.chapter,.spread');
    if(node)requestAnimationFrame(()=>{if(node.isConnected)node.scrollIntoView({block:'start'})});
  }
  mountTeaser(signal);
  connectMedia();
  if(!reflow)audience.view(p?.url||(kind==='work'?(filter==='all'?'home':filter):kind==='reel'?'home':kind==='sketchbook'?'studio':kind));
  else audience.observe();
}
function remember(){
  if(!view)return;
  view.y=scrollY;view.details=$('details')?.open;
}
function go(address){
  const url=new URL(address,location.origin);
  const dest=url.pathname+url.search;
  if(dest===location.pathname+location.search){
    window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  remember();
  const next={uid:++serial};
  if(/^\/work\/[^/]+\/$/.test(url.pathname)){
    next.origin=activeProject?(history.state.origin||'/'):location.pathname+location.search;
    next.distance=(history.state.distance||0)+1;
  }
  history.pushState(next,'',dest);
  render();
}

document.addEventListener('click',e=>{
  if(e.target===contact){contact.close();return}
  const link=e.target.closest('a[href]');
  if(link&&!link.target&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
    const target=new URL(link.href);
    if(target.origin!==location.origin||!Object.hasOwn(SHARE_ROUTES,target.pathname))return;
    e.preventDefault();
    if(link.dataset.page==='work'&&activeProject&&history.state.distance){
      history.go(-history.state.distance);
    }else go(target.pathname+target.search);
    return;
  }
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if('contact' in d){stopPreview();contact.showModal()}
  else if('close' in d)b.closest('dialog').close();
  else if('share' in d)shareProject(b,viewer.open?parentProject:activeProject);
  else if('step' in d)showMedia(+d.step);
  else if('scroll' in d)document.getElementById(d.scroll).scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  else if('play' in d){
    const p=getProject(+d.play);
    if(p?.main)present([p===activeProject&&selectedCut||p.main],0,p.title,p);
  }else if('set' in d){
    const set=activeProject.sections[+d.set];present(set.items,+d.at,set.name,activeProject);
  }else if('book' in d)present(view.order.map(i=>research[i]),+d.book,'Sketchbook');
  else if(b.id==='shuffle'){
    view.order=shuffled(view.order);$('.wall').innerHTML=wall(view.order);
  }else if('pair' in d){
    for(const choice of $$('[data-pair]'))choice.setAttribute('aria-pressed',String(choice===b));
    $('.prints').innerHTML=printToFilm(+d.pair);
  }
});
history.scrollRestoration='manual';
history.replaceState({uid:serial},'',location.href);
$('#top').onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
window.addEventListener('popstate',()=>{
  remember();
  if(history.state?.uid==null)history.replaceState({uid:++serial},'',location.href);
  render();
});
document.addEventListener('scroll',()=>{
  if(!previewNode)return;
  const r=previewNode.getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight)stopPreview();
},{passive:true});
$('#amount').textContent=WORK.length;
$('#address').innerHTML=CONTACT;
phoneMode.addEventListener('change',()=>{
  if(section!=='work')return;
  if(viewer.open||contact.open){
    const modal=viewer.open?viewer:contact;
    modal.addEventListener('close',()=>{if(section==='work')render(true)},{once:true,signal:controller.signal});
    return;
  }
  remember();
  render(true);
});
signature();
render();
