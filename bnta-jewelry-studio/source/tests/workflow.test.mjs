import assert from 'node:assert/strict';
import {resolveObjectURL} from 'node:buffer';
import {create} from './harness.mjs';
const a=await create(),el=id=>a.byId.get(id),get=a.get;
assert.equal(get('step'),'path');assert(el('usePathBtn').disabled);assert(el('stepBuild').disabled);assert.equal(get('renderer.mode'),'software');
a.choose('draw','points');for(const x of [200,500,800]){el('pathCanvas').emit('pointerdown',{clientX:x,clientY:300});el('pathCanvas').emit('pointerup',{clientX:x,clientY:300});}
assert.equal(get('draft.nodes.length'),3);a.click('undoPathBtn');assert.equal(get('draft.nodes.length'),2);a.click('redoBtn');assert.equal(get('draft.nodes.length'),3);
a.click('clearPathBtn');assert(el('usePathBtn').disabled);
a.choose('draw','freehand');el('pathCanvas').emit('pointerdown',{clientX:200,clientY:300});for(const x of [300,400,500,600,800])el('pathCanvas').emit('pointermove',{clientX:x,clientY:300+x*.04});el('pathCanvas').emit('pointerup',{clientX:800,clientY:332});
a.click('usePathBtn');assert.equal(get('step'),'build');a.click('firstLinkBtn');assert.equal(get('project.pieces.length'),1);assert(get('renderer.renderedTriangles')>100);
a.edit('lengthNumber',30);a.edit('widthNumber',16);a.edit('bodyDepthNumber',6);a.choose('shape','hexagon');assert.equal(get('project.connector.thickness'),3);assert.equal(get('project.pieces[0].depth'),6);
a.click('addBtn');assert.equal(get('project.pieces[1].shape'),'oval','Adding uses next-link settings, not an accidental copy of selection');
a.edit('bodyDepthNumber',4);a.edit('liftNumber',2);a.edit('twistNumber',20);assert.equal(get('project.pieces[0].depth'),6);a.click('reset3dBtn');assert.equal(get('project.pieces[1].twist'),0);a.click('undoBtn');assert.equal(get('project.pieces[1].twist'),20);a.click('redoBtn');
const yaw=get('renderer.yaw');el('modelOverlay').emit('pointerdown',{clientX:200,clientY:200});el('modelOverlay').emit('pointermove',{clientX:260,clientY:220});el('modelOverlay').emit('pointerup',{clientX:260,clientY:220});assert.notEqual(get('renderer.yaw'),yaw);
a.choose('camera','side');assert.equal(get('renderer.pitch'),0);a.choose('camera','perspective');a.click('zoomInBtn');assert(get('renderer.zoom')>1);a.click('fitViewBtn');assert.equal(get('renderer.zoom'),1);
a.click('fillBtn');assert(el('actionDialog').open);a.accept();assert(get('pathProgress(project).filled'));
get('selectPiece(0)');const total=get('pathProgress(project).total');a.edit('lengthNumber',32);assert(Math.abs(get('pathProgress(project).used')-total)<.03);const count=get('project.pieces.length');a.click('splitBtn');assert.equal(get('project.pieces.length'),count+1);assert(get('pathProgress(project).filled'));a.click('undoBtn');
a.click('deleteBtn');assert(el('deleteDialog').open);a.click('confirmDeleteBtn');assert(!get('pathProgress(project).filled'));a.click('undoBtn');
a.click('saveBtn');const saved=JSON.parse(await resolveObjectURL(a.downloads.at(-1).url).text());assert.equal(saved.version,4);assert(saved.editor);a.click('reviewBtn');await a.settle();assert(!el('zipBtn').disabled);await a.click('zipBtn');assert(a.downloads.at(-1).name.endsWith('.zip'));
a.click('backBuildBtn');a.click('editPathBtn');a.click('cancelPathBtn');assert.equal(get('project.pieces.length'),saved.pieces.length);
a.click('newBtn');a.click('confirmNewBtn');el('jewelryType').value='ring';el('jewelryType').emit('change');a.choose('preset','circle');a.click('usePathBtn');a.click('fillBtn');a.accept();assert(get('project.closed'));a.edit('twistNumber',30);assert(!get('project.closed'));a.click('reviewBtn');await a.settle();assert(el('zipBtn').disabled);
a.click('backBuildBtn');a.click('balanceTwistBtn');assert(get('project.closed'));a.click('couponBtn');assert(a.downloads.at(-1).name.endsWith('.stl'));
await a.open(saved);assert.equal(get('project.pieces[0].depth'),6);assert(a.storage.has('bnta-join-project-v4'));
console.log('PASS: complete V4 draw, build, per-link editing, camera, fill preview, split/delete/refit, history, review, validated exports and JSON reopen workflow.');

