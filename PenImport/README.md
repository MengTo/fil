# Pen to Fil 0.6

Offline importer for the JSON documents created by pen.dev. This importer keeps the source and produces editable HTML for Fil, with SVG files for eligible vector artwork. The file-based converter runs without a Pen installation or a hosted API. The direct file picker, native design-system connection and component synchronization also require the corresponding Fil changes.

## Start with a local copy

Use Node 24 in this directory.

```sh
npm ci --ignore-scripts
npm test
node convert.mjs source.pen output
node convert.mjs folder/site.pen output 0 --assets
node convert.mjs logo.pen output 85
```

Every invocation creates a distinct folder under the destination. It contains original.pen, report.json, an HTML file for each artboard, optional SVGs, and components.json when masters exist. Keep the original media and library folders too. Treat the whole destination as private.

The optional number is the intended physical width in millimetres. Height follows the artwork’s aspect ratio. Only supply it for flat, opaque, fixed-size vector art with a known physical size. For an RGB proof, the included printer uses an embedded sRGB profile. A particular printer may require a different profile or bleed.

## Import directly in the local Fil build

1. Open a canvas and choose **Upload files**. Dragging a .pen document onto the canvas works too.
2. When prompted, choose the common parent folder containing the .pen file, libraries and media. Fil matches the document checksum before resolving sibling folders. You can also click an individual missing reference to locate a local copy. Web images always require an explicit choice. No URL is fetched. Cancel leaves the canvas unchanged.
3. Open an artboard in **Design**. Edit text, layers, colors or vector shapes. Open the linked **Components** item for the reusable masters and design tokens. Keep per-instance text inside an instance when it should differ from its master.
4. Save, reopen and inspect a desktop and a mobile artboard at the intended sizes. Narrow previews scale the source. They do not generate new designs for other breakpoints.

## Import model

- Both older root arrays and the page containers described in the [2.28 format](https://docs.pen.dev/for-developers/the-pen-format) are understood. Each frame keeps a stable source ID and scoped instance path. The file importer resolves local references, nested overrides, fill and fit dimensions, supported variable values and explicitly selected external library files.
- Files unknown to the application use the offline layout pass. It uses bundled font files and computes wrapping, size, spacing and transforms before emitting individual layers. Measured reference data is optional and is accepted only for an exact source digest. No user measurements or snapshots belong in the repository or app bundle.
- The report lists any missing images, skipped features, the original checksum and the number of derived or measured nodes. The verified field remains false. Only a separate comparison against Pen establishes fidelity for a given input.
- The Fil integration imports master definitions, including unused local masters, as design system components. It connects instances and copies the original default tokens. Fil can edit its own copies. Changing an external .pen file later does not refresh them.
- Critical dimensions use absolute layout boxes to prevent wrapping and collapsed controls. Many colors, font families and radii stay linked. Some numeric layout values, alternate theme states, interactive prototypes, custom fonts, live browser objects and scripts do not have equivalent behavior in the import. The importer does not write edited files back to Pen.

## Local MCP

Run `node mcp.mjs` as a stdio server. Put a copy in the dedicated `inbox` folder. Use `list_pen_files` and `convert_pen` with `file`, optional `width_mm` and optional `include_images`. Results go to new folders under `output`. The two tools do not publish files or authorize Fil. Editing the imported canvas uses Fil's own MCP connection.

## Safety and verification

Input is limited to 32 MiB. Choosing sidecars is explicit. The CLI's `--assets` option permits regular files beneath the source folder. The browser only accepts the files selected for that import. No implicit downloads, parent directory traversal, network images or arbitrary shader execution. An unavailable source is a reason to check the design. Keep the original if anything is unresolved.

For prepress, `pdfx.mjs` offers a separate proof with a trusted Ghostscript definition and a printer-supplied profile. PDF/X compliance requires independent preflight. The standard on-screen PDF export and the vector proof are different paths.

Review rendering and editing in the actual target app, inspect all warnings and review asset and dependency licenses before publishing. Private examples, generated designs, cache folders and credentials must remain outside source control.

For IBM Plex Mono, pages that contain arrows or common comparison marks also
use unmodified WOFF2 faces from @ibm/plex-mono 2.5.0 (SIL OFL 1.1, see
FontKit/ibm-plex-mono-symbols.LICENSE.txt). A Unicode range restricts these
faces to symbols omitted by the Latin files. All fonts are served locally.
