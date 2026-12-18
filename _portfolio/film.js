'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const stage=$('#stage'), viewer=$('#viewer'), layout=$('#layout');
const names={all:'Work',ads:'Ads',short:'Films',music:'Music'};
Object.defineProperty(names,'reel',{value:'Showreel'});
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pad=n=>String(n).padStart(2,'0'), time=s=>{const whole=Math.max(1,Math.round(Number(s)||0));return pad(Math.floor(whole/60))+':'+pad(whole%60)};
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'), touch=matchMedia('(hover: none), (pointer: coarse), (max-width: 700px)');
const blocked=()=>noMotion.matches||navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
/* SHARE_ROUTES */
const portfolioInfo=portfolioSearch(WORK,STUDIO,SHARE_ROUTES);
const categoryPaths={all:'/',ads:'/ads/',short:'/shorts/',music:'/music/'};
const urlFor=(p,cat='all',list=false)=>{
 if(p)return '/work/'+p.url+'/';
 if(!list)return categoryPaths[cat]||'/';
 const s=new URLSearchParams();
 if(cat!=='all')s.set('category',cat);
 return '/work/'+(s.size?'?'+s.toString():'')
};
function setShareMeta(path){
 const item=SHARE_ROUTES[path];
 if(!item){document.title='404 — SOUPIIR';return}
 const [title,desc,photo,alt]=item, image=new URL(photo,'https://soupiir.com').href, address='https://soupiir.com'+path;
 document.title=title;
 const fr=path==='/fr/studio/';
 document.documentElement.lang=fr?'fr':'en';
 document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el=>el.remove());
 if(path==='/studio/'||fr){
  for(const lang of ['en','fr','x-default']){
   const alternate=document.createElement('link');
   alternate.rel='alternate';alternate.hreflang=lang;
   alternate.href='https://soupiir.com'+(lang==='fr'?'/fr/studio/':'/studio/');
   document.head.append(alternate)
  }
 }
 const graph=document.getElementById('portfolio-schema');
 if(graph&&graph.dataset.page!==path){
  graph.textContent=JSON.stringify(portfolioInfo.schema(path));
  graph.dataset.page=path
 }
 for(const [rel,href] of Object.entries({canonical:address,image_src:image})){
  const link=$('link[rel="'+rel+'"]');if(link)link.href=href
 }
 const fields={'og:locale':fr?'fr_FR':'en_US','description':desc,'og:title':title,'og:description':desc,'og:url':address,'og:image':image,'og:image:secure_url':image,'og:image:alt':alt,'twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':alt,'twitter:url':address};
 for(const [k,v] of Object.entries(fields)){
  const tag=document.head.querySelector('meta['+(k.startsWith('og:')?'property':'name')+'="'+k+'"]');
  if(tag)tag.content=v
 }
}
function routeState(){
 const s=new URLSearchParams(location.search);
 const path=location.pathname.replace(/\/index\.html$/,'/'),legacy=path==='/';
 const film=path.match(/^\/work\/([a-z0-9-]+)\/$/)?.[1]||(legacy?s.get('film'):null);
 const reel=path==='/showreel/';
 const fr=path==='/fr/studio/';
 const studio=reel||fr||path==='/studio/'||legacy&&s.has('studio');
 const index=path==='/work/'||legacy&&s.get('view')==='index';
 const cat=Object.keys(categoryPaths).find(k=>k!=='all'&&categoryPaths[k]===path);
 const ok=Object.hasOwn(SHARE_ROUTES,path)&&(!film||SHARE_ROUTES['/work/'+film+'/']);
 const state=history.state?.context;
 const requested=cat||s.get('category')||(film&&state?.category);
 category=Object.hasOwn(categoryPaths,requested)?requested:'all';
 listMode=index||!!(film&&state?.listMode);
 if(index&&s.has('q')){
  s.delete('q');
  history.replaceState(history.state,'',path+(s.size?'?'+s.toString():'')+location.hash)
 }
 current=WORK.find(p=>p.url===film);
 const canonical=reel?'/showreel/':fr?'/fr/studio/':studio?'/studio/':urlFor(current,category,listMode).split('?')[0];
 if(ok&&legacy&&(film||studio||index||cat||s.has('category'))){
   const url=new URL(studio?'/studio/':urlFor(current,category,listMode),location.origin);
   for(const [k,v] of s)if(!['film','category','studio','q','view'].includes(k))url.searchParams.append(k,v);
   history.replaceState({...history.state,context:{category,listMode}},'',url.pathname+url.search+location.hash)
 }
 if(ok)setShareMeta(canonical);
 return {s,studio,fr,reel,ok:ok&&(!film||!!current)}
}
const audience=window.soupiirCounts||{hit(){},view(){},film(){},observe(){}};
const play='<i class="play" aria-hidden="true"></i>';
let current,category,listMode,works,sections,focusMedia,lightIndex,lightItems,activePreview,hoverTimer,scrollTimer;
const tileLink=p=>p.n===99991?'#one-more':urlFor(p,category,listMode);
const catLink=c=>urlFor(null,c,listMode);
const vurl=m=>'https://player.vimeo.com/video/'+(m.embedId||m.id)+'?'+(m.h?'h='+m.h+'&':'')+'autoplay=1&title=0&byline=0&portrait=0&dnt=1&playsinline=1&autopause=1&controls=1&muted=0';
const count=p=>p.n===99991?'Coming soon':!p.main?'37 stills':p.main.s?time(p.main.s):'';
history.scrollRestoration='manual';
function nav(href,autoplay=true){
 if(!document.head.querySelector('link[rel="canonical"]')){location.assign(href);return}
 const target=new URL(href,location.href),from=location.pathname;
 const same=target.pathname===from&&target.search===location.search;
 if(same){window.scrollTo({top:0,behavior:blocked()?'instant':'smooth'});return}
 const toSheet=target.pathname==='/work/',withinSheet=from==='/work/'&&toSheet;
 const nextProject=current&&target.pathname.startsWith('/work/')&&!toSheet;
 const historyData={...history.state,sy:window.scrollY,selected:projection?.selected??history.state?.selected};
 history.replaceState(historyData,'',location.href);
 const state={context:{category,listMode},fromPage:true,from:from,sy:0};
 if(toSheet)state.selected=current?.n??projection?.selected;
 if(withinSheet||nextProject)history.replaceState({...historyData,sy:0,selected:state.selected},'',href);
 else history.pushState(state,'',href);
 render(autoplay)
}
function restore(){
 if(history.state?.fromPage)history.back();
 else if(current&&current.n>=12){
   history.replaceState({selected:current.n,sy:0},'','/work/');render()
 }else{
   history.replaceState({sy:0},'','/');render()
 }
}
function tabs(studio){
 const index=listMode&&!current&&!studio;
 const view=current?'film':studio?'studio':index?'sheet':'home';
 document.body.dataset.view=view;
 const categories=$('#categories');
 categories.innerHTML=Object.entries(names).map(([v,n])=>{
  const on=!studio&&(current?current.cat:category)===v;
  return '<a data-route href="'+esc(catLink(v))+'" '+(on?'class="active" aria-current="page"':'')+'>'+n+((on&&v!=='all')?'<sup>'+(WORK.filter(p=>p.cat===v).length+(v==='short'?1:0))+'</sup>':'')+'</a>'
 }).join('');
 const back=$('#back');
 back.hidden=!current&&!studio;
 back.innerHTML=crossIcon+'<span>Close</span>';
 back.setAttribute('aria-label',studio?'Close studio':'Close project');
 back.onclick=restore;
 $('#share').hidden=!current;$('#share').onclick=share;$('#share').textContent='Share';
 layout.innerHTML=index?crossIcon:'<span>Index</span>'+sheetsIcon;
 layout.setAttribute('aria-label',index?'Close index':'Index — all '+(WORK.length+1)+' projects');
 layout.title=index?'Close index':'Index';
 layout.onclick=()=>{if(index)restore();else nav('/work/',false)}
}
// Keep the full credit as text. Break only at the existing editorial separator.
function filmTitle(raw){
 const mark=raw.indexOf(' — ');
 if(mark<1)return esc(raw);
 return '<span class="byline">'+esc(raw.slice(0,mark))+'</span><span class="cut"> — </span><em>'+esc(raw.slice(mark+3))+'</em>'
}
function tile(p,i){
 if(p.n===99991)return '<article class="tile" data-n="99991" data-loop="one-more"><a aria-disabled="true" aria-label="One More — Coming soon" style="cursor:default"><img draggable="false" alt="" src="'+esc(p.cover)+'"><div class="legend"><h2>One More</h2><span class="meta">Showreel · Coming soon</span></div></a></article>';
 const name=esc(p.title);
 // Reuse the strip as a placeholder for distant cards. Load the final poster
 // just ahead of scrolling at a resolution suited to this tile.
 const adaptive=p.n<1000&&'IntersectionObserver' in window;
 const url=adaptive?'/preview/2/strip/'+p.n+'.webp':p.cover;
 const img='<img draggable="false" alt="" decoding="async" loading="lazy" src="'+esc(url)+'"'+(adaptive?' data-cover="'+esc(p.cover)+'"':'')+'>';
 const meta='<span class="meta">'+(p.main?play:'')+count(p)+'</span>';
 return '<article class="tile" data-n="'+p.n+'" data-loop="'+p.loop+'"><a aria-label="'+name+'" data-route href="'+esc(tileLink(p))+'">'+img+'<div class="legend"><h2>'+filmTitle(p.title)+'</h2>'+meta+'</div></a><a class="tag" href="'+esc(catLink(p.cat==='reel'?'short':p.cat))+'" data-route aria-label="All '+names[p.cat]+'">'+names[p.cat]+'</a></article>';
}
let coverObserver;
function prepareCovers(){
 if(!('IntersectionObserver' in window))return;
 const io=coverObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const image=entry.target;
   if(!entry.isIntersecting||!image.isConnected)continue;
   io.unobserve(image);
   const n=image.closest('.tile').dataset.n;
   const pixels=entry.boundingClientRect.width*Math.min(3,devicePixelRatio||1);
   const full=image.dataset.cover;
   const mid='/preview/2/card/'+n+'.webp';
   if('sizes' in image&&HTMLImageElement.prototype.hasOwnProperty('loading')){
    image.onerror=()=>{image.onerror=null;image.removeAttribute('srcset');image.src=full};
    image.sizes='auto, '+Math.ceil(entry.boundingClientRect.width)+'px';
    image.srcset=image.src+' 320w, '+mid+' 736w, '+full+' '+(n<12?1280:n===24?1060:960)+'w'
   }else image.src=pixels<=736?mid:full
  }
 },{rootMargin:'210px 0px'});
 for(const img of $$('.gallery img[data-cover]'))io.observe(img)
}
function grid(){
 const chosen=history.state?.selected;
 if(listMode){
  stage.innerHTML=projectionMarkup(true);
  projection=mountProjection(works,true,chosen);return
 }
 const home=category==='all';
 const limit=home?12:works.length;
 stage.innerHTML=(home?projectionMarkup(false):'')+'<div class="gallery">'+works.slice(home?1:0,limit).map(tile).join('')+'</div><div class="morework"><a data-route href="/work/">'+sheetsIcon+' View all '+(WORK.length+1)+' projects</a></div>';
 prepareCovers();
 if(home)projection=mountProjection(works.slice(0,12),false,chosen);
}
function player(m,go){
 const fallback=go?'':'<img src="'+m.src+'" alt="">';
 return '<div class="film" style="--r:'+m.r+'">'+fallback+(go?'<iframe allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen title="'+esc(m.title)+'" src="'+esc(vurl(m))+'"></iframe>':'<button class="coverplay" aria-label="Play '+esc(m.title)+'"><span>'+play+'</span></button>')+'</div>'
}
const players=new Map();
const saySound=(btn,mode)=>{
 if(!btn)return;
 const mute=mode==='quiet',playback=mode==='start';
 const title=playback?'Play with sound':mute?'Sound on':'Mute';
 btn.setAttribute('aria-label',playback?'Play with sound':mute?'Turn sound on':'Mute sound');
 btn.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/>'+(mute?'<path d="m16 10 5 5m0-5-5 5"/>':'<path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')+'</svg><span>'+title+'</span>';
 btn.dataset.mode=mode;btn.hidden=false;
};
function unmount(where){
 for(const [frame,entry]of players){
  if(!where.contains(frame))continue;
  players.delete(frame);entry.dead=true;entry.controls?.remove();
  entry.sdk?.destroy().catch(()=>{});frame.remove()
 }
 where.querySelectorAll('audio,video:not(#sign)').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
}
function pausePlayer(except){
 for(const [frame,entry]of players){
  if(frame===except)continue;
  entry.suspended=true;
  if(entry.sdk)entry.sdk.pause().catch(()=>{});
  else frame.contentWindow?.postMessage(JSON.stringify({method:'pause'}),'https://player.vimeo.com')
 }
 for(const v of $$('audio,#screen video'))if(v!==except)v.pause()
}
function soundFor(host,cover=null){
 const btn=host.querySelector('.sound'), frame=host.querySelector('iframe');
 if(!frame||!btn)return;
 const entry={dead:false,suspended:false},state={paused:true,quiet:false,silent:false};
 players.set(frame,entry);
 if(!window.Vimeo?.Player){btn.hidden=true;return}
 const sdk=entry.sdk=new Vimeo.Player(frame);
 const isReel=host===viewer&&frame.src.replace('autoplay=0','autoplay=1')===vurl(studioReel);
 let waiting=!!cover,initialSound=isReel;
 const startWithSound=()=>{
  if(entry.dead)return;
  waiting=false;
  entry.suspended=false;
  if(cover){
   frame.removeAttribute('tabindex');
   frame.removeAttribute('aria-hidden');
   cover.previousElementSibling?.remove();
   cover.remove();
   cover=null
  }
  saySound(btn,'start');
  // Send all three commands during the gesture. Some iPhones ignore volume.
  Promise.allSettled([sdk.setMuted(false),sdk.setVolume(1),sdk.play()]).then(refresh)
 };
 {
  const film=frame.closest('.film');
  film.classList.add('reel-player');
  const controls=document.createElement('span');
  controls.className='reel-seek';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Skip through video');
  controls.hidden=true;
  const count=host===viewer?host.querySelector('#counter'):host.querySelector('.filmfoot .micro');
  if(count)count.before(controls);else btn.after(controls);
  let length=isReel?studioReel.s:Infinity,queue=Promise.resolve();
  const skip=delta=>{
   if(waiting||entry.dead||controls.hidden)return;
   queue=queue.then(async()=>{
    if(entry.dead)return;
    const at=await sdk.getCurrentTime();
    if(entry.dead||!Number.isFinite(at))return;
    const to=Math.max(0,Math.min(Math.max(0,length-.50),at+delta));
    if(Math.abs(to-at)>.015){
     // A buffered seek near the end can stay pending in the Vimeo SDK.
     // Keep the next button press usable when no seeked event arrives.
     await Promise.race([sdk.setCurrentTime(to),new Promise(resolve=>setTimeout(resolve,750))])
    }
   }).catch(()=>{})
  };
  entry.skip=skip;entry.controls=controls;
  for(const delta of [-10,10]){
   const b=document.createElement('button');
   b.type='button';
   b.title=delta<0?'Back 10 seconds':'Forward 10 seconds';
   b.setAttribute('aria-label',b.title);
   b.setAttribute('aria-keyshortcuts',delta<0?'ArrowLeft':'ArrowRight');
   b.innerHTML='<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'+(delta>0?' transform="translate(28 0) scale(-1 1)"':'')+'><path d="M5 10a10.6 10.6 0 1 1-1 9M5 4v6h6"/></g><text x="14" y="18.2" fill="currentColor" text-anchor="middle" font-family="Arial, sans-serif" font-weight="600" font-size="10">10</text></svg>';
   b.onclick=()=>skip(delta);
   controls.append(b)
  }
  sdk.on('play',()=>{if(!entry.dead&&!waiting)controls.hidden=false});
  sdk.getDuration().then(seconds=>{
   if(entry.dead||!Number.isFinite(seconds)||seconds<=0)return;
   length=seconds;
   if(!isReel)return;
   studioReel.s=Math.round(seconds);
   const count=host.querySelector('#counter')?.firstChild;
   if(count?.nodeType===Node.TEXT_NODE)count.nodeValue=time(studioReel.s);
   const stamp=$('.studio-reel .reel-time');
   if(stamp)stamp.textContent=' — '+time(studioReel.s)
  }).catch(()=>{})
 }
 // On autoplay the player is mounted before the new page view is recorded.
 audience.film(sdk,host===viewer,()=>!entry.dead,current?.url);
 if(frame._firstFrame){sdk.on('playing',frame._firstFrame);sdk.on('error',frame._firstFrame)}
 const renderState=()=>{
  if(entry.dead||waiting)return;
  if(!state.paused&&entry.controls)entry.controls.hidden=false;
  saySound(btn,state.paused?'start':state.quiet||state.silent?'quiet':'active')
 };
 let update=0;
 const read=async()=>{
  const seq=++update;
  try{
   const [paused,muted,level]=await Promise.all([sdk.getPaused(),sdk.getMuted(),sdk.getVolume()]);
   if(entry.dead||seq!==update)return;
   state.paused=paused;state.quiet=muted;state.silent=level===0;
   renderState()
  }catch{}
 };
 const refresh=()=>{read()};
 sdk.on('play',()=>{
  if(entry.dead)return;
  if(document.hidden||viewer.open&&!viewer.contains(frame)){sdk.pause().catch(()=>{});return}
  if(initialSound&&!waiting){
   initialSound=false;
   sdk.setMuted(false).catch(()=>{});
   sdk.getVolume().then(v=>{if(!entry.dead&&v===0)return sdk.setVolume(1)}).catch(()=>{})
  }
  entry.suspended=false;pausePlayer(frame);state.paused=false;renderState();read()
 });
 sdk.on('pause',refresh);sdk.on('ended',refresh);sdk.on('volumechange',refresh);
 sdk.ready().then(()=>{if(!entry.dead){if(entry.suspended)sdk.pause().catch(()=>{});read()}}).catch(()=>{if(!entry.dead)btn.hidden=true});
 btn.onclick=()=>{
  if(entry.dead)return;
  initialSound=false;
  entry.suspended=false;
  if(waiting){startWithSound();return}
  if(!state.paused&&!state.quiet&&!state.silent){sdk.setMuted(true).then(read).catch(refresh);return}
  pausePlayer(frame);
  const changes=[sdk.setMuted(false)];
  if(state.silent)changes.push(sdk.setVolume(1));
  if(state.paused)changes.push(sdk.play());
  Promise.allSettled(changes).then(read)
 };
 if(isReel||cover){
  if(cover){
   if(isReel)cover.setAttribute('aria-label','Play One More with sound');
   cover.onclick=startWithSound
  }else startWithSound()
 }else saySound(btn,'start')
}
function soundButton(m){
 return m.locked?'':'<button type="button" class="sound" hidden></button>'
}
function mainFilm(film){
 const zone=$('.screening');
 if(!zone)return;
 const open=zone.querySelector('.coverplay');
 if(!open){soupiirMotion.poster(zone,film.src);soundFor(zone);return}
 // On a direct visit, put the actual player behind the cover. Keep the
 // existing tap-to-load behaviour on metered connections and alternate cuts.
 if(current?.main===film&&portfolioInfo.videoFor(current)&&!blocked()&&window.Vimeo?.Player&&zone.querySelector('.sound')){
  const holder=document.createElement('template');
  holder.innerHTML=player(film,true).replace('autoplay=1','autoplay=0');
  const frame=holder.content.querySelector('iframe');
  frame.tabIndex=-1;
  frame.setAttribute('aria-hidden','true');
  zone.querySelector('.film').prepend(frame);
  soundFor(zone,open);
  return
 }
 open.onclick=()=>{
  pausePlayer();zone.querySelector('.film').outerHTML=player(film,true);soupiirMotion.poster(zone,film.src);soundFor(zone)
 }
}
function releaseViewer(){
 resetGesture();
 viewer.querySelector('.reel-seek')?.remove();
 unmount($('#screen'));
 $('#screen').replaceChildren();$('#viewer .sound')?.remove();$('#viewer .silent')?.remove()
}

