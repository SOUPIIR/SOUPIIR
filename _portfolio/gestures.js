'use strict';
// A drag can change its mind. Measure only the last part of the gesture.
function releaseDirection(delta,speed,span,down){
 const travel=Math.abs(delta);
 if(down&&delta<=0||travel<12)return 0;
 const toward=speed*Math.sign(delta);
 if(toward<-.34)return 0;
 const threshold=down?Math.min(span*.2,148):Math.min(span*.24,210);
 return travel>=threshold||(travel>19&&toward>.52)?Math.sign(delta):0
}
function bindMediaGestures(dialog,swapItem,closeViewer){
 const screen=dialog.querySelector('#screen');
 const transform=(x,y,k=1)=>'translate3d('+x+'px,'+y+'px,0) scale('+k+')';
 let drag=null,other=null,otherDir=0,settle=null,frame=0,ignore=0;
 const canMove=()=>!noMotion.matches;
 const reset=()=>{
  const d=drag;drag=null;
  if(d&&dialog.hasPointerCapture?.(d.id))dialog.releasePointerCapture(d.id);
  cancelAnimationFrame(frame);frame=0;
  settle?.cancel();settle=null;
  dialog.classList.remove('moving');
  dialog.style.removeProperty('--shade');
  screen.style.transform='';screen.style.opacity='';
  other?.remove();other=null;otherDir=0
 };
 const nextImage=(d,dir)=>{
  if(otherDir===dir)return;
  other?.remove();otherDir=dir;
  const item=lightItems[(lightIndex+dir+lightItems.length)%lightItems.length];
  const el=document.createElement('div');el.className='adjacent';
  el.setAttribute('aria-hidden','true');
  Object.assign(el.style,{left:d.bounds.left+'px',top:d.bounds.top+'px',width:d.bounds.width+'px',height:d.bounds.height+'px'});
  const src=item.src;
  if(src){
   const image=new Image();image.alt='';image.src=src;image.draggable=false;
   if(item.w)image.style.maxWidth=item.w+'px';
   if(item.hgt)image.style.maxHeight=item.hgt+'px';
   if(item.id){image.style.width='min(100%,'+item.r*d.bounds.height+'px)';image.style.height='auto';image.style.aspectRatio=item.r}
   el.append(image)
  }
  dialog.append(el);other=el
 };
 function draw(d){
  if(d.axis==='back'){
   const fraction=Math.min(1,Math.max(d.dx,0)/d.span);
   screen.style.transform=transform(Math.max(d.dx,0),0);
   dialog.style.setProperty('--shade',Math.max(.22,1-fraction*1.5))
  }else if(d.axis==='x'){
   const dir=d.dx<0?1:-1;nextImage(d,dir);
   screen.style.transform=transform(d.dx,0);
   other.style.transform=transform(d.dx+dir*d.span,0)
  }else{
   const frac=Math.min(1,d.dy/d.height);
   screen.style.transform=transform(0,d.dy,canMove()?1-frac*.23:1);
   dialog.style.setProperty('--shade',Math.max(.18,1-frac*1.6))
  }
 }
 function down(e){
  if(!e.isPrimary){reset();return}
  if(e.button!==0||e.target.closest('button,a,iframe,audio,input,select')||!dialog.open)return;
  if(window.visualViewport?.scale>1.02)return;
  if(e.target.tagName==='VIDEO'&&e.clientY>e.target.getBoundingClientRect().bottom-64)return;
  if(settle){settle.onfinish?.();if(!dialog.open)return}
  reset();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,axis:'',speed:0,span:dialog.clientWidth+6,height:dialog.clientHeight,bounds:screen.getBoundingClientRect(),at:e.timeStamp,samples:[[e.timeStamp,0,0]]}
 }
 function move(e){
  const d=drag;if(!d||e.pointerId!==d.id)return;
  const x=e.clientX-d.x,y=e.clientY-d.y;
  if(!d.axis){
   if(Math.hypot(x,y)<7)return;
   if(x>Math.abs(y)*1.12&&(d.x<=52||lightIndex===0||lightItems.length===1))d.axis='back';
   else if(Math.abs(x)>Math.abs(y)*1.12&&lightItems.length>1)d.axis='x';
   else if(y>Math.abs(x)*1.12)d.axis='y';
   else if(y< -10||lightItems.length<2&&Math.abs(x)>18){reset();return}
   else return;
   dialog.classList.add('moving');
   try{dialog.setPointerCapture(e.pointerId)}catch{}
  }
  if(e.cancelable)e.preventDefault();
  d.dx=Math.max(-d.span,Math.min(x,d.span));d.dy=Math.max(0,y);
  d.samples.push([e.timeStamp,d.dx,d.dy]);
  while(d.samples.length>2&&e.timeStamp-d.samples[1][0]>80)d.samples.shift();
  const axis=d.axis==='y'?2:1, oldest=d.samples[0];
  const elapsed=e.timeStamp-oldest[0];
  d.speed=elapsed>0?((axis===1?d.dx:d.dy)-oldest[axis])/Math.max(14,elapsed):0;
  d.at=e.timeStamp;
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(drag===d)draw(d)})
 }
 function up(e){
  const d=drag;if(!d||e.pointerId!==d.id)return;
  if(!d.axis){reset();return}
  if(e.cancelable)e.preventDefault();
  ignore=performance.now()+240;
  cancelAnimationFrame(frame);frame=0;draw(d);
  const vertical=d.axis==='y',delta=vertical?d.dy:d.dx,size=vertical?d.height:d.span;
  const speed=e.timeStamp-d.at>85?0:d.speed;
  const closing=vertical||d.axis==='back';
  const direction=releaseDirection(delta,speed,d.axis==='back'?Math.min(274,size*.63):size,closing);
  const target=direction*size;
  drag=null;
  if(dialog.hasPointerCapture?.(d.id))dialog.releasePointerCapture(d.id);
  const finish=()=>{
   reset();if(!dialog.open||!direction)return;
   if(closing)closeViewer();else swapItem(-direction)
  };
  if(!canMove()||!screen.animate){finish();return}
  const duration=Math.max(105,Math.min(direction?240:196,110+Math.abs(target-delta)*.24-Math.min(Math.abs(speed),2)*28));
  const options={duration,easing:'cubic-bezier(.18,.68,.26,1)',fill:'forwards'};
  const to=vertical?transform(0,target,direction ? .84 : 1):transform(target,0);
  settle=screen.animate([{transform:screen.style.transform,opacity:1},{transform:to,opacity:vertical&&direction?0:1}],options);
  const active=settle;
  if(other)other.animate([{transform:other.style.transform},{transform:transform(target+otherDir*size,0)}],options);
  if(vertical){
   const start=Number(dialog.style.getPropertyValue('--shade')||1),end=direction?0:1;
   const shade=()=>{
    if(active!==settle)return;
    const t=active.effect.getComputedTiming().progress??1;
    dialog.style.setProperty('--shade',start+(end-start)*t);
    if(t<1)frame=requestAnimationFrame(shade)
   };
   shade()
  }
  active.onfinish=()=>{if(settle===active)finish()}
 }
 dialog.addEventListener('pointerdown',down);
 dialog.addEventListener('pointermove',move,{passive:false});
 dialog.addEventListener('pointerup',up);
 dialog.addEventListener('pointercancel',reset);
 dialog.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId&&e.target===dialog)reset()});
 dialog.addEventListener('dragstart',e=>e.preventDefault());
 dialog.addEventListener('click',e=>{if(performance.now()<ignore&&!e.target.closest('a,button')){e.preventDefault();e.stopImmediatePropagation()}},true);
 dialog.addEventListener('close',reset);
 window.addEventListener('resize',reset,{passive:true});
 window.addEventListener('blur',()=>{if(drag)reset()});
 return reset
}

