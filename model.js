"use strict";
/* TOTAL 3D MODEL v2 — closed solid from one picture.
   Front surface from depth, back surface mirrored, side walls on silhouette = watertight.
   Forma lesson applied: solid clean texture at rest, particles only as a skin mode. */
const MV={open:false,yaw:.5,pitch:.25,zoom:1,auto:true,mode:"particles",thick:.85,cut:30,mesh:null,raf:0,
 mouse:{x:9,y:9},pic:null};
const mc=document.createElement("canvas");mc.id="mc";
const mwrap=document.createElement("div");mwrap.id="modelView";mwrap.hidden=true;
mwrap.innerHTML=`<div class="mv-head glass"><div><div class="mv-name">TOTAL PARTICLE OBJECT <span>V2</span></div>
<div class="mv-status" id="mvStatus"></div></div><button id="mvClose">✕ CLOSE</button></div>
<div class="mv-bar glass">
 <button data-m="particles" class="on">PARTICLES</button><button data-m="solid">SOLID</button><button data-m="wire">WIREFRAME</button>
 <button id="mvSpin" class="on">AUTO ROTATE</button>
 <label>THICKNESS<input type="range" id="mvThick" min="20" max="160" value="85"></label>
 <label>BG CUT<input type="range" id="mvCut" min="8" max="90" value="30"></label>
 <button id="mvObj">EXPORT OBJ</button><button id="mvPng">EXPORT PNG</button>
</div><div class="mv-hint">DRAG TO TURN FULL 360° · SCROLL TO ZOOM · FRONT + BACK + SIDES IN PARTICLES · MOVE MOUSE = LIQUID WAKE</div>`;
mwrap.appendChild(mc);document.body.appendChild(mwrap);
const mg=mc.getContext("webgl2",{antialias:true,preserveDrawingBuffer:true});
function mShader(t,s){const h=mg.createShader(t);mg.shaderSource(h,s);mg.compileShader(h);
 if(!mg.getShaderParameter(h,mg.COMPILE_STATUS))throw new Error(mg.getShaderInfoLog(h));return h}
const mProg=mg.createProgram();
mg.attachShader(mProg,mShader(mg.VERTEX_SHADER,`#version 300 es
precision highp float;in vec3 aPos;in vec3 aNor;in vec2 aUv;in vec3 aCol;in float aSeed;
uniform mat4 uM;uniform float uMode,uTime,uWake,uPx;uniform vec2 uMouse;
out vec3 vNor;out vec2 vUv;out vec3 vCol;out vec3 vPos;
void main(){vec3 p=aPos;
 if(uMode>0.5&&uMode<1.5){vec2 d=p.xy-uMouse;float e=exp(-dot(d,d)*5.)*uWake;
  vec2 tang=vec2(-d.y,d.x);
  p.xy+=(normalize(d+vec2(.001))*1.25+tang*1.45)*e*.14;
  p.z+=e*.08*sin(uTime*3.+aSeed*40.);
  float cyc=fract(uTime*.012*(.5+fract(aSeed*7.))+aSeed);
  p.x+=smoothstep(.1,.9,p.x)*cyc*.05;p.y+=sin(uTime*.8+aSeed*50.)*.004;}
 vec4 wp=uM*vec4(p,1.);gl_Position=wp;vPos=p;vNor=mat3(uM)*aNor;vUv=aUv;vCol=aCol;
 gl_PointSize=uPx*(0.8+0.5*fract(aSeed*13.));}`));
