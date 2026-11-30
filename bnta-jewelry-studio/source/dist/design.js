import {newProject,newPiece,normalize,parseProject,connector,layout,validate,meshIntegrity,binarySTL,clamp} from './geometry.js';
import {makePath,pathMetrics,pathProgress,allocateLengths,minimumLink} from './path.js';
import {printMesh,meshBounds,previewWorldMesh} from './spatial.js';

export function emptyDraft(){return {nodes:[],structure:'open',type:'necklace',span:120,mode:'freehand'};}
export function cleanDraft(value){
 const d={...emptyDraft(),...value};
 if(!Array.isArray(d.nodes)||d.nodes.length>80||d.nodes.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||Math.abs(x)>2000)))throw Error('The saved drawing has invalid points. Open an earlier project copy.');
 d.structure=d.structure==='closed'?'closed':'open';d.type=['necklace','ring','bracelet','earrings'].includes(d.type)?d.type:'necklace';d.mode=['freehand','points','move'].includes(d.mode)?d.mode:'points';d.span=clamp(Number(d.span)||120,15,250);return d;
}
export function readDesign(text){
 const p=parseProject(text),e=p.editor;delete p.editor;
 let draft=e?.draft?cleanDraft(e.draft):emptyDraft(),step=e?.step==='path'?'path':p.path||p.pieces.length?'build':'path';
 const defaults=normalize({...newProject(p.type),connector:p.connector,pieces:[e?.defaults||{...newPiece(0,p.type),length:p.type==='ring'?16:22}]}).pieces[0];
 return {project:p,draft,step,defaults,editingPath:step==='path'&&!!(p.path||p.pieces.length),selected:clamp(Number.isInteger(e?.selected)?e.selected:0,-1,p.pieces.length-1),selectedNode:-1,exploded:false};
}
export function designFile(state){return {...structuredClone(state.project),editor:{draft:structuredClone(state.draft),step:state.step,editingPath:state.editingPath,selected:state.selected,defaults:structuredClone(state.defaults)}};}
export function geometryKey(p){return JSON.stringify({...p,name:undefined,editor:undefined,pieces:p.pieces.map(x=>({...x,id:undefined,color:undefined}))});}
export function connectorProposal(p,patch){
 const candidate=normalize({...p,connector:{...p.connector,...patch}}),changes=[];
 candidate.pieces.forEach((piece,i)=>{for(const key of ['width','length'])if(Math.abs(piece[key]-p.pieces[i][key])>.001)changes.push('Link '+(i+1)+' '+key+': '+p.pieces[i][key].toFixed(1)+' → '+piece[key].toFixed(1)+' mm');});
 if(candidate.path){const progress=pathProgress(candidate);if(progress.used>progress.total+.03)throw Error('This connection needs longer links than fit on the path. Enlarge the path or remove links before increasing insertion length.');if(pathProgress(p).filled&&Math.abs(progress.used-progress.total)>.03)throw Error('This connection would change the filled path. Change the path or link count first.');}
 return {candidate,changes};
}
export function balanceTwist(p,index){
 const q=structuredClone(p);if(!q.path?.closed||index<0)throw Error('Select a link in a closed path.');const total=q.pieces.reduce((s,x)=>s+x.twist,0),correction=Math.round(total/360)*360-total;
 const next=q.pieces[index].twist+correction;if(next<-90||next>90)throw Error('The correction exceeds this link’s ±90° limit. Reduce twist on other links first.');q.pieces[index].twist=next;return normalize(q);
}
export function sizeDraft(draft,mode,target,width=14,clearance=2){
 let d=cleanDraft(draft);if(!Number.isFinite(target)||target<=0)throw Error('Enter a positive size in millimeters.');
 if(mode==='span'){d.span=clamp(target,15,250);return d;}
 if(d.nodes.length<2){d.nodes=mode==='length'?[[-70,0,0],[70,0,0]]:Array.from({length:8},(_,i)=>[65*Math.cos(i*Math.PI/4),65*Math.sin(i*Math.PI/4),0]);d.structure=mode==='length'?'open':'closed';}
 const path=makePath(d.nodes,d.structure==='closed',d.span);let factor;
 if(mode==='length')factor=target/pathMetrics(path).total;
 else{if(d.structure!=='closed')throw Error('Choose a closed loop to size its opening.');const radius=Math.min(...path.points.map(p=>Math.hypot(p[0],p[1])));if(radius<1)throw Error('The path crosses the center. Draw a simple loop before sizing its opening.');const opening=mode==='wrist'?target/Math.PI+2*clearance:target;factor=(opening+width)/(2*radius);}
 const span=d.span*factor;if(span<15||span>250)throw Error('That size is outside the 15–250 mm path-span range. Change the form or requested size.');d.span=span;return d;
}
export function openingEstimate(items){
 if(!items.length)return null;let distance=Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const item of items)for(const face of previewWorldMesh(item)){for(const p of face){minZ=Math.min(minZ,p[2]);maxZ=Math.max(maxZ,p[2]);}for(let i=0;i<3;i++){const a=face[i],b=face[(i+1)%3],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(-(a[0]*dx+a[1]*dy)/(dx*dx+dy*dy||1),0,1);distance=Math.min(distance,Math.hypot(a[0]+dx*t,a[1]+dy*t));}}
 return {diameter:distance*2,height:maxZ-minZ};
}
export function packDesign(p,width=256,height=256){
 width=clamp(Number(width)||256,80,500);height=clamp(Number(height)||256,80,500);const plates=[];let plate={faces:[],parts:[],width,height},x=4,y=4,row=0;
 const put=(faces,name,index)=>{const b=meshBounds(faces),w=b.max[0]-b.min[0],h=b.max[1]-b.min[1];if(w>width-8||h>height-8)throw Error('Link '+(index+1)+' does not fit this bed. Increase the bed size or export separate links.');if(x+w>width-4){x=4;y+=row+5;row=0;}if(y+h>height-4){plates.push(plate);plate={faces:[],parts:[],width,height};x=4;y=4;row=0;}plate.faces.push(...faces.map(f=>f.map(([a,b,c])=>[a+x,b+y,c])));plate.parts.push({name,index,x,y,width:w,height:h});x+=w+5;row=Math.max(row,h);};
 for(const item of layout(p)){const fs=printMesh(item),name='link-'+String(item.index+1).padStart(2,'0');put(fs,name,item.index);if(p.type==='earrings'&&p.pair){const b=meshBounds(fs);put(fs.map(f=>f.map(([x,y,z])=>[b.max[0]-x,y,z]).reverse()),name+'-B',item.index);}}
 if(plate.parts.length)plates.push(plate);return plates;
}
export function computeJob({project,mode='check',selected=-1,bed={width:256,height:256}}){
 const p=normalize(project),issues=validate(p,{deep:true,meshCheck:true}),errors=issues.filter(x=>x.level==='error');
 if(mode==='check')return {issues};
 const blocked=mode==='selected'?errors.filter(x=>!x.links?.length||x.links.includes(selected)):errors;
 if(blocked.length)return {issues,blocked:true};
 if(mode==='plates'){const plates=packDesign(p,bed.width,bed.height);return {issues,plates:plates.map((plate,i)=>({parts:plate.parts,width:plate.width,height:plate.height,name:'plate-'+String(i+1).padStart(2,'0')+'.stl',data:binarySTL(plate.faces)}))};}
 const items=layout(p),files=[];
 if(mode==='selected'&&(selected<0||selected>=items.length))throw Error('Select a link before exporting.');
 for(const item of mode==='selected'?[items[selected]]:items){if(!meshIntegrity(item.local.faces).valid)throw Error('This link failed the final solid check.');const fs=printMesh(item),b=meshBounds(fs),name='link-'+String(item.index+1).padStart(2,'0');files.push({name:name+'.stl',data:binarySTL(fs)});if(mode!=='selected'&&p.type==='earrings'&&p.pair)files.push({name:name+'-B-mirrored.stl',data:binarySTL(fs.map(f=>f.map(([x,y,z])=>[b.max[0]-x,y,z]).reverse()))});}
 return {issues,files};
}
