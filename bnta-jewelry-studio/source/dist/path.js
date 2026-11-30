import {body,mesh,newPiece,normalize,clamp,rad,normal,validate} from './geometry.js';
import {refineMesh,vAdd,vSub,vScale,vDot,vCross,matVec,matMul,transpose3,applyPose,frameAngle,identity3} from './spatial.js';

const pathDistance=(a,b)=>Math.hypot(...vSub(a,b));
const pathUnit=v=>vScale(v,1/(Math.hypot(...v)||1));
const pathSmooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function simplifyStroke(points,tolerance=2){
 if(points.length<3)return points;
 const a=points[0],b=points.at(-1),ab=vSub(b,a),dd=vDot(ab,ab);let index=0,d=0;
 for(let i=1;i<points.length-1;i++){const t=dd?clamp(vDot(vSub(points[i],a),ab)/dd,0,1):0,dist=pathDistance(points[i],vAdd(a,vScale(ab,t)));if(dist>d){d=dist;index=i;}}
 return d>tolerance?[...simplifyStroke(points.slice(0,index+1),tolerance).slice(0,-1),...simplifyStroke(points.slice(index),tolerance)]:[a,b];
}
export function smoothPath(nodes,closed=false){
 if(nodes.length<2)return [];
 const pts=nodes.map(p=>[p[0],p[1],p[2]||0]),result=[],n=pts.length;
 const at=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];
 for(let i=0;i<(closed?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),steps=Math.max(8,Math.ceil(pathDistance(b,c)/2));
  for(let j=0;j<steps;j++){const t=j/steps,t2=t*t,t3=t2*t;result.push(b.map((x,k)=>.5*((2*x)+(-a[k]+c[k])*t+(2*a[k]-5*x+4*c[k]-d[k])*t2+(-a[k]+3*x-3*c[k]+d[k])*t3)));}
 }
 result.push(closed?[...result[0]]:[...pts.at(-1)]);return result;
}
export function makePath(nodes,closed,span){
 if(nodes.length<(closed?3:2))throw Error(closed?'Draw a loop with at least three points.':'Draw a line with at least two points.');
 let clean=nodes.map(p=>[Number(p[0]),Number(p[1]),Number(p[2])||0]).filter((p,i,a)=>!i||pathDistance(p,a[i-1])>.01);
 if(closed&&pathDistance(clean[0],clean.at(-1))<1)clean.pop();
 if(clean.length<(closed?3:2))throw Error('Make the path a little larger.');
 const samples=smoothPath(clean,closed),lo=[0,1,2].map(k=>Math.min(...samples.map(p=>p[k]))),hi=[0,1,2].map(k=>Math.max(...samples.map(p=>p[k]))),extent=Math.max(hi[0]-lo[0],hi[1]-lo[1]);
 if(extent<.1)throw Error('Draw a longer path.');
 const scale=clamp(Number(span)||100,15,250)/extent,center=lo.map((v,i)=>(v+hi[i])/2);
 clean=clean.map(p=>vScale(vSub(p,center),scale));
 return {nodes:clean,points:smoothPath(clean,closed),closed:!!closed,span:clamp(Number(span)||100,15,250)};
}
const pathCache=new Map();
export function pathMetrics(path){
 const key=JSON.stringify([path.points,path.closed]);if(pathCache.has(key))return pathCache.get(key);
 const pts=path.points,cumulative=[0];for(let i=1;i<pts.length;i++)cumulative.push(cumulative.at(-1)+pathDistance(pts[i],pts[i-1]));
 const total=cumulative.at(-1);if(total<.01)throw Error('The path is too short.');
 const velocity=pts.map((p,i)=>{if(path.closed&&(i===0||i===pts.length-1))return vScale(vSub(pts[1],pts.at(-2)),1/(cumulative[1]+total-cumulative.at(-2)));const a=Math.max(0,i-1),b=Math.min(pts.length-1,i+1);return vScale(vSub(pts[b],pts[a]),1/(cumulative[b]-cumulative[a]||1));});
 function sample(s){s=clamp(s,0,total);let lo=0,hi=pts.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(cumulative[m]>s)hi=m;else lo=m;}const span=cumulative[hi]-cumulative[lo],t=(s-cumulative[lo])/(span||1),t2=t*t,t3=t2*t;return pts[lo].map((x,k)=>(2*t3-3*t2+1)*x+(-2*t3+3*t2)*pts[hi][k]+(t3-2*t2+t)*span*velocity[lo][k]+(t3-t2)*span*velocity[hi][k]);}
 function tangent(s){const e=Math.min(.02,total/2000);if(path.closed&&(s<e||s>total-e)){const a=sample((s-e+total)%total),b=sample((s+e)%total);return pathUnit(vSub(b,a));}return pathUnit(vSub(sample(s+e),sample(s-e)));}
 const result={total,sample,tangent};pathCache.set(key,result);if(pathCache.size>6)pathCache.delete(pathCache.keys().next().value);return result;
}
export function pathProgress(project){const total=project.path?pathMetrics(project.path).total:0,used=project.pieces.reduce((s,p)=>s+p.length,0),remaining=Math.max(0,total-used),twist=project.pieces.reduce((s,p)=>s+(p.twist||0),0),rollError=Math.abs(((twist%360)+540)%360-180);return{total,used,remaining,filled:total>0&&Math.abs(total-used)<.03,rollError};}
export function pathFrame(tangent,roll=0){const x=pathUnit(tangent),up=Math.abs(x[2])>.95?[0,1,0]:[0,0,1],y=pathUnit(vCross(up,x)),z=vCross(x,y),c=Math.cos(roll),s=Math.sin(roll),yy=vAdd(vScale(y,c),vScale(z,s)),zz=vAdd(vScale(z,c),vScale(y,-s));return[x[0],yy[0],zz[0],x[1],yy[1],zz[1],x[2],yy[2],zz[2]];}
export function minimumLink(project){return Math.max(8,project.connector.depth*2+3);}
export function allocateLengths(total,weights,min,max=60){
 if(total<weights.length*min-1e-6||total>weights.length*max+1e-6)throw Error('The path needs a different number of links for this length.');
 let lo=0,hi=Math.max(total,1);for(let n=0;n<70;n++){const m=(lo+hi)/2,sum=weights.reduce((s,w)=>s+clamp(w*m,min,max),0);if(sum<total)lo=m;else hi=m;}
 const values=weights.map(w=>clamp(w*(lo+hi)/2,min,max));let residual=total-values.reduce((s,x)=>s+x,0);for(let i=0;i<values.length;i++){const delta=clamp(residual,min-values[i],max-values[i]);values[i]+=delta;residual-=delta;}return values;
}
export function addPathLink(project,defaults={}){
 const p=structuredClone(project),progress=pathProgress(p),min=minimumLink(p);if(p.pieces.length>=32)throw Error('This design supports up to 32 links.');if(progress.remaining<min-.01)throw Error('The path is full. Select a long link and split it to add detail.');
 const desired=clamp(defaults.length||22,min,60);let length=Math.min(desired,progress.remaining);if(progress.remaining-length>0&&progress.remaining-length<min)length=progress.remaining<=60?progress.remaining:progress.remaining-min;
 if(p.path.closed&&p.pieces.length<2){const reserve=(2-p.pieces.length)*min;length=Math.min(length,progress.remaining-reserve);if(length<min)throw Error('This loop needs space for at least three links. Enlarge the path.');}
 p.pieces.push({...newPiece(p.pieces.length,p.type),...defaults,id:newPiece().id,length,turn:0,rise:0});return normalize(p);
}
export function fillPath(project,defaults={}){
 const p=structuredClone(project),{remaining}=pathProgress(p),min=minimumLink(p);if(remaining<.03)return p;
 if(remaining<min){if(p.pieces.length&&p.pieces.at(-1).length+remaining<=60){p.pieces.at(-1).length+=remaining;return normalize(p);}throw Error('Shorten a link to make space, or enlarge the path.');}
 const lower=Math.max(Math.ceil(remaining/60),p.path.closed?3-p.pieces.length:1),upper=Math.min(Math.floor(remaining/min),32-p.pieces.length);
 if(lower>upper)throw Error(p.pieces.length>=32?'The 32-link limit is reached. Lengthen existing links or reduce the path.':'There is no valid link count for this path. Change its size.');
 const desired=clamp(Math.round(remaining/(defaults.length||22)),lower,upper),counts=Array.from({length:upper-lower+1},(_,i)=>lower+i).sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired)||a-b);
 let first;
 for(const count of counts){const candidate=structuredClone(p);for(let i=0;i<count;i++)candidate.pieces.push({...newPiece(candidate.pieces.length,p.type),...defaults,id:newPiece().id,length:remaining/count,turn:0,rise:0});const normalized=normalize(candidate);first??=normalized;if(!validate(normalized).some(x=>x.level==='error'&&x.code!=='closure'))return normalized;}
 return first;
}
export function resizePathLink(project,index,length){
 const p=structuredClone(project),progress=pathProgress(p),min=minimumLink(p),n=p.pieces.length;length=clamp(length,min,60);
 if(progress.filled&&n>1){length=clamp(length,Math.max(min,progress.total-(n-1)*60),Math.min(60,progress.total-(n-1)*min));const other=allocateLengths(progress.total-length,p.pieces.filter((_,i)=>i!==index).map(x=>x.length),min);let j=0;p.pieces=p.pieces.map((x,i)=>({...x,length:i===index?length:other[j++]}));}
 else p.pieces[index].length=Math.min(length,progress.total-(progress.used-p.pieces[index].length));return normalize(p);
}
const pathShapeCache=new Map();
export function pathLayout(project,explode=0){
 const metrics=pathMetrics(project.path),progress=pathProgress(project),closed=project.path.closed&&progress.filled&&progress.rollError<.23,n=project.pieces.length,result=[];let start=0,roll=0;
 for(let i=0;i<n;i++){
  const piece=project.pieces[i],L=piece.length,T=project.connector.thickness,D=piece.depth,incoming=i>0||closed,outgoing=i<n-1||closed;
  const origin=metrics.sample(start),endWorld=metrics.sample(start+L),r0=pathFrame(metrics.tangent(start),roll),r1=pathFrame(metrics.tangent(start+L),roll+rad(piece.twist||0)),inv=transpose3(r0),pose3={position:vAdd(origin,[i*explode,0,0]),rotation:r0};
  let holes='none';if(!closed&&project.attachments!=='none'){if(i===0)holes='start';if(project.attachments==='ends'&&i===n-1)holes=i===0?'both':'end';}
  const key=JSON.stringify([project.path.points,project.path.closed,start,roll,{...piece,id:undefined,color:undefined},project.connector,incoming,outgoing,holes,project.holeDiameter]);let local=pathShapeCache.get(key);
  if(!local){
   const flat=body({...piece,turn:0},project.connector,incoming,outgoing,holes,project.holeDiameter),zone=Math.min(L*.4,project.connector.depth+project.connector.clearance+1),span=L-2*zone,s0=zone,s1=L-zone,st=start,baseRoll=roll;
   const tangent0=matVec(r0,[1,0,0]),tangent1=matVec(r1,[1,0,0]),a=vAdd(origin,vScale(tangent0,zone)),b=vAdd(endWorld,vScale(tangent1,-zone)),da=vSub(a,metrics.sample(st+s0)),db=vSub(b,metrics.sample(st+s1)),va=vScale(vSub(tangent0,metrics.tangent(st+s0)),span),vb=vScale(vSub(tangent1,metrics.tangent(st+s1)),span),lift=piece.lift||0;
   function center(s){if(s<=s0)return vAdd(origin,vScale(tangent0,s));if(s>=s1)return vAdd(endWorld,vScale(tangent1,s-L));const q=(s-s0)/span,q2=q*q,q3=q2*q;let c=metrics.sample(st+s);c=vAdd(c,vAdd(vScale(da,2*q3-3*q2+1),vScale(db,-2*q3+3*q2)));c=vAdd(c,vAdd(vScale(va,q3-2*q2+q),vScale(vb,q3-q2)));return vAdd(c,[0,0,lift*Math.sin(Math.PI*q)**2]);}
   function point(p){const s=p[0],q=clamp((s-s0)/span,0,1),envelope=(incoming?pathSmooth((s-s0)/(span/2)):1)*(outgoing?pathSmooth((s1-s)/(span/2)):1),z=(p[2]-T/2)*(T+(D-T)*envelope)/T;let world;
    if(s<=s0)world=vAdd(origin,matVec(r0,[s,p[1],z]));else if(s>=s1)world=vAdd(endWorld,matVec(r1,[s-L,p[1],z]));else{const tangent=pathUnit(vSub(center(s+.002),center(s-.002))),frame=pathFrame(tangent,baseRoll+rad(piece.twist||0)*pathSmooth(q));world=vAdd(center(s),matVec(frame,[0,p[1],z]));}return matVec(inv,vSub(world,origin));}
   let facesCache,previewCache,foldCache;
   local={...flat,end3:matVec(inv,vSub(endWorld,origin)),rotation:matMul(inv,r1),point,spatial:true,
    get faces(){if(!facesCache){const base=refineMesh(mesh(flat.outer,flat.holes,T),Math.min(2,L/10)),vertices=new Map();facesCache=base.map(f=>f.map(p=>{const k=p.join(',');if(!vertices.has(k))vertices.set(k,point(p));return vertices.get(k);}));}return facesCache;},
    get previewFaces(){if(!previewCache){const base=refineMesh(mesh(flat.outer,flat.holes,T),Math.min(6,L/3)),vertices=new Map();previewCache=base.map(f=>f.map(p=>{const k=p.join(',');if(!vertices.has(k))vertices.set(k,point(p));return vertices.get(k);}));}return previewCache;},
    get folded(){if(foldCache!==undefined)return foldCache;foldCache=false;const eps=.003;for(let j=1;j<20;j++)for(const u of [-.45,0,.45])for(const z of [0,T/2,T]){const p=[L*j/20,piece.width*u,z],v=point(p),d=[0,1,2].map(k=>{const q=[...p];q[k]+=eps;return vScale(vSub(point(q),v),1/eps);});if(vDot(vCross(d[0],d[1]),d[2])<.03){foldCache=true;return true;}}return false;}
   };pathShapeCache.set(key,local);if(pathShapeCache.size>40)pathShapeCache.delete(pathShapeCache.keys().next().value);
  }
  const world=p=>applyPose(local.point([p[0],p[1],T/2]),pose3),end3=applyPose(local.end3,pose3),endAngle=Math.atan2(r1[3],r1[0]);result.push({piece,index:i,pose3,pose:{x:pose3.position[0],y:pose3.position[1],a:Math.atan2(r0[3],r0[0])},local,outer:local.outer.map(p=>world(p).slice(0,2)),holes:local.holes.map(h=>h.map(p=>world(p).slice(0,2))),end3,end:end3.slice(0,2),endRotation:r1,endAngle,center3:world([L/2,0])});
  start+=L;roll+=rad(piece.twist||0);
 }
 return result;
}
export function pathClosure(project){const m=pathMetrics(project.path),p=pathProgress(project),start=m.sample(0),end=m.sample(p.used),gap=pathDistance(start,end),a=pathFrame(m.tangent(0)),b=pathFrame(m.tangent(p.used),rad(project.pieces.reduce((s,x)=>s+(x.twist||0),0))),angle=frameAngle(matMul(transpose3(a),b));return{gap,angle,height:end[2]-start[2],canClose:project.path.closed&&project.pieces.length>=3&&p.filled&&gap<.06&&angle<.23};}