const arrow='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M8 4l8 8-8 8"/></svg>';
function chapter(s,j,lead=false){
 const a=s.items, r=a.reduce((n,m)=>n+m.r,0)/a.length;
 let cols=r<.72?5:r<1.17?3:2;
 if(a.length>=6&&r>1.17)cols=3;
 if(a.length===4||a.length===8)cols=r<=1.1?4:2;
 if(a.length===3)cols=3;
 if(a.length===6&&r<1.15)cols=3;
 if(a.length===11||a.length===16)cols=4;
 if(current?.n===55)cols=a.length===2?2:3;
 cols=Math.min(cols,a.length);
 const slide=s.carousel;
 let body=a.map((m,i)=>{
  const label=esc(m.title||s.name+' '+pad(i+1));
  if(m.music)return '<div class="record"><img alt="'+label+' artwork" loading="lazy" src="'+m.src+'"><div><p class="micro">Soupiir / Original score</p><h3>'+label+'</h3><audio preload="none" aria-label="Play '+label+'" controls src="'+m.music+'"></audio></div></div>';
  let badge=m.id||m.mp4?'<span class="stamp">'+play+(m.id&&!s.ghost&&!slide?label:m.s?time(m.s):label)+'</span>':'<span aria-hidden="true" class="zoom">+</span>';
  const tag=m.person?'<span class="who">'+esc(m.person)+'<small>'+label+(m.locked?' · Password':'')+'</small></span>':'';
  return '<button class="media'+(m.id?' vimeo':'')+'"'+mediaPreview(m)+' style="--r:'+m.r+';--natural:'+(m.natural||m.w||1280)+'px" data-sec="'+j+'" data-item="'+i+'" aria-label="'+label+'"><img loading="'+(lead?'eager':'lazy')+'" src="'+m.src+'" alt="">'+badge+tag+'</button>'
 }).join('');
 const headline=s.headline&&s.headline!==current?.desc?'<p class="subcopy">'+esc(s.headline)+'</p>':'';
 if(slide){
  const extra='';
  return '<section class="chapter sequence'+(r>1.24?' landscape':'')+'"><div class="railhead"><div><h2>'+esc(s.name)+'</h2>'+extra+'</div><div class="railtools"><span class="num" aria-live="polite">'+pad(1)+' / '+pad(a.length)+'</span><button aria-label="Scroll back" class="left">'+arrow+'</button><button aria-label="Scroll forward" class="right">'+arrow+'</button></div></div>'+headline+'<div class="rail" tabindex="0" role="group" aria-label="'+esc(s.name)+'">'+body+'</div></section>'
 }
 if(!a[0].music)body='<div class="wall'+(r>1.22?' wide':'')+'" style="--cols:'+cols+'">'+body+'</div>';
 if(lead)return '<div class="opening">'+body+'</div>';
 return '<section class="chapter'+(s.ghost?' triptych':'')+'"><h2>'+esc(s.name)+'<span class="num">'+(a[0].music?'♫':pad(a.length))+'</span></h2>'+body+'</section>'
}
const railObservers=[];
function initRails(){
 $$('.sequence').forEach(section=>{
  const rail=section.querySelector('.rail'),controls=section.querySelector('.railtools'),items=Array.from(rail.children),counter=controls.querySelector('.num');
  const left=controls.querySelector('.left'), right=controls.querySelector('.right');
  let i=0;
  const update=()=>{
   if(!rail.clientWidth)return;
   const edge=rail.getBoundingClientRect().left;
   const last=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3;
   const nearest=items.findIndex(b=>b.getBoundingClientRect().right>edge+Math.min(28,b.clientWidth*.3));
   i=Math.max(0,nearest);
   counter.textContent=pad(last&&i>0?items.length:i+1)+' / '+pad(items.length);
   rail.classList.toggle('at-start',rail.scrollLeft<2);left.disabled=rail.scrollLeft<2;right.disabled=last;
   controls.classList.toggle('still',rail.scrollWidth<=rail.clientWidth+1)
  };
  const nudge=dir=>{
   const edge=rail.getBoundingClientRect().left;
   const target=dir===1 ? items.find(b=>b.getBoundingClientRect().left>edge+3) : items.slice().reverse().find(b=>b.getBoundingClientRect().left<edge-3);
   if(target)rail.scrollBy({left:target.getBoundingClientRect().left-edge,behavior:blocked()?'instant':'smooth'})
  };
  left.onclick=()=>nudge(-1);right.onclick=()=>nudge(1);rail.onscroll=update;
  rail.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){nudge(e.key==='ArrowRight'?1:-1);e.preventDefault()}};
  const observer=new ResizeObserver(update);observer.observe(rail);railObservers.push(observer);update()
 });
}

