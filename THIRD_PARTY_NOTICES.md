# Third-party notices

Fil's own code is under the licence in [LICENSE](LICENSE). What's listed here was made by others and keeps its own licence.

## In this repository

| What | Where | By | Licence |
| --- | --- | --- | --- |
| 190 low-poly 3D models | `public/library/3d` | [Kenney](https://kenney.nl): Furniture, Food, Nature, City, Car, Space, Platformer, Mini Characters and Blocky Characters kits, packed small | CC0 1.0 |
| Knight | `public/templates/3d/char-knight.glb` | Kay Lousberg, [KayKit](https://kaylousberg.com) Adventurers | CC0 1.0 |
| Robot | `public/templates/3d/char-robot.glb` | Tomás Laulhé, [Quaternius](https://quaternius.com) | CC0 1.0 |
| Fox | `public/templates/3d/char-fox.glb` | Model by [PixelMannen](https://opengameart.org/content/fox-and-shiba) (CC0 1.0). Rig and motions by [tomkranis](https://sketchfab.com/3d-models/low-poly-fox-by-pixelmannen-animated-371dea88d7e04a76af5763f2a36866bc). Converted to glTF by AsoboStudio with scurest. Compressed for Fil | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Face and person detection models | `public/models` | Google, [MediaPipe](https://ai.google.dev/edge/mediapipe) | Apache 2.0, in [`licenses/Apache-2.0.txt`](licenses/Apache-2.0.txt) |
| Inter | `server/fonts/Inter.ttf` | The Inter Project Authors | OFL 1.1, in [`server/fonts/OFL.txt`](server/fonts/OFL.txt) |
| Paper.js, for curved shape operations | [paper](https://github.com/paperjs/paper.js) | Jürg Lehni & Jonathan Puckey | MIT, in [`licenses/Paper.txt`](licenses/Paper.txt) |
| fflate 0.8.2, for extracting local Figma archives | [fflate](https://github.com/101arrowz/fflate), included with Three.js | Arjun Barrett | MIT, in [`licenses/fflate.txt`](licenses/fflate.txt) |
| fzstd 0.1.1, for Figma data | [fzstd](https://github.com/101arrowz/fzstd) | Arjun Barrett | MIT, in [`licenses/fzstd.txt`](licenses/fzstd.txt) |
| Clipper, for joining shapes | `src/vendor/clipper` | Angus Johnson, Timo; JSBN by Tom Wu | Boost 1.0 and JSBN's, in [`src/vendor/clipper/LICENSE`](src/vendor/clipper/LICENSE) |
| Hairline kernel, for line figures | `src/vendor/hairline` | [Lucas Marques](https://github.com/lucasmarkes/hairline) | MIT, in [`src/vendor/hairline/LICENSE`](src/vendor/hairline/LICENSE) |
| Icons | `src/data/icons.js`, `src/data/iconLibrary.js`, `src/data/sectionIcons.js` | [Lucide](https://lucide.dev) contributors; some from Feather by Cole Bemis (MIT) | ISC and MIT, in [`licenses/Lucide.txt`](licenses/Lucide.txt) |
| Brand icons | `src/data/iconLibrary.js`, some logos in `src/backend/media.jsx` | [Simple Icons](https://simpleicons.org) | CC0 1.0. The logos are their owners' trademarks |
| Eye contact service definition | `server/maxineProto.js` | NVIDIA, [Maxine NIM clients](https://github.com/NVIDIA-Maxine/nim-clients) | MIT, in [`licenses/NVIDIA-Maxine-NIM-clients.txt`](licenses/NVIDIA-Maxine-NIM-clients.txt) |

The rest of the pictures, scenes and graphics under `public/` were made for Fil and come under its licence.

## Installed by npm

`npm install` brings in the packages in `package.json`, each with its licence in its own folder. Most are MIT, ISC, BSD or Apache 2.0. These ask for a little more:

| Package | Licence | What it means |
| --- | --- | --- |
| `sharp`'s copy of libvips (`@img/sharp-libvips-*`) | LGPL 3.0 or later | A separate library, loaded unchanged. You can replace it with your own build |
| `libheif-js` (through `heic-decode`) | LGPL 3.0 | The same |
| `mediabunny`, and `lightningcss` while building | MPL 2.0 | Used unchanged. Changes to their own files would be shared under the same licence |
| `@fontsource` fonts: Bricolage Grotesque, DM Sans, DM Mono, Funnel Display, Funnel Sans, Geist, Geist Mono, Inter, Inter Tight, Instrument Sans, Instrument Serif, JetBrains Mono | OFL 1.1 | Free to use and share, but not to sell on their own |

## Loaded when you use them

Fil fetches these from their makers when you first use the feature. They aren't in this repository: Transformers.js and MediaPipe Tasks (Apache 2.0) from jsDelivr, the MediaPipe model that picks an object in a picture from Google, [Poly Haven](https://polyhaven.com) skies, textures and models (CC0), and the Google Fonts you pick.

## Optional Mac and Pen tools

The macOS build downloads the pinned Sparkle 2.11.1 archive from sparkle-project/Sparkle and copies its LICENSE into the app. Node.js is supplied by the builder. Include the exact runtime license with any redistribution.

PenImport/FontKit contains Latin and extended Latin font subsets and selected IBM Plex Mono symbols. See catalog.json for families, upstream credits and license identifiers. Each family has a corresponding license file in that folder. Font licenses and all other third-party rights remain with their respective holders.
