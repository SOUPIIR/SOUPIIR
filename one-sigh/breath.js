'use strict';
// Breath detection uses only short-lived energy estimates. No recording, speech
// recognition, outbound data or microphone connection to the audio output.
function detector(){
 let floor=.002,held=0,peak=0,total=0,low=0,last=null,baseline=[],age=0,latched=false,quiet=0;
 function step(ms,rms,spread){
  const dt=last===null?16:Math.min(48,Math.max(1,ms-last));last=ms;age+=dt;
  if(age<260){
   if(rms>0)baseline.push(rms);
   const sorted=baseline.slice().sort((a,b)=>a-b);
   floor=Math.max(.00042,Math.min(.013,sorted[Math.floor(sorted.length*.23)]||.0015));
   return {level:0,ready:false,trigger:false}
  }
  const threshold=Math.max(.0014,floor*2.03);
  const energy=Math.max(0,rms-floor);
  const level=clamp(Math.log1p(energy/Math.max(.0028,floor*1.25))/2.85);
  const high=rms>threshold&&spread>.045;
  // A continuous exhale has a single leading edge. Wait for a real pause
  // below a lower threshold before another sound can turn the page.
  if(latched){
   quiet=rms<Math.max(.00112,1.66*floor)||spread<.04?quiet+dt:0;
   if(quiet>=300){latched=false;quiet=held=peak=total=low=0}
   return {level,ready:true,trigger:false,power:level}
  }
  if(high){
   held+=dt;peak=Math.max(peak,level);total+=level*dt;low=0
  }else{
   low+=dt;
   if(low>82){held=0;peak=0;total=0}
   if(!held)floor=Math.max(.00038,floor+(Math.min(rms,.035)-floor)*dt*.00068)
  }
  const power=clamp(.65*peak+.35*total/Math.max(1,held));
  if(held>=185)latched=true;
  return {level,ready:true,trigger:latched,power}
 }
 return step
}
function microphone({state,meter,fire}){
 let session=0,stream=null,source=null,monitor=null,output=null,peak=0,sampling=0,timer=0,current='off';
 const set=(s,reason='')=>{current=s;state(s,reason)};
 function stopTracks(s){if(s)for(const track of s.getTracks())track.stop()}
 function close(reason=''){
  ++session;clearInterval(sampling);clearTimeout(timer);
  if(source)try{source.disconnect()}catch{}
  if(monitor)try{monitor.disconnect()}catch{}
  if(output)try{output.disconnect()}catch{}
  stopTracks(stream);stream=source=monitor=output=null;
  meter(0);set('off',reason)
 }
 async function listen(context){
  if(current!=='off'){close();return}
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!context){close('unsupported');return}
  const policy=document.featurePolicy||document.permissionsPolicy;
  if(policy?.allowsFeature&&(!policy.features||policy.features().includes('microphone'))&&!policy.allowsFeature('microphone')){close('blocked');return}
  peak=0;
  const id=++session;set('request');
  const end=why=>{if(id===session)close(why)};
  timer=setTimeout(()=>end('noanswer'),24000);
  try{
   let next;
   try{
    next=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:{ideal:true},autoGainControl:{ideal:false},noiseSuppression:{ideal:false},channelCount:{ideal:1}}})
   }catch(e){
    if(id!==session||document.hidden||!['TypeError','OverconstrainedError'].includes(e.name))throw e;
    next=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   }
   if(id!==session||document.hidden){stopTracks(next);end('');return}
   stream=next;
   for(const tr of stream.getAudioTracks())tr.onended=()=>end('busy');
   clearTimeout(timer);
   function keepOpen(){
    clearTimeout(timer);
    timer=setTimeout(()=>end(peak>.000015?'idle':'silent'),120000)
   }
   keepOpen();
   if(context.state!=='running')await context.resume();
   if(id!==session)return;
   source=context.createMediaStreamSource(stream);monitor=context.createAnalyser();
   monitor.fftSize=1024;monitor.smoothingTimeConstant=.18;
   source.connect(monitor);
   // A silent sink keeps WebKit's analysis graph running. No sidetone.
   if(context.createGain){output=context.createGain();output.gain.value=0;monitor.connect(output);output.connect(context.destination)}
   const level=new Float32Array(monitor.fftSize),spectrum=new Float32Array(monitor.frequencyBinCount),measure=detector();
   set('prep');
   function poll(now){
    if(id!==session)return;
    try{
     monitor.getFloatTimeDomainData(level);monitor.getFloatFrequencyData(spectrum);
     let sum=0,dc=0,count=0,lo=0,hi=0;
     for(let v of level){sum+=v*v;dc+=v}
     const rms=Math.sqrt(Math.max(0,sum/level.length-(dc/level.length)**2));
     peak=Math.max(peak,rms);
     const freq=context.sampleRate/monitor.fftSize;
     for(let i=2;i<spectrum.length&&i*freq<4900;i++){
      if(spectrum[i]>-88)count++;
      if(i*freq<650){if(spectrum[i]>-77)lo++}else if(spectrum[i]>-85)hi++
     }
     const spread=Math.max(count/Math.floor(4900/freq),Math.min(1,(lo*2+hi)/100));
     const v=measure(now,rms,spread);
     if(v.ready&&current==='prep')set('listening');
     meter(v.ready?Math.max(v.level,Math.min(.25, rms*12)):0);
     if(v.trigger&&fire(v.power)!==false)keepOpen()

    }catch{end('unavailable')}
   }
   // Detection must remain independent of graphics and the display refresh rate.
   sampling=setInterval(()=>poll(performance.now()),20)
  }catch(e){end(({NotAllowedError:'denied',SecurityError:'blocked',NotFoundError:'missing',NotReadableError:'busy',AbortError:'busy'})[e.name]||'unavailable')}
 }
 return {listen,close,get active(){return current!=='off'},get requesting(){return current==='request'}}
}
function score(){
 const files=['','1','2','3','4'].map(id=>'media/sigh'+id+'.mp3?v=9');
 let context=null,muted=false,buffers=[],channel=null,gain=null,ticket=0,startedAt=0;
 const spare=document.querySelector('#air');
 // Load local playback assets separately from the input path.
 const bytes=[];
 function warm(i){
  if(i>=files.length||muted)return;
  if(!bytes[i])bytes[i]=fetch(files[i],{credentials:'same-origin'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  if(context&&!buffers[i])buffers[i]=bytes[i].then(b=>b&&context.decodeAudioData(b)).catch(()=>null)
 }
 warm(0);
 function enable(){
  if(!context){
   try{
    const C=window.AudioContext||window.webkitAudioContext;
    context=new C();
    gain=context.createGain();gain.connect(context.destination);gain.gain.value=muted?0:1;
    for(let i=0;i<bytes.length;i++)if(bytes[i])warm(i)
   }catch{return null}
  }
  if(context.state!=='running')context.resume().catch(()=>{});
  return context
 }
 function hush(){
  ticket++;spare.pause();
  if(channel){try{channel.stop()}catch{}channel.disconnect();channel=null}
 }
 function sound(which,power,actual=false){
  hush();const token=ticket;
  if(muted)return;const audio=enable();startedAt=performance.now();warm(which);
  function fallback(){
   if(token!==ticket||muted)return;
   spare.src=files[which];spare.volume=actual?.38:1;spare.play().catch(()=>{})
  }
  if(!audio){fallback();return}
  buffers[which].then(buffer=>{
   if(token!==ticket)return;
   if(!buffer){fallback();return}
   const offset=(performance.now()-startedAt)/1000;
   if(offset>=buffer.duration)return;
   channel=audio.createBufferSource();channel.buffer=buffer;
   channel.playbackRate.value=which===4?1:.965+power*.07;
   const mix=audio.createGain();mix.connect(gain);channel.connect(mix);
   mix.gain.value=actual?.24:1;
   if(actual)mix.gain.linearRampToValueAtTime(.48,audio.currentTime+.72);
   channel.onended=()=>mix.disconnect();
   channel.start(0,offset)
  }).catch(fallback)
 }
 function toggle(){
  muted=!muted;spare.muted=muted;if(gain)gain.gain.value=muted?0:1;return !muted
 }
 return {enable,hush,sound,toggle,warm}
}
