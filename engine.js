"use strict";
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const MOBILE=innerWidth<760,N=MOBILE?110000:180000,S=512;
const S1={pics:[],cur:-1,travel:"swarm",drift:.8,splash:.7,gather:.33,relief:.8,paper:"dark",negative:true,light:"#ffe9c4",
 draw:{track:true,links:true,scan:false,trails:false,marks:!MOBILE},dense:false,line:{x:0,y:0,ang:1.72},side:-1,
 yaw:0,pitch:0,zoom:1,flight:{t0:-9,dur:2},lamp:{x:0,y:.3,z:.4,t:-9},brush:{x:9,y:9,dx:0,dy:0,t:-9},ai:"BRIGHTNESS DEPTH",touched:false,autoAt:performance.now()/1e3+6};
let seed=7;const rnd=()=>{seed=seed*1664525+1013904223>>>0;return seed/4294967296};
function toast(m,ms=3200){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,ms)}
function status(){$("status").innerHTML=S1.ai+"<br>"+N.toLocaleString()+" POINTS<br>"+(S1.pics[S1.cur]?((S1.cur+1)+" / "+S1.pics.length+" · "+S1.pics[S1.cur].name):"")+"<br>BY MIND CURATOR STUDIO"}
/* ---------- forms ---------- */
function brightnessNear(cv){const t=document.createElement("canvas");t.width=t.height=64;const x=t.getContext("2d");x.drawImage(cv,0,0,64,64);
 const u=document.createElement("canvas");u.width=u.height=S;const ux=u.getContext("2d");ux.imageSmoothingEnabled=true;ux.drawImage(t,0,0,S,S);
 const d=ux.getImageData(0,0,S,S).data,near=new Float32Array(S*S);let lo=1,hi=0;
 for(let i=0;i<S*S;i++){near[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255*(d[i*4+3]/255);lo=Math.min(lo,near[i]);hi=Math.max(hi,near[i])}
 const raw=cv.getContext("2d").getImageData(0,0,S,S).data;
 for(let i=0;i<S*S;i++){const lum=(.2126*raw[i*4]+.7152*raw[i*4+1]+.0722*raw[i*4+2])/255;near[i]=clamp((.7*near[i]+.3*lum-lo)/Math.max(.001,hi-lo),0,1)}
 return near}
function makeForm(pic){
 const d=pic.canvas.getContext("2d").getImageData(0,0,S,S).data,near=pic.near,light=S1.paper==="light";
 const w=new Float32Array(S*S);let total=0;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,a=d[i*4+3]/255;if(a<.03)continue;
  const lum=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255;
  const gx=Math.abs(lum-(x<S-1?(.2126*d[i*4+4]+.7152*d[i*4+5]+.0722*d[i*4+6])/255:lum));
  const gy=Math.abs(lum-(y<S-1?(.2126*d[i*4+S*4]+.7152*d[i*4+S*4+1]+.0722*d[i*4+S*4+2])/255:lum));
  const edge=Math.min(1,3.5*Math.hypot(gx,gy)),base=light?1-lum:lum;
  w[i]=a*((light?.012:.03)+.85*Math.pow(base,1.15)+.5*edge*(.25+base))*(.4+.6*near[i]);total+=w[i]}
 const pos=new Float32Array(N*3),col=new Float32Array(N*3),step=total/N;let acc=rnd()*step,pi=0;
 for(let i=0;i<S*S&&pi<N;i++){acc+=w[i];while(acc>=step&&pi<N){acc-=step;const x=i%S,y=(i/S)|0;
  pos[pi*3]=(x+rnd())/S*2-1;pos[pi*3+1]=1-(y+rnd())/S*2;pos[pi*3+2]=near[i]-.5+.014*(rnd()-.5);
  for(let c=0;c<3;c++){let v=d[i*4+c]/255;if(light&&S1.negative)v=1-v;col[pi*3+c]=v}pi++}}
 while(pi<N){const j=(rnd()*Math.max(1,pi))|0;pos.set(pos.subarray(j*3,j*3+3),pi*3);col.set(col.subarray(j*3,j*3+3),pi*3);pi++}
 pic.form={pos,col};return pic.form}
