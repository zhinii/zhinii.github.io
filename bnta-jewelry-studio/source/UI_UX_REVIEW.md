# JOIN: controls and workflow review

Version 3 · 30 November 2026

## Result

The interface now follows the student's design decisions: **draw the overall path → add and customize links in 3D → check and export**. The top-view board is exclusively for drawing. The assembled jewelry is always rendered from a three-dimensional mesh, including the software fallback when WebGL is unavailable.

This review covers the application code, geometry, control behavior, failure states, file workflows, accessibility provisions and responsive layout rules. Automated tests exercise the actual application in a DOM/Canvas simulation. They are not a substitute for a browser visual pass or a student usability session. Browser control was unavailable, and the installed browser could not start in this execution environment.

## Findings and changes

| Area | Previous difficulty | Implemented change | Verification |
| --- | --- | --- | --- |
| Starting the task | Students encountered jewelry, connection and per-link choices before establishing the form. | Step 1 asks for open/closed structure and a path; later steps stay unavailable until there is something to edit. | Workflow tests cover empty-state gating. |
| Overall form | Students had to steer a growing chain using individual angles. | Freehand drawing and point placement establish the line. Links follow its arc length. | Drawing, path sampling and placement tests. |
| Drawing assistance | No quick way to establish a familiar form. | U, circle, oval and line starters; freehand remains available from the blank board. | Presets and closed-ring workflow tested. |
| Refining a drawing | No visible path handles or drawing-specific recovery. | Draggable control points, Undo point, Clear path and Apply/Cancel path changes. | Point placement, undo, clear and cancel tests. Handle behavior uses the same pointer-coordinate conversion. |
| Physical scale | A screen drawing did not directly communicate its real size. | A millimeter size sets the longest side of the centerline drawing; calculated path length is displayed. | Geometry scaling tests. |
| 3D availability | Failure to initialize WebGL silently returned to a flat assembly view. | Explicit WebGL initialization, matched shader precision and an independent shaded software renderer using the same XYZ geometry. If both drawing surfaces fail, the app shows an actionable error. | WebGL data-path, deliberate shader failure, unavailable WebGL and context-loss tests. |
| Visible depth | Flat views and a subtle camera angle made thickness difficult to assess. | Default angled 3D camera, surface shading, Top/Side camera presets and a visible XYZ indicator. | Camera projection test and visual inspection of recorded software-renderer triangle output. |
| Link selection | Selection relied on a flat diagram or proximity to a link center. | Click the visible 3D mesh or a numbered link chip; selection changes the inspector title, color highlight and numbered marker. | Triangle picking and inspector workflow tests. |
| First link | The next action was not obvious in an empty design. | The path remains visible behind an Add first link action. | Empty-state and first-link tests. |
| Building a sequence | Repeated insertion and loop management required several controls. | Add link continues the sequence; Fill remaining path completes it. A progress bar shows used and remaining millimeters. | Add/fill and capacity tests. |
| Near-full paths | A remainder smaller than a viable link could leave disabled controls without a solution. | Finish path extends the final link when possible. Otherwise the status explains how to free space. | Allocation logic checked; remainder handling uses bounded lengths. |
| Full paths | Increasing one link could move the design away from the intended form. | Length edits redistribute the other lengths within limits. Individual shape, width, depth and color are preserved. The inspector explains this behavior. | Allocation and preserved-property tests. |
| Adding detail | Adding to a completed loop could break its closure unexpectedly. | Split link divides a sufficiently long link within its existing path length. Short links show the minimum required length. | Split, undo and retained coverage tests. |
| Link size | Body thickness and connector thickness were easy to confuse. | Length, width and Depth / thickness are the primary selected-link controls. Shared connector thickness is in Connection settings. | Per-link depth and invariant connector-thickness tests. |
| 3D shaping | Multiple rotation sliders did not explain which part moved. | Sculpt in 3D contains Lift / dip and Twist to next link, with concrete descriptions of their effects. Reset applies to the selected link. | Geometry, reset and undo tests. |
| Matching connections | Curving a body could distort its joining regions. | Whole connector regions remain rigid; bodies transition between their frames. Adjacent ports match position and orientation. | Port-frame and watertight-mesh tests. |
| Closed-loop expectations | Closure looked like a switch independent of the geometry. | Filled loops connect automatically only when their frames match. An unbalanced total twist blocks complete-design export with an explanation. | Closed-ring and mismatched-twist tests. |
| Camera gestures | Drawing, panning and orbiting were not clearly separated. | Drawing gestures operate only on the board. Model gestures are orbit, Shift/right-drag pan, scroll/pinch zoom and Fit view. | Orbit, zoom and camera-preset event tests; touch logic reviewed. |
| Advanced settings | Manufacturing controls competed with the main design task. | Shared connections and finishing options are collapsed below the link controls. | DOM structure and control wiring checked. |
| Feedback | Geometry errors were disconnected from the relevant object. | Messages identify the affected link, state the problem and suggest changes. Status and review distinguish incomplete paths, folded links, intersections and twist mismatch. | Validation and blocked-export workflows. |
| Export | A 3D-looking preview could still produce flat parts. | STL generation uses the deformed solid geometry. Files retain depth, lift and twist and are translated to the print plane without flattening. | Mesh, STL height and binary-download tests. |
| Saving | Browser storage could be mistaken for a portable project file. | Save project downloads JSON; the header explicitly distinguishes the device copy from a downloaded copy. | Save/reopen and autosave tests. |
| Previous work | A redesign could discard older projects. | Version 1 and 2 JSON files remain editable in the 3D workspace. Their existing chain geometry is retained until the user applies a new path. | Migration tests; legacy controls retained. |
| Touch and smaller screens | Dense controls and small sliders made accurate edits difficult. | Larger mobile controls, editable number fields, enlarged slider handles, wrapped toolbar, and a sticky model above the inspector. | CSS/layout review; device visual verification remains pending. |
| Keyboard and accessibility | Canvas interaction alone excludes some users. | Native buttons and inputs, labels, focus indicators, step state, keyboard camera orbit/zoom, Enter to use a path, drawing undo and project undo/save shortcuts. Link chips provide a non-canvas selection route. | DOM attributes and keyboard handlers reviewed. Screen-reader/device testing remains pending. |
| Rendering performance | Manufacturing-resolution meshes were unnecessarily expensive while orbiting. | Preview meshes use a lower tessellation of the same surface; STL exports retain finer meshes. Geometry is cached. | Renderer and geometry tests. Classroom-device performance remains to be measured. |

