import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {newProject,newPiece} from '../dist/geometry.js';
import {makePath,fillPath} from '../dist/path.js';
const strip=s=>s.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,'');
const code=(await Promise.all(['geometry.js','spatial.js','path.js','design.js','worker.js'].map(f=>readFile('dist/'+f,'utf8')))).map(strip).join('\n');new vm.Script(code);
const bootstrap="const {parentPort}=require('node:worker_threads');globalThis.self={postMessage:value=>parentPort.postMessage(value)};"+code+"\nparentPort.on('message',data=>self.onmessage({data}));";
function launch(){return new Worker(bootstrap,{eval:true});}
function request(worker,data){return new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);worker.postMessage(data);});}
const worker=launch();let p=newProject();p.pieces=[{...newPiece(),length:8,shape:'rectangle'}];p.holeDiameter=4;
const rejected=await request(worker,{id:1,project:p,mode:'selected',selected:0});assert.equal(rejected.id,1);assert(rejected.result.blocked);assert(rejected.result.issues.some(x=>x.code==='holes'));
p.pieces[0].length=22;const valid=await request(worker,{id:2,project:p,mode:'all'});assert.equal(valid.result.files.length,1);const data=valid.result.files[0].data;assert(data instanceof Uint8Array);assert.equal(data.length,84+50*new DataView(data.buffer).getUint32(80,true));await worker.terminate();
const pending=launch();p=fillPath({...newProject(),pieces:[],structure:'closed',attachments:'none',path:makePath(Array.from({length:8},(_,i)=>[65*Math.cos(i*Math.PI/4),65*Math.sin(i*Math.PI/4),0]),true,120)},{length:22,width:14,depth:3});let delivered=false;pending.on('message',()=>delivered=true);pending.postMessage({id:3,project:p,mode:'check'});await pending.terminate();assert(!delivered,'Cancelled worker cannot publish a stale result');
console.log('PASS: real background-thread computation, invalid-export block, binary STL transfer, standalone worker syntax and cancellation.');
