# Build and test the macOS app

This optional Apple Silicon build targets macOS 14 and later. It embeds the existing editor in WKWebView with AppKit menus and windows, a SwiftUI chat sidebar, and the same loopback server and Node runtime as the web app.

## From a clean checkout

Use Xcode command line tools, native arm64 Node 24 and npm. From the repository root run

```sh
npm ci --ignore-scripts
npm ci --prefix PenImport --ignore-scripts
bash macos/check.sh
```

This compiles mock client checks, runs both test suites, builds the web app, verifies the Sparkle archive and builds an ad-hoc signed app. The final smoke test starts only the bundled backend on a temporary port, checks authentication boundaries, imports a synthetic Pen file and exports a PDF. The workflow never needs a provider account. Use `bash macos/build.sh` after a successful web build to rebuild just the bundle.

Copy `macos/build/Fil.app` to Applications before launching it. Build locally for personal testing. Public distribution requires the project owner's branding decision and a release process. See [the trademark policy](../TRADEMARKS.md).

## First launch and data

The editor opens on 127.0.0.1:4747. Stop any other Fil service using that port first. This build uses its own folder under ~/Library/Application Support/Fil. It does not import an existing web library automatically. It verifies the local OAuth issuer and compares the served entry page to the bundled file. The managed service may stay running after the last window closes. When changing builds, use the same installation path and a higher numeric BUILD_NUMBER. A managed library is backed up before opening it with a new build.

The runtime restricts writes to the app data directory and permits loopback, DNS resolution and outbound TCP port 443. This is a port rule, not a domain allowlist. External provider requests may incur charges. Use the existing quote and budget controls. The optional CLI launcher is a separate local process on port 4751. The native chat uses the installed codex, claude or agy CLI with the user's own login, an isolated working directory and a minimal environment. Sign in separately. The Claude check expects a personal Max login. Provider policies and quotas apply. Verify the selected client and attached context before sending. The CLI chat does not cover image or video API costs.

## Keyboard and accessibility

| Shortcut | Command |
|---|---|
| ⌘N / ⇧⌘N | New canvas / window |
| ⌘O / ⌘S | Import Pen files / save design |
| ⌘Z / ⇧⌘Z | Undo / redo in the active responder |
| ⌘1 / ⌘2 / ⌘3 / ⌘4 | Home / library / AI apps / chat |
| ⌘, / ⌘W / ⌘M / ⌘Q | Settings / close / minimize / quit |
| ⌥⌘+ / ⌥⌘− / ⌥⌘0 | Interface zoom / reset |
| ⌃⌘F | Full screen |

The shell selects German or English from macOS preferences. Check keyboard focus, VoiceOver, increased contrast, reduced motion and unsaved edits with real assistive technology before a public release. The background tests cover only part of this behavior.

## Updates

