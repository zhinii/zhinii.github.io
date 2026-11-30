# JOIN - BNTA Jewelry Path Studio

Version 4.0.0 - 30 November 2026

[Open the designer](https://zhinii.github.io/bnta-jewelry-studio/)

Draw the overall form, build connected links, then check and export the parts. No account, API key or database is needed. The standalone build also works offline.

## Student workflow

1. **Draw a path.** Choose a jewelry type and open chain or closed loop. Draw freehand, place points or start from a simple form. Edit points with the mouse, keyboard or coordinate fields. Point elevation changes the spatial path. The drawing board is a top-view sketch, not a calibrated ruler.
2. **Set the size.** Use path span, total path length, a circular opening target, or wrist circumference and clearance. Initial opening estimates use the next-link width; the model reports an approximate projected opening. Noncircular and spatial forms need a physical fit check.
3. **Add and shape links.** Next-link settings are independent of the selected link. Add at the end, insert after a selection or preview a fitted fill. Edit each link's length, width, depth, profile, lift and twist. Shared connector dimensions keep male and female regions consistent. Changes that resize bodies require a preview confirmation.
4. **Check and export.** Background checks identify affected links. Every STL download validates the current geometry again. Save editable JSON, export individual parts or arrange them across beds of a chosen size. Print a connector fit test before the complete design.

The assembled model uses actual 3D triangles, through WebGL or a shaded software renderer. Drag to orbit; use Pan, two fingers, Shift-drag or right-drag to pan. Scroll or pinch to zoom. Top, Side and Fit provide standard views.

## Editing and recovery

Undo/Redo covers drawing, links and transitions between steps. Save project includes unfinished drawings and unapplied path edits. Reopening restores the draft.

The start screen offers Continue saved design or Start new. A small recovery history retains previous local copies when replacing work. Another tab changing the device copy pauses automatic overwriting. Downloaded JSON is the portable backup; browser storage can be cleared or unavailable.

Versions 1-3 remain supported. Old chain geometry stays intact until a new path is applied. Contradictory imported path data is rejected with a recovery message, retaining the current design.

## Geometry and manufacturing

All model dimensions are millimeters. A filled path redistributes other lengths when one link's length changes. Width, depth, profile and color remain individual. Split divides the current length. Delete explains compaction and offers refitting when feasible. Closed loops need at least three links and matching end frames; total twist and a balance action help resolve closure.

Lift changes the middle of a body. Twist changes the outgoing connector orientation. Point Z coordinates move the path itself out of the original plane. These are rigid joined modules, not articulated chain links.

Mesh validity, printer fit and physical assembly are separate checks. Clearance is per side and requires calibration. Dovetails insert along local thickness and need tested retention; straight tenons need a tested friction fit or bonding. An aligned closed loop does not prove an assembly sequence. Separate for inspection is not an insertion animation.

STLs retain actual depth, lift and twist and are translated to the print plane without flattening. Bed layouts include margins, gaps and multiple plates when needed. Choose orientation and supports in a slicer. Colors are preview-only. Mirrored earring parts can be included.

The two connector families and four body profiles are parametric adaptations of the source joinery, not an arbitrary STL/profile importer. Fit, retention, strength, assembly order and comfort require physical testing.

## Verification

[Repair notes](REPAIR_NOTES.md) map all 40 findings to changes and evidence. [UI/UX review](UI_UX_REVIEW.md) records verification scope and remaining checks.

Eight suites cover geometry, paths, renderer behavior, workflows, malformed files, recovery, export guards and workers. UI tests use a DOM/Canvas simulation. Browser layout, tablet gestures, screen readers and classroom-device performance still require on-device verification.

## Development

Run from this source folder with Node.js:

```sh
npm test
node build-offline.mjs
node server.mjs
```

No npm dependencies are required. The build creates `.local/BNTA_Jewelry_Studio.html`, embedding the app and worker. `package-delivery.mjs` optionally creates an offline ZIP from an explicit public file list.

## Publication

The GitHub Pages deployment lives at https://zhinii.github.io/bnta-jewelry-studio/. Its standalone `index.html` is generated from this source.
