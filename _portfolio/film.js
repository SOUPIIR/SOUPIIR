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

const highQuality=new Set([0,1,3,5,6,9,11,13,20,48]);
let moving=null,previewClock,previewNode;
function stopPreview(){
  clearTimeout(previewClock);
  if(moving){moving.pause();moving.remove();moving.removeAttribute('src');moving.load()}
  previewNode=moving=null;
}
function preview(node,delay=700){
  if(!node || node.dataset.preview==='one' || quiet() || previewNode===node)return;
  stopPreview();
  // The cut for Été is a centre crop of a vertical film. Hold the full
  // commissioned artwork, including the girl and the tiger, in wide tiles.
  if(node.dataset.preview==='4')return;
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
    start=e.touches.length===1&&!e.target.closest('input')?[e.touches[0].clientX,e.touches[0].clientY]:null;
  },{passive:true,signal});
  node.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start[0],y=e.changedTouches[0].clientY-start[1];
    if(Math.abs(x)>34&&Math.abs(x)>Math.abs(y)*1.35){
      if(e.cancelable)e.preventDefault();
      change(x>0?-1:1);
    }
    start=null;
  },{passive:false,signal});
}
function playerSrc(m){
  const q=new URLSearchParams({autoplay:'1',title:'0',byline:'0',portrait:'0',dnt:'1',playsinline:'1',autopause:'1',controls:'1',transparent:'0'});
  if(m.h)q.set('h',m.h);
  return 'https://player.vimeo.com/video/'+(m.embedId||m.id)+'?'+q;
}
function fileURL(path){return esc(path)}
function display(m){
  if(m.id)return `<iframe title="${esc(m.title||'Film')}" src="${esc(playerSrc(m))}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>`;
  if(m.music)return `<div class="record">${image(m.src,m.title,'eager')}<audio src="${fileURL(m.music)}" controls autoplay></audio></div>`;
  if(m.mp4)return `<video src="${fileURL(m.mp4)}" poster="${esc(m.src)}" controls playsinline autoplay ${m.silent?'muted':''}></video>`;
  return image(m.src,m.title||seriesName,'eager');
}
let group=[],position=0,parentProject,seriesName;
const panel=$('#screen');
let returnTo=null;
function pauseStage(){
 for(const v of $$('video,audio',stage))v.pause();
}
function present(items,at,label,p){
  stopPreview();
  group=items;position=at;seriesName=label;parentProject=p;
  if(p&&items[at]!==p.main)audience.hit('extras',p.url);
  if(!viewer.open){
    returnTo=document.activeElement;
    pauseStage();
    viewer.showModal();
    $('[data-close]',viewer).focus({preventScroll:true});
  }
  showMedia(0);
}
function showMedia(step){
  if(!group.length)return;
  position=(position+step+group.length)%group.length;
  const m=group[position];
  if(group===island&&step){
    const rail=$('#prints'),node=rail?.children[position];
    if(node){
      const a=rail.getBoundingClientRect(),b=node.getBoundingClientRect();
      if(b.left<a.left-1||b.right>a.right+1)rail.scrollLeft+=b.left-a.left;
      returnTo=node;
    }
  }
  const title=group.length===1&&parentProject&&parentProject.main===m?parentProject.title:(m.title||seriesName);
  $('#label').textContent=title;
  panel.style.setProperty('--film-r',Number(m.r)||16/9);
  panel.innerHTML=display(m);
  const local=$('video',panel);
  if(local&&m.silent)local.loop=true;
  const frame=$('iframe',panel);
  if(frame&&window.Vimeo?.Player&&parentProject){
    try{
      const sdk=new Vimeo.Player(frame);
      audience.film(sdk,m!==parentProject.main,()=>frame.isConnected,parentProject.url);
    }catch{}
  }
  panel.classList.toggle('portraitPrint',(parentProject?.n===9&&!m.id)||m.project==='balencaiga');
  panel.classList.toggle('still',!(m.id||m.mp4||m.music));
  const controls=$('#controls'),was=controls.contains(document.activeElement)?document.activeElement?.dataset?.step:null;
  const fallback=m.project?`<a href="/work/${esc(m.project)}/">View project ↗</a>`:parentProject?'<button class="shareMedia" data-share>Share</button>':'';
  controls.innerHTML=group.length>1?`<button data-step="-1">Previous</button><div class="status">${position+1} / ${group.length} ${fallback}</div><button data-step="1">Next</button>`:`<span></span>${fallback}<span></span>`;
  if(was)$(`[data-step="${was}"]`,controls)?.focus({preventScroll:true});
  const element=panel.firstElementChild;
  if(m.mp4||m.music)($('video,audio',panel)).addEventListener('error',()=>{
    if(element.isConnected)panel.innerHTML=image(m.src,title,'eager');
  },{once:true});
}
viewer.addEventListener('close',()=>{
 if(viewer.open)return;
 panel.replaceChildren();group=[];parentProject=null;
 if(returnTo?.isConnected)returnTo.focus({preventScroll:true});
 returnTo=null;
});
viewer.addEventListener('keydown',e=>{
  if(e.target.matches('input,video,audio,iframe'))return;
  if(e.key==='ArrowRight')showMedia(1);
  if(e.key==='ArrowLeft')showMedia(-1);
});
panel.addEventListener('click',e=>{if(e.target===panel)viewer.close()});
let touchOrigin;
panel.addEventListener('touchstart',e=>{
 touchOrigin=e.touches.length===1&&(!window.visualViewport||visualViewport.scale<=1)&&!e.target.closest('audio,video,input')?
  [e.touches[0].clientX,e.touches[0].clientY]:null;
},{passive:true});
panel.addEventListener('touchend',e=>{
 if(!touchOrigin||!e.changedTouches.length)return;
 const x=e.changedTouches[0].clientX-touchOrigin[0],y=e.changedTouches[0].clientY-touchOrigin[1];
 touchOrigin=null;
 if(y>70&&y>Math.abs(x)*1.5)viewer.close();
 else if(group.length>1&&Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.4)showMedia(x<0?1:-1);
},{passive:true});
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
// Keep the approved crops on all devices. The larger file uses the same art.
const largeArtwork={
 'grid/4.webp':['island/summer.avif',1280],
 'grid/11.webp':['folio/11.webp',1280],
 'grid/20.webp':['folio/20.webp',960]
};
const dot='<span class="dot" aria-hidden="true"></span>';
const play='<svg viewBox="0 0 34 34" fill="currentColor" aria-hidden="true"><path d="M12 8.5v17L26 17Z"/></svg>';
const bookIcon='<svg viewBox="0 0 23 22" width="21" height="20" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M1 4c4-1.6 7.3-.9 10.5 1.1C15 3 18 2.4 22 4v14c-3.8-1.4-7.5-.8-10.5 1-3.3-1.8-6.6-2.4-10.5-1ZM11.5 5v14"/></svg>';
function image(src,alt='',priority='lazy',extra=''){
  const larger=largeArtwork[src];
  if(larger)extra+=` srcset="${src} ${larger[1]}w, ${larger[0]} 1920w" sizes="${priority==='lazy'?'auto, ':''}(max-width:860px) 100vw, 55vw"`;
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
      0:['QoQa — Otty','Ads','QoQa']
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
const mobileOrder=[5,4,1,0,3,6,9,13,7,8,10,12];
const mobileEdit=[...portfolioInfo.selected].sort((a,b)=>mobileOrder.indexOf(a.n)-mobileOrder.indexOf(b.n));
const shortNames={0:'QoQa — Otty',3:'DJ Snake × Don Toliver',5:'Say It With Your Chest',13:'Cambrure',4:'L’Île Bleue'};
const briefNames={0:'QoQa — Otty',1:'Idle Kings',3:'DJ Snake',5:'Say It With Your Chest',13:'Cambrure',4:'L’Île Bleue',51:'Last Summer',48:'Beauty Interrupted',12:'Drake',7:'Pippin'};
function teaserPicture(priority){
  return `<div class="picture">${image('/showreel/one-more-cover.webp?v=cut24','One More',priority?'eager':'lazy',priority?'fetchpriority="high"':'')}<video class="motion" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video></div>`;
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
    const p=getProject(n),title=p.title;
    const label=n===0?'Ads':'Short film';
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
const sketches=portfolioInfo.sketchbook;
const research=sketches.flatMap((s,group)=>s.items.map((m,i)=>({...m,group,title:s.name,project:s.project,number:i+1})));
const bookOrder=Array.from({length:Math.max(...sketches.map(s=>s.items.length))},(_,j)=>research.map((m,i)=>m.number===j+1?i:null).filter(n=>n!==null)).flat();
// Keep tall photographs in pairs so a narrow print never occupies a full
// row on its own. The viewer follows the same sequence as the wall.
function pairPages(order){
 const a=order.slice();
 for(let i=0;i<a.length;i++){
   if((research[a[i]].r||1)>1.3)continue;
   const j=a.findIndex((k,n)=>n>i&&(research[k].r||1)<=1.3);
   if(j>0){a.splice(i+1,0,a.splice(j,1)[0]);i++}
 }
 return a;
}
const initialBook=pairPages(bookOrder);
const pocket=matchMedia('(max-width:700px)');
// Keep every slot in the layout for history and the shuffle, but wait
// until it approaches the viewport before assigning an image URL.
function deferredStill(m,title){
 return `<img decoding="async" data-still="${esc(m.thumb||m.src)}"${m.thumb?' data-full="'+esc(m.src)+'"':''} alt="${esc(title)}">`;
}
let stillObserver;
function placeStills(){
 stillObserver?.disconnect();
 const slots=$$('img[data-still]',stage);
 if(!slots.length)return;
 const load=node=>{
    const box=node.getBoundingClientRect();
    const demand=Math.max(box.width,box.height)*Math.min(devicePixelRatio||1,3);
    const full=node.dataset.full;
    node.src=full&&!quiet()&&demand>(full.startsWith('plates/')?1300:1050)?full:node.dataset.still;
    node.removeAttribute('data-still');
 };
 if(!('IntersectionObserver' in window)){
   for(const node of slots){node.loading='lazy';load(node)}
   return;
 }
 const edge=quiet()?40:Math.round(innerHeight*.42);
 const observer=stillObserver=new IntersectionObserver(events=>{
   for(const {isIntersecting,target} of events){
     if(!isIntersecting||!target.isConnected)continue;
     observer.unobserve(target);
     load(target);
   }
 },{rootMargin:edge+'px 0px'});
 slots.forEach(node=>observer.observe(node));
}
function wall(order){
 let ratio=0,row='',html='',columns=0;
 const target=pocket.matches?1.66:3.85;
 function finish(){
   if(row)html+=`<div class="bookRow" style="--row:${ratio}">${row}</div>`;
   ratio=0;row='';columns=0;
 }
 order.forEach((k,i)=>{
   const m=research[k],r=m.r||1;
   if(ratio&&(pocket.matches?(r>1.3||ratio>1.3||columns===2):ratio+r/2>target))finish();
   row+=`<button class="folio" style="flex:${r} 1 0%" data-book="${i}" aria-label="View ${esc(m.title)} ${m.number}">${deferredStill(m,m.title)}${m.mp4?'<span class="mini">'+play+'</span>':''}<span class="paper">${esc(m.title)}</span></button>`;
   ratio+=r;columns++;
 });
 finish();
 return html;
}
pocket.addEventListener('change',()=>{
 if(!$('.wall'))return;
 const mark=$$('.folio').find(f=>f.getBoundingClientRect().bottom>innerHeight*.35)?.dataset.book;
 $('.wall').innerHTML=wall(view.order);placeStills();
 if(scrollY>250&&mark)$(`[data-book="${mark}"]`)?.scrollIntoView({block:'center'});
});
function sketchbook(state){
  return `<section class="book"><header class="spreadTitle"><h1>Sketchbook<sup>${research.length}</sup></h1>
    <button id="shuffle"><svg viewBox="0 0 28 28" stroke="currentColor" stroke-width="1.5" width="23" height="23" fill="none" aria-hidden="true"><path d="M4 3h16v16H4z" transform="rotate(-17 12 11)" fill="#090909"/><path d="M8 8h16v16H8z" transform="rotate(9 16 16)" fill="#090909"/><circle cx="16" cy="16" r="2" fill="currentColor"/></svg>Shuffle</button></header>
    <div class="wall">${wall(state.order)}</div></section>${footer()}`;
}
function studio(){
  return `<article class="studio"><h1 class="sr">Studio</h1>
    <video src="grey.mp4" poster="grey.webp" preload="none" muted playsinline loop aria-hidden="true"></video>
    <div class="manifest"><p>${esc(STUDIO[0])}</p>${CONTACT}</div>
    <div class="prose">${STUDIO.slice(1).map(t=>'<p>'+esc(t)+'</p>').join('')}</div>
  </article><a class="booklink" href="/sketchbook/"><span>Sketchbook</span><div>${[0,2,3,4].map(i=>image(sketches[i].items[0].src)).join('')}</div></a>`;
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
// A cut is addressed by its original position, even when the edit groups
// material from several chapters. No new history entry for an insert.
const num=i=>String(i).padStart(2,'0');
const expandIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/></svg>';
const pauseIcon='<svg viewBox="0 0 34 34" fill="currentColor" aria-hidden="true"><path d="M11 9h4v16h-4zM19 9h4v16h-4z"/></svg>';
const arrows=()=>[-1,1].map(n=>`<button data-turn="${n}" aria-label="${n===1?'Next':'Previous'}"><svg aria-hidden="true" viewBox="0 0 32 22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 11h27M20 2l9 9-9 9"/></svg></button>`).join('');
function refs(p,sets=p.sections.map((_,s)=>s)){
 return sets.flatMap(s=>p.sections[s].items.map((m,i)=>({s,i,m})));
}
function frameButton({m,s,i},label){
 return `<button type="button" class="plate" data-set="${s}" data-at="${i}" aria-label="${m.id?'Play':'View'} ${esc(m.title||label)}">${image(portfolioInfo.summerStills[m.id]||m.src,m.title||label)}${m.id?'<span class="mini">'+play+'</span>':''}</button>`;
}
function inlineClip({s,i,m},label,compact=false){
 return `<div class="inlineClip${compact?' smallClip':''}" style="--r:${m.r};--px:${m.natural||m.w||640}px" data-source="${esc(m.mp4)}">
   <button class="toggleClip" aria-label="Play ${esc(label)}">${image(m.src,label)}
    <video muted playsinline preload="none" aria-hidden="true" disablepictureinpicture></video>
    <span class="clipMark">${play}</span>
   </button>
   <button class="expandClip" aria-label="Expand ${esc(label)}" data-set="${s}" data-at="${i}">${expandIcon}</button>
  </div>`;
}
function atlas(p,series,title,cols){
 if(!series.length)return '';
 const size=cols||Math.min(series.length,series[0].m.r<1.1?(series.length%5===0?5:series.length%3===0&&series.length<=9?3:4):(series.length%3===0?3:2));
 return `<section class="chapter atlas ${series[0].m.r<1.1?'upright':''}" style="--size:${size}">
  <h2>${esc(title)}</h2><div class="atlasGrid">${series.map((ref,k)=>{
   const {m}=ref,name=title+' '+num(k+1);
   return m.mp4?inlineClip(ref,name,true):`<div class="mount" style="--r:${m.r}">${frameButton(ref,name)}</div>`;
  }).join('')}</div></section>`;
}
function listening(p,i){
 const m=p.sections[i].items[0];
 return `<section class="chapter listening"><div>${frameButton({s:i,i:0,m},m.title)}</div>
 <div><small>Original soundtrack</small><h2>${esc(m.title)}</h2>
 <audio controls preload="metadata" aria-label="${esc(m.title)}" src="${esc(m.music)}"></audio>${portfolioInfo.sound(p)}</div></section>`;
}
function reelEdit(p,series,title,{scrub=false,lead=null}={}){
 const first=lead||series[0].m;
 return `<section class="chapter editor ${scrub?'dive':''}" data-reel="${esc(series.map(r=>r.s+'-'+r.i).join(','))}" style="--r:${first.r}">
   <div class="plateHeader"><h2>${esc(title)}</h2><div><span class="readout">01 / ${num(series.length)}</span>${arrows()}</div></div>
   <div class="projector">
    ${inlineClip({...series[0],m:first},title)}
    <div class="playhead"><input type="range" min="0" max="1000" value="0" aria-label="Scrub through the shot"></div>
   </div>
   <div class="frames" aria-label="Choose a shot">${series.map(({m,s,i},k)=>`<button data-shot="${k}" data-chapter="${s}" aria-label="Shot ${k+1}" aria-pressed="${!k}">${image(m.src)}</button>`).join('')}</div>
  </section>`;
}
function bleu(p){
 const shots=refs(p);
 // The long takes are preserved in order beneath a separate full-resolution
 // prologue. A visitor can stop at an exact frame without scroll capture.
 return `<div class="spread">${reelEdit(p,[{s:0,i:0,m:shots[0].m}],'At the waterline',{scrub:true,lead:{src:'plates/6-14.jpg',r:16/9,mp4:'preview/2/hd/6.mp4',natural:1920}})}
 ${atlas(p,[1,2,3,4,0,5,6,7].map(i=>shots[i]),'Above',4)}
 <section class="chapter comparison crossing"><h2><span>Surface</span><span>Underwater</span></h2>
  <div class="wipe">${image('plates/6-88.jpg','A circle of dancers from below')}${image('plates/6-100.jpg','A circle of dancers from above')}
   <span aria-hidden="true"></span>
   <input type="range" min="0" max="100" value="48" aria-label="Move between the two sides of the waterline">
  </div>
 </section>
 ${atlas(p,shots.slice(8),'Below',4)}</div>`;
}
function look(p,set,k){
 const items=refs(p,[set]);
 return `<div class="pairing">${frameButton(items[k*2+1],'Look '+num(k+1))}${inlineClip(items[k*2],'Movement '+num(k+1))}</div>`;
}
function collection(p){
 return p.sections.map((section,set)=>{
  const choices=refs(p,[set]).filter(({m})=>!m.mp4);
  return `<section class="chapter collection" data-drop="${set}">
   <div class="plateHeader"><h2>${esc(section.name)}</h2><div><span class="readout">01 / 05</span>${arrows()}</div></div>
   <div class="looks">${look(p,set,0)}</div>
   <div class="frames">${choices.map(({m},i)=>`<button data-shot="${i}" aria-label="Look ${i+1}" aria-pressed="${!i}">${image(m.src)}</button>`).join('')}</div>
  </section>`;
 }).join('');
}
function spreads(p){
 return p.sections.map((g,s)=>{
   const all=refs(p,[s]);
   return `<section class="chapter issue" data-issue="${s}">
    <div class="plateHeader"><h2>Issue ${num(s+1)}</h2><div><span class="readout">01 / 05</span>${arrows()}</div></div>
    <div class="sheets">${all.filter((_,k)=>k%2===0).map((a,k)=>`<div class="pairing" ${k?'hidden':''}>${frameButton(a,'Print '+(k+1))}${frameButton(all[k*2+1],'Plate '+(k+1))}</div>`).join('')}</div>
    <div class="frames">${all.filter((_,k)=>k%2===0).map(({m},k)=>`<button data-shot="${k}" aria-label="Spread ${k+1}" aria-pressed="${!k}">${image(m.src)}</button>`).join('')}</div>
   </section>`;
 }).join('');
}
function trackList(p,title){
 const tracks=refs(p,[0]);
 return `<section class="chapter tracklist"><h2>${esc(title)}</h2>${tracks.map(({s,i,m})=>`<button data-set="${s}" data-at="${i}"><small>${num(i+1)}</small>${image(m.src)}<span>${esc(m.title)}</span><small>${time(m.s)}</small>${play}</button>`).join('')}</section>`;
}
function summer(p){
 // The two old contact sheets repeat nineteen photographs. Keep the one
 // outtake that did not feature in the original thematic selection.
 const edit=refs(p,[0,1,2,3,4]),published=new Set(edit.map(x=>x.m.src));
 const outtakes=refs(p,[5,6]).filter(a=>!published.has(a.m.src));
 return listening(p,2)+atlas(p,refs(p,[0]),'At the box office',3)+
  atlas(p,refs(p,[1]),'The posters',2)+atlas(p,refs(p,[3]),'The heatwave',5)+
  atlas(p,[...refs(p,[4]),...outtakes],'Behind the scenes',4);
}
const island=portfolioInfo.summerPrints;
function lookbook(){
 const title='L’Île Bleue · Mike Palace';
 return `<section class="chapter lookbook" aria-label="Summer photographs">
  <header><div><h2>Photographs<sup>${island.length}</sup></h2>
   <p>Mike Palace · <a target="_blank" rel="noopener noreferrer" href="https://18-55.fr/archive/lile-bleue/">18-55 ↗</a></p></div>
   <div class="turns">${[-1,1].map(step=>`<button data-print-step="${step}" aria-label="${step===1?'Next':'Previous'} photographs" aria-controls="prints"><svg viewBox="0 0 32 22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 11h27M20 2l9 9-9 9"/></svg></button>`).join('')}</div>
  </header>
  <div id="prints">${island.map((m,i)=>`<button data-print="${i}" style="--format:${m.r}" aria-label="View photograph ${i+1} of ${island.length}">${deferredStill(m,title+' '+num(i+1))}</button>`).join('')}</div>
 </section>`;
}
function mountLookbook(signal){
 const rail=$('#prints'),prints=$$('[data-print]',rail),buttons=$$('[data-print-step]');
 const sync=()=>{
   buttons[0].disabled=rail.scrollLeft<2;
   buttons[1].disabled=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<2;
 };
 const move=step=>{
   const start=rail.getBoundingClientRect().left;
   const targets=prints.map(el=>el.getBoundingClientRect().left-start);
   const shift=step>0?targets.find(t=>t>2):targets.reverse().find(t=>t< -2);
   if(shift!=null)rail.scrollBy({left:shift,behavior:reduced.matches?'instant':'smooth'});
 };
 buttons.forEach(el=>el.addEventListener('click',()=>move(+el.dataset.printStep),{signal}));
 rail.addEventListener('scroll',sync,{signal,passive:true});
 window.addEventListener('resize',sync,{signal});
 rail.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   const next=prints[+e.target.dataset.print+(e.key==='ArrowRight'?1:-1)];
   if(next){e.preventDefault();next.focus()}
 },{signal});
 sync();
}
function extras(p){
 const all=refs(p);
 if(!all.length){
  const frames=sketches.find(g=>g.project===p.url)?.items||[];
  if(frames.length<2)return '';
  const theme={7:'The haircut',14:'Dreamberry',16:'Signal loss',25:'In flight',29:'Petals',32:'Flies',49:'Office hours',50:'Smoke'};
  return `<section class="chapter contactSheet"><h2>${esc(theme[p.n]||'Film stills')}</h2><div class="stills" style="--plates:${frames.length}">${frames.map((m,i)=>`<button data-grab="${i}" aria-label="View film still ${i+1}">${image(m.src,p.title+' — '+num(i+1))}</button>`).join('')}</div></section>`;
 }
 const filmstrips={5:'Shots',8:'Shorts',13:'Gold in motion',15:'In the corridor',18:'Her in motion',19:'Gestures',21:'Him in motion',22:'In the cracks',45:'On the shelves'};
 if(filmstrips[p.n]){
   if(p.n===5)return reelEdit(p,[2,4,0,1,3,5,6,7,8,9].map(i=>all[i]),filmstrips[p.n]);
   return reelEdit(p,all,filmstrips[p.n]);
 }
 switch(p.n){
  case 0:return qoqa(p);
  case 1:return idle(p);
  case 3:return snake(p);
  case 4:return lookbook()+atlas(p,all.filter(({m})=>m.id!==p.main.id),'The series',5);
  case 20:return atlas(p,all.filter(({m})=>m.id!==p.main.id),'The series',5);
  case 6:return bleu(p);
  case 9:return collection(p);
  case 11:return chapter(p,0)+atlas(p,refs(p,[1]),'In the garden',4);
  case 12:return trackList(p,'The listening session')+atlas(p,refs(p,[1,2]),'Artwork',4);
  case 17:return trackList(p,'Alba');
  case 26:return chapter(p,0)+p.sections.slice(1).map((g,j)=>atlas(p,refs(p,[j+1]),g.name)).join('');
  case 27:return atlas(p,refs(p,[0]),'The shore',2)+atlas(p,refs(p,[1]),'The water',2);
  case 28:return atlas(p,all.filter(a=>!a.m.mp4),'Fragments',3)+atlas(p,all.filter(a=>a.m.mp4),'In motion',4);
  case 31:case 36:case 53:return chapter(p,0,{cols:p.n===53?3:2});
  case 33:return atlas(p,refs(p,[0]),'Collection I',3)+atlas(p,refs(p,[1]),'Collection II',3);
  case 39:return listening(p,0)+atlas(p,refs(p,[1,2]),'Stills',5);
  case 42:return atlas(p,refs(p,[0]),'Reflections',5)+atlas(p,refs(p,[1]),'Echoes',5);
  case 48:return spreads(p);
  case 51:return summer(p);
  case 55:return p.sections.slice(0,5).map((g,i)=>atlas(p,refs(p,[i]),i?g.name:'Plates',i?null:3)).join('');
 }
 const themes={
  10:['Stills','In motion'],24:['Stills','Sequences'],30:['Plumage','Flight'],
  37:['Stills','Sequences'],38:['Stills','On the floor'],44:['Forms','In motion'],46:['Stills','In motion']
 };
 if(themes[p.n]){
  const [pictures,clips]=themes[p.n];
  return atlas(p,all.filter(a=>!a.m.mp4),pictures)+atlas(p,all.filter(a=>a.m.mp4),clips);
 }
 const titles={23:'Windows',34:'Falling leaves',35:'Campaign stills',40:'Movements',41:'Portraits',43:'Field photographs',47:'Portraits',52:'Loops',54:'Postcards'};
 return atlas(p,all,titles[p.n]||p.sections[0].name.split(' / ')[0]);
}

// One moving insert at a time. Avoid fetching an entire grid of MP4 files.
function mountPlates(p,signal){
 const watching=new Set(),ratios=new Map();
 let active=null,preferred=null,raf=0;
 const choose=node=>{
   if(active&&active!==node)$('video',active)?.pause();
   active=node;
   if(!node)return;
   const v=$('video',node);
   if(!v.paused||node.dataset.pending)return;
   if(!v.getAttribute('src')){
     v.defaultMuted=true;v.muted=true;v.playsInline=true;
     v.src=node.dataset.source;
   }
   if(v.ended)v.currentTime=0;
   node.dataset.pending='1';
   v.play().then(()=>{if(active!==node||signal.aborted)v.pause()}).catch(()=>{
     if(active===node&&v.paused)node.dataset.paused='1';
   }).finally(()=>{delete node.dataset.pending});
 };
 function sync(){
   raf=0;
   if(signal.aborted)return;
   if(document.hidden||viewer.open||contact.open||$$('audio',stage).some(a=>!a.paused)){choose(null);return}
   if(preferred?.isConnected&&ratios.get(preferred)>.18){choose(preferred.dataset.paused?null:preferred);return}
   preferred=null;
   if(quiet()){choose(null);return}
   let pick=null,best=Infinity;
   for(const node of watching){
    if(!node.isConnected||ratios.get(node)<.36||node.dataset.paused)continue;
    const r=node.getBoundingClientRect();
    const distance=Math.abs((r.y+r.height*.5)-innerHeight*.53)+Math.abs((r.x+r.width*.5)-innerWidth*.5)*.12;
    if(distance<best){best=distance;pick=node}
   }
   choose(pick);
 }
 function tick(){if(!raf)raf=requestAnimationFrame(sync)}
 const observer=new IntersectionObserver(events=>{
   for(const e of events)ratios.set(e.target,e.intersectionRatio);
   tick();
 },{threshold:[0,.18,.36,.48,.6,.75,.9,1]});
 function stop(node){
   if(!node)return;
   if(node===active)choose(null);
   if(node===preferred)preferred=null;
   watching.delete(node);ratios.delete(node);observer.unobserve(node);
   const v=$('video',node);
   v.onloadedmetadata=v.ontimeupdate=v.onended=v.onplaying=v.onpause=v.onseeked=v.onerror=null;
   v.pause();v.removeAttribute('src');v.load();
 }
 function attach(node){
   const v=$('video',node),toggle=$('.toggleClip',node),mark=$('.clipMark',node);
   v.loop=!node.closest('.editor:not(.dive)');
   function state(on){
     node.classList.toggle('running',on);
     mark.innerHTML=on?pauseIcon:play;
     toggle.setAttribute('aria-label',(on?'Pause ':'Play ')+$('img',node).alt);
   }
   v.onplaying=()=>{state(true);node.classList.add('loaded')};
   v.onpause=()=>state(false);
   v.onerror=()=>{state(false);node.classList.remove('loaded');node.dataset.paused='1'};
   toggle.onclick=()=>{
     preferred=node;
     if(!v.paused){node.dataset.paused='1';choose(null)}
     else{delete node.dataset.paused;choose(node);audience.hit('extras',p.url)}
   };
   node.onpointerenter=e=>{
     if(e.pointerType==='mouse'&&!quiet()&&!node.dataset.paused){preferred=node;tick()}
   };
   node.onpointerleave=()=>{if(preferred===node&&!node.dataset.paused){preferred=null;tick()}};
   watching.add(node);observer.observe(node);
 }
 for(const node of $$('.inlineClip'))attach(node);
 for(const section of $$('.editor,.collection,.issue')){
   const strip=$('.frames',section),buttons=$$('[data-shot]',strip);
   const deck=section.dataset.reel?.split(',').map(pair=>{
    const [s,i]=pair.split('-').map(Number);return {s,i,m:p.sections[s].items[i]};
   });
   const slider=$('input',section),isDive=section.classList.contains('dive');
   const screen=$('.looks,.projector,.sheets',section);
   let pos=0,scrubbing=false;
   const progress=t=>{
     slider.style.setProperty('--pos',t*100+'%');slider.value=Math.round(t*1000);
   };
   function show(i,manual=true){
     pos=(i+buttons.length)%buttons.length;
     buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===pos)));
     $('.readout',section).textContent=num(pos+1)+' / '+num(buttons.length);
     const b=buttons[pos];
     const delta=b.getBoundingClientRect().left-strip.getBoundingClientRect().left+(b.offsetWidth-strip.offsetWidth)/2;
     strip.scrollBy({left:delta,behavior:quiet()?'instant':'smooth'});
     if(section.classList.contains('issue')){
       $$('.pairing',section).forEach((el,k)=>el.hidden=k!==pos);return;
     }
     stop($('.inlineClip',section));
     if(deck){
       const cut=deck[pos];
       const img=$('.inlineClip',section);
       img.outerHTML=inlineClip(cut,'Shot '+num(pos+1));
       progress(0);
     }else screen.innerHTML=look(p,+section.dataset.drop,pos);
     const node=$('.inlineClip',section);
     attach(node);track();
     if(manual){
       preferred=node;
       if(!quiet())choose(node);
       audience.hit('extras',p.url);
     }
   }
   function track(){
    if(!slider)return;
    const node=$('.inlineClip',section),v=$('video',node);
    v.ontimeupdate=()=>{if(!scrubbing&&v.duration)progress(v.currentTime/v.duration)};
    if(!isDive)v.onended=()=>{if(active===node&&!quiet()&&!signal.aborted)show(pos+1,false);else{node.dataset.paused='1';v.pause()}};
   }
   track();
   if(slider){
     slider.onpointerdown=()=>{scrubbing=true};
     slider.onpointercancel=slider.onpointerup=slider.onblur=()=>{scrubbing=false};
     slider.oninput=()=>{
       const node=$('.inlineClip',section),v=$('video',node),t=slider.value/1000;
       preferred=node;node.dataset.paused='1';choose(null);progress(t);
       const seek=()=>{if(v.duration)v.currentTime=Math.max(0,t*(v.duration-.04))};
       if(v.readyState)seek();
       else{v.onloadedmetadata=seek;if(!v.getAttribute('src')){v.preload='auto';v.src=node.dataset.source}}
       v.onseeked=()=>{if(v.readyState>=2)node.classList.add('loaded')};
     };
   }
   if(isDive)continue;
   for(const b of $$('[data-turn]',section))b.onclick=()=>show(pos+Number(b.dataset.turn));
   buttons.forEach((b,i)=>b.onclick=()=>show(i));
   gestures(screen,step=>show(pos+step),signal);
   section.addEventListener('keydown',e=>{
    if(e.target.matches('input'))return;
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
     e.preventDefault();show(pos+(e.key==='ArrowRight'?1:-1));buttons[pos].focus({preventScroll:true});
    }
   },{signal});
 }
 for(const audio of $$('audio',stage)){
   audio.addEventListener('play',()=>{choose(null);audience.hit('extras',p.url)},{signal});
   audio.addEventListener('pause',tick,{signal});
 }
 for(const modal of [viewer,contact]){
  modal.addEventListener('toggle',tick,{signal});
  modal.addEventListener('close',tick,{signal});
 }
 document.addEventListener('visibilitychange',tick,{signal});
 reduced.addEventListener('change',tick,{signal});
 signal.addEventListener('abort',()=>{
   observer.disconnect();cancelAnimationFrame(raf);
   for(const node of watching)stop(node);
 });
}