## Validation performed

- Existing planar geometry suite: 72 profile/shape/turn/end-treatment combinations, watertightness, winding, transforms and exports.
- Spatial geometry suite: rigid connector regions, depth transitions, chained frames, collision detection, closure and project migration.
- Drawn-path suite: scaling, add/fill, valid ring and bracelet presets, length redistribution, matching frames, closed meshes, lift/twist and saving.
- Renderer suite: software rendering of real XYZ triangles, camera projection, surface selection, WebGL buffer setup, shader precision and failure recovery.
- Workflow suite: draw with points or a stroke, use path, add/fill/split/delete, edit size and shape, inspect in 3D, undo/redo, review, download and reopen.
- Offline package check: combined script syntax, required controls, no external runtime dependencies, and exact HTML/source inclusion in the ZIP.

## Remaining classroom checks

1. Open the HTML in the browsers and tablets students will use; check the full layout at their actual screen sizes.
2. Ask a student to draw a line, add three links, change the second link's depth, rotate the model, save and reopen without guidance. Record hesitations.
3. Try touch orbit/pinch and path-handle dragging on the actual tablets, plus keyboard and screen-reader navigation where needed.
4. Print a small pair of joints, then a short curved sequence. Check fit, retention, strength and the assembly sequence before treating a closed design as wearable.

## Scope limits

The drawing board defines a planar starting path. Lift and twist create three-dimensional bodies and connector orientations along it; this is not a freeform spatial-spline CAD editor. Tight curves and extreme sculpting can produce invalid links, which must be revised. Frame alignment does not prove that a closed assembly has a feasible insertion sequence. The two parametric connector families are adaptations of the supplied joinery, rather than automatic conversions of every source assembly.
