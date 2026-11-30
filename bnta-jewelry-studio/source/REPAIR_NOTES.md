# JOIN - repair record

Version 4.0.0 - 30 November 2026

All 40 review findings received a code or workflow response. Evidence below distinguishes automated checks from remaining device, student and physical validation. This does not claim that all 40 findings have been validated in classroom use.

| ID | Repair | Evidence / remaining check |
| --- | --- | --- |
| J01 | Undo snapshots include draft and path-edit mode; reapplying retains links. | Edit/undo/apply regression. |
| J02 | Constrain hole spacing and walls; validate export mesh edges, winding and volume. | Invalid and touching holes blocked; valid alternatives tested. |
| J03 | Validate the current selection inside every export request. | Selection-switch bypass regression. |
| J04 | Save pending edits in JSON; returning to Build applies the draft. | Save/reopen and step-transition regressions. |
| J05 | Persist all draft mutations and allow unfinished-sketch downloads. | Preset, clear, size, undo and reload regressions. |
| J06 | Key review to current geometry and refresh after undo/redo. | Stale-review regression and worker guards. |
| J07 | Fill searches feasible link counts, including curved oval starters. | All 16 default type/form combinations pass deep checks. |
| J08 | Use cancellable workers, cached preview meshes, coalesced edits and selection-only redraw. | Worker tests and simulated timing; device performance unmeasured. |
| J09 | Add length, opening and wrist sizing plus projected-opening guide. | Numerical tests; spatial/noncircular fit remains approximate. |
| J10 | Use normal document flow and bounded model height on small/short screens. | CSS assertions; rendered device/zoom checks pending. |
| J11 | Preview connector-driven body resizing; reject infeasible filled-path changes. | Resize and overfill regressions. |
| J12 | Provide point list, coordinates, arrow controls and click-to-move. | Keyboard and non-drag workflows tested. |
| J13 | Give visible number badges their own pick targets; omit conflicting badges. | Displayed badge selects its own link. |
| J14 | Keep next-link lift and twist independent of selection. | Template-add regression. |
| J15 | Preserve the name when applying the first path. | Name/save regression. |
| J16 | Keep global Undo/Redo across steps and after New. | New/undo and draft/model history regressions. |
| J17 | Restore structure and the whole draft on preset undo. | Topology restoration regression. |
| J18 | Keep the sketch after a tap; replace it only with a real stroke. | Pointer-tap regression. |
| J19 | Show accepted numeric values and bound feedback. | Clamp/display regression. |
| J20 | Show 32/32 with usable capacity advice. | Limit-state regression. |
| J21 | Separate next-link settings, Add at end, Insert after selected and Copy settings. | Template and insertion workflows. |
| J22 | Explain deletion compaction and offer refitting when feasible. | Cancel/confirm/refit tests; no animated movement preview. |
| J23 | Preview fitted link count and length before applying fill/end-fit. | Preview/cancel/apply regression. |
| J24 | Reserve room for at least three closed-loop links. | Short-loop capacity regression. |
| J25 | Add selected-point insert/delete and visible 30-point limit. | Point-edit and count tests; no per-point smooth/corner mode. |
| J26 | Show total twist, correction and Balance on selected link. | Closure/balance tests with bounded correction. |
| J27 | Use structured issues with affected-link selection actions. | Clickable-issue regression and highlight. |
| J28 | Support two-finger pan/zoom, resume one-finger orbit and visible Pan mode. | Pointer-state regression; real tablets pending. |
| J29 | Retain link/color button identity and focus with correct button semantics. | Focus/role assertions; screen-reader pass pending. |
| J30 | Darken and enlarge small instructional text. | CSS assertions; projector and zoom inspection pending. |
| J31 | Retain project name and save status on mobile. | Responsive rules checked; actual layout pending. |
| J32 | Allow path-point elevation and spatial connection paths. | Elevated-path frames and solids tested. |
| J33 | Add bed dimensions, plate preview, margins and multiple plates. | 32 large links and 64 mirrored parts stay within bounds. |
| J34 | Add direction diagram, fit test and separate assembly/retention checks; label inspection separation. | UI/workflow checked; no physical assembly or retention testing. |
| J35 | Reconstruct missing nodes where safe; reject contradictory metadata with readable errors. | Empty-node, endpoint and contradictory-node import tests. |
| J36 | Add startup chooser, five recovery copies and cross-tab conflict protection. | Recovery/storage regressions; downloaded JSON remains the portable backup. |
| J37 | Label the board as a top-view sketch, not a millimeter ruler. | Markup assertions. |
| J38 | Update visual and accessible camera preset states after movement. | Pointer/keyboard camera regression. |
| J39 | Update automatic finishing on structure/type changes; track overrides. | Closed-to-open finishing regression. |
| J40 | Add labeled joint diagram, first-task guidance and English/Chinese glossary. | Markup checked; student comprehension untested. |

Run `npm test` for eight suites. UI tests simulate DOM/Canvas events; worker tests run actual Node worker threads. Neither establishes real browser layout, physical fit or a closed-loop assembly sequence. See [UI_UX_REVIEW.md](UI_UX_REVIEW.md) for verification scope and performance limits.