function project(p,autoplay){
 const clip=new URLSearchParams(location.search).get('clip');
 const film=(clip&&p.sections.flatMap(s=>s.items).find(m=>m.id===clip))||p.main;
 sections=p.sections;

 let rest=sections.map((s,i)=>s.archive||!film&&!i?'':chapter(s,i)).join('');
 const archives=sections.map((s,i)=>s.archive?chapter(s,i):'').join('');
 if(archives)rest+='<details class="archive"><summary>More images & films</summary><div>'+archives+'</div></details>';

 const hero=film?'<div class="screening">'+player(film,autoplay)+'<div class="filmfoot">'+soundButton(film)+'<span class="micro">'+(film.s?time(film.s):'')+'</span><a class="steplink" href="#details">Project'+(rest?' & extras':'')+'</a></div></div>':chapter(sections[0],0,true);

 const info='<div class="project" id="details"><div class="intro"><h1>'+filmTitle(p.title)+'</h1><p>'+esc(p.desc)+'</p>'+portfolioInfo.press(p)+'</div>'+(p.credit.length?'<dl class="credit">'+p.credit.map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>':'')+'</div>';
 let next=works[(works.indexOf(p)+1)%works.length]||WORK[0];
 
 stage.innerHTML=hero+info+'<div id="extras">'+rest+'</div><div class="endlinks"><a data-route class="label" href="'+esc(urlFor(null,category,listMode))+'">'+(listMode?'Index':category==='all'?'All work':names[category])+'</a><a data-route href="'+esc(tileLink(next))+'">'+filmTitle(next.title)+'</a></div>';
 $('.endlinks .label').addEventListener('click',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();e.stopPropagation();restore()}});
 if(film){$('.screening').style.setProperty('--r',film.r);mainFilm(film)}
 if($('.steplink'))$('.steplink').onclick=e=>{e.preventDefault();pausePlayer();$('#details').scrollIntoView({behavior:blocked()?'instant':'smooth'})};
 $$('audio').forEach(el=>el.onplay=()=>pausePlayer(el));
}
async function share(){
 const url=new URL(urlFor(current),'https://soupiir.com').href;
 try{
  if(navigator.share){await navigator.share({title:current.title+' — SOUPIIR',url});return}
  await navigator.clipboard.writeText(url);
  const el=$('#share');el.textContent='Link copied';setTimeout(()=>{el.textContent='Share'},2200)
 }catch(e){if(e.name!=='AbortError')window.prompt('Project link',url)}
}

