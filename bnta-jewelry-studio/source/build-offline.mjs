import {readFile,writeFile,mkdir} from 'node:fs/promises';
const css=(await readFile('dist/style.css','utf8')).replace(/^@import[^;]+;/m,'');
const js=(await Promise.all(['geometry.js','spatial.js','path.js','design.js','view3d.js','app.js'].map(f=>readFile('dist/'+f,'utf8')))).map(s=>s.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
const worker=(await Promise.all(['geometry.js','spatial.js','path.js','design.js','worker.js'].map(f=>readFile('dist/'+f,'utf8')))).map(s=>s.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
let html=await readFile('dist/index.html','utf8');
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('<script type="module" src="app.js"></script>','<script type="module">globalThis.JOIN_WORKER_SOURCE='+JSON.stringify(worker)+';\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
await mkdir('.local',{recursive:true});await writeFile('.local/BNTA_Jewelry_Studio.html',html);console.log('Offline application created: .local/BNTA_Jewelry_Studio.html');
