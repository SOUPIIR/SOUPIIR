'use strict';
// Each take has one continuous negative. All positions are inclusive frame
// numbers in that negative. The two ranges on either side of the change
// are playable cycles. Only the middle is ever traversed just once.
// rest start/end, pressure limit, sound cue, wish, second loop in/out,
// rest speed, transition speed, second loop speed, initial pose.
const cuts=[
 [21,44,55,46,74,83,104,17,24,16,24],
 [ 0,26,38,29,58,103,129,24,25,24,26],
 [10,33,45,36,55,72,105,19,24,22,12],
 [ 9,38,53,39,88,87,99,22,24,17,12],
 [ 0,50,50,64,109,152,204,27,27,30, 0],
 [ 1,16,26,15,49,58,96,15,24,24, 1],
 [ 1,15,24,14,69,76,103,16,24,21, 1],
 [14,34,48,31,72,80,105,18,24,21,17],
 [ 2,14,19, 3,35,57,80,14,24,22, 3],
 [ 1,30,46,33,88,90,110,23,24,18,25]
];

// The clips are single-track AVC with front-loaded metadata, no B frames.
// Use their sample tables to decode straight to a short monochrome filmstrip.
// Decode once, retain only luma, release every hardware-backed frame at once.
async function unpackFilm(bytes,frames,signal,attach){
 const data=new Uint8Array(bytes),dv=new DataView(bytes);
 function box(tag,start=0){
  const k=[...tag].map(s=>s.charCodeAt(0));
  for(let i=start+4;i<data.length-4;i++){
   if(data[i]===k[0]&&data[i+1]===k[1]&&data[i+2]===k[2]&&data[i+3]===k[3]){
    const len=dv.getUint32(i-4);
    if(len>=8&&i-4+len<=data.length)return i+4
   }
  }
  throw Error('Missing media data')
 }
 const avc=box('avcC'),sizes=box('stsz'),n=dv.getUint32(sizes+8),keys=box('stss');
 const offset=box('mdat'),key=new Set();
 const description=data.subarray(avc,avc+dv.getUint32(avc-8)-8);
 if(n<50||n>250||dv.getUint32(sizes+4)!==0)throw Error('Unexpected track');
 for(let i=0;i<dv.getUint32(keys+4);i++)key.add(dv.getUint32(keys+8+i*4)-1);
 const codec='avc1.'+[...description.slice(1,4)].map(b=>b.toString(16).padStart(2,'0')).join('');
 let failure,readback;
 const copying=new Set();
 const decoder=new VideoDecoder({
  error:e=>{failure=e},
  output:f=>{
   if(signal.aborted){f.close();return}
   const idx=Math.round(f.timestamp/41667);
   const p=(async()=>{
    try{
     const w=f.visibleRect.width,h=f.visibleRect.height;
     if(!['I420','NV12','I422','I444'].includes(f.format)){
      if(!readback){
       const c=document.createElement('canvas');c.width=w;c.height=h;
       readback=c.getContext('2d',{alpha:false,willReadFrequently:true})
      }
      readback.drawImage(f,0,0,w,h);
      const rgba=readback.getImageData(0,0,w,h).data,mono=new Uint8Array(w*h);
      for(let j=0;j<mono.length;j++)mono[j]=rgba[4*j+1];
      frames[idx]=mono;
      if(!idx)attach(w,h,true);
      return
     }
     const tmp=new Uint8Array(f.allocationSize()),[y]=await f.copyTo(tmp);
     if(signal.aborted)return;
     const plane=new Uint8Array(w*h);
     if(y.stride===w)plane.set(tmp.subarray(y.offset,y.offset+w*h));
     else for(let j=0;j<h;j++)plane.set(tmp.subarray(y.offset+j*y.stride,y.offset+j*y.stride+w),w*j);
     frames[idx]=plane;
     if(!idx)attach(w,h,!!f.colorSpace?.fullRange)
    }catch(e){failure=e}finally{f.close()}
   })();
   copying.add(p);p.finally(()=>copying.delete(p))
  }
 });
 const close=()=>{if(decoder.state!=='closed')decoder.close()};
 signal.addEventListener('abort',close,{once:true});
 try{
  decoder.configure({codec,description});
  let pos=offset;
  for(let i=0;i<n&&!signal.aborted;i++){
   if(failure)throw failure;
   const size=dv.getUint32(sizes+12+4*i);
   decoder.decode(new EncodedVideoChunk({type:key.has(i)?'key':'delta',timestamp:i*41667,data:data.subarray(pos,pos+size)}));
   pos+=size;
   if(key.has(i+1)||i===n-1){
    await decoder.flush();await Promise.all(copying);
    if(failure)throw failure;
   }
  }
 }finally{signal.removeEventListener('abort',close);close()}
}