function demoPic(name,paint){const cv=document.createElement("canvas");cv.width=cv.height=S;const x=cv.getContext("2d");
 x.fillStyle="#000";x.fillRect(0,0,S,S);paint(x);
 for(let i=0;i<2600;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.5})`;x.fillRect(rnd()*S,rnd()*S,1.4,1.4)}
 return{name,canvas:cv,near:brightnessNear(cv),thumb:cv.toDataURL(),demo:true}}
function demos(){return[
 demoPic("ORB",x=>{const g=x.createRadialGradient(205,190,20,256,256,190);g.addColorStop(0,"#e8dcc2");g.addColorStop(.55,"#9a8a6e");g.addColorStop(1,"#17130e");x.fillStyle=g;x.beginPath();x.arc(256,256,185,0,7);x.fill()}),
 demoPic("PRISM",x=>{const g=x.createLinearGradient(90,420,420,90);g.addColorStop(0,"#123a5e");g.addColorStop(.5,"#39c2d7");g.addColorStop(1,"#ffe9c4");x.fillStyle=g;x.beginPath();x.moveTo(256,70);x.lineTo(445,430);x.lineTo(67,430);x.closePath();x.fill()}),
 demoPic("WAVE",x=>{for(let r=225;r>8;r-=13){x.strokeStyle=`hsl(${185+r*.35} 80% ${28+r*.22}%)`;x.lineWidth=6;x.beginPath();x.arc(256+Math.sin(r*.05)*22,256,r,0,7);x.stroke()}}),
 demoPic("GLYPH",x=>{x.fillStyle="#f2ead8";x.font="300 330px Georgia,serif";x.textAlign="center";x.textBaseline="middle";x.fillText("聚",256,272)})]}
/* ---------- WebGL ---------- */
const glc=$("c"),gl=glc.getContext("webgl2",{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:"high-performance"});
if(!gl){toast("WebGL2 is not available in this browser",9000);throw new Error("no webgl2")}
const VS=`#version 300 es
precision highp float;
in vec3 aA;in vec3 aB;in vec3 cA;in vec3 cB;in float aSeed;
uniform float uMix,uTime,uTravel,uSplash,uWait,uDepth,uDrift,uYaw,uPitch,uZoom,uAspect,uSize,uGhost,uScanZ,uScanOn,uLampT;
uniform vec4 uLine;uniform vec3 uLamp;uniform vec3 uLampCol;uniform vec4 uBrush;
out vec3 vCol;out float vA;
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float ease(float t){return t*t*(3.-2.*t);}
void main(){
 float h1=hash(aSeed),h2=hash(aSeed+19.),h3=hash(aSeed+47.);
 float delay=mix(clamp(.5-aA.z,0.,1.)*.7+h1*.3,h1,uTravel);
 float sg=mix(.9,.6,uTravel);
 float g=max(0.,(uMix-uWait)/(1.-uWait));
 float e=ease(clamp(g*(1.+sg)-delay*sg,0.,1.));
 vec3 pos=mix(aA,aB,e);
 vec3 rv=vec3(h1,h2,h3)*2.-1.;
 pos+=rv*sin(3.14159*e)*mix(.05,.2,uTravel)*(.3+length(aB-aA)*.5);
 float thrown=(1.-exp(-uMix*uSplash))*(1.-e)*step(.01,uMix)*step(uMix,.999);
 pos+=normalize(rv+vec3(.001))*thrown*(.1+.5*h2*h2);
 pos+=.012*vec3(sin(pos.y*2.3+uTime*.7+h1*6.),sin(pos.x*2.7-uTime*.6),sin(pos.x*3.3+uTime*.5));
 pos.z*=uDepth*(1.+.1*sin(uTime*1.12));
 float d=dot(pos.xy-uLine.xy,uLine.zw);
 float cyc=fract(uTime*.011*(.5+h1)+h2*7.);
 float blow=smoothstep(.08,.85,d)*e*uDrift;
 pos.xy+=uLine.zw*d*blow*cyc*.38;
 pos.z+=blow*cyc*.25*(h3-.5);
 float fade=1.-blow*cyc*.75;
 vec2 bd=pos.xy-uBrush.xy;
 pos.xy+=uBrush.zw*exp(-dot(bd,bd)*7.)*2.2;
 float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);
 pos=vec3(cy*pos.x+sy*pos.z,pos.y,-sy*pos.x+cy*pos.z);
 pos=vec3(pos.x,cp*pos.y-sp*pos.z,sp*pos.y+cp*pos.z);
 float persp=uZoom*1.55/(1.9-pos.z*.45);
 vec2 p=pos.xy*persp*.8;
 p.x*=uAspect>1.?1./uAspect:1.;p.y*=uAspect<1.?uAspect:1.;
 gl_Position=vec4(p,pos.z*.2,1.);
 vec3 col=mix(cA,cB,e);
 float ld=length(pos-uLamp);
 float lamp=uLampT*exp(-ld*ld*2.4);
 col=mix(col,uLampCol*1.6,clamp(lamp,0.,.85));
 col+=vec3(1.,.98,.92)*uScanOn*exp(-pow((aB.z-uScanZ)*5.,2.))*.55;
 vCol=col*.8;vA=fade*.62*(1.-uGhost*.55);
 gl_PointSize=max(1.,uSize*(.7+h3*.8)*persp*(1.-uGhost*.3));
}`;
const FS=`#version 300 es
precision highp float;in vec3 vCol;in float vA;uniform float uInk;out vec4 o;
void main(){float a=smoothstep(1.,.3,length(gl_PointCoord*2.-1.))*vA;
 o=uInk>.5?vec4(1.-min(vCol*a,vec3(1.)),1.):vec4(vCol*a,a);}`;
function shader(t,s){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
 if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));return h}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
const U={};for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(prog,i).name;U[n]=gl.getUniformLocation(prog,n)}
/* FORMA CLARITY METHOD: at rest the clean original picture shows (crossfade);
   mouse energy / morph flight fades it out and particles take over. Never particles-only at rest. */
const imgProg=gl.createProgram();
gl.attachShader(imgProg,shader(gl.VERTEX_SHADER,`#version 300 es
precision highp float;in vec2 aXY;uniform float uYaw,uPitch,uZoom,uAspect,uTime,uEnergy;uniform vec4 uBrush;
out vec2 vUv;
void main(){vec3 pos=vec3(aXY,0.);vUv=aXY*.5+.5;vUv.y=1.-vUv.y;
 vec2 bd=pos.xy-uBrush.xy;pos.xy+=uBrush.zw*exp(-dot(bd,bd)*7.)*2.2*uEnergy;
 pos.xy+=vec2(sin(uTime*.6+pos.y*4.),cos(uTime*.5+pos.x*4.))*.0025;
 float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);
 pos=vec3(cy*pos.x+sy*pos.z,pos.y,-sy*pos.x+cy*pos.z);
 pos=vec3(pos.x,cp*pos.y-sp*pos.z,sp*pos.y+cp*pos.z);
 float persp=uZoom*1.55/(1.9-pos.z*.45);vec2 q=pos.xy*persp*.8;
 q.x*=uAspect>1.?1./uAspect:1.;q.y*=uAspect<1.?uAspect:1.;
 gl_Position=vec4(q,.9,1.);}`));
gl.attachShader(imgProg,shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 vUv;uniform sampler2D uTex;uniform float uShow;out vec4 o;
void main(){vec4 c=texture(uTex,vUv);o=vec4(c.rgb,c.a*uShow);}`));
gl.linkProgram(imgProg);
const IU={};for(let i=0;i<gl.getProgramParameter(imgProg,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(imgProg,i).name;IU[n]=gl.getUniformLocation(imgProg,n)}
const quadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
let imgTex=null,imgPic=null;
function drawRestImage(t,mix,brushK){
 const pic=S1.pics[S1.cur];if(!pic)return;
 if(imgPic!==pic){imgPic=pic;if(imgTex)gl.deleteTexture(imgTex);imgTex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,imgTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic.canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
 const flight=mix<1?Math.pow(mix,3):1;
 const show=.9*flight*(1-Math.min(1,brushK)*.92);
 if(show<.01)return;
 gl.useProgram(imgProg);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
 const loc=gl.getAttribLocation(imgProg,"aXY");gl.enableVertexAttribArray(loc);
 gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,imgTex);gl.uniform1i(IU.uTex,0);
 gl.uniform1f(IU.uShow,show);gl.uniform1f(IU.uTime,t);
 gl.uniform1f(IU.uEnergy,Math.min(1,brushK));
 gl.uniform1f(IU.uYaw,S1.yaw+Math.sin(t*.11)*.035);
 gl.uniform1f(IU.uPitch,S1.pitch+Math.cos(t*.09)*.02);
 gl.uniform1f(IU.uZoom,S1.zoom);gl.uniform1f(IU.uAspect,innerWidth/innerHeight);
 gl.uniform4f(IU.uBrush,S1.brush.x,S1.brush.y,S1.brush.dx,S1.brush.dy);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.disableVertexAttribArray(loc);gl.useProgram(prog);
 const sl=gl.getAttribLocation(prog,"aSeed");gl.bindBuffer(gl.ARRAY_BUFFER,bufs.aSeed);
 gl.enableVertexAttribArray(sl);gl.vertexAttribPointer(sl,1,gl.FLOAT,false,0,0);
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR)}
const bufs={};
function buf(name,data,size){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);bufs[name]=b}
const seedArr=new Float32Array(N);for(let i=0;i<N;i++)seedArr[i]=i*1.618%997;
buf("aSeed",seedArr,1);
let curForm=null;
function setForm(form,animate=true){
 const from=curForm||form;
 buf("aA",from.pos,3);buf("cA",from.col,3);
 let bp=form.pos,bc=form.col;
 if(S1.travel==="swarm"&&animate){bp=new Float32Array(form.pos);bc=new Float32Array(form.col);
  for(let i=0;i<N;i++){const j=(rnd()*N)|0;bp.set(form.pos.subarray(j*3,j*3+3),i*3);bc.set(form.col.subarray(j*3,j*3+3),i*3)}}
 buf("aB",bp,3);buf("cB",bc,3);curForm=form;
 const dur=clamp(4.8*Math.pow(.0625,S1.gather),.35,5);
 S1.flight={t0:performance.now()/1e3,dur:animate?dur:0};pickTrackers(form)}
gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
/* trackers */
let trackers=[];
function pickTrackers(form){trackers=[];for(let i=0;i<40;i++){const j=(rnd()*N)|0;
 trackers.push({x:form.pos[j*3],y:form.pos[j*3+1],z:form.pos[j*3+2],id:i+1})}}
function project(p,W,H){let{x,y,z}=p;z*=S1.relief*1.15;
 const cy=Math.cos(S1.yaw),sy=Math.sin(S1.yaw),cp=Math.cos(S1.pitch),sp=Math.sin(S1.pitch);
 let X=cy*x+sy*z,Z=-sy*x+cy*z,Y=cp*y-sp*Z;Z=sp*y+cp*Z;
 const persp=S1.zoom*1.55/(1.9-Z*.45),asp=W/H;let px=X*persp*.8,py=Y*persp*.8;
 if(asp>1)px/=asp;else py*=asp;
 return{x:(px*.5+.5)*W,y:(.5-py*.5)*H,z}}
function drawHUD(t){const hud=$("hud"),W=innerWidth,H=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
 if(hud.width!==W*dpr){hud.width=W*dpr;hud.height=H*dpr}
 const x=hud.getContext("2d");x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const ink=S1.paper==="light"?"16,16,18":"236,236,232";
 if(S1.draw.marks){x.strokeStyle=`rgba(${ink},.22)`;x.fillStyle=`rgba(${ink},.45)`;x.font="9px Manrope";x.lineWidth=1;
  const m=Math.min(W,H)*.32,cx=W/2,cy=H/2;x.strokeRect(cx-m,cy-m,m*2,m*2);
  for(let i=-10;i<=10;i++){const px=cx+i*m/10,py=cy+i*m/10,len=i%5?5:11;
   x.beginPath();x.moveTo(px,cy-m);x.lineTo(px,cy-m+len);x.moveTo(px,cy+m);x.lineTo(px,cy+m-len);
   x.moveTo(cx-m,py);x.lineTo(cx-m+len,py);x.moveTo(cx+m,py);x.lineTo(cx+m-len,py);x.stroke()}
  x.fillText(N.toLocaleString()+" PTS",cx-m,cy+m+22);
  x.fillText("DRIFT "+Math.round(S1.drift*100),cx+m-62,cy-m-12);
  if(S1.pics[S1.cur])x.fillText(String(S1.cur+1).padStart(2,"0")+" / "+String(S1.pics.length).padStart(2,"0")+"  "+S1.pics[S1.cur].name,cx-m,cy-m-12)}
 const list=trackers.slice(0,S1.dense?(MOBILE?16:26):(MOBILE?5:8)).map(p=>({id:p.id,hx:p.x,hy:p.y,hz:p.z,...project(p,W,H)}));
 if(S1.draw.links){x.strokeStyle=`rgba(${ink},.28)`;for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j];if(Math.hypot(a.x-b.x,a.y-b.y)<Math.min(W,H)*.42){x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}}
 if(S1.draw.track){x.strokeStyle=`rgba(${ink},.75)`;x.fillStyle=`rgba(${ink},.8)`;x.font="9px Manrope";
  for(const p of list){const s=13;x.beginPath();
   for(const[dx,dy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){x.moveTo(p.x+dx*s,p.y+dy*s-dy*6);x.lineTo(p.x+dx*s,p.y+dy*s);x.lineTo(p.x+dx*s-dx*6,p.y+dy*s)}x.stroke();
   x.fillText(String(p.id).padStart(2,"0")+" "+fmt(p.hx)+" "+fmt(p.hy)+" "+fmt(p.hz),p.x+s+5,p.y-s+3);
   x.beginPath();x.moveTo(p.x-4,p.y);x.lineTo(p.x+4,p.y);x.moveTo(p.x,p.y-4);x.lineTo(p.x,p.y+4);x.stroke()}}}
