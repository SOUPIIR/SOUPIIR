'use strict';
// Positions stay on the CPU for hit response and compositing. One instanced
// draw submits the whole cast. If WebGL is unavailable we keep Canvas 2D.
function swarm(canvas,image,restore){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl)return null;
 const vs=`#version 300 es
 layout(location=0) in vec4 pose;
 layout(location=1) in vec4 cel;
 uniform vec2 extent;
 out vec2 tex; out vec4 paint;
 void main(){
  vec2 p=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
  float a=pose.w;
  vec2 pixel=pose.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*(p-vec2(.5,.55))*pose.z;
  gl_Position=vec4((2.*pixel/extent-1.)*vec2(1.,-1.),0.,1.);
  tex=(cel.xy+mix(vec2(.013),vec2(.987),p))/vec2(18.,8.);
  vec3 c=vec3(9.,9.,9.);
  if(cel.w==1.)c=vec3(244.,243.,239.);
  else if(cel.w==2.)c=vec3(63.,30.,83.);
  else if(cel.w==3.)c=vec3(113.,57.,152.);
  else if(cel.w==4.)c=vec3(171.,112.,200.);
  else if(cel.w==5.)c=vec3(231.,53.,33.);
  else if(cel.w==6.)c=vec3(180.,16.,10.);
  else if(cel.w==7.)c=vec3(112.,15.,13.);
  else if(cel.w==8.)c=vec3(251.,70.,38.);
  else if(cel.w==9.)c=vec3(115.,96.,135.);
  else if(cel.w==10.)c=vec3(199.,166.,235.);
  else if(cel.w==11.)c=vec3(246.,232.,115.);
  paint=vec4(c/255.,cel.z);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec2 tex; in vec4 paint;
 uniform sampler2D atlas;
 out vec4 pixel;
 void main(){ pixel=vec4(paint.rgb,texture(atlas,tex).a*paint.a); }`;
 const program=gl.createProgram();
 function add(kind,code){
  const shader=gl.createShader(kind);gl.shaderSource(shader,code);
  gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 add(gl.VERTEX_SHADER,vs);add(gl.FRAGMENT_SHADER,fs);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);
 const extent=gl.getUniformLocation(program,'extent');
 const values=new Float32Array(2027*8),buf=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,values.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)
 }
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 if(gl.getError()!==gl.NO_ERROR)return null;
 canvas.addEventListener('webglcontextlost',restore,{once:true});
 let cursor=0;
 return {
  start(w,h,dark){
   cursor=0;
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.uniform2f(extent,w,h);
   const v=(dark?16:242)/255;
   gl.clearColor(v,v,v,1);gl.clear(gl.COLOR_BUFFER_BIT)
  },
  put(x,y,size,angle,i,j,alpha,color){
   values[cursor++]=x;values[cursor++]=y;values[cursor++]=size;values[cursor++]=angle;
   values[cursor++]=i;values[cursor++]=j;values[cursor++]=alpha;values[cursor++]=color
  },
  flush(){
   gl.bufferSubData(gl.ARRAY_BUFFER,0,values,0,cursor);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cursor/8)
  }
 }
}
