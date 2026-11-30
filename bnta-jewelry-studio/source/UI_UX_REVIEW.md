# JOIN - UI/UX repair verification

Version 4.0.0 - 30 November 2026

The exhaustive review identified 40 findings: 3 P0, 10 P1 and 27 P2. Evidence comprised 24 reproduced failures, 2 measurements, 4 design judgments, 2 code risks and 8 code findings. [REPAIR_NOTES.md](REPAIR_NOTES.md) is the finding-by-finding repair record.

The three critical failures have automated regressions: undo preserves links after path editing, invalid/touching hanging holes cannot pass export, and changing selection cannot bypass the selected-link export check.

## Verification performed

| Suite | Coverage |
| --- | --- |
| geometry.test.mjs | 72 planar combinations, edges, winding, volume, transforms, JSON and STL. |
| spatial.test.mjs | 16 spatial solids, 89 rigid-mortise configurations, depth transitions, frames, collision and migration. |
| path.test.mjs | Scaling, allocation, split/fill, closure, spatial meshes and reopened paths. |
| renderer.test.mjs | XYZ geometry, WebGL/fallback, picking, numbered markers, stable selection buffers and projection. |
| workflow.test.mjs | Drawing, editing, fill confirmation, save/reopen, undo/redo, review and downloads in DOM/Canvas simulation. |
| design.test.mjs | All 16 default type/form combinations, invalid holes, export guards, drafts, corrupt metadata, elevation, sizing, twist and multi-plate packing. |
| usability.test.mjs | 23 adversarial UI regression scenarios plus markup and layout-rule assertions. |
| worker.test.mjs | Real Node worker-thread computation, invalid-export blocking, binary STL transfer, embedded-worker syntax and cancellation. |

The standalone package and embedded worker are syntax-checked. No external runtime assets or libraries are required.

## Performance evidence

Deep checks and exports run in a cancellable worker in supporting browsers. Editing uses cached preview geometry; selecting a link changes a shader uniform instead of rebuilding its mesh. Sliders are coalesced and number fields commit on change.

The final local DOM/Canvas simulation of a 17-link circular necklace measured selection at 27-39 ms and width edits at 198-246 ms. This excludes browser layout, painting and hardware behavior; it is not a tablet frame-rate result. Complex preview construction can still take noticeable time. When workers are unavailable, computation falls back to the main thread.

## Remaining checks

Browser control was unavailable during this repair pass. These checks are not claimed as completed:

1. Rendered layout at 200% zoom and narrow/short viewports, including dialogs and virtual keyboards.
2. Touch gestures on classroom tablets, keyboard-only navigation and screen-reader announcements.
3. A student completing draw, add three links, change the second link's depth, rotate, save and reopen without coaching.
4. Printer-specific clearance, hanging-hole strength, retention and a physically possible closed-loop assembly sequence.

The UI distinguishes mesh checks from fit/assembly readiness. Bilingual terminology is a glossary, not a fully translated interface. Sizing is an estimate. The tool provides two connector families and four body profiles; arbitrary profile importing, multiple-selection editing and pattern tools remain outside this repair.
