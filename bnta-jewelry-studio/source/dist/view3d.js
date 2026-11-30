import {normal,clamp} from './geometry.js';
import {worldMesh,vSub,vDot,applyPose} from './spatial.js';

export class View3D{
 constructor(canvas,softwareCanvas,overlay){
  this.canvas=canvas;this.softwareCanvas=softwareCanvas;this.overlay=overlay;this.yaw=-.55;this.pitch=.68;this.zoom=1;this.pan=[0,0];this.mode='software';this.items=[];this.path=[];this.showPath=true;this.diagnostic='';
  try{this.gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});if(!this.gl)throw Error('WebGL is unavailable');this.initializeGL();this.mode='webgl';}catch(e){this.diagnostic=String(e.message);this.gl=null;}
  this.ctx=softwareCanvas.getContext('2d');this.overlayCtx=overlay.getContext('2d');canvas.hidden=this.mode!=='webgl';softwareCanvas.hidden=this.mode!=='software';
  if(!this.gl&&!this.ctx)throw Error('The browser could not create a drawing surface. Open the downloaded HTML file in Chrome or Edge.');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.mode='software';canvas.hidden=true;softwareCanvas.hidden=false;this.render();});
  canvas.addEventListener('webglcontextrestored',()=>{try{this.gl=canvas.getContext('webgl');this.initializeGL();this.mode='webgl';canvas.hidden=false;softwareCanvas.hidden=true;this.update(this.items,this.path,this.selected);}catch{this.mode='software';}});
 }
 initializeGL(){
  const gl=this.gl;
  const vertex=`precision highp float;attribute vec3 pos;attribute vec3 nor;attribute vec3 color;uniform vec3 center;uniform vec3 right;uniform vec3 up;uniform vec3 eye;uniform vec2 pan;uniform float scale;uniform float aspect;uniform float distance;varying mediump vec3 vColor;void main(){vec3 p=pos-center;float z=dot(p,eye);float w=1.-z/distance;gl_Position=vec4(dot(p,right)/(scale*aspect)+pan.x*w,dot(p,up)/scale+pan.y*w,-z/distance*.5,w);vec3 n=normalize(nor);float light=.27+.55*max(0.,dot(n,normalize(vec3(-.4,-.5,1.))))+.22*max(0.,dot(n,normalize(vec3(.7,.1,.3))));float rim=pow(1.-abs(dot(n,eye)),3.)*.12;vColor=color*light+vec3(rim);}`;
  const fragment=`precision mediump float;varying mediump vec3 vColor;void main(){gl_FragColor=vec4(vColor,1.);}`;
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  this.program=program;this.buffer=gl.createBuffer();gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  for(const [i,key]of ['pos','nor','color'].entries()){const at=gl.getAttribLocation(program,key);if(at<0)throw Error('Missing shader attribute: '+key);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,3,gl.FLOAT,false,36,i*12);}
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);this.u=Object.fromEntries(['center','right','up','eye','scale','aspect','distance','pan'].map(k=>[k,gl.getUniformLocation(program,k)]));
 }
 update(items,path=[],selected=-1){
  this.items=items;this.path=path;this.selected=selected;this.triangles=[];const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],include=p=>p.forEach((x,k)=>{lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);});
  const data=[];for(const it of items){const base=[1,3,5].map(i=>parseInt(it.piece.color.slice(i,i+2),16)/255),color=it.index===selected?base.map(x=>Math.min(1,x*1.08+.05)):base,faces=it.local.previewFaces&&!it.mirror?(it.previewWorldFaces??=it.local.previewFaces.map(f=>f.map(p=>applyPose(p,it.pose3)))):worldMesh(it);for(const f of faces){const n=normal(f);this.triangles.push({f,n,color,index:it.index});for(const p of f){include(p);if(this.gl)data.push(...p,...n,...color);}}}
  for(const p of path)include(p);if(!Number.isFinite(lo[0])){lo.fill(-20);hi.fill(20);}this.center=lo.map((x,k)=>(x+hi[k])/2);this.extent=Math.max(...hi.map((x,k)=>x-lo[k]),25);this.minZ=lo[2];
  if(this.gl){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.count=data.length/9;}
  this.render();
 }
 camera(width,height){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),p=Math.sin(this.pitch),q=Math.cos(this.pitch);this.right=[c,s,0];this.up=[-s*p,c*p,q];this.eye=[s*q,-c*q,p];this.aspect=width/Math.max(1,height);this.scale=this.extent*.68/this.zoom/Math.min(this.aspect,1);this.distance=this.extent*3;}
 project(p,width=this.width,height=this.height){const v=vSub(p,this.center),z=vDot(v,this.eye),w=1-z/this.distance;return[(vDot(v,this.right)/(this.scale*this.aspect*w)+this.pan[0]+1)*width/2,(1-vDot(v,this.up)/(this.scale*w)-this.pan[1])*height/2,z];}
 render(){
  if(!this.center)return;const rect=this.overlay.getBoundingClientRect(),dpr=Math.min(globalThis.devicePixelRatio||1,2);this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);this.camera(this.width,this.height);
  for(const canvas of [this.canvas,this.softwareCanvas,this.overlay]){const w=Math.round(this.width*dpr),h=Math.round(this.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
  if(this.mode==='webgl'&&this.gl){const gl=this.gl;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.949,.961,.953,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);for(const k of ['center','right','up','eye'])gl.uniform3fv(this.u[k],this[k]);gl.uniform2fv(this.u.pan,this.pan);for(const k of ['scale','aspect','distance'])gl.uniform1f(this.u[k],this[k]);gl.drawArrays(gl.TRIANGLES,0,this.count||0);}else this.drawSoftware(dpr);
  this.drawOverlay(dpr);
 }
 drawSoftware(dpr){
  const ctx=this.ctx;if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#f2f5f3';ctx.fillRect(0,0,this.width,this.height);
  const light1=[-.336,-.421,.842],light2=[.911,.13,.391],tris=[];
  for(const t of this.triangles){if(vDot(t.n,this.eye)<-.01)continue;const points=t.f.map(p=>this.project(p));const light=.27+.55*Math.max(0,vDot(t.n,light1))+.22*Math.max(0,vDot(t.n,light2)),rim=(1-Math.abs(vDot(t.n,this.eye)))**3*.12,color=t.color.map(x=>Math.round(clamp(x*light+rim,0,1)*255));tris.push({points,z:points.reduce((s,p)=>s+p[2],0)/3,color});}
  tris.sort((a,b)=>a.z-b.z);for(const t of tris){ctx.fillStyle=ctx.strokeStyle='rgb('+t.color.join(',')+')';ctx.beginPath();ctx.moveTo(t.points[0][0],t.points[0][1]);ctx.lineTo(t.points[1][0],t.points[1][1]);ctx.lineTo(t.points[2][0],t.points[2][1]);ctx.closePath();ctx.fill();ctx.lineWidth=.35;ctx.stroke();}this.renderedTriangles=tris.length;
 }
 drawOverlay(dpr){
  const ctx=this.overlayCtx;if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,this.width,this.height);
  if(this.showPath&&this.path.length){ctx.beginPath();this.path.forEach((p,i)=>{const q=this.project(p);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});ctx.strokeStyle='#a98b46';ctx.lineWidth=1.4;ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([]);}
  for(const it of this.items){if(it.mirror)continue;const q=this.project(it.center3),selected=it.index===this.selected;ctx.beginPath();ctx.arc(q[0],q[1],selected?12:9,0,Math.PI*2);ctx.fillStyle=selected?'#143f3b':'#ffffffdf';ctx.fill();ctx.strokeStyle=selected?'#ffffff':'#72928b';ctx.lineWidth=selected?2:1;ctx.stroke();ctx.font=(selected?'bold ':'')+'11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=selected?'#fff':'#244943';ctx.fillText(String(it.index+1),q[0],q[1]);}
  const origin=[this.width-52,this.height-49];ctx.font='11px system-ui';for(const [v,label,color]of [[[1,0,0],'X','#b16d4a'],[[0,1,0],'Y','#4f8b72'],[[0,0,1],'Z','#627fae']]){const to=[origin[0]+vDot(v,this.right)*28,origin[1]-vDot(v,this.up)*28];ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...origin);ctx.lineTo(...to);ctx.stroke();ctx.fillText(label,to[0]+(to[0]-origin[0])*.25,to[1]+(to[1]-origin[1])*.25);}
 }
 pick(x,y){
  let selected=-1,depth=-Infinity;for(const t of this.triangles){if(vDot(t.n,this.eye)<0)continue;const [a,b,c]=t.f.map(p=>this.project(p)),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-8)continue;const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;if(u<0||v<0||u+v>1)continue;const z=a[2]*u+b[2]*v+c[2]*(1-u-v);if(z>depth){depth=z;selected=t.index;}}
  return selected;
 }
 preset(name){if(name==='top'){this.yaw=0;this.pitch=Math.PI/2;}else if(name==='side'){this.yaw=0;this.pitch=0;}else{this.yaw=-.55;this.pitch=.68;}this.render();}
 fit(){this.zoom=1;this.pan=[0,0];this.render();}
}
