import {pathLayout,pathClosure,pathProgress} from './path.js';
import {linkGeometry,identity3,matMul,matVec,applyPose,frameAngle,vAdd,vScale,bounds3,printMesh,meshBounds,spatialOverlap} from './spatial.js';
// Millimeter geometry. Each link has a 3D body and two rigid connector frames.
export const VERSION=4;
export const COLORS=['#bc795b','#328f91','#677cb5','#caad60','#8c75a1','#679579','#bf748b'];
export const rad=d=>d*Math.PI/180;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const round=n=>Math.round(n*1e7)/1e7;
export const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function circlePoint(L,angle,t){const a=rad(angle);return Math.abs(a)<1e-7?[L*t,0]:[L/a*Math.sin(a*t),L/a*(1-Math.cos(a*t))];}
export function transform(p,pose){const c=Math.cos(pose.a),s=Math.sin(pose.a);return [pose.x+p[0]*c-p[1]*s,pose.y+p[0]*s+p[1]*c];}
export function connector(config){const w=config.neck,d=config.depth,c=config.clearance;return {w,d,c,tip:config.family==='dovetail'?w*1.6:w,minWidth:(config.family==='dovetail'?w*1.6:w)+2*c+2.4};}
export function newPiece(i=0,type='necklace'){return {id:globalThis.crypto?.randomUUID?.()||`p-${Date.now()}-${Math.random().toString(36).slice(2)}`,shape:'oval',length:type==='ring'?10.5:22,width:type==='ring'?8:14,depth:3,lift:0,turn:0,rise:0,twist:0,color:COLORS[i%COLORS.length]};}
export function newProject(type='necklace',family='dovetail',structure='open'){let p={version:VERSION,name:'Untitled design',type,structure,connector:{family,neck:3,depth:2.4,clearance:.2,thickness:3},guide:type==='ring'?19:type==='bracelet'?60:type==='earrings'?40:120,closed:false,attachments:structure==='closed'?'none':type==='earrings'?'start':'ends',holeDiameter:2.4,pair:false,pieces:[newPiece(0,type)]};if(structure==='closed'){p=fitLoop(p);p.closed=true;}return p;}
export function normalize(project){const p=structuredClone(project);p.version=VERSION;p.structure=p.structure==='closed'||(!p.structure&&p.closed)?'closed':'open';p.connector={family:p.connector?.family==='tenon'?'tenon':'dovetail',neck:clamp(Number(p.connector?.neck)||3,2,6),depth:clamp(Number(p.connector?.depth)||2.4,1.5,4),clearance:clamp(Number(p.connector?.clearance)||.2,.05,.5),thickness:clamp(Number(p.connector?.thickness)||3,2,8)};const co=connector(p.connector);p.pieces=p.pieces.map((x,i)=>({...x,id:typeof x.id==='string'?x.id:`p${i}`,shape:['oval','rectangle','hexagon','diamond'].includes(x.shape)?x.shape:'oval',length:clamp(Number(x.length)||22,Math.max(8,2*co.d+3),60),width:clamp(Number(x.width)||14,co.minWidth,40),depth:clamp(Number(x.depth)||p.connector.thickness,2,12),turn:clamp(Number(x.turn)||0,-60,60),rise:clamp(Number(x.rise)||0,-60,60),twist:clamp(Number(x.twist)||0,-90,90),lift:clamp(Number(x.lift)||0,-20,20),color:/^#[\da-f]{6}$/i.test(x.color)?x.color:COLORS[i%COLORS.length]}));p.guide=clamp(Number(p.guide)||60,p.type==='ring'?12:20,p.type==='ring'?30:250);p.holeDiameter=clamp(Number(p.holeDiameter)||2.4,1.5,4);p.name=String(p.name||'Untitled design').slice(0,80);if(p.path){if(!Array.isArray(p.path.points)||p.path.points.length<2||p.path.points.length>4000||p.path.points.some(v=>!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||Math.abs(x)>2000)))throw Error('This path contains invalid coordinates.');if(p.path.nodes&&(!Array.isArray(p.path.nodes)||p.path.nodes.length>80||p.path.nodes.some(v=>!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||Math.abs(x)>2000))))throw Error('This path has invalid control points.');p.path.closed=p.structure==='closed';
const extent=Math.max(...[0,1].map(k=>Math.max(...p.path.points.map(v=>v[k]))-Math.min(...p.path.points.map(v=>v[k]))));
if(!Number.isFinite(p.path.span)||p.path.span<15||p.path.span>250)p.path.span=clamp(extent||100,15,250);
if(!p.path.nodes?.length){const stride=Math.max(1,Math.ceil((p.path.points.length-1)/20));p.path.nodes=p.path.points.filter((_,i)=>i%stride===0);if(!p.path.closed&&p.path.nodes.at(-1)!==p.path.points.at(-1))p.path.nodes.push(p.path.points.at(-1));}
if(p.path.nodes.length<(p.path.closed?3:2)||p.path.nodes.some(node=>!p.path.points.some(point=>Math.hypot(...node.map((x,k)=>x-point[k]))<.06)))throw Error('The saved control points do not match the path. Open an earlier project copy.');
if(p.path.closed&&Math.hypot(...p.path.points[0].map((x,k)=>x-p.path.points.at(-1)[k]))>.06)throw Error('The saved loop endpoints do not meet. Open an earlier project copy or redraw its path.');
const progress=pathProgress(p);p.closed=p.path.closed&&progress.filled&&progress.rollError<.23&&p.pieces.length>=3;}return p;}
export function parseProject(text){let o;try{o=JSON.parse(text);}catch{throw Error("This file is not valid project JSON. Open a .json file saved by Jewelry Studio.");}if(!o||typeof o!=="object")throw Error("Choose a Jewelry Studio project file.");if(![1,2,3,VERSION].includes(o.version)||!['necklace','bracelet','ring','earrings'].includes(o.type)||!Array.isArray(o.pieces)||(o.pieces.length<1&&!o.path&&!o.editor)||o.pieces.length>32||!o.connector||o.pieces.some(p=>!p||typeof p!=='object'))throw Error('This is not a supported Jewelry Studio project.');const p=normalize(o);p.closed=!!p.closed;p.pair=!!p.pair;p.attachments=['none','start','ends'].includes(p.attachments)?p.attachments:'none';return p;}
function clean(poly){let out=[];for(const p of poly){const q=p.map(round);if(!out.length||Math.hypot(q[0]-out.at(-1)[0],q[1]-out.at(-1)[1])>1e-7)out.push(q);}if(out.length>1&&Math.hypot(out[0][0]-out.at(-1)[0],out[0][1]-out.at(-1)[1])<1e-7)out.pop();return out;}
export function signedArea(poly){return poly.reduce((a,p,i)=>a+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0)/2;}
export function pointInside(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function body(piece,config,incoming,outgoing,holeMode='none',holeDiameter=2.4){
 const co=connector(config),L=piece.length,W=piece.width,A=rad(piece.turn),endH=Math.max(co.minWidth/2,Math.min(W/2,W*.32));
 const count=piece.shape==='rectangle'&&Math.abs(A)<1e-6?1:32;
 const half=t=>{const f=piece.shape==='rectangle'?1:piece.shape==='diamond'?1-Math.abs(2*t-1):piece.shape==='hexagon'?Math.min(1,t*4,(1-t)*4):Math.sin(Math.PI*t);return endH+(W/2-endH)*f;};
 const at=(t,k)=>{const p=circlePoint(L,piece.turn,t),a=A*t;return[p[0]-Math.sin(a)*half(t)*k,p[1]+Math.cos(a)*half(t)*k];};
 const end=circlePoint(L,piece.turn,1),ct=Math.cos(A),st=Math.sin(A),ep=(x,y)=>[end[0]+x*ct-y*st,end[1]+x*st+y*ct];
 let outer=[];for(let i=0;i<=count;i++)outer.push(at(i/count,-1));
 if(outgoing)outer.push(ep(0,-co.w/2),ep(co.d,-co.tip/2),ep(co.d,co.tip/2),ep(0,co.w/2));
 for(let i=count;i>=0;i--)outer.push(at(i/count,1));
 if(incoming)outer.push([0,co.w/2+co.c],[co.d+co.c,co.tip/2+co.c],[co.d+co.c,-co.tip/2-co.c],[0,-co.w/2-co.c]);
 outer=clean(outer);if(signedArea(outer)<0)outer.reverse();
 const holes=[],holeErrors=[];const r=holeDiameter/2;const inset=r+1.6;
if(holeMode==='both'&&L<2*holeDiameter+4.2-1e-7){holeErrors.push('Two hanging holes need at least '+(2*holeDiameter+4.2).toFixed(1)+' mm of link length. Lengthen this link, reduce the hole diameter, or choose one hole.');holeMode='none';}
 for(const t of holeMode==='both'?[inset/L,1-inset/L]:holeMode==='start'?[inset/L]:holeMode==='end'?[1-inset/L]:[]){
   const center=circlePoint(L,piece.turn,t);const ring=Array.from({length:32},(_,i)=>{const a=-2*Math.PI*i/32;return[round(center[0]+r*Math.cos(a)),round(center[1]+r*Math.sin(a))];});
   if(ring.every(pt=>pointInside(pt,outer)))holes.push(ring);else holeErrors.push('A hanging hole does not fit inside the body. Increase length or width, or reduce the hole diameter.');
 }
 return {outer,holes,holeErrors,end,angle:A};
}
export function layout(project,explode=0){if(project.path)return pathLayout(project,explode);let pose3={position:[0,0,0],rotation:identity3()};const n=project.pieces.length;let result=[];for(let i=0;i<n;i++){
 const piece=project.pieces[i];const incoming=i>0||project.closed,outgoing=i<n-1||project.closed;
 let holes='none';if(!project.closed&&project.attachments!=='none'){if(i===0)holes='start';if(project.attachments==='ends'&&i===n-1)holes=i===0?'both':'end';}
 const local=linkGeometry(piece,project.connector,incoming,outgoing,holes,project.holeDiameter),projectPoint=p=>applyPose(local.point([p[0],p[1],project.connector.thickness/2]),pose3);
 const world={outer:local.outer.map(p=>projectPoint(p).slice(0,2)),holes:local.holes.map(h=>h.map(p=>projectPoint(p).slice(0,2)))};
 const end3=applyPose(local.end3,pose3),endRotation=matMul(pose3.rotation,local.rotation),endAngle=Math.atan2(endRotation[3],endRotation[0]);
 const center3=projectPoint(circlePoint(piece.length,piece.turn,.5));result.push({piece,index:i,pose:{x:pose3.position[0],y:pose3.position[1],a:Math.atan2(pose3.rotation[3],pose3.rotation[0])},pose3,local,...world,end:end3.slice(0,2),end3,endRotation,endAngle,center3});
 pose3={position:vAdd(end3,vScale(matVec(endRotation,[1,0,0]),explode)),rotation:endRotation};
 }return result;
}
export function closure(project){if(project.path)return pathClosure(project);const items=layout({...project,closed:false}),last=items.at(-1),gap=Math.hypot(...last.end3),angle=frameAngle(last.endRotation);return {gap,angle,height:last.end3[2],canClose:items.length>=3&&gap<.06&&angle<.23};}
export function bounds(items){const p=items.flatMap(x=>x.outer);return {minX:Math.min(...p.map(x=>x[0])),maxX:Math.max(...p.map(x=>x[0])),minY:Math.min(...p.map(x=>x[1])),maxY:Math.max(...p.map(x=>x[1]))};}
export function fitLoop(project){const p=structuredClone(project),radius=p.guide/2+Math.max(...p.pieces.map(x=>x.width))/2,minCount=Math.max(6,Math.ceil(2*Math.PI*radius/50));while(p.pieces.length<minCount)p.pieces.push(newPiece(p.pieces.length,p.type));const length=2*Math.PI*radius/p.pieces.length;if(length<Math.max(8,2*p.connector.depth+3)||length>60)throw Error('Use fewer links for this opening, or increase its size.');p.pieces=p.pieces.map(x=>({...x,length,turn:360/p.pieces.length,rise:0,twist:0}));p.structure='closed';p.closed=false;return normalize(p);}
function segments(poly){return poly.map((p,i)=>[p,poly[(i+1)%poly.length]]);}
function properCross(a,b,c,d){const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b),e=1e-5*Math.hypot(b[0]-a[0],b[1]-a[1]),f=1e-5*Math.hypot(d[0]-c[0],d[1]-c[1]);return ((u>e&&v<-e)||(u<-e&&v>e))&&((w>f&&z<-f)||(w<-f&&z>f));}
function selfIntersects(poly){const seg=segments(poly);for(let i=0;i<seg.length;i++)for(let j=i+2;j<seg.length;j++){if(i===0&&j===seg.length-1)continue;if(properCross(...seg[i],...seg[j]))return true;}return false;}
function strictlyInside(p,poly){for(const [a,b] of segments(poly)){const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)<1e-5)return false;}return pointInside(p,poly);}
function overlaps(a,b){const A=bounds([a]),B=bounds([b]);if(A.maxX<=B.minX+1e-5||B.maxX<=A.minX+1e-5||A.maxY<=B.minY+1e-5||B.maxY<=A.minY+1e-5)return false;for(const x of segments(a.outer))for(const y of segments(b.outer))if(properCross(...x,...y))return true;const interiorSamples=poly=>segments(poly).map(([p,q])=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(p[0]+q[0])/2-(q[1]-p[1])/d*.0001,(p[1]+q[1])/2+(q[0]-p[0])/d*.0001];});return [...a.outer,...interiorSamples(a.outer)].some(p=>strictlyInside(p,b.outer)&&!b.holes.some(h=>pointInside(p,h)))||[...b.outer,...interiorSamples(b.outer)].some(p=>strictlyInside(p,a.outer)&&!a.holes.some(h=>pointInside(p,h)));}
const integrityCache=new WeakMap();
export function meshIntegrity(faces){
 if(integrityCache.has(faces))return integrityCache.get(faces);
 const edges=new Map();let volume=0,degenerate=0,nonFinite=0;
 for(const f of faces){if(f.some(p=>p.some(x=>!Number.isFinite(x)))){nonFinite++;continue;}const keys=f.map(p=>p.map(x=>Math.round(x*1e6)).join(','));if(new Set(keys).size<3)degenerate++;for(let i=0;i<3;i++){const a=keys[i],b=keys[(i+1)%3],key=a<b?a+'|'+b:b+'|'+a,e=edges.get(key)||{n:0,w:0};e.n++;e.w+=a<b?1:-1;edges.set(key,e);}const[a,b,c]=f;volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
 const badEdges=[...edges.values()].filter(e=>e.n!==2||e.w!==0).length,result={valid:!!faces.length&&!badEdges&&!degenerate&&!nonFinite&&volume>1e-8,badEdges,degenerate,nonFinite,volume};integrityCache.set(faces,result);return result;
}
export function validate(project,{deep=false,meshCheck=deep}={}){
 const issues=[],items=layout(project),spatial=!!project.path||project.pieces.some(p=>p.rise||p.twist),add=(level,code,text,links=[])=>issues.push({level,code,text,links});
 for(const item of items){const i=item.index,local=item.local;
  for(const error of local.holeErrors||[])add('error','holes','Link '+(i+1)+': '+error,[i]);
  if(selfIntersects(local.outer)||local.folded)add('error','fold','Link '+(i+1)+' bends too tightly. Enlarge the path, use fewer longer links, narrow this link or reduce its lift/twist.',[i]);
  const r=Math.abs(item.piece.turn)>1e-5?item.piece.length/Math.abs(rad(item.piece.turn)):Infinity;if(r<item.piece.width/2+1)add('error','bend','Link '+(i+1)+' bends too tightly for its width.',[i]);
  if(meshCheck&&!meshIntegrity(local.faces).valid)add('error','mesh','Link '+(i+1)+' is not a closed, consistently oriented solid. Reduce sculpting or change its dimensions before exporting.',[i]);
 }
 if(!spatial||deep)for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)if(spatial?spatialOverlap(items[i],items[j]):overlaps(items[i],items[j]))add('error','overlap','Links '+(i+1)+' and '+(j+1)+' overlap. Narrow them or reshape the path at this location.',[i,j]);
 const cl=closure(project),progress=project.path?pathProgress(project):null;
 if(project.closed&&!cl.canClose)add('error','closure','The loop endpoints do not align. Edit the path or balance its total twist.');
 if(!items.length)add('error','empty','Add at least one link before exporting.');
 if(progress&&progress.used>progress.total+.03)add('error','overfull','Links exceed the path by '+(progress.used-progress.total).toFixed(1)+' mm. Enlarge the path, delete a link, or reduce insertion length.');
 else if(project.structure==='closed'&&!project.closed)add(project.path?'error':'note','closure',items.length<3?'A closed loop needs at least three links. Split a long link or enlarge the path.':progress?.filled?'Balance the total twist to align the last connector with the first.':'Fill the remaining path to complete this loop.');
 if(spatial)add('note','supports','Export preserves the 3D shape. Choose print orientation and supports in your slicer.');
 if(project.closed&&cl.canClose)add('note','assembly','End frames align. Assembly sequence and retention still need a physical test.');
 if(items.length>1)add('note','retention',project.connector.family==='dovetail'?'Dovetails slide through their local thickness. Test fit and secure against sliding before wearing.':'Straight tenons need a tested friction fit or bonding to remain assembled.');
 return issues;
}
// Trapezoid subdivision with shared horizontal breaks gives matching mesh edges,
// including holes. No boolean union of overlapping shells is used.
export function triangulate(outer,holes=[]){const contours=[outer,...holes],edges=contours.flatMap(segments);const ys=[...new Set(contours.flat().map(p=>round(p[1])))].sort((a,b)=>a-b);
 const xAt=(edge,y)=>Math.abs(edge[1][1]-edge[0][1])<1e-9?edge[0][0]:edge[0][0]+(y-edge[0][1])*(edge[1][0]-edge[0][0])/(edge[1][1]-edge[0][1]);
 const cuts=new Map(ys.map(y=>[y,[...new Set(edges.flatMap(e=>{if(y<Math.min(e[0][1],e[1][1])-1e-8||y>Math.max(e[0][1],e[1][1])+1e-8)return[];return Math.abs(e[1][1]-e[0][1])<1e-8?[round(e[0][0]),round(e[1][0])]:[round(xAt(e,y))];}))].sort((a,b)=>a-b)]));
 const tris=[];
 for(let i=0;i<ys.length-1;i++){const lo=ys[i],hi=ys[i+1],mid=(lo+hi)/2;if(hi-lo<1e-7)continue;const hits=edges.filter(e=>mid>Math.min(e[0][1],e[1][1])&&mid<Math.max(e[0][1],e[1][1])).map(e=>({e,x:xAt(e,mid)})).sort((a,b)=>a.x-b.x);
 for(let j=0;j+1<hits.length;j+=2){const l=hits[j].e,r=hits[j+1].e;const bl=round(xAt(l,lo)),br=round(xAt(r,lo)),tl=round(xAt(l,hi)),tr=round(xAt(r,hi));if(hits[j+1].x-hits[j].x<1e-7)continue;
 let poly=clean([[bl,lo],...cuts.get(lo).filter(x=>x>bl+1e-7&&x<br-1e-7).map(x=>[x,lo]),[br,lo],[tr,hi],...cuts.get(hi).filter(x=>x>tl+1e-7&&x<tr-1e-7).reverse().map(x=>[x,hi]),[tl,hi]]);
 const center=[round((bl+br+tl+tr)/4),round(mid)];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];if(Math.abs(cross(center,a,b))>1e-9)tris.push([center,a,b]);}
 }}return {tris,ys,cuts};
}
export function mesh(outer,holes,t){const {tris,ys,cuts}=triangulate(outer,holes),faces=[];for(const q of tris){faces.push(q.map(p=>[p[0],p[1],t]));faces.push([...q].reverse().map(p=>[p[0],p[1],0]));}
 for(const contour of [outer,...holes])for(const [a,b]of segments(contour)){
 let points;if(Math.abs(b[1]-a[1])<1e-8){const xs=cuts.get(round(a[1])).filter(x=>x>Math.min(a[0],b[0])+1e-7&&x<Math.max(a[0],b[0])-1e-7);if(b[0]<a[0])xs.reverse();points=[a,...xs.map(x=>[x,a[1]]),b];}
 else{const ymid=ys.filter(y=>y>Math.min(a[1],b[1])+1e-7&&y<Math.max(a[1],b[1])-1e-7);if(b[1]<a[1])ymid.reverse();points=[a,...ymid.map(y=>[round(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])),y]),b];}
 for(let i=0;i<points.length-1;i++){const [x,y]=points[i],[u,v]=points[i+1];if(Math.hypot(x-u,y-v)<1e-7)continue;faces.push([[x,y,0],[u,v,0],[u,v,t]],[[x,y,0],[u,v,t],[x,y,t]]);}
 }return faces;
}
export function normal(f){const a=f[0],b=f[1],c=f[2],u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...n);return n.map(x=>x/(d||1));}
export function binarySTL(faces){const out=new ArrayBuffer(84+50*faces.length),v=new DataView(out);const label=new TextEncoder().encode('BNTA Jewelry Studio | millimeters | print separate parts');new Uint8Array(out).set(label);v.setUint32(80,faces.length,true);faces.forEach((f,i)=>{const values=[...normal(f),...f.flat()];values.forEach((n,j)=>v.setFloat32(84+50*i+4*j,n,true));});return new Uint8Array(out);}
export function plateMeshes(project){const items=layout(project);let x=0,y=0,rowH=0;const pieces=[];for(const item of items){const local=printMesh(item),b=meshBounds(local),w=b.max[0],h=b.max[1];if(x+w>240){x=0;y+=rowH+5;rowH=0;}const faces=local.map(f=>f.map(p=>[p[0]+x,p[1]+y,p[2]]));pieces.push({name:`link-${String(item.index+1).padStart(2,'0')}.stl`,faces});x+=w+5;rowH=Math.max(rowH,h);}return pieces;}
// Uncompressed ZIP: browser-local downloads, no services or database.
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(bytes){let n=0xffffffff;for(const b of bytes)n=crcTable[(n^b)&255]^(n>>>8);return(n^0xffffffff)>>>0;}
export function zip(files){const enc=new TextEncoder(),parts=[],central=[];let offset=0;for(const f of files){const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,cs=crc(data);const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,cs,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);parts.push(h,data);const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,cs,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);ch.set(name,46);central.push(ch);offset+=h.length+data.length;}const centralSize=central.reduce((s,a)=>s+a.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});}
