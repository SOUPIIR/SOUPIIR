'use strict';
// Preserve the filmed handwriting. Use its brightness as the alpha channel.
function mountSignature(video){
 const target=document.getElementById('ink'),ctx=target.getContext('2d',{alpha:true,willReadFrequently:true});
 const poster=new Image(),canWatch=typeof video.requestVideoFrameCallback==='function';
 let request=0,last=-1,ready=false;
 const draw=source=>{
  const w=target.width,h=target.height;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(source,144,240,480,264,0,0,w,h);
  const buffer=ctx.getImageData(0,0,w,h),data=buffer.data;
  for(let i=0;i<data.length;i+=4){
   const a=data[i+1];
   data[i+3]=a<=16?0:Math.min(255,(a-16)*1.13);
   data[i]=data[i+1]=data[i+2]=255
  }
  ctx.putImageData(buffer,0,0);
  target.classList.add('ink-ready')
 };
 function paint(){
  request=0;
  if(document.hidden||blocked()||video.paused)return;
  if(video.readyState>=2&&last!==video.currentTime){last=video.currentTime;draw(video);ready=true}
  if(canWatch)request=video.requestVideoFrameCallback(paint);
  else request=requestAnimationFrame(paint)
 }
 function update(){
  if(document.hidden||blocked()){
   video.pause();
   if(request){if(canWatch)video.cancelVideoFrameCallback(request);else cancelAnimationFrame(request);request=0}
   if(blocked()&&poster.naturalWidth)draw(poster);
  }else if(video.paused){video.play().catch(()=>{if(poster.naturalWidth)draw(poster)})}
  else if(!request)paint()
 }
 poster.onload=()=>{if(!ready)draw(poster)}; poster.src='/mark.webp';
 video.addEventListener('playing',()=>{if(!request)paint()});
 document.addEventListener('visibilitychange',update);
 noMotion.addEventListener('change',update);
 // Let the smoke in the original footage rise faster on approach.
 const link=video.parentElement;
 let settle=0;
 function reset(){clearTimeout(settle);video.playbackRate=1}
 function lift(e){
  if(e.pointerType==='touch'||blocked()||document.hidden)return;
  update();
  clearTimeout(settle);
  video.playbackRate=1.95;
  settle=setTimeout(reset,630)
 }
 link.addEventListener('pointerenter',lift);
 link.addEventListener('pointerleave',reset);
 link.addEventListener('focus',e=>{if(link.matches(':focus-visible'))lift(e)});
 link.addEventListener('blur',reset);
 update()
}
