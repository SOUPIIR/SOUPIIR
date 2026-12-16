'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const stage=$('#stage'), viewer=$('#viewer'), layout=$('#layout');
const names={all:'Work',ads:'Ads',short:'Shorts',music:'Music'};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const pad=n=>String(n).padStart(2,'0'), time=s=>{const whole=Math.max(1,Math.round(Number(s)||0));return pad(Math.floor(whole/60))+':'+pad(whole%60)};
const noMotion=matchMedia('(prefers-reduced-motion: reduce)'), touch=matchMedia('(hover: none), (pointer: coarse), (max-width: 700px)');
const blocked=()=>noMotion.matches||navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
/* SHARE_ROUTES */
const categoryPaths={all:'/',ads:'/ads/',short:'/shorts/',music:'/music/'};
const urlFor=(p,cat='all',list=false,q='')=>{
 if(p)return '/work/'+p.url+'/';
 if(!list)return categoryPaths[cat]||'/';
 const s=new URLSearchParams();
 if(cat!=='all')s.set('category',cat);
 if(q)s.set('q',q);
 return '/work/'+(s.size?'?'+s.toString():'')
};
function setShareMeta(path){
 const item=SHARE_ROUTES[path];
 if(!item){document.title='404 — SOUPIIR';return}
 const [title,desc,photo,alt]=item, image=new URL(photo,location.origin).href, address=location.origin+path;
 document.title=title;
 for(const [rel,href] of Object.entries({canonical:address,image_src:image})){
  const link=$('link[rel="'+rel+'"]');if(link)link.href=href
 }
 const fields={'description':desc,'og:title':title,'og:description':desc,'og:url':address,'og:image':image,'og:image:secure_url':image,'og:image:alt':alt,'twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':alt,'twitter:url':address};
 for(const [k,v] of Object.entries(fields)){
  const tag=document.head.querySelector('meta['+(k.startsWith('og:')?'property':'name')+'="'+k+'"]');
  if(tag)tag.content=v
 }
}
function routeState(){
 const s=new URLSearchParams(location.search);
 const path=location.pathname.replace(/\/index\.html$/,'/'),legacy=path==='/';
 const film=path.match(/^\/work\/([a-z0-9-]+)\/$/)?.[1]||(legacy?s.get('film'):null);
 const studio=path==='/studio/'||legacy&&s.has('studio');
 const index=path==='/work/'||legacy&&s.get('view')==='index';
 const cat=Object.keys(categoryPaths).find(k=>k!=='all'&&categoryPaths[k]===path);
 const ok=Object.hasOwn(SHARE_ROUTES,path)&&(!film||SHARE_ROUTES['/work/'+film+'/']);
 const state=history.state?.context;
 const requested=cat||s.get('category')||(film&&state?.category);
 category=Object.hasOwn(categoryPaths,requested)?requested:'all';
 listMode=index||!!(film&&state?.listMode);
 query=s.get('q')||(film&&state?.query)||'';
 current=WORK.find(p=>p.url===film);
 const canonical=studio?'/studio/':urlFor(current,category,listMode).split('?')[0];
 if(ok&&legacy&&(film||studio||index||cat||s.has('category'))){
   const url=new URL(studio?'/studio/':urlFor(current,category,listMode,query),location.origin);
   for(const [k,v] of s)if(!['film','category','studio','q','view'].includes(k))url.searchParams.append(k,v);
   history.replaceState({...history.state,context:{category,listMode,query}},'',url.pathname+url.search+location.hash)
 }
 if(ok)setShareMeta(canonical);
 return {s,studio,ok:ok&&(!film||!!current)}
}
const audience=window.soupiirCounts||{hit(){},view(){},film(){},observe(){}};
const play='<i class="play" aria-hidden="true"></i>';
let current,category,listMode,works,query,sections,focusMedia,lightIndex,lightItems,activePreview,hoverTimer,scrollTimer;
const tileLink=p=>urlFor(p,category,listMode,query);
const catLink=c=>urlFor(null,c,listMode);
const vurl=m=>'https://player.vimeo.com/video/'+m.id+'?'+(m.h?'h='+m.h+'&':'')+'autoplay=1&title=0&byline=0&portrait=0&dnt=1&playsinline=1&autopause=1&controls=1&muted=0';
const vlink=m=>'<a class="vlink" target="_blank" rel="noopener" href="'+esc(vurl(m))+'">Vimeo</a>';
const count=p=>!p.main?'37 stills':p.main.s?time(p.main.s):'';
history.scrollRestoration='manual';
function nav(href,autoplay=true){
 // Recover from a real 404 with fresh HTTP status, robots and share metadata.
 if(!document.head.querySelector('link[rel="canonical"]')){location.assign(href);return}
 history.replaceState({...history.state,sy:window.scrollY},'',location.href);
 history.pushState({context:{category,listMode,query},fromPage:true,fromGrid:!current&&location.pathname!=='/studio/',sy:0},'',href);
 render(autoplay);
}
function restore(){
 if(history.state?.fromPage&&history.state?.fromGrid)history.back();
 else nav(urlFor(null,category,listMode,query),false);
}
function tabs(studio){
 $('#categories').innerHTML=Object.entries(names).map(([v,n])=>{
  const on=!studio&&(current?current.cat:category)===v;
  return '<a data-route href="'+esc(catLink(v))+'" '+(on?'class="active" aria-current="page"':'')+'>'+n+((on&&v!=='all')?'<sup>'+WORK.filter(p=>p.cat===v).length+'</sup>':'')+'</a>'
 }).join('');
 $('#studio').classList.toggle('active',studio);
 const index=listMode&&!current&&!studio;
 layout.innerHTML='<svg viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">'+(index?'<path d="M1 1h10v8H1zM13 1h10v8H13zM1 11h10v8H1zM13 11h10v8H13z"/>':'<path d="M1 3h22v1.6H1zm0 6h22v1.6H1zm0 6h22v1.6H1z"/>')+'</svg>';
 layout.setAttribute('aria-label',index?'Show grid':'Search and browse the index');
 layout.innerHTML=index?layout.innerHTML:'<span>Index</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.6" cy="10.6" r="7.5"/><path d="m16 16 6 6"/></svg>';
 layout.onclick=()=>nav(urlFor(null,index?category:'all',!index));
}
function tile(p,i){
 const name=esc(p.title),img='<img draggable="false" alt="" '+(i<6?'loading="eager"':'loading="lazy"')+' decoding="async" src="'+p.cover+'">';
 const meta='<span class="meta">'+(p.main?play:'')+count(p)+'</span>';
 return '<article class="tile" data-n="'+p.n+'" data-loop="'+p.loop+'"><a aria-label="'+name+'" data-route href="'+esc(tileLink(p))+'">'+img+'<div class="legend"><h2 data-text="'+name+'">'+name+'</h2>'+meta+'</div></a><a class="tag" href="'+esc(catLink(p.cat))+'" data-route aria-label="All '+names[p.cat]+'">'+names[p.cat]+'</a></article>';
}
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function showIndex(){
 const match=works.filter(p=>clean([p.title,p.alias||'',names[p.cat],p.desc,...p.credit.flat(),...p.sections.flatMap(s=>s.items.map(m=>m.title||''))].join(' ')).includes(clean(query.trim())));
 $('#found').textContent=match.length+' / '+works.length;
 $('#results').innerHTML=match.map((p,i)=>'<div class="row"><a data-route href="'+esc(tileLink(p))+'"><span class="indexnum">'+pad(i+1)+'</span><img loading="lazy" src="'+p.cover+'" alt=""><h2>'+esc(p.title)+'</h2><span class="meta">'+count(p)+'</span></a><a data-route class="label" href="'+esc(catLink(p.cat))+'">'+names[p.cat]+'</a></div>').join('')||'<p class="empty">No results. <a data-route href="/work/">See all projects</a></p>';
}
function grid(){
 if(!listMode){
  const limit=category==='all'&&!history.state?.expanded?12:works.length;
  stage.innerHTML='<div class="gallery">'+works.slice(0,limit).map(tile).join('')+'</div><div class="morework">'+(limit<works.length?'<button id="expand">View all '+works.length+' projects</button>':'')+'<a data-route href="/work/">Project index</a></div>';
  if($('#expand'))$('#expand').onclick=()=>{
   history.replaceState({...history.state,expanded:true},'',location.href);
   $('.gallery').insertAdjacentHTML('beforeend',works.slice(limit).map((p,i)=>tile(p,i+limit)).join(''));
   $('#expand').remove();watch();audience.observe()
  };return
 }
 stage.innerHTML='<section class="index"><div class="search"><input type="search" aria-label="Search projects" value="'+esc(query)+'" placeholder="Search projects, artists, credits" autocomplete="off"><span class="micro" id="found"></span></div><div id="results"></div></section>';
 showIndex();
 $('input').oninput=e=>{query=e.target.value;history.replaceState(history.state,'',urlFor(null,category,true,query));showIndex();audience.observe()};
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
  players.delete(frame);entry.dead=true;
  entry.sdk?.destroy().catch(()=>{});frame.remove()
 }
 where.querySelectorAll('audio,video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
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
function soundFor(host){
 const btn=host.querySelector('.sound'), frame=host.querySelector('iframe');
 if(!frame||!btn)return;
 const entry={dead:false,suspended:false},state={paused:true,quiet:false,silent:false};
 players.set(frame,entry);
 if(!window.Vimeo?.Player){btn.hidden=true;return}
 const sdk=entry.sdk=new Vimeo.Player(frame);
 audience.film(sdk,host===viewer,()=>!entry.dead);
 const renderState=()=>{
  if(entry.dead)return;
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
  entry.suspended=false;pausePlayer(frame);state.paused=false;renderState();read()
 });
 sdk.on('pause',refresh);sdk.on('ended',refresh);sdk.on('volumechange',refresh);
 sdk.ready().then(()=>{if(!entry.dead){if(entry.suspended)sdk.pause().catch(()=>{});read()}}).catch(()=>{if(!entry.dead)btn.hidden=true});
 btn.onclick=()=>{
  if(entry.dead)return;
  entry.suspended=false;
  if(!state.paused&&!state.quiet&&!state.silent){sdk.setMuted(true).then(read).catch(refresh);return}
  pausePlayer(frame);
  const changes=[sdk.setMuted(false)];
  if(state.silent)changes.push(sdk.setVolume(1));
  if(state.paused)changes.push(sdk.play());
  Promise.allSettled(changes).then(read)
 };
 saySound(btn,'start')
}
function soundButton(m){
 return m.locked?'':'<button type="button" class="sound" hidden></button>'
}
function mainFilm(film){
 const zone=$('.screening');
 if(!zone)return;
 const open=zone.querySelector('.coverplay');
 if(!open){soundFor(zone);return}
 open.onclick=()=>{
  pausePlayer();zone.querySelector('.film').outerHTML=player(film,true);soundFor(zone)
 }
}
function releaseViewer(){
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
  return '<button class="media'+(m.id?' vimeo':'')+'"'+(m.preview?' data-loop="'+m.preview+'"':'')+' style="--r:'+m.r+';--natural:'+(m.natural||m.w||1280)+'px" data-sec="'+j+'" data-item="'+i+'" aria-label="'+label+'"><img loading="'+(lead?'eager':'lazy')+'" src="'+m.src+'" alt="">'+badge+tag+'</button>'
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
   left.disabled=rail.scrollLeft<2;right.disabled=last;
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

 const bar='<div class="bar"><button id="back">‹ '+(listMode?'Index':category==='all'?'All work':names[category])+'</button><span class="bar-title">'+esc(p.title)+'</span><button id="share">Share</button></div>';
 const hero=film?'<div class="screening">'+player(film,autoplay)+'<div class="filmfoot">'+soundButton(film)+'<span class="micro">'+(film.s?time(film.s):'')+'</span><a class="steplink" href="#details">Project'+(rest?' & extras':'')+'</a>'+vlink(film)+'</div></div>':chapter(sections[0],0,true);

 const info='<div class="project" id="details"><div class="intro"><h1>'+esc(p.title)+'</h1><p>'+esc(p.desc)+'</p></div>'+(p.credit.length?'<dl class="credit">'+p.credit.map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>':'')+'</div>';
 let next=works[(works.indexOf(p)+1)%works.length]||WORK[0];
 
 stage.innerHTML=bar+hero+info+'<div id="extras">'+rest+'</div><div class="endlinks"><a data-route class="label" href="'+esc(urlFor(null,category,listMode,query))+'">'+(listMode?'Index':category==='all'?'All work':names[category])+'</a><a data-route href="'+esc(tileLink(next))+'">'+esc(next.title)+'</a></div>';
 $('#back').onclick=restore;$('#share').onclick=share;
 if(film)mainFilm(film);
 if($('.steplink'))$('.steplink').onclick=e=>{e.preventDefault();pausePlayer();$('#details').scrollIntoView({behavior:blocked()?'instant':'smooth'})};
 $$('audio').forEach(el=>el.onplay=()=>pausePlayer(el));
}
async function share(){
 const url=new URL(urlFor(current),location.origin).href;
 try{
  if(navigator.share){await navigator.share({title:current.title+' — SOUPIIR',url});return}
  await navigator.clipboard.writeText(url);
  const el=$('#share');el.textContent='Link copied';setTimeout(()=>{el.textContent='Share'},2200)
 }catch(e){if(e.name!=='AbortError')window.prompt('Project link',url)}
}

const studioReel={id:'1255863264',h:'d9c748cf25',s:57,r:16/9,title:'SOUPIIR — Studio Showreel'};
function about(){
 const library=WORK.flatMap(p=>p.sections.filter(s=>!s.archive).flatMap(s=>s.items.map(m=>({...m,sourceTitle:p.title,route:p.url})))).filter(m=>!m.mp4&&!m.id&&!m.music&&!m.src.includes('snake/2')&&!m.src.includes('ghost/1-'));
 const drawings=BOOK.flatMap((s,series)=>s.items.map(m=>({...m,sourceTitle:s.name,series})));
 const pool=Array.from(new Map([...library,...drawings].map(m=>[m.src,m])).values());
 sections=[{name:'Sketchbook',items:[]},{name:'Showreel',items:[studioReel]}];
 const reelButton='<button type="button" class="studio-reel" data-sec="1" data-item="0" aria-haspopup="dialog" aria-controls="viewer"><span class="reel-icon">'+play+'</span>Play showreel<span class="reel-time"> — '+time(studioReel.s)+'</span></button>';
 stage.innerHTML='<section class="studio"><div class="backdrop"><video muted loop playsinline preload="none" aria-hidden="true" poster="/grey.webp" src="/grey.mp4"></video></div><div class="studioinner"><aside><div><h1>Studio</h1>'+reelButton+'</div><div class="connection"><a href="mailto:hello@soupiir.com">hello@soupiir.com</a><a href="tel:+33682128022">+33 6 82 12 80 22</a><a target="_blank" rel="noopener" href="https://www.instagram.com/_soupiir_/">Instagram</a></div></aside><div class="manifesto">'+STUDIO.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div></div></section><section class="paper"><div class="paperhead"><h2>Sketchbook</h2><div class="paperTools"><div class="seriesMenu"><span aria-hidden="true">Series</span><select id="series" aria-label="Select a series"></select><svg width="12" height="9" viewBox="0 0 12 9" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 2l5 5 5-5"/></svg></div><button id="shuffle"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" transform="rotate(-12 12 12)"/><g stroke-width="2.8" stroke-linecap="round"><path d="M7.8 9h.01M12 12h.01M16.2 15h.01"/></g></svg>Shuffle</button></div></div><div class="randomset"></div></section>';
 const bg=$('.backdrop video');
 if(!blocked()){bg.muted=true;bg.play().catch(()=>{})}
 const chooser=$('#series');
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
  chooser.selectedIndex=-1;
  chooser.parentElement.classList.remove('filtered');
  const a=[];
  pick(library,a,1);pick(drawings,a,4);pick(library,a,12);
  if(a.length<12){seen.clear();pick(pool,a,12)}
  for(let i=a.length-1;i>1;i--){const j=1+Math.floor(Math.random()*i);[a[i],a[j]]=[a[j],a[i]]}
  recent=new Set(a.map(m=>m.src));a.forEach(m=>seen.add(m.src));draw(a)
 };
 const groups=[...new Set(pool.map(m=>m.sourceTitle))].sort((a,b)=>a.localeCompare(b,'en'));
 for(const name of groups)chooser.add(new Option(name,name));
 chooser.onchange=()=>{
  if(chooser.selectedIndex<0)return;
  chooser.parentElement.classList.add('filtered');
  draw(pool.filter(m=>m.sourceTitle===chooser.value))
 };
 $('#shuffle').onclick=mix;mix()
}