const fmt=v=>(v>=0?"+":"")+v.toFixed(2);
/* render */
function resize(){const dpr=Math.min(2,devicePixelRatio||1);glc.width=innerWidth*dpr;glc.height=innerHeight*dpr;gl.viewport(0,0,glc.width,glc.height)}
addEventListener("resize",resize);resize();
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function frame(){requestAnimationFrame(frame);if(globalThis.__modelOpen)return;const t=performance.now()/1e3;
 if(!S1.touched&&t>S1.autoAt&&S1.pics.length>1){S1.autoAt=t+6.5;nextPic(false)}
 const mix=S1.flight.dur?clamp((t-S1.flight.t0)/S1.flight.dur,0,1):1;
 const light=S1.paper==="light";
 gl.clearColor(light?.957:.02,light?.957:.02,light?.945:.024,1);gl.clear(gl.COLOR_BUFFER_BIT);
 const ang=S1.line.ang,nx=-Math.sin(ang)*S1.side,ny=Math.cos(ang)*S1.side;
 const lampAge=t-S1.lamp.t,lampStr=Math.max(0,Math.exp(-lampAge/.45)-Math.exp(-lampAge/.02))*1.4;
 const scanP=t%8/8,scanOn=S1.draw.scan&&scanP<.7?Math.pow(Math.sin(Math.PI*scanP/.7),.6):0;
 const brushAge=t-S1.brush.t,brushK=Math.exp(-brushAge*2.2);
 drawRestImage(t,mix,brushK);
 const passes=S1.draw.trails?[.45,.22,0]:[0];
 for(const ghost of passes){
  gl.uniform1f(U.uMix,clamp(mix-ghost*.12,0,1));gl.uniform1f(U.uTime,t-ghost*.26);
  gl.uniform1f(U.uTravel,S1.travel==="swarm"?1:0);
  gl.uniform1f(U.uSplash,.4*Math.pow(.025,S1.splash)*8);
  gl.uniform1f(U.uWait,.22*clamp(1-S1.gather/.5,0,1));
  gl.uniform1f(U.uDepth,S1.relief*1.15);gl.uniform1f(U.uDrift,S1.drift);
  gl.uniform1f(U.uYaw,S1.yaw+Math.sin(t*.11)*.035);gl.uniform1f(U.uPitch,S1.pitch+Math.cos(t*.09)*.02);
  gl.uniform1f(U.uZoom,S1.zoom);gl.uniform1f(U.uAspect,innerWidth/innerHeight);
  gl.uniform1f(U.uSize,(MOBILE?1.5:1.6)*Math.min(2,devicePixelRatio||1));
  gl.uniform1f(U.uGhost,ghost);gl.uniform1f(U.uInk,light?1:0);
  gl.uniform4f(U.uLine,S1.line.x,S1.line.y,nx,ny);
  gl.uniform3f(U.uLamp,S1.lamp.x,S1.lamp.y,S1.lamp.z);gl.uniform1f(U.uLampT,lampStr);
  gl.uniform3fv(U.uLampCol,hexRGB(S1.light));
  gl.uniform1f(U.uScanZ,lerp(.55,-.55,scanP/.7));gl.uniform1f(U.uScanOn,scanOn);
  gl.uniform4f(U.uBrush,S1.brush.x,S1.brush.y,S1.brush.dx*brushK,S1.brush.dy*brushK);
  gl.drawArrays(gl.POINTS,0,N)}
 drawHUD(t)}
