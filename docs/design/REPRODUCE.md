# How to reproduce the editor checks

Use a disposable local workspace. The scripts use generated inputs. The capture and test outputs must stay separate from production documents.

## Generate the inputs

From the directory containing these scripts, run `node fixtures.mjs ./generated` once. It refuses to overwrite an existing file. The SVG is a 3,200 × 2,200 grid of 10,000 rounded rectangles plus one background rectangle. The two Pen fixtures contain 10,000 or 20,000 items with text, transparency and shadows.

| Input | SHA-256 |
|---|---|
| board-10000.svg | `e9c131a15275dda03f245a0d2c188d414d43a395c4bb4faa16298f9b32d2f1b3` |
| Stress10000.pen | `5e03047bcbf2bed3894b7ea05ed6517113ae0c19b2d4fdbaea98f492c115f8f4` |
| Stress20000.pen | `8b4d1db8f04e2268babec8a43ecfab54c6a911b39bd449968bc938afaa0cbed3` |

## Reproduce the visual comparison

1. Open a blank document in each browser editor using a fresh Chromium session at 1,540 × 940 CSS pixels. Paste the SVG into Pen Web and use the same SVG as the first element in a blank HTML page in Fil. Confirm 10,001 rectangles in Fil. Set both editors to 55% zoom around the same part of the drawing. Fil also has tablet and phone previews.
2. Begin a Chromium screencast with frame timestamps. Send wheel input through the browser input service. The sequence below runs at 60 requested events per second. Anchor the pointer at (470, 470) in the Pen viewport and (530, 457) in the Fil viewport to account for the different sidebars.
3. Align the captures to the first gesture. Crop around the pointer and hold the most recently captured frame until the next timestamp. Keep the original duration. The 60 fps MP4 is a viewing container. Repeated frames cannot establish display refresh rate.

| Start, ms | Count | Vertical delta | Modifier |
|---:|---:|---:|---|
| 0 | 60 | −1.7 | Control |
| 1,350 | 60 | +1.7 | Control |
| 2,850 | 24 | −4.25 | Control |
| 3,650 | 24 | +4.25 | Control |
| 4,560 | 18 | +10 | None |
| 4,990 | 18 | −10 | None |

For the first-visible-change estimate, extract the 440 × 320 region centered at the pointer in the original JPEG frames. Convert to grayscale and downsample to 110 × 80. Count changes when the mean absolute intensity difference between consecutive samples exceeds 1.5 on a 0–255 scale. Take the first crossing after each gesture starts. Only compare adjacent changed frames inside the active input window. A delay before the first crossing is reported in the start metric. This method includes capture and scheduling overhead. It can miss small changes. The raw synthetic motion measurements are in [measurements.json](measurements.json).

## Isolate the large-sheet change

Open `Stress20000.pen` through the local Pen importer and allow the layout to settle. Use headless WebKit with 2,560 × 1,440 CSS pixels at scale factor 2. Run the same case three times per condition. In the control only, disable manual slot assignment in the disposable iframe before the editor bridge initializes. Leave it available for the candidate. Confirm that there are 20,000 leaves plus their frame, and 14 paint groups only in the candidate.

Send 18 control-wheel events with deltaY +2.8 and then 18 with deltaY −2.8, one event per requestAnimationFrame, at 31% of stage width and 42% of stage height. Compute the rate from elapsed time for all 36 intervals. Record the 95th percentile and count intervals above 33.37 ms. Confirm the camera returns to its starting rectangle. A separate pan test uses the same pattern without Control. In measurements.json, `times` holds median, 95th percentile, maximum and mean in milliseconds.

## Check the integrated changes

Use a disposable checkout of this branch with both sets of dependencies installed. Set PACK to the absolute path of docs/design and PLAYWRIGHT_ROOT to a separate directory containing playwright-core with the required browsers. Use a disposable loopback test board containing the generated SVG. Set BOARD_URL to its full URL, including the canvas and item IDs. The script refuses port 4747. Run from the repository root.

```sh
npm run check
node "$PACK/measure-find.mjs" candidate 2500 10000 20000
for engine in chromium webkit; do
  node "$PACK/verify-svg.mjs" "$engine"
  node "$PACK/check-groups.mjs" "$engine"
done
```

For the baseline use the same search script with the before argument on 53af51c. The clip was compressed for review. Use original capture timestamps for measurement.

## Protect editability

At 100% compare the candidate's rendered pixels against the corresponding baseline in the same engine. Verify element counts, text, coordinates and hit targets. Nudge label 19998 by one pixel, undo, edit text, save, reopen, restore, save again and reopen. Check that grouping nodes never appear in source. Compare a separate Pen reference to evaluate import fidelity. Pixel identity between Fil versions does not establish cross-engine identity.