The default build has no release feed. To enable Sparkle set BUILD_NUMBER, UPDATE_FEED (HTTPS) and UPDATE_PUBLIC_KEY (the publisher's base64 EdDSA public key) before building. Use the same bundle identifier and a strictly increasing version. Sign each archive and appcast separately with the matching private key in a trusted release job. Verify the signature and test an upgrade on a separate library before publishing. No contributor key, private feed or account is shared. Never run pull request code with release secrets. This CI job checks the candidate and has read-only permissions. It cannot publish a release or install an update on someone's computer.

## Checking startup

Measure from launching the process until the library count and New canvas control are present. Check a running service separately from a stopped one. After an update, allow for the one-time library backup. Keep the same data and WebKit storage policy across runs. The app probes the service more frequently during its first second and still verifies the local issuer and bundled page. The editor keeps the initial loading screen through session setup while it loads the workspace code and local snapshot.

## Using the sidebar

Open the sidebar with ⌘4. Use the model menu in the composer or Chat Settings (⌘⇧,) to choose a client, model and supported reasoning level. Available choices depend on the installed client and account. A client default can leave the reasoning level unspecified.

Choose the shield beside Send or open **Access level** in Chat Settings. The choice applies immediately in this window and becomes the local default for new windows. Other open conversations keep their own window setting. A fresh install starts with **Ask first**. Existing Auto users keep their choice.

| Access level | Behavior |
| --- | --- |
| Chat only | Send the conversation and any explicit attachment to the selected client. No Fil tools are offered. |
| Ask first | Inspect an action and its target. The SVG preview shows the affected paint count and up to five source and target colors. Choose **Allow once** or **Decline**. Declining a color edit keeps the draft. |
| Automatic | Run supported actions such as reading the active canvas, creating a project or editing SVG colors. Image generation through the signed-in Codex client can consume subscription allowance. |

**Subscription only** is the default in **AI Apps (⌘3) → Image editor and chat tools**. The chat model uses the signed-in client in either mode. In Subscription only the sidebar and supported image edits need no API key or spending limit. Paid tools are removed from the advertised catalog. Both the editor bridge and the bundled service reject a paid action in this mode, including a stale proposal with a previously valid account limit. Switching modes updates the other windows. Dedicated features elsewhere, such as video and 3D generation, may have their own provider costs.

**Delete without asking** in Automatic applies to the active canvas independently of billing. Items go to Trash. A page removal needs the affected item count and can lose the page and its links. The switch is off by default. It does not authorize permanent erasure.

**Paid API** explicitly selects provider billing for the image editor and enables optional paid chat tools. Only then does Automatic show the account's existing paid-run setting. Leave it on **Ask** to review paid runs or choose a shared ceiling of $0.50, $1.00 or $2.50 per run. Restoring Paid API reuses the saved setting. The lower of the per-run and task limits applies. The sidebar performs one action per message. Unknown prices, separate provider lookups, excessive quotes and raw UI operations require review. The server checks the price. Ask first still reviews every action.

Opening Accounts keeps your canvas open in its own window. The bridge checks the active view and workspace. Switching levels cannot approve a pending action. The scope label above the input shows the current target. The **+** menu offers relevant actions and attachments. A selection does not elevate access.

In the two tool-enabled modes the client receives view metadata, counts, the active canvas ID when available and a list of supported actions. It receives no live screenshot. Tool results stay local until attached or included in the conversation. The control bridge can inspect labeled controls, activate buttons, select options and fill supported fields. It cannot operate other apps.

For a regression check, change canvases before accepting a proposal and verify it cannot modify the new canvas. Repeat without switching, save, reopen and inspect the resulting item. The bundle smoke test checks authentication, workspace requirements and a create/read cycle using temporary data. It requires no personal provider login.

### Regression check for project creation with artwork

In an offline test workspace, pick Subscription only and check that Automatic shows no dollar controls. Open a second window. Select Paid API, save a small limit and switch back. Verify both windows update, the paid tools disappear and neither a pending paid action nor a new one can start. Reload and verify the subscription choice persists.

1. In a disposable workspace, choose Automatic and ask for a new project with an original vector logo. A folder by itself is a failure.
2. Open the design, reload and verify that the project contains the SVG and its canvas. Check that the canvas references that asset. Download the SVG and inspect the paths. The PNG is a preview.
3. Repeat with Ask first. Check that a proposal stays pending and dismiss it. Switch projects before accepting a new proposal and verify the bridge rejects the stale request.
4. Exercise empty, off-canvas and malformed geometry. Validation must fail before creating a project.

The model provides filled paths with six-digit hex colors in a 512 × 512 viewBox. Fil constructs the SVG locally. The operation combines project creation, upload and canvas creation. It is not a general autonomous tool loop. If storage fails after project creation, inspect the library before retrying.

### Context and progress

Open **+** or drop a reference file into chat. Attach a single short text file, or a PNG or JPEG with a compatible Codex selection. The attachment chip shows what the next message will include. Remove the chip to leave the file out. Use **Add selection** to mark part of an image. An unmarked SVG can supply a bounded set of path and color samples for a companion design.

Use **1 Agent** to compare independent responses in Chat only or to request two to six new SVGs on the canvas. Choose variants or split the request into parts. Splitting uses one additional planning request. Each agent can use its own signed-in client and model. The count shown is for one run and each client can consume subscription allowance. Clear image marks before asking for multiple outputs.

The activity row shows sign-in checks, client responses, drafts and verified placements. Expand it for the steps and elapsed time. The badge on the canvas shows the current operation and target. While a client sends no events, the display reports waiting. Private reasoning stays out of the activity log. Stop cancels active clients. Fil validates the returned drawings before a single writer places them in order. If saving stops partway through, check the reported count and the Library before retrying.

### Picture zoom

Use the wheel, pinch or plus and minus buttons in View and Edit. Click in View to enlarge a detail. Drag to pan, or hold Space and drag in Edit. Use ⌘0 to fit the picture again. SVGs keep their vector source and selected paths are outlined at display resolution. Bitmap images still have a fixed resolution.

### Subscription image editing

Choose **AI Apps (⌘3) → Image editor and chat tools → Subscription only**. If the subscription is unavailable, Fil never retries through a paid API. Choosing **Paid API** restores the provider price and key checks in the editor.

With a subscription, **Edit** opens an SVG as a whole graphic. Choose **Edit in chat** or open the sidebar with ⌘4. Check the graphic name above the draft, then describe the change. To make another graphic in the same style on the canvas, choose **Create a variant beside it**. **Graphic colors** reveals the source swatches when available.

You can describe a location, such as “Make only the upper blue circle green.” For supported SVGs with up to 64 paints and 512,000 source characters, the client can use the positions of visible fills and strokes to distinguish repeated colors. Use **Replace a color throughout** to start a draft for all shades of one color. Choose **Ask first** to check the number of affected paints and the color changes before saving.

For precise control use ⌘-click or Ctrl-click on a detail. Shift-click adds or removes another detail. An ordinary click with the pointer returns to the whole graphic. **Select details** opens the precision tools. A mark targets a complete shape fill or stroke. Click a shape again to deselect it. Open **Shapes** to see thumbnails or search by position, color or hex value. Use the arrow keys to preview a result, Space to toggle it and Escape to close the picker. With focus on the picture, V or Escape returns to the whole graphic. Clear marks before changing versions.

Choose **Match opposite color** to copy paint from the matching shape without calling a model. The arrow shows the direction. You can also ask for symmetry in chat. The client gets the available directions, and the editor resolves the color locally. Reflection uses the bounds of the visible artwork. A pair must overlap by at least 80% of both visible paints after reflection. Only the marked side changes. A selected counterpart, unmatched shape or incompatible paint type prevents that direction from being offered. This operation preserves path geometry. For asymmetric drawings or a different axis, choose a color directly.

**View result** opens a canvas edit. The latest color change supports Undo and Redo from the editor and chat while the matching version is active. Each operation saves a new version. The in-memory shortcut is temporary. Older versions stay in the project history.

For a raster image, Apply sends an image copy (up to 2048 pixels on its longest side) and edit instructions to the signed-in Codex client. It creates a separate PNG. Exact masking is not guaranteed. Reference attachments and other media generation workflows still need their own provider support.

Regression check: use a disposable project, close the sidebar, edit a fill, then reopen the canvas. Check the asset version, project membership, unchanged path geometry and the original in history. Switch to API and back. The subscription route must never display a provider-key requirement or price.

### Auto permissions and single SVG canvases

Automatic can list canvases and read the active canvas. Reading a different canvas needs review. The sidebar summarizes canvas inspection and strips signed token URLs from tool output before adding it to the transcript.

Select a single SVG on the canvas or open it in View or Edit. When there is only one item on the canvas and nothing selected, Fil can use that item. Ask to change a color. Fil checks the workspace, canvas, node and asset before saving and verifies the new asset ID on the node. Repeat with another color to exercise version lookup.

### Brush precision

In Edit, the brush and eraser show a two-tone ring at the tool diameter with a center point. The system crosshair stays visible until the preview mounts. Use the size slider or the bracket keys for finer marks. Hold Space to pan a zoomed image.

To check the first mark, fit a square image, hover off-center and click once. The image should stay anchored as the prompt row appears. Repeat at 100% and compare the mask center in screen coordinates to the pointer position. Test the smallest brush and confirm the preview disappears on pointer exit.

### Add selection in image views

In Subscription mode, choose **Mark an area** or **+ → Add selection** in the sidebar. In View this opens the image editor. Supported SVGs offer direct shape selection. The brush remains available for freehand marks. On a canvas select one image file first, or start with a single image node. Existing marks survive tool changes. Draw a mark and send a short instruction from the sidebar. For supported SVGs only the marked paths are eligible for color changes. Raster editing still has the limitations described above. In Design the same menu item attaches a selected layer.

To check the empty-selection guard, enter a draft before drawing. Verify the draft survives and no edit starts. Mark a single path, choose Mark an area again and check that only that path is included. Repeat from the canvas and from View.

### Follow-up SVG recoloring

The selected subscription client interprets the request against the actual palette. It can name an exact source color, a group or the entire eligible palette, and request a flat or shaded result. The editor expands the mapping locally, preserving repeated colors and the lightness order within a group. A request can include several replacements. The model cannot select another file, supply SVG code or choose paths outside the marked region. Unknown colors, overlapping mappings and stale selection revisions fail before saving. An inspection alone does not count as an edit.

SVG support includes solid fills, strokes, inherited colors, inline styles, nested groups, common shapes and whole-graphic gradient stops. A local hit test resolves brush marks on supported geometry. Use Design for stylesheets, text outlines that need accurate hit testing, marked gradients, masks and complex references. Muted and pale colors can form separate groups. Use an exact swatch when boundaries are ambiguous. The client interprets natural language, so results can vary. The editor limits recoloring to 10,000 paint entries and 512 distinct eligible colors. Large files can omit the sidebar preview.

#### Verification

- Run `node --test tests/parts/vectorColors.test.js tests/parts/macInteraction.test.js` for hue coverage, repeated fills, protected colors, simultaneous edits and malformed plans. Run `bash macos/check.sh` for the integrated Mac checks.
- Use disposable SVGs with multiple shades, a repeated fill, contrasting accents and a neutral. Ask for blue to green with shading, violet to gold while protecting red, and uniform gray to an explicit hex value. Compare each saved fill and path with the original after reopening.
- Repeat one request under all three access levels. Verify the original stays intact in Chat only and until approval in Ask first. Change the marks before approving and verify the stale request is rejected. Test Automatic against the same target and compare the stored asset.
- Test keyboard swatch selection, undo, an empty mark, a how-to question and a color change on just one of two same-colored shapes. Check the original file and versions. Repeat in English and German at narrow and wide window sizes.

### First-use review

Three independent AI participants used fresh sample projects without source access. Two used the SwiftUI sidebar with a hidden WebKit editor in English and German. The third used a headless browser. The app ran against isolated storage with offline provider fixtures. These observations informed the controls above. They do not measure human success rates or live provider billing.

| Task | First attempt | Regression check |
| --- | --- | --- |
| Review and change several shades | The confirmation repeated the message. Opening the saved image required navigation. | Decline preserves the draft. Inspect actual color pairs before accepting. Open the result and alternate Undo and Redo across both views. |
| Target a single repeated color | A brush dot covered part of the shape. Keyboard focus skipped individual shapes. | Choose a shape by keyboard, inspect the outline, recolor it and check the other occurrence. Repeat at a narrow width. |
| Discover account limits | The sidebar contradicted the account preference. | Set and revoke a limit. Check under-budget, over-budget, changed-canvas and revoked cases with no live charge. Verify removal on a disposable item. |

A fourth AI participant received the two application prompts in isolation. It chose the existing-image edit and horizontal reflection. Reading back the saved SVG confirmed one changed fill and unchanged geometry on all 25 paths. Additional local fixtures covered both axes and rejected unmatched pairs. The test did not require a live subscription account. Native system popup menus and provider-specific responses need separate coverage.

Two more independent AI participants tried the model and permissions menus and the shape picker. They found a hard-to-discover agent count, a model picker that closed before effort selection, a stale shape preview, and inconsistent counts after deselection. The revised composer labels the agent count, keeps supported effort settings in the same menu and shows the scope of the next action. The shape picker supports keyboard selection and German or English position and color searches.

For a repeatable zoom check, select three shapes and click them again in reverse order. Both counts should agree and clear. At a 2× display scale, zoom around an off-center feature and verify its screen position, outline and hit target. Include a viewport whose height in CSS pixels is fractional. Check View and Edit separately. For progress, use three local fixture clients, return one answer early, then verify the other two remain marked as waiting. Stop a second run and check that all workers exit. The isolated UI harness invokes menu content directly and does not verify native popover positioning.
