import {readFile,writeFile,readdir,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {zip} from './dist/geometry.js';
const root=resolve('.'),out=resolve('../outputs');await mkdir(out,{recursive:true});
const files=[{name:'BNTA_Jewelry_Studio.html',data:new Uint8Array(await readFile('.local/BNTA_Jewelry_Studio.html'))},{name:'README.md',data:await readFile('README.md','utf8')}];
async function walk(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){if(['.git','.local','node_modules'].includes(e.name))continue;const rel=prefix+e.name;if(e.isDirectory())await walk(resolve(dir,e.name),rel+'/');else files.push({name:'source/'+rel,data:new Uint8Array(await readFile(resolve(dir,e.name)))});}}
await walk(root);await writeFile(resolve(out,'BNTA_Jewelry_Studio.zip'),new Uint8Array(await zip(files).arrayBuffer()));await copyFile('.local/BNTA_Jewelry_Studio.html',resolve(out,'BNTA_Jewelry_Studio.html'));console.log(JSON.stringify({zip:resolve(out,'BNTA_Jewelry_Studio.zip'),app:resolve(out,'BNTA_Jewelry_Studio.html'),entries:files.length}));