// An outward drag at the beginning of a carousel returns to the previous view.
function bindPageSwipes(){
 const order=Object.keys(names);
 let grip=null,suppress=0,settle=null;
 const reserved='dialog,.feature .frames,.frame-controls,.railtools,video,iframe,audio,input,textarea,select,[contenteditable=true]';
 function destination(offset,view){
  if(view==='film'||view==='studio')return offset>0?'back':null;
  const i=order.indexOf(category)+(offset<0?1:-1);
  if(i<0&&view==='sheet')return 'back';
  return order[i]?catLink(order[i]):null
 }
 function reset(){
  grip?.rail?.classList.remove('tracking');grip=null;stage.style.translate='';
  document.body.classList.remove('dragging-page');
  $('#categories .toward')?.classList.remove('toward')
 }
 function cancel(){settle?.cancel();settle=null;reset()}
 function down(e){
  if(!e.isPrimary){cancel();return}
  if(e.button!==0||viewer.open||e.target.closest(reserved)||window.visualViewport?.scale>1.01)return;
  const view=document.body.dataset.view;
  if(e.target.closest('.projector')&&!(view==='sheet'&&e.clientX<=52))return;
  const rail=e.target.closest('.rail');
  if(rail&&rail.scrollLeft>=2)return;
  if(!e.target.closest('header,#stage,footer'))return;
  cancel();suppress=0;
  grip={rail,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,start:e.timeStamp,velocity:0,dx:0,view:document.body.dataset.view,sheet:e.target.closest('.contact-sheet .frame')&&e.pointerType==='touch'}
 }
 function move(e){
  const g=grip;
  if(!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.lock){
   if((Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx))||(g.sheet&&e.timeStamp-g.start>=270)){grip=null;return}
   if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.16)return;
   if(g.rail&&dx<0&&g.rail.scrollWidth>g.rail.clientWidth){
    g.track=true;g.rail.classList.add('tracking')
   }
   g.lock=true;document.body.classList.add('dragging-page');
   try{document.body.setPointerCapture(e.pointerId)}catch{}
  }
  if(e.timeStamp>g.time+5){
   g.velocity=(e.clientX-g.last)/(e.timeStamp-g.time);g.time=e.timeStamp;g.last=e.clientX
  }
  if(g.track){g.rail.scrollLeft=Math.max(0,-dx);return}
  const target=destination(dx,g.view);
  g.dx=Math.sign(dx)*Math.min(Math.abs(dx)*(target ? .47 : .09),innerWidth*.33);
  if(!blocked())stage.style.translate=g.dx+'px 0';
  if(target!==g.target){
   g.target=target;
   $$('#categories a').forEach(a=>a.classList.toggle('toward',a.getAttribute('href')===target))
  }
 }
 function release(e){
  const g=grip;
  if(!g||g.id!==e.pointerId)return;
  if(g.track){
   const rail=g.rail,from=rail.scrollLeft,end=rail.scrollWidth-rail.clientWidth;
   const targets=Array.from(rail.children,c=>Math.min(end,c.offsetLeft));
   const delta=e.clientX-g.x;
   const nearest=targets.reduce((a,b)=>Math.abs(b-from)<Math.abs(a-from)?b:a,0);
   const target=e.type!=='pointerup'?0:delta< -28?Math.max(targets[1]||0,nearest):nearest;
   suppress=performance.now()+300;
   grip=null;document.body.classList.remove('dragging-page');
   rail.scrollTo({left:target,behavior:blocked()?'instant':'smooth'});
   setTimeout(()=>rail.classList.remove('tracking'),420);
   return
  }
  reset();
  if(!g.lock)return;
  suppress=performance.now()+350;
  const dx=e.clientX-g.x;
  const speed=e.timeStamp-g.time>110?0:g.velocity;
  const dir=releaseDirection(dx,Math.abs(speed)<.1?dx/Math.max(1,e.timeStamp-g.start):speed,Math.min(innerWidth*.56,365),false);
  const target=e.type==='pointerup'&&dir&&destination(dx,g.view);
  if(target==='back'){restore();return}
  if(target)nav(target,false);
  const from=target?-Math.sign(dx)*Math.min(75,innerWidth*.14):g.dx;
  if(!blocked()&&stage.animate)settle=stage.animate([{translate:from+'px 0'},{translate:'0px 0'}],{duration:target?325:210,easing:'cubic-bezier(.19,.8,.23,1)'})
 }
 document.addEventListener('pointerdown',down,{passive:true});
 document.addEventListener('pointermove',move,{passive:true});
 document.addEventListener('pointerup',release);
 document.addEventListener('pointercancel',release);
 document.addEventListener('dragstart',e=>{if(grip)e.preventDefault()});
 document.addEventListener('click',e=>{
  if(e.detail&&performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 window.addEventListener('popstate',cancel);
 document.addEventListener('lostpointercapture',e=>{if(e.target===document.body&&e.pointerId===grip?.id)cancel()});
 window.addEventListener('blur',cancel);
 window.addEventListener('pagehide',cancel)
}