function show404(){
 document.title='404 — SOUPIIR';
 stage.innerHTML='<div class="missing"><img src="/motion/sign-still.webp" alt=""><h1>404</h1><a href="/" data-route>Back to work</a></div>';
}

let previewOptOut=false;
try{previewOptOut=localStorage.getItem('soupiir-previews')==='off'}catch{}
const allowHover=()=>!previewOptOut&&!navigator.connection?.saveData;
function stopPreview(fast=false){
 clearTimeout(hoverTimer);
 if(!activePreview)return;
 const {el:v}=activePreview;activePreview=null;
 v.onplaying=null;v.onended=null;v.onerror=null;
 if(v._paint!=null&&v.cancelVideoFrameCallback)v.cancelVideoFrameCallback(v._paint);
 v.pause();v.classList.remove('playing');
 const release=()=>{if(activePreview?.el===v)return;v.remove();v.removeAttribute('src');v.load()};
 if(fast||noMotion.matches||!v.dataset.shown)release();else v._cleanup=setTimeout(release,520)
}
function preview(card,fromTouch=false){
 if(activePreview?.card===card||viewer.open||document.hidden||!allowHover()||!card.isConnected||blocked())return;
 stopPreview();
 const tile=card.dataset.loop;
 const prior=card.querySelector('video');
 const el=prior||document.createElement('video');el.muted=true;el.playsInline=true;el.loop=!fromTouch;el.setAttribute('muted','');el.setAttribute('playsinline','');el.setAttribute('aria-hidden','true');
 if(prior)clearTimeout(prior._cleanup);
 else card.querySelector('img').after(el);
 activePreview={el,card};
 const finish=()=>{if(activePreview?.el===el)stopPreview()};
 const paint=()=>{
  if(activePreview?.el!==el||el.paused)return;
  el.dataset.shown='1';el.classList.add('playing');
  if(fromTouch){card.dataset.previewed='1';el.onended=finish}
 };
 el.onplaying=()=>{
  if(activePreview?.el!==el)return;
  if(el.requestVideoFrameCallback)el._paint=el.requestVideoFrameCallback(paint);
  else requestAnimationFrame(()=>requestAnimationFrame(paint))
 };
 el.onerror=finish;
 if(!prior)el.src=card.dataset.n!==undefined&&Number(card.dataset.n)<1000?'/peeks/'+card.dataset.n+'.mp4':'https://soupiir.com/assets/videos/optimized/'+encodeURIComponent(tile)+'.mp4';
 el.play().catch(finish)
}

