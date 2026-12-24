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
 let veto=0,previous=-1000,humBin=-1,humSince=0,fanUntil=0,windUntil=0;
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
  // Air close to a phone can be highly bass-heavy. A single loud
  // pitch bin cannot qualify, nor can a stable hum in the same bin.
  const windy=rumble>full*.78&&topBin*hzPerBin<192&&ms-humSince<105;
  if(windy&&top<rumble*.51&&(ms>=veto||top<rumble*.32))windUntil=ms+95;
  if(windy&&ms<=windUntil&&top<rumble*.64)return 'gust';
  // A steady low fan may briefly lose its dominant bin under a breath.
  // Never count the tone itself or a narrow band of voiced harmonics.
  if(ms-humSince>320&&topBin*hzPerBin<200&&top>full*.25)fanUntil=ms+550;
  if(ms<fanUntil&&mid>.055*full&&midPeak<.115*mid&&treble<3*bass)return 'overHum';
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
 const minimum=.000018;
 let floor=minimum,age=0,last=null,ready=false,waiting=false,quiet=0;
 let area=0,rise=0,peak=0,held=0,down=0,gust=0,hum=0,lost=0,air=0,dip=0;
 const levels=[];
 function clear(){area=rise=peak=held=down=gust=hum=lost=air=dip=0}
 function rearm(){clear();waiting=false;quiet=0;last=null}
 function roomLevel(){
  const sorted=levels.slice().sort((a,b)=>a-b);
  return Math.max(minimum,sorted[Math.floor(sorted.length*.65)]||0)
 }
 function step(ms,rms,spread,allowed=true){
  const dt=last===null?16:Math.min(36,Math.max(1,ms-last));last=ms;age+=dt;
  const idle={level:0,ready,trigger:false};
  // Arm as soon as the room settles. A long fixed calibration can swallow
  // the first breath, especially when permission was already granted.
  if(!ready){
   levels.push(rms);if(levels.length>11)levels.shift();
   if(age<155)return idle;
   const recent=levels.slice(-4);
   const now=Math.max(minimum,recent.reduce((a,b)=>a+b,0)/recent.length);
   const ambient=roomLevel();
   if(age<470&&(now>1.17*ambient||now<.76*ambient||Math.max(...recent)>1.65*ambient))return idle;
   floor=Math.max(ambient,now);ready=true;
   return {...idle,ready:true}
  }
  const broad=spread>(allowed==='gust' ? .014 : rms<.0022 ? .022 : .046);
  const gate=Math.max(.000036,floor+Math.max(.000012,floor*(allowed==='overHum' ? .115 : .185)));
  const high=allowed&&broad&&rms>=gate;
  // Show the movement early. For a brief puff keep a stronger gate.
  const release=Math.max(.000225,floor+Math.max(.000132,floor*(allowed==='overHum' ? .32 : .47)));
  const level=allowed&&broad&&rms>=gate ?
    clamp(.14+.86*Math.sqrt(clamp((rms-gate)/(release-gate)))):0;
  if(waiting){
   quiet=rms<gate?quiet+dt:0;
   if(quiet>=160)rearm();
   return {...idle,level}
  }
  if(!rise&&!high){
   levels.push(rms);if(levels.length>11)levels.shift();
   floor=Math.max(minimum,floor+(roomLevel()-floor)*dt*.006);
   return {...idle,level}
  }
  if(high){
   if(!rise)rise=ms;
   held+=dt;lost=0;area+=dt*Math.max(0,rms-floor);
   if(rms>Math.max(.000044,floor*1.23,floor+.000017))air+=dt;
   if(allowed==='gust')gust+=dt;
   if(allowed==='overHum')hum+=dt;
   peak=Math.max(peak,rms)
  }else lost+=dt;
  // A nearby puff sometimes turns tonal as the capsule saturates. Allow
  // a short tail only after sufficient turbulent air, never on a vowel alone.
  const windTail=gust>=96&&held>=176&&peak>Math.max(.0008,floor*3)&&lost<=165;
  if(!allowed&&rms>gate&&!windTail&&!(gust>=48&&rms<peak*.73)){
   // A brief periodic window in a sustained breath may be wind across
   // the capsule. Longer periodic runs must still cancel the candidate.
   if((gust>=36&&lost<=32||held>=160&&air>=120&&lost<=50)&&rms>floor*1.52)return idle;
   clear();return idle
  }
  // A breath swells and recedes. A gain jump, even a large one, does
  // not qualify just because the signal has crossed an absolute level.
  const excess=Math.max(.000012,peak-floor);
  const gusty=gust>=38,overHum=hum>=50;
  // A soft exhalation must persist, clear the room floor and recede.
  // Keep the short transient and voice checks independent of this path.
  const sustained=held>=195&&air>=114&&peak>=Math.max(.000056,floor+.000032,floor*(gusty?1.52:overHum?1.38:floor>.00065?1.42:1.56));
  const enough=sustained||peak>=Math.max(release,floor*(gusty?1.82:overHum?1.39:floor>.00065?1.51:1.72));
  // Count energy relative to the peak. A tap followed by a quiet echo
  // can stay above the noise gate without carrying a breath's energy.
  const duration=gusty||overHum||peak>.008?132:112;
  const falling=rms<floor+excess*.65&&rms<peak*.88;
  down=falling?down+dt:0;
  const returned=rms<Math.max(.000032,floor+excess*.49);
  const closeGust=gust>=55&&(allowed||windTail)&&peak>=2.6*floor&&rms<.8*peak;
  dip=rms<floor+excess*.77&&rms<peak*.87?dip+dt:0;
  if(enough&&held>=duration&&area>=excess*94&&(closeGust||(down>=32&&returned)||down>=54||(sustained&&dip>=72))){
   waiting=true;quiet=0;
   return {level:1,ready:true,trigger:true,power:clamp(excess/Math.max(.0001,floor))}
  }
  if((lost>62&&!windTail)||ms-rise>1840){
   const hint=held>87&&!enough&&peak>Math.max(.000075,1.35*floor);
   if(ms-rise>1840){
    // A sustained change belongs to the room, never to the next scene.
    floor=Math.max(floor,rms);levels.fill(floor)
   }
   clear();return {...idle,level,hint}
  }
  return {...idle,level}
 }
 step.rearm=rearm;
 return step
}
function microphone({state,meter,fire,nudge,devices,signal,canListen}){
 let session=0,stream=null,source=null,monitor=null,history=null,output=null,sampling=0,timer=0,current='off';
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
  if(typeof policy?.allowsFeature==='function'){
   try{
    if((!policy.features||policy.features().includes('microphone'))&&!policy.allowsFeature('microphone')){
     stopTracks(provided);close('blocked');return
    }
   }catch{/* Partial policy API. Let the browser decide on getUserMedia. */}
  }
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
   if(!stream.getAudioTracks().some(track=>track.readyState!=='ended')){end('disconnected');return}
   for(const tr of stream.getAudioTracks())tr.onended=()=>end('disconnected');
   clearTimeout(timer);
   if(devices&&navigator.mediaDevices.enumerateDevices){
    const mic=stream.getAudioTracks()[0];
    let update=0;
    refresh=()=>{
     const rev=++update;
     Promise.resolve().then(()=>navigator.mediaDevices.enumerateDevices()).then(items=>{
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
   if(context.state!=='running'){
    timer=setTimeout(()=>end('suspended'),4500);
    await context.resume();
    if(id!==session)return;
    clearTimeout(timer)
   }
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
   // A gated headset may send non-zero dither with no usable input.
   // Keep it open for recovery and offer the other microphones explicitly.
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
     if(canListen&&!canListen()){lastAudio=now;return}
     monitor.getFloatTimeDomainData(level);monitor.getFloatFrequencyData(spectrum);
     let sum=0,dc=0,count=0,lo=0,hi=0;
     for(let v of level){sum+=v*v;dc+=v}
     const rms=Math.sqrt(Math.max(0,sum/level.length-(dc/level.length)**2));
     const freq=context.sampleRate/monitor.fftSize;
     // Keep the spectrum usable on quiet inputs. Do not amplify the audio.
     const lift=rms<.00085?Math.min(24,20*Math.log10(.00085/Math.max(.000035,rms))):0;
     for(let i=2;i<spectrum.length&&i*freq<4900;i++){
      if(spectrum[i]+lift>-93)count++;
      if(i*freq<650){if(spectrum[i]+lift>-77)lo++}else if(spectrum[i]+lift>-89)hi++
     }
     const spread=Math.max(count/Math.floor(4900/freq),Math.min(1,(lo*2+hi)*freq/4700));
     let hit=null,hint=false,travel=0;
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
       const step=measure(t,r,spread,r<.000034||allow(t,slice,spectrum));
       if(step.trigger)hit=step;travel=Math.max(travel,step.level);hint=hint||step.hint
      }
     }
     const v=measure(audioTime,rms,spread,rms<.000034||allow(audioTime,level,spectrum));
     if(v.trigger)hit=v;
     if(v.ready&&current==='prep')set('listening');
     // The level meter reports actual input even when the air filter rejects speech.
     const raw=clamp(Math.log2(1+Math.max(0,rms-.000018)/.00028)*.24);
     meter(v.ready?Math.max(travel,v.level):0,Math.max(raw,v.ready?v.level:0));
     if(rms>.000022){
      lastAudio=now;
      if(silent){silent=false;signal?.(true)}
     }else if(!silent&&now-lastAudio>2500){
      silent=true;signal?.(false)
     }
     if(!hit&&(v.hint||hint))nudge?.();
     if(hit){
      const accepted=fire(hit.power)!==false;
      if(!accepted&&id===session)rearm?.()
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
