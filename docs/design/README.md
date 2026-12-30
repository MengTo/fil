# Fil Design performance and import notes

Based on [MengTo/fil 53af51c](https://github.com/MengTo/fil/tree/53af51c67eea6170bdc29c83d1f4c2921d472086)

## What changed when I zoomed?

[Watch the 6.5-second clip](Zoom-Pen-Fil.mp4). From left to right, the recording shows Pen Web, the earlier local Fil build and the optimized local Fil build. Watch the second reversal and the short vertical pan. Each view starts at 55% zoom. All three runs use the same synthetic SVG with 10,000 colored rectangles and a background. The active document stays editable.

| First visible change after wheel input | Earlier Fil | Revised Fil | Pen Web, visual reference |
|---|---:|---:|---:|
| First zoom in / out, ms | 48 / 65 | 33 / 30 | 34 / 29 |
| Quicker zoom in / out, ms | 74 / 92 | 31 / 35 | 109 / 31 |
| Pan / return, ms | 94 / 37 | 29 / 33 | 28 / 32 |
| Median over six starts, ms | 69.5 | 32 | 31.5 |

These figures describe one recording per version. They include the browser capture path. The six starts are different motions within each recording. Small differences between editors are inconclusive. The comparisons use browser clients and synthetic input. A physical trackpad, an active Mac window and monitor presentation need separate measurement.

## Changes in the editor

1. **Keep the SVG viewport stable.** Previously the outer frame changed size while its inner iframe scaled. For dense SVG documents, `DesignEditor.jsx` applies translation and zoom to a single frame, retaining its original viewport. `SiteStage.jsx` and `design.css` apply the same compositing hints to previews. The fast path checks for at least 1,000 immediate children of the SVG or its first group. This avoids counting the entire tree for each gesture. It preserves the vector markup, editable nodes, hit coordinates and breakpoint widths.
2. **Preserve trackpad input.** Multiple wheel events can arrive before the next animation frame. Compose every delta against the pending view, anchored at the cursor. Publish one update on the next animation frame. With five pan events in one frame the viewport should move five steps. The original handler could lose four of them.
3. **Limit painting on very large fixed sheets.** For large imported sheets, `paperLayers.js` uses manually assigned slots in a shadow tree inside the editing frame. Groups of up to 1,500 retain source order. The original elements keep their parents, IDs and data. A 20,000-element test uses 14 groups. This path is independent of the SVG change in the video. It requires a sheet of at least eight million square pixels and 6,000 absolutely positioned, pixel-sized text or rectangle leaves directly under the frame. It skips flow layouts, transforms, rich text, unsupported slot assignment and widely scattered groups. Structural edits recompute grouping. Incompatible edits stop grouping. The editor never writes the shadow tree into project files.
4. **Limit work outside the visible region.** Use saved artboard dimensions to lay out previews. Activate nearby previews and defer expensive thumbnail work. For a tree with more than 300 expanded rows, `DesignLayers.jsx` renders the visible rows with a buffer and preserves the full logical tree. Keyboard nudges bypass snapping. For other moves the bridge stops after collecting 60 eligible sibling bounds.
5. **Keep search proportional to the document.** Track each path during traversal in `findText.js`. Previously every hit rebuilt its path by scanning siblings. Build one ID map for replacement and permit exact `#ID` navigation. Replacements never rewrite IDs.

## What was measured separately?

| Operation | Baseline | Candidate | Scope |
|---|---:|---:|---|
| Expand 20,000 layers | 3,456 ms | 28.0 ms, repeated at 27.4 ms | About 123× for list expansion |
| Scroll the same list to the end | 1,614.5 ms | 60.9 ms | Last visible row checked |
| Find 10,000 text matches | 7,843.9 ms | 15.4 ms, repeated at 14.6 ms | About 509× in the matching function. Opening the panel takes additional time |
| Zoom out and return, 20,000 items | 26.20 callbacks/s | 59.80 callbacks/s | 2.28× median rate across three runs per condition |
| Long intervals above 33.37 ms | 20 of 108 | 1 of 108 | Same six WebKit runs |

The last two rows isolate sheet grouping with a current build and a fallback control. The WebKit viewport was 2,560 × 1,440 CSS pixels at device scale factor 2. These are animation callbacks in the browser. The display, compositor and input device can impose separate limits. Panning already ran close to 60 callbacks/s in both conditions. No 100× claim applies to total editor performance.

| Grouping | Zoom callback rates, per second | 95th percentile intervals, ms | Movement above 33.37 ms per run |
|---|---|---|---|
| Off | 26.20 / 26.97 / 20.54 | 168 / 161 / 228 | 6 / 6 / 8 |
| On | 59.90 / 59.80 / 58.16 | 25 / 27 / 31 | 0 / 0 / 1 |

[Measurements](measurements.json) · [Reproduction and checks](REPRODUCE.md) · [Feature notes](FEATURES.md)

## Mac verification in local build 1.1.28

A hidden WKWebView ran the editor on a 10,000-shape SVG, a sheet of 20,000 items and two private page copies. Each case received six batches of five synthetic wheel events. Each batch scheduled one camera update. Measured positions stayed within 0.22 CSS pixels of the expected positions. All four views returned to their initial coordinates with zero measured drift. Native snapshots confirmed the drawing changed and returned. Only the two synthetic cases appear in the shared measurements.

The invisible view suppresses normal animation frames. The test intercepted frame requests only during synchronous input, restored the scheduler, then drove each queued callback manually. This verifies response geometry and event accumulation. The timing figures above come from separate browser runs.

## Interpretation

The slowest earlier run would inflate the headline improvement. The table uses the median of three control runs and three candidate runs. Performance depends on browser version, hardware, concurrent work and document structure. The comparison with Pen is a visual reference only. Pen describes its own engine on its [website](https://www.pen.dev/) and documents effect-specific changes in its [changelog](https://www.pen.dev/changelog). Neither source provides a matching test on the document used here.
