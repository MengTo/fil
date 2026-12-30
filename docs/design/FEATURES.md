# Review guide

## Editable paths and fills

Combine two overlapping circles and inspect the resulting anchors. Union, subtract, intersect and exclude now retain Bézier sections where supported. The example changes from 99 straight segments to eight curved segments. Test disjoint paths, holes, transforms and plain polygons separately.

![Two-circle union and control points](bezier.png)

A mesh fill can be edited per point with four independent handles. Split a row or column and compare its edges before and after the edit. The editor and MCP share the same grid representation. A rendered shader is not a vector print fill.

## Import and print

See [Pen import](../../PenImport/README.md) for multi-file input, libraries, text recovery, local assets, conversion warnings and the separate stdio tool. A missing original image cannot be reconstructed. Text already converted to outlines needs matching labels, glyphs and metrics. Unmatched outlines remain paths. Never assume a lossless conversion. The optional FIL_GLASS_SHADER_SHA256 setting identifies one locally audited equivalent. Fil never executes arbitrary imported shaders.

The local SVG-to-PDF endpoint handles self-contained vector shapes. Confirm both dimensions in millimetres. Use the separate prepress helper only with a trusted printer profile and definition. Independently validate bleed, output intent and PDF/X conformance. The ordinary vector export uses calibrated RGB.

## Figma archives

The [upstream Design menu](https://github.com/MengTo/fil/blob/53af51c67eea6170bdc29c83d1f4c2921d472086/src/backend/design/DesignPages.jsx) exposed Figma paste. It already had a [Kiwi decoder](https://github.com/MengTo/fil/blob/53af51c67eea6170bdc29c83d1f4c2921d472086/src/backend/design/figmaClip.js) and [layer converter](https://github.com/MengTo/fil/blob/53af51c67eea6170bdc29c83d1f4c2921d472086/src/backend/design/figmaPaste.js).

The new menu item reads a local ZIP or raw design stream in a worker. It offers visible pages, normalizes negative coordinates, preserves relative placement, resolves image hashes and creates a new editable page. It fits the artboard into narrower previews. It shows missing pictures and skipped layer types before confirmation. It leaves the source file untouched. No Figma access token is required.

- The file limit is 32 MiB. Imported archive entries have a combined declared-size limit of 64 MiB. The decoded schema and message have separate budgets of 4 and 64 MiB. The worker has a 15-second deadline per operation.
- Import one page at a time, up to 4,000 converted layers, 2 MiB of stored HTML, a width of 16,384 px and a height of 100,000 px.
- Ten focused tests include raw and archived input, deflate and zstd, negative coordinates, missing assets, page isolation, removed layers, malformed input and size limits. The same browser workflow opened and reopened the [tour](https://github.com/open-pencil/open-pencil/blob/c753bc066cd3f7f05fa59bdb476f25b508efee8b/public/demo.fig) and the [checkout](https://github.com/open-pencil/open-pencil/blob/c753bc066cd3f7f05fa59bdb476f25b508efee8b/packages/docs/developers/comark/checkout.fig) examples. They produced 552 and 45 converted layers respectively. The tour had 11 image uses, including a background.
- Third-party notices include [fflate 0.8.2](https://github.com/101arrowz/fflate/blob/v0.8.2/LICENSE), available through Three.js, and [fzstd 0.1.1](https://github.com/101arrowz/fzstd/blob/master/LICENSE). Both have MIT licenses. No new package or external service is required. The demonstration files stay outside this contribution.
- Review linked component behavior, variable modes, prototype connections, masks, text runs, effects, large archives and incomplete assets before wider use. A visible result does not establish a lossless Figma round trip.

## Mac and performance checks

See the [macOS guide](../../macos/README.md) for build and update requirements and the [benchmark notes](README.md) for input timing and synthetic examples. The native sidebar supports local notes, jumping to attached layers and reviewing a single-line text edit before applying it. A changed selection or page invalidates the edit. Review sensitive context before sending it to a provider.

### Mac chat and editor actions

The [sidebar guide](../../macos/README.md#using-the-sidebar) covers client selection, effort settings, local review and Codex image insertion. The native sidebar discovers the server catalog at runtime and adds application actions such as project creation and Pen import. Test a new canvas separately from a new project. An optional Auto setting runs supported design actions directly. A vector brief can create the project, SVG asset and canvas in one operation. A successful text reply alone does not verify editor access.