/* ---------- pictures / UI ---------- */
function rail(){const r=$("rail");r.innerHTML="";
 S1.pics.forEach((p,i)=>{const d=document.createElement("div");d.className="pic"+(i===S1.cur?" on":"");
  d.innerHTML=`<button aria-label="Picture ${i+1} ${p.name}"><img src="${p.thumb}" alt=""></button><span>${i+1}</span><button class="x" aria-label="Remove">×</button>`;
  d.querySelector("button").onclick=()=>go(i);d.querySelector(".x").onclick=ev=>{ev.stopPropagation();removePic(i)};r.appendChild(d)});
 const a=document.createElement("label");a.className="add";a.htmlFor="fileImg";a.textContent="+";a.title="Add pictures, up to eight";r.appendChild(a);status()}
function go(i,animate=true){if(!S1.pics[i])return;S1.cur=i;if(!S1.pics[i].form)makeForm(S1.pics[i]);setForm(S1.pics[i].form,animate);rail()}
function nextPic(user=true,dir=1){if(user)S1.touched=true;if(S1.pics.length)go((S1.cur+dir+S1.pics.length)%S1.pics.length)}
function removePic(i){S1.touched=true;S1.pics.splice(i,1);if(!S1.pics.length){S1.pics=demos();S1.cur=-1;go(0);return}
 S1.cur=clamp(S1.cur,0,S1.pics.length-1);curForm=null;go(S1.cur,false)}