const studioReel={id:null,h:null,s:152,r:16/9,title:'One More — SOUPIIR',src:'/showreel/one-more-cover.webp'};
// A single film, also reachable from Studio. Keep all project IDs and original URLs stable.
const reelEntry={n:99991,url:'showreel',title:'One More',desc:'',cat:'reel',main:studioReel,cover:studioReel.src,loop:'one-more',sections:[]};

function about(fr=false){
 const library=WORK.flatMap(p=>p.sections.filter(s=>!s.archive).flatMap(s=>s.items.map(m=>({...m,sourceTitle:p.title,route:p.url})))).filter(m=>!m.mp4&&!m.id&&!m.music&&!m.src.includes('snake/2')&&!m.src.includes('ghost/1-'));
 const drawings=BOOK.flatMap((s,series)=>s.items.map(m=>({...m,sourceTitle:s.name,series})));
 const pool=Array.from(new Map([...library,...drawings].map(m=>[m.src,m])).values());
 const bookName=fr?'Carnet d’essais':'Sketchbook';
 sections=[{name:bookName,items:[]},{name:'Showreel',items:[studioReel]}];
 const reelButton='<span class="studio-reel" style="cursor:default">Showreel<span class="reel-time"> — '+(fr?'Bientôt':'Coming soon')+'</span></span>';
 stage.innerHTML='<section class="studio"><div class="backdrop"><video muted loop playsinline preload="none" aria-hidden="true" poster="/grey.webp" src="/grey.mp4"></video></div><div class="studioinner"><aside><div><h1>Studio</h1>'+reelButton+'</div><div class="connection"><a href="mailto:hello@soupiir.com">hello@soupiir.com</a><a href="tel:+33682128022">+33 6 82 12 80 22</a>'+portfolioInfo.social+portfolioInfo.language(fr)+'</div></aside><div class="manifesto">'+portfolioInfo.bio(fr)+'</div></div></section><section class="paper"><div class="paperhead"><h2>'+bookName+'</h2><div class="paperTools"><button id="shuffle"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" transform="rotate(-12 12 12)"/><g stroke-width="2.8" stroke-linecap="round"><path d="M7.8 9h.01M12 12h.01M16.2 15h.01"/></g></svg>'+(fr?'Mélanger':'Shuffle')+'</button></div></div><div class="randomset"></div></section>';
 const bg=$('.backdrop video');
 if(!blocked()){bg.muted=true;bg.play().catch(()=>{})}

 const draw=a=>{
  sections[0].items=a;
  $('.randomset').innerHTML=a.map((m,i)=>'<button data-sec="0" data-item="'+i+'" style="--delay:'+Math.min(i*27,300)+'ms" aria-label="'+esc(m.sourceTitle)+' '+pad(i+1)+'"><img loading="lazy" decoding="async" src="'+m.src+'" alt="">'+(m.mp4?'<b>'+play+' '+time(m.s)+'</b>':'')+'<span>'+esc(m.sourceTitle)+'</span></button>').join('');
 };
 let seen=new Set(),recent=new Set();
 const pick=(source,a,n)=>{
  const candidates=source.filter(m=>!seen.has(m.src)&&!recent.has(m.src)&&!m.mp4&&m.w>=760&&Math.min(m.w,m.hgt)>=630);
  while(candidates.length&&a.length<n){
   const k=Math.floor(Math.random()*candidates.length),[m]=candidates.splice(k,1);
   if(a.some(t=>t.sourceTitle===m.sourceTitle)||!a.length&&/manège/i.test(m.sourceTitle))continue;
   a.push(m)
  }
 };
 const mix=()=>{

  const a=[];
  pick(library,a,1);pick(drawings,a,4);pick(library,a,12);
  if(a.length<12){seen.clear();pick(pool,a,12)}
  for(let i=a.length-1;i>1;i--){const j=1+Math.floor(Math.random()*i);[a[i],a[j]]=[a[j],a[i]]}
  recent=new Set(a.map(m=>m.src));a.forEach(m=>seen.add(m.src));draw(a)
 };
 $('#shuffle').onclick=mix;mix()
}

