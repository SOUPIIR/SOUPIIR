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
 const upright=w/h<=1.064, pad=Math.min(w*.045,h*.072), side=upright?Math.min(w*1.065,h*.612):Math.min(h*.734,w*.475);
 const cy=h*(upright?.452:.408);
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
 for(const color of ['#f4f3ef','#3f1e53','#713998','#ab70c8','#e73521','#b4100a','#700f0d','#fb4626','#736087','#c7a6eb','#f6e873']){
   let layer=canvas(576,256),ink=layer.getContext('2d');
   ink.drawImage(sg.canvas,0,0);ink.globalCompositeOperation='source-in';ink.fillStyle=color;ink.fillRect(0,0,576,256);
   palette.push(canvas.freeze?canvas.freeze(layer):layer)
 }
 let batch=null,activeBatch=null;
 function useBatch(value){batch=value}
 let index=0,pressure=.52,lookX=0,lookY=0,lastBlink=-20,rotor=0,turn=0;
 let skew=0,focus=null,stride=0,gust=0,lean=0,breath=0,live=0,take=-1;
 function exhale(v){live=clamp(v)}
 function setForce(amount){pressure=clamp(amount)}
 // In the game the cast can return to 2027 from either direction.
 // Carry each body across the cut, including on an interrupted movement.
 let rejoin=false,handoff=0;
 function startScene(next,x=.5,power=.52,initial=0,returning=false){
  rejoin=returning;handoff=initial;
  if(next===0&&!rejoin){seed(++take,x);breath=0;lastDark=false}
  fromDark=lastDark;
  index=next;orbit=velocity=0;pressure=power;axis=x<.5?-1:1;
  for(let p of persons){
   p.oldx=p.displayX??.5;p.oldy=p.displayY??.45;p.oldsize=p.displaySize||.013;p.oldturn=p.displayAngle||0;
   p.oldtint=p.tint||0;p.oldalpha=p.opacity??1;p.dx=p.dy=p.vx=p.vy=0
  }
  lookX=lookY=rotor=turn=skew=lean=gust=0;stride=.19;lastBlink=-20;focus=null
 }
 function touch(x,y,active,clock,kind){
  if(index===3&&kind==='down')lastBlink=clock;
  focus={x,y,active,expires:clock+(active?1.18:.57)};
 }
 function releasePoint(){if(focus)focus.active=false}
 // Two strides per cycle. The ankle follows the ground, the knee is solved
 // from the thigh and shin lengths rather than interpolated across poses.
 function walk(phase,hipX,hipY){
  const u=phase%1,t=(u-.56)/.44,bend=Math.sin(PI*clamp(t));
  let x=hipX+(u<=.56?.192-u*.384/.56:-.192+.384*smooth(t)-.05*bend),
      y=.435-bend*(.092+.048*(1-t));
  let dx=x-hipX,dy=y-hipY,len=Math.hypot(dx,dy),a=(.236*.236-.25*.25+len*len)/(2*len);
  let b=Math.sqrt(Math.max(0,.236*.236-a*a));
  return {x,y,hx:hipX,hy:hipY,kx:hipX+(dx*a+dy*b)/len,ky:hipY+(dy*a-dx*b)/len,bend}
 }
 function runway(upright,w,h,dt,reduced,aim){
  const fan=aim?clamp(.15+(1-focus.y)*1.14):0;
  if(!reduced)stride+=dt*(.73+.18*pressure+.38*breath+.55*fan);
  const a=TWOPI*stride,impact=Math.cos(2*a);
  gust=mix(gust,reduced?.49:clamp(.38-.28*Math.cos(.58*a)+.14*Math.sin(a)+.77*breath+.78*fan),clamp(dt*5));
  lean=mix(lean,aim?.1*(focus.x-.5):0,clamp(dt*5));
  const hipX=.108+.013*Math.sin(a),hipY=-.029+.023*impact;
  const neckX=.163+lean+.026*gust,neckY=hipY-.309-.005*impact;
  const length=Math.min(w*.836,h*(upright?.50:.521));
  return {a,hipX,hipY,neckX,neckY,length,legs:[walk(stride,hipX,hipY),walk(stride+.5,hipX,hipY)]}
 }
 // Resolve a wing as a fan of overlapping primary feathers. The wrist follows
 // the shoulder with a delay, the downstroke lifts the suspended body.
 function rigWing(w,h,dt,reduced,aim){
  const pull=aim?clamp(1.12-focus.y*1.6):0;
  if(!reduced)stride+=dt*(.47+.075*pressure+.24*breath);
  const a=TWOPI*stride;
  const beat=reduced?.7:Math.cos(a);
  const span=Math.min(.982*w,.931*h);
  lean=mix(lean,aim?.2*(focus.x-.5):0,clamp(dt*4.6));
  gust=mix(gust,Math.min(1,1.45*breath+pull),clamp(dt*8.6));
  const lift=.039*Math.cos(a-1.36)-gust*.037;
  const rise=mix(beat,.96,gust);
  const wrist=mix(Math.cos(a-.68),1,gust);
  const knots=[];
  for(let n=0;n<16;n++){
   const j=n/15,s=j*j,wave=Math.cos(a-.7-j*.42);
   let rootX=.006+.216*j,rootY=-.018-.059*j-.04*Math.sin(j*PI)-rise*.119*j;
   let endX=.028+.443*Math.pow(j,.81)-.056*s*wrist*wrist;
   let endY=.152-.113*j-.059*s-.117*wrist*j-.168*mix(wave,1,gust)*s;
   knots.push([rootX,rootY,endX,endY]);
  }
  return {a,span,knots,lift,swing:.046*Math.sin(a-.61)+lean}
 }
 function aerial(p,wing,cx,cy){
  const {a,span,knots,lift,swing}=wing, k=p.i;
  let x=0,y=0,z=.019,angle=0,opacity=1,tint=1;
  const j=k>>1,side=k%2?-1:1;
  if(j<782){
   const b=Math.floor(j/49),t=(j%49+p.delay)/49;
   const [ax,ay,bx,by]=knots[b];
   const width=(.018+.018*(1-t))*(1-.82*t**5);
   const v=width*p.omega;
   const bow=Math.sin(t*PI)*(.031+.016*Math.cos(a-.4+b*.12));
   x=side*(mix(ax,bx,t)+bow*.66+v*.54);
   y=mix(ay,by,t)-bow+v;
   z=(.034+.013*(1-t))*(1-.52*t**6);
   angle=side*Math.atan2(ax-bx,by-ay)+.33*p.omega;
   opacity=.9+.1*p.delay
  }else if(j<860){
   const u=(j-782)/78;
   x=side*(.018+u*.181);
   y=-.034-u*.056-.039*Math.sin(PI*u)-.062*u*mix(Math.cos(a),1,gust)+.018*p.omega;
   z=.039;angle=side*(.61+u)
  }else{
   // A narrow body in a dark garnet jacket, legs and arms in free fall.
   const i=k-1720;
   if(i<43){
    const r=Math.sqrt(p.depth);
    x=.02*r*Math.cos(p.phase)-.006;y=-.064+.029*r*Math.sin(p.phase);z=.027;angle=p.phase
   }else if(i<139){
    const u=(i-43)/95;
    x=swing*u*.53+(.018+.016*(1-u)**3+.009*u**4)*p.omega;
    y=-.031+.141*u;angle=-swing*3+p.omega*.36;
    tint=i<124?5:6;z=.038;
   }else if(i<205){
    const u=(j-929)/33;
    x=side*(.028+.045*u+.014*Math.sin(PI*u)+.009*u*Math.cos(a-.8))+.44*swing*u;
    y=-.019+.127*u;angle=-side*.31-swing*3;
    z=.024; tint=u<.8?5:1
   }else{
    const u=(j-962)/51, bend=side<0?.85:.22,trail=.5+.5*Math.sin(a-.73);
    x=side*(.014+.021*u)+swing*(.5+u*.9)-(.021+.012*trail)*Math.sin(PI*u)*bend+.008*u**6;
    y=.078+u*(.165+.019*side-.022*trail*bend);
    z=.033-.016*u+.007*u**8;angle=-swing*5+p.omega*.22;
   }
  }
  return {X:cx+span*(x+lean*.49),Y:cy+span*(y+lift+.018),size:span*z*p.s,opacity,tint,angle}
 }
 // A thin bell with scalloped ribs propels a series of delayed filaments.
 function rigMedusa(w,h,dt,reduced,aim){
  if(!reduced)stride+=dt*(.39+.08*pressure+.28*breath);
  let a=TWOPI*stride;
  const s=Math.min(1.138*w,.576*h);
  const pulse=.5+.5*Math.sin(a);
  gust=mix(gust,aim?clamp(1-focus.y):0,clamp(5.3*dt));
  lean=mix(lean,aim?(focus.x-.5)*.49:.079*Math.sin(a*.51),clamp(4.1*dt));
  const contract=clamp(.65*pulse**2+.98*breath+.43*gust);
  const spread=.288-.121*contract;
  const lift=.055*Math.sin(a-.66)-.082*breath-.044*gust;
  const tilt=.274*Math.cos(a*.5)-lean*.7;
  return {a,s,spread,contract,lift,co:Math.cos(tilt),si:Math.sin(tilt)}
 }
 function medusa(p,rig,cx,cy){
  const {a,s,spread,contract,lift,co,si}=rig,k=p.i;
  let x=0,y=0,z=.032,tint=1,opacity=1,angle=0;
  if(k<1037){
   const rim=k<312,i=k-312,rib=i%29;
   const phi=rim?k/312*TWOPI:rib/29*TWOPI+.05*p.omega;
   const u=rim?1:((i/29|0)+p.delay)/25;
   const alpha=u*(1.63+.32*contract);
   const scallop=.078*Math.sin(9*phi+a+u*1.77);
   const r=spread*Math.sin(alpha)*(1+scallop*u);
   const az=phi+a*.24+.09*Math.sin(u*PI*2+a);
   const depth=Math.sin(az);
   x=r*Math.cos(az);
   y=-.137-(.222+.03*contract)*Math.cos(alpha)+r*.26*depth+.18*u*scallop;
   tint=depth<-.28?9:depth<.18&&!rim?10:1;
   angle=1.57+Math.sin(az)*.34+p.omega*.4;
   if(!rim){angle=alpha*.72*Math.cos(az)+.23*p.omega;opacity=.51+.43*p.depth}
   else z=.033;
  }else{
   const i=k-1037,arm=i%22,row=i/22|0,t=(row+p.delay)/45;
   const phi=TWOPI*arm/22;
   const az=phi+a*.24;
   const course=a-t*4.1-.6;
   const depth=Math.sin(az);
   const flute=arm%4===0;
   const len=.388+.158*(.5+.5*Math.sin(arm*31.8))+(flute?.035:0);
   const drift=.08*Math.sin(course*1.22+phi*.32);
   x=Math.cos(az)*spread*(flute?.39:.82)*(1-t*.54)+drift*t-lean*t*.88
      +(.012+.021*t)*Math.sin(16*t-a*2.7+arm*2.26)+.011*p.omega*(flute?1:.24);
   y=-.19+.064*contract+depth*.032+len*t+.027*Math.sin(course*1.4+arm)*t;
   z=(flute?.044:.025)*(1-.42*t);
   angle=.52*Math.sin(16*t-a*2.7+arm*2.26)+.11*p.omega;
   tint=flute?10:arm%4===2?11:depth<0?9:1;
   opacity=(.91+.09*p.depth)*(1-.18*t**5)
  }
  return {X:cx+s*(x*co-y*si+lean*.59),Y:cy+s*(x*si+y*co+lift-.013),angle,size:s*z*p.s,tint,opacity}
 }
 // Faces in profile, in coordinates relative to the space between the mouths.
 // Sample each curve once. The leading edge stays sharp while the crowd
 // drifts away from the back of each head.
 function pair(){
  const points=[],rng=randomSource(260127);
  function stroke(x,y,nodes){
   for(const [x1,y1,x2,y2,x3,y3,n,depth] of nodes){
    for(let i=0;i<n;i++){
     const v=(i+rng())/n,u=1-v;
     const at=(a,b,c,d)=>u*u*u*a+3*u*u*v*b+3*u*v*v*c+v*v*v*d;
     points.push({x:at(x,x1,x2,x3),y:at(y,y1,y2,y3),d:depth})
    }
    x=x3;y=y3
   }
  }
  // temple, brow, bridge, tip, philtrum, two lips, chin, throat
  stroke(-.429,-.311,[
   [-.314,-.33,-.225,-.295,-.212,-.202,70,.30],
   [-.205,-.161,-.193,-.156,-.202,-.132,26,.27],
   [-.215,-.097,-.167,-.066,-.141,-.032,34,.286],
   [-.129,-.014,-.15,-.007,-.172,-.005,16,.22],
   [-.192,.001,-.17,.029,-.152,.038,16,.16],
   [-.139,.046,-.137,.057,-.175,.062,17,.08],
   [-.137,.068,-.142,.091,-.173,.096,17,.08],
   [-.205,.102,-.146,.146,-.194,.171,31,.24],
   [-.214,.182,-.256,.169,-.296,.15,28,.19],
   [-.335,.129,-.362,.247,-.322,.328,53,.13]
  ]);
  const face=points.length;
  for(let i=face;i<800;i++){
   const j=points[Math.floor((i-face)/(800-face)*face)];
   const y=j.y,bow=Math.sqrt(Math.max(0,1-((y+.073)/.277)**2));
   const width=y<.147?j.x+.405+.176*bow:.142+.072*(y-.147);
   const max=Math.min(.403,Math.max(.048,width));
   const near=(i%3===0);
   const d=near?.02+rng()*.042:(.07+.87*rng()**1.25)*max;
   points.push({x:j.x-d,y:j.y+(rng()-.5)*d*.26,d})
  }
  for(let i=0;i<87;i++){
   const theta=(i+.5)/87*Math.PI;
   points.push({x:-.391-.14*Math.sin(theta)+.057*Math.cos(theta),y:-.078+.2*Math.cos(theta),d:.22+rng()*.079})
  }
  return {face,points}
 }
 let profiles=null;
 function duetModel(w,h,dt,reduced,aim){
  profiles??=pair();
  if(!reduced)stride+=dt*(.94+.28*pressure+.8*breath);
  const a=stride*1.77;
  const s=Math.min(w*1.104,h*.755);
  const pull=aim?clamp(focus.x*1.52-.26):.5+.47*Math.sin(a);
  lean=mix(lean,pull,clamp(dt*7));
  gust=mix(gust,aim?(.43-focus.y)*.37:0,clamp(dt*9));
  const pulse=reduced?.6:Math.cos(a);
  return {a,s,pulse,x:reduced?.5:lean,tilt:.034*Math.cos(a*.81),gust}
 }
 function exchange(p,model,cx,cy,now){
  const k=p.i,{a,s,pulse,x,tilt,gust}=model;
  let u,v,angle=p.phase+.12*Math.cos(p.phase+now),size,opacity=1,tint=0;
  if(k<1774){
   const side=k%2?-1:1,idx=k>>1,pt=profiles.points[idx];
   const edge=idx<profiles.face;
   const head=side===1?1:.91;
   const puff=(side*pulse*.5+.5)+breath;
   const lips=Math.exp(-((pt.y-.064)**2)/.0011);
   const shift=side*tilt;
   u=pt.x+shift*(pt.y-.064)+.017*puff*lips+.005*Math.cos(a+.6*side);
   v=(pt.y-.064)*head+.009*side+.008*Math.sin(a*.84)*side;
   if(!edge){
    const t=pt.d;
    u+=.12*t*Math.sin(1.82*a+p.phase);
    v+=t*(.068*Math.sin(3*a+p.a)+p.omega*.14);
    size=.028+Math.min(.115,t*.86)+.012*p.delay;opacity=1-.29*t
   }else{
    size=.017+.006*p.delay;
    u-=.002*p.delay;
    v+=.0014*p.omega
   }
   u*=side
  }else{
   // A narrow current changes direction between the two mouths.
   const i=k-1774, strand=i%5;
   const j=((i/253)+.34*Math.sin(a)+.11*strand+1)%1;
   const wave=Math.sin(j*PI),core=.021+.055*Math.exp(-((j-x)**2)/.034);
   const path=TWOPI*(j*1.1-.29*strand)+a*1.6;
   u=(j-.5)*.303;
   v=(2*j-1)*(.009+.008*Math.sin(.84*a))+
    wave*(gust+.012*Math.sin(3.3*a+j*5.7)+core*(.7*Math.sin(path)+.3*p.omega));
   size=.022+wave*(.014+.018*core*10);
   angle=PI*.5+.81*Math.cos(path)+.33*p.omega;
   tint=p.depth>.68?8:p.depth>.21?5:6;
   opacity=.72+.27*p.delay
  }
  return {X:cx+u*s,Y:cy+(v+.056)*s,angle,size:s*size*p.s,opacity,tint}
 }
 // The moon sits on an elastic column of air. The plume reaches the lower
 // tangent of the moving sphere and the acrobat counterbalances it.
 let orbit=0,velocity=0;
 function rigMoon(w,h,dt,reduced,aim){
  const s=Math.min(.966*w,.511*h);
  let dy=aim?clamp(1.04-1.6*focus.y):0;
  if(!reduced){
   stride+=dt*(.93+.26*pressure+.77*breath);
   const target=.023*Math.sin(stride*2.7)+.045*dy+.133*breath;
   const step=Math.min(.052,dt);
   velocity+=((target-orbit)*91-10*velocity)*step;
   orbit+=velocity*step;
   lean=mix(lean,aim?.38*(focus.x-.5):.032*Math.sin(stride*1.68),clamp(dt*5));
  }
  const mx=lean+orbit*.07,my=-.146-orbit,rad=.295+.008*Math.cos(2.7*stride);
  const a=stride*.218+(take%2?PI:0);
  return {s,mx,my,rad,a}
 }
 function balance(p,model,cx,cy,now){
  const {s,mx,my,rad,a}=model,k=p.i;
  let x,y,size,tint=1,opacity=1,angle=p.phase+.23*Math.cos(p.phase+now);
  if(k<1590){
   // Fibonacci sampling avoids bunching at either pole. The visible limb
   // holds still against a slow internal rotation, even on a small screen.
   const h=2*(k+.5)/1590-1;
   const m=Math.sqrt(1-h*h),phi=2.39996323*k+a;
   const u=m*Math.cos(phi),z=m*Math.sin(phi);
   x=mx+rad*(u*.947-h*.321);
   y=my+rad*(h*.947+u*.321);
   const light=(-u*.63-h*.36+z*.68);
   const ridge=.5+.24*Math.cos(9*u+4*z)*Math.sin(11*h+6*u)+.21*Math.sin(12*z+u);
   const front=smooth((z+.23)/.33);
   const value=clamp(.65+.38*light+.44*(ridge-.6));
   opacity=.04+.93*front*value+.55*(1-smooth(Math.abs(z)/.28));
   size=.029+.049*value+.014*p.delay;angle+=a;
  }else if(k<1740){
   const j=(k-1590+p.delay)/150;
   x=mx+rad*Math.cos(j*TWOPI);y=my+rad*Math.sin(j*TWOPI);
   size=.016+.012*p.delay;angle=j*TWOPI;opacity=.54+.42*p.depth
  }else if(k<1827){
   const t=((k-1740+p.delay)/87+now*.99)%1;
   const wave=Math.sin(PI*t);
   x=mix(.003,mx*.8,t)+wave*(.006*Math.sin(14*t-now*5)+.009*p.omega)+p.omega*t**4*.027;
   y=mix(.262,my+rad,t);
   size=.009+.005*p.delay+.008*t;opacity=.29+.5*p.depth;angle=.2*p.omega
  }else if(k<1990){
   // A tiny figure in vermilion, leaning back on two planted feet.
   const j=k-1827,side=j%2?1:-1;
   const off=mx*.26;
   if(j<26){
    const r=Math.sqrt(p.depth);
    x=-.003+.015*r*Math.cos(p.a);y=.284+.017*r*Math.sin(p.a);
    size=.022
   }else if(j<78){
    const t=(j-26)/51;
    x=off*t-.011*Math.sin(PI*t)+(.016-.006*t)*p.omega;
    y=.297+t*.075;size=.027;angle=p.omega*.55
   }else if(j<114){
    const t=(j-78)/35;
    x=off*.57*t+side*(.018+.016*Math.sin(PI*t)+.014*t);
    y=.305+t*.054;size=.018;angle=side*.51
   }else{
    const t=(j-114)/48;
    x=off*(1-t)+side*(.005+t*.024)+.011*Math.sin(t*PI)+.007*t**8;
    y=.364+t*.096;size=.021-.007*t+.006*t**9;angle=-side*.3
   }
   tint=p.depth<.26?5:8;
  }else{
   x=.104*p.omega;y=.465+.004*p.omega*p.delay;
   size=.012+p.depth*.005;opacity=.56*(1-Math.abs(p.omega));angle=1.57
  }
  return {X:cx+s*x,Y:cy+s*y,angle,size:size*s*p.s,tint,opacity:clamp(opacity)}
 }
 // Keep the last painted background until each cut, even on quick taps.
 // The coat, Icarus and the iris share a continuous black background.
 const darkScene=[false,true,true,true,false,true,false,true,false];
 let lastDark=false,fromDark=false;
 const cuts=[1.11,1.23,1.41,1.30,1.14,1.54,1.27,1.32,1.01];
 function isDark(time){return time<cuts[index]&&(index!==0||rejoin)?fromDark:darkScene[index]}
 function stageSetup(w,h,clock,elapsed,dt,reduced,manualTime){
   const {upright,unit}=layout(w,h);
   const cx=w*.5,cy=h*(upright?.41:.391),scale=Math.min(w,h);
   const flow=1-Math.exp(-dt*(focus?.active?24:11));
   if(focus&&clock>focus.expires)focus=null;
   const aim=focus&&clock<focus.expires;

   breath=reduced?0:mix(breath,live,clamp(dt*(live>breath?11:3.6)));
   const model=index===4?duetModel(w,h,dt,reduced,aim):index===7?rigMoon(w,h,dt,reduced,aim):index===2?rigWing(w,h,dt,reduced,aim):index===5?rigMedusa(w,h,dt,reduced,aim):index===1?runway(upright,w,h,dt,reduced,aim):null;
   const radius=Math.min(w*.417,h*(upright?.244:.243)), span=Math.min(.457*w,.52*h);
   if(index===3){
    const shift=(clock*1.03)%5.1,travel=smooth((shift-.53)/.115)-smooth((shift-1.42)/.168);
    const x=aim?clamp(focus.x*1.35-.175)*2-1:.26*Math.sin(clock*.84)-.73*travel+.63*(smooth((shift-2.31)/.089)-smooth((shift-3.78)/.18));
    const y=aim?clamp(focus.y*1.6-.166)*2-1:.19*Math.cos(clock*.96)+.25*travel;
    lookX=mix(lookX,x,flow);lookY=mix(lookY,y,flow);
   }
   const auto=(elapsed+3.82)%5.07;
   const close=Math.min(Math.abs(auto-2.6),Math.abs(clock-lastBlink-.12),Math.abs((elapsed%10.14)-4.343)*1.55);
   const blink=reduced?1:.035+.965*smooth(close/.175);
   if(index===6){
     if(!reduced){rotor+=dt*(1.84+pressure*.81+breath*3.4);
      if(aim){turn=mix(turn,clamp(focus.x)*24,clamp(dt*19));skew=turn}
      else{turn=mix(turn,12-11.94*Math.cos(rotor),clamp(dt*7));skew=turn}
     }else skew=13;
   }
   return {upright,cx,cy,scale,radius,span,blink,unit,model}
 }
 function tableau(p,w,h,ctx,time,now,dt){
  const {upright,cx,cy,scale,radius,span,blink,unit}=ctx;
  let X=cx,Y=cy,angle=p.tilt+.41*Math.cos(p.phase+now*.76),size=radius*.067*p.s,opacity=1,tint=0;
  let k=p.i,norm=k/2027,f=p.phase,scatter=0
  if(index===4)return exchange(p,ctx.model,cx,cy,now);
  if(index===7)return balance(p,ctx.model,cx,cy,now);
  if(index===2)return aerial(p,ctx.model,cx,cy);
  if(index===5)return medusa(p,ctx.model,cx,cy);
  if(index===1){
   // COUTURE. The cloth travels backwards from the shoulder in waves.
   // The front edge of the train clips the torso, never the moving feet.
   const {a,hipX,hipY,neckX,neckY,length,legs}=ctx.model;
   let x=0,y=0,z=.036;
   if(k<416){
    const L=legs[k%2],i=k>>1;
    const top=i<91,shoe=i>=179;
    if(shoe){
     const u=(i-179)/28;
     x=L.x-.016+u*.104;y=L.y+.012+.034*smooth(u*1.65)+.04*u*L.bend;
     if(i<185){x=L.x-.014;y=L.y+.01+(i-179)*.0076}
     z=.042-.016*u;angle=1.36+p.omega*.54
    }else{
     const u=top?i/90:(i-91)/87;
     const thickness=top?.045-.024*u:.013+.017*Math.exp(-((u-.29)**2)/.054);
     const v=(p.delay-.5)*thickness;
     x=mix(top?L.hx:L.kx,top?L.kx:L.x,u)+v;
     y=mix(top?L.hy:L.ky,top?L.ky:L.y,u);
     z=.026+thickness*.42;angle=Math.atan2(top?L.hx-L.kx:L.kx-L.x,top?L.ky-L.hy:L.y-L.ky)+p.omega*.43
    }
   }else if(k<580){
    const i=k-416;
    if(i<126){
     const r=Math.sqrt(p.depth);
     x=neckX+.018+.045*r*Math.cos(f);y=neckY-.078+.061*r*Math.sin(f);
     if(i<9){x=neckX+.067+.005*p.omega;y=neckY-.076+.012*p.delay}
     if(i>=108){x=neckX-.031+.026*r*Math.cos(f);y=neckY-.104+.026*r*Math.sin(f)}
     z=.043;angle=f
    }else{
     const u=(i-126)/37;
     x=neckX+u*.009+(p.delay-.5)*.032;y=neckY+.014-u*.067;z=.029;angle=.23*p.omega
    }
   }else if(k<862){
    const u=(k-580)/281;
    const width=.075+.044*Math.exp(-((u-.18)**2)/.036)+.076*u**3;
    x=mix(neckX,hipX,u)+(p.delay-.5)*width+.027*Math.sin(PI*u*2);
    y=mix(neckY-.012,hipY+.048,u);
    z=.049;angle=.35+p.omega*.94
   }else{
    // Five folds with different velocities, a darker lining and a torn hem.
    const u=(k-862)/1164, v=p.delay,layer=p.base%5;
    const wave=a*1.27-u*8+layer*.34, flut=Math.sin(wave);
    const swell=Math.sin(Math.pow(u,.74)*PI);
    const reach=(upright?.451:.64)+.247*gust+.044*Math.sin(a*.67+layer*.82);
    const trail=neckX-.012-u*reach;
    const lift=.12+.34*gust;
    const crest=neckY-.015-swell*(.039+.181*gust)+u*(.24-lift*.64);
    const edge=hipY+.092+swell*.126-u*lift*.56;
    x=trail+.036*flut*swell+(v-.5)*.092*Math.cos(wave*.69);
    y=mix(crest,edge,v)+u*(flut*(.018+.046*u)+.045*Math.sin(wave*.58+v*4.85+layer*.31));
    y+=.036*Math.sin(v*PI*3.06+u*5+a*.38)*swell;
    angle=1.64+.85*Math.cos(wave)+p.omega*.48;
    z=(.058+.021*swell+.009*gust)*(1-.24*u);
    tint=v<.12||v>.89?6:v<.25&&layer===3?7:v<.48&&layer<2?8:5;
    if(u<.11&&v>.34)tint=0;
   }
   tint=tint===0?1:tint===7?6:tint===6?5:tint;
   X=cx+length*(x+(upright?.095:.16));Y=cy+length*y;size=length*z*p.s;
   scatter=.0012*length
  }else if(index===3){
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
     let a=f+.295*Math.cos(now*.51),r=mix(.18+.038*Math.cos(now*2.42)+.085*breath,.394,Math.pow(p.depth,.8));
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
  }else if(index===6){
   // Preserve the silhouette and original chromatic accents throughout a turn.
   const duet=(take%2===1),mirror=duet&&k%2;
   let phase=mirror?24-skew:skew;
   const pose=Math.min(23,Math.floor(phase)),m=phase-pose,j=k*3,lo=moves[pose],hi=moves[pose+1];
   const s=duet?Math.min(w*.735,h*.5):Math.min(w*1.035,h*.548),body=342/288;
   const sway=duet?.268+.063*Math.cos(rotor*1.54):0;
   X=cx+(mirror?-1:1)*s*((mix(lo[j],hi[j],m)/255-.50)/body-sway);
   Y=cy+s*(mix(lo[j+1],hi[j+1],m)/255-.53);
   let col=(m<.5?lo:hi)[j+2];tint=col===0?0:col+1;
   if(mirror&&tint)tint=([0,1,7,6,5,0])[tint];
   angle=f+skew*.063+now*p.omega*.25;
   size=s*(duet?1.32:1)*(.028+p.depth*.019)*p.s;scatter=s*.0036
  }else{
   const brand=moves[25],j=k*3,full=.82*Math.min(w*.861,h*1.18);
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
  const {cx,cy,scale,span}=ctx;
  const sx=p.oldx*w,sy=p.oldy*h;
  let u=clamp((time-p.delay*.47)/2.64),mid=Math.sin(u*PI),q=smooth(u);
  if(u>=1)return d;
  const a=p.a,r=p.r,z=p.depth,prev=p.oldsize*scale;
  const strength=.76+pressure*.56+breath*.45;
  let dx,dy,rotate=0,sz=0 ;
  if(index===0){
   // Circle through the same depth plane before settling on the date.
   const phi=a+q*PI*(1.08+z)*axis,rise=.08+.51*r;
   dx=scale*rise*Math.cos(phi)*strength;dy=scale*(rise*.64*Math.sin(phi)-.066)*strength;
   rotate=phi*.73;sz=scale*(.016+.042*z*z)*p.s;tint=0
  }else if(index===1){
   // Let the year peel off the page into the train.
   const b=p.x/864;
   q=smooth((time-.54*(1-b)-.21*p.delay)/2.31);mid=Math.sin(q*PI);
   const phi=b*PI*2.3+p.a*.48+q*PI*1.7;
   dx=scale*(.52-1.06*b+.21*Math.sin(phi)*strength);
   dy=scale*(.24*Math.cos(phi)*strength+(.5-z)*(.58-.4*q)-.08);
   rotate=phi;sz=scale*.048*p.s*(.4+1.65*z*z);
   if(p.i>=862&&q>.31&&q<.5)tint=5
  }else if(index===4){
   // The eyelids split. The red filament escapes between them.
   const side=p.i%2?-1:1;
   const path=(p.i%19)*.158;
   dx=scale*side*(.04+(.018+.48*z)*Math.cos(PI*q+path*.17));
   dy=scale*(.29*Math.sin(a)*Math.cos(q*PI)+.086*axis*Math.sin(path-5*q));
   rotate=side*(1.68*PI*q+z);sz=scale*(.019+.056*z*z)*p.s
  }else if(index===7){
   // A narrow updraft opens into a disc.
   const column=.027+.36*smooth((q-.38)/.4);
   const phi=a+q*(2.3+3*z);
   dx=scale*column*Math.cos(phi)*p.r;
   dy=scale*((.63-1.42*q)*strength+.24*(z-.5)+column*Math.sin(phi)*p.r);
   rotate=phi;sz=scale*.041*p.s*(.44+z)
  }else if(index===3){
   // Iris passes the lens. The entire silhouette vanishes behind the lid.
   let phi=Math.atan2(sy-cy,sx-cx)-2.4*q;
   let depth=1/(.064+Math.abs(q-.4-z*.18)*3.11);
   dx=span*.38*depth*r*Math.cos(phi)*strength;dy=span*.38*depth*r*Math.sin(phi)*strength;
   rotate=phi+.88;sz=scale*.025*p.s*depth;
  }else if(index===6){
   // Bring the bell edge-on, then spin it down into the dancing silhouette.
   let phi=7.8*q*strength+a+z*.86,b=(.49-z)*scale,c=Math.cos(phi);
   dx=scale*c*(.08+r*.54);dy=b+scale*.081*Math.sin(phi*2);rotate=phi;sz=scale*.047*p.s*(1+.69*Math.sin(phi))
  }else if(index===2){
   // The coat splits into two feather fans. Keep a body at the hinge.
   const j=(p.i>>1)/1013;
   const side=p.i%2?1:-1;
   const arc=Math.sin(PI*(q+z*.13));
   const span=Math.min(.99*w,1.19*h);
   dx=side*span*(.033+.476*j)*Math.sin(q*2.12+r*.74);
   dy=span*((.135-.39*arc)*j+.106*Math.sin(12*q+p.a*.84)*j+(.5-z)*.176);
   rotate=side*PI*(.45+q)+p.omega;sz=span*(.024+.046*z*z)*p.s;
  }else if(index===5){
   // The pupil turns into a bell. Thread each orbit through the next.
   const phi=a+.69*Math.cos(4*a+q*3)+q*4.6;
   const ring=.081+.33*r;
   dx=scale*ring*Math.cos(phi)*strength;
   dy=scale*(ring*Math.sin(phi)*(.28+.58*z)+.27*Math.cos(q*PI*2.25+z*2.34)+.046*Math.sin(8*r));
   rotate=phi;sz=scale*(.016+.039*z)*p.s;tint=p.i<1037?1:tint;
  }else{
   // Ink drawn from left to right with a long loose overshoot.
   const x=moves[25][p.i*3]/255;
   q=smooth((time-.5*x-.23*p.delay)/2.35);mid=Math.sin(q*PI);
   dx=scale*(2*x-1+.53*Math.cos(a+q*2.6))*strength;
   dy=scale*(.48*Math.sin(7*x+q*3.6)+.37*Math.cos(a)*p.r);
   rotate=3.4*q+p.tilt;sz=scale*.045*p.s*(.5+z)
  }
  const v=mid*mid;
  X=mix(mix(sx,X,q),cx+dx,v);Y=mix(mix(sy,Y,q),cy+dy,v);
  let speed=((angle-p.oldturn+Math.PI*15)%TWOPI)-PI;
  angle=p.oldturn+q*speed+mid*rotate;
  size=mix(mix(prev,size,q),sz,v);
  opacity=mix(p.oldalpha,opacity,q);opacity=mix(opacity,.45+.55*z,mid);
  if(time<cuts[index])tint=p.oldtint;
  else if(index===8)tint=0;
  return {X,Y,size,angle,tint,opacity}
 }
 function stamp(g,p,w,h,X,Y,size,angle,light,tint,now,time){
  // A soft exhale unpins the fine edge first. All 2,027 figures return
  // to their own trajectories as the spring relaxes.
  if(breath>.007&&time>(index===0?3.7:2.66)){
   const loose=breath*(index===7?.18:index===4?.36:1)*(.18+p.depth*p.depth*.93),spread=Math.min(w,h)*loose;
   const phi=p.a+.69*Math.cos(p.phase+now*1.8)+breath*1.4;
   X+=(X-w*.5)*loose*.165+spread*.102*Math.sin(phi);
   Y+=(Y-h*.41)*loose*.124+spread*(.074*Math.cos(phi)-.084);
   angle+=loose*p.omega*2.21;size*=1+loose*.29
  }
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
   const black=isDark(time);
   if(!activeBatch){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=black?'#101010':paper;g.fillRect(0,0,w,h)}
   const ctx=stageSetup(w,h,clock,time,dt,reduced,manualTime),scale=ctx.scale;
   for(let p of persons){
    let d=tableau(p,w,h,ctx,time,now,dt);
    if(time<3.16)d=transition(p,d,w,h,time,ctx);
    let {X,Y,size,angle,tint,opacity}=d;
    if(index===8&&time>2.65){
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
  activeBatch=batch&&(index>0||rejoin||flight>=1.025)?batch:null;
  lastDark=isDark(flight);
  if(activeBatch)activeBatch.start(w,h,lastDark);
  const result=draw(g,w,h,clock,flight,wind,dt,reduced,manualTime);
  if(activeBatch)activeBatch.flush();
  return !!activeBatch
 }
 function draw(g,w,h,clock,flight,wind,dt,reduced,manualTime){
  if(index>0)return playScene(g,w,h,clock,flight,wind,dt,reduced,manualTime);
  const {upright,side,cy,cx,unit}=layout(w,h),t=rejoin?7:flight,half=Math.min(h,w),now=reduced?0:clock;
  if(!activeBatch){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=lastDark?'#101010':paper;g.fillRect(0,0,w,h)}
  if(t<1.025){
   const breath=1+.026*Math.sin(now*1.48)+.018*Math.sin(Math.PI*smooth(t/.37))+.095*Math.max(handoff,live)*(1-smooth(t/.35));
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
  breath=reduced?0:mix(breath,live,clamp(dt*(live>breath?11:3.6)));
  const time=reduced?5.4:t;
  const scale=Math.min(w,h*1.25),ramp=smooth((time-.89)/.46),entry=.007+Math.pow(ramp,2)*.993;
  const castY=h*(upright?.414:.398);
  const breeze=wind&&time>2.65?wind:null;
  const joining=rejoin&&flight<3.16&&!reduced?{cx,cy:castY,scale:Math.min(w,h)}:null;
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
    let focal=scale*entry*(.78+.44*pressure+.37*breath)*(.48+.115*Math.sin(2.99*time));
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
   if(joining){
    const pose=transition(p,{X,Y,size,angle,tint:0,opacity:light},w,h,flight,joining);
    stamp(g,p,w,h,pose.X,pose.Y,pose.size,pose.angle,pose.opacity,pose.tint,now,flight);
    continue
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
 // A little air can come out of the mouth before the full dolly.
 function prelude(g,w,h,clock,amount){
  const {side,cy,cx}=layout(w,h);
  g.setTransform(1,0,0,1,0,0);g.fillStyle=paper;g.globalAlpha=1;g.fillRect(0,0,w,h);
  const zoom=1+.026*Math.sin(clock*1.48)+.11*amount;
  const full=side*zoom;
  g.drawImage(plate,cx-full*.5,cy-full*.625,full,full*1.25);
  for(let j=0;j<88;j++){
   let p=persons[j],a=clock*.87+p.phase;
   let u=amount*(.3+.85*p.delay),dir=j%2?1:-1;
   let x=cx+dir*full*(.21+u*(.62+.14*Math.sin(a)));
   let y=cy+full*(-.009+u*(.42*Math.cos(a*1.3)-.19));
   const size=full*(.016+.043*u)*p.s;
   const fr=Math.floor((clock*9+a*2)%18);
   const ang=a+u*4,co=Math.cos(ang),si=Math.sin(ang);
   g.setTransform(co,si,-si,co,x,y);
   g.globalAlpha=clamp((u-.034)*4);
   g.drawImage(small,fr*32,p.base*32,32,32,-size*.5,-size*.5,size,size)
  }
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1
 }
 return {prelude,cacheArt,useBatch,isDark,seed,shot,count:targets.length,startScene,setForce,exhale,touch,releasePoint}
}
