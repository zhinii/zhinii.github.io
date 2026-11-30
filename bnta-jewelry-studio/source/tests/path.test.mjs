import assert from 'node:assert/strict';
import {newProject,normalize,layout,validate,parseProject,closure,binarySTL} from '../dist/geometry.js';
import {makePath,pathMetrics,pathProgress,fillPath,addPathLink,resizePathLink,allocateLengths} from '../dist/path.js';
import {worldMesh,printMesh,vSub,matVec,vAdd,meshBounds} from '../dist/spatial.js';
const near=(a,b,tol=1e-5)=>assert(Math.hypot(...vSub(a,b))<tol,`${a} != ${b}`);
const nodes=Array.from({length:8},(_,i)=>[65*Math.cos(i*Math.PI/4),65*Math.sin(i*Math.PI/4),0]);
function design(type,span,closed=true){return normalize({...newProject(type),pieces:[],structure:closed?'closed':'open',path:makePath(closed?nodes:[[-80,0,0],[0,15,0],[80,0,0]],closed,span),attachments:closed?'none':'ends'});}
function solid(faces){const edges=new Map();let volume=0;for(const f of faces){const keys=f.map(p=>p.map(x=>Math.round(x*1e5)).join(','));assert(new Set(keys).size===3,'Collapsed triangle');for(let i=0;i<3;i++){const a=keys[i],b=keys[(i+1)%3],key=a<b?a+'|'+b:b+'|'+a,c=edges.get(key)||[0,0];c[0]++;c[1]+=a<b?1:-1;edges.set(key,c);}const[a,b,c]=f;volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}assert(volume>0);assert.equal([...edges.values()].filter(e=>e[0]!==2||e[1]!==0).length,0,'Mesh must be closed and consistently oriented');}
for(const [type,span,length,width]of [['ring',26,16,8],['bracelet',70,22,14]]){
 const p=fillPath(design(type,span),{length,width,depth:3});assert(pathProgress(p).filled);assert(p.closed&&closure(p).canClose);assert.equal(validate(p,{deep:true}).filter(x=>x.level==='error').length,0,type+' baseline should be valid');
 const items=layout(p);items.forEach((it,i)=>{near(it.end3,items[(i+1)%items.length].pose3.position);it.endRotation.forEach((x,k)=>assert(Math.abs(x-items[(i+1)%items.length].pose3.rotation[k])<1e-5));});solid(items[0].local.faces);
 const resized=resizePathLink(p,0,p.pieces[0].length+2);assert(pathProgress(resized).filled);assert.equal(resized.pieces[1].width,width);assert.equal(resized.pieces[1].depth,3);
 p.pieces[0].twist=30;const twisted=normalize(p);assert(!twisted.closed&&!closure(twisted).canClose);p.pieces.at(-1).twist=-30;assert(closure(normalize(p)).canClose);
}
const open=design('necklace',120,false);assert.equal(open.pieces.length,0);let p=addPathLink(open,{length:30,width:14,depth:5});assert.equal(p.pieces.length,1);assert(pathProgress(p).remaining>0);p=addPathLink(p,{length:30,width:14,depth:3});p.pieces[0].lift=2;p.pieces[0].twist=20;const items=layout(p);near(items[0].end3,items[1].pose3.position);solid(items[0].local.faces);assert(meshBounds(worldMesh(items[0])).max[2]>3);
const co=p.connector,q=[co.depth,co.neck*1.6/2,co.thickness/2];near(items[0].local.point([p.pieces[0].length+q[0],q[1],co.thickness]),vAdd(items[0].local.end3,matVec(items[0].local.rotation,q)));
const restored=parseProject(JSON.stringify(p));assert.deepEqual(restored.path,p.path);assert.equal(restored.pieces[0].lift,2);const stl=binarySTL(printMesh(items[0]));assert.equal(stl.byteLength,84+50*items[0].local.faces.length);assert.throws(()=>allocateLengths(10,[1,1],8));
const complete=fillPath(p,{length:22,width:14,depth:3});assert(pathProgress(complete).filled);assert(complete.pieces.length<=32);
const smallGap=structuredClone(complete);smallGap.pieces.at(-1).length-=1;const finished=fillPath(smallGap,{length:22,width:14,depth:3});assert(pathProgress(finished).filled);assert.equal(finished.pieces.length,smallGap.pieces.length,'Finish a small gap by extending the last link');
const smallLoop=fillPath(design('ring',15),{length:40,width:7.6,depth:3});assert(smallLoop.pieces.length>=3,'Closed paths require at least three links');
console.log('PASS: drawn-path scaling, add/fill, ring and bracelet closure, individual length redistribution, port frames, watertight 3D path solids, lift/twist exports, save/reopen and impossible allocation.');