function show404(){
 document.title='404 — SOUPIIR';
 stage.innerHTML='<div class="missing"><video muted playsinline loop autoplay src="/signature.mp4" poster="/mark.webp"></video><h1>404</h1><a href="/" data-route>Back to work</a></div>';
 if(blocked())$('.missing video').pause();
}

let previewOptOut=false;
try{previewOptOut=localStorage.getItem('soupiir-previews')==='off'}catch{}
const allowHover=()=>!previewOptOut&&!navigator.connection?.saveData;
// Mobile uses two short silent clips at most, or one Vimeo player.
// The original full-length media is only opened by the visitor.
function mediaPreview(m){
 if(m.locked)return '';
 if(m.mp4)return ' data-loop="clip" data-source="/v5/reels/'+esc(m.mp4.split('/').pop())+'" data-original="'+esc(m.mp4)+'"';
 if(m.id)return ' data-loop="vimeo" data-vimeo="'+esc(m.embedId||m.id)+'" data-hash="'+esc(m.h)+'"';
 return ''
}
let secondary=null,previewVisit=new WeakMap(),serial=0,previousFocus=null,inspectRAF=0;
const running=()=>[activePreview,secondary].filter(Boolean);
const owns=t=>t===activePreview||t===secondary;
const allowed=()=>allowHover()&&!blocked()&&!document.hidden&&!viewer.open;
// A single request for the size currently on screen. The contact strip
// keeps its own small clips. Posters stay visible until the first decoded frame.
function previewPaths(card){
 if(card.dataset.n==='99991')return ['/showreel/one-more-preview.mp4'];
 if(card.dataset.source)return [card.dataset.source,card.dataset.original].filter(Boolean);
 const n=Number(card.dataset.n);
 if(n>=1000){
  const film=WORK.find(p=>p.n===n);
  if(film&&/^[0-9]+$/.test(film.loop))return ['/assets/videos/optimized/'+film.loop+'.mp4']
 }
 const lite='/peeks/'+n+'.mp4',mid='/preview/2/mid/'+n+'.mp4',hd='/preview/2/hd/'+n+'.mp4';
 const net=navigator.connection, width=card.getBoundingClientRect().width;
 if(card.matches('.frame')||net?.effectiveType==='3g'||(net?.downlink>0&&net.downlink<1.6))return [lite];
 const limited=net?.downlink>0&&net.downlink<4;
 const big=card.matches('.emulsion')?width>=555:width>=570||width>=440&&devicePixelRatio>=2;
 return big&&!limited?[hd,mid,lite]:[mid,lite]
}
const visit=card=>{
 if(!previewVisit.has(card))previewVisit.set(card,{order:0,failures:0,retry:0});
 return previewVisit.get(card)
};
// Keep only recent compressed files, never a bank of paused video decoders.
const movieFiles=new Map();
function readClip(path){
 let job=movieFiles.get(path);
 if(job){movieFiles.delete(path);movieFiles.set(path,job);return job}
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),4300);
 job=fetch(path,{signal:ctrl.signal,credentials:'same-origin',cache:'force-cache'}).then(async response=>{
  if(!response.ok)throw Error('preview');
  const bytes=await response.blob();
  if(bytes.size<256||bytes.type.includes('text'))throw Error('preview');
  return bytes.type==='video/mp4'?bytes:new Blob([bytes],{type:'video/mp4'})
 }).catch(()=>{movieFiles.delete(path);return null}).finally(()=>clearTimeout(timeout));
 movieFiles.set(path,job);
 if(movieFiles.size>28)movieFiles.delete(movieFiles.keys().next().value);
 return job
}
function retire(t,instant=false){
 if(!t||!owns(t))return;
 if(t===activePreview)activePreview=null;
 if(t===secondary)secondary=null;
 clearTimeout(t.timer);clearTimeout(t.timeout);clearTimeout(t.ready);clearTimeout(t.slow);
 if(t.mirror){cancelAnimationFrame(t.raf);t.mirror.remove()}
 hideUnlock(t);
 const v=t.el;
 v.classList.remove('playing');
 if(t.sdk){
  const release=()=>{t.sdk.destroy().catch(()=>{});v.remove()};
  if(instant||!t.shown||noMotion.matches)release();
  else{t.sdk.pause().catch(()=>{});setTimeout(release,185)}
  return
 }
 v.onplaying=v.onended=v.onpause=v.onerror=v.ontimeupdate=null;
 v.pause();
 const release=()=>{
  v.remove();v.removeAttribute('src');v.load();
  if(t.url)URL.revokeObjectURL(t.url)
 };
 if(instant||noMotion.matches||!t.shown)release();else setTimeout(release,260)
}
function stopPreview(fast=false){
 clearTimeout(hoverTimer);
 running().forEach(t=>retire(t,fast))
}
// Reflect the projected film in the selected cell without loading a second file.
function mirrorProjection(t){
 const cell=t.card.closest('.cinema')?.querySelector('.frame[aria-current]');
 if(!cell||cell.dataset.n!==t.card.dataset.n)return;
 const image=t.mirror=document.createElement('canvas');
 image.width=256;image.height=144;image.setAttribute('aria-hidden','true');
 const ctx=image.getContext('2d');if(!ctx)return;
 const v=t.el;
 cell.append(image);
 let last=-1;
 function paint(){
  if(activePreview!==t||!cell.isConnected)return;
  if(!v.paused&&v.readyState>=2&&Math.abs(v.currentTime-last)>.055){
   last=v.currentTime;
   const scale=Math.max(image.width/v.videoWidth,image.height/v.videoHeight);
   const w=v.videoWidth*scale,h=v.videoHeight*scale;
   ctx.drawImage(v,(image.width-w)/2,(image.height-h)/2,w,h)
  }
  t.raf=requestAnimationFrame(paint)
 }
 paint()
}