async function addFiles(files){S1.touched=true;const imgs=[...files].filter(f=>/^image\//.test(f.type)||/\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(f.name));
 if(!imgs.length)return toast("Those were not pictures");
 const room=8-S1.pics.filter(p=>!p.demo).length;let added=0;
 for(const f of imgs.slice(0,Math.max(0,room))){try{
   const bmp=await createImageBitmap(f),cv=document.createElement("canvas");cv.width=cv.height=S;const x=cv.getContext("2d");
   x.fillStyle="#000";x.fillRect(0,0,S,S);const sc=Math.min(S/bmp.width,S/bmp.height),w=bmp.width*sc,h=bmp.height*sc;
   x.drawImage(bmp,(S-w)/2,(S-h)/2,w,h);
   const pic={name:f.name.replace(/\.[^.]+$/,"").slice(0,32)||"picture",canvas:cv,near:brightnessNear(cv),thumb:cv.toDataURL()};
   if(S1.pics.every(p=>p.demo))S1.pics=[];
   S1.pics.push(pic);added++;go(S1.pics.length-1);
  }catch(e){toast("Could not read "+f.name)}}
 if(imgs.length>room)toast("Eight pictures is the limit here");
 if(added&&S1.ai.startsWith("AI"))runAI();rail()}
$("fileImg").onchange=e=>{addFiles(e.target.files);e.target.value=""};
addEventListener("dragover",e=>e.preventDefault());addEventListener("drop",e=>{e.preventDefault();addFiles(e.dataTransfer.files)});
function light(){S1.touched=true;S1.lamp={x:(rnd()*2-1)*.85,y:rnd()*1.25-.6,z:rnd()*1.5-.8,t:performance.now()/1e3}}
$("next").onclick=()=>nextPic();$("mNext").onclick=()=>nextPic();
$("lightBtn").onclick=light;$("mLight").onclick=light;
$("sheetBtn").onclick=()=>document.body.classList.toggle("sheet");
for(const id of["drift","splash","gather","relief"]){$(id).oninput=e=>S1[id==="relief"?"relief":id]=e.target.value/100}
function seg(id,fn){$(id).querySelectorAll("button").forEach(b=>b.onclick=()=>{fn(b.dataset.v,b);
 if(id!=="segDraw")$(id).querySelectorAll("button").forEach(o=>o.classList.toggle("on",o===b))})}
seg("segDraw",v=>{S1.draw[v]=!S1.draw[v];document.querySelector(`#segDraw [data-v=${v}]`).classList.toggle("on",S1.draw[v])});
seg("segTrk",v=>S1.dense=v==="dense");
seg("segTravel",v=>S1.travel=v);
seg("segTone",v=>{S1.negative=v==="negative";regen()});
seg("segLight",v=>S1.light=v);
function regen(){S1.pics.forEach(p=>p.form=null);curForm=null;go(S1.cur,false)}
function paper(){S1.paper=S1.paper==="dark"?"light":"dark";document.documentElement.dataset.paper=S1.paper;regen()}
$("paperBtn").onclick=paper;
$("fsBtn").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$("creditsBtn").onclick=()=>$("credits").hidden=false;$("crClose").onclick=()=>$("credits").hidden=true;
/* pointer */
const ptrs=new Map();let pinch=0,lastMove=null;
glc.addEventListener("pointerdown",e=>{S1.touched=true;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});glc.setPointerCapture(e.pointerId);glc.classList.add("drag")});
glc.addEventListener("pointermove",e=>{const p=ptrs.get(e.pointerId);
 const bx=(e.clientX/innerWidth*2-1)*(innerWidth>innerHeight?innerWidth/innerHeight:1)/.8/S1.zoom;
 const by=(1-e.clientY/innerHeight*2)/(innerWidth<innerHeight?innerWidth/innerHeight:1)/.8/S1.zoom;
 if(lastMove)S1.brush={x:bx,y:by,dx:(bx-lastMove.x)*.6,dy:(by-lastMove.y)*.6,t:performance.now()/1e3};
 lastMove={x:bx,y:by};
 if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size===1){S1.yaw-=.006*dx;S1.pitch=clamp(S1.pitch+.006*dy,-1.3,1.3)}
 else if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
  if(pinch>0)S1.zoom=clamp(S1.zoom*d/pinch,.3,3);pinch=d}});