// A seekable native decoder covers browsers without an accessible luma
// plane. While it catches up the last painted frame stays on the canvas.
function motionTrack(index,url,onCue,onWish,onRound,onError){
 const [a,b,limit,cue,reveal,lo,hi,speed,rate,tail,opening]=cuts[index];
 const horse=index===4,road=index===8;
 const signaler=new AbortController(),signal=signaler.signal;
 let frames=[],surface,pixels,colors,ctx,buf,video,objectURL,failed=false;
 let running=false,started=false,raf=0,stamp=0,rendered=-1,pos=opening,force=0,phase=0,dir=1;
 let released=false,sounded=false,crowned=false,settled=false,arrived=false,rounds=0,secondTime=0;
 const setUp=(w,h,full)=>{
  surface=document.createElement('canvas');surface.width=w;surface.height=h;
  ctx=surface.getContext('2d',{alpha:false});
  buf=ctx.createImageData(w,h);pixels=new Uint32Array(buf.data.buffer);
  colors=Uint32Array.from({length:256},(_,i)=>{
   const y=full?i:Math.min(255,Math.max(0,Math.round((i-16)*255/219)));
   return 0xff000000|y*65793
  })
 };
 function show(i){
  if(i===rendered)return;
  if(video){
   if(video.seeking||video.readyState<1)return;
   rendered=i;
   video.currentTime=(i+.35)/24;return
  }
  const f=frames[i];if(!f||!pixels)return;
  for(let k=0;k<f.length;k++)pixels[k]=colors[f[k]];
  ctx.putImageData(buf,0,0);framing.show(surface);rendered=i
 }
 function fallback(src){
  if(signal.aborted)return;
  frames.length=0;rendered=-1;
  video=document.createElement('video');inline(video);
  video.muted=video.defaultMuted=true;video.preload='auto';
  video.onloadedmetadata=()=>{if(!signal.aborted){started=true;show(Math.round(pos))}};
  video.onseeked=()=>{if(!signal.aborted&&video.readyState>=2)framing.show(video)};
  video.onerror=()=>{if(!signal.aborted){failed=true;if(released)onError()}};
  picture.append(video);video.src=src;video.load()
 }
 (async()=>{
  if(!window.VideoDecoder||!window.EncodedVideoChunk){fallback(url);return}
  let bytes;
  try{
   const r=await fetch(url,{signal,credentials:'same-origin'});
   if(!r.ok)throw Error('Media load');bytes=await r.arrayBuffer();
   if(signal.aborted)return;
   await unpackFilm(bytes,frames,signal,setUp);
   if(signal.aborted)return;
   if(!pixels||!frames[hi]||frames.slice(0,hi+1).filter(Boolean).length!==hi+1)throw Error('Incomplete strip');
   started=true;show(Math.round(pos))
  }catch{
   if(signal.aborted)return;
   if(bytes)objectURL=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
   fallback(objectURL||url)
  }
 })();
 const ease=t=>.5-.5*Math.cos(Math.PI*t);
 const startFraction=(opening-a)/(b-a);
 phase=horse?opening-a:Math.acos(1-2*startFraction)/Math.PI;
 function step(dt){
  if(!released){
   if(horse){
    phase=(phase+dt*speed*(1+1.23*force))%(b-a+1);
    pos=a+phase;return
   }
   phase=(phase+dt*speed*.79/(b-a)*(1+force*.44))%2;
   const natural=a+(b-a)*ease(phase);
   const target=natural+(limit-natural)*Math.min(1,force*1.12);
   const max=dt*(target>pos?43:32);
   pos+=Math.max(-max,Math.min(max,target-pos));return
  }
  if(!arrived){
   // Match the gallop at the next footfall. Other scenes can break out
   // of the current held pose on any frame, even mid-breath.
   const run=pos<cue?Math.min(45,rate+(cue-pos)*1.3):rate;
   pos+=dt*run;
   if(!sounded&&pos>=cue){sounded=true;onCue(Math.max(0,(pos-cue)/rate))}
   if(!crowned&&pos>=reveal){crowned=true;onWish()}
   if(pos>=lo&&crowned){
    arrived=true;phase=0;secondTime=0;
    // Once through, retain only the second loop.
    frames.fill(null,0,lo)
   }
   return
  }
  secondTime+=dt;
  if(horse||road){
   pos+=dt*tail;
   if(pos>=hi+1){pos=lo+(pos-hi-1);rounds++}
  }else{
   // Taper only at each turn of a held portrait. Never replay the reveal.
   const span=hi-lo;
   const edge=Math.min(pos-lo,hi-pos);
   const v=tail*(.62+.38*Math.min(1,Math.max(0,edge)/3));
   pos+=dir*dt*v;
   if(pos>=hi){pos=2*hi-pos;dir=-1}
   if(pos<=lo&&dir===-1){pos=2*lo-pos;dir=1;rounds++}
  }
  if(secondTime>2.45&&rounds>0&&!settled){settled=true;onRound()}
 }
 function animate(now){
  if(!running||signal.aborted)return;
  const dt=Math.max(0,Math.min(.075,stamp?(now-stamp)*.001:0));stamp=now;
  if(started&&(released||!reduced.matches)){
   step(dt);show(Math.min(released?hi:horse?b:limit,Math.round(pos)))
  }
  if(running)raf=requestAnimationFrame(animate)
 }
 function resume(){if(running||signal.aborted)return;stamp=0;running=true;raf=requestAnimationFrame(animate)}
 function pause(){running=false;cancelAnimationFrame(raf)}
 function stop(){
  pause();signaler.abort();frames.length=0;
  if(video){video.onloadedmetadata=video.onseeked=video.onerror=null;video.removeAttribute('src');video.load();video.remove()}
  if(objectURL)URL.revokeObjectURL(objectURL);
  pixels=buf=ctx=surface=null
 }
 return {resume,pause,stop,pressure:v=>{force=v},release(){released=true;resume();if(failed)onError()},
 get ready(){return started},get position(){return rendered},get rounds(){return rounds},get native(){return !!video}}
}