function preview(card,fromTouch=false,side=false){
 if(!card?.isConnected||!allowed()||running().some(t=>t.card===card))return;
 const remote=card.dataset.vimeo;
 if(remote&&!window.Vimeo?.Player)return;
 if(!fromTouch||remote)stopPreview();
 else retire(side?secondary:activePreview);
 const el=document.createElement(remote?'iframe':'video');
 const t={el,card,fromTouch,side,remote};
 if(side)secondary=t;else activePreview=t;
 const record=visit(card);
 function finish(failed=false){
  if(!owns(t))return;
  if(failed){
   record.failures++;
   record.retry=performance.now()+Math.min(30000,650*2**(record.failures-1));
  }
  retire(t,failed);
  if(fromTouch)queuePreview(70);
  else if(failed&&record.failures<3)setTimeout(()=>{
   if(!activePreview&&card.isConnected&&(card.matches(':hover')||card.parentElement?.closest('.projector:hover')))preview(card)
  },725)
 }
 function show(){
  if(!owns(t)||t.shown||!card.isConnected)return;
  if(!allowed()){retire(t,true);return}
  clearTimeout(t.timeout);clearTimeout(t.slow);t.shown=true;
  record.order=++serial;record.failures=0;record.retry=0;
  card.dataset.previewed='1';el.classList.add('playing');
  if(card.matches('.emulsion'))mirrorProjection(t);
  if(fromTouch){
   const duration=remote?3400:card.matches('.emulsion')?3900:card.matches('.frame')?1650:2250;
   const rotate=()=>{
    if(!owns(t))return;
    if(!allowed()||card.matches('.emulsion')){finish();return}
    const top=$('header').getBoundingClientRect().bottom;
    const candidates=card.matches('.frame')?$$('.contact-sheet .frame:not([aria-current])'):$$('.gallery .tile,.media[data-loop]');
    const more=candidates.some(c=>!running().some(r=>r.card===c)&&visiblePart(c.getBoundingClientRect(),top)&&(!c.dataset.vimeo||!visit(c).order)&&visit(c).retry<=performance.now()&&visit(c).failures<3);
    if(more){finish();return}
    // Avoid reloading the same film between loops when it is the only one in view.
    if(remote){t.extended=true;t.timer=setTimeout(()=>finish(),5200);return}
    t.timer=setTimeout(rotate,1100)
   };
   t.timer=setTimeout(rotate,duration)
  }
 }
 el.setAttribute('aria-hidden','true');el.tabIndex=-1;
 t.timeout=setTimeout(()=>finish(true),remote?9500:6600);
 if(remote){
  const q=new URLSearchParams({background:1,autoplay:1,muted:1,playsinline:1,controls:0,autopause:0,dnt:1,loop:1});
  if(card.dataset.hash)q.set('h',card.dataset.hash);
  el.src='https://player.vimeo.com/video/'+remote+'?'+q;
  el.allow='autoplay';el.title='Silent preview';el.className='snippet';
  card.querySelector('img').after(el);
  const sdk=t.sdk=new Vimeo.Player(el);
  sdk.on('error',()=>finish(true));
  sdk.on('playing',show);
  sdk.on('timeupdate',data=>{if(data.seconds>.035)show()});
  sdk.ready().then(async()=>{
   if(!owns(t)||t.shown)return;
   await sdk.setMuted(true);
   if(owns(t)&&!t.shown)await sdk.play()
  }).catch(()=>{if(!t.shown)finish(true)});
  return
 }
 el.muted=true;el.defaultMuted=true;el.playsInline=true;el.loop=true;el.autoplay=true;
 el.setAttribute('muted','');el.setAttribute('playsinline','');el.setAttribute('webkit-playsinline','');
 el.preload='auto';
 const choices=previewPaths(card);
 const path=choices.shift();
 function start(pathToPlay){
  if(!owns(t)||!card.isConnected)return;
  if(!el.isConnected)card.querySelector('img').after(el);
  const id=t.attempt=(t.attempt||0)+1;
  function failed(reason){
   if(!owns(t)||t.attempt!==id)return;
   if(reason?.name==='NotAllowedError'){
    clearTimeout(t.slow);
    t.awaitingGesture=true;
    clearTimeout(t.timeout);
    if(side)finish(true);
    else showUnlock(t);
    return
   }
   clearTimeout(t.slow);
   if(pathToPlay===t.url){start(path);return}
   if(choices.length){start(choices.shift());return}
   finish(true)
  }
  el.onplaying=()=>{
   if(!owns(t)||el.paused)return;
   hideUnlock(t);
   if(el.requestVideoFrameCallback)el.requestVideoFrameCallback(()=>{if(!el.paused)show()});
   clearTimeout(t.ready);t.ready=setTimeout(()=>{if(!el.paused&&el.readyState>=2)show()},105)
  };
  el.ontimeupdate=()=>{if(!el.paused&&el.currentTime>.025)show()};
  el.onerror=failed;
  t.resume=()=>{
   if(!owns(t)||!allowed())return;
   t.awaitingGesture=false;el.muted=true;
   el.play().catch(failed)
  };
  el.onpause=()=>{
   if(!owns(t)||!t.shown||!allowed())return;
   if(!t.restarted){t.restarted=true;t.resume()}else finish(true)
  };
  // Native streaming lets the browser start before the entire clip arrives.
  // Abandon an unresponsive source, but never interrupt a film already moving.
  if(pathToPlay.startsWith('/preview/')&&choices.length){
   clearTimeout(t.slow);
   t.slow=setTimeout(()=>{
    if(owns(t)&&t.attempt===id&&!t.shown&&!t.awaitingGesture&&el.readyState<2)failed()
   },pathToPlay.includes('/hd/')?2350:2100)
  }
  el.src=pathToPlay;t.resume()
 }
 if(path.startsWith('/preview/')){start(path);return}
 readClip(path).then(bytes=>{
  if(!owns(t)||!card.isConnected)return;
  if(bytes)t.url=URL.createObjectURL(bytes);
  start(t.url||path)
 })
}
let unlockTicket=null;
function hideUnlock(t){
 if(t!==unlockTicket)return;
 unlockTicket=null;document.getElementById('enable-previews')?.remove()
}
function showUnlock(t){
 if(!owns(t))return;
 unlockTicket=t;
 if(document.getElementById('enable-previews'))return;
 const button=document.createElement('button');
 button.type='button';button.id='enable-previews';button.textContent='Play previews';
 button.onclick=()=>{if(unlockTicket?.awaitingGesture)unlockTicket.resume()};
 document.body.append(button)
}
document.addEventListener('touchend',()=>{
 if(unlockTicket?.awaitingGesture&&allowed())unlockTicket.resume()
},{passive:true});
function visiblePart(b,ceiling){
 const width=Math.min(b.right,innerWidth)-Math.max(b.left,0);
 const height=Math.min(b.bottom,innerHeight)-Math.max(b.top,ceiling);
 return width>=Math.min(b.width,innerWidth)*.55&&height>=Math.min(b.height,innerHeight-ceiling)*.42&&b.width>1&&b.height>1
}
function scheduleVisible(){
 if(!allowed()||!touch.matches)return;
 let ceiling=$('header').getBoundingClientRect().bottom;
 const sheet=$('.contact-sheet'),lead=$('.projector');
 const headVisible=lead&&visiblePart(lead.getBoundingClientRect(),ceiling);
 if(sheet&&innerWidth<=820)ceiling=Math.max(ceiling,sheet.querySelector('.deck').getBoundingClientRect().bottom);
 const tiles=sheet?$$('.contact-sheet .frame'):$$('.gallery .tile,.media[data-loop]');
 const visible=[];
 for(const card of tiles){
  const b=card.getBoundingClientRect();
  if(!visiblePart(b,ceiling)){
   if(previewVisit.has(card)){previewVisit.delete(card);delete card.dataset.previewed}
   continue
  }
  const dist=Math.hypot((b.top+b.bottom-ceiling-innerHeight)/2,(b.left+b.right-innerWidth)*.24);
  visible.push({card,dist,record:visit(card)})
 }
 visible.sort((a,b)=>a.dist-b.dist);
 const focus=visible[0]?.card,changed=focus!==previousFocus;
 previousFocus=focus;
 for(const t of running()){
  if(t.card.matches('.emulsion') ? !headVisible : !visible.some(v=>v.card===t.card))retire(t)
 }
 if(running().some(t=>!t.fromTouch))return;
 if(sheet&&changed&&focus&&window.scrollY>5)projection.follow(+focus.dataset.i);
 const plane=lead?.querySelector('.emulsion:last-child');
 const now=performance.now();
 if(plane&&headVisible&&!activePreview&&!visit(plane).order&&visit(plane).retry<=now)preview(plane,true);
 if(!focus)return;
 if(changed&&focus.matches('.media')&&!running().some(t=>t.card===focus))visit(focus).order=0;
 if(changed&&!sheet&&activePreview?.fromTouch&&!activePreview.card.matches('.emulsion')&&!running().some(t=>t.card===focus)){
  if(activePreview.remote||focus.dataset.vimeo||running().length>=2)retire(activePreview)
 }
 const pendingRemote=running().find(t=>t.remote);
 if(pendingRemote&&pendingRemote.shown&&visible.some(v=>!v.record.order&&v.card!==pendingRemote.card)&&pendingRemote.extended){
  retire(pendingRemote)
 }
 if(running().some(t=>t.remote||t.awaitingGesture))return;
 const available=visible.filter(({card,record})=>{
  if(sheet&&card.hasAttribute('aria-current')&&headVisible)return false;
  if(running().some(t=>t.card===card))return false;
  if(record.retry>now||record.failures>=3)return false;
  if(card.dataset.vimeo&&record.order)return false;
  return true
 });
 // Prioritise unseen thumbnails; vary the order among near neighbours, without repeats.
 for(const v of available)v.rank=v.dist+(v.card===focus?0:Math.random()*65);
 available.sort((a,b)=>a.record.order-b.record.order||a.rank-b.rank);
 if(changed&&available.some(v=>v.card===focus)&&!sheet)available.sort((a,b)=>Number(b.card===focus)-Number(a.card===focus));
 for(const {card} of available){
  if(running().length>=2)break;
  if(card.dataset.vimeo){
   if(!running().length)preview(card,true);
   break
  }
  if(sheet&&headVisible){
   if(!secondary)preview(card,true,true);
   break
  }
  preview(card,true,!!activePreview)
 }
 const delayed=visible.filter(v=>v.record.retry>now&&v.record.failures<3);
 if(delayed.length&&running().length<2)queuePreview(Math.max(100,Math.min(...delayed.map(v=>v.record.retry))-now+20))
}
function queuePreview(delay){
 clearTimeout(scrollTimer);
 scrollTimer=setTimeout(()=>{
  const hero=$('.screening');
  if(hero&&hero.getBoundingClientRect().bottom<0&&!viewer.open){
   const f=hero.querySelector('iframe'),e=f&&players.get(f);
   if(e&&!e.suspended){e.suspended=true;e.sdk?.pause().catch(()=>{})}
  }
  scheduleVisible()
 },delay)
}
function onScroll(){
 if(document.hidden||viewer.open)return;
 if(!inspectRAF)inspectRAF=requestAnimationFrame(()=>{
  inspectRAF=0;
  const bg=$('.backdrop video');
  if(bg&&!blocked()){if(bg.getBoundingClientRect().bottom<0)bg.pause();else if(bg.paused)bg.play().catch(()=>{})}
  const ceiling=$('header').getBoundingClientRect().bottom;
  for(const t of running()){
   if(!visiblePart(t.card.getBoundingClientRect(),ceiling)){previewVisit.delete(t.card);retire(t)}
  }
 });
 queuePreview(105)
}
function watch(){
 previousFocus=null;
 $$('.rail').forEach(rail=>rail.addEventListener('scroll',onScroll,{passive:true}));
 $$('details.archive').forEach(d=>d.addEventListener('toggle',onScroll));
 $$('[data-loop]').forEach(card=>{
  const enter=e=>{
   if(e.pointerType==='touch'||!allowed())return;
   clearTimeout(hoverTimer);
   hoverTimer=setTimeout(()=>preview(card),card.dataset.vimeo?155:80)
  };
  const leave=e=>{
   if(e.pointerType==='touch')return;
   clearTimeout(hoverTimer);
   const ticket=running().find(t=>t.card===card);
   if(ticket&&!ticket.fromTouch)retire(ticket);
   if(touch.matches)queuePreview(120)
  };
  card.addEventListener('pointerenter',enter);card.addEventListener('pointerleave',leave);
  card.addEventListener('focusin',e=>{if(!touch.matches&&e.target.matches(':focus-visible'))enter(e)});
  card.addEventListener('focusout',leave)
 });
 onScroll()
}
window.addEventListener('resize',onScroll,{passive:true});
window.addEventListener('pageshow',()=>{previousFocus=null;onScroll()});
window.addEventListener('pagehide',()=>stopPreview(true));


