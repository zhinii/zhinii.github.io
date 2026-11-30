# JOIN — BNTA Jewelry Path Studio

[Open the jewelry designer](https://zhinii.github.io/bnta-jewelry-studio/)

Draw an open or closed path, add connected links and customize their shape, length, width, depth, lift and twist. The model is rendered in 3D with WebGL or a software fallback. Save editable JSON projects and export STL parts.

No installation, account, API key or database is needed. Designs remain in the browser and in files students download.

## Version 4 repairs

Draft-safe saving and undo, current-mesh export checks, spatial path elevation, sizing aids, independent next-link settings, fill previews, twist balancing, recovery and bed-aware multi-plate exports.

[Repair record for all 40 findings](source/REPAIR_NOTES.md). Automated UI tests use a DOM/Canvas simulation; real device and physical assembly checks remain pending.

## Development

Editable code and tests are in `source/`. Run `npm test` from that folder. Run `node build-offline.mjs` to create the standalone application; copy its `.local/BNTA_Jewelry_Studio.html` to the `index.html` beside this README when publishing changes. GitHub Pages serves this folder from the existing repository.

See [the UI/UX review](source/UI_UX_REVIEW.md) for the workflow review, validation and remaining classroom checks.

Print a small joint test first. These are rigid joined modules; fit, retention and the assembly sequence need physical testing. STL exports preserve the actual 3D shape and may need supports.