function onScroll(){
 clearTimeout(scrollTimer);
 if(document.hidden||viewer.open)return;
 const bg=$('.backdrop video');
 if(bg&&!blocked()){if(bg.getBoundingClientRect().bottom<0)bg.pause();else if(bg.paused)bg.play().catch(()=>{})}
 if(activePreview){
  const area=activePreview.card.getBoundingClientRect();
  if(area.bottom<innerHeight*.14||area.top>innerHeight*.92)stopPreview()
 }
 scrollTimer=setTimeout(()=>{
  const hero=$('.screening');
  if(hero&&hero.getBoundingClientRect().bottom<0&&!viewer.open){
   const f=hero.querySelector('iframe'),e=f&&players.get(f);
   if(e&&!e.suspended){e.suspended=true;e.sdk?.pause().catch(()=>{})}
  }
  if(!touch.matches||blocked()||viewer.open||document.hidden||!allowHover())return;
  const candidates=$$('.gallery [data-loop],.gallery .tile');
  let best=null,dist=Infinity;
  for(const card of candidates){
   const b=card.getBoundingClientRect(),mid=b.y+b.height/2;
   if(!b.width||b.left>=innerWidth||b.right<=0||b.top<65||b.bottom>innerHeight+18)continue;
   if(window.scrollY<22){best=card;break}
   const d=Math.hypot(mid-innerHeight*.49,(b.x+b.width/2-innerWidth/2)*.25);
   if(d<dist){dist=d;best=card}
  }
  if(best&&best.dataset.previewed!=='1')preview(best,true);
  else if(best!==activePreview?.card)stopPreview()
 },touch.matches?740:190)
}
function watch(){
 $$('[data-loop]:not([data-bound])').forEach(card=>{
  card.dataset.bound='1';
  const enter=e=>{if(e.pointerType==='touch'||!allowHover())return;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>preview(card),105)};
  const leave=()=>{clearTimeout(hoverTimer);if(activePreview?.card===card)stopPreview()};
  card.addEventListener('pointerenter',enter);card.addEventListener('pointerleave',leave);
  card.addEventListener('focusin',e=>{if(!touch.matches&&e.target.matches(':focus-visible')&&!blocked())enter(e)});
  card.addEventListener('focusout',leave)
 });
 onScroll()
}

