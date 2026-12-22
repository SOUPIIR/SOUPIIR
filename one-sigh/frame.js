'use strict';
// A single image surface for the card. The same canvas frames both loops, the
// movement between them and the reaction to light pressure.
function inline(video){
 video.playsInline=true;video.controls=false;video.disablePictureInPicture=true;
 video.disableRemotePlayback=true;video.tabIndex=-1;
 for(const k of ['playsinline','webkit-playsinline','disablepictureinpicture','disableremoteplayback','aria-hidden'])
  video.setAttribute(k,k==='aria-hidden'?'true':'');
 video.setAttribute('controlslist','nofullscreen noremoteplayback nodownload noplaybackrate')
}
const framing=(()=>{
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 let source=null,poster=null,index=0,revision=0;
 const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2.4,1920/Math.max(width,height));
  const w=Math.round(width*scale),h=Math.round(height*scale);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;paint()}
 }
 function preview(target,image,index){
  target.width=canvas.width;target.height=canvas.height;
  paint(image,target,index)
 }
 function paint(image=source||poster,target=canvas,n=index){
  const ctx=target.getContext('2d',{alpha:false});
  if(!image)return;
  const w=canvas.width,h=canvas.height,iw=image.videoWidth||image.naturalWidth||image.width,ih=image.videoHeight||image.naturalHeight||image.height;
  if(!iw||!ih||!w||!h)return;
  const ar=w/h,ratio=iw/ih;
  // Frame the subject around the paper and the last digit.
  // Never stretch the cast or a numeral to fill the glass.
  function cover(x,y,sw,sh,dx,dy,dw,dh,fx=.5,fy=.5){
   const q=Math.max(dw/sw,dh/sh),cw=dw/q,ch=dh/q;
   ctx.drawImage(image,x+limit(fx*sw-cw/2,0,sw-cw),y+limit(fy*sh-ch/2,0,sh-ch),cw,ch,dx,dy,dw,dh)
  }
  const shot=n+1;
  ctx.fillStyle='#080808';ctx.fillRect(0,0,w,h);
  // One decoder feeds both halves. Split at the actual space between the
  // second and third figures, independent of pixel density and rotation.
  const stacked=ar<1.02;
  const seam=Math.max(1,Math.round(w*.001));
  function panel(x0,x1,y0,y1,top,bottom,fx=.5,fy=.5){
   cover(iw*x0,ih*y0,iw*(x1-x0),ih*(y1-y0),0,top,w,bottom-top,fx,fy)
  }
  if(stacked&&[1,3,4,10].includes(shot)){
   // 20 over 26. The last numeral always stays in the second panel.
   const divider=({1:.416,3:.5,4:.50,10:.50})[shot];
   const edge=1;
   const tight=canvas.clientHeight<700;
   const margin=shot===3? .014:shot===4? .086:shot===10? .066:.052;
   const rowH=Math.min(w/(ratio*Math.max(divider,edge-divider)),h*(.5-margin));
   const width=Math.min(w,Math.round(rowH*ratio*Math.max(divider,edge-divider)*(shot===3?1.12:shot===1?1.28:shot===10?1.14:1.28)));
   const x=Math.round((w-width)/2),mid=Math.round(h*(tight? .455:.465));
   const ah=Math.round(rowH),top=mid-ah;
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
   row(divider,edge,mid+seam,shot===3? .30:.46);
   return
  }
  if(stacked&&shot===5){
   const mid=Math.round(h*.46);
   // Heads at the wire above the saddlecloths. Keep the outside 6 in shot.
   panel(0,.61,0,.98,0,mid,.43,.45);
   panel(.462,1,0,1,mid+seam,Math.round(h*.91),1,.62);return
  }
  if(stacked&&shot===6){
   // Cut on the carriage poles. The second framing lets the fine print
   // shrink while keeping the reader and both of his hands in the shot.
   const middle=Math.round(Math.min(w/(ratio*.596),h*.67));
   const y=Math.round((h-middle)*.43);
   panel(0,1,0,1,y,y+middle,.5,.5);
   if(y>seam)panel(0,.204,0,.52,0,y-seam,.5,.54);
   if(h-y-middle>seam)panel(.798,1,.05,.54,y+middle+seam,h,.5,.48);
   return
  }
  if(stacked&&shot===9){
   // Eyes above the year. Keep the tag on the wide panel only.
   const dh=Math.round(Math.min(w/(ratio*.681),h*.55)),y=Math.round((h-dh)*.445);
   panel(.052,.669,0,.382,0,y-seam,.52,.62);
   panel(0,1,0,1,y,y+dh,.422,.5);
   panel(.084,.578,.601,1,y+dh+seam,h,.52,.42);
   return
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
  const needed=[.984,.87,.995,1,.997,.77,.54,.75,.94,.985][n];
  const maxY=[.86,.829,.85,.85,.91,.976,1,1,.96,.97][n];
  const dh=Math.min(h,Math.round(w/(ratio*needed)));
  const dw=Math.min(w,Math.round(dh*ratio/maxY));
  const top=Math.round((h-dh)*.43);
  cover(0,0,iw,ih,Math.round((w-dw)/2),top,dw,dh,.5,shot===2? .55:shot===8?1:.5)

 }
 const stop=()=>{++revision;source=poster=null};
 function start(n,still){
  stop();index=n;poster=still;
  const token=revision;
  resize();const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#090909';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(still.complete)paint();else still.onload=()=>{if(token===revision&&!source)paint()}
 }
 function show(v){source=v;paint()}
 if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
 window.addEventListener('resize',resize);
 return {start,show,stop,canvas,preview}
})();
