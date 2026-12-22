'use strict';
// Brief local measurements of spectrum and periodicity. No recording, speech
// recognition, outbound data or microphone connection to the audio output.
// Voiced syllables repeat with the pitch of the voice. Look for that pattern
// in the current window only. Decimate to about 8 kHz, reducing low-frequency bias.
// Exhaled air is irregular. Reject sustained high sibilants separately.
function airFilter(rate,size){
 const stride=Math.max(1,Math.round(rate/8000)),hz=rate/stride;
 const data=new Float32Array(Math.floor(size/stride)),n=data.length;
 const lo=Math.ceil(hz/420),hi=Math.min(Math.floor(hz/68),Math.floor(n/2));
 // A single irregular attack is common at the start of a short breath.
 // A run of voiced or sibilant frames warrants the longer hold.
 let veto=0,previous=-1000,humBin=-1,humSince=0;
 function reject(ms,hold){
  veto=Math.max(veto,ms+(ms-previous<65?hold+75:30));previous=ms;return false
 }
 return function allow(ms,samples,spectrum){
  const hzPerBin=rate/size;
  let bass=0,treble=0,low=0,top=0,topBin=0,rumble=0,mid=0,midPeak=0;
  for(let i=2;i<spectrum.length&&i*hzPerBin<9800;i++){
   const db=spectrum[i];if(db < -119)continue;
   const energy=10**(db*.1);
   if(i*hzPerBin<670)low+=energy;
   if(energy>top){top=energy;topBin=i}
   if(i*hzPerBin<260)rumble+=energy;
   if(i*hzPerBin>380&&i*hzPerBin<4400){mid+=energy;midPeak=Math.max(midPeak,energy)}
   if(i*hzPerBin<3000)bass+=energy;else treble+=energy
  }
  // A puff across a phone mic creates turbulent bass. It can resemble
  // a pitched vowel over 40 ms, but its energy spans several low bins.
  const full=bass+treble;
  if(topBin!==humBin||topBin*hzPerBin>200||top<full*.25){
   humSince=ms;humBin=topBin
  }
  if(rumble>full*.86&&top<rumble*.43&&topBin*hzPerBin<215&&ms>=veto)return 'gust';
  if(ms-humSince>320&&topBin*hzPerBin<200&&mid>.055*full&&midPeak<.095*mid)return 'overHum';
  const concentrated=low>.68*full;
  const periodicity=concentrated ? .385 : .51;
  if(treble>4*bass||top>(concentrated ? .29 : .46)*(bass+treble))return reject(ms,172);
  let prev=0,total=0;
  for(let i=0,k=0;i<n;i++){
   let x=0;
   for(let j=0;j<stride;j++)x+=samples[k++];
   const y=i?x-.94*prev:0;
   data[i]=y;prev=x;total+=y*y
  }
  let energy=2*total;
  for(let lag=1;lag<=hi&&total>1e-10;lag++){
   energy-=data[lag-1]**2+data[n-lag]**2;
   if(lag<lo)continue;
   let dot=0;
   for(let i=lag;i<n;i++)dot+=data[i]*data[i-lag];
   if(2*dot>periodicity*energy)return reject(ms,184);
  }
  return ms>=veto
 }
}
function detector(){
 const minFloor=.000018;
 let floor=minFloor,last=null,age=0,held=0,rest=0,quiet=0,peak=0,total=0;
 let waiting=false,soft=0,ease=1,calibrated=false;
 let cold=false,opened=0,firstLevel=0;
 const baseline=[];
 function reset(){held=rest=total=peak=soft=0}
 function rearm(){reset();waiting=false;quiet=0}
 function step(ms,rms,spread,allowed=true){
  const dt=last===null?16:Math.min(42,Math.max(1,ms-last));last=ms;age+=dt;
  // Do not absorb a first breath into the noise floor when a phone
  // supplies digital silence before the mic picks up any air.
  if(!calibrated){
   if(rms>.00001)baseline.push(rms);
   if(age<116)return {level:0,ready:false,trigger:false};
   baseline.sort((a,b)=>a-b);
   floor=Math.max(minFloor,Math.min(.07,baseline[Math.floor(baseline.length*.6)]||0));
   cold=baseline.length<2;calibrated=true;
   return {level:0,ready:true,trigger:false}
  }
  // A device can come online with a sudden, steady step to room tone.
  // Distinguish that step from a puff that swells or tails off.
  if(cold&&rms>.000032){
   if(!opened)opened=ms;
   const elapsed=ms-opened;
   if(elapsed>=28&&!firstLevel)firstLevel=rms;
   if(firstLevel&&(rms>firstLevel*1.36||rms<firstLevel*.72))cold=false;
   else if(elapsed>245){floor=rms;cold=false;reset()}
  }
  if(cold&&rms<.000015){opened=firstLevel=0;reset()}
  const gust=allowed==='gust',hum=allowed==='overHum';
  const margin=Math.max(.000012,floor*(gust ? .78 : hum ? .116 : .15))*ease;
  const gate=Math.max(.000042*ease,floor+margin);
  const energy=Math.max(0,rms-1.063*floor);
  const ratio=energy/Math.max(.000017,gate-1.063*floor);
  const broad=spread>(gust ? .014 : rms<.0022 ? .022 : .046);
  const level=allowed&&broad?clamp(.45*Math.log2(1+ratio)):0;
  const high=allowed&&rms>=gate&&broad;
  const calm=rms<Math.max(.000034,1.103*floor)||spread<.016;
  if(waiting){
   quiet=calm?quiet+dt:0;
   if(quiet>=160)rearm();
   return {level,ready:true,trigger:false}
  }
  // Recover quickly if a tap, headset change or speech raised the
  // startup estimate. Follow sustained room noise much more slowly.
  if(rms<floor)floor=Math.max(minFloor,floor+(rms-floor)*dt*.006);
  if(!allowed){
   rest+=dt;
   if(rest>29)reset();
   return {level:0,ready:true,trigger:false}
  }
  if(level>.10){soft+=dt;quiet=0}else quiet+=dt;
  let hint=false;
  if(high){
   held+=dt;peak=Math.max(peak,level);total+=level*dt;rest=0
  }else{
   rest+=dt;
   if(rest>35){held=0;total=peak=0}
   if(!held&&rms>=floor&&rms<floor*1.65)floor+=dt*.0017*(rms-floor);
   if(quiet>195&&soft){
    if(soft>70){hint=true;ease=Math.max(.87,ease*.94)}
    soft=0
   }
  }
  const power=clamp(.52*peak+.48*total/Math.max(1,held));
  // Keep the longer speech check for loud broadband attacks.
  const need=gust?57:hum?90:rms>.008?128:rms>.0032?104:60;
  if(!cold&&high&&held>=need){waiting=true;ease=Math.min(1,ease+.07);soft=quiet=0}
  return {level,ready:true,trigger:waiting,power,hint}
 }
 step.rearm=rearm;
 return step
}
function microphone({state,meter,fire,nudge,devices,signal,canListen}){
 let session=0,stream=null,source=null,monitor=null,history=null,output=null,peak=0,sampling=0,timer=0,current='off';
 let refresh=null,rearm=null;
 const set=(s,reason='')=>{current=s;state(s,reason)};
 function stopTracks(s){if(s)for(const track of s.getTracks())track.stop()}
 function close(reason=''){
  rearm=null;++session;clearInterval(sampling);clearTimeout(timer);
  if(refresh)navigator.mediaDevices?.removeEventListener?.('devicechange',refresh);
  refresh=null;
  if(stream)for(const track of stream.getTracks())track.onended=null;
  if(source)try{source.disconnect()}catch{}
  if(monitor)try{monitor.disconnect()}catch{}
  if(history)try{history.disconnect()}catch{}
  if(output)try{output.disconnect()}catch{}
  stopTracks(stream);stream=source=monitor=history=output=null;
  meter(0);set('off',reason)
 }
 async function listen(context,deviceId='',provided=null){
  if(current!=='off'){stopTracks(provided);return}
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!context){stopTracks(provided);close('unsupported');return}
  const policy=document.permissionsPolicy||document.featurePolicy;
  if(policy?.allowsFeature&&(!policy.features||policy.features().includes('microphone'))&&!policy.allowsFeature('microphone')){stopTracks(provided);close('blocked');return}
  peak=0;
  const id=++session;set('request');
  const end=why=>{if(id===session)close(why)};
  timer=setTimeout(()=>end('noanswer'),24000);
  try{
   let next=provided;
   const sourceChoice=deviceId?{deviceId:{exact:deviceId}}:{};
   // Speech cleanup can suppress the very air we want to measure.
   const audio={...sourceChoice,echoCancellation:{ideal:false},autoGainControl:{ideal:false},
    noiseSuppression:{ideal:false},voiceIsolation:{ideal:false},channelCount:{ideal:1}};
   if(!next)try{
    next=await navigator.mediaDevices.getUserMedia({video:false,audio})
   }catch(e){
    if(id!==session||document.hidden||!['TypeError','OverconstrainedError','NotReadableError','NotSupportedError','AbortError'].includes(e.name))throw e;
    next=await navigator.mediaDevices.getUserMedia({audio:deviceId?sourceChoice:true,video:false})
   }
   if(id!==session||document.hidden){stopTracks(next);end('');return}
   stream=next;
   for(const tr of stream.getAudioTracks())tr.onended=()=>end('disconnected');
   clearTimeout(timer);
   if(devices&&navigator.mediaDevices.enumerateDevices){
    const mic=stream.getAudioTracks()[0];
    let update=0;
    refresh=()=>{
     const rev=++update;
     navigator.mediaDevices.enumerateDevices().then(items=>{
      if(id!==session||rev!==update)return;
      const inputs=items.filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='communications');
      const settings=mic.getSettings?.()||{};
      const selected=settings.deviceId||deviceId;
      const group=settings.groupId||inputs.find(d=>d.deviceId===selected)?.groupId;
      const physical=inputs.filter(d=>d.deviceId!=='default');
      const active=physical.find(d=>d.deviceId===selected)||physical.find(d=>group&&group===d.groupId);
      devices(physical,active?.deviceId||'',active?.label||mic.label)
     }).catch(()=>{})
    };
    navigator.mediaDevices.addEventListener?.('devicechange',refresh);
    refresh()
   }
   function keepOpen(){
    clearTimeout(timer);
    timer=setTimeout(()=>end(peak>.000015?'idle':'silent'),120000)
   }
   if(context.state!=='running'){
    timer=setTimeout(()=>end('suspended'),4500);
    await context.resume();
    if(id!==session)return;
    clearTimeout(timer)
   }
   keepOpen();
   source=context.createMediaStreamSource(stream);monitor=context.createAnalyser();
   monitor.fftSize=2**Math.round(Math.log2(context.sampleRate*.043));monitor.smoothingTimeConstant=.18;
   // Keep a short, local analysis window. A slow canvas frame must not
   // turn a 300 ms breath into a single sample. No audio leaves the graph.
   history=context.createAnalyser();
   history.fftSize=Math.min(32768,monitor.fftSize*8);
   source.connect(history);history.connect(monitor);
   const recent=new Float32Array(history.fftSize);
   let lastSample=-1;
   // A silent sink keeps WebKit's analysis graph running. No sidetone.
   if(context.createGain){output=context.createGain();output.gain.value=0;monitor.connect(output);output.connect(context.destination)}
   const level=new Float32Array(monitor.fftSize),spectrum=new Float32Array(monitor.frequencyBinCount),measure=detector();
   let allow=airFilter(context.sampleRate,monitor.fftSize);
   let lastTick=performance.now(),resuming=false;
   const track=stream.getAudioTracks()[0];
   rearm=()=>{
    measure.rearm();lastSample=-1;lastTick=performance.now();
    allow=airFilter(context.sampleRate,monitor.fftSize);
    meter(0,0)
   };
   set('prep');
   let lastAudio=performance.now(),silent=false;
   function poll(now){
    if(id!==session)return;
    try{
     const audioTime=context.currentTime*1000;
     const gap=lastSample<0?0:audioTime-lastSample;
     // A permission sheet or audio route change can interrupt the clock
     // without ending the track. Never leave a frozen meter marked live.
     if(context.state!=='running'||(lastSample>=0&&gap<10)||track?.muted){
      if(now-lastTick>260&&!resuming&&context.state!=='closed'){
       resuming=true;context.resume().catch(()=>{})
      }
      if(now-lastTick>2200)end(track?.muted?'disconnected':'suspended');
      return
     }
     lastTick=now;lastSample=audioTime;resuming=false;
     // Keep the game armed without sampling the film's own sound effects.
     if(canListen&&!canListen())return;
     monitor.getFloatTimeDomainData(level);monitor.getFloatFrequencyData(spectrum);
     let sum=0,dc=0,count=0,lo=0,hi=0;
     for(let v of level){sum+=v*v;dc+=v}
     const rms=Math.sqrt(Math.max(0,sum/level.length-(dc/level.length)**2));
     peak=Math.max(peak,rms);
     const freq=context.sampleRate/monitor.fftSize;
     // Keep the spectrum usable on quiet inputs. Do not amplify the audio.
     const lift=rms<.00085?Math.min(24,20*Math.log10(.00085/Math.max(.000035,rms))):0;
     for(let i=2;i<spectrum.length&&i*freq<4900;i++){
      if(spectrum[i]+lift>-93)count++;
      if(i*freq<650){if(spectrum[i]+lift>-77)lo++}else if(spectrum[i]+lift>-89)hi++
     }
     const spread=Math.max(count/Math.floor(4900/freq),Math.min(1,(lo*2+hi)*freq/4700));
     let hit=null,hint=false;
     if(gap>39){
      const rate=context.sampleRate/1000;
      const back=Math.min(260,(recent.length-level.length)/rate,gap-14);
      history.getFloatTimeDomainData(recent);
      // Recheck the energy and pitch of each missed slice. The current
      // spectrum gates the whole group, so a pause cannot create a hit.
      for(let ms=Math.floor(back/20)*20;ms>0;ms-=20){
       const end=recent.length-Math.round(ms*rate);
       const slice=recent.subarray(end-level.length,end);
       let power=0,mean=0;
       for(let i=0;i<slice.length;i++){power+=slice[i]*slice[i];mean+=slice[i]}
       const r=Math.sqrt(Math.max(0,power/slice.length-(mean/slice.length)**2));
       const t=audioTime-ms;
       const step=measure(t,r,spread,r<.00006||allow(t,slice,spectrum));
       if(step.trigger)hit=step;hint=hint||step.hint
      }
     }
     const v=measure(audioTime,rms,spread,rms<.00006||allow(audioTime,level,spectrum));
     if(v.trigger)hit=v;
     if(v.ready&&current==='prep')set('listening');
     // The level meter reports actual input even when the air filter rejects speech.
     const raw=clamp(Math.log2(1+Math.max(0,rms-.000018)/.00028)*.24);
     meter(v.ready?v.level:0,Math.max(raw,v.ready?v.level:0));
     if(rms>.000022){
      lastAudio=now;
      if(silent){silent=false;signal?.(true)}
     }else if(!silent&&now-lastAudio>3500){
      silent=true;signal?.(false)
     }
     if(!hit&&(v.hint||hint))nudge?.();
     if(hit){
      const accepted=fire(hit.power)!==false;
      if(id===session){if(accepted)keepOpen();else rearm?.()}
     }

    }catch{end('unavailable')}
   }
   // Detection must remain independent of graphics and the display refresh rate.
   sampling=setInterval(()=>poll(performance.now()),20)
  }catch(e){end(({NotAllowedError:'denied',SecurityError:'blocked',NotFoundError:'missing',NotReadableError:'busy',AbortError:'busy'})[e.name]||'unavailable')}
 }
 return {listen,close,rearm:()=>rearm?.(),get active(){return current!=='off'},get requesting(){return current==='request'}}
}
function score(){
 // Two edits for each image, alternating on repeat. Preload only the next cut.
 const files=Array.from({length:18},(_,i)=>'media/sigh'+(i||'')+'.mp3?v=10');
 let context=null,muted=false,channel=null,gain=null,ticket=0;
 const spare=document.querySelector('#air');
 const cues=[[0,7],[1,8],[2,9],[3,10],[14,15],[4,11],[5,12],[16,17],[6,13]];
 const count=new Uint8Array(cues.length),bytes=[],buffers=[];
 const next=i=>cues[i][count[i]%2];
 function load(i){
  if(muted)return;
  if(!bytes[i])bytes[i]=fetch(files[i],{credentials:'same-origin'}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  if(context&&!buffers[i])buffers[i]=bytes[i].then(b=>b&&context.decodeAudioData(b)).catch(()=>null)
 }
 function warm(scene){load(next(scene))}
 warm(0);
 function enable(){
  if(!context||context.state==='closed'){
   try{
    const C=window.AudioContext||window.webkitAudioContext;
    context=new C();
    gain=context.createGain();gain.connect(context.destination);gain.gain.value=muted?0:1;
    bytes.forEach((v,i)=>{if(v)load(i)})
   }catch{return null}
  }
  if(context.state!=='running')context.resume().catch(()=>{});
  return context
 }
 function hush(){
  ticket++;spare.pause();
  if(channel){try{channel.stop()}catch{}channel.disconnect();channel=null}
 }
 function sound(which,power,actual=false,duration=4.1){
  hush();const token=ticket;
  if(muted)return;
  const i=next(which),audio=enable(),at=performance.now();
  const speed=.951+.091*power+.024*(Math.random()-.5);
  load(i);count[which]++;
  function fallback(){
   if(token!==ticket||muted)return;
   spare.src=files[i];spare.volume=actual?.38:1;spare.playbackRate=speed;spare.play().catch(()=>{})
  }
  if(!audio){fallback();return}
  buffers[i].then(buffer=>{
   if(token!==ticket)return;
   if(!buffer){bytes[i]=buffers[i]=null;fallback();return}
   const offset=(performance.now()-at)/1000*speed;
   if(offset>=buffer.duration)return;
   channel=audio.createBufferSource();channel.buffer=buffer;channel.playbackRate.value=speed;
   const mix=audio.createGain(),now=audio.currentTime;
   const pan=audio.createStereoPanner?.();
   if(pan){
    const from=(i%2?1:-1)*(.15+Math.random()*.25);
    pan.pan.setValueAtTime(from,now);pan.pan.linearRampToValueAtTime(-from,now+buffer.duration*.71);
    channel.connect(pan);pan.connect(mix)
   }else channel.connect(mix);
   mix.connect(gain);mix.gain.value=actual?.25:1;
   // Tail off into the cut so the first frame of the reel has clean sound.
   const remaining=duration-offset/speed;
   if(remaining<=0){mix.disconnect();pan?.disconnect();return}
   const fade=now+Math.max(0,remaining-.26);
   if(actual)mix.gain.linearRampToValueAtTime(.47,Math.min(fade,now+.68));
   mix.gain.setValueAtTime(actual?.47:1,fade);
   mix.gain.linearRampToValueAtTime(0,now+remaining);
   channel.onended=()=>{mix.disconnect();pan?.disconnect()};
   channel.start(0,offset)
  }).catch(fallback)
 }
 function toggle(){
  muted=!muted;spare.muted=muted;if(gain)gain.gain.value=muted?0:1;return !muted
 }
 return {enable,hush,sound,toggle,warm}
}