function light(button){
 $('.backdrop video')?.pause();
 stopPreview();clearTimeout(scrollTimer);pausePlayer();$$('audio').forEach(a=>a.pause());
 const sec=Number(button.dataset.sec), item=Number(button.dataset.item);
 const allPhotos=current?.n===55&&!sections[sec].archive;
 lightItems=allPhotos?sections.filter(s=>!s.archive).flatMap(s=>s.items):sections[sec].items;
 lightIndex=lightItems.indexOf(sections[sec].items[item]);
 focusMedia=button;viewer.showModal();swap(0)
}
function swap(by){
 if(by&&lightItems.length<2)return;
 audience.hit('extras');
 lightIndex=(lightIndex+by+lightItems.length)%lightItems.length;
 const m=lightItems[lightIndex], label=esc(m.sourceTitle||m.title||sections[focusMedia.dataset.sec].name);
 $('#caption').innerHTML=m===studioReel?'Studio Showreel':m.route?'<a class="source" href="'+esc(urlFor({url:m.route}))+'" data-route>'+label+'</a>':label+(m.id?vlink(m):'');
 $('#counter').textContent=m===studioReel?time(m.s):pad(lightIndex+1)+' / '+pad(lightItems.length);
 $('#prev').hidden=$('#next').hidden=lightItems.length<2;
 releaseViewer();
 const screen=$('#screen');
 screen.innerHTML=m.id?player(m,true):m.mp4?'<video playsinline controls autoplay poster="'+m.src+'" src="'+m.mp4+'"></video>':'<img alt="'+label+'" src="'+m.src+'">';
 if(m.id){
  $('#close').insertAdjacentHTML('beforebegin',soundButton(m));soundFor(viewer)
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
viewer.addEventListener('close',()=>{if(viewer.open)return;releaseViewer();focusMedia?.focus({preventScroll:true});onScroll()});
$('#close').onclick=()=>{releaseViewer();viewer.close()};
$('#prev').onclick=()=>swap(-1);$('#next').onclick=()=>swap(1);
let start;
viewer.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
viewer.addEventListener('touchend',e=>{if(!start||e.target.tagName==='VIDEO'&&start.clientY>e.target.getBoundingClientRect().bottom-55)return;const end=e.changedTouches[0];let dx=end.clientX-start.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(end.clientY-start.clientY))swap(dx<0?1:-1);start=null},{passive:true});
document.addEventListener('keydown',e=>{
 if(viewer.open){
  if(e.target.tagName==='VIDEO'&&document.activeElement===e.target)return;
  if(e.key==='ArrowRight')swap(1);
  if(e.key==='ArrowLeft')swap(-1);
 }else if(e.key==='Escape'&&(current||location.pathname==='/studio/'))restore()
});
document.addEventListener('click',e=>{
 const home=e.target.closest('[data-home]');
 if(home&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){
   e.preventDefault();nav('/',false);window.scrollTo({top:0,left:0,behavior:'instant'});return
 }
 const media=e.target.closest('[data-sec]');if(media){light(media);return}
 const a=e.target.closest('a[data-route]');
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 e.preventDefault();nav(a.href)
});
function render(autoplay=false){
 railObservers.splice(0).forEach(o=>o.disconnect());
 if(viewer.open){releaseViewer();viewer.close()}
 unmount(stage);
 stopPreview(true);clearTimeout(scrollTimer);sections=[];
 const {s,studio,ok}=routeState();
 works=WORK.filter(p=>category==='all'||p.cat===category);
 tabs(studio);
 if(!ok){show404()}
 else if(current)project(current,autoplay);else if(studio)about();else grid();
 if(stage.querySelector('.gallery,.index,.project,.studio'))audience.view(current?.url||(studio?'studio':listMode?'index':category==='all'?'home':category));
 if(current && s.get('section')){
   const sec=Number(s.get('section')),button=Array.from(document.querySelectorAll('button[data-sec]')).find(el=>+el.dataset.sec===sec);
   if(button)requestAnimationFrame(()=>button.closest('.chapter')?.scrollIntoView({block:'start'}))
 }
 initRails();
 stage.focus({preventScroll:true});window.scrollTo(0,history.state?.sy||0);watch();if(listMode&&!current&&!studio&&!query&&$('input')&&!touch.matches)$('input').focus({preventScroll:true})
}
window.addEventListener('popstate',()=>render(false));
window.addEventListener('scroll',onScroll,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview(true);pausePlayer();$('.backdrop video')?.pause()}else onScroll()});
const toggler=$('#previewmode');
function previewMode(){toggler.textContent=previewOptOut?'Previews off':'Previews on';toggler.setAttribute('aria-pressed',String(!previewOptOut))}
toggler.onclick=()=>{previewOptOut=!previewOptOut;try{localStorage.setItem('soupiir-previews',previewOptOut?'off':'on')}catch{};if(previewOptOut)stopPreview();else{$$('.tile').forEach(t=>delete t.dataset.previewed);onScroll()}previewMode()};
previewMode();
$('#top').onclick=()=>window.scrollTo({top:0,behavior:blocked()?'instant':'smooth'});
render();

// Keep the transparent still until the moving signature is ready.
const signature=$('#sign');
const still=signature.getAttribute('src');
function updateSignature(){
 if(blocked()){signature.src=still;return}
 const loop=new Image();
 loop.fetchPriority='low';
 loop.onload=()=>{if(!blocked())signature.src=loop.src};
 loop.src='/motion/sign-loop.webp'
}
noMotion.addEventListener?.('change',updateSignature);
updateSignature();