const endPtr=e=>{ptrs.delete(e.pointerId);pinch=0;if(!ptrs.size)glc.classList.remove("drag")};
glc.addEventListener("pointerup",endPtr);glc.addEventListener("pointercancel",endPtr);
glc.addEventListener("wheel",e=>{e.preventDefault();S1.zoom=clamp(S1.zoom*Math.exp(.0022*clamp(e.deltaY,-60,60)),.3,3)},{passive:false});
glc.addEventListener("dblclick",()=>{S1.yaw=0;S1.pitch=0;S1.zoom=1});
addEventListener("keydown",e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
 if(k===" "){e.preventDefault();nextPic()}else if(k==="s")light();
 else if(k>="1"&&k<="8")go(+k-1);else if(k==="arrowright")nextPic(true,1);
 else if(k==="arrowleft")nextPic(true,-1);else if(k==="m"){S1.travel=S1.travel==="swarm"?"melt":"swarm";
  document.querySelectorAll("#segTravel button").forEach(b=>b.classList.toggle("on",b.dataset.v===S1.travel))}
 else if(k==="h")document.body.classList.toggle("hide-ui");else if(k==="b")paper();
 else if(k==="f")$("fsBtn").click()});
/* line pad */
const pad=$("pad"),px=pad.getContext("2d");let padMode=null;
function drawPad(){const W=132;px.clearRect(0,0,W,W);px.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--hair");
 px.strokeRect(14,14,W-28,W-28);const cx=W/2+S1.line.x*44,cy=W/2-S1.line.y*44;
 const tx=Math.cos(S1.line.ang),ty=-Math.sin(S1.line.ang),nx=-Math.sin(S1.line.ang)*S1.side,ny=-Math.cos(S1.line.ang)*S1.side;
 px.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--ink");px.lineWidth=1.4;
 px.beginPath();px.moveTo(cx-tx*58,cy-ty*58);px.lineTo(cx+tx*58,cy+ty*58);px.stroke();
 px.beginPath();px.moveTo(cx,cy);px.lineTo(cx+nx*(18+30*S1.drift),cy+ny*(18+30*S1.drift));px.stroke();
 px.fillStyle=px.strokeStyle;px.beginPath();px.arc(cx+nx*(18+30*S1.drift),cy+ny*(18+30*S1.drift),3.4,0,7);px.fill();
 px.beginPath();px.arc(cx,cy,3,0,7);px.fill()}
pad.addEventListener("pointerdown",e=>{pad.setPointerCapture(e.pointerId);const r=pad.getBoundingClientRect();
 const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;
 padMode=Math.hypot(x-S1.line.x,y-S1.line.y)<.45?"move":"turn";padMove(e)});
function padMove(e){if(!padMode)return;const r=pad.getBoundingClientRect();
 const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;
 if(padMode==="move"){S1.line.x=clamp(x,-1.1,1.1);S1.line.y=clamp(y,-1.1,1.1)}
 else if(Math.hypot(x-S1.line.x,y-S1.line.y)>.15)S1.line.ang=Math.atan2(y-S1.line.y,x-S1.line.x);
 drawPad()}
pad.addEventListener("pointermove",padMove);pad.addEventListener("pointerup",()=>padMode=null);
pad.addEventListener("dblclick",()=>{S1.side*=-1;drawPad()});drawPad();
$("drift").addEventListener("input",drawPad);
/* export / record */
function composite(){const c=document.createElement("canvas");c.width=glc.width;c.height=glc.height;const x=c.getContext("2d");
 x.drawImage(glc,0,0);x.drawImage($("hud"),0,0,c.width,c.height);return c}
$("pngBtn").onclick=()=>composite().toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);
 a.download="particle-gather.png";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)});