function snake(p){
  return `<section class="chapter comparison">
     <h2><span>On set</span><span>Final cut</span></h2>
     <div class="wipe">${image('/v55/stills/crowd.webp','Dancers in the final music video')}${image('snake/58.webp','Stage, rigging and lighting on set')}
       <span aria-hidden="true"></span>
       <input type="range" min="0" max="100" value="48" aria-label="Reveal the set or the final cut">
     </div>
   </section>
   ${atlas(p,refs(p,[1]),'Title treatments',5)}${chapter(p,0)}${atlas(p,refs(p,[2]),'From the set',2)}${chapter(p,3)}`;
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

  const next=getProject(editOrder[(editOrder.indexOf(p.n)+1)%editOrder.length]);
  const feature=selectedCut||p.main;
  const frame=selectedCut&&selectedCut.id!==p.main?.id?(portfolioInfo.summerStills[selectedCut.id]||selectedCut.src):portfolioInfo.poster(p);
  const ratio=(p.n===11&&frame===portfolioInfo.poster(p))?16/9:selectedCut?.r||({30:.8,41:.8,44:.8,46:.8,55:.75325})[p.n]||feature?.r||16/9;
  return `<article class="project" data-project="${p.n}">
    <div class="screening${feature&&feature.r<1?' tall':''}">
      <button ${feature?'data-play="'+p.n+'"':'data-set="0" data-at="0"'} aria-label="${feature?'Play':'View'} ${esc(p.title)}" style="--r:${ratio}">
        ${image(frame,p.title,'eager','fetchpriority="high"')}
        ${feature?'<span class="cue">'+play+'</span>':''}
      </button>
    </div>
    <div class="filmline"><span>${selectedCut?esc(selectedCut.title||cats[p.cat]):p.n===1?"Full film":cats[p.cat]} ${dot} ${feature?time(feature.s)||'Film':'Photography'}</span>
      <div class="filmActions"><button id="share" data-share>Share</button><button data-scroll="about">${p.n===1?'Episodes':p.n===3?'On set':p.n===0?'Campaign':p.n===6?'Explore':'Project'}</button></div></div>
    <div class="intro" id="about">
      <h1>${esc(p.title).replace(' — ','<br>')}</h1>
      <div><p>${esc(p.desc||p.title)}</p>${credits(p)}${portfolioInfo.press(p)||''}${[39,51].includes(p.n)?'':portfolioInfo.sound(p)}</div>
    </div>
    ${extras(p)}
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
  const source='/showreel/one-more-preview.mp4?v=cut24';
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
          if(!film.paused&&info.mediaTime>=film.duration-.048)film.currentTime=0;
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
  closeDialogs();stopPreview();photosObserver?.disconnect();stillObserver?.disconnect();controller?.abort();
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
  if(p)mountPlates(p,signal);
  if(p?.n===3||p?.n===6){
    const range=$('.wipe input');
    range.oninput=()=>range.parentElement.style.setProperty('--split',range.value+'%');
  }
  if(document.activeElement!==document.body)stage.focus({preventScroll:true});
  if(view.details&&$('details'))$('details').open=true;
  scrollTo(0,view.y);
  if(section==='sketchbook'||p?.n===4)placeStills();
  if(p?.n===4)mountLookbook(signal);
  if(p&&!view.y){
    const deepLink=s.get('section');
    let node;
    if(deepLink!==null&&/^\d+$/.test(deepLink)){
      const n=Number(deepLink);
      node=$(`[data-set="${n}"],[data-chapter="${n}"],[data-issue="${n}"]`)?.closest('.chapter');
      if(!node)node=$('.chapter');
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
  if('contact' in d){stopPreview();if(activeProject)pauseStage();contact.showModal()}
  else if('close' in d)b.closest('dialog').close();
  else if('share' in d)shareProject(b,viewer.open?parentProject:activeProject);
  else if('step' in d)showMedia(+d.step);
  else if('scroll' in d)document.getElementById(d.scroll).scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  else if('play' in d){
    const p=getProject(+d.play);
    if(p?.main)present([p===activeProject&&selectedCut||p.main],0,p.title,p);
  }else if('print' in d){
    present(island,+d.print,'L’Île Bleue · Mike Palace',activeProject);
  }else if('set' in d){
    const set=activeProject.sections[+d.set],item=set.items[+d.at],chapter=b.closest('.chapter');
    if(chapter?.classList.contains('dive')){
      present([{...item,src:portfolioInfo.poster(activeProject),mp4:'preview/2/hd/6.mp4',title:'At the waterline'}],0,activeProject.title,activeProject);
    }else if(chapter?.classList.contains('atlas')){
      const members=$$('button[data-set]',chapter).map(button=>activeProject.sections[+button.dataset.set].items[+button.dataset.at]);
      present(members,members.indexOf(item),$('h2',chapter).textContent,activeProject);
    }else if(chapter?.classList.contains('collection')){
      const members=set.items.filter(t=>!!t.mp4===!!item.mp4);
      present(members,members.indexOf(item),set.name,activeProject);
    }else if(chapter?.classList.contains('editor')){
      const members=chapter.dataset.reel.split(',').map(pair=>{
        const [i,j]=pair.split('-').map(Number);return activeProject.sections[i].items[j];
      });
      present(members,members.indexOf(item),activeProject.title,activeProject);
    }else present(set.items,+d.at,set.name,activeProject);
  }else if('grab' in d){
    const group=sketches.find(g=>g.project===activeProject.url);
    present(group.items,+d.grab,activeProject.title,activeProject);
  }else if('book' in d)present(view.order.map(i=>research[i]),+d.book,'Sketchbook');
  else if(b.id==='shuffle'){
    view.order=pairPages(shuffled(view.order));$('.wall').innerHTML=wall(view.order);placeStills();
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
