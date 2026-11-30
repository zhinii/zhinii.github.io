# JOIN — Jewelry Path Studio

Version 3 · BNTA

## Open the application

Unzip the download and open **BNTA_Jewelry_Studio.html** in Chrome or Edge. The app works offline. It needs no server, account, API key or internet connection.

The drawing board is a top view for sketching. After **Use this path**, the workspace displays a shaded, rotatable 3D model. WebGL is preferred; a software renderer also projects and shades the actual 3D triangles when hardware rendering is unavailable. The assembled jewelry does not fall back to a flat SVG view.

## Three steps

1. **Draw a path.** Choose the jewelry type and an open chain or closed loop. Draw freehand, place points or choose a simple form. Drag the dots to refine it. Set the longest dimension of the path in millimeters, then select **Use this path**.
2. **Add & shape links.** Add one link at a time or fill the path. Click a link in the model or bottom strip to change its shape, length, width, depth and color. Use **Sculpt in 3D** for lift and twist.
3. **Check & export.** Review geometry issues, download a fit test, save the editable JSON project and export the STL parts.

Drag the model to orbit. Shift-drag or right-drag to pan. Scroll or pinch to zoom. Top, Side and Fit view help inspect the geometry. Arrow keys orbit the focused model.

## How links follow the line

Each link occupies a length of the drawn path. Matching male/female ports stay aligned, and their dimensions are shared. Width and depth belong to each body. The body transitions to the common connector thickness near its ends.

**Lift / dip** raises or lowers the middle of a link while its ends stay on the path. **Twist to next link** rotates the outgoing port around the path tangent; following links inherit that orientation. The initial drawing is planar, while the resulting bodies can be three-dimensional.

When the path is full, changing one length redistributes the other link lengths to retain the overall form. Their widths, depths, shapes and colors remain individual. **Split link** makes two links within the same path length. **Finish path** can extend the final link to fill a small remainder.

Closed loops need at least three links and matching final and initial frames. The combined twist must return to the initial orientation. An unfinished or mismatched loop is identified in review.

## Saving and exporting

**Save project** downloads editable JSON. Open it later on any device. The browser's local copy is a convenience, not a portable backup. Version 1 and 2 projects remain supported; their older chain geometry stays intact until a new path is applied.

Exports include separate STL links plus the JSON and assembly notes in a ZIP, a selected-link STL, arranged parts, and a joint fit-test STL. A mirrored earring pair is available under Finishing. Colors are only a preview.

STLs preserve actual depth, lift and twist. Parts are translated to z=0 without flattening. Choose print orientation and supports in your slicer.

## Manufacturing limits

All dimensions are millimeters. Clearance is per side and requires calibration to the printer and material. These are rigid modules, not articulated chain links. Dovetails insert through local thickness and need tested retention against sliding; straight tenons need a tested friction fit or bonding. Frame alignment alone does not establish a feasible assembly sequence for a closed spatial loop. Test fit, assembly, strength and comfort before wearing, and use suitable purchased findings.

The sliding-dovetail and straight-tenon profiles are parametric adaptations inspired by the supplied STL, not automatic conversions of all its joint families. Sharp path curvature or extreme sculpting may be invalid; review identifies issues for revision.

## UI/UX review and tests

See **UI_UX_REVIEW.md** in `source/` for the full control/workflow review, changes, verification and remaining classroom checks.

The automated suites cover planar and spatial geometry, drawn-path placement, matched connections, loop closure, true 3D renderer inputs and fallback, camera selection, editing, saving/reopening and exports. A rendered test scene was visually inspected from the software renderer's recorded triangle output. The complete browser interface could not be visually verified in this execution environment, and tablet/screen-reader testing remains pending.

## Development

Source is included in `source/`, with no package dependencies. With Node.js:

```
cd source
npm test
node build-offline.mjs
node server.mjs
```

The build creates `source/.local/BNTA_Jewelry_Studio.html`. The development server prints its loopback URL.

## Publication

The GitHub Pages deployment lives at https://zhinii.github.io/bnta-jewelry-studio/. Its standalone `index.html` is generated from this source.
