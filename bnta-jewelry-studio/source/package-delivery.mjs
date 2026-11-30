import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {zip} from './dist/geometry.js';
const root=resolve('.'),out=resolve('../outputs');await mkdir(out,{recursive:true});
const files=[{name:'BNTA_Jewelry_Studio.html',data:new Uint8Array(await readFile('.local/BNTA_Jewelry_Studio.html'))},{name:'README.md',data:await readFile('README.md','utf8')}];
const sourceFiles=['dist/index.html','dist/style.css','dist/app.js','dist/geometry.js','dist/spatial.js','dist/path.js','dist/design.js','dist/view3d.js','dist/worker.js','tests/geometry.test.mjs','tests/spatial.test.mjs','tests/path.test.mjs','tests/renderer.test.mjs','tests/workflow.test.mjs','tests/design.test.mjs','tests/usability.test.mjs','tests/worker.test.mjs','tests/harness.mjs','package.json','build-offline.mjs','package-delivery.mjs','server.mjs','.gitignore','README.md','UI_UX_REVIEW.md','REPAIR_NOTES.md'];
for(const rel of sourceFiles)files.push({name:'source/'+rel,data:new Uint8Array(await readFile(resolve(root,rel)))});
await writeFile(resolve(out,'BNTA_Jewelry_Studio.zip'),new Uint8Array(await zip(files).arrayBuffer()));await copyFile('.local/BNTA_Jewelry_Studio.html',resolve(out,'BNTA_Jewelry_Studio.html'));console.log(JSON.stringify({zip:resolve(out,'BNTA_Jewelry_Studio.zip'),app:resolve(out,'BNTA_Jewelry_Studio.html'),entries:files.length}));