mg.attachShader(mProg,mShader(mg.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 vNor;in vec2 vUv;in vec3 vCol;in vec3 vPos;
uniform sampler2D uTex;uniform float uMode,uAlpha;out vec4 o;
void main(){if(uMode>0.5&&uMode<1.5&&length(gl_PointCoord*2.-1.)>1.)discard;
 vec3 base=uMode>0.5?vCol*1.3:texture(uTex,vUv).rgb;
 vec3 n=normalize(vNor);if(!gl_FrontFacing)n=-n;
 vec3 L=normalize(vec3(.5,.7,.8));float dif=max(dot(n,L),0.);
 float spec=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),36.)*.35;
 vec3 col=base*(.48+.68*dif)+spec;
 if(uMode>1.5)col=vec3(.55,.85,.9)*(.4+.6*dif);
 o=vec4(col,uAlpha);}`));
mg.linkProgram(mProg);mg.useProgram(mProg);
const MU={};for(let i=0;i<mg.getProgramParameter(mProg,mg.ACTIVE_UNIFORMS);i++){
 const n=mg.getActiveUniform(mProg,i).name;MU[n]=mg.getUniformLocation(mProg,n)}
let mTex=null;
function segmentMask(pic,cut){
 const d=pic.canvas.getContext("2d").getImageData(0,0,S,S).data;
 const corners=[[2,2],[S-3,2],[2,S-3],[S-3,S-3]].map(([x,y])=>{const i=(y*S+x)*4;return[d[i],d[i+1],d[i+2]]});
 const bg=[0,1,2].map(c=>corners.reduce((a,k)=>a+k[c],0)/4);
 let mask=new Uint8Array(S*S);
 for(let i=0;i<S*S;i++){const dist=Math.hypot(d[i*4]-bg[0],d[i*4+1]-bg[1],d[i*4+2]-bg[2]);
  mask[i]=d[i*4+3]>40&&dist>cut?1:0}
 /* majority cleanup */
 const m2=new Uint8Array(mask);
 for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){let n=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)n+=mask[(y+dy)*S+x+dx];
  m2[y*S+x]=n>=5?1:0}
 /* keep largest object only: drop speckles/islands */
 const seen=new Uint8Array(S*S);let best=[];
 for(let i=0;i<S*S;i++){if(!m2[i]||seen[i])continue;const comp=[],stack=[i];seen[i]=1;
  while(stack.length){const k=stack.pop();comp.push(k);const x=k%S,y=(k/S)|0;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;
    if(nx<0||ny<0||nx>=S||ny>=S)continue;const nk=ny*S+nx;
    if(m2[nk]&&!seen[nk]){seen[nk]=1;stack.push(nk)}}}
  if(comp.length>best.length)best=comp}
 const out=new Uint8Array(S*S);for(const k of best)out[k]=1;
 return{mask:out,data:d}}
function buildMesh(pic){
 const{mask,data}=segmentMask(pic,MV.cut),step=3,G=Math.floor(S/step);
 let bx0=S,bx1=0,by0=S,by1=0;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(mask[y*S+x]){bx0=Math.min(bx0,x);bx1=Math.max(bx1,x);by0=Math.min(by0,y);by1=Math.max(by1,y)}
 MV.fit={cx:(bx0+bx1)/S-1,cy:1-(by0+by1)/S,sc:Math.min(2.4,1.72/Math.max((bx1-bx0)/S*2,(by1-by0)/S*2,.01))};
 const near=pic.near,pos=[],nor=[],uv=[],col=[],idx=[];
 const fIdx=new Int32Array(G*G).fill(-1),bIdx=new Int32Array(G*G).fill(-1);
 const px=(x,y)=>{const i=(y*S+x)*4;return[data[i]/255,data[i+1]/255,data[i+2]/255]};
 for(let gy=0;gy<G;gy++)for(let gx=0;gx<G;gx++){
  const x=gx*step,y=gy*step;if(!mask[y*S+x])continue;
  const X=(x/S*2-1-MV.fit.cx)*MV.fit.sc,Y=(1-y/S*2-MV.fit.cy)*MV.fit.sc,half=MV.thick*(.16+.30*near[y*S+x])*Math.min(MV.fit.sc,1.4);
  fIdx[gy*G+gx]=pos.length/3;pos.push(X,Y,half);nor.push(0,0,1);uv.push(x/S,1-y/S);col.push(...px(x,y));
  bIdx[gy*G+gx]=pos.length/3;pos.push(X,Y,-half);nor.push(0,0,-1);uv.push(1-x/S,1-y/S);col.push(...px(S-1-x,y))}
 const quad=(a,b,c,d)=>{idx.push(a,b,c,a,c,d)};
 for(let gy=0;gy<G-1;gy++)for(let gx=0;gx<G-1;gx++){
  const a=fIdx[gy*G+gx],b=fIdx[gy*G+gx+1],c=fIdx[(gy+1)*G+gx+1],d=fIdx[(gy+1)*G+gx];
  if(a>=0&&b>=0&&c>=0&&d>=0)quad(d,c,b,a);
  const A=bIdx[gy*G+gx],B=bIdx[gy*G+gx+1],C=bIdx[(gy+1)*G+gx+1],D=bIdx[(gy+1)*G+gx];
  if(A>=0&&B>=0&&C>=0&&D>=0)quad(A,B,C,D)}
 /* side walls on every silhouette edge = closed solid */
 for(let gy=0;gy<G;gy++)for(let gx=0;gx<G;gx++){const f=fIdx[gy*G+gx];if(f<0)continue;const bk=bIdx[gy*G+gx];
  const nb=[[1,0],[-1,0],[0,1],[0,-1]];
  for(const[dx,dy]of nb){const nx=gx+dx,ny=gy+dy;
   if(nx>=0&&ny>=0&&nx<G&&ny<G&&fIdx[ny*G+nx]>=0)continue;
   /* boundary edge: use neighbour grid point position even if empty */
   const ex=clamp((gx+dx)*step,0,S-1),ey=clamp((gy+dy)*step,0,S-1);
   const X=(ex/S*2-1-MV.fit.cx)*MV.fit.sc,Y=(1-ey/S*2-MV.fit.cy)*MV.fit.sc,half=MV.thick*.10*Math.min(MV.fit.sc,1.4);
   const f2=pos.length/3;pos.push(X,Y,half);nor.push(dx,-dy,0);uv.push(ex/S,1-ey/S);col.push(...px(gx*step,gy*step));
   const b2=pos.length/3;pos.push(X,Y,-half);nor.push(dx,-dy,0);uv.push(1-ex/S,1-ey/S);col.push(...px(gx*step,gy*step));
   quad(f,bk,b2,f2)}}
 /* smooth normals from faces */
 const nArr=new Float32Array(pos.length);
 for(let i=0;i<idx.length;i+=3){const[a,b,c]=[idx[i],idx[i+1],idx[i+2]];
  const A=pos.slice(a*3,a*3+3),B=pos.slice(b*3,b*3+3),C=pos.slice(c*3,c*3+3);
  const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  for(const k of[a,b,c]){nArr[k*3]+=n[0];nArr[k*3+1]+=n[1];nArr[k*3+2]+=n[2]}}
 for(let i=0;i<nArr.length;i+=3){const l=Math.hypot(nArr[i],nArr[i+1],nArr[i+2])||1;
  nArr[i]/=l;nArr[i+1]/=l;nArr[i+2]/=l}
 const mesh={pos:new Float32Array(pos),nor:nArr,uv:new Float32Array(uv),col:new Float32Array(col),
  idx:new Uint32Array(idx),verts:pos.length/3,tris:idx.length/3};
 /* upload */
 const bind=(name,arr,size)=>{const buf=mg.createBuffer();mg.bindBuffer(mg.ARRAY_BUFFER,buf);
  mg.bufferData(mg.ARRAY_BUFFER,arr,mg.STATIC_DRAW);const loc=mg.getAttribLocation(mProg,name);
  mg.enableVertexAttribArray(loc);mg.vertexAttribPointer(loc,size,mg.FLOAT,false,0,0)};
 bind("aPos",mesh.pos,3);bind("aNor",mesh.nor,3);bind("aUv",mesh.uv,2);bind("aCol",mesh.col,3);
 const ib=mg.createBuffer();mg.bindBuffer(mg.ELEMENT_ARRAY_BUFFER,ib);
 mg.bufferData(mg.ELEMENT_ARRAY_BUFFER,mesh.idx,mg.STATIC_DRAW);
 if(mTex)mg.deleteTexture(mTex);mTex=mg.createTexture();mg.bindTexture(mg.TEXTURE_2D,mTex);
 mg.texImage2D(mg.TEXTURE_2D,0,mg.RGBA,mg.RGBA,mg.UNSIGNED_BYTE,pic.canvas);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_MIN_FILTER,mg.LINEAR);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_S,mg.CLAMP_TO_EDGE);
 mg.texParameteri(mg.TEXTURE_2D,mg.TEXTURE_WRAP_T,mg.CLAMP_TO_EDGE);
 MV.mesh=mesh;MV.particles=buildParticles(pic,mask,data);MV.bound=null;
 $("mvStatus").textContent=pic.name.toUpperCase()+" · "+mesh.verts.toLocaleString()+" VERTICES · "+
  mesh.tris.toLocaleString()+" TRIANGLES · "+MV.particles.count.toLocaleString()+" PARTICLES · TOTAL OBJECT";
 return mesh}
function buildParticles(pic,mask,data){
 const near=pic.near,list=[],edge=[];
 for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){if(!mask[y*S+x])continue;list.push(y*S+x);
  if(!mask[y*S+x+1]||!mask[y*S+x-1]||!mask[(y+1)*S+x]||!mask[(y-1)*S+x])edge.push(y*S+x)}
 const PN=MOBILE?80000:120000,pos=new Float32Array(PN*3),nor=new Float32Array(PN*3),
  uv=new Float32Array(PN*2),col=new Float32Array(PN*3),sd=new Float32Array(PN);
 const px=(x,y)=>{const i=(y*S+x)*4;return[data[i]/255,data[i+1]/255,data[i+2]/255]};
 for(let i=0;i<PN;i++){const r=rnd(),side=r<.46?1:r<.92?-1:0;
  const k=side===0?edge[(rnd()*edge.length)|0]:list[(rnd()*list.length)|0];
  const x=k%S,y=(k/S)|0,half=MV.thick*(.16+.30*near[k])*Math.min(MV.fit.sc,1.4);
  pos[i*3]=((x+rnd())/S*2-1-MV.fit.cx)*MV.fit.sc;pos[i*3+1]=(1-(y+rnd())/S*2-MV.fit.cy)*MV.fit.sc;
  pos[i*3+2]=side===0?(rnd()*2-1)*half:side*half;
  nor[i*3+2]=side||1;uv[i*2]=x/S;uv[i*2+1]=1-y/S;
  const c=side<0?px(S-1-x,y):px(x,y);col.set(c,i*3);sd[i]=rnd()}
 return{pos,nor,uv,col,sd,count:PN}}
function bindSet(set,isP){const bind=(name,arr,size)=>{const buf=mg.createBuffer();mg.bindBuffer(mg.ARRAY_BUFFER,buf);
  mg.bufferData(mg.ARRAY_BUFFER,arr,mg.STATIC_DRAW);const loc=mg.getAttribLocation(mProg,name);
  if(loc>=0){mg.enableVertexAttribArray(loc);mg.vertexAttribPointer(loc,size,mg.FLOAT,false,0,0)}};
 bind("aPos",set.pos,3);bind("aNor",set.nor,3);bind("aUv",set.uv,2);bind("aCol",set.col,3);
 bind("aSeed",isP?set.sd:new Float32Array(set.verts),1);
 if(!isP){const ib=mg.createBuffer();mg.bindBuffer(mg.ELEMENT_ARRAY_BUFFER,ib);
  mg.bufferData(mg.ELEMENT_ARRAY_BUFFER,set.idx,mg.STATIC_DRAW)}}
function mat4(){const cy=Math.cos(MV.yaw),sy=Math.sin(MV.yaw),cp=Math.cos(MV.pitch),sp=Math.sin(MV.pitch);
 const asp=mc.width/mc.height,s=MV.zoom*.78,f=1/Math.tan(.31);
 const m=new Float32Array(16);
 /* P * Rx * Ry * scale, column-major */
 const R=[cy,sp*sy,-cp*sy,0, 0,cp,sp,0, sy,-sp*cy,cp*cy,0, 0,0,-3.1,1];
 m[0]=f/asp*s*R[0];m[1]=f*s*R[1];m[2]=0;m[3]=-R[2]*s*.0;
 m[4]=f/asp*s*R[4];m[5]=f*s*R[5];m[6]=0;m[7]=0;
 m[8]=f/asp*s*R[8];m[9]=f*s*R[9];m[10]=-1.02;m[11]=-s*R[10]*0-0;
 /* simpler: build with explicit multiply below */
 const P=new Float32Array([f/asp,0,0,0, 0,f,0,0, 0,0,-1.02,-1, 0,0,-.2,0]);
 const M=new Float32Array([cy*s,sp*sy*s,-cp*sy*s,0, 0,cp*s,sp*s,0, sy*s,-sp*cy*s,cp*cy*s,0, 0,0,-3.1,1]);
 const out=new Float32Array(16);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++){let v=0;for(let k=0;k<4;k++)v+=P[k*4+r]*M[c*4+k];out[c*4+r]=v}
 return out}
function mFrame(){if(!MV.open)return;MV.raf=requestAnimationFrame(mFrame);
 const dpr=Math.min(2,devicePixelRatio||1);
 if(mc.width!==innerWidth*dpr){mc.width=innerWidth*dpr;mc.height=innerHeight*dpr}
 mg.viewport(0,0,mc.width,mc.height);
 const light=S1.paper==="light";
 mg.clearColor(light?.957:.02,light?.957:.02,light?.945:.024,1);
 mg.clear(mg.COLOR_BUFFER_BIT|mg.DEPTH_BUFFER_BIT);
 mg.enable(mg.DEPTH_TEST);mg.disable(mg.BLEND);
 if(MV.auto)MV.yaw+=.008;MV.wake=(MV.wake||0)*.94;
 mg.uniformMatrix4fv(MU.uM,false,mat4());
 mg.uniform1f(MU.uMode,MV.mode==="particles"?1:MV.mode==="wire"?2:0);
 mg.uniform1f(MU.uTime,performance.now()/1e3);
 mg.uniform2f(MU.uMouse,MV.mouse.x,MV.mouse.y);mg.uniform1f(MU.uWake,MV.wake||0);mg.uniform1f(MU.uPx,(MOBILE?3.4:4.3)*dpr);
 mg.uniform1i(MU.uTex,0);mg.uniform1f(MU.uAlpha,1);
 if(!MV.mesh)return;
 if(MV.mode==="particles"){if(MV.bound!=="p"){bindSet(MV.particles,true);MV.bound="p"}mg.drawArrays(mg.POINTS,0,MV.particles.count);
  /* FORMA CLARITY: clean textured object at rest; mouse wake fades it, liquid particles take over */
  const show=.94*(1-Math.min(1,MV.wake||0));
  if(show>.02){bindSet(MV.mesh,false);MV.bound="m";mg.uniform1f(MU.uMode,0);mg.uniform1f(MU.uAlpha,show);
   mg.enable(mg.BLEND);mg.blendFunc(mg.SRC_ALPHA,mg.ONE_MINUS_SRC_ALPHA);mg.depthMask(false);
   mg.drawElements(mg.TRIANGLES,MV.mesh.idx.length,mg.UNSIGNED_INT,0);
   mg.depthMask(true);mg.disable(mg.BLEND);mg.uniform1f(MU.uAlpha,1)}}
 else if(MV.mode==="wire"){if(MV.bound!=="w"){bindSet(MV.mesh,false);
   if(!MV.mesh.wire){const w=new Uint32Array(MV.mesh.idx.length*2);
    for(let i=0,j=0;i<MV.mesh.idx.length;i+=3){w[j++]=MV.mesh.idx[i];w[j++]=MV.mesh.idx[i+1];
     w[j++]=MV.mesh.idx[i+1];w[j++]=MV.mesh.idx[i+2];w[j++]=MV.mesh.idx[i+2];w[j++]=MV.mesh.idx[i]}
    MV.mesh.wire=w}
   const ib=mg.createBuffer();mg.bindBuffer(mg.ELEMENT_ARRAY_BUFFER,ib);
   mg.bufferData(mg.ELEMENT_ARRAY_BUFFER,MV.mesh.wire,mg.STATIC_DRAW);MV.bound="w"}
  mg.drawElements(mg.LINES,MV.mesh.wire.length,mg.UNSIGNED_INT,0)}
 else{if(MV.bound!=="m"){bindSet(MV.mesh,false);MV.bound="m"}mg.drawElements(mg.TRIANGLES,MV.mesh.idx.length,mg.UNSIGNED_INT,0)}}
function openModel(){const pic=S1.pics[S1.cur];if(!pic)return toast("Add a picture first");
 MV.pic=pic;MV.open=true;globalThis.__modelOpen=true;mwrap.hidden=false;buildMesh(pic);mFrame()}
function closeModel(){MV.open=false;globalThis.__modelOpen=false;mwrap.hidden=true;cancelAnimationFrame(MV.raf)}
$("mvClose").onclick=closeModel;
mwrap.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{MV.mode=b.dataset.m;
 mwrap.querySelectorAll("[data-m]").forEach(o=>o.classList.toggle("on",o===b))});
$("mvSpin").onclick=e=>{MV.auto=!MV.auto;e.target.classList.toggle("on",MV.auto)};
$("mvThick").oninput=e=>{MV.thick=e.target.value/100;if(MV.pic)buildMesh(MV.pic)};
$("mvCut").oninput=e=>{MV.cut=+e.target.value;if(MV.pic)buildMesh(MV.pic)};
let mDrag=null;
mc.addEventListener("pointerdown",e=>{mDrag={x:e.clientX,y:e.clientY};MV.auto=false;$("mvSpin").classList.remove("on");mc.setPointerCapture(e.pointerId)});
mc.addEventListener("pointermove",e=>{
 MV.mouse={x:(e.clientX/innerWidth*2-1)*1.4,y:(1-e.clientY/innerHeight*2)*1.4};MV.wake=Math.min(1,(MV.wake||0)+.25);
 if(!mDrag)return;MV.yaw+=(e.clientX-mDrag.x)*.01;MV.pitch=clamp(MV.pitch+(e.clientY-mDrag.y)*.01,-1.45,1.45);
 mDrag={x:e.clientX,y:e.clientY}});
mc.addEventListener("pointerup",()=>mDrag=null);
mc.addEventListener("wheel",e=>{e.preventDefault();MV.zoom=clamp(MV.zoom*Math.exp(-e.deltaY*.0012),.35,3.2)},{passive:false});
$("mvPng").onclick=()=>mc.toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);
 a.download="total-3d-model.png";a.click()});
$("mvObj").onclick=()=>{if(!MV.mesh)return;const m=MV.mesh;let s="# Particle Gather TOTAL 3D MODEL\n";
 for(let i=0;i<m.verts;i++)s+=`v ${m.pos[i*3].toFixed(4)} ${m.pos[i*3+1].toFixed(4)} ${m.pos[i*3+2].toFixed(4)} ${m.col[i*3].toFixed(3)} ${m.col[i*3+1].toFixed(3)} ${m.col[i*3+2].toFixed(3)}\n`;
 for(let i=0;i<m.verts;i++)s+=`vt ${m.uv[i*2].toFixed(4)} ${m.uv[i*2+1].toFixed(4)}\n`;
 for(let i=0;i<m.verts;i++)s+=`vn ${m.nor[i*3].toFixed(4)} ${m.nor[i*3+1].toFixed(4)} ${m.nor[i*3+2].toFixed(4)}\n`;
 for(let i=0;i<m.idx.length;i+=3)s+=`f ${m.idx[i]+1}/${m.idx[i]+1}/${m.idx[i]+1} ${m.idx[i+1]+1}/${m.idx[i+1]+1}/${m.idx[i+1]+1} ${m.idx[i+2]+1}/${m.idx[i+2]+1}/${m.idx[i+2]+1}\n`;
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/plain"}));
 a.download="total-3d-model.obj";a.click();toast("OBJ saved — closed solid with vertex colours")};
addEventListener("keydown",e=>{if(e.key==="Escape"&&MV.open)closeModel()});
