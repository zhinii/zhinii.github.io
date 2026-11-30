import assert from 'node:assert/strict';
import {newProject,newPiece,normalize,layout,body,mesh,connector,closure,fitLoop,validate,binarySTL,parseProject,zip,signedArea} from '../dist/geometry.js';
function inspect(faces){const edges=new Map();let volume=0;for(const f of faces){const key=p=>p.map(n=>Math.round(n*1e6)).join(',');const v=f.map(key);assert.equal(new Set(v).size,3,'No collapsed triangle');for(let i=0;i<3;i++){let a=v[i],b=v[(i+1)%3],k=a<b?a+'|'+b:b+'|'+a;const e=edges.get(k)||{n:0,w:0};e.n++;e.w+=a<b?1:-1;edges.set(k,e);}const [a,b,c]=f;volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}const bad=[...edges].filter(([_,v])=>v.n!==2||v.w!==0);assert.equal(bad.length,0,`Watertight oriented mesh: ${JSON.stringify(bad.slice(0,3))}`);assert(volume>0);return volume;}
let checked=0;
for(const family of ['dovetail','tenon'])for(const shape of ['oval','rectangle','hexagon','diamond'])for(const turn of [-45,0,45])for(const ports of [[false,false,'both'],[true,true,'none'],[true,false,'end']]){
 const p=newProject('necklace',family),x={...newPiece(),shape,turn};const b=body(x,p.connector,...ports,2.4);const faces=mesh(b.outer,b.holes,3);const volume=inspect(faces),expected=(signedArea(b.outer)+b.holes.reduce((s,h)=>s+signedArea(h),0))*3;assert(Math.abs(volume-expected)<1e-4,`${volume} != ${expected}`);checked++;
}
const p=newProject();p.pieces.push({...newPiece(1),length:30,width:18,turn:30});let items=layout(p);assert.deepEqual(items[0].end,[items[1].pose.x,items[1].pose.y]);assert.equal(items[0].endAngle,items[1].pose.a);assert.equal(validate(p).filter(x=>x.level==='error').length,0,'Mating parts should not collide');
const loop=fitLoop(newProject('ring'));assert(closure(loop).canClose);loop.closed=true;assert.equal(validate(loop).filter(x=>x.level==='error').length,0,'Closed ring should be collision free');for(const item of layout(loop))inspect(mesh(item.local.outer,item.local.holes,loop.connector.thickness));
loop.pieces[0].length+=5;assert(validate(loop).some(x=>x.text.includes('no longer meets')));
const config=normalize({...p,connector:{...p.connector,neck:6},pieces:[{...newPiece(),width:1}]});assert(config.pieces[0].width>=connector(config.connector).minWidth);
const restored=parseProject(JSON.stringify(p));assert.equal(restored.pieces.length,2);assert.throws(()=>parseProject('{"version":2}'));
const stl=binarySTL(mesh(items[0].local.outer,items[0].local.holes,3));assert.equal(stl.length,84+50*new DataView(stl.buffer).getUint32(80,true));
const archive=new Uint8Array(await zip([{name:'test.stl',data:stl}]).arrayBuffer());assert.equal(new DataView(archive.buffer).getUint32(0,true),0x04034b50);
console.log(`PASS: ${checked} parameter combinations, watertight meshes, volumes, mating transforms, loop closure, project validation and binary exports.`);
