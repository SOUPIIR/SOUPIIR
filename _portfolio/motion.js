'use strict';
// Capture the grid before changing routes. The actual Vimeo frame stays in place.
const soupiirMotion=(()=>{
 const ease='cubic-bezier(.22,.72,.24,1)', gridAnims=new Set();
 let flight=null;
 const visible=r=>r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;
 const enabled=()=>!blocked()&&typeof Element.prototype.animate==='function';
 const box=el=>el?.getBoundingClientRect();
 function tile(n,slot){
  const one=css=>document.querySelector(css+'[data-n="'+n+'"]');
  const lead=one('.projector'), frame=one('.frame'), poster=one('.tile');
  const options=slot==='hero'?[lead,poster,frame]:slot==='frame'?[frame,lead,poster]:[poster,lead,frame];
  const head=document.querySelector('header').getBoundingClientRect().bottom;
  return options.find(el=>{
   const r=box(el);if(!visible(r)||r.right<=0||r.left>=innerWidth||r.bottom<head+10)return false;
   if(el.classList.contains('frame')&&el.closest('.contact-sheet')&&innerWidth<=820&&r.top<box(document.querySelector('.deck')).bottom)return false;
   return true
  })
 }
 const lead=()=>document.querySelector('.screening .film,.opening .media');
 const clip=r=>'inset('+[r.top,innerWidth-r.right,innerHeight-r.bottom,r.left].map(x=>x+'px').join(' ')+')';
 function stop(){
  if(!flight)return;
  const f=flight;flight=null;
  f.mask.cancel(); f.node.remove()
 }
 function cancel(){stop();for(const a of gridAnims)a.cancel();gridAnims.clear()}
 function visibleTiles(){
  const m=new Map();
  for(const el of document.querySelectorAll('.gallery .tile,.contact-sheet .frame,.feature .frame')){
   const r=box(el); if(visible(r)&&r.left<innerWidth&&r.right>0)m.set(el.dataset.n,{r,el})
  }
  return m
 }
 function still(el){
  const v=el?.querySelector('video.playing');
  if(v?.readyState>=2&&v.videoWidth&&parseFloat(getComputedStyle(v).opacity)>.38){
   const c=document.createElement('canvas');
   c.width=v.videoWidth;c.height=v.videoHeight;
   try{c.getContext('2d').drawImage(v,0,0);return c}catch{}
  }
  const i=el?.querySelector('.emulsion:last-child img')||el?.querySelector('img');
  if(i?.naturalWidth){
   const photo=new Image(i.naturalWidth,i.naturalHeight);photo.src=i.currentSrc||i.src;return photo
  }
 }
 function before(old,p,grid,was,listMode){
  let plan=null;
  const from=window.history.state?.originSlot;
  if(enabled()&&!viewer.open){
   if(!old&&!p&&grid&&document.querySelector('.gallery,.contact-sheet')){
    plan={tiles:visibleTiles(),switching:(was==='sheet')!==listMode}
   }else if((old&&!p&&grid)||(!old&&p)){
    const enter=!!p,n=(p||old).n,source=enter?tile(n,window.lastOpenedSlot):lead();
    let r=box(source),picture;
    if(flight?.n===n){
     const f=flight,t=f.mask.effect.getComputedTiming().progress??1;
     const mix=k=>f.start[k]+(f.end[k]-f.start[k])*t;
     r=new DOMRect(mix('left'),mix('top'),mix('width'),mix('height'));
     picture=f.image;
    }
    const header=box(document.querySelector('header'));
    if(!enter&&(!visible(r)||r.top<header.bottom-24)){
     const h=innerHeight-header.bottom;
     r=new DOMRect(0,header.bottom,innerWidth,h);
     const area=Array.from(document.querySelectorAll('.media,.record')).filter(el=>visible(box(el))&&box(el).top>=header.bottom-60).sort((a,b)=>Math.abs(box(a).y-innerHeight*.37)-Math.abs(box(b).y-innerHeight*.37))[0];
     if(area){picture=still(area);r=box(area)}
    }
    if(visible(r)&&r.bottom>header.bottom+8)plan={enter,n,start:r,picture:picture||still(source),slot:from}
   }
  }
  window.lastOpenedSlot=null;
  cancel();return plan
 }
 function run(el,frames,duration,delay=0){
  if(!el)return;
  const a=el.animate(frames,{duration,easing:ease,delay,fill:'backwards'});
  gridAnims.add(a);a.onfinish=a.oncancel=()=>gridAnims.delete(a)
 }
 function reorder(old,switching){
  if(!old.size)return;
  const tiles=visibleTiles();let i=0;
  for(const [n,{r,el}] of tiles){
   const prev=old.get(n)?.r;
   let from, duration,delay=0;
   if(prev&&Math.abs(prev.y-r.y)<innerHeight*.9&&prev.width/r.width<2.1&&prev.width/r.width>.42){
    const dx=prev.left-r.left,dy=prev.top-r.top,k=prev.width/r.width;
    if(Math.abs(dx)+Math.abs(dy)+Math.abs(prev.width-r.width)<1)continue;
    from={transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+k+')',opacity:.93};duration=310;
   }else{
    from={opacity:0,transform:'translate3d(0,9px,0)'};duration=225;delay=Math.min((switching?8:11)*i++,switching?190:65)
   }
   const a=el.animate([{...from,transformOrigin:'0 0'},{transform:'none',opacity:1,transformOrigin:'0 0'}],{duration,delay,easing:ease,fill:'backwards'});
   gridAnims.add(a);a.onfinish=a.oncancel=()=>gridAnims.delete(a)
  }
 }
 function after(plan,was){
  const stage=document.querySelector('#stage');
  stage.classList.toggle('curtain',!was&&enabled()&&!!document.querySelector('.feature'));
  if(!enabled())return;
  const feature=document.querySelector('.deck');
  if(!plan){
   if(was)run(stage,[{opacity:.42,transform:'translateY(12px)'},{opacity:1,transform:'none'}],305);
   return
  }
  if(plan.tiles){
   reorder(plan.tiles,plan.switching);
   if(plan.switching||was!=='sheet')run(feature,[{clipPath:'inset(0 0 90% 0)'},{clipPath:'inset(0)'}],460);
   return
  }
  const {start,enter,n}=plan;
  const destination=enter?lead():tile(n,plan.slot),end=box(destination);
  if(!enter)run(stage,[{opacity:.14,transform:'scale(.968)'},{opacity:1,transform:'none'}],445);
  else run(document.querySelector('.filmfoot'),[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'none'}],330,155);
  if(!visible(end)||end.bottom<box(document.querySelector('header')).bottom+8)return;
  const image=plan.picture||still(destination);
  if(!image)return;
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(!w||!h)return;
  const node=document.createElement('div');node.className='flight';node.setAttribute('aria-hidden','true');
  Object.assign(image.style,{width:w+'px',height:h+'px',transformOrigin:'0 0'});
  image.getAnimations().forEach(a=>a.cancel());
  node.append(image); document.body.append(node);
  const position=r=>{
   const k=Math.max(r.width/w,r.height/h);
   return 'translate3d('+(r.left+(r.width-w*k)/2)+'px,'+(r.top+(r.height-h*k)/2)+'px,0) scale('+k+')'
  };
  const duration=enter?445:480, options={duration,easing:ease,fill:'both'};
  const mask=node.animate([{clipPath:clip(start)},{clipPath:clip(end)}],options);
  image.animate([{transform:position(start)},{transform:position(end)}],options);
  node.animate([{opacity:1},{offset:.63,opacity:1},{opacity:0}],{duration,fill:'both'});
  const delayed=destination.animate([{opacity:0},{offset:.36,opacity:0},{opacity:1}],{duration,fill:'backwards'});
  gridAnims.add(delayed);delayed.onfinish=delayed.oncancel=()=>gridAnims.delete(delayed);
  flight={node,mask,start,end,n,image};
  mask.onfinish=()=>{if(flight?.node===node)stop()}
 }
 // Leave player controls clickable even before the first frame arrives.
 function poster(host,src){
  const frame=host.querySelector('iframe');
  if(!frame||!src||blocked())return;
  const cover=new Image();cover.className='vimeo-wait';cover.alt='';cover.src=src;
  frame.after(cover);let timer;
  const reveal=()=>{
   clearTimeout(timer);
   if(!cover.isConnected||cover.classList.contains('ready'))return;
   cover.classList.add('ready');setTimeout(()=>cover.remove(),160)
  };
  frame._firstFrame=reveal;
  frame.addEventListener('load',()=>{clearTimeout(timer);timer=setTimeout(reveal,450)},{once:true});
  timer=setTimeout(reveal,1550);
  cover.onerror=reveal
 }
 window.addEventListener('resize',cancel,{passive:true});
 window.addEventListener('wheel',stop,{passive:true});
 window.addEventListener('touchmove',stop,{passive:true});
 let viewerMotion=[];
 function clearMedia(){for(const a of viewerMotion)a.cancel();viewerMotion=[]}
 function enlarge(button,m){
  if(!enabled())return;
  const screen=document.querySelector('#screen'),image=screen.firstElementChild;
  const a=box(button),b=box(image);
  if(!b||!visible(a)||!b.width||!b.height)return;
  const natural=m.r||16/9,tw=Math.min(b.width,natural*b.height),th=tw/natural;
  const k=Math.min(1,Math.max(a.width/tw,a.height/th));
  const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
  const start='translate3d('+x+'px,'+y+'px,0) scale('+k+')';
  viewerMotion.push(image.animate([{transform:start,opacity:.68},{transform:'none',opacity:1}],{duration:392,easing:ease}));
  viewerMotion.push(viewer.animate([{opacity:.22},{opacity:1}],{duration:225,easing:ease}));
  for(const el of viewer.querySelectorAll('.viewhead,.viewnav')){
   viewerMotion.push(el.animate([{opacity:0},{opacity:1}],{duration:230,delay:88,fill:'backwards'}))
  }
 }
 return {before,after,poster,cancel,clearMedia,enlarge};
})();