let rec=null,chunks=[];
$("recBtn").onclick=()=>{if(rec){rec.stop();return}
 const c=composite(),stream=c.captureStream(30);rec=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm"});
 chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
 rec.onstop=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(chunks,{type:"video/webm"}));
  a.download="particle-gather.webm";a.click();rec=null;$("recBtn").textContent="● RECORD";toast("Video saved")};
 const loop=()=>{if(!rec)return;const x=c.getContext("2d");x.drawImage(glc,0,0,c.width,c.height);x.drawImage($("hud"),0,0,c.width,c.height);requestAnimationFrame(loop)};
 rec.start();loop();$("recBtn").textContent="■ STOP";toast("Recording — press STOP to save")};
/* AI depth (public Depth Anything V2 Small, own worker code) */
let aiWorker=null,aiBusy=false;
function runAI(){if(aiBusy)return;aiBusy=true;$("aiBtn").textContent="LOADING AI…";S1.ai="LOADING AI DEPTH";status();
 if(!aiWorker){const src=`importScripts("https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/ort.wasm.min.js");
 ort.env.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/";ort.env.wasm.numThreads=1;
 let sess=null;onmessage=async e=>{try{
  if(!sess){postMessage({type:"loading"});sess=await ort.InferenceSession.create(
   "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx",
   {executionProviders:["wasm"],graphOptimizationLevel:"all",logSeverityLevel:3})}
  const{w,h,rgba}=e.data,n=w*h,f=new Float32Array(3*n),mean=[.485,.456,.406],std=[.229,.224,.225];
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)f[c*n+i]=(rgba[i*4+c]/255-mean[c])/std[c];
  const feeds={};feeds[sess.inputNames[0]]=new ort.Tensor("float32",f,[1,3,h,w]);
  const out=(await sess.run(feeds))[sess.outputNames[0]];
  postMessage({type:"depth",id:e.data.id,data:out.data,dims:out.dims},[out.data.buffer]);
 }catch(err){postMessage({type:"error",error:String(err&&err.message||err)})}}`;
  aiWorker=new Worker(URL.createObjectURL(new Blob([src],{type:"text/javascript"})))}
 const queue=S1.pics.filter(p=>!p.demo);let idx=0;
 const sendNext=()=>{if(idx>=queue.length){aiBusy=false;$("aiBtn").textContent="AI DEPTH ✓";S1.ai="AI DEPTH · DEPTH ANYTHING V2";status();toast("AI depth ready");return}
  const pic=queue[idx],long=448,sc=long/S,w=Math.round(S*sc/14)*14,h=w;
  const t=document.createElement("canvas");t.width=w;t.height=h;const x=t.getContext("2d");x.drawImage(pic.canvas,0,0,w,h);
  const rgba=x.getImageData(0,0,w,h).data;aiWorker.postMessage({id:idx,w,h,rgba},[rgba.buffer])};
 aiWorker.onmessage=e=>{const m=e.data;
  if(m.type==="error"){aiBusy=false;$("aiBtn").textContent="AI DEPTH";S1.ai="BRIGHTNESS DEPTH";status();
   toast("AI depth could not load here — brightness depth stays on",6000);return}
  if(m.type!=="depth")return;const pic=queue[m.id],dh=m.dims[m.dims.length-2],dw=m.dims[m.dims.length-1];
  const near=new Float32Array(S*S);let lo=1e9,hi=-1e9;
  for(const v of m.data){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const sx=Math.min(dw-1,x/S*dw|0),sy=Math.min(dh-1,y/S*dh|0);
   near[y*S+x]=clamp((m.data[sy*dw+sx]-lo)/Math.max(1e-6,hi-lo),0,1)}
  const bright=brightnessNear(pic.canvas);
  for(let i=0;i<S*S;i++)near[i]=.72*near[i]+.28*bright[i];
  pic.near=near;pic.form=null;if(S1.pics[S1.cur]===pic){curForm=null;go(S1.cur,false)}
  idx++;sendNext()};
 aiWorker.onerror=()=>{aiBusy=false;$("aiBtn").textContent="AI DEPTH";toast("AI depth could not load here — brightness depth stays on",6000)};
 if(!queue.length){aiBusy=false;$("aiBtn").textContent="AI DEPTH";toast("Add your picture first, then press AI DEPTH");S1.ai="BRIGHTNESS DEPTH";status();return}
 sendNext()}
$("aiBtn").onclick=runAI;
/* boot */
if(MOBILE){document.querySelector('#segDraw [data-v=marks]').classList.remove("on")}
S1.pics=demos();go(0,false);frame();
setTimeout(()=>$("hint").style.opacity=0,14000);
