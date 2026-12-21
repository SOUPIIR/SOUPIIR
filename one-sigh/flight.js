'use strict';
const paper='#f2f2f2', carbon='#111110';
const PI=Math.PI, TWOPI=PI*2, clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,q)=>a+(b-a)*q;
function randomSource(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function setType(canvas){
 const c=canvas(864,300),g=c.getContext('2d');
 for(let [i,d] of ['2','0','2','7'].entries()){
  g.setTransform(1,0,0,1,216*i+8,6);g.beginPath();
  if(d==='2'){
   g.moveTo(2,98);g.bezierCurveTo(2,32,38,0,103,0);g.bezierCurveTo(166,0,198,33,198,82);
   g.bezierCurveTo(198,132,174,157,129,196);g.lineTo(91,229);g.lineTo(198,229);g.lineTo(198,287);g.lineTo(2,287);g.lineTo(2,234);
   g.lineTo(100,141);g.bezierCurveTo(126,115,131,105,131,84);g.bezierCurveTo(131,66,119,54,102,54);
   g.bezierCurveTo(79,54,68,67,68,98);
  }else if(d==='0'){
   g.moveTo(0,141);g.bezierCurveTo(0,43,30,0,100,0);g.bezierCurveTo(170,0,200,43,200,141);g.bezierCurveTo(200,243,170,290,100,290);g.bezierCurveTo(30,290,0,243,0,141);
   g.moveTo(66,141);g.bezierCurveTo(66,216,74,236,100,236);g.bezierCurveTo(126,236,134,216,134,141);
   g.bezierCurveTo(134,71,126,54,100,54);g.bezierCurveTo(74,54,66,71,66,141);
  }else{
   g.moveTo(1,3);g.lineTo(199,3);g.lineTo(199,57);g.bezierCurveTo(147,131,116,205,111,287);g.lineTo(37,287);
   g.bezierCurveTo(45,206,75,136,127,63);g.lineTo(1,63);
  }
  g.closePath();g.fill('evenodd')
 }
 const a=g.getImageData(0,0,864,300).data,candidates=[],chosen=[],rng=randomSource(562);
 // Stratified sampling leaves even density inside each glyph without a regular grid.
 for(let y=0;y<300;y+=6)for(let x=0;x<864;x+=6){
   let u=x+6*rng(),v=y+6*rng();if(a[4*(Math.floor(u)+864*Math.floor(v))+3]>128)candidates.push([u,v])
 }
 for(let i=candidates.length-1;i>0;i--){let j=Math.floor((i+1)*rng());[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
 const bins=new Uint8Array(864*300);
 function possible(x,y,r){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r&&bins[x+i+864*(y+j)])return false;return true
 }
 for(let r=5;r>=0&&chosen.length<2027;r--){
  for(let t of candidates){
   if(chosen.length===2027)break;
   let x=Math.floor(t[0]),y=Math.floor(t[1]);
   if(possible(x,y,r)){bins[x+864*y]=1;chosen.push(t)}
  }
 }
 if(chosen.length!==2027)throw Error('Incomplete cast');return chosen
}
function layout(w,h){
 const upright=w/h<1.064, pad=Math.min(w*.045,h*.072), side=upright?Math.min(w*1.065,h*.612):Math.min(h*.798,w*.501);
 const cy=h*(upright?.452:.431);
 const unit=upright?Math.min(w*.883/432,h*.49/600):Math.min(w*.87/864,h*.485/300);
 return {upright,side,pad,cy,cx:w/2,unit}
}
function company(cover,sheet,canvas){
 const targets=setType(canvas);
 let plate=canvas(1080,1350),pg=plate.getContext('2d');
 pg.drawImage(cover,0,0);
 // Graduated optical matte for the edge of the white cyclorama.
 pg.globalCompositeOperation='destination-in';
 for(let [x,y,a,b] of [[48,0,0,0],[1032,0,1080,0],[0,204,0,0],[0,1210,0,1330]]){
  const grad=pg.createLinearGradient(x,y,a,b);grad.addColorStop(0,'black');grad.addColorStop(1,'transparent');pg.fillStyle=grad;pg.fillRect(0,0,1080,1350)
 }
 // Pre-filter a second atlas to keep bodies legible in the far field.
 let small=canvas(18*32,8*32),sg=small.getContext('2d');
 sg.imageSmoothingQuality='high';sg.drawImage(sheet,0,0,small.width,small.height);
 if(canvas.freeze){plate=canvas.freeze(plate);small=canvas.freeze(small)}
 let persons=[],near=[],direction=1,axis=1;
 function seed(seq,center){
  const rng=randomSource(590479+seq*1244);direction=seq%2?-1:1;
  axis=center<.5?-1:1;
  persons=targets.map(([x,y],i)=>{
    let a=rng()*TWOPI;
    return {i,x,y,r:.14+Math.pow(rng(),1.35),a,base:Math.floor(rng()*8),twist:(rng()-.5)*5,phase:TWOPI*rng(),s:.68+rng()*.78,depth:rng(),delay:rng(),tilt:rng()*TWOPI,omega:(rng()-.5)*2,dx:0,dy:0,vx:0,vy:0}
  }).sort((a,b)=>a.depth-b.depth);
  near=persons.slice(-48);
  for(let j=0;j<near.length;j++){
    const p=near[j];p.eta=.92+1.57*rng();p.theta=rng()*TWOPI;p.dist=.046+rng()*.25
  }
 }
 seed(0,.5);
 // Each successive breath starts from the actual position of the same ensemble.
 let palette=[small];
 for(const color of ['#f4f3ef','#3f1e53','#713998','#ab70c8','#e73521']){
   let layer=canvas(576,256),ink=layer.getContext('2d');
   ink.drawImage(sg.canvas,0,0);ink.globalCompositeOperation='source-in';ink.fillStyle=color;ink.fillRect(0,0,576,256);
   palette.push(canvas.freeze?canvas.freeze(layer):layer)
 }
 let batch=null,activeBatch=null,restUntil=.10+4*60/72;
 function useBatch(value){batch=value}
 let index=0,pressure=.52,lookX=0,lookY=0,lastBlink=-20,rotor=0,turn=0;
 let tickTime=0,skew=0,offset=0,focus=null,dragAt=null;
 function setForce(amount){pressure=clamp(amount)}
 function startScene(next,x=.5,power=.52,clock=0){
  if(next===0)seed(0,x);
  index=next;pressure=power;axis=x<.5?-1:1;
  for(let p of persons){
   p.oldx=p.displayX??.5;p.oldy=p.displayY??.45;p.oldsize=p.displaySize||.013;p.oldturn=p.displayAngle||0;
   p.oldtint=p.tint||0;p.oldalpha=p.opacity??1;p.dx=p.dy=p.vx=p.vy=0
  }
  lookX=lookY=rotor=turn=skew=offset=0;lastBlink=-20;focus=null;dragAt=null
 }
 function localTime(){
   let d=new Date();return (d.getHours()%12)*3600+d.getMinutes()*60+d.getSeconds()+d.getMilliseconds()/1000
 }
 function touch(x,y,active,clock,kind,ratio=1){
  const down=kind==='down';
  if(index===1&&active){
    let a=Math.atan2(y-.41,(x-.5)*ratio);
    if(!dragAt)dragAt={a};
    else{
     let delta=a-dragAt.a;
     if(delta>PI)delta-=TWOPI;if(delta<-PI)delta+=TWOPI;
     offset+=delta*3600/TWOPI;dragAt.a=a
    }
  }else if(!active)dragAt=null;
  if(index===2&&down)lastBlink=clock;
  focus={x,y,active,expires:clock+(active?1.18:.57)};
 }
 function releasePoint(){dragAt=null;if(focus)focus.active=false}
 const easeOut=x=>1-Math.pow(1-clamp(x),3);
 function stageSetup(w,h,clock,elapsed,dt,reduced,manualTime){
   const {upright,unit}=layout(w,h);
   const cx=w*.5,cy=h*(upright?.41:.391),scale=Math.min(w,h);
   const flow=clamp(dt*7.9);
   if(focus&&clock>focus.expires&&!dragAt)focus=null;
   const aim=focus&&clock<focus.expires;

   if(index===1){
    if(!dragAt)offset*=Math.exp(-dt*2.35);
    const acceleration=reduced?0:Math.pow(1-clamp((elapsed-.56)/2.88),3)*(pressure+1)*-12600;
    tickTime=(manualTime??localTime())+offset+acceleration
   }
   const radius=Math.min(w*.417,h*(upright?.244:.243)), span=Math.min(.457*w,.52*h);
   if(index===2){
    const x=aim?clamp(focus.x*1.35-.175)*2-1:.41*Math.sin(clock*.84)*Math.cos(.5*clock);
    const y=aim?clamp(focus.y*1.6-.166)*2-1:.26*Math.cos(clock*.96);
    lookX=mix(lookX,x,flow);lookY=mix(lookY,y,flow);
   }
   const auto=(elapsed+3.45)%4.95;
   const close=Math.min(Math.abs(auto-2.6),Math.abs(clock-lastBlink-.12));
   const blink=reduced?1:.035+.965*smooth(close/.175);
   if(index===3){
     if(!reduced){rotor+=dt*(1.72+pressure*.75);
      if(aim){turn=mix(turn,clamp(focus.x)*24,clamp(dt*19));skew=turn}
      else{turn=mix(turn,12-11.94*Math.cos(rotor),clamp(dt*7));skew=turn}
     }else skew=13;
   }
   return {upright,cx,cy,scale,radius,span,blink,unit}
 }
 function tableau(p,w,h,ctx,time,now,dt){
  const {upright,cx,cy,scale,radius,span,blink,unit}=ctx;
  let X=cx,Y=cy,angle=p.tilt+.41*Math.cos(p.phase+now*.76),size=radius*.067*p.s,opacity=1,tint=0;
  let k=p.i,norm=k/2027,f=p.phase,scatter=0
  if(index===1){
   // A mechanical face. The minute and hour hands are crowds moving at different speeds.
   let a=0,r=0,d=0;
   if(k<1080){
    let mark=Math.floor(k/18),major=mark%5===0;
    a=TWOPI*mark/60;
    d=(p.depth-.5)*(major?.057:.022);
    r=.993-p.delay*(major?.193:.069);
    angle=a+p.omega*.43;size=radius*(major?.096:.056)*p.s
   }else if(k<1590){
    a=tickTime*TWOPI/3600;r=(k-1080)/510*.773-.029;
    d=(p.delay-.5)*(.051-.013*r);angle=a+f;
    size=radius*.077*p.s;
   }else if(k<1917){
    a=tickTime*TWOPI/43200;r=(k-1590)/327*.57-.032;
    d=(p.delay-.5)*.084;angle=a+f;size=radius*.082*p.s;
   }else{
    a=tickTime*TWOPI/60;r=(k-1917)/110*1.11-.192;
    angle=a+p.omega*.27;size=radius*.048*p.s;
    tint=5;d=(p.delay-.5)*.012
   }
   X=cx+radius*(r*Math.sin(a)+d*Math.cos(a));Y=cy+radius*(-r*Math.cos(a)+d*Math.sin(a));
   scatter=radius*.008
  }else if(index===2){
   // A volume of radial fibres with a floating pupil, a corneal glint and two closing lids.
   const tilt=-.049, sx=lookX*.33,sy=lookY*.139;
   tint=1;let u,v;
   if(k<1000){
     const isTop=k<569,q=isTop?k/568:(k-569)/430;
     u=(q*2-1);const arch=1-u*u;
     const strength=isTop?.465:.378;
     const off=(p.delay-.42)*(isTop?.089:.046);
     v=((isTop?-1:1)*strength*blink+(.052*(1-blink)))*arch+off*(.4+.6*arch);
     angle=(isTop?1.05:-.83)*u+1.57+p.omega*.82;size=span*(isTop?.086:.06)*p.s;
     opacity=.76+.24*p.depth;
   }else{
     let a=f+.295*Math.cos(now*.51),r=.184+Math.pow(p.depth,.8)*.21;
     if(k>=1944){r=.041*Math.sqrt(p.depth);u=sx-.116+r*Math.cos(a);v=sy-.113+r*Math.sin(a);size=span*.043*p.s}
     else{
      u=sx+r*Math.cos(a);v=sy+r*Math.sin(a);
      size=span*(.07+.084*p.depth)*p.s;
      angle=a+PI/2+p.omega*.17;opacity=.62+.37*p.delay
     }
     let arch=Math.max(0,1-u*u);
     let top=(-.46*blink+.047*(1-blink))*arch,btm=(.38*blink+.047*(1-blink))*arch;
     opacity*=smooth((v-top+.025)/.056)*smooth((btm-v+.018)/.05)*smooth((blink-.09)/.3)
   }
   X=cx+span*(u-v*tilt);Y=cy+span*(v+u*tilt);scatter=.005*span;
  }else if(index===3){
   // Preserve the silhouette and original chromatic accents throughout a turn.
   const pose=Math.min(23,Math.floor(skew)),m=skew-pose,j=k*3,lo=moves[pose],hi=moves[pose+1];
   const s=Math.min(w*1.035,h*.548),body=342/288;
   X=cx+s*(mix(lo[j],hi[j],m)/255-.50)/body;
   Y=cy+s*(mix(lo[j+1],hi[j+1],m)/255-.53);
   let col=(m<.5?lo:hi)[j+2];tint=col===0?0:col+1;
   angle=f+skew*.063+now*p.omega*.25;
   size=s*(.028+p.depth*.019)*p.s;scatter=s*.0036
  }else{
   // A musical rest formed by the last pose. 800 bodies rule the staff.
   if(index===4){
    const sw=Math.min(.91*w,h*.99),sh=Math.min(.715*w,.459*h),staff=.30*sh;
    if(k<800){
     const n=k%160,b=Math.floor(k/160);
     const pull=smooth((time-.12-.15*b)/1.77),curve=(1-pull)*Math.sin(n*.071+b)*.082*sh;
     X=cx+sw*(n/159-.5);Y=cy+staff*(b-2)+curve+(p.delay-.5)*.0042*sh;
     size=sw*.0157*(.8+.31*p.s);angle=Math.PI/2+.24*p.omega;
     opacity=.62+.24*p.depth
    }else{
     const j=Math.floor((k-800)*2027/1227)*3,rest=moves[26];
     X=cx+sh*.35*(rest[j]/255-.5);
     Y=cy+sh*(rest[j+1]/255-.5);
     size=sh*(.043+.031*p.depth)*p.s;
     angle=f+.19*Math.sin(Math.min(2.6,now)+p.phase)
    }
    return {X,Y,angle,size,tint:0,opacity}
   }
   const brand=moves[25],j=k*3,full=Math.min(w*.861,h*1.18);
   X=cx+full*(brand[j]/255-.5);
   Y=cy+full*.389*(brand[j+1]/255-.5);
   size=full*(.016+p.depth*.009)*p.s;
   angle=f+.44*Math.sin(now+f);scatter=.0029*full
  }
  X+=scatter*Math.sin(f+now);Y+=scatter*Math.cos(f+now*.87);
  return {X,Y,angle,size,tint,opacity}
 }
 function transition(p,d,w,h,time,ctx){
  // No reset between cards. All exit vectors start at the last displayed position.
  let {X,Y,size,angle,tint,opacity}=d;
  const {cx,cy,scale,span,radius}=ctx;
  const sx=p.oldx*w,sy=p.oldy*h;
  let u=clamp((time-p.delay*.47)/2.64),mid=Math.sin(u*PI),q=smooth(u);
  if(u>=1)return d;
  const a=p.a,r=p.r,z=p.depth,prev=p.oldsize*scale;
  const strength=.76+pressure*.56;
  let dx,dy,rotate=0,sz=0 ;
  if(index===1){
   // Collapse the numerals into a horizontal spiral, then unwind each arm.
   let phi=Math.atan2(sy-cy,sx-cx)+TWOPI*(1.02+.56*z)*q*strength;
   let rad=radius*(.29+1.7*r)*(.77+.3*Math.cos(PI*2*q+z));
   dx=rad*Math.cos(phi);dy=rad*Math.sin(phi)*(.25+.68*q);
   rotate=phi;sz=scale*.068*p.s*(.16+1.45*z*z)
  }else if(index===2){
   // Iris passes the lens. One turn of the clock becomes a blink.
   let phi=Math.atan2(sy-cy,sx-cx)-2.4*q;
   let depth=1/(.064+Math.abs(q-.4-z*.18)*3.11);
   dx=span*.38*depth*r*Math.cos(phi)*strength;dy=span*.38*depth*r*Math.sin(phi)*strength;
   rotate=phi+.88;sz=scale*.025*p.s*depth;
  }else if(index===3){
   // Bring the iris edge-on, then spin it down into the dancing silhouette.
   let phi=7.8*q*strength+a+z*.86,b=(.49-z)*scale,c=Math.cos(phi);
   dx=scale*c*(.08+r*.54);dy=b+scale*.081*Math.sin(phi*2);rotate=phi;sz=scale*.047*p.s*(1+.69*Math.sin(phi))
  }else{
   if(index===4){
     const rank=p.i<800?p.i%160/160:p.depth;
     q=smooth((time-.34*rank-.15*p.delay)/2.06);mid=Math.sin(q*PI);
     const step=p.i<800?Math.floor(p.i/160)-2:Math.floor(p.a*5/TWOPI)-2;
     dx=(rank-.5)*Math.min(w,h*1.22)*1.16*strength;
     dy=step*.107*scale+Math.sin(4*PI*rank+q*PI*3)*.131*scale*(1-q);
     rotate=PI*.5+q*PI*.3;sz=scale*.033*p.s*(.65+z);
   }else{
   // Ink drawn from left to right with a long loose overshoot.
   const x=moves[25][p.i*3]/255;
   q=smooth((time-.5*x-.23*p.delay)/2.35);mid=Math.sin(q*PI);
   dx=scale*(2*x-1+.53*Math.cos(a+q*2.6))*strength;
   dy=scale*(.48*Math.sin(7*x+q*3.6)+.37*Math.cos(a)*p.r);
   rotate=3.4*q+p.tilt;sz=scale*.045*p.s*(.5+z)
  }
  }
  const v=mid*mid;
  X=mix(mix(sx,X,q),cx+dx,v);Y=mix(mix(sy,Y,q),cy+dy,v);
  let speed=((angle-p.oldturn+Math.PI*15)%TWOPI)-PI;
  angle=p.oldturn+q*speed+mid*rotate;
  size=mix(mix(prev,size,q),sz,v);
  opacity=mix(p.oldalpha,opacity,q);opacity=mix(opacity,.45+.55*z,mid);
  if(q<.5)tint=p.oldtint;
  if(index===2)tint=time>1.3?1:0;
  if(index===3)tint=time<1.27?1:tint===1?0:tint;
  if(index>=4&&q>.31)tint=0;
  return {X,Y,size,angle,tint,opacity}
 }
 function stamp(g,p,w,h,X,Y,size,angle,light,tint,now,time){
  p.displayX=X/w;p.displayY=Y/h;p.displaySize=size/Math.min(w,h);p.displayAngle=angle;p.tint=tint;p.opacity=light;
  if(size<.7||light<.01||X<-size||X>w+size||Y<-size||Y>h+size)return;

  const phase=110+p.phase*2.83+now*p.omega*.81+Math.min(5,time)*p.twist*2.25;
  const frame=(Math.floor(phase)%18+18)%18;
  if(activeBatch){activeBatch.put(X,Y,size,angle,frame,p.base,clamp(light),tint);return}
  const co=Math.cos(angle),si=Math.sin(angle);
  g.setTransform(co,si,-si,co,X,Y);
  const cell=size<41||tint?palette[tint]:sheet,n=cell.width/18;
  g.globalAlpha=clamp(light);g.drawImage(cell,n*frame,n*p.base,n,n,-size/2,-.55*size,size,size)
 }
 function playScene(g,w,h,clock,time,wind,dt,reduced,manualTime){
   const now=reduced?0:clock;
   const black=index===2&&time>1.30||index===3&&time<1.27;
   if(!activeBatch){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=black?'#101010':paper;g.fillRect(0,0,w,h)}
   const ctx=stageSetup(w,h,clock,time,dt,reduced,manualTime),scale=ctx.scale;
   for(let p of persons){
    let d=tableau(p,w,h,ctx,time,now,dt);
    if(time<3.16)d=transition(p,d,w,h,time,ctx);
    let {X,Y,size,angle,tint,opacity}=d;
    if(index===5&&time>2.65){
     const step=Math.min(2,60*dt);
     if(wind||Math.abs(p.dx)+Math.abs(p.dy)>.025){
      let dx=X+p.dx-(wind?.x??-1e4),dy=Y+p.dy-(wind?.y??-1e4),r=Math.hypot(dx,dy)+.01;
      let force=Math.max(0,1-r/(scale*.154*(wind?.force||1)))*scale*.005;
      p.vx+=(force*(dx+.3*dy)/r-.032*p.dx)*step;p.vy+=(force*(dy-.3*dx)/r-.032*p.dy)*step;
      p.vx*=Math.pow(.82,step);p.vy*=Math.pow(.82,step);p.dx+=p.vx*step;p.dy+=p.vy*step;
      X+=p.dx;Y+=p.dy;angle+=(p.dx+p.dy)*.035/ctx.unit
     }
    }
    stamp(g,p,w,h,X,Y,size,angle,opacity,tint,now,time)
   }
   g.globalAlpha=1;g.setTransform(1,0,0,1,0,0)
 }

 function shot(g,w,h,clock,flight=-1,wind=null,dt=.016,reduced=false,manualTime){
  if(index===4&&(flight>=restUntil||reduced))startScene(5,.5,pressure);
  if(index===5&&!reduced)flight-=restUntil;
  if(index===4&&flight>=2.60){clock=2.6;flight=2.6}
  activeBatch=batch&&(index>0||flight>=1.025)?batch:null;
  if(activeBatch)activeBatch.start(w,h,(index===2&&flight>1.3)||(index===3&&flight<1.27));
  const result=draw(g,w,h,clock,flight,wind,dt,reduced,manualTime);
  if(activeBatch)activeBatch.flush();
  return !!activeBatch
 }
 function draw(g,w,h,clock,flight,wind,dt,reduced,manualTime){
  if(index>0)return playScene(g,w,h,clock,flight,wind,dt,reduced,manualTime);
  const {upright,side,cy,cx,unit}=layout(w,h),t=flight,half=Math.min(h,w),now=reduced?0:clock;
  if(!activeBatch){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=paper;g.fillRect(0,0,w,h)}
  if(t<1.025){
   const breath=1+.026*Math.sin(now*1.48)+.018*Math.sin(Math.PI*smooth(t/.37));
   const v=clamp(t/.99),z0=side/1080*breath;
   const layers=t>.47&&!reduced?4:1;
   let sum=0;
   for(let j=0;j<layers;j++){
    let f=clamp(v-(j/(layers))*.024);
    let z=z0/Math.max(.0008,1-Math.pow(f,1.98));
    let dolly=smooth(f/.81),x=cx-mix(539,573,dolly)*z,y=mix(cy,h*.5,dolly)-mix(674,649,dolly)*z;
    if(z>Math.max(w,h)/22)continue;
    g.globalAlpha=1/(++sum);
    // Limit the source rectangle at close focus.
    const left=Math.max(0,Math.floor(-x/z)-1),top=Math.max(0,Math.floor(-y/z)-1),sw=Math.min(Math.ceil(w/z)+3,1080-left),sh=Math.min(Math.ceil(h/z)+3,1350-top);
    g.drawImage(plate,left,top,sw,sh,x+left*z,y+top*z,sw*z,sh*z)
   }
   g.globalAlpha=1;
   if(t<.89)return;
  }
  const time=reduced?5.4:t;
  const scale=Math.min(w,h*1.25),ramp=smooth((time-.89)/.46),entry=.007+Math.pow(ramp,2)*.993;
  const castY=h*(upright?.414:.398);
  const breeze=wind&&time>2.65?wind:null;
  const bigger=unit*68,dt1=Math.min(2.4,dt*60);


  const mult=clamp((time-.89)/.24);
  for(let p of persons){
   let tx,ty;
   if(upright){tx=cx+(p.x%432-216)*unit;ty=castY+(p.y+(p.x<432?-302:2))*unit}
   else{tx=cx+(p.x-432)*unit;ty=castY+(p.y-150)*unit}
   const finish=smooth((time-2.08-p.delay*1.19-p.depth*.33)/1.73),phase=p.phase;
   const alpha=(1-finish);
   let X=tx+unit*(2.45*Math.sin(phase+now*.98)+Math.cos(p.y*.025+now*.85)),
       Y=ty+unit*(2.18*Math.cos(phase+now*.87)+1.4*Math.sin(p.x*.027+now*.92));
   let size=unit*(16+5.7*p.depth)*p.s,angle=p.tilt+.245*Math.sin(now*1.25+phase),light=.957;
   if(alpha>0){
    // A tilted helical volume opens in depth before the camera pulls clear.
    let radius=p.r, wave=direction*((1.05+.5*pressure)*time+.55*Math.sin(time*.96));
    let theta=p.a+wave*(1.01-.39*radius)+.44*Math.cos(p.a*3+time*2.7)+p.twist*.155;
    const rx=radius*Math.cos(theta),ry=radius*Math.sin(theta);
    const depth=1/(1.595-p.depth*1.38+rx*.125);
    let focal=scale*entry*(.78+.44*pressure)*(.48+.115*Math.sin(2.99*time));
    let fx=cx+focal*depth*(rx+.23*Math.cos(5*ry+time*1.52)+.07*Math.sin(5.4*time));
    let fy=h*.5+focal*depth*(ry*(upright?1.09:.715)+.18*Math.sin(6*rx-time*1.22)+.22*rx*axis);
    let fs=entry*scale*.037*depth*p.s;
    if(p.eta){
     const depth=Math.max(.083,.11+Math.abs(time-p.eta)*1.61);
     const phi=p.theta+direction*(time-p.eta)*1.35;
     let span=entry*scale*(.79+.41*pressure)/depth;
     fx=cx+Math.cos(phi)*span*p.dist;fy=h*.5+Math.sin(phi)*span*p.dist;
     fs=span*.097*p.s
    }
    const arch=Math.sin(PI*finish)*.09*scale;
    X=mix(fx,X,finish)+arch*Math.sin(phase+time);
    Y=mix(fy,Y,finish)+arch*Math.cos(phase+time);
    angle+=alpha*((time-1)*p.omega+theta*.52);
    size=mix(fs,size,finish);light=mix((.27+.73*Math.sqrt(p.depth))*mult,.957,finish)
   }
   if(breeze||Math.abs(p.dx)+Math.abs(p.dy)>.025){
     const dx=X+p.dx-(breeze?.x??-1e4),dy=Y+p.dy-(breeze?.y??-1e4),len=Math.hypot(dx,dy)+.01;
     const force=Math.max(0,1-len/(bigger*(breeze?.force||1)))*unit*2.45;
     p.vx+=(force*(dx+.24*dy)/len-.023*p.dx)*dt1;p.vy+=(force*(dy-.24*dx)/len-.023*p.dy)*dt1;
     const damp=Math.pow(.84,dt1);p.vx*=damp;p.vy*=damp;
     p.dx+=p.vx*dt1;p.dy+=p.vy*dt1;
     X+=p.dx;Y+=p.dy;angle+=(p.dx+p.dy)*.031/unit
   }
   stamp(g,p,w,h,X,Y,size,angle,light,0,now,time)
  }
  g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);
 }
 async function cacheArt(){
   if(typeof createImageBitmap!=='function')return;
   const frames=await Promise.all([plate,...palette].map(c=>createImageBitmap(c).catch(()=>c)));
   plate=frames.shift();palette=frames;small=palette[0];
   if(plate!==pg.canvas)pg.canvas.width=1;if(small!==sg.canvas)sg.canvas.width=1
 }
 return {cacheArt,useBatch,seed,shot,count:targets.length,startScene,setForce,touch,releasePoint}
}
