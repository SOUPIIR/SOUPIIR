'use strict';
// A single image surface for the card. The inline decoders never form
// part of the visible frame, including on the cut from the loop to the take.
function inline(video){
 video.playsInline=true;video.controls=false;video.disablePictureInPicture=true;
 video.disableRemotePlayback=true;video.tabIndex=-1;
 for(const k of ['playsinline','webkit-playsinline','disablepictureinpicture','disableremoteplayback','aria-hidden'])
  video.setAttribute(k,k==='aria-hidden'?'true':'');
 video.setAttribute('controlslist','nofullscreen noremoteplayback nodownload noplaybackrate')
}
const framing=(()=>{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 canvas.setAttribute('aria-hidden','true');
 let pressure=null,source=null,poster=null,index=0,cancel=null,revision=0;
 const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2.4,1920/Math.max(width,height));
  const w=Math.round(width*scale),h=Math.round(height*scale);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;paint()}
 }
 function paint(){
  const image=pressure?.readyState>=2?pressure:source?.readyState>=2?source:poster;
  if(!image)return;
  const w=canvas.width,h=canvas.height,iw=image.videoWidth||image.naturalWidth,ih=image.videoHeight||image.naturalHeight;
  if(!iw||!ih||!w||!h)return;
  const ar=w/h,ratio=iw/ih;
  // Frame the subject around the paper and the last digit.
  // Never stretch the cast or a numeral to fill the glass.
  function cover(x,y,sw,sh,dx,dy,dw,dh,fx=.5,fy=.5){
   const q=Math.max(dw/sw,dh/sh),cw=dw/q,ch=dh/q;
   ctx.drawImage(image,x+limit(fx*sw-cw/2,0,sw-cw),y+limit(fy*sh-ch/2,0,sh-ch),cw,ch,dx,dy,dw,dh)
  }
  const shot=index+1;
  ctx.fillStyle='#080808';ctx.fillRect(0,0,w,h);
  // One decoder feeds both halves. Split at the actual space between the
  // second and third figures, independent of pixel density and rotation.
  const stacked=ar<1.02;
  const seam=Math.max(1,Math.round(w*.001));
  function panel(x0,x1,y0,y1,top,bottom,fx=.5,fy=.5){
   cover(iw*x0,ih*y0,iw*(x1-x0),ih*(y1-y0),0,top,w,bottom-top,fx,fy)
  }
  if(stacked&&[1,3,4,6,10].includes(shot)){
   // 20 over 26. The bird silhouette on the beach stays in the second row.
   const divider=({1:.416,3:.5,4:.495,6:.498,10:.50})[shot];
   const edge=1;
   const tight=canvas.clientHeight<700;
   const margin=shot===3? .014:shot===6? .07:shot===10? .066:.052;
   const rowH=Math.min(w/(ratio*Math.max(divider,edge-divider)),h*(.5-margin));
   const width=Math.min(w,Math.round(rowH*ratio*Math.max(divider,edge-divider)*(shot===3?1.12:shot===1?1.28:shot===10?1.14:1.28)));
   const x=Math.round((w-width)/2),mid=Math.round(h*(tight? .455:.465));
   const ah=Math.round(rowH),top=mid-ah;
   if(shot===6){
    // Leave a few percent of sky on either side of the fitted pairs. Draw
    // modular negative space from the same moving sky, not a held image.
    const inset=Math.round(.048*width),usable=width-2*inset;
    for(const lower of [false,true]){
     const left=lower?divider:0,right=lower?1:divider;
     const sw=iw*(right-left);
     const sh=Math.min(ih,sw*ah/usable),sy=(ih-sh)*(lower&&width/ah<1.17?1:.45);
     const rh=Math.round(usable*sh/sw),ry=lower?mid+seam:mid-rh;
     ctx.drawImage(image,iw*left,sy,sw,sh,x+inset,ry,usable,rh);
     ctx.drawImage(image,0,sy,iw*.018,sh,x,ry,inset,rh);
     ctx.drawImage(image,iw*.98,sy,iw*.02,sh,x+inset+usable,ry,inset,rh);
     if(!lower&&ry>0)ctx.drawImage(image,iw*left,0,sw,ih*.08,x,0,width,ry)
    }
    return
   }
   function row(x0,x1,y,align){
    const sw=iw*(x1-x0),sourceH=Math.min(ih,sw*ah/width);
    const dy=(ih-sourceH)*align;
    ctx.drawImage(image,iw*x0,dy,sw,sourceH,x,y,width,ah)
   }
   if(top>0&&[1,3].includes(shot))ctx.drawImage(image,0,0,iw*divider,ih*.024,x,0,width,top);
   if(shot===1){
    // Give the two figures the same physical size. There is more negative
    // space on the lower sheet, where the billposter hangs from the 6.
    const inset=Math.round(width*(1-divider/(edge-divider))*.5);
    const upperHeight=Math.min(ih,divider*iw*ah/(width-2*inset));
    const upperStart=(ih-upperHeight)*.5;
    ctx.drawImage(image,0,upperStart,divider*iw,upperHeight,x+inset,top,width-2*inset,ah);
    const sw=width-2*inset;
    if(inset){
     ctx.drawImage(image,0,upperStart,iw*.016,upperHeight,x,top,inset,ah);
     ctx.drawImage(image,iw*.399,upperStart,iw*.016,upperHeight,x+sw+inset,top,inset,ah)
    }
   }else row(0,divider,top,shot===3? .24:.48);
   row(divider,edge,mid+seam,shot===6&&width/ah<1.09?1:shot===3? .30:.46);
   return
  }
  if(stacked&&shot===5){
   const mid=Math.round(h*.46);
   // Heads at the wire above the saddlecloths. Keep the outside 6 in shot.
   panel(0,.61,0,.98,0,mid,.43,.45);
   panel(.462,1,0,1,mid+seam,Math.round(h*.91),1,.62);return
  }
  if(stacked&&shot===9){
   // The ears and eye take the top row, collar and slipstream the bottom.
   const mid=Math.round(h*.432),top=Math.max(0,mid-Math.round(w*.439));
   if(top>0)panel(.41,1,0,.127,0,top-seam,.61,.45);
   panel(.05,.70,0,.452,top,mid,.40,.48);
   panel(.195,.926,.396,1,mid+seam,Math.round(h*.918),.463,.40);return
  }
  if(stacked&&shot===7){
   // Protect headroom when the other swimmer breaks the water surface.
   // The second panel is only the disturbed reflection, from the same frame.
   const dh=Math.round(Math.min(w/(ratio*.498),h*.722));
   const top=Math.round(h*.123);
   panel(0,1,0,1,top,top+dh,.5,0);
   if(h-top-dh>seam)panel(0,1,.824,1,top+dh+seam,h,.5,.5);
   if(top>0)panel(.01,.289,0,.185,0,top-seam,.5,.05);
   return
  }
  if(stacked&&shot===8){
   // The full opening must keep all the musicians, both digits on each
   // door and the bottom of the drum. Cut to the jambs as a second view.
   const dh=Math.round(Math.min(w/(ratio*.715),h*.66)),top=Math.round((h-dh)*.42);
   panel(.142,.858,0,1,top,top+dh,.5,.5);
   if(top>seam)panel(0,1,0,.168,0,top-seam,.5,.25);
   if(h-top-dh>seam)panel(.85,1,.29,.715,top+dh+seam,h,.58,.52);
   return
  }
  if(shot===2&&ar<1.50){
   const dh=Math.min(h,Math.round(w/(ratio*.578)));
   const inset=ar<.65?Math.round(.059*h):0,top=Math.max(0,h-inset-dh);
   // Additional sky above the runner. No part of the silhouette is scaled
   // differently or mirrored.
   if(top)ctx.drawImage(image,0,0,iw,ih*.149,0,0,w,top);
   panel(0,1,0,1,top,top+dh,.37,.5);
   if(inset){
    const y=h-inset,ramp=ctx.createLinearGradient(0,y-h*.09,0,y);
    ramp.addColorStop(0,'rgba(8,8,8,0)');ramp.addColorStop(1,'#080808');
    ctx.fillStyle=ramp;ctx.fillRect(0,Math.floor(y-h*.09),w,inset+Math.ceil(h*.09))
   }
   return
  }
  // Widescreen negatives keep their edges. Never cut the nose, the outside
  // numbers, a musician, the top of the swim cap, or the last office.
  const needed=[.984,.87,.995,1,.997,.995,.54,.75,.93,.985][index];
  const maxY=[.86,.829,.85,.85,.91,.985,1,1,.86,.97][index];
  const dh=Math.min(h,Math.round(w/(ratio*needed)));
  const dw=Math.min(w,Math.round(dh*ratio/maxY));
  const top=Math.round((h-dh)*.43);
  cover(0,0,iw,ih,Math.round((w-dw)/2),top,dw,dh,.5,shot===2? .55:shot===8?1:.5)

 }
 const stop=()=>{++revision;cancel?.();cancel=null;pressure=source=poster=null};
 function start(n,still){
  stop();index=n;poster=still;
  const token=revision;
  resize();ctx.fillStyle='#090909';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(still.complete)paint();else still.onload=()=>{if(token===revision&&!source)paint()}
 }
 function run(v){
  cancel?.();source=v;
  const token=++revision;
  let previous=-1;
  function tick(){
   if(token!==revision)return;
   if(previous!==v.currentTime&&v.readyState>=2){
    previous=v.currentTime;if(!pressure)paint()
   }
   if(v.paused||v.ended)return;
   if(v.requestVideoFrameCallback){
    const handle=v.requestVideoFrameCallback(tick);
    cancel=()=>v.cancelVideoFrameCallback(handle)
   }else{
    const handle=requestAnimationFrame(tick);
    cancel=()=>cancelAnimationFrame(handle)
   }
  }
  tick()
 }
 if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
 window.addEventListener('resize',resize);
 function press(v){
  if(v){pressure=v;paint()}
  else if(pressure){pressure=null;paint()}
 }
 return {start,run,press,stop,canvas}
})();
