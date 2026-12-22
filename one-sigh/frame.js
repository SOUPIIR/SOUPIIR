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
 let source=null,poster=null,index=0,cancel=null,revision=0;
 const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2.4,1920/Math.max(width,height));
  const w=Math.round(width*scale),h=Math.round(height*scale);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;paint()}
 }
 function paint(){
  const image=source?.readyState>=2?source:poster;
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
  if(ar<.91&&index===2){
   // Two rows of seats on a phone. Keep the four placards in reading order.
   const width=Math.min(w,Math.ceil(h*.55)),x=Math.floor((w-width)/2);
   const upper=Math.round(h*(canvas.clientHeight<710&&ar>.50 ? .422 : .449)),lower=h-upper;
   const shift=limit((ar-.465)*.82,0,.085)*ih;
   if(width<w){ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,w,h)}
   cover(0,shift,iw/2,ih-shift,x,0,width,upper,.5,0);
   cover(iw/2,shift,iw/2,ih-shift,x,upper,width,lower,.5,0);
   return
  }
  function frame(height,y,fx){
   const dh=Math.round(height),dw=Math.max(w,Math.round(dh*ratio)),top=Math.round(y),x=limit(Math.round(w/2-dw*fx),w-dw,0);
   // Extend only the plain sky, concrete and floor with reflected texture.
   // Paper, limbs and the horizon always keep their photographed proportions.
   function extend(edge,strip,room,sign){
    const height=Math.ceil(strip*dh/ih);
    ctx.save();ctx.translate(x,edge);
    for(let i=0;i*height<room;i++){
     ctx.save();ctx.translate(0,edge===top?-height:0);ctx.scale(1,sign);
     ctx.drawImage(image,0,edge===top?0:ih-strip,iw,strip,0,sign<0?-height:0,dw,height);
     ctx.restore();ctx.translate(0,edge===top?-height:height);sign*=-1
    }
    ctx.restore()
   }
   if(top>0)extend(top,index===1?Math.floor(ih*.17):Math.floor(ih*.142),top,-1);
   if(index!==1&&top+dh<h)extend(top+dh,Math.floor(ih*.075),h-top-dh,-1);
   ctx.drawImage(image,x,top,dw,dh)
  }
  if(index===1&&ar<1.50){
   // Extra headroom above the runner keeps the whole bib and the torn edge.
   const height=Math.min(h,Math.round(w/(ratio*.526)));
   const inset=ar<.65?Math.round(.065*h):0;
   if(inset)ctx.fillStyle='#080808';
   frame(height,Math.max(0,h-inset-height),.35);
   if(inset){
    const y=h-inset,ramp=ctx.createLinearGradient(0,y-h*.09,0,y);
    ramp.addColorStop(0,'rgba(8,8,8,0)');ramp.addColorStop(1,'#080808');
    ctx.fillStyle=ramp;ctx.fillRect(0,Math.floor(y-h*.09),w,inset+Math.ceil(h*.09))
   }
   return
  }
  if(index===0&&ar<1.48){
   // Follow the person pulling at the last digit, not the centre of the wall.
   const height=Math.min(h,Math.round(w/(ratio*.417)));
   frame(height,(h-height)*.46,.79);return
  }
  if(index===5&&ar<1.46){
   cover(0,0,iw,ih,0,0,w,h,.838,.50);return
  }
  if(ar<1.25&&[3,4,6,7,8,9].includes(index)){
   const fx=[0,0,0,.852,.65,.78,.62,.56,.58,.45][index];
   if(index===3){
    const dh=Math.round(Math.min(h,w/(ratio*.48)));
    const dw=Math.round(dh*ratio),x=Math.max(w-dw,Math.round(w/2-dw*fx));
    ctx.fillStyle='#060606';ctx.fillRect(0,0,w,h);ctx.drawImage(image,x,Math.round((h-dh)*.43),dw,dh);return
   }
   if(index===4&&ar<.86){
    // A photo finish. Stack the two sides of the track in portrait.
    const half=Math.round(h/2);
    cover(0,0,iw*.5,ih,0,0,w,half);cover(iw*.5,0,iw*.5,ih,0,half,w,h-half);return
   }
   cover(0,0,iw,ih,0,0,w,h,fx,.46);return
  }
  if(ar<1.48&&index===2){
   // A narrow tablet needs the end chairs, too.
   const height=Math.round(w/ratio);
   ctx.fillStyle='#090909';ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,Math.round((h-height)*.43),w,height);return
  }
  cover(0,0,iw,ih,0,0,w,h,.5,index===1 ? .557 : .48)
 }
 const stop=()=>{++revision;cancel?.();cancel=null;source=poster=null};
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
    previous=v.currentTime;paint()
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
 return {start,run,stop,canvas}
})();
