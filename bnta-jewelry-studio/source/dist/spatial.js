import {body,circlePoint,mesh,connector,rad,clamp,normal} from './geometry.js';
export const identity3=()=>[1,0,0,0,1,0,0,0,1];
export const vAdd=(a,b)=>a.map((x,i)=>x+b[i]);
export const vSub=(a,b)=>a.map((x,i)=>x-b[i]);
export const vScale=(a,s)=>a.map(x=>x*s);
export const vDot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const vCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const matVec=(m,v)=>[0,1,2].map(i=>m[i*3]*v[0]+m[i*3+1]*v[1]+m[i*3+2]*v[2]);
export const matMul=(a,b)=>Array.from({length:9},(_,i)=>[0,1,2].reduce((s,k)=>s+a[Math.floor(i/3)*3+k]*b[k*3+i%3],0));
export const transpose3=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
export const rotX=a=>[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)];
export const rotY=a=>[Math.cos(a),0,Math.sin(a),0,1,0,-Math.sin(a),0,Math.cos(a)];
export const rotZ=a=>[Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a),0,0,0,1];
export const applyPose=(p,pose)=>vAdd(pose.position,matVec(pose.rotation,p));
export const frameAngle=m=>Math.acos(clamp((m[0]+m[4]+m[8]-1)/2,-1,1))*180/Math.PI;
function quat(m){const trace=m[0]+m[4]+m[8];let q,s;if(trace>0){s=Math.sqrt(trace+1)*2;q=[(m[7]-m[5])/s,(m[2]-m[6])/s,(m[3]-m[1])/s,s/4];}else if(m[0]>m[4]&&m[0]>m[8]){s=Math.sqrt(1+m[0]-m[4]-m[8])*2;q=[s/4,(m[1]+m[3])/s,(m[2]+m[6])/s,(m[7]-m[5])/s];}else if(m[4]>m[8]){s=Math.sqrt(1+m[4]-m[0]-m[8])*2;q=[(m[1]+m[3])/s,s/4,(m[5]+m[7])/s,(m[2]-m[6])/s];}else{s=Math.sqrt(1+m[8]-m[0]-m[4])*2;q=[(m[2]+m[6])/s,(m[5]+m[7])/s,s/4,(m[3]-m[1])/s];}return q;}
function qMatrix([x,y,z,w]){return[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];}
function interpolateFrame(a,b,t){let q=quat(a),r=quat(b),d=vDot(q,r);if(d<0){r=r.map(x=>-x);d=-d;}if(d>.9995){const v=q.map((x,i)=>x+t*(r[i]-x)),n=Math.hypot(...v);return qMatrix(v.map(x=>x/n));}const theta=Math.acos(clamp(d,-1,1)),s=Math.sin(theta);return qMatrix(q.map((x,i)=>(x*Math.sin((1-t)*theta)+r[i]*Math.sin(t*theta))/s));}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function hermite(a,b,da,db,t){const t2=t*t,t3=t2*t;return a.map((x,i)=>(2*t3-3*t2+1)*x+(-2*t3+3*t2)*b[i]+(t3-2*t2+t)*da[i]+(t3-t2)*db[i]);}
function edgeKey(a,b){const x=a.map(v=>Math.round(v*1e7)).join(','),y=b.map(v=>Math.round(v*1e7)).join(',');return x<y?x+'|'+y:y+'|'+x;}
export function refineMesh(input,maxEdge=3){let faces=input;for(let pass=0;pass<6;pass++){const marked=new Map();for(const f of faces)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3];if(Math.hypot(...vSub(a,b))>maxEdge)marked.set(edgeKey(a,b),vScale(vAdd(a,b),.5));}if(!marked.size)break;const next=[];for(const f of faces){const [a,b,c]=f,ab=marked.get(edgeKey(a,b)),bc=marked.get(edgeKey(b,c)),ca=marked.get(edgeKey(c,a));const n=+!!ab + +!!bc + +!!ca;if(n===0){next.push(f);continue;}if(n===3){next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);continue;}if(n===1){if(ab)next.push([a,ab,c],[ab,b,c]);else if(bc)next.push([b,bc,a],[bc,c,a]);else next.push([c,ca,b],[ca,a,b]);continue;}if(ab&&bc)next.push([b,bc,ab],[a,ab,c],[ab,bc,c]);else if(bc&&ca)next.push([c,ca,bc],[b,bc,a],[bc,ca,a]);else next.push([a,ab,ca],[c,ca,b],[ca,ab,b]);}faces=next;}return faces;}
const shapeCache=new Map(),baseMeshCache=new Map();
export function linkGeometry(piece,config,incoming,outgoing,holeMode='none',holeDiameter=2.4){
 const key=JSON.stringify([piece.shape,piece.length,piece.width,piece.depth??config.thickness,piece.turn,piece.rise||0,piece.twist||0,config,incoming,outgoing,holeMode,holeDiameter]);if(shapeCache.has(key))return shapeCache.get(key);
 const flat=body(piece,config,incoming,outgoing,holeMode,holeDiameter),L=piece.length,yaw=rad(piece.turn),pitch=rad(piece.rise||0),roll=rad(piece.twist||0),T=config.thickness,D=piece.depth??T,spatial=Math.abs(pitch)+Math.abs(roll)>1e-8;
 const endpoint=[...flat.end,0],rotation=matMul(matMul(rotZ(yaw),rotY(-pitch)),rotX(roll)),extra=matMul(rotation,rotZ(-yaw));
 const ref=s=>[...circlePoint(L,piece.turn,s/L),0];
 function coordinate(p){if(Math.abs(yaw)<1e-8)return {s:p[0],u:p[1]};const R=L/yaw,angle=Math.atan2(p[0]/R,1-p[1]/R),s=angle/yaw*L,c=ref(s);return{s,u:-(p[0]-c[0])*Math.sin(angle)+(p[1]-c[1])*Math.cos(angle)};}
 // Reserve the complete connector, including the wider back of the mortise.
 // Arc coordinates vary across its width, especially on short curved links.
 const co=connector(config),zone=Math.min(L*.42,config.depth+config.clearance+.8);
 const entryPoints=[[0,co.w/2+co.c],[0,-co.w/2-co.c],[co.d+co.c,co.tip/2+co.c],[co.d+co.c,-co.tip/2-co.c]];
 const exitPoints=[[0,co.w/2],[0,-co.w/2],[co.d,co.tip/2],[co.d,-co.tip/2]].map(([x,y])=>vAdd(endpoint,matVec(rotZ(yaw),[x,y,0])));
 const requiredStart=Math.max(zone,...entryPoints.map(p=>coordinate(p).s+.25));
 const requiredEnd=Math.min(L-zone,...exitPoints.map(p=>coordinate(p).s-.25));
 const limited=requiredEnd-requiredStart<.5,s0=Math.min(requiredStart,requiredEnd-.5),s1=requiredEnd,span=s1-s0;
 let end3=endpoint;if(Math.abs(pitch)>1e-8){end3=[0,0,0];const count=160;for(let i=0;i<count;i++){const t=(i+.5)/count,a=yaw*t,b=pitch*smooth((L*t-s0)/span);end3=vAdd(end3,vScale([Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)],L/count));}}
 const a=ref(s0),b=vAdd(end3,matVec(extra,vSub(ref(s1),endpoint))),fa=rotZ(yaw*s0/L),fb=matMul(extra,rotZ(yaw*s1/L)),da=vScale(matVec(fa,[1,0,0]),span),db=vScale(matVec(fb,[1,0,0]),span);
 function point(p){const {s,u}=coordinate(p),q=clamp((s-s0)/span,0,1),envelope=(incoming?smooth((s-s0)/(span/2)):1)*(outgoing?smooth((s1-s)/(span/2)):1);const z=(p[2]-T/2)*(T+(D-T)*envelope)/T;
   if(!spatial)return[p[0],p[1],z];
   if(s<=s0)return[p[0],p[1],z];
   if(s>=s1)return vAdd(end3,matVec(extra,vSub([p[0],p[1],z],endpoint)));
   const c=hermite(a,b,da,db,q),f=interpolateFrame(fa,fb,q);return vAdd(c,matVec(f,[0,u,z]));
 }
 let facesCache=null,foldCache=null;const result={...flat,end3,rotation,point,spatial,
 get faces(){if(!facesCache){const refined=spatial||Math.abs(D-T)>1e-8,baseKey=JSON.stringify([piece.shape,L,piece.width,piece.turn,config,incoming,outgoing,holeMode,holeDiameter,refined]);let base=baseMeshCache.get(baseKey);if(!base){base=mesh(flat.outer,flat.holes,T);if(refined)base=refineMesh(base,Math.min(3,L/8));baseMeshCache.set(baseKey,base);if(baseMeshCache.size>8)baseMeshCache.delete(baseMeshCache.keys().next().value);}const vertices=new Map();facesCache=base.map(f=>f.map(p=>{const k=p.join(',');if(!vertices.has(k))vertices.set(k,point(p));return vertices.get(k);}));}return facesCache;},
 get folded(){if(foldCache!==null)return foldCache;foldCache=limited&&(spatial||Math.abs(D-T)>1e-8);if(foldCache||!spatial)return foldCache;const eps=.001;for(let k=1;k<20;k++){const t=k/20,c=ref(L*t),ang=yaw*t;for(const side of [-.48,0,.48])for(const z of [0,T/2,T]){const p=[c[0]-Math.sin(ang)*piece.width*side,c[1]+Math.cos(ang)*piece.width*side,z];const origin=point(p),cols=[0,1,2].map(j=>{const q=[...p];q[j]+=eps;return vScale(vSub(point(q),origin),1/eps);});if(vDot(vCross(cols[0],cols[1]),cols[2])<.06){foldCache=true;return true;}}}return false;}
 };shapeCache.set(key,result);if(shapeCache.size>48)shapeCache.delete(shapeCache.keys().next().value);return result;
}
export function worldMesh(item){if(!item.worldFaces)item.worldFaces=item.local.faces.map(f=>f.map(p=>applyPose(p,item.pose3)));return item.worldFaces;}
export function meshBounds(faces){const b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(const f of faces)for(const p of f)for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],p[k]);b.max[k]=Math.max(b.max[k],p[k]);}return b;}
export function previewWorldMesh(item){return item.previewWorldFaces??=item.local.previewFaces?item.local.previewFaces.map(f=>f.map(p=>applyPose(p,item.pose3))):worldMesh(item);}
export function previewBounds3(items){const b=meshBounds(items.flatMap(previewWorldMesh));return{minX:b.min[0],maxX:b.max[0],minY:b.min[1],maxY:b.max[1],minZ:b.min[2],maxZ:b.max[2]};}
export function bounds3(items){const b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(const it of items){const a=meshBounds(worldMesh(it));for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],a.min[k]);b.max[k]=Math.max(b.max[k],a.max[k]);}}return{minX:b.min[0],maxX:b.max[0],minY:b.min[1],maxY:b.max[1],minZ:b.min[2],maxZ:b.max[2]};}
export function printMesh(item){const faces=item.local.faces,b=meshBounds(faces);return faces.map(f=>f.map(p=>vSub(p,b.min)));}
const boxOverlap=(a,b)=>a.min.every((v,i)=>v<b.max[i]-1e-5&&a.max[i]>b.min[i]+1e-5);
function looseBoxOverlap(a,b){return a.min.every((v,i)=>v<=b.max[i]+1e-6&&a.max[i]>=b.min[i]-1e-6);}
function tree(faces){const b=meshBounds(faces);if(faces.length<=12)return{b,faces};let axis=0;for(let k=1;k<3;k++)if(b.max[k]-b.min[k]>b.max[axis]-b.min[axis])axis=k;const sorted=[...faces].sort((a,c)=>a.reduce((s,p)=>s+p[axis],0)-c.reduce((s,p)=>s+p[axis],0)),mid=Math.floor(sorted.length/2);return{b,left:tree(sorted.slice(0,mid)),right:tree(sorted.slice(mid))};}
function segmentTriangle(p,q,f){const n=normal(f),d0=vDot(n,vSub(p,f[0])),d1=vDot(n,vSub(q,f[0]));if(!((d0>1e-5&&d1<-1e-5)||(d0<-1e-5&&d1>1e-5)))return false;const v=vAdd(p,vScale(vSub(q,p),d0/(d0-d1))),a=vSub(f[1],f[0]),b=vSub(f[2],f[0]),w=vSub(v,f[0]),aa=vDot(a,a),ab=vDot(a,b),bb=vDot(b,b),wa=vDot(w,a),wb=vDot(w,b),det=aa*bb-ab*ab;if(Math.abs(det)<1e-14)return false;const u=(bb*wa-ab*wb)/det,t=(aa*wb-ab*wa)/det;return u>1e-7&&t>1e-7&&u+t<1-1e-7;}
function treesCross(a,b){if(!looseBoxOverlap(a.b,b.b))return false;if(a.faces&&b.faces){for(const f of a.faces)for(const g of b.faces){for(let i=0;i<3;i++)if(segmentTriangle(f[i],f[(i+1)%3],g)||segmentTriangle(g[i],g[(i+1)%3],f))return true;}return false;}if(a.faces)return treesCross(a,b.left)||treesCross(a,b.right);if(b.faces)return treesCross(a.left,b)||treesCross(a.right,b);return treesCross(a.left,b.left)||treesCross(a.left,b.right)||treesCross(a.right,b.left)||treesCross(a.right,b.right);}
const rayDir=[.912870929,.365148372,.182574186];
function rayBox(p,b){let lo=0,hi=Infinity;for(let k=0;k<3;k++){let a=(b.min[k]-p[k])/rayDir[k],c=(b.max[k]-p[k])/rayDir[k];if(a>c)[a,c]=[c,a];lo=Math.max(lo,a);hi=Math.min(hi,c);}return hi>=lo;}
function rayTriangle(p,f){const e1=vSub(f[1],f[0]),e2=vSub(f[2],f[0]),h=vCross(rayDir,e2),det=vDot(e1,h);if(Math.abs(det)<1e-10)return null;const s=vSub(p,f[0]),u=vDot(s,h)/det;if(u<0||u>1)return null;const q=vCross(s,e1),v=vDot(rayDir,q)/det;if(v<0||u+v>1)return null;const t=vDot(e2,q)/det;return t>1e-6?t:null;}
function insideTree(p,t){const hits=[];function visit(node){if(!rayBox(p,node.b))return;if(node.faces){for(const f of node.faces){const x=rayTriangle(p,f);if(x!==null)hits.push(x);}}else{visit(node.left);visit(node.right);}}visit(t);hits.sort((a,b)=>a-b);return hits.filter((x,i)=>!i||x-hits[i-1]>1e-5).length%2===1;}
export function spatialOverlap(a,b){const fa=worldMesh(a),fb=worldMesh(b),ba=meshBounds(fa),bb=meshBounds(fb);if(!boxOverlap(ba,bb))return false;const ta=a.tree??=tree(fa),tb=b.tree??=tree(fb);if(treesCross(ta,tb))return true;const samples=faces=>{const out=[];for(let i=0;i<faces.length;i+=Math.max(1,Math.floor(faces.length/18))){const f=faces[i],center=vScale(vAdd(vAdd(f[0],f[1]),f[2]),1/3);out.push(vSub(center,vScale(normal(f),.0001)));}return out;};return samples(fa).some(p=>insideTree(p,tb))||samples(fb).some(p=>insideTree(p,ta));}