function light(button,showCover=false){
 if(button?.getAttribute('href')==='/showreel/'||sections[Number(button?.dataset.sec)]?.items?.[Number(button?.dataset.item)]===studioReel)return;
 soupiirMotion.cancel();
 $('.backdrop video')?.pause();
 stopPreview(true);clearTimeout(scrollTimer);pausePlayer();$$('audio').forEach(a=>a.pause());
 const front=button.getAttribute('href')==='/showreel/';
 if(front)sections=[{name:'Showreel',items:[studioReel]}];
 const sec=front?0:Number(button.dataset.sec), item=front?0:Number(button.dataset.item);
 const allPhotos=current?.n===55&&!sections[sec].archive;
 lightItems=allPhotos?sections.filter(s=>!s.archive).flatMap(s=>s.items):sections[sec].items;
 lightIndex=lightItems.indexOf(sections[sec].items[item]);
 focusMedia=button;viewer.showModal();swap(0,showCover);
 if(!showCover&&!front)soupiirMotion.enlarge(button,lightItems[lightIndex])
}
function swap(by,showCover=false){
 soupiirMotion.clearMedia();
 if(by&&lightItems.length<2)return;
 audience.hit('extras');
 lightIndex=(lightIndex+by+lightItems.length)%lightItems.length;
 const m=lightItems[lightIndex], label=esc(m.sourceTitle||m.title||sections[focusMedia.dataset.sec].name);
 $('#caption').innerHTML=m===studioReel?'One More — SOUPIIR':m.route?'<a class="source" href="'+esc(urlFor({url:m.route}))+'" data-route>'+label+'</a>':label;
 $('#counter').textContent=m===studioReel?time(m.s):pad(lightIndex+1)+' / '+pad(lightItems.length);
 $('#prev').hidden=$('#next').hidden=lightItems.length<2;
 releaseViewer();
 const screen=$('#screen');
 if(m===studioReel){
   const shareReel=document.createElement('button');
   shareReel.type='button';
   shareReel.style.cssText='font:inherit;width:auto;margin-left:20px';
   shareReel.textContent='Share';
   shareReel.onclick=async()=>{
     const url='https://soupiir.com/showreel/';
     try{
       if(navigator.share)await navigator.share({title:studioReel.title,url});
       else{await navigator.clipboard.writeText(url);shareReel.textContent='Link copied';setTimeout(()=>{shareReel.textContent='Share'},2200)}
       audience.hit('shares')
     }catch(e){if(e.name!=='AbortError')window.prompt('Showreel link',url)}
   };
   $('#counter').append(shareReel);
   if(showCover){
     screen.innerHTML=player(m,false);
     const playReel=screen.querySelector('.coverplay');
     if(window.Vimeo?.Player){
       // Load once behind the artwork. The first click controls the ready player.
       const template=document.createElement('template');
       template.innerHTML=player(m,true).replace('autoplay=1','autoplay=0');
       const iframe=template.content.querySelector('iframe');
       iframe.tabIndex=-1;
       iframe.setAttribute('aria-hidden','true');
       screen.querySelector('.film').prepend(iframe);
       $('#close').insertAdjacentHTML('beforebegin',soundButton(m));
       soundFor(viewer,playReel)
     }else playReel.onclick=()=>swap(0);
     playReel.focus({preventScroll:true});
     return
   }
 }
 screen.innerHTML=m.id?player(m,true):m.mp4?'<video playsinline controls autoplay poster="'+m.src+'" src="'+m.mp4+'"></video>':'<img alt="'+label+'" src="'+m.src+'">';
 if(m.id){
  $('#close').insertAdjacentHTML('beforebegin',soundButton(m));soupiirMotion.poster(viewer,m.src);soundFor(viewer)
 }else if(m.mp4){
  if(m.silent)$('#close').insertAdjacentHTML('beforebegin','<span class="silent" aria-label="This clip has no audio track"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5"/></svg>Silent</span>');
  const v=screen.querySelector('video');
  v.style.maxWidth=m.w+'px';v.style.maxHeight=m.hgt+'px';
  v.onplay=()=>pausePlayer(v);v.play().catch(()=>{})
 }else{
  const img=screen.querySelector('img');
  img.style.maxWidth=m.w+'px';img.style.maxHeight=m.hgt+'px'
 }
}
viewer.addEventListener('close',()=>{
 if(viewer.open)return;
 if(/^\/showreel\/(?:index\.html)?$/.test(location.pathname)){
   history.replaceState(history.state,'','/studio/'+location.search);
   setShareMeta('/studio/')
 }
 releaseViewer();previousFocus=null;focusMedia?.focus({preventScroll:true});onScroll()});
