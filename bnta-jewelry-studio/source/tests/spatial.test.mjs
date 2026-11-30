import assert from 'node:assert/strict';
import {newProject,newPiece,layout,normalize,closure,parseProject,validate,circlePoint,plateMeshes,connector} from '../dist/geometry.js';
import {linkGeometry,matVec,applyPose,vAdd,vSub,worldMesh,meshBounds,printMesh,frameAngle,spatialOverlap} from '../dist/spatial.js';
function inspect(faces){const edges=new Map();let vol=0;for(const f of faces){const keys=f.map(p=>p.map(n=>Math.round(n*1e6)).join(','));assert.equal(new Set(keys).size,3,'Triangle collapsed during 3D deformation');for(let i=0;i<3;i++){const a=keys[i],b=keys[(i+1)%3],key=a<b?a+'|'+b:b+'|'+a,e=edges.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);}const[a,b,c]=f;vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}const bad=[...edges].filter(([,e])=>e[0]!==2||e[1]!==0);assert.equal(bad.length,0,JSON.stringify(bad.slice(0,3)));assert(vol>0,'Positive solid volume');return vol;}
const near=(a,b,tol=1e-5)=>assert(Math.hypot(...vSub(a,b))<tol,`${a} != ${b}`);
let n=0;
for(const family of ['dovetail','tenon'])for(const shape of ['oval','rectangle','hexagon','diamond'])for(const dir of [-1,1]){
 const p=newProject('necklace',family),link={...newPiece(),shape,length:30,width:14,depth:6,turn:20*dir,rise:25*dir,twist:35*dir};
 const g=linkGeometry(link,p.connector,true,true);assert(!g.folded);inspect(g.faces);
 // Entry mouth stays fixed in position, width, and shared depth.
 near(g.point([0,p.connector.neck/2+p.connector.clearance,p.connector.thickness]),[0,p.connector.neck/2+p.connector.clearance,p.connector.thickness/2]);
 // The outgoing tip is a rigid rotation/translation of the same profile.
 const tip=family==='dovetail'?p.connector.neck*1.6:p.connector.neck,a=link.turn*Math.PI/180,e=circlePoint(link.length,link.turn,1),q=[e[0]+p.connector.depth*Math.cos(a)-tip/2*Math.sin(a),e[1]+p.connector.depth*Math.sin(a)+tip/2*Math.cos(a),p.connector.thickness];
 near(g.point(q),vAdd(g.end3,matVec(g.rotation,[p.connector.depth,tip/2,p.connector.thickness/2])));
 const items=layout({...p,pieces:[link,{...newPiece(1),depth:2}]});near(items[0].end3,items[1].pose3.position);items[0].endRotation.forEach((x,i)=>assert(Math.abs(x-items[1].pose3.rotation[i])<1e-10));
 const exported=printMesh(items[0]),b=meshBounds(exported);near(b.min,[0,0,0]);assert(b.max[2]>p.connector.thickness+1,'STL includes the 3D bend');n++;
}
const curved=newProject();curved.pieces=[{...newPiece(),length:30,rise:25,twist:30,depth:6},{...newPiece(1),length:24,rise:-20,twist:-15,depth:4}];assert.equal(validate(curved,{deep:true}).filter(x=>x.level==='error').length,0,'Mating spatial links should not collide');
const same=layout(newProject())[0],copy={...same,worldFaces:undefined};assert(spatialOverlap(same,copy),'Identical overlapping solids must be detected');
const loop=newProject('ring','dovetail','closed');assert(loop.closed&&closure(loop).canClose);loop.pieces[0].twist=20;assert(!closure(loop).canClose,'Closure checks full 3D frame');assert(closure(loop).angle>1);
const p=newProject();p.pieces[0].depth=8;p.pieces.push({...newPiece(1),depth:2});const a=layout(p);assert.equal(a[0].local.point([0,0,3])[2],4);near(a[0].local.point([a[0].local.end[0]+2,0,3]),[a[0].local.end[0]+2,0,1.5]);assert(plateMeshes(p).every(e=>meshBounds(e.faces).min[2]>=-1e-9));
const legacy={...newProject(),version:1,connector:{...newProject().connector,thickness:4},pieces:[{id:'old',shape:'oval',length:22,width:14,turn:0,color:'#328f91'}]};const migrated=parseProject(JSON.stringify(legacy));assert.equal(migrated.version,4);assert.equal(migrated.pieces[0].depth,4);assert.equal(migrated.pieces[0].rise,0);assert.equal(migrated.pieces[0].twist,0);
let ports=0;
for(const family of ['dovetail','tenon'])for(const turn of [-60,-30,0,30,60])for(const length of [8,11,16,30])for(const neck of [3,6])for(const depth of [2.4,4]){
 const p=normalize({...newProject(),connector:{family,neck,depth,clearance:.3,thickness:3},pieces:[{...newPiece(),length,turn,width:16,depth:8,rise:30,twist:30}]}),co=connector(p.connector),piece=p.pieces[0],g=linkGeometry(piece,p.connector,true,true);
 if(g.folded)continue; // Impossible deformations must be blocked by validation.
 for(const q of [[0,co.w/2+co.c],[co.d+co.c,co.tip/2+co.c],[co.d+co.c,-co.tip/2-co.c],[0,-co.w/2-co.c]])near(g.point([...q,3]),[...q,1.5]);ports++;
 const open=layout(p)[0],closed=layout({...p,closed:true})[0];near(open.end3,closed.end3); // Joining ends must not move their frames.
}
console.log(`PASS: ${n} spatial solids, ${ports} rigid mortise configurations, watertightness/winding, depth transitions, 3D mating frames, collision detection, 3D loop closure, export height and v1 migration.`);