const closeMedia=()=>{soupiirMotion.clearMedia();releaseViewer();viewer.close()};
const resetGesture=bindMediaGestures(viewer,swap,closeMedia);
viewer.addEventListener('pointerdown',soupiirMotion.clearMedia,{capture:true});
$('#close').onclick=closeMedia;
function nextMedia(dir){
 swap(dir);
 const child=$('#screen').firstElementChild;
 if(child&&!blocked())child.animate([{opacity:.38,transform:'translate3d('+(dir*42)+'px,0,0)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.15,.76,.16,1)'})
}
$('#prev').onclick=()=>nextMedia(-1);$('#next').onclick=()=>nextMedia(1);
document.addEventListener('keydown',e=>{
 if(viewer.open){
  if(e.target.tagName==='VIDEO'&&document.activeElement===e.target)return;
  if(viewer.querySelector('#screen iframe')&&(lightItems.length===1||e.target.closest('.reel-seek'))){
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const entry=players.get(viewer.querySelector('iframe'));
    if(entry?.skip){e.preventDefault();entry.skip(e.key==='ArrowLeft'?-10:10)}
   }
   return
  }
  if(e.key==='ArrowRight')nextMedia(1);
  if(e.key==='ArrowLeft')nextMedia(-1);
 }else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&current&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.defaultPrevented){
  if(e.target.closest('input,textarea,select,video,audio,[contenteditable=true],.rail,.frame-controls,header,footer'))return;
  const frame=document.querySelector('.screening iframe'),entry=players.get(frame);
  if(!entry?.controls||entry.controls.hidden)return;
  const rect=frame.getBoundingClientRect();
  if(rect.bottom>60&&rect.top<innerHeight){e.preventDefault();entry.skip(e.key==='ArrowLeft'?-10:10)}
 }else if(e.key==='Escape'&&(current||listMode||location.pathname==='/studio/'||location.pathname==='/fr/studio/'))restore()
});
document.addEventListener('click',e=>{
 const home=e.target.closest('[data-home]');
 if(home&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){
   e.preventDefault();nav('/',false);window.scrollTo({top:0,left:0,behavior:'instant'});return
 }
 const media=e.target.closest('[data-sec]');if(media){light(media);return}
 const a=e.target.closest('a[data-route]');
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 e.preventDefault();
 if(a.matches('.tile a,.projector,.frame')){
  const cell=a.closest('[data-n]');
  window.lastOpenedSlot=a.classList.contains('projector')?'hero':a.classList.contains('frame')?'frame':'tile';
  history.replaceState({...history.state,originSlot:a.classList.contains('projector')?'hero':a.classList.contains('frame')?'frame':'tile',originN:cell?.dataset.n},'',location.href)
 }
 if(a.pathname==='/showreel/'||a.hash==='#one-more')return;
 nav(a.href)
});
function lockReel(){
 for(const a of stage.querySelectorAll('a[data-n="99991"]')){
  a.removeAttribute('href');a.removeAttribute('data-route');
  a.setAttribute('aria-disabled','true');a.setAttribute('aria-label','One More — Coming soon');
  a.style.cursor='default';
  const play=a.querySelector('.cinema-play');
  if(play)play.style.display='none'
 }
 for(const a of stage.querySelectorAll('.projector[aria-disabled]:not([data-n="99991"])')){
  a.removeAttribute('aria-disabled');a.setAttribute('data-route','');a.style.cursor='';
  const play=a.querySelector('.cinema-play');
  if(play)play.style.display=''
 }
}
new MutationObserver(lockReel).observe(stage,{subtree:true,attributes:true,attributeFilter:['data-n']});
function render(autoplay=false){
 settings.open=false;
 coverObserver?.disconnect();
 const was=document.body.dataset.view,old=current, {s,studio,fr,reel,ok}=routeState();
 const plan=soupiirMotion.before(old,current,!studio&&ok,was,listMode);
 projection?.dispose();projection=null;
 railObservers.splice(0).forEach(o=>o.disconnect());
 if(viewer.open){releaseViewer();viewer.close()}
 stopPreview(true);unmount(stage);
 clearTimeout(scrollTimer);sections=[];

 works=WORK.filter(p=>category==='all'||p.cat===category);
 if(!current&&!studio&&(category==='short'||category==='all'))works.unshift(reelEntry);
 tabs(studio);
 if(reel&&ok){history.replaceState({sy:0},'','/');render(false);return}
 if(!ok){show404()}
 else if(current)project(current,autoplay);else if(studio)about(fr);else grid();
 if(stage.querySelector('.gallery,.index,.project,.studio'))audience.view(current?.url||(studio?'studio':listMode?'index':category==='all'?'home':category));
 if(current && s.get('section')){
   const sec=Number(s.get('section')),button=Array.from(document.querySelectorAll('button[data-sec]')).find(el=>+el.dataset.sec===sec);
   if(button)requestAnimationFrame(()=>button.closest('.chapter')?.scrollIntoView({block:'start'}))
 }
 lockReel();initRails();
 stage.focus({preventScroll:true});window.scrollTo({top:history.state?.sy||0,left:0,behavior:'instant'});
 if(listMode&&!current&&projection&&!history.state?.sy&&history.state?.selected!=null)projection.reveal();
 soupiirMotion.after(plan,was);watch();

 if(old&&!current){
  const focus=(history.state?.originSlot==='hero'&&$('.projector'))||$('.gallery .tile[data-n="'+old.n+'"] a')||$('.frame[data-n="'+old.n+'"]');
  if(focus&&focus.getBoundingClientRect().top>0&&focus.getBoundingClientRect().bottom<innerHeight&&focus.getBoundingClientRect().right<=innerWidth)focus.focus({preventScroll:true})
 }
}
window.addEventListener('popstate',()=>render(false));
noMotion.addEventListener('change',()=>{
 if(noMotion.matches){soupiirMotion.cancel();stopPreview(true);$('#sign').pause();$('.backdrop video')?.pause()}
 else{$('#sign').play().catch(()=>{});onScroll()}
});
window.addEventListener('scroll',onScroll,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview(true);pausePlayer();$('.backdrop video')?.pause()}else{previousFocus=null;onScroll()}});
const settings=$('#settings');
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&settings.open){
   e.stopImmediatePropagation();settings.open=false;settings.querySelector('summary').focus()
 }
},true);
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
 if(settings.open&&!settings.contains(e.target))settings.open=false
},true);
const toggler=$('#previewmode');
function previewMode(){toggler.textContent=previewOptOut?'Previews off':'Previews on';toggler.setAttribute('aria-pressed',String(!previewOptOut))}
toggler.onclick=()=>{previewOptOut=!previewOptOut;try{localStorage.setItem('soupiir-previews',previewOptOut?'off':'on')}catch{};if(previewOptOut)stopPreview(true);else{previewVisit=new WeakMap();previousFocus=null;projection?.play();$$('[data-loop]').forEach(t=>delete t.dataset.previewed);onScroll()}previewMode()};
previewMode();
$('#top').onclick=()=>window.scrollTo({top:0,behavior:blocked()?'instant':'smooth'});
render();

bindPageSwipes();
mountSignature($('#sign'));
