import { physicalSize } from './physicalSvg.js';
import { choosePaper } from './vectorPaper.js';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, useUI } from '../ui.jsx';
import {
  pageText,
  downloadHref,
  downloadClick,
  GenField,
  editToolItems,
  fmtCost,
} from '../media.jsx';
import { isUpscale } from '../imageTools.js';
import { FullView } from '../ImageEditor.jsx';
import { isSvgAsset } from '../../../server/models.js';
import { assetLinks, lastingLinks, SLOT_FILL } from '../pageAssets.js';
import {
  openDoc,
  liveHtml,
  previewHtml,
  serialize,
  run,
  stamp,
  unstamp,
  cleanTyped,
  layersOf,
  hiddenEl,
  infoOf,
  byId,
  ancestry,
  parentId,
  isText,
  svgSize,
  threeSpec,
  usesThree,
  nameOf,
  ID,
} from './designDoc.js';
import {
  BREAKPOINTS,
  breakpointAt,
  breakpointsOf,
  setBreakpointWidths,
  withBreakpoints,
  buildSheet,
  designClass,
  SHEET_PARTS,
  fmtNum,
  fmtColor,
  parseLen,
  stepLen,
} from './cssValues.js';
import {
  parseTransform,
  fmtTransform,
  mul,
  invert,
  translate,
  rotate as rotation,
  decompose,
  boxOf,
  fitBox,
  point,
} from './svgGeom.js';
import { combine, loadClipper, polysPath, BOOLEANS } from './pathBoolean.js';
import {
  GRID_META,
  GUIDES_META,
  cleanGrid,
  columnsOf,
  gridAt,
  gridsMeta,
  gridsOf,
  guidesMeta,
  guidesOf,
  snapLines,
} from './layoutGrid.js';
import DesignInspector, {
  COMPUTED,
  BOUND,
  KIND_ICON,
  fontLink,
  oldFontLink,
  svgShapes,
} from './DesignInspector.jsx';
import { setVarInCss, makeVariables, pageTokensOf } from './pageTokens.js';
import { openLink, pageFor, linkSlug, pageSlug } from '../previewLinks.js';
import {
  setPath,
  writeData,
  readData,
  dataKind,
  plainOf,
  mergeData,
} from '../siteData.js';
import {
  bindsData,
  syncData,
  renderData,
  EACH,
  looksMarkdown,
  markdownHtml,
  htmlMarkdown,
  filterLists,
  entryValues,
} from './dataBind.js';
import {
  fanOut,
  isDataOp,
  boundHost,
  itemOf,
  fillOps,
  bindingsFor,
  entryOf,
  entryMoveOf,
} from './dataEdit.js';
import { entryTools } from './entryTools.js';
import EntryPager from './EntryPager.jsx';
import { entryLinkOf } from '../detailPages.js';
import { saveNote } from './saveNote.js';
import { colorOf } from './designFields.jsx';
import BreakpointWidths from './BreakpointWidths.jsx';
import { LayersTree, SceneTree, InsertPanel } from './DesignLayers.jsx';
import DesignHistory, {
  VersionPreview,
  describeVersion,
  versionWhen,
} from './DesignHistory.jsx';
import { restoreWithSite } from './siteRestore.js';
import { flushLive } from '../siteLive.js';
import FloatBar from './FloatBar.jsx';
import { useFloatBarOn } from './BarFrame.jsx';
import {
  useKept,
  useKeptMedia,
  keptThread,
  keepThread,
  agentTurn,
  stopRun,
  joinCtx,
  useApproval,
  withLooked,
} from './agentThread.js';
import { useAgentQueue, joinText, steerNext } from '../agentQueue.js';
import {
  directionsOf,
  directionText,
  planText,
  fixPrompt,
} from './agentModes.js';
import { readList } from '../agentReply.js';
import {
  useDesignWork,
  changeOf,
  takeChange,
  changeTaken,
  forgetChange,
  saidText,
  workGoing,
} from './designWork.js';
import { useAgentTask } from '../agentTask.js';
import { GOING } from '../chatTask.js';
import { inLoop, approvalOf, designChat, loopApproval } from '../approvals.js';
import { useAuth } from '../authContext.js';
import { motionAttr, withMotion } from '../motion.js';
import { keptMarkup, wordsSource } from './quickWords.js';
import { wordsAround } from './regen.js';
import {
  withInteractions,
  CLICK,
  OVERLAY,
  formatClick,
  formatOverlay,
  parseClick,
} from '../interactions.js';
import { atPath } from './layerPath.js';
import { guardLinks } from '../previewLinks.js';
import { copyText } from '../copyText.js';
import { ImagePicker } from './ImagePicker.jsx';
import { alignBoxes, distributeBoxes, tidyBoxes } from './arrange.js';
import {
  GLASS,
  noiseLayer,
  progressiveBlurLayer,
  resolveShader,
  shaderFallback,
} from '../shaders.js';
import { useAutosave, SaveState, pressing } from './autosave.jsx';
import { mergeIn, applyMerge, baseOf, mergedText } from './mergeDoc.js';
import { keptText, keepText } from '../pageText.js';
import DesignPages, {
  EditorTitle,
  SavesAsYouGo,
  pageActions,
} from './DesignPages.jsx';
import { FilMenu } from './FilMenu.jsx';
import { usePageTools } from './PageSettings.jsx';
import DraftBar, { useDraftLook } from './DraftBar.jsx';
import {
  SYSTEM_MIME,
  cssToTokens,
  tokensToCss,
  tokensOf,
  mergeTokens,
  exportFiles,
  zipFiles,
  readSystemFile,
  systemFromPage,
  buildSystem,
  withGuide,
  systemName,
  guideParts,
  blankPage,
  fontLinks,
  componentKey,
  withComponent,
  withoutComponent,
  cellOf,
  cleanCss,
} from '../designSystem.js';
import {
  COMPONENT,
  OVERRIDE,
  PART,
  instanceOf,
  mainOf,
  mainsOf,
  overrideKind,
  structural,
  componentMarkup,
  becomeInstanceOps,
  instanceMarkup,
  withChunks,
  instancesIn,
  outdated as staleIn,
  syncedMarkup,
  detachOps,
  mainHash,
  VARIANT,
  pickable,
  blockKeys,
} from './components.js';
import { componentTools, tokenTools, mainRootOf } from './editorTools.js';
import { addRename, renamesOf, withRenames } from '../designSystem.js';
import {
  linkedMains,
  tokenLinks,
  withLibraryMain,
  withLibraryTokens,
  withLibraryUpdate,
  withoutLink,
} from './libraries.js';
import { clickWrite, copyType } from './clickWrite.js';
import { useLibraries } from './useLibraries.js';
import { moveVars, moveVarsInHtml, tokenMoves } from './pageTokens.js';
import StageParts, { PartInspector, FrameInspector } from './StageParts.jsx';
import {
  layoutParts,
  layoutSite,
  frameAt,
  rowView,
  frameView,
  revealView,
  fitView,
  frameResize,
  labelText,
  labelLevels,
  CARD_W,
  SYSTEM_H,
  DATA_W,
  PART_SCALE,
  SIDE_GAP,
} from './stageLayout.js';
import { useStage } from './stageStore.js';
import { fitGuard, FIT_MIN, FIT_MAX } from './frameFit.js';
import {
  movedFar,
  resizedAxes,
  handlesFor,
  pressMoves,
  marqueePick,
  clipBox,
} from './selectTools.js';
import {
  resetAt as resetBpRules,
  overriddenAt,
  hiddenAtBp,
  clearDisplayRules,
} from './bpOverrides.js';
import {
  replacesFor,
  dropFilesOf,
  holdsFiles,
  dragGhost,
} from './dropOnPage.js';
import {
  menuCommands,
  layerCommands,
  pageCommands,
  insertCommands,
  runCommand,
} from './commands.js';
import { withBranch, movedBranch, withoutBranch } from './branches.js';
import {
  paddingBands,
  paddingChange,
  dragged,
  trackEdges,
  resizedTracks,
} from './stageSpacing.js';
import { LOOKS, lookTokens, canTakeLook, lookBeside } from './looks.js';
import DesignGuide, { useGuide, guideDid } from './DesignGuide.jsx';
import { selectionKind, suggestionsFor, lookToTry, SENT } from './guide.js';
import {
  scaleFor,
  exportName,
  pagePicture,
  cropPicture,
  pictureAsPdf,
  savePicture,
  copyPicture,
  pageShots,
} from './exportPicture.js';
import { MAX_FOCUS, PAGE_WHOLE_MAX } from '../../../server/models.js';
import { packedLength } from '../pageData.js';
import {
  MAKE,
  pagePictures,
  planPictures,
  pricedItems,
  makingText,
  lookOf,
} from './agentMedia.js';
import {
  pageOutline,
  asksQuestion,
  askedPage,
  pageParts,
  partOf,
} from './agentOutline.js';
import { withClear } from './clearPictures.js';
import {
  webPaste,
  sourceCopy,
  ownNames,
  pictureUrls,
  pictureSwaps,
  fontHref,
  MAX_PICTURES,
} from './webPaste.js';
import { isFigmaHtml, readFigmaClipboard } from './figmaClip.js';
import { figmaPage } from './figmaPaste.js';
import { isClearPicture, pictureAlt, pictureShape } from './regen.js';
import {
  BLOCK_ITEMS,
  FIELD_KINDS,
  fieldHtml,
  fieldName,
  formFields,
} from './blocks.js';
import { SECTION_TILES, describedSection } from './sectionKinds.js';
import { ICON, iconAttrs, namedFor } from './icons.js';
import {
  VIDEO_HEAVY,
  bgHolder,
  bgVideoHtml,
  motionHtml,
  videoHtml,
} from './media.js';
import { formName } from '../siteForms.js';
import './design.css';
import { useOtherPages } from './findPages.js';
import { later, laterView, useLater, prefetchLater } from './later.js';

// Tools most pages never open load when they're first used (later.js).
const pathTools = later(() => import('./pathData.js'));
const VectorOverlay = laterView(
  later(() => import('./VectorOverlay.jsx')),
  (m) => m.VectorOverlay,
);
const rulers = later(() => import('./Rulers.jsx'));
const Rulers = laterView(rulers, (m) => m.Rulers);
const VersionCompare = laterView(later(() => import('./VersionCompare.jsx')));
const DesignAgent = laterView(later(() => import('./DesignAgent.jsx')));
const VariantsView = laterView(later(() => import('./VariantsView.jsx')));
const promptTools = later(() => import('./pagePrompt.js'));
const copyTools = later(() => import('./layerCopy.js'));
const clipboardTools = later(() => import('./layerClipboard.js'));
const MotionTimeline = laterView(later(() => import('./MotionTimeline.jsx')));
const motionTools = later(() => import('./motionTimeline.js'));
const FindPanel = laterView(later(() => import('./FindPanel.jsx')));
const findTools = later(() => import('./findText.js'));
const LiveEdit = laterView(later(() => import('./LiveEdit.jsx')));
const PlayView = laterView(later(() => import('./PlayView.jsx')));
const reviewTools = later(() => import('./pageReview.js'));
const codeTools = later(() => import('./copyCode.js'));
const ShortcutList = laterView(later(() => import('./ShortcutList.jsx')));
const DesignAssets = laterView(later(() => import('./DesignAssets.jsx')));
// The ready-made sections' makers, from when one is first put in.
const sectionTools = later(() => import('./sections.js'));

/* The Design tab: a page, SVG or Three.js scene made in code, edited the way
   Figma and Framer edit a design. The page runs live in a sandboxed frame
   (bridge.js answers for it); the studio keeps its own copy of the file
   (designDoc.js) where every change is made first, so undo, redo and Save
   work on the file itself. Layers on the left, the page in the middle with
   its selection, handles and guides, and everything about the selection on
   the right. Save writes a new version of the file, free, as a run of the
   node it came from. */

const ADDRESS =
  /facet:asset\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/g;
const PAD = 40;
const SNAP = 5;
const NO_HEIGHTS = new Map();
// The count of changes sent to previews, across every page's editor.
const opClock = { n: 0 };
// The count of whole documents loaded, across every page's editor (a
// restore remounts the editor: its new document is still a new one).
const docClock = { n: 0 };
// Below the site's parts, before a row's name may go beside it.
const PART_GAP_SIDE = 200;
// (A site's stage goes further out: a dozen pages, each three tall frames.)
const MIN_ZS = 0.01;
const MIN_Z = 0.05,
  MAX_Z = 8;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');
const short = () => Math.random().toString(36).slice(2, 7);

/* What the Insert panel and the draw tools add, in the page's own look:
   boxes a tint of its text colour (so they show on a dark page and a
   light one), a button in its accent and font when it has them. */
const BOX =
  'background: color-mix(in srgb, currentColor 12%, transparent); border-radius: 10px;';
// A library picture's address on a page.
const FILE_SRC = /^facet:asset\/([0-9a-f-]{36})$/;
// Fil's image tools that don't end in one picture to put back on the page.
const ONE_PICTURE_OFF = ['layers', 'grid'];
const HTML_ITEMS = [
  // Ready-made sections (sectionKinds.js, made by sections.js, which
  // insertBlock waits for), each kind opening its layouts, and one
  // described for the agent to make.
  ...SECTION_TILES.map((k) => ({
    ...k,
    layouts: k.layouts.map((l) => ({
      ...l,
      make: (ctx, input) => sectionTools.now.SECTION_MAKERS[l.key](ctx, input),
    })),
  })),
  {
    key: 'describe-section',
    group: 'Sections',
    label: 'Describe',
    icon: 'sparkle',
    tip: 'Describe a section',
    agent: true,
    ask: {
      label: 'What it should have. The agent makes it in this page’s look.',
      ph: 'Three plans, the middle one featured…',
      area: true,
    },
  },
  // Fil's own media (media.js): the canvas's motion scenes.
  {
    key: 'scene-motion',
    group: 'From Fil',
    label: 'Motion',
    icon: 'clapper',
    tip: 'Motion scene',
    scenes: 'motion',
  },
  {
    key: 'frame',
    group: 'Layout',
    label: 'Frame',
    icon: 'frame',
    kbd: 'F',
    tip: 'A box to hold other layers',
    html: `<div style="width: 240px; height: 160px; ${BOX}"></div>`,
  },
  {
    key: 'stack',
    group: 'Layout',
    label: 'Stack',
    icon: 'stack-h',
    tip: 'Children side by side (flex)',
    html: `<div style="display: flex; align-items: center; gap: 16px; padding: 16px;"><div style="width: 96px; height: 96px; ${BOX}"></div><div style="width: 96px; height: 96px; ${BOX}"></div></div>`,
  },
  {
    key: 'column',
    group: 'Layout',
    label: 'Column',
    icon: 'stack-v',
    tip: 'Children stacked (flex column)',
    html: `<div style="display: flex; flex-direction: column; gap: 12px; padding: 16px;"><div style="height: 64px; ${BOX}"></div><div style="height: 64px; ${BOX}"></div></div>`,
  },
  {
    key: 'grid',
    group: 'Layout',
    label: 'Grid',
    icon: 'grid',
    tip: 'A three-column grid',
    html: `<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px;"><div style="aspect-ratio: 1; ${BOX}"></div><div style="aspect-ratio: 1; ${BOX}"></div><div style="aspect-ratio: 1; ${BOX}"></div></div>`,
  },
  {
    key: 'section',
    group: 'Layout',
    label: 'Section',
    icon: 'panel-l',
    tip: 'A page section with a title',
    html: '<section style="padding: 96px 64px;"><h2 style="font-size: 40px; line-height: 1.1; margin: 0 0 16px;">Section title</h2><p style="max-width: 36em; font-size: 18px; line-height: 1.6; margin: 0;">Say what this section is about in a sentence or two.</p></section>',
  },
  {
    key: 'heading',
    group: 'Text',
    label: 'Heading',
    icon: 'heading',
    tip: 'A heading',
    html: '<h2>Heading</h2>',
  },
  {
    key: 'text',
    group: 'Text',
    label: 'Text',
    icon: 'type',
    kbd: 'T',
    tip: 'A paragraph',
    html: '<p>Write something here.</p>',
  },
  {
    key: 'link',
    group: 'Text',
    label: 'Link',
    icon: 'link',
    tip: 'A text link',
    html: '<a href="#">Link</a>',
  },
  {
    key: 'list',
    group: 'Text',
    label: 'List',
    icon: 'menu',
    tip: 'A bulleted list',
    html: '<ul><li>First item</li><li>Second item</li><li>Third item</li></ul>',
  },
  {
    key: 'quote',
    group: 'Text',
    label: 'Quote',
    icon: 'pilcrow',
    tip: 'A quotation',
    html: '<blockquote style="font-size: 24px; line-height: 1.4; margin: 0;">“A line worth quoting.”</blockquote>',
  },
  {
    key: 'button',
    group: 'Elements',
    label: 'Button',
    icon: 'btn-shape',
    tip: 'A button link',
    html: '<a href="#" style="display: inline-block; padding: 14px 24px; border-radius: 999px; background: var(--color-accent, #111111); color: var(--color-bg, #ffffff); font: 600 15px/1 var(--font-body, system-ui, sans-serif); text-decoration: none;">Button</a>',
  },
  {
    key: 'image',
    group: 'Elements',
    label: 'Image',
    icon: 'image',
    kbd: 'I',
    tip: 'A picture; pick it from your library',
    html: '<img src="facet:slot" alt="" style="display: block; width: 320px; max-width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 12px;">',
  },
  {
    key: 'divider',
    group: 'Elements',
    label: 'Divider',
    icon: 'minus',
    tip: 'A line',
    html: '<hr style="border: 0; border-top: 1px solid currentColor; opacity: 0.2; margin: 24px 0;">',
  },
  {
    key: 'input',
    group: 'Elements',
    label: 'Input',
    icon: 'input-box',
    tip: 'A text field',
    html: '<input type="email" placeholder="you@example.com" style="padding: 12px 14px; border: 1px solid color-mix(in srgb, currentColor 25%, transparent); border-radius: 10px; background: transparent; color: inherit; font: 15px var(--font-body, system-ui, sans-serif);">',
  },
  {
    key: 'video',
    group: 'Elements',
    label: 'Video',
    icon: 'film',
    tip: 'A video player',
    html: '<video controls playsinline style="display: block; width: 480px; max-width: 100%; aspect-ratio: 16 / 9; background: #000000; border-radius: 12px;"></video>',
  },
  // (Picked from the icon library: IconPicker.jsx.)
  {
    key: 'icon',
    group: 'Elements',
    label: 'Icon',
    icon: 'star',
    tip: 'Icon',
    icons: true,
  },
  // Ready-made blocks and embeds (blocks.js), made for the page they go in.
  ...BLOCK_ITEMS,
];
const SVG_ITEMS = [
  {
    key: 'rect',
    group: 'Shapes',
    label: 'Rectangle',
    icon: 'square',
    kbd: 'R',
    tip: 'A rectangle',
    make: (b) =>
      `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="#7c8cff"/>`,
  },
  {
    key: 'ellipse',
    group: 'Shapes',
    label: 'Ellipse',
    icon: 'circle',
    kbd: 'O',
    tip: 'An ellipse',
    make: (b) =>
      `<ellipse cx="${b.x + b.w / 2}" cy="${b.y + b.h / 2}" rx="${b.w / 2}" ry="${b.h / 2}" fill="#ff7a59"/>`,
  },
  {
    key: 'line',
    group: 'Shapes',
    label: 'Line',
    icon: 'slash',
    kbd: 'L',
    tip: 'A line',
    make: (b) =>
      `<line x1="${b.x}" y1="${b.y + b.h}" x2="${b.x + b.w}" y2="${b.y}" stroke="#222222" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    key: 'star',
    group: 'Shapes',
    label: 'Star',
    icon: 'star',
    tip: 'A star',
    make: (b) => `<path d="${starPath(b)}" fill="#ffd166"/>`,
  },
  {
    key: 'text',
    group: 'Shapes',
    label: 'Text',
    icon: 'type',
    kbd: 'T',
    tip: 'A line of text',
    make: (b) =>
      `<text x="${b.x}" y="${b.y + Math.max(24, b.h * 0.8)}" font-family="sans-serif" font-size="${Math.max(24, Math.round(b.h * 0.8))}" fill="#222222">Text</text>`,
  },
  {
    key: 'group',
    group: 'Shapes',
    label: 'Group',
    icon: 'group',
    tip: 'An empty group',
    make: () => '<g></g>',
  },
];
function starPath({ x, y, w, h }) {
  const cx = x + w / 2,
    cy = y + h / 2;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.4 : 1;
    pts.push(
      `${fmtNum(cx + (Math.cos(a) * r * w) / 2)} ${fmtNum(cy + (Math.sin(a) * r * h) / 2)}`,
    );
  }
  return 'M' + pts.join('L') + 'Z';
}
/* The shapes a page's Shape tool draws (in the frame under where it
   starts, as a frame is): a rectangle and an ellipse are boxes with a
   fill, a line and a star small SVGs in the text's colour. `b` the box
   dragged out, `back` whether the line runs back up or across it. */
const PAGE_SHAPES = {
  rect: { label: 'Rectangle', icon: 'square', kbd: 'R' },
  ellipse: { label: 'Ellipse', icon: 'circle', kbd: 'O' },
  line: { label: 'Line', icon: 'slash', kbd: 'L' },
  star: { label: 'Star', icon: 'star' },
};
function pageShape(which, b, { flipX = false, flipY = false } = {}) {
  const w = Math.max(1, Math.round(b.w)),
    h = Math.max(1, Math.round(b.h));
  if (which === 'rect')
    return `<div data-name="Rectangle" style="width: ${w}px; height: ${h}px; background-color: #d9d9d9;"></div>`;
  if (which === 'ellipse')
    return `<div data-name="Ellipse" style="width: ${w}px; height: ${h}px; border-radius: 50%; background-color: #d9d9d9;"></div>`;
  if (which === 'line') {
    const x1 = flipX ? w : 0,
      x2 = flipX ? 0 : w,
      y1 = flipY ? h : 0,
      y2 = flipY ? 0 : h;
    return `<svg data-name="Line" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display: block; overflow: visible;"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/></svg>`;
  }
  return `<svg data-name="Star" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="#d9d9d9" style="display: block; overflow: visible;"><path d="${starPath({ x: 0, y: 0, w, h })}"/></svg>`;
}
// The attributes that make each SVG shape's outline (a path's `d` instead).
const GEOM = {
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
};
const GEO_TAGS = /^(rect|image|use|foreignObject|ellipse|circle|line)$/i;
// Presentation attributes a group passes down to its children.
const SVG_INHERIT = [
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
];

/** The layers `after` has that `before` didn't, as they're written: the
    deepest of them, so a changed heading shows rather than its section. */
function changedLayers(before, after) {
  const norm = (el) => el.outerHTML.replace(/\sdata-fil-id="[^"]*"/g, '');
  const seen = new Set([...before.root.querySelectorAll('*')].map(norm));
  const list = [...after.root.querySelectorAll('[' + ID + ']')].filter(
    (el) =>
      !/^(script|style|link|meta|noscript|template)$/i.test(el.localName) &&
      !seen.has(norm(el)),
  );
  return list
    .filter((el) => !list.some((o) => o !== el && el.contains(o)))
    .slice(0, 8)
    .map((el) => ({ id: el.getAttribute(ID), name: nameOf(el) }));
}

export default function DesignEditor({
  asset,
  kind,
  onSave,
  onSaved,
  onClose,
  onDirty,
  ask: askSeq = 0,
  active = true,
  // A new count when a file this one uses saved while it's shown: it takes
  // the change in place (DesignStudio's pulse).
  pulse = 0,
  takeNews = () => [],
  tabs = null,
  library = [],
  // The files on the page's canvas (Assets › This canvas).
  canvasLibrary = [],
  // Version history ({load(asset), assetOf(id), nameOf(userId)}): only
  // where versions are kept (a canvas node), so not everywhere.
  history = null,
  // The agent ({models, costOf, whyNot, run, status, cancel, adopt}): where
  // a page can be revised on its canvas node.
  agent = null,
  // Design systems ({of, create, save, open}): on a canvas.
  system = null,
  // Design systems' changes not yet saved, by node (DesignStudio.jsx): a
  // page shows its own system's. A system reports its own (`onDraft`).
  drafts = null,
  onDraft = null,
  // Site data ({of, updatePages}): what a page shows (siteData.js).
  data: dataApi = null,
  // New pictures ({models, costOf, whyNot, run, status}): image runs.
  images = null,
  // New videos (the same, for video runs): what the agent makes.
  videos = null,
  // The site a page is part of ({download}).
  site = null,
  // The canvas's other pages and systems, opened beside this one
  // ({list, current, dirty, open, openFile, create}; DesignStudio.jsx).
  studio = null,
  // The file's name in the top bar, and what closing says of other files
  // with changes.
  title = '',
  closeNote = '',
  // A page's branches (branches.js, the canvas's: { list, keep, main }).
  branches = null,
  formFiles = false,
  // ⌘K's commands, while it's the one shown (commands.js).
  commands = null,
  // Another file is shown: this one keeps its changes but not its frame.
  asleep = false,
  // A new value whenever a site's data or design system changes on the
  // canvas: what the page is built from is read again (and taken in).
  siteStamp = '',
  // Find (⌘F): what's asked for, the studio's as pages change.
  find = null,
  setFind = null,
  // A main component to select once open ({key, seq}), and the page it
  // was opened from ({label, open}).
  showMain = null,
  back = null,
  // A right panel to show ({id: 'agent', seq}: the agent, its box focused).
  openPanel = null,
  // The studio's shared stage (stageStore.js): its camera, the heights of
  // the site's pages and their documents; this page's key there; and how it
  // was last opened ({seq, stay, bp, at}: from a frame on the stage, the
  // view staying where it is).
  stage: stageStore = null,
  // This file's key in DesignStudio (its canvas node), for Pages and the
  // stage.
  pageKey = null,
  show = null,
  // Open in 3D editor (model3d/pageScene.js): (file, { note, asset }) puts
  // the scene the page draws on the canvas as a model, opened in the 3D
  // editor (the new file, or null).
  open3d = null,
  // The canvas's motion scenes (WorkspaceCanvas.jsx).
  scenes = null,
}) {
  const { toast, openMenu } = useUI();
  // Get started with Design (DesignGuide.jsx), each person's own: its steps
  // tick wherever the thing they ask for is done, however it's done.
  const guideUser = useAuth()?.user?.id || null;
  const guide = useGuide(guideUser);
  const didStep = (id) => kind === 'html' && guideDid(guideUser, id);
  const [status, setStatus] = useState('loading');
  const [problem, setProblem] = useState('');
  const doc = useRef(null);
  const d = doc.current;
  const [ver, setVer] = useState(0);
  const bump = () => setVer((v) => v + 1);
  // State, not a memo: it must outlive hot reloads, as the frame does.
  const [token] = useState(() => crypto.randomUUID());
  const cfg = useRef(null);
  const [src, setSrc] = useState(null);
  const [frameKey, setFrameKey] = useState(0);
  const frameKeyRef = useRef(0);
  frameKeyRef.current = frameKey;
  // The right panel (the inspector, the agent or the version history), the
  // version being looked at, and a tick that reloads the history after a
  // save. The agent's open again if it was when the file last closed.
  const threadKey = pageKey || asset?.id || null;
  const [panel, setPanel] = useState(() =>
    agent && kind === 'html' && keptThread(threadKey).panel === 'agent'
      ? 'agent'
      : 'design',
  );
  const [viewing, setViewing] = useState(null);
  // The version looked at, side by side with another.
  const [sideBySide, setSideBySide] = useState(false);
  useEffect(() => {
    if (!viewing) setSideBySide(false);
  }, [viewing]);
  const [histTick, setHistTick] = useState(0);
  // Bound layers typed into since the last save (their data goes back to
  // the data file when the page is saved).
  const dataTouched = useRef(new Set());
  // The agent's run on this page ({jobId, prompt, model, from}), whether
  // it's being started (saving, confirming the cost), and the layers its
  // last edit changed.
  const [agentRun, setAgentRun] = useState(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const [changed, setChanged] = useState(null);
  const [focusOff, setFocusOff] = useState(false);
  // Requests that didn't make an edit (failed, canceled), shown in the
  // thread with a way to try again; and questions the agent answered here
  // ({ key, prompt, reply, at }). Kept for when the file opens again
  // (agentThread.js): unlike edits, they're in no version history.
  const [missed, setMissed] = useKept(threadKey, 'missed');
  const [answers, setAnswers] = useKept(threadKey, 'answers');
  // New pages of the site it was asked for, each its own node on the
  // canvas ({ key, prompt, name, page, jobId, model, about, at, ctx,
  // approved }).
  const [pagesMade, setPagesMade] = useKept(threadKey, 'pages');
  // Messages a new page made from another page left for this one (its
  // footer's link, a button leading to it), sent once the agent is free.
  const [nextUp, setNextUp] = useKept(threadKey, 'next');
  // Directions compared for a change (variations, agentModes.js), kept by
  // request: each its run, name and brief, and the one used. While one is
  // open to compare (`vary`: its key, the page it starts from and its text)
  // the page waits, nothing changing it, as while the agent edits; it's
  // shown over the stage while `comparing`.
  const [variants, setVariants] = useKept(threadKey, 'variants');
  const [vary, setVary] = useState(null);
  const [comparing, setComparing] = useState(null);
  // What the look at each edit's result saw (server/agentPlan.js), by run.
  const [looks, setLooks] = useKept(threadKey, 'looks');
  // What a request makes besides its edit, newest last: { key (its run's
  // job, or its own for pictures alone), prompt, edit, approved, items },
  // each item { mark, kind, name, prompt, alt, model, cost, w, h, clear,
  // at (the layer it replaces), src, jobId, error, lost }. Shown in the
  // thread under its request; kept in a ref too, for what's read after an
  // await. Pictures alone, once approved, are kept for when the file opens
  // again (agentThread.js), as the thread shows them with those from before.
  const [made, setMade] = useState([]);
  const madeRef = useRef(made);
  const [shownMade, keepMade] = useKeptMedia(threadKey, made);
  const changeMade = (fn) => {
    madeRef.current = fn(madeRef.current);
    setMade(madeRef.current);
    keepMade(madeRef.current);
  };
  const setItem = (key, mark, patch) =>
    changeMade((list) =>
      list.map((m) =>
        m.key === key
          ? {
              ...m,
              items: m.items.map((x) =>
                x.mark === mark ? { ...x, ...patch } : x,
              ),
            }
          : m,
      ),
    );
  // The request being planned, before it's asked, and its turn: Cancel
  // (or Esc) stops it until what it costs is approved, nothing spent.
  const [planning, setPlanning] = useState(null);
  const turnRef = useRef(null);
  // A run's cost, asked in the agent's thread.
  const approval = useApproval(threadKey);
  // While the agent works on the file, or asks to, nothing else changes it
  // (what it edits was saved just before it asked).
  const lockedRef = useRef(false);
  // Said once: a change in one entry of a list that's an instance stays its own.
  const ownHint = useRef(false);
  // From the save before a run until it's started or given up.
  const startingRef = useRef(false);
  const working = !!(agentRun || agentBusy || vary);
  lockedRef.current = !!(
    agentRun ||
    approval.asking ||
    startingRef.current ||
    vary
  );
  // The panel to go back to when the history closes.
  const lastPanel = useRef('design');
  // Whether the agent was open, for the next time the file opens.
  useEffect(() => {
    if (panel !== 'design' && panel !== 'agent') return;
    if (panel === 'agent' || keptThread(threadKey).panel)
      keepThread(threadKey, { panel });
  }, [panel, threadKey]);
  // The design system this file uses ({node, asset, text, name}), or is
  // ({self}), and a tick that reads it again.
  const [sys, setSys] = useState(null);
  const [sysTick, setSysTick] = useState(0);
  const systemRef = useRef(system);
  systemRef.current = system;
  // A system just made or imported for this page: the one it uses until
  // its tokens name one.
  const madeSys = useRef(null);
  const importRef = useRef(null);
  const histRef = useRef(history);
  histRef.current = history;
  const [live, setLive] = useState(false);
  // Once the page can be edited, the tools that load on first use come
  // while the browser is idle (later.js).
  useEffect(() => {
    if (live) prefetchLater();
  }, [live]);
  const base = useRef(asset);
  // Claude working on a message with Fil's tools (design/designWork.js,
  // server/designChat.js): on a page (not a design system), where the canvas
  // lets it; its turns sit in the thread with the rest.
  const work = useDesignWork(
    agent?.work &&
      kind === 'html' &&
      asset.mime_type !== SYSTEM_MIME &&
      base.current?.mime_type !== SYSTEM_MIME
      ? agent.work(base.current || asset, pageKey)
      : null,
  );
  // The message sent there by each turn of the thread ({ ctx, at }), by its
  // id: what its page change goes with.
  const workSent = useRef(new Map());
  // The reply whose page change is on its way to being made.
  const changing = useRef(null);
  // What the file was when this copy last matched it (mergeDoc.js): what a
  // newer version saved elsewhere is compared with.
  const matched = useRef(null);

  // Selection, hover and what the page reports about them.
  const [sel, setSelState] = useState([]);
  const selRef = useRef(sel);
  const setSel = (next) => {
    selRef.current = next;
    setSelState(next);
  };
  const [hover, setHover] = useState(null);
  const [locked, setLocked] = useState(() => new Set());
  const [geo, setGeo] = useState({ rects: {}, box: null, box3: null });
  // What the page computes for the primary selection, with its id: a
  // reply for the layer selected before never stands for this one.
  const [computedFor, setComputed] = useState(null);
  const [vars, setVars] = useState([]);
  const [fonts, setFonts] = useState([]);
  // The fonts the page brings itself (a word on any other that isn't here).
  const [served, setServed] = useState(null);
  const [spacing, setSpacing] = useState(false);
  // The selection's options in a bar by it on the stage (FloatBar.jsx),
  // unless turned off (View in the Fil menu, or the bar's own menu).
  const [fbarOn, showFbar] = useFloatBarOn();
  // The pointer over it: nothing on the page under it lights up.
  const overBar = useRef(false);
  const [alt, setAlt] = useState(false);
  const [space, setSpace] = useState(false);

  // The canvas: breakpoint, frame size, zoom and pan.
  const [bp, setBp] = useState('base');
  const [custom, setCustom] = useState(null);
  // The frame itself selected (its name clicked, an edge grabbed), as
  // Figma selects a frame; or one of the site's parts beside it ('sys',
  // 'data:<node>', 'comp:<key>'), and the one under the pointer.
  const [frameSel, setFrameSel] = useState(false);
  const [partSel, setPartSel] = useState(null);
  const [partHover, setPartHover] = useState(null);
  // Another frame of the site under the pointer ('page|bp').
  const [pvHover, setPvHover] = useState(null);
  // The parts' sizes once drawn (the data's table, the components), the
  // width each component's first instance has on the page, and the box
  // around the page and its parts, which the view fits.
  const [partSizes, setPartSizes] = useState({});
  const [instW, setInstW] = useState({});
  const [partsBox, setPartsBox] = useState(null);
  const placedRef = useRef([]);
  // Whether the page's design system and data have been read: until then
  // the stage waits, so the page doesn't jump once its parts are in.
  const [sysKnown, setSysKnown] = useState(false);
  const [dataKnown, setDataKnown] = useState(false);
  const [settled, setSettled] = useState(false);
  const stage = useRef(null);
  const [stageSize, setStageSize] = useState([0, 0]);
  // Where the stage is in the window, for the previews drawn under it.
  const [stageRect, setStageRect] = useState(null);
  const [view, setViewState] = useState(null);
  const [tool, setTool] = useState('select');
  // Play: the page in full, scrolling, at a device ({bp}), over the stage.
  const [play, setPlay] = useState(null);
  // The site's breakpoints' widths (cssValues.js): the open page's, which the
  // Design tab works at; and their popover, from View.
  const widthsRef = useRef(null);
  const [bpWidths, setBpWidths] = useState(null);
  // Every key, from ? or View (ShortcutList.jsx).
  const [keyList, setKeyList] = useState(false);
  const [left, setLeft] = useState('layers');
  const [editing, setEditingState] = useState(null);
  // Typing in place, for handlers that outlive a render, and who waits for
  // the typing to reach the file.
  const editingRef = useRef(null);
  const setEditing = (v) => {
    editingRef.current = v;
    setEditingState(v);
  };
  const flushes = useRef([]);
  const [svgText, setSvgText] = useState(null);
  const [drag, setDrag] = useState(null);
  // The pen's path being drawn, or a path's points being edited
  // (VectorOverlay.jsx); the Shape tool's last shape.
  const [vec, setVec] = useState(null);
  const vecRef = useRef(vec);
  vecRef.current = vec;
  const [shapeTool, setShapeTool] = useState('rect');
  // Rulers (with the page's guides) and the layout grid (layoutGrid.js),
  // shown as each person likes them; a guide being dragged.
  const flagOn = (k) => {
    try {
      return localStorage.getItem(k) === 'on';
    } catch {
      return false;
    }
  };
  const keepFlag = (k, on) => {
    try {
      localStorage.setItem(k, on ? 'on' : 'off');
    } catch {
      // (Private windows: for this visit only.)
    }
  };
  const [showRulers, setShowRulers] = useState(() =>
    flagOn('fil.design.rulers'),
  );
  const [showGrid, setShowGrid] = useState(() => flagOn('fil.design.grid'));
  const [guideDrag, setGuideDrag] = useState(null);
  const toggleRulers = () =>
    setShowRulers((on) => (keepFlag('fil.design.rulers', !on), !on));
  // The motion timeline under the stage (⇧T).
  const [timeline, setTimeline] = useState(false);
  // Quick words being written for a layer.
  const [wording, setWording] = useState(null);
  const toggleGrid = () =>
    setShowGrid((on) => (keepFlag('fil.design.grid', !on), !on));
  useEffect(() => {
    if (PAGE_SHAPES[tool]) setShapeTool(tool);
    // Another tool ends the pen's path where it is.
    if (tool !== 'pen' && vecRef.current?.mode === 'pen')
      finishPen(vecRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool]);
  // Selecting something else lets the points go.
  useEffect(() => {
    if (vec?.mode === 'points' && (sel.length !== 1 || sel[0] !== vec.id))
      setVec(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  // The pen's next line follows the pointer.
  useEffect(() => {
    if (vec?.mode !== 'pen') return;
    const move = (ev) =>
      setVec((c) =>
        c?.mode === 'pen' && stage.current ? { ...c, hover: toFrame(ev) } : c,
      );
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vec?.mode]);
  const [picker, setPicker] = useState(null);
  const [htmlEdit, setHtmlEdit] = useState(null);
  const [askClose, setAskClose] = useState(false);
  const [saving, setSaving] = useState(false);
  const [three, setThree] = useState(null);
  // The scene being taken to the 3D editor; one asked for on opening.
  const [grabbing3, setGrabbing3] = useState(false);
  const want3 = useRef(0);
  const frame = useRef(null);
  // Pictures being made for the page's images, by layer: { jobId, model,
  // since } (no jobId while it starts).
  const [regen, setRegen] = useState({});
  // A page's picture open in Fil's image tools, over the page: { id: its
  // layer, asset, tool }.
  const [pictureEdit, setPictureEdit] = useState(null);

  // History: each step's ops and the ops that undo them.
  const hist = useRef({ done: [], undone: [], saved: null });
  // Text being typed in place counts too: it's a change on its way.
  const dirty =
    (hist.current.done.at(-1) || null) !== hist.current.saved || !!editing;

  /* ---------- loading ---------- */
  const links = useRef(new Map());
  const livify = useCallback(
    async (text) => {
      const s = String(text ?? '');
      const ids = [
        ...new Set([...s.matchAll(ADDRESS)].map((m) => m[1])),
      ].filter((id) => !links.current.has(id));
      if (ids.length && asset.workspace_id) {
        const got = await assetLinks(asset.workspace_id, ids).catch(
          () => new Map(),
        );
        for (const id of ids) links.current.set(id, got.get(id) || null);
      }
      return s
        .replace(ADDRESS, (m, id) => links.current.get(id) || m)
        .replace(/facet:slot/g, SLOT_FILL);
    },
    [asset.workspace_id],
  );
  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const text = await pageText({ id: asset.id, url: asset.url });
        if (!text) throw new Error('This file is empty.');
        if (kind === 'html')
          setBreakpointWidths((widthsRef.current = breakpointsOf(text)));
        const next = openDoc(text, kind);
        const is3 = kind === 'html' && usesThree(text);
        cfg.current = {
          token,
          mode: kind,
          threeSpec: is3 ? threeSpec(text) : null,
          // On a site's stage: as tall as the page, its viewport the
          // breakpoint's (frameFit.js).
          fit: rowsMode ? { vh: vpH } : null,
        };
        const html = await livify(liveHtml(next, cfg.current));
        if (!on) return;
        doc.current = next;
        matched.current = baseOf(next);
        // (Its previews take this document as new, whatever they had.)
        nextSeq();
        docEpoch.current = ++docClock.n;
        setThree(
          is3 ? { ready: false, tree: null, sel: null, props: null } : null,
        );
        setSrc(html);
        setStatus('ready');
        bump();
      } catch (e) {
        if (!on) return;
        setProblem(e?.message || 'This file couldn’t be opened.');
        setStatus('error');
      }
    })();
    return () => {
      on = false;
    };
    // Opened once per file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id]);

  /* ---------- the bridge ---------- */
  const seq = useRef(0);
  const waits = useRef(new Map());
  const post = useCallback(
    (m) => {
      const w = frame.current?.contentWindow;
      if (w) w.postMessage({ ...m, fil: token }, '*');
    },
    [token],
  );
  // (`wait`: how long an answer may take, longer for a whole page's.)
  const ask = useCallback(
    (m, wait = 2000) =>
      new Promise((done) => {
        const s = ++seq.current;
        waits.current.set(s, done);
        post({ ...m, seq: s });
        setTimeout(() => {
          if (waits.current.delete(s)) done(null);
        }, wait);
      }),
    [post],
  );
  // Ops reach the page in order, with library images signed first; on a
  // site's stage, its previews too (counted, so a preview knows which it
  // has: opBus, below).
  const chain = useRef(Promise.resolve());
  // (`opSeq`: the last count this editor took, from the studio-wide one, so a
  // page opened again counts on from where its previews are.)
  const opSeq = useRef(0);
  // Which whole document this is (bumped by a restore, a pull, an agent's
  // edit): its previews load it again whatever changes they made since.
  const docEpoch = useRef(0);
  const nextSeq = () => (opSeq.current = ++opClock.n);
  const opBus = useRef(null);
  const sendOps = useCallback(
    (ops) => {
      if (!ops.length) return;
      const seq = nextSeq();
      // (A 3D scene's changes aren't made in the previews: they load the
      // page again with them.)
      if (ops.some((o) => o.t === 'three')) nextSeq();
      chain.current = chain.current.then(async () => {
        const out = [];
        for (const op of ops) {
          const o = { ...op };
          for (const k of ['h', 'v', 'css'])
            if (typeof o[k] === 'string' && /facet:(asset|slot)/.test(o[k]))
              o[k] = await livify(o[k]);
          out.push(o);
        }
        post({ type: 'ops', ops: out });
        opBus.current?.(seq, out);
      });
    },
    [livify, post],
  );
  const handler = useRef(null);
  useEffect(() => {
    const on = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const m = e.data;
      if (!m || m.fil !== token || typeof m.type !== 'string') return;
      handler.current?.(m);
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, [token]);

  /* ---------- changes and history ---------- */
  /** Makes `ops` on the file and the page as one undo step. A `merge` key
      folds a run of the same change (a drag, arrow keys) into one step;
      `join`, a step still the last one and unsaved, takes these into it
      (a paste's pictures, once in the library). */
  function commit(ops, { merge, force, join } = {}) {
    const dd = doc.current;
    if (!dd || !ops.length || lockedRef.current) return false;
    if (!force && dd.kind === 'html') {
      // A list's entries are in the data's order: one moved on the page
      // moves there (and on every page showing it), or is refused.
      const em = pageDataRef.current && entryMoveOf(dd, ops);
      if (em) return entries.moveEntries(em);
      if (isSystem) ops = ops.flatMap((op) => mainRemoval(dd, op));
      // A layer in a list entry is changed in every entry.
      if (dd.doc.querySelector('[' + EACH + ']')) ops = fanOut(dd, ops);
      ops = guardOps(dd, ops);
      if (!ops) return false;
      // Words typed into text bound to data show in its other copies on
      // the page at once (the nav's button and the hero's), not only once
      // the data's saved.
      if (pageDataRef.current) ops = [...ops, ...sameBound(dd, ops)];
    }
    // What's bound and typed into goes back to the data on save.
    if (dd.kind === 'html')
      for (const op of ops) {
        const el =
          op.id && (op.t === 'html' || op.t === 'attr') && byId(dd, op.id);
        // The bound element itself (rich text around a paragraph typed in).
        if (el && isDataOp(op, el))
          dataTouched.current.add(
            (op.t === 'html' && boundHost(el)?.getAttribute(ID)) || op.id,
          );
      }
    const { done, undo } = run(dd, ops);
    if (!done.length) return false;
    sendOps(done);
    const h = hist.current;
    const top = h.done.at(-1);
    if (join && top === join && top !== h.saved && top !== h.pin && !top.swap) {
      top.ops = [...top.ops, ...done];
      top.undo = [...undo, ...top.undo];
      top.at = Date.now();
    } else if (
      merge &&
      top &&
      top.merge === merge &&
      top !== h.saved &&
      top !== h.pin &&
      Date.now() - top.at < 1500 &&
      sameShape(top.ops, done)
    ) {
      top.ops = done;
      top.at = Date.now();
    } else {
      h.done.push({ ops: done, undo, merge, at: Date.now() });
      if (h.done.length > 300) h.done.shift();
    }
    h.undone = [];
    bump();
    return true;
  }
  /** A step in the page's history that changes only its site's design
      system (`data`: { undo, redo }, each saving a version of it), so ⌘Z
      takes it back as it does the page's own changes. The page is as it
      was: saved, if it was. */
  function siteStep(data) {
    const h = hist.current;
    const clean = (h.done.at(-1) || null) === h.saved;
    const tx = { ops: [], undo: [], data, at: Date.now(), site: true };
    h.done.push(tx);
    if (h.done.length > 300) h.done.shift();
    h.undone = [];
    if (clean) h.saved = tx;
    bump();
  }
  /** An instance's structure is its main's: adding, removing or moving
      layers inside one is refused (the instance itself can move). Its
      other changes are marked as its own (data-fil-o), and kept when it's
      updated from its main. Returns the ops with those marks, or null. */
  function guardOps(dd, ops) {
    const kinds = new Map();
    for (const op of ops) {
      const target = byId(dd, op.t === 'insert' ? op.parent : op.id);
      const inst = target && instanceOf(target);
      const into = op.t === 'move' ? byId(dd, op.parent) : null;
      const intoInst = into && instanceOf(into);
      // An instance moves or goes whole, unless it's inside another one.
      const whole =
        !!inst &&
        inst === target &&
        ['remove', 'move'].includes(op.t) &&
        !instanceOf(target.parentElement);
      if ((inst && structural(op) && !whole) || intoInst) {
        const i = (inst && instanceOf(inst.parentElement)) || inst || intoInst;
        toast(
          op.t === 'replace' && inst === target
            ? `${compName(i)} is an instance: detach it (⌥⌘B) to edit its HTML, or edit its main component.`
            : `${compName(i)} is an instance: its layers can’t be added, removed or moved. Detach it (⌥⌘B) to change them, or edit its main component.`,
          { bad: true },
        );
        return null;
      }
      if (!inst || whole) continue;
      const k = overrideKind(op);
      if (!k) continue;
      // (Said of one, not of a change made to several at once.)
      const it =
        !ownHint.current &&
        !isDataOp(op, target) &&
        new Set(
          ops
            .map((x) => x.id && byId(dd, x.id) && instanceOf(byId(dd, x.id)))
            .filter(Boolean),
        ).size === 1 &&
        itemOf(target);
      if (it && it.item.contains(inst)) {
        ownHint.current = true;
        toast(
          `Changed in this ${compName(inst)} only: it’s its own change. To change every one, edit the main component.`,
          { quiet: true },
        );
      }
      const set =
        kinds.get(target) ||
        new Set(
          String(target.getAttribute(OVERRIDE) || '')
            .split(/\s+/)
            .filter(Boolean),
        );
      set.add(k);
      kinds.set(target, set);
    }
    const marks = [];
    for (const [el, set] of kinds) {
      const v = [...set].join(' ');
      if (v !== (el.getAttribute(OVERRIDE) || ''))
        marks.push({ t: 'attr', id: el.getAttribute(ID), n: OVERRIDE, v });
    }
    return marks.length ? [...ops, ...marks] : ops;
  }
  /** In the system, a main component deleted goes whole: its cell in the
      style guide and its CSS, so pages see it's gone. */
  function mainRemoval(dd, op) {
    if (op.t !== 'remove') return [op];
    const el = byId(dd, op.id);
    // A variant goes with its name; the main and the others stay.
    if (el && el.hasAttribute(VARIANT) && mainRootOf(el) === el)
      return comps.variantRemoval(el);
    if (!el || mainOf(el) !== el) return [op];
    const cell = el.closest('[data-fil-main]');
    const key = cell?.getAttribute('data-fil-main');
    const css = key && dd.doc.querySelector(`style[data-fil-css="${key}"]`);
    return [
      { t: 'remove', id: cell.getAttribute(ID), ws: true },
      ...(css?.getAttribute(ID)
        ? [{ t: 'remove', id: css.getAttribute(ID), ws: true }]
        : []),
    ];
  }
  const sameShape = (a, b) =>
    a.length === b.length &&
    a.every(
      (o, i) =>
        o.t === b[i].t &&
        o.id === b[i].id &&
        o.p === b[i].p &&
        o.n === b[i].n &&
        o.path === b[i].path,
    );
  /** Ends any typing in place and waits until it's in the file. */
  function flushEdit() {
    if (!editingRef.current) return Promise.resolve();
    return new Promise((done) => {
      flushes.current.push(done);
      post({ type: 'endEdit' });
      setTimeout(done, 800);
    });
  }
  useEffect(() => {
    if (!active) flushEdit();
    // Shown again: the Design tab at this page's widths.
    else if (kind === 'html' && widthsRef.current)
      setBreakpointWidths(widthsRef.current);
    // Hiding the tab ends typing; flushEdit reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  /** The site's breakpoints at widths `to` (BreakpointWidths.jsx): every page
      of it and its design system as new versions, opened again here (the
      studio's fixSite); a page on its own, in place, as one undo step. */
  async function applyWidths(to) {
    const from = widthsRef.current || breakpointsOf('');
    const keys = (studio?.list || [])
      .filter((p) => p.kind === 'page' && p.asset)
      .map((p) => p.key);
    try {
      if (studio?.fixSite && keys.includes(pageKey))
        await studio.fixSite({
          pages: keys.map((key) => ({
            key,
            edit: (t) => withBreakpoints(t, from, to),
          })),
          system: (t) => withBreakpoints(t, from, to),
          note: `Breakpoints: Tablet up to ${to.tablet} px, Phone up to ${to.phone} px`,
        });
      else await swapTo(withBreakpoints(serialize(doc.current), from, to));
      toast(`Tablet goes up to ${to.tablet} px, Phone up to ${to.phone} px.`, {
        quiet: true,
      });
    } catch (e) {
      toast(e?.message || 'The widths couldn’t be changed. Try again.', {
        bad: true,
      });
    }
  }
  // Shown again after another file: a fresh frame of the file as it is
  // now, and its design system read again (it may have changed there).
  const slept = useRef(false);
  useEffect(() => {
    if (asleep) {
      slept.current = true;
      setLive(false);
      setHover(null);
      return;
    }
    if (!slept.current || !doc.current) return;
    slept.current = false;
    let on = true;
    livify(liveHtml(doc.current, cfg.current)).then((html) => {
      if (!on) return;
      setSrc(html);
      setFrameKey((k) => k + 1);
      if (three) setThree((t) => t && { ...t, ready: false });
      setSysTick((n) => n + 1);
    });
    return () => {
      on = false;
    };
    // Only on waking; the rest is read from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asleep]);
  /** Shows document `next` in place of the open one: the inert copy and a
      fresh frame. Ids are per document, so what's kept per id is reset. */
  async function showDoc(next) {
    // (A whole new document: its previews load it again.)
    nextSeq();
    docEpoch.current = ++docClock.n;
    mediaRef.current = new Map();
    setLocked(new Set());
    setSel([]);
    setHover(null);
    doc.current = next;
    setLive(false);
    setSrc(await livify(liveHtml(next, cfg.current)));
    setFrameKey((k) => k + 1);
    if (three) setThree({ ready: false, tree: null, sel: null, props: null });
    bump();
  }
  /** Replaces the whole file with `text` as one undo step (a restored
      version, an agent's edit); undoing brings the open document back, with
      its own earlier steps. `saved` when the text is already a saved
      version. */
  async function swapTo(text, { saved = false, note = null } = {}) {
    await flushEdit();
    if (kind === 'html')
      setBreakpointWidths((widthsRef.current = breakpointsOf(text)));
    const next = openDoc(text, kind);
    const h = hist.current;
    // (`note`: what it is, in words, for the version it's saved in.)
    const tx = {
      swap: { before: doc.current, after: next, ...(note ? { note } : {}) },
      at: Date.now(),
    };
    h.done.push(tx);
    if (h.done.length > 300) h.done.shift();
    h.undone = [];
    if (saved) {
      h.saved = tx;
      matched.current = baseOf(next);
    }
    await showDoc(next);
  }
  /* ---------- branches ---------- */
  // The branch the page is on (branches.js): what's saved goes on it, and the
  // page's node stays where it is.
  const [branch, setBranch] = useState(null);
  const branchRef = useRef(null);
  branchRef.current = branch;
  const [branchTick, setBranchTick] = useState(0);
  const branchList = () =>
    branches && kind === 'html' ? branches.list(pageKey) : [];
  const keepBranches = async (list) => {
    await branches.keep(pageKey, list);
    setBranchTick((n) => n + 1);
  };
  /** Branch `id` moved on to version `head`: the one shown too, when it's
      the branch the page is on. */
  function moveBranch(id, head) {
    if (branchRef.current?.id === id) {
      const at = { ...branchRef.current, head };
      branchRef.current = at;
      setBranch(at);
    }
    keepBranches(movedBranch(branchList(), id, head));
  }
  /** Shows file `a` as the one being edited, saved as it is. */
  async function openVersion(a) {
    await autosave.flush({ force: true });
    const text = await textOf(a);
    base.current = a;
    await swapTo(text, { saved: true });
    setHistTick((t) => t + 1);
  }
  async function newBranch(name) {
    if (!branches || status !== 'ready') return;
    await autosave.flush({ force: true });
    const id = short();
    const list = withBranch(branchList(), {
      id,
      name,
      from: base.current.id,
      by: null,
    });
    const made = list.find((b) => b.id === id);
    if (!made)
      return toast('A page can have 20 branches. Delete one first.', {
        quiet: true,
      });
    await keepBranches(list);
    setBranch(made);
  }
  async function openBranch(b) {
    const a = await histRef.current.assetOf(b.head);
    if (!a)
      return toast('That branch’s version couldn’t be read.', { bad: true });
    await openVersion(a);
    setBranch(b);
  }
  async function leaveBranch() {
    const main = branches.main(pageKey);
    if (!main)
      return toast('The page’s own version couldn’t be read.', { bad: true });
    await autosave.flush({ force: true });
    setBranch(null);
    branchRef.current = null;
    await openVersion(main);
  }
  /** Branch `b` into the page: what changed on it since it began goes on top
      of what the page has now, the branch's way where both changed a thing. */
  async function mergeBranch(b) {
    if (!(await autosave.flush({ force: true }))) return;
    // The page as it is now, with what was just saved: the version shown
    // when it's not on a branch, else its node's.
    const main = branchRef.current ? branches.main(pageKey) : base.current;
    if (!main)
      return toast('The page’s own version couldn’t be read.', { bad: true });
    try {
      // (The branch shown is where its last save left it.)
      const fresh =
        branchRef.current?.id === b.id
          ? branchRef.current
          : branchList().find((x) => x.id === b.id) || b;
      const headFile = await histRef.current.assetOf(fresh.head);
      const baseFile = await histRef.current.assetOf(fresh.base);
      const [headText, baseText, mainText] = await Promise.all([
        textOf(headFile),
        textOf(baseFile),
        textOf(main),
      ]);
      const merged =
        main.id === fresh.base
          ? { text: headText }
          : mergedText(kind, baseText, headText, mainText);
      setBranch(null);
      branchRef.current = null;
      const out = await onSave({
        asset: main,
        text: merged.text,
        note: `Merged ${fresh.name}`,
      });
      if (!out?.asset) throw new Error('It couldn’t be saved. Try again.');
      keepText?.(out.asset.id, merged.text);
      await keepBranches(withoutBranch(branchList(), fresh.id));
      await openVersion(out.asset);
      toast(`${fresh.name} is in the page.`, { quiet: true });
    } catch (e) {
      toast(e?.message || 'The branch couldn’t be merged. Try again.', {
        bad: true,
      });
    }
  }
  async function deleteBranch(b) {
    if (branchRef.current?.id === b.id) await leaveBranch();
    await keepBranches(withoutBranch(branchList(), b.id));
    toast(`${b.name} is gone. Its versions stay in the history.`, {
      quiet: true,
    });
  }
  /** A version's text: kept from its save, or read by its link. */
  const textOf = async (a) =>
    keptText(a.id) ?? pageText(a.url ? a : await histRef.current.assetOf(a.id));
  /** The frame loads the file as it is now, keeping the selection (what
      changes can't show: a script, a 3D scene). */
  function reframe() {
    const dd = doc.current;
    nextSeq();
    docEpoch.current = ++docClock.n;
    setLive(false);
    livify(liveHtml(dd, cfg.current)).then((html) => {
      setSrc(html);
      setFrameKey((k) => k + 1);
      if (three) setThree((t) => t && { ...t, ready: false });
      bump();
    });
  }
  // A newer version of this file saved elsewhere since it opened (an
  // agent's edit or a fix made through the MCP, a save in
  // another tab, or a link opened on a copy of the canvas kept from before
  // it) comes into this copy as changes (mergeDoc.js): nothing reloads, the
  // selection and undo stay, and what isn't saved here yet stays on top of
  // it, so what's saved and what the agent edits go on from it instead of an
  // older copy. One at a time. True when it came in.
  const merging = useRef(Promise.resolve());
  const saidIn = useRef(false);
  function mergeFrom(newer, { force = false } = {}) {
    const go = async () => {
      if (!newer?.id || newer.id === base.current?.id) return false;
      const text = await textOf(newer);
      // (Started typing meanwhile: when that ends.)
      if (!force && editingRef.current) return false;
      const dd = doc.current;
      const next = openDoc(text, kind);
      const m = mergeIn(dd, matched.current, next);
      let back = [];
      // Nothing here to keep, and changes couldn't make it the same: shown
      // whole, as one undo step.
      if (m.clean && !m.exact) {
        base.current = newer;
        await swapTo(text, { saved: true });
      } else {
        // Layers someone deleted that had changes made here, as they are
        // here and where they were, to put back with those changes (Bring it
        // back); one inside another goes back with it.
        const gone = (m.gone || []).map((id) => byId(dd, id)).filter(Boolean);
        back = gone
          .filter((el) => !gone.some((o) => o !== el && o.contains(el)))
          .map((el) => {
            let next = el.nextElementSibling;
            while (next && !next.getAttribute(ID))
              next = next.nextElementSibling;
            return {
              t: 'insert',
              parent: el.parentElement?.getAttribute(ID),
              before: next?.getAttribute(ID) || null,
              h: el.outerHTML,
              ws: '',
            };
          })
          .filter((op) => op.parent);
        const done = applyMerge(dd, m);
        base.current = newer;
        matched.current = { owner: dd, doc: next.doc, scene: next.scene };
        if (kind === 'html')
          setBreakpointWidths((widthsRef.current = breakpointsOf(text)));
        if (m.refresh || done.length > 300) reframe();
        else sendOps(done);
        afterHistory();
      }
      setHistTick((t) => t + 1);
      onSaved?.({ asset: newer }, text);
      const who =
        newer.created_by && newer.created_by !== undefined ? undefined : null;
      if (m.lost.length) {
        const what =
          m.lost.length === 1 ? m.lost[0] : `${m.lost.length} layers`;
        toast(
          `${who || 'Someone'} deleted ${what}, with your changes to ${m.lost.length === 1 ? 'it' : 'them'}. An earlier version in the history still has ${m.lost.length === 1 ? 'it' : 'them'}.`,
          back.length
            ? {
                ms: 12000,
                action: {
                  label: 'Bring it back',
                  run: () =>
                    commit(back)
                      ? toast(
                          `${m.lost.length === 1 ? m.lost[0] + ' is' : 'They’re'} back, with your changes.`,
                          { quiet: true },
                        )
                      : toast(
                          'It couldn’t go back where it was. An earlier version in the history still has it.',
                          { bad: true },
                        ),
                },
              }
            : undefined,
        );
      } else if (!saidIn.current) {
        saidIn.current = true;
        toast(
          who
            ? `${who}’s changes are in.`
            : 'Updated to the newest version, saved elsewhere.',
          { quiet: true },
        );
      }
      return true;
    };
    const p = merging.current.then(go, go);
    merging.current = p.catch(() => {});
    return p;
  }
  const takingNewest = useRef(false);
  async function takeNewest() {
    if (branchRef.current) return false;
    const newer = histRef.current?.newest?.(base.current);
    if (
      !newer ||
      newer.id === base.current?.id ||
      takingNewest.current ||
      editingRef.current ||
      savingRef.current
    )
      return false;
    takingNewest.current = true;
    try {
      return await mergeFrom(newer);
    } catch (e) {
      console.warn('Fil: a newer version couldn’t come in.', e);
      return false;
    } finally {
      takingNewest.current = false;
    }
  }
  const newerId = history?.newest?.(base.current)?.id;
  useEffect(() => {
    if (
      branchRef.current ||
      !newerId ||
      newerId === base.current?.id ||
      !active ||
      editing ||
      agentRun ||
      agentBusy ||
      viewing ||
      saving
    )
      return;
    // (Not under a drag: when it's let go.)
    let t;
    const go = () => {
      if (pressing()) t = setTimeout(go, 700);
      else takeNewest();
    };
    go();
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newerId, active, editing, agentRun, agentBusy, viewing, saving]);
  async function undo() {
    if (lockedRef.current) return;
    await flushEdit();
    const h = hist.current;
    const tx = h.done.pop();
    if (!tx) return;
    if (tx.swap) {
      h.undone.push(tx);
      setChanged(null);
      await showDoc(tx.swap.before);
      return afterHistory();
    }
    // A change to the site's design system alone (siteStep): the page is
    // as it was, saved as it was.
    if (tx.site) {
      if (h.saved === tx) h.saved = h.done.at(-1) || null;
      h.undone.push(tx);
      tx.data?.undo();
      return afterHistory();
    }
    const r = run(doc.current, tx.undo);
    sendOps(r.done);
    h.undone.push({ ...tx, undo: r.undo, redo: tx.ops });
    // A step that changed the site's data (entries moved) undoes it there.
    tx.data?.undo();
    afterHistory();
  }
  async function redo() {
    if (lockedRef.current) return;
    await flushEdit();
    const h = hist.current;
    const tx = h.undone.pop();
    if (!tx) return;
    if (tx.swap) {
      h.done.push(tx);
      setChanged(null);
      await showDoc(tx.swap.after);
      return afterHistory();
    }
    if (tx.site) {
      if ((h.done.at(-1) || null) === h.saved) h.saved = tx;
      h.done.push(tx);
      tx.data?.redo();
      return afterHistory();
    }
    const r = run(doc.current, tx.redo || tx.ops);
    sendOps(r.done);
    h.done.push({ ...tx, ops: r.done, undo: r.undo, merge: null });
    tx.data?.redo();
    afterHistory();
  }
  function afterHistory() {
    const dd = doc.current;
    setSel(selRef.current.filter((id) => byId(dd, id)));
    bump();
    if (three?.sel != null) refresh3();
  }

  /* ---------- the canvas geometry ---------- */
  const bpDef = BREAKPOINTS.find((b) => b.id === bp);
  const [svgW, svgH] = d && kind === 'svg' ? svgSize(d) : [0, 0];
  // A page (not an SVG, not a design system's own file) is drawn among its
  // site's pages, as Figma Sites draws a site: each page a row of its
  // breakpoints, each as tall as the page is at that width (fit content),
  // the site's parts in a column on the left. This page's frame at the
  // breakpoint edited is the live one; the others are previews, drawn
  // under the stage by the studio (SiteStage.jsx). Positions are in world
  // pixels; `v` stays the view of this frame, so everything drawn over it
  // reads as before.
  const rowsMode =
    kind === 'html' && !!stageStore && asset.mime_type !== SYSTEM_MIME;
  const me = pageKey || asset.id;
  // (A page put away hears none of it: it reads them again when shown.)
  const heights = useStage(stageStore, (s) =>
    asleep ? NO_HEIGHTS : s.heights,
  );
  const paperWidths = useStage(stageStore, (s) =>
    asleep ? NO_HEIGHTS : s.paperWidths,
  );
  const paperHeights = useStage(stageStore, (s) =>
    asleep ? NO_HEIGHTS : s.paperHeights,
  );
  const overs = useStage(stageStore, (s) => s.overs);
  // The frame's own height, as it reports it (at its own width).
  const [ownFit, setOwnFit] = useState(null);
  const fitRef = useRef(null);
  if (!fitRef.current) fitRef.current = fitGuard();
  // Keep the imported artboard at its authored size. Smaller device
  // previews remain available. Manually resized frames still take priority.
  const pen = kind === 'html' ? d?.root?.firstElementChild : null;
  // The Pen frame includes any shadow or unclipped artwork beyond its box.
  // The margins live in the document stylesheet, not on the inline style.
  const board = pen?.getAttribute('data-pen-frame') || pen?.getAttribute('data-fil-frame');
  const paperW = Math.ceil(Number(board?.split(' ')[0]));
  // Keep the live viewport stable while zooming vector-heavy documents.
  // This is a paint decision only. Responsive breakpoints keep their widths.
  const svgRoot = kind === 'svg' ? d?.root : pen;
  const denseSvg = svgRoot?.localName === 'svg' &&
    (svgRoot.childElementCount >= 1000 || svgRoot.firstElementChild?.childElementCount >= 1000);
  const originalW = paperW > 0 && paperW <= 16384 ? paperW : null;
  const originalH = Math.ceil(Number(board?.split(' ')[1]));
  const compositeFrame = !!(originalW && rowsMode) || !!denseSvg;
  const naturalW = !originalW ? bpDef.w :
    bp==='base' ? originalW : Math.min(originalW,bpDef.w);
  const fw = kind === 'svg' ? svgW : (custom?.w ?? naturalW);
  const fitting = rowsMode && custom?.h == null;
  const fitH =
    ownFit?.at === bp + '|' + fw
      ? ownFit.h
      : (heights?.get(me + '|' + bp) ?? (originalW && originalH > 0
          ? clamp(Math.ceil(originalH * Math.min(1, fw / originalW)), FIT_MIN, FIT_MAX) : bpDef.h));
  const fh = kind === 'svg' ? svgH : (custom?.h ?? (rowsMode ? fitH : bpDef.h));
  const editBp = kind === 'svg' ? 'base' : originalW && !custom?.w ? bp : breakpointAt(fw);
  // The site's pages, as rows: its home page first, then as Pages lists
  // them; once the stage has laid them out, in that order whichever page's
  // editor draws them (new pages after), so nothing moves between pages.
  const order = useStage(stageStore, (s) => (asleep ? null : s.order));
  const sitePages = useMemo(() => {
    if (!rowsMode) return [];
    let list = (studio?.list || []).filter((p) => p.kind === 'page' && p.asset);
    if (!list.some((p) => p.key === me))
      list.unshift({
        key: me,
        name: title || 'Page',
        asset: base.current,
        kind: 'page',
      });
    let home = null;
    try {
      const links = site?.pagesOf?.(base.current) || [];
      if (links.length > 1)
        home = links.find((x) => /^index\.html$/i.test(x.href))?.key || null;
    } catch {
      /* in Pages' order */
    }
    if (home)
      list = [
        ...list.filter((p) => p.key === home),
        ...list.filter((p) => p.key !== home),
      ];
    if (!order?.length) return list;
    const at = new Map(order.map((k, i) => [k, i]));
    return list
      .map((p, i) => [p, at.has(p.key) ? at.get(p.key) : order.length + i])
      .sort((a, b) => a[1] - b[1])
      .map(([p]) => p);
    // (site: the canvas's, read when the canvas draws.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsMode, studio?.list, me, title, order]);
  useEffect(() => {
    if (!rowsMode || asleep) return;
    const keys = sitePages.map((p) => p.key);
    if (
      keys.join() !== (order || []).filter((k) => keys.includes(k)).join() ||
      keys.some((k) => !order?.includes(k))
    )
      stageStore.setOrder(keys);
  }, [rowsMode, asleep, sitePages, order, stageStore]);
  const world = useMemo(() => {
    if (!rowsMode) return null;
    return layoutSite({
      rows: sitePages.map((p) => ({
        key: p.key,
        artboard: !!(p.key === me ? originalW : paperWidths?.get(p.key)),
        frames: BREAKPOINTS.map((b) => {
          const mine = p.key === me && b.id === bp;
          const penW = p.key === me ? originalW : paperWidths?.get(p.key);
          const penH = p.key === me ? originalH : paperHeights?.get(p.key);
          const w = mine ? fw : !penW ? b.w : b.id === 'base' ? penW : Math.min(b.w,penW);
          const artboard = !!penW && penH > 0;
          const estimated = artboard ? clamp(Math.ceil(penH * w / penW), FIT_MIN, FIT_MAX) : b.h;
          return {
            bp: b.id,
            denseSvg: p.key === me && denseSvg,
            artboard,
            w,
            h: mine ? fh : (heights.get(p.key + '|' + b.id) ?? estimated),
            vh: b.h,
          };
        }),
      })),
    });
  }, [rowsMode, sitePages, me, bp, fw, fh, heights, bpWidths,originalW,paperWidths,originalH,paperHeights,denseSvg]);
  const slot = world?.frames.find((f) => f.key === me && f.bp === bp) || null;
  const ex = slot?.x || 0,
    ey = slot?.y || 0;
  const slotRef = useRef([0, 0]);
  slotRef.current = [ex, ey];
  const myRow = world?.rows.find((r) => r.key === me) || null;
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => {
      setStageSize([el.clientWidth, el.clientHeight]);
      const r = el.getBoundingClientRect();
      setStageRect((cur) =>
        cur &&
        cur.left === r.left &&
        cur.top === r.top &&
        cur.width === r.width &&
        cur.height === r.height
          ? cur
          : { left: r.left, top: r.top, width: r.width, height: r.height },
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      removeEventListener('resize', fit);
    };
  }, [status, asleep]);
  // The page whole, with the site's parts beside it when it has them.
  const fitted = useMemo(() => {
    const [w] = stageSize;
    if (!w || !fw) return { z: 1, x: PAD, y: PAD };
    const box = partsBox
      ? [0, 0, Math.max(partsBox[2], fw), Math.max(partsBox[3], fh)]
      : [0, 0, fw, fh];
    return fitView(stageSize, box, { pad: PAD, top: 20, min: MIN_Z });
  }, [stageSize, fw, fh, partsBox]);
  // The stage's camera: the studio's (one for all the site's pages), or
  // this file's own.
  const sharedCam = useStage(stageStore, (s) => (asleep ? null : s.cam));
  // Where the site's parts are, left of its pages (world [left, right]).
  const sideOf = () => (rowsMode && partsBox ? [partsBox[0], -SIDE_GAP] : null);
  const rowFit = useMemo(
    () =>
      rowsMode && stageSize[0] && myRow
        ? rowView(stageSize, myRow, {
            pad: PAD,
            top: 28,
            min: MIN_Z,
            side: sideOf(),
          })
        : null,
    // Only as the page opens: its row's place, not its height, matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rowsMode, stageSize, myRow?.y, myRow?.x1, partsBox?.[0]],
  );
  const W = rowsMode ? sharedCam || rowFit || { z: 1, x: PAD, y: PAD } : null;
  const camRef = useRef(W);
  camRef.current = W;
  const v = rowsMode
    ? { z: W.z, x: W.x + ex * W.z, y: W.y + ey * W.z }
    : view || fitted;
  const vRef = useRef(v);
  vRef.current = v;
  /** The view of this frame set to `nv` ({z, x, y}: its top left on the
      stage); null fits everything in. */
  function setView(nv) {
    if (!rowsMode) return setViewState(nv);
    stopCam();
    if (nv == null) return void stageStore.setCam(fitAll());
    const [x0, y0] = slotRef.current;
    stageStore.setCam({ z: nv.z, x: nv.x - x0 * nv.z, y: nv.y - y0 * nv.z });
  }
  // The camera is set once, to show this page's row, by the first page
  // opened; after that every page shares it.
  // (Set again as the site's parts come in, while it's still the view it
  // opened on: unmoved.)
  const openedCam = useRef(null);
  useLayoutEffect(() => {
    if (!rowsMode || !rowFit || asleep || !active) return;
    if (sharedCam && sharedCam !== openedCam.current) return;
    if (
      sharedCam &&
      sharedCam.z === rowFit.z &&
      sharedCam.x === rowFit.x &&
      sharedCam.y === rowFit.y
    )
      return;
    openedCam.current = rowFit;
    stageStore.setCam(rowFit);
  }, [rowsMode, sharedCam, rowFit, asleep, active, stageStore]);
  // Rows above this one measured (or changed): this one stays where it is
  // on the stage.
  const anchor = useRef(null);
  useLayoutEffect(() => {
    if (!rowsMode || asleep || !sharedCam) {
      anchor.current = null;
      return;
    }
    const was = anchor.current;
    anchor.current = ey;
    if (was != null && was !== ey)
      stageStore.setCam({
        ...sharedCam,
        y: Math.round(sharedCam.y - (ey - was) * sharedCam.z),
      });
  }, [rowsMode, asleep, ey, sharedCam, stageStore]);
  // The camera eased to `to`, as Figma glides to a frame.
  const camAnim = useRef(0);
  function stopCam() {
    cancelAnimationFrame(camAnim.current);
    camAnim.current = 0;
  }
  function animateCam(to, ms = 300) {
    if (!rowsMode) return;
    stopCam();
    const from = camRef.current;
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return void stageStore.setCam(to);
    const [sw, sh] = stageSize;
    // The world point at the stage's centre glides there; the zoom eases
    // in proportion.
    const cx0 = (sw / 2 - from.x) / from.z,
      cy0 = (sh / 2 - from.y) / from.z;
    const cx1 = (sw / 2 - to.x) / to.z,
      cy1 = (sh / 2 - to.y) / to.z;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const z = from.z * Math.pow(to.z / from.z, e);
      const cx = cx0 + (cx1 - cx0) * e,
        cy = cy0 + (cy1 - cy0) * e;
      stageStore.setCam(
        k >= 1 ? to : { z, x: sw / 2 - cx * z, y: sh / 2 - cy * z },
      );
      camAnim.current = k < 1 ? requestAnimationFrame(step) : 0;
    };
    camAnim.current = requestAnimationFrame(step);
  }
  useLayoutEffect(() => () => cancelAnimationFrame(camAnim.current), [asleep]);
  /** Everything in view: the site's pages and its parts. */
  function fitAll() {
    if (!world) return fitted;
    const b = world.box;
    const pb = partsBox && placedRef.current.length ? partsBox : null;
    const box = pb
      ? [
          Math.min(b[0], pb[0]),
          Math.min(b[1], pb[1]),
          Math.max(b[2], pb[2]),
          Math.max(b[3], pb[3]),
        ]
      : b;
    return fitView(stageSize, box, { pad: PAD, top: 28, min: MIN_ZS });
  }
  /** This page's row in view, as it opens. */
  function zoomToPage({ animate = true } = {}) {
    if (!rowsMode)
      return setView(
        fitView(stageSize, [0, 0, fw, fh], { pad: PAD, top: 20, min: MIN_Z }),
      );
    const r = world?.rows.find((x) => x.key === me);
    if (!r || !stageSize[0]) return;
    const to = rowView(stageSize, r, {
      pad: PAD,
      top: 28,
      min: MIN_Z,
      side: sideOf(),
    });
    if (animate) animateCam(to);
    else {
      stopCam();
      stageStore.setCam(to);
    }
  }
  useEffect(() => {
    if (!rowsMode) setViewState(null);
    // A breakpoint picked: the file's own view fits it (a site's stays).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bp]);
  const S = (r) =>
    r
      ? {
          left: v.x + r[0] * v.z,
          top: v.y + r[1] * v.z,
          width: r[2] * v.z,
          height: r[3] * v.z,
        }
      : null;
  const toFrame = (e) => {
    const r = stage.current.getBoundingClientRect();
    const cur = vRef.current;
    return [
      (e.clientX - r.left - cur.x) / cur.z,
      (e.clientY - r.top - cur.y) / cur.z,
    ];
  };
  /** The world point under the pointer. */
  const toWorld = (e) => {
    const r = stage.current.getBoundingClientRect();
    const c = camRef.current;
    return [(e.clientX - r.left - c.x) / c.z, (e.clientY - r.top - c.y) / c.z];
  };
  /** Another frame of the site under the pointer (not the one edited). */
  const otherFrame = (e) => {
    if (!world) return null;
    const f = frameAt(world.frames, toWorld(e));
    return f && !(f.key === me && f.bp === bp) ? f : null;
  };
  const inFrame = ([x, y]) => x >= 0 && y >= 0 && x <= fw && y <= fh;
  function zoomAt(z, cx, cy) {
    const cur = vRef.current;
    const nz = clamp(z, rowsMode ? MIN_ZS : MIN_Z, MAX_Z);
    const r = stage.current.getBoundingClientRect();
    const px = cx ?? r.width / 2,
      py = cy ?? r.height / 2;
    setView({
      z: nz,
      x: px - ((px - cur.x) * nz) / cur.z,
      y: py - ((py - cur.y) * nz) / cur.z,
    });
  }
  function zoomToSel(most = 4, rect = null) {
    // The frame selected is the page whole; a part beside it, that part.
    const part = partSel && placedRef.current.find((p) => p.key === partSel);
    const r =
      rect ||
      (frameSel
        ? [0, 0, fw, fh]
        : part
          ? rowsMode
            ? [part.x - ex, part.y - ey, part.w, part.h]
            : [part.x, part.y, part.w, part.h]
          : geo.rects[sel.at(-1)]);
    if (!r) return;
    const [w, h] = stageSize;
    const z = clamp(
      Math.min((w - PAD * 4) / r[2], (h - PAD * 4) / r[3], most),
      MIN_Z,
      MAX_Z,
    );
    const to = {
      z,
      x: w / 2 - (r[0] + r[2] / 2) * z,
      y: h / 2 - (r[1] + r[3] / 2) * z,
    };
    if (!rowsMode) return setView(to);
    animateCam({ z, x: to.x - ex * z, y: to.y - ey * z });
  }
  // A layer shown (picked in Layers, by the agent): the page scrolls to it
  // in its frame; a frame as tall as its page has nothing to scroll, so
  // the stage moves to it, at the same zoom, once the page says where.
  const revealing = useRef(null);
  function reveal(id, from = null) {
    post({ type: 'reveal', id });
    if (rowsMode && fitting) revealing.current = { id, from };
  }
  useEffect(() => {
    const { id, from } = revealing.current || {};
    const r = id && geo.rects[id];
    if (!r || !rowsMode) return;
    revealing.current = null;
    const [x0, y0] = slotRef.current;
    // From where the stage is going, when it's on its way somewhere.
    const at = from || camRef.current;
    const to = revealView(at, stageSize, [x0 + r[0], y0 + r[1], r[2], r[3]]);
    if (to !== at) animateCam(to, 240);
    // When the page says where it is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo]);
  // A size picked at the top or in a menu: the stage goes to its frame, at a
  // size to work at, and to the selection there once it's laid out at that
  // width. (A frame clicked on the stage is in view already, and stays.)
  const [goFrame, setGoFrame] = useState(0);
  function pickBp(id) {
    setCustom(null);
    setBp(id);
    setGoFrame((n) => n + 1);
  }
  useEffect(() => {
    if (!goFrame || !rowsMode || !slot || !stageSize[0]) return;
    const to = frameView(stageSize, slot, { pad: PAD, top: 28, min: MIN_Z });
    animateCam(to);
    const id = selRef.current.at(-1);
    if (id) reveal(id, to);
    // Each time one's picked, at its width.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goFrame]);

  /* ---------- talking to the page ---------- */
  // Which properties the page's media queries set, per selected element.
  const mediaRef = useRef(new Map());
  useEffect(() => {
    if (!live) return;
    const ids = sel.filter((id) => !mediaRef.current.has(id));
    if (!ids.length) return;
    ask({ type: 'media', ids }).then((r) => {
      for (const [id, list] of Object.entries(r?.media || {}))
        mediaRef.current.set(id, new Set(list));
    });
  }, [live, sel, ask]);
  const primary = sel.at(-1) || null;
  const regenKey = Object.keys(regen).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const regenIds = useMemo(() => Object.keys(regen), [regenKey]);
  const computed =
    computedFor && computedFor.id === primary ? computedFor : null;
  const parentOfPrimary = d && primary ? parentId(d, primary) : null;
  useEffect(() => {
    if (!live) return;
    // And the images being made again, which show it where they are.
    const ids = [
      ...new Set(
        [...sel, hover, parentOfPrimary, drag?.host, ...regenIds].filter(
          Boolean,
        ),
      ),
    ];
    post({ type: 'watch', ids, box: primary, three: three?.sel ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    live,
    sel,
    hover,
    parentOfPrimary,
    primary,
    three?.sel,
    drag?.host,
    post,
    frameKey,
    regenIds,
  ]);
  useEffect(() => {
    if (live) post({ type: 'design', on: true });
  }, [live, post]);
  // What the click being edited does, on the page meanwhile: the overlay it
  // opens, or the state it switches to (the inspector's `interact.peek`).
  const [peek, setPeek] = useState(null);
  // The overlay the selection is in, open in the frame while it's edited
  // (interactions.js); the others stay closed, as the page opens.
  const shownOverlay =
    live && d?.kind === 'html'
      ? peek?.overlay ||
        sel
          .map((id) => byId(d, id)?.closest?.(`[${OVERLAY}]`))
          .find(Boolean)
          ?.getAttribute(ID) ||
        null
      : null;
  // And what the selection is in that the page keeps closed (an FAQ's
  // answer, a tab's panel, a card scrolled out of its row), shown too.
  const revealed = live && d?.kind === 'html' ? primary : null;
  useEffect(() => {
    if (live) post({ type: 'overlay', id: shownOverlay, sel: revealed });
  }, [live, shownOverlay, revealed, post, frameKey]);
  useEffect(() => {
    if (live)
      post({
        type: 'clickState',
        ids: peek?.state?.ids || null,
        to: peek?.state?.to || null,
      });
  }, [live, peek, post, frameKey]);
  // The frame's viewport stays the breakpoint's height (frameFit.js): its
  // own when its height is set by hand.
  const vpH = fitting ? bpDef.h : fh;
  useEffect(() => {
    if (live && rowsMode) post({ type: 'fitVp', vh: vpH, fit: fitting });
  }, [live, rowsMode, vpH, fitting, post, frameKey]);
  // A new version of the page: its height may grow again.
  useEffect(() => fitRef.current.reset(), [ver]);
  // The inspector's computed values, after each change.
  useEffect(() => {
    if (!live || !primary) return setComputed(null);
    let on = true;
    const t = setTimeout(async () => {
      const r = await ask({
        type: 'computed',
        id: primary,
        props: COMPUTED,
        bound: BOUND,
      });
      // With several selected, the others' values too, so a field whose
      // layers differ reads Mixed.
      const ids = sel.length > 1 ? sel.slice(-24, -1) : [];
      const others = await Promise.all(
        ids.map((id) => ask({ type: 'computed', id, props: COMPUTED })),
      );
      const all = Object.fromEntries([
        [primary, r?.out?.values || {}],
        ...ids.map((id, i) => [id, others[i]?.out?.values || {}]),
      ]);
      // Where each sits, to line them up; and, for several or a layer with
      // others in it, every colour they use.
      const where = Object.fromEntries(
        [[primary, r?.out], ...ids.map((id, i) => [id, others[i]?.out])]
          .filter((x) => x[1])
          .map(([id, o]) => [
            id,
            { rect: o.rect, origin: o.origin, bbox: o.bbox || null },
          ]),
      );
      const holds =
        sel.length > 1 ||
        (primary !== rootId && !!byId(doc.current, primary)?.children.length);
      const colours = holds
        ? (await ask({ type: 'colours', ids: sel }))?.colours || []
        : [];
      if (on)
        setComputed(
          r?.out ? { ...r.out, id: primary, all, where, colours } : null,
        );
    }, 40);
    return () => {
      on = false;
      clearTimeout(t);
    };
  }, [live, primary, sel, ver, fw, ask]);
  const loadPageInfo = useCallback(async () => {
    const [f, vv] = await Promise.all([
      ask({ type: 'fonts' }),
      ask({ type: 'vars' }),
    ]);
    if (f?.fonts) setFonts(f.fonts);
    if (f?.served) setServed(f.served);
    if (vv?.vars) setVars(vv.vars);
  }, [ask]);

  handler.current = (m) => {
    if (m.type === 'reply') {
      const done = waits.current.get(m.seq);
      if (done) {
        waits.current.delete(m.seq);
        done(m);
      }
    } else if (m.type === 'rects') {
      setGeo({
        rects: m.rects || {},
        box: m.box || null,
        box3: m.box3 || null,
      });
    } else if (m.type === 'ready') {
      setLive(true);
      loadPageInfo();
    } else if (m.type === 'loaded') loadPageInfo();
    else if (m.type === 'edited') {
      setEditing(null);
      if (m.html == null) unpublishTyping(m.id);
      else typedIn.current = null;
      const typedEl = m.html != null && byId(doc.current, m.id);
      if (typedEl) {
        const h = cleanTyped(doc.current, m.id, m.html);
        // Text emptied goes, as in Figma, rather than staying on the page as
        // an invisible layer (not text bound to data, nor in an instance).
        const gone =
          !h.replace(/<br\s*\/?>|&nbsp;/gi, '').trim() &&
          m.id !== rootId &&
          holdsText(typedEl) &&
          !typedEl.hasAttribute('data-fil-bind') &&
          !instanceOf(typedEl);
        if (gone && commit([{ t: 'remove', id: m.id, ws: true }])) setSel([]);
        else if (
          commit([{ t: 'html', id: m.id, h: stamp(doc.current, h, false) }])
        )
          didStep('text');
      }
      flushes.current.splice(0).forEach((done) => done());
      // Typing ended in the page (Esc, ⌘↵): the keys come back to the
      // editor, so ⌘Z, ⌫ and the rest work at once. (Not when a field
      // of the inspector took the focus.)
      if (document.activeElement === frame.current)
        stage.current?.focus({ preventScroll: true });
    } else if (m.type === 'pressOut') {
      setEditing(null);
      ask({ type: 'hit', x: m.x, y: m.y }).then((r) => {
        const id = pickHit(r?.ids);
        setSel(id ? [id] : []);
      });
    } else if (m.type === 'three') {
      setThree((t) => (t ? { ...t, ready: true } : t));
      ask({ type: 'tree3' }).then((r) =>
        setThree((t) => (t ? { ...t, tree: r?.tree || null } : t)),
      );
    } else if (m.type === 'link' && typeof m.href === 'string') {
      // Trying the page: another page of the site opens here.
      const opened = openLink(m.href, (href) => {
        // An entry's own page: its collection's detail page, showing it.
        if (entries.openEntryLink(href)) return true;
        // Only a page of this page's own site.
        const mine = new Set(
          (site?.pagesOf?.(base.current) || []).map((x) => x.key),
        );
        const p = pageFor(
          href,
          (studio?.list || []).filter(
            (x) => x.kind === 'page' && x.asset && mine.has(x.key),
          ),
        );
        if (!p) return false;
        if (p.key !== studio.current) studio.open(p.key);
        return true;
      });
      if (!opened)
        toast(`“${m.href}” isn’t a page of this site yet.`, { quiet: true });
    } else if (m.type === 'key' && m.key === 'f') openFind();
    else if (m.type === 'key' && m.key === 's')
      autosave.flush({ force: true, manual: true });
    else if (m.type === 'key' && m.key === 'z') m.redo ? redo() : undo();
    else if (m.type === 'typing' && typeof m.html === 'string') {
      if (rowsMode) publishTyping(m.id, m.html);
    } else if (m.type === 'fit' && rowsMode) {
      // The page's height at the frame's width (fit content): for this
      // breakpoint, and for its row, when the frame is the breakpoint's own
      // width.
      if (m.bg) stageStore.setBg(me, m.bg);
      if (!(m.h > 0) || (m.w && Math.abs(m.w - fw) > 1)) return;
      if (custom?.w == null) stageStore.setOver(me, bp, m.over || 0);
      const h = fitRef.current.take(m.h);
      if (!h) return;
      setOwnFit((cur) =>
        cur?.h === h && cur.at === bp + '|' + fw
          ? cur
          : { at: bp + '|' + fw, h },
      );
      if (custom?.w == null) stageStore.setHeight(me, bp, h);
    }
  };

  /* ---------- reading the file ---------- */
  const tree = useMemo(() => (d ? layersOf(d) : null), [d, ver]);
  /* ---------- find (⌘F) ---------- */
  const findOn = !!find?.open && active;
  // Find's code (findText.js), from when Find first opens.
  const findCode = useLater(findTools, findOn);
  const search = useMemo(
    () =>
      findOn && findCode
        ? findCode.searchOf(find.query, { matchCase: find.matchCase })
        : null,
    [findOn, findCode, find?.query, find?.matchCase],
  );
  const findRoot = (dd = doc.current) => dd?.root || null;
  // (A design system's components, not its labels and samples.)
  const findMains =
    base.current?.mime_type === SYSTEM_MIME || asset.mime_type === SYSTEM_MIME;
  const hereHits = useMemo(
    () =>
      search && d
        ? findCode
            .findOnPage(findRoot(d), search, { mains: findMains })
            .map((h) => ({ ...h, key: pageKey }))
        : [],
    // (`ver` changes with the file.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, d, ver, pageKey],
  );
  // The site's other pages, from their files.
  const findPages = useMemo(() => {
    if (!findOn || !studio || !site?.pagesOf || kind !== 'html') return [];
    const mine = new Set(site.pagesOf(base.current).map((x) => x.key));
    // And the site's design system, whose components words can also be in.
    return studio.list.filter(
      (x) =>
        x.asset &&
        x.key !== pageKey &&
        (x.kind === 'page' ? mine.has(x.key) : x.kind === 'system'),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findOn, studio?.list, kind, pageKey]);
  const otherFound = useOtherPages(findPages, search);
  const otherHits = useMemo(
    () =>
      otherFound.list.map((o) => ({
        ...o,
        hits: o.hits.map((h) => ({ ...h, key: o.key })),
      })),
    [otherFound.list],
  );
  const findAll = useMemo(
    () => [...hereHits, ...otherHits.flatMap((o) => o.hits)],
    [hereHits, otherHits],
  );
  const [findAsk, setFindAsk] = useState(0);
  function openFind() {
    if (!setFind) return;
    setFind((f) => ({ ...f, open: true }));
    setLeft('find');
    setFindAsk((n) => n + 1);
  }
  function closeFind() {
    setFind?.((f) => ({ ...f, open: false, cur: null, jump: null }));
    setLeft('layers');
    stage.current?.focus({ preventScroll: true });
  }
  /** Goes to a result: selects its layer and brings it into view, on another
      page by opening it. */
  // Motion is Desktop's, Tablet's or Phone's (motion.js), as in the inspector.
  const timelineBp = bp === 'large' ? 'base' : bp === 'small' ? 'phone' : bp;
  // (The timeline's code, motionTimeline.js, from when it first opens.)
  const motionCode = useLater(motionTools, timeline);
  const timelineRows = useMemo(
    () =>
      timeline && motionCode && findRoot(d)
        ? motionCode.motionRows(findRoot(d), timelineBp)
        : { time: [], scroll: [] },
    [timeline, motionCode, d, ver, timelineBp],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  function goToHit(hit) {
    if (!hit) return;
    const cur = { key: hit.key, path: hit.path };
    if (hit.key === pageKey) {
      setFind((f) => ({ ...f, cur, jump: null }));
      const el = byId(doc.current, hit.id);
      if (!el) return;
      setSel([hit.id]);
      reveal(hit.id);
      return;
    }
    setFind((f) => ({ ...f, cur, jump: cur }));
    studio?.open(hit.key);
  }
  function stepHit(by) {
    if (!findAll.length) return;
    const at = find?.cur
      ? findAll.findIndex(
          (h) => h.key === find.cur.key && h.path === find.cur.path,
        )
      : -1;
    const next =
      at < 0
        ? by > 0
          ? 0
          : findAll.length - 1
        : (at + by + findAll.length) % findAll.length;
    goToHit(findAll[next]);
  }
  /** Replaces the result being looked at and goes on to the next; with none,
      goes to the first. */
  function replaceHit() {
    const at = find?.cur
      ? findAll.findIndex(
          (h) => h.key === find.cur.key && h.path === find.cur.path,
        )
      : -1;
    const hit = findAll[at];
    if (!hit) return stepHit(1);
    if (hit.key !== pageKey) return goToHit(hit);
    const op = findCode.replaceOp(byId(doc.current, hit.id), search, find.to);
    if (op) commit([op]);
    const next = findAll
      .slice(at + 1)
      .concat(findAll.slice(0, at))
      .find((h) => h.kind !== 'name');
    if (next) goToHit(next);
    else setFind((f) => ({ ...f, cur: null }));
  }
  /** Replaces every word it finds: here, one step to undo; then on each other
      page with any, in turn, each saved as a version and undone on its own. */
  function replaceEverywhere() {
    // (With nothing asked, as with Find's code still on its way, nothing's found.)
    const { ops, count } = findCode
      ? findCode.replaceAllOps(findRoot(), search, find.to, {
          mains: findMains,
        })
      : { ops: [], count: 0 };
    if (ops.length) commit(ops);
    const rest = otherHits
      .filter((o) => o.hits.some((h) => h.kind !== 'name'))
      .map((o) => o.key);
    if (!rest.length) {
      setFind((f) => ({ ...f, cur: null }));
      return toast(`Replaced ${count} ${count === 1 ? 'place' : 'places'}.`, {
        quiet: true,
      });
    }
    setFind((f) => ({
      ...f,
      cur: null,
      run: {
        home: pageKey,
        pages: rest,
        done: count,
        total: rest.length + (ops.length ? 1 : 0),
        seq: Date.now(),
      },
    }));
    setTimeout(async () => {
      await autosave.flush({ force: true });
      studio.open(rest[0]);
    }, 60);
  }
  // Replace all reaching this page: its words too, saved, then on to the next.
  const findRan = useRef(null);
  useEffect(() => {
    const r = find?.run;
    if (
      !r ||
      r.pages[0] !== pageKey ||
      !active ||
      status !== 'ready' ||
      findRan.current === `${r.seq}:${pageKey}`
    )
      return;
    findRan.current = `${r.seq}:${pageKey}`;
    (async () => {
      const { searchOf, replaceAllOps } = await findTools.load();
      const s = searchOf(find.query, { matchCase: find.matchCase });
      const { ops, count } = replaceAllOps(findRoot(), s, find.to, {
        mains: findMains,
      });
      if (ops.length) commit(ops);
      // (Saving reads the change once it's drawn.)
      await new Promise((go) => setTimeout(go, 80));
      await autosave.flush({ force: true });
      const pages = r.pages.slice(1);
      const done = r.done + count;
      if (pages.length) {
        setFind((f) => ({ ...f, run: { ...r, pages, done } }));
        return studio.open(pages[0]);
      }
      setFind((f) => ({ ...f, run: null }));
      studio.open(r.home);
      toast(
        `Replaced ${done} ${done === 1 ? 'place' : 'places'} on ${r.total} pages.`,
        { quiet: true },
      );
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [find?.run, active, status]);
  // A result on this page, come here from another.
  useEffect(() => {
    const j = find?.jump;
    if (!j || j.key !== pageKey || !active || status !== 'ready') return;
    setFind((f) => ({ ...f, jump: null }));
    const id = atPath(findRoot(), j.path)?.getAttribute(ID);
    if (!id) return;
    setSel([id]);
    reveal(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [find?.jump, active, status]);
  // Find stays open from page to page, and closes on all of them.
  useEffect(() => {
    if (!active) return;
    if (find?.open && left !== 'find') setLeft('find');
    else if (!find?.open && left === 'find') setLeft('layers');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [find?.open, active]);
  // A version looked at: its own layers, to read (not the page's now).
  const [viewTree, setViewTree] = useState(null);
  const viewId = viewing?.asset?.id || null;
  useEffect(() => {
    setViewTree(null);
    if (!viewId || kind !== 'html') return;
    let on = true;
    pageText({ id: viewId, url: viewing.asset.url })
      .then((t) => on && setViewTree(layersOf(openDoc(t, kind))))
      .catch(() => {});
    return () => {
      on = false;
    };
    // `viewId` stands for the version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewId, kind]);
  // A version looked at shows the site as it was then (siteMoment.js):
  // its own other breakpoints, the site's other pages, its design system
  // and data, beside it on the stage. { texts, types, sysId } by node.
  const [moment, setMoment] = useState(null);
  const viewRow = viewing?.row?.jobId || null;
  useEffect(() => {
    setMoment(null);
    if (!viewRow || kind !== 'html' || !studio?.momentOf || !pageKey) return;
    let on = true;
    studio
      .momentOf(pageKey, viewing.row)
      .then((m) => on && m?.site && setMoment(m))
      .catch(() => {});
    return () => {
      on = false;
    };
    // `viewRow` stands for the version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewRow, kind]);
  const momentNo = useRef(0);
  useEffect(() => {
    if (!stageStore) return;
    // Another page shown, or no version looked at: the site as it is (the
    // version comes back on the stage when this page shows again).
    if (asleep || !moment || !viewing)
      return void (
        stageStore.get().moment?.by === pageKey && stageStore.setMoment(null)
      );
    let on = true;
    const n = ++momentNo.current;
    (async () => {
      const html = new Map();
      for (const [k, t] of Object.entries(moment.texts))
        if (moment.types[k] === 'page')
          html.set(k, await stageStore.livify(t, asset.workspace_id));
      if (on) stageStore.setMoment({ by: pageKey, html, n });
    })().catch(() => {});
    return () => {
      on = false;
    };
    // (The version, and this page being the one shown.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment, !!viewing, asleep, stageStore]);
  // Put away: the site as it is again.
  useEffect(
    () => () =>
      stageStore?.get().moment?.by === pageKey && stageStore.setMoment(null),
    [stageStore, pageKey],
  );
  // Layers changed at Tablet or Phone, for a dot on their rows: id → the
  // breakpoints.
  const bpRows = useMemo(() => {
    const out = new Map();
    if (!d || d.kind !== 'html' || !d.sheet) return out;
    const classes = new Set([
      ...Object.keys(d.sheet.tablet || {}),
      ...Object.keys(d.sheet.phone || {}),
    ]);
    for (const cls of classes) {
      if (!/^fd-[a-z0-9]+$/.test(cls)) continue;
      const at = overriddenAt(d.sheet, [cls]);
      if (!at.length) continue;
      for (const el of d.doc.querySelectorAll('.' + cls)) {
        const id = el.getAttribute(ID);
        if (id) out.set(id, [...new Set([...(out.get(id) || []), ...at])]);
      }
    }
    return out;
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, ver]);
  const rootId = d?.root.getAttribute(ID);
  // With nothing selected the inspector shows the page: its background
  // (the body's, or <html>'s when the body has none), text colour and font.
  const [pageLook, setPageLook] = useState(null);
  useEffect(() => {
    if (!live || primary || kind !== 'html' || !d) return;
    let on = true;
    const props = ['background-color', 'color', 'font-family'];
    const t = setTimeout(async () => {
      // With the variables they're set from (bound), when they are.
      const body = await ask({
        type: 'computed',
        id: rootId,
        props,
        bound: props,
      });
      let look = {
        ...body?.out?.values,
        bgId: rootId,
        bound: body?.out?.bound || {},
      };
      if (!(colorOf(look['background-color'])?.a > 0)) {
        const htmlId = d.doc.documentElement.getAttribute(ID);
        const html =
          htmlId &&
          (await ask({
            type: 'computed',
            id: htmlId,
            props,
            bound: ['background-color'],
          }));
        if (colorOf(html?.out?.values?.['background-color'])?.a > 0)
          look = {
            ...look,
            'background-color': html.out.values['background-color'],
            bgId: htmlId,
            bound: {
              ...look.bound,
              'background-color': html.out.bound?.['background-color'],
            },
          };
      }
      if (on) setPageLook(look);
    }, 40);
    return () => {
      on = false;
      clearTimeout(t);
    };
  }, [live, primary, kind, d, rootId, ver, ask]);
  const infos = useMemo(
    () => (d ? sel.map((id) => infoOf(d, id)).filter(Boolean) : []),
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [d, sel, ver],
  );
  const isLocked = (id) => d && ancestry(d, id).some((x) => locked.has(x));
  const pickHit = (ids = []) => {
    const dd = doc.current;
    if (!dd) return null;
    const list = ids.filter((id) => byId(dd, id) && !isLocked(id));
    const off = list.find((id) => id !== rootId);
    const hit = off || list[0] || null;
    // An instance is picked whole, until you're inside it.
    const inst = hit && instanceOf(byId(dd, hit));
    if (inst && inst !== byId(dd, hit)) {
      const cur = selRef.current.at(-1);
      const curEl = cur && byId(dd, cur);
      if (!curEl || (curEl !== inst && instanceOf(curEl) !== inst))
        return inst.getAttribute(ID);
    }
    return hit;
  };

  /* ---------- the inspector's actions ---------- */
  // A file let go anywhere else in the editor stays out of the tab: the
  // browser would open it, in the editor's place.
  useEffect(() => {
    if (asleep) return;
    const hold = (e) => holdsFiles(e.dataTransfer) && e.preventDefault();
    addEventListener('dragover', hold);
    addEventListener('drop', hold);
    return () => {
      removeEventListener('dragover', hold);
      removeEventListener('drop', hold);
    };
  }, [asleep]);
  /** The ops that set `pairs` ([id, { prop: value }]) at the breakpoint
      being edited: on the element at Desktop, else as rules of its design
      class in the breakpoints' stylesheet. */
  function styleOpsFor(pairs) {
    const dd = doc.current;
    if (editBp === 'base') return baseOps(pairs);
    const ops = [];
    const model = structuredClone(dd.sheet);
    for (const [id, styles] of pairs) {
      const el = byId(dd, id);
      if (!el) continue;
      const info = infoOf(dd, id);
      let cls = info.dclass;
      if (!cls) {
        cls = 'fd-' + short();
        const list = (el.getAttribute('class') || '').trim();
        ops.push({
          t: 'attr',
          id,
          n: 'class',
          v: (list ? list + ' ' : '') + cls,
        });
      }
      const rule = { ...(model[editBp][cls] || {}) };
      for (const [p, val] of Object.entries(styles)) {
        if (val === '' || val == null) delete rule[p];
        else rule[p] = val;
      }
      model[editBp][cls] = rule;
    }
    ops.push({ t: 'sheet', css: buildSheet(model) });
    return ops;
  }
  const styleOps = (ids, map) => styleOpsFor(ids.map((id) => [id, map]));
  /** Desktop's ops: on the element, so they hold at every width; but a
      property the page's own responsive CSS sets for the element goes in
      the stylesheet's wide part, so its smaller sizes still work. */
  function baseOps(pairs) {
    const dd = doc.current;
    const ops = [];
    const model = structuredClone(dd.sheet);
    let sheet = false;
    for (const [id, map] of pairs) {
      const el = byId(dd, id);
      if (!el) continue;
      const resp = mediaRef.current.get(id);
      let cls = designClass(el.getAttribute('class') || '');
      for (const [p, val] of Object.entries(map)) {
        const inline = el.style?.getPropertyValue(p);
        if (resp?.has(p) && !inline && dd.kind === 'html') {
          if (!cls) {
            cls = 'fd-' + short();
            const list = (el.getAttribute('class') || '').trim();
            ops.push({
              t: 'attr',
              id,
              n: 'class',
              v: (list ? list + ' ' : '') + cls,
            });
          }
          const rule = { ...(model.wide[cls] || {}) };
          if (val === '' || val == null) delete rule[p];
          else rule[p] = val;
          model.wide[cls] = rule;
          sheet = true;
          continue;
        }
        ops.push({ t: 'style', id, p, v: val });
        // Clearing a property clears it everywhere Desktop set it.
        if ((val === '' || val == null) && cls && model.wide[cls]?.[p]) {
          const rule = { ...model.wide[cls] };
          delete rule[p];
          model.wide[cls] = rule;
          sheet = true;
        }
      }
    }
    if (sheet) ops.push({ t: 'sheet', css: buildSheet(model) });
    return ops;
  }
  /** Ends a drag that showed its changes on the page only: the page goes
      back to the file, then the change is made for real (style `ops`). */
  function finishStyles(ops) {
    const dd = doc.current;
    post({
      type: 'ops',
      ops: ops.map((o) => ({
        ...o,
        v: byId(dd, o.id)?.style.getPropertyValue(o.p) || '',
      })),
    });
    const pairs = new Map();
    for (const o of ops)
      pairs.set(o.id, { ...(pairs.get(o.id) || {}), [o.p]: o.v });
    commit(styleOpsFor([...pairs]));
  }
  const styles = (map, o = {}) =>
    commit(styleOps(selRef.current, map), {
      merge: o.merge && 'style:' + o.merge,
    });
  const attrOps = (ids, map) =>
    ids.flatMap((id) =>
      Object.entries(map).map(([n, val]) => ({ t: 'attr', id, n, v: val })),
    );

  // SVG: the box of an element in its parent's units, and placing it.
  const svgBox = (id = primary) => {
    const dd = doc.current;
    const el = byId(dd, id);
    const bb = id === primary ? computed?.bbox : null;
    if (!el || !bb) return { x: 0, y: 0, w: 0, h: 0 };
    return boxOf(parseTransform(el.getAttribute('transform')), {
      x: bb[0],
      y: bb[1],
      w: bb[2],
      h: bb[3],
    });
  };
  /** The ops that put SVG element `id` (local box `bb`, transform `m0`) in
      parent box `to`. Rectangles, ellipses and lines change their own
      geometry while they aren't turned; anything else scales. */
  function svgFitOps(id, el, bb, m0, to) {
    const from = boxOf(m0, bb);
    const t = decompose(m0);
    const tag = el.localName.toLowerCase();
    if (
      GEO_TAGS.test(tag) &&
      Math.abs(t.rotate) < 1e-6 &&
      Math.abs(t.skew) < 1e-6
    ) {
      const local = boxOf(invert(m0), to);
      const n = (x) => fmtNum(x, 2);
      if (tag === 'ellipse')
        return attrOps([id], {
          cx: n(local.x + local.w / 2),
          cy: n(local.y + local.h / 2),
          rx: n(local.w / 2),
          ry: n(local.h / 2),
        });
      if (tag === 'circle')
        return attrOps([id], {
          cx: n(local.x + local.w / 2),
          cy: n(local.y + local.h / 2),
          r: n(Math.min(local.w, local.h) / 2),
        });
      if (tag === 'line') {
        const f = fitBox({ x: bb[0], y: bb[1], w: bb[2], h: bb[3] }, local);
        const a = point(
          f,
          +el.getAttribute('x1') || 0,
          +el.getAttribute('y1') || 0,
        );
        const b = point(
          f,
          +el.getAttribute('x2') || 0,
          +el.getAttribute('y2') || 0,
        );
        return attrOps([id], {
          x1: n(a[0]),
          y1: n(a[1]),
          x2: n(b[0]),
          y2: n(b[1]),
        });
      }
      return attrOps([id], {
        x: n(local.x),
        y: n(local.y),
        width: n(Math.max(local.w, 0.1)),
        height: n(Math.max(local.h, 0.1)),
      });
    }
    const m1 = mul(fitBox(from, to), m0);
    return attrOps([id], { transform: fmtTransform(m1) || null });
  }

  /** The ops that move SVG element `id` by (du, dv) in its parent's units:
      its own coordinates where it has plain ones, else its transform. */
  function svgMoveOps(id, el, m0, du, dv) {
    const inv = invert(m0);
    const lx = inv[0] * du + inv[2] * dv,
      ly = inv[1] * du + inv[3] * dv;
    const tag = el.localName.toLowerCase();
    const n = (x) => fmtNum(x, 2);
    const num = (a) => {
      const v = el.getAttribute(a);
      return v == null ? 0 : /^\s*-?[\d.]+\s*$/.test(v) ? parseFloat(v) : null;
    };
    const shift = (pairs) => {
      const map = {};
      for (const [a, d] of pairs) {
        const v = num(a);
        if (v == null) return null;
        map[a] = n(v + d);
      }
      return attrOps([id], map);
    };
    let ops = null;
    if (/^(rect|image|use|foreignobject|text)$/.test(tag))
      ops = shift([
        ['x', lx],
        ['y', ly],
      ]);
    else if (tag === 'circle' || tag === 'ellipse')
      ops = shift([
        ['cx', lx],
        ['cy', ly],
      ]);
    else if (tag === 'line')
      ops = shift([
        ['x1', lx],
        ['y1', ly],
        ['x2', lx],
        ['y2', ly],
      ]);
    else if (tag === 'polygon' || tag === 'polyline') {
      const pts = (el.getAttribute('points') || '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (pts.length > 1 && pts.every(Number.isFinite))
        ops = attrOps([id], {
          points: pts.map((v, i) => n(v + (i % 2 ? ly : lx))).join(' '),
        });
    }
    return (
      ops ||
      attrOps([id], {
        transform: fmtTransform(mul(translate(du, dv), m0)) || null,
      })
    );
  }

  const varsT = useRef(0);
  // A picture on its way goes into the page only while it's open: closing
  // asks first, as unsaved changes do.
  const making = Object.keys(regen).length > 0;
  useEffect(() => onDirty?.(dirty || making), [dirty, making, onDirty]);
  // The full view asks before closing with unsaved changes.
  useEffect(() => {
    if (askSeq) requestClose();
    // Only a new request asks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askSeq]);
  // Each picture being made, looked at every 1.5 s as the page has it now
  // (a ref, so the canvas re-rendering doesn't keep restarting the timer).
  const regenTick = useRef(null);
  regenTick.current = () => {
    const ids = Object.keys(regen);
    // Not while the agent has the page.
    if (!ids.length || (!images && !videos) || lockedRef.current) return;
    for (const id of ids) {
      const r = regen[id];
      const el = byId(doc.current, id);
      const unmark = el?.hasAttribute(MAKE)
        ? [{ t: 'attr', id, n: MAKE, v: null }]
        : [];
      // A spot the agent marked for something that couldn't be made.
      if (r.drop) {
        setRegen(({ [id]: _, ...rest }) => rest);
        if (unmark.length) commit(unmark);
        continue;
      }
      // Still starting: no run to ask about yet.
      if (!r.jobId) continue;
      const video = r.kind === 'video';
      const st = (video ? videos : images)?.status(r.jobId);
      if (!st) continue;
      const what = video ? 'video' : 'picture';
      // The agent's mark, where it marked the spot, goes once it's filled
      // or can't be.
      if (
        ['failed', 'canceled', 'cancelled', 'nsfw', 'unknown'].includes(
          st.status,
        )
      ) {
        setRegen(({ [id]: _, ...rest }) => rest);
        if (unmark.length) commit(unmark);
        if (st.status === 'canceled' || st.status === 'cancelled')
          toast(`The new ${what} was canceled.`, { quiet: true });
        else
          toast(
            st.error ||
              (st.status === 'nsfw'
                ? `The new ${what} was held back by the model’s safety check.`
                : `The new ${what} couldn’t be made.`),
            { bad: true },
          );
      } else if (st.asset) {
        // An agent's picture is saved at the size its spot needs first
        // (server/webSize.js), then goes in on a later look.
        if (!video && r.size && !r.sized && images.webSize) {
          const mark = (patch) =>
            setRegen((g) =>
              g[id] ? { ...g, [id]: { ...g[id], ...patch } } : g,
            );
          if (!r.sizing) {
            mark({ sizing: true });
            images
              .webSize(st.asset, r.size)
              .catch(() => null)
              .finally(() => mark({ sized: true }));
          }
          continue;
        }
        setRegen(({ [id]: _, ...rest }) => rest);
        // In its place: the page's own picture, or its data's when bound.
        if (el) {
          commit([
            { t: 'attr', id, n: 'src', v: `facet:asset/${st.asset.id}` },
            { t: 'attr', id, n: 'srcset', v: null },
            ...unmark,
            // What the agent's picture shows.
            ...(r.alt && el.localName === 'img'
              ? [{ t: 'attr', id, n: 'alt', v: r.alt }]
              : []),
          ]);
          toast(`The new ${what} is in.`, { quiet: true });
        }
        if (r.key) setItem(r.key, r.mark, { placed: !!el });
      }
    }
  };
  /** The selected picture's edit tools, as a menu at `anchor`: most open it
      in the image tools over the page; Remove background and Upscale ×2 name
      their price and run on it where it is. */
  function pictureMenu(anchor) {
    const id = selRef.current.at(-1);
    const ref = FILE_SRC.exec(
      byId(doc.current, id)?.getAttribute('src') || '',
    )?.[1];
    if (!ref || !images?.editFor) return;
    const file = library?.find((a) => a.id === ref) || {
      id: ref,
      kind: 'image',
    };
    if (isSvgAsset(file))
      return toast('An SVG is changed in its own file.', { quiet: true });
    const size = computed?.natural?.[0] > 0 ? computed.natural : null;
    const price = (kind) => {
      const n = images.tools.cost(kind, size);
      return `${fmtCost(n)}`;
    };
    const items = editToolItems(file, { cutout: true, upscale: true, size })
      .filter((i) => !ONE_PICTURE_OFF.includes(i.v))
      .map((i) =>
        i.v === 'cutout' || isUpscale(i.v) ? { ...i, kbd: price(i.v) } : i,
      );
    openMenu(anchor, [{ h: 'Edit' }, ...items], async (v) => {
      if (v === 'cutout' || isUpscale(v))
        return runPictureTool(id, file, v, size);
      const shown = await images.fileOf(ref);
      if (!shown?.url)
        return toast('This picture couldn’t be opened.', { bad: true });
      setPictureEdit({ id, asset: shown, tool: v });
    });
  }
  /** Remove background or Upscale ×2 on layer `id`'s picture: shown as being
      made on the page, as Regenerate is, and in its place when it's done. */
  async function runPictureTool(id, file, kind, size) {
    const tool = images.tools.of(kind);
    const why = images.whyNot(tool, images.tools.cost(kind, size));
    if (why) return toast(why, { bad: true });
    const stop = () => setRegen(({ [id]: _, ...rest }) => rest);
    setRegen((r) => ({
      ...r,
      [id]: { jobId: null, model: tool.name, since: Date.now() },
    }));
    try {
      const jobId = await images.tools.run({
        asset: base.current,
        file,
        kind,
        size,
      });
      if (jobId)
        setRegen((r) => (r[id] ? { ...r, [id]: { ...r[id], jobId } } : r));
      else stop();
    } catch (e) {
      stop();
      if (!/canceled before spending/i.test(e?.message || ''))
        toast(e?.message || 'The picture couldn’t be started.', { bad: true });
    }
  }
  /** What the image tools made goes in the place of the picture opened in
      them: the page's own, or its data's when bound. */
  function usePicture(a) {
    const id = pictureEdit?.id;
    setPictureEdit(null);
    if (!id || !byId(doc.current, id)) return;
    commit([
      { t: 'attr', id, n: 'src', v: `facet:asset/${a.id}` },
      { t: 'attr', id, n: 'srcset', v: null },
    ]);
    toast('The new picture is in.', { quiet: true });
  }
  const watching = Object.keys(regen).length > 0 && !!(images || videos);
  useEffect(() => {
    if (!watching) return;
    const t = setInterval(() => regenTick.current(), 1500);
    return () => clearInterval(t);
  }, [watching]);
  /** The op loading Google Font `web` in the page (from `href`), when it
      doesn't yet. */
  function fontLinkOps(web, href) {
    const dd = doc.current;
    if (!web || dd.kind !== 'html' || !dd.doc.head) return [];
    // A workspace's own font ({ name, faces }): its @font-face rules in a
    // style of their own, brought up to date when it has more faces now.
    if (typeof web === 'object') {
      const have = [
        ...dd.doc.head.querySelectorAll('style[data-fil-font]'),
      ].find((el) => el.getAttribute('data-fil-font') === web.name);
      if (have)
        return have.textContent !== web.faces && have.getAttribute(ID)
          ? [{ t: 'html', id: have.getAttribute(ID), h: web.faces }]
          : [];
      const headId = dd.doc.head.getAttribute(ID);
      return headId
        ? [
            {
              t: 'insert',
              parent: headId,
              before: null,
              h: stamp(
                dd,
                `<style data-fil-font="${escAttr(web.name)}">${web.faces}</style>`,
              ),
            },
          ]
        : [];
    }
    href ||= fontLink(web);
    const have = [
      ...dd.doc.querySelectorAll('link[href*="fonts.googleapis.com"]'),
    ].find((l) =>
      decodeURIComponent(l.getAttribute('href') || '').includes(
        'family=' + web.replace(/ /g, '+'),
      ),
    );
    // One written before each font had its own weights, which Google
    // Fonts may refuse: the right one in its place.
    const was = have?.getAttribute('href');
    if (have)
      return was === oldFontLink(web) && was !== href && have.getAttribute(ID)
        ? [{ t: 'attr', id: have.getAttribute(ID), n: 'href', v: href }]
        : [];
    const headId = dd.doc.head.getAttribute(ID);
    return headId
      ? [
          {
            t: 'insert',
            parent: headId,
            before: null,
            h: stamp(dd, `<link rel="stylesheet" href="${escAttr(href)}">`),
          },
        ]
      : [];
  }
  /* ---------- the page's variables ---------- */
  // The page's own stylesheets, in order: not the Design tab's, its
  // components' or a system's component CSS.
  const ownStyles = (dd) =>
    [...dd.doc.querySelectorAll('style')].filter(
      (el) =>
        el.getAttribute(ID) &&
        !el.matches(
          '[data-fil-design],[data-fil-components],[data-fil-css],[data-fil-guide],[data-fil-font]',
        ),
    );
  /** Ops setting variable `name` to `value` where the page declares it
      for the whole page (the last stylesheet whose :root has it), else on
      its <html>. A value an earlier edit left on <html> goes, so the
      stylesheet's shows. */
  function varOps(name, value) {
    const dd = doc.current;
    const htmlEl = dd.doc.documentElement;
    const htmlId = htmlEl.getAttribute(ID);
    for (const el of ownStyles(dd).reverse()) {
      const css = el.textContent;
      const next = setVarInCss(css, name, value);
      if (next == null) continue;
      // (As itself, so each variable in this style undoes alone: designDoc.js
      // run.)
      const ops =
        next !== css
          ? [{ t: 'var', id: el.getAttribute(ID), name, v: value }]
          : [];
      if (htmlId && htmlEl.style?.getPropertyValue(name))
        ops.push({ t: 'style', id: htmlId, p: name, v: '' });
      return ops;
    }
    return htmlId ? styleOps([htmlId], { [name]: value }) : [];
  }
  // Variables changed in a page's copy of its design system's tokens: the
  // system takes them when the page is saved.
  const editedVars = useRef(new Set());
  // …and those renamed (old → new) or deleted (old → null) in it.
  const goneVars = useRef(new Map());
  const noteVar = (name) => {
    const el = doc.current?.doc.querySelector(
      'style[data-fil-tokens][data-system]',
    );
    if (el && varSpotIn(el, name)) editedVars.current.add(name);
  };
  const varSpotIn = (el, name) =>
    setVarInCss(el.textContent, name, 'x') != null;
  /** Make variables: the page's raw colours and fonts (in its stylesheets,
      its breakpoint changes and inline styles) as variables in its tokens
      block, named by role, as one undo step. */
  // What Make variables reads: the page's stylesheets, its breakpoint
  // changes and its inline styles (not components').
  function varItems() {
    const dd = doc.current;
    const styles = ownStyles(dd).filter(
      (el) => !el.hasAttribute('data-fil-tokens'),
    );
    const sheet = dd.doc.querySelector('style[data-fil-design]');
    const inline = [...(dd.doc.body?.querySelectorAll('[style]') || [])].filter(
      (el) => el.getAttribute(ID) && !el.closest('[data-fil-component]'),
    );
    return [
      ...styles.map((el) => ({
        key: el.getAttribute(ID),
        css: el.textContent,
      })),
      ...(sheet ? [{ key: 'sheet', css: sheet.textContent }] : []),
      ...inline.map((el) => ({
        key: 'i:' + el.getAttribute(ID),
        css: el.getAttribute('style'),
        sel: el.localName,
      })),
    ];
  }
  function makeVars() {
    const dd = doc.current;
    if (!dd || kind !== 'html') return;
    const r = makeVariables(varItems(), pageTokens);
    if (!r.count)
      return toast(
        'Every colour and font on this page is a variable already.',
        { quiet: true },
      );
    const ops = [];
    for (const [key, css] of Object.entries(r.css)) {
      if (key === 'sheet') ops.push({ t: 'sheet', css });
      else if (key.startsWith('i:'))
        ops.push({ t: 'attr', id: key.slice(2), n: 'style', v: css });
      else ops.push({ t: 'html', id: key, h: css });
    }
    const done = writeTokens(mergeTokens(docTokens, r.tokens), {
      extra: ops,
      node: tokensEl()?.getAttribute('data-system') || undefined,
    });
    if (!done) return;
    for (const t of r.tokens) noteVar(t.name);
    toast(
      `Made ${r.tokens.length} ${r.tokens.length === 1 ? 'variable' : 'variables'} from ${r.count} ${r.count === 1 ? 'value' : 'values'}. Change one in the Page panel and everything using it follows.`,
      { quiet: true },
    );
  }
  // A page's settings, its links' targets and its row in Pages
  // (PageSettings.jsx).
  const pageTools = usePageTools({
    d,
    ver,
    kind,
    isSystem:
      base.current?.mime_type === SYSTEM_MIME ||
      asset.mime_type === SYSTEM_MIME,
    commit,
    setSel,
    showInspector: () => setPanel('design'),
    studio,
    pageKey,
    site,
    base,
    library,
    newPage,
    pickImage: (cb) => setPicker({ cb }),
    active,
    title,
  });
  const api = {
    style: (p, val, o) => styles({ [p]: val }, o),
    styles,
    attr: (n, val, o) =>
      commit(attrOps(selRef.current, { [n]: val }), {
        merge: o?.merge && 'attr:' + n,
      }),
    attrs: (map) => commit(attrOps(selRef.current, map)),
    attrOf: (id, n, val, o) =>
      commit(attrOps([id], { [n]: val }), {
        merge: o?.merge && 'attr:' + id + n,
      }),
    // The selection's `kind` of motion played once on the stage, once the
    // change that set it has reached the page (motion.js).
    // Quick words: a small helper call (server/quickWords.js).
    wording: !!wording,
    rewrite: images?.words ? (way) => rewrite(way) : null,
    canRewrite: (info) =>
      !info.root &&
      !!info.el &&
      isText(info.el) &&
      !!info.el.textContent.trim(),
    writeAlt: images?.altText ? () => writeAlt() : null,
    motionTimeline: () => setTimeline(true),
    motionPreview: (kind) => {
      const ids = [...selRef.current];
      chain.current = chain.current.then(() =>
        ids.forEach((id) => post({ type: 'motion', id, kind })),
      );
    },
    removeId: (id) => commit([{ t: 'remove', id, ws: true }]),
    // Vectors (pathData.js): the selected shape's points to edit, and the
    // selected shapes combined.
    editPoints: () => editPoints(selRef.current.at(-1)),
    combine: (op) => combineShapes(op),
    // The selected SVGs drawn as library icon `icon` instead (icons.js),
    // their size, colour and place kept; named for it unless renamed.
    icon: (icon) => {
      const dd = doc.current;
      const ops = selRef.current.flatMap((id) => {
        const el = byId(dd, id);
        if (el?.localName !== 'svg') return [];
        const named = namedFor(
          el.getAttribute(ICON),
          el.getAttribute('data-name'),
        );
        return [
          { t: 'html', id, h: stamp(dd, icon.body) },
          ...attrOps([id], {
            ...iconAttrs(icon, {
              stroke: el.getAttribute('stroke-width') || '2',
            }),
            ...(named ? { 'data-name': icon.label } : {}),
          }),
        ];
      });
      if (ops.length) commit(ops);
    },
    // SVG presentation: in the style when it's there, else the attribute.
    // Each [layer, property] of the selection using a colour, in another.
    colourUses: (uses, val, o) => {
      const dd = doc.current;
      if (dd.kind === 'svg')
        return commit(
          uses.map(([id, n]) => ({ t: 'attr', id, n, v: val })),
          { merge: o?.merge && 'colours' },
        );
      const by = new Map();
      for (const [id, p] of uses)
        by.set(id, { ...(by.get(id) || {}), [p]: val });
      commit(styleOpsFor([...by]), { merge: o?.merge && 'colours' });
    },
    // Several layers lined up by the box around them, their gaps evened or
    // tidied into rows, as one step; `how`: 'l' to 'b', 'x', 'y' or 'tidy'.
    arrange: (how) => arrangeLayers(how),
    canArrange: () => arrangeBoxes() != null,
    // Their gaps even in a stack they make up.
    stackOf: () => stackOf(),
    // A shader behind the selected frames (shaders.js): the attribute, the
    // holder it needs and a gradient of its colours for where nothing draws
    // it, as one step. `null` takes it off, and that gradient with it.
    shader: (value, o) => {
      const dd = doc.current;
      const ops = [];
      for (const id of selRef.current) {
        const el = byId(dd, id);
        if (!el) continue;
        const was = el.getAttribute('data-fil-shader');
        // (As the browser writes it: its colours come back as rgb().)
        const wrote = (css) => {
          const probe = document.createElement('div');
          probe.style.backgroundImage = css;
          return probe.style.backgroundImage;
        };
        const wasFall =
          was != null
            ? wrote(
                shaderFallback(
                  resolveShader(was).colors,
                  resolveShader(was).points,
                ),
              )
            : null;
        ops.push({ t: 'attr', id, n: 'data-fil-shader', v: value });
        const map = {};
        if (value != null) {
          const pos =
            computed?.all?.[id]?.position || computed?.values?.position;
          if (!/^(relative|absolute|fixed|sticky)$/.test(pos || ''))
            map.position = 'relative';
          map.isolation = 'isolate';
          const img = el.style.getPropertyValue('background-image');
          if (!img || img === 'none' || img === wasFall)
            map['background-image'] = shaderFallback(
              resolveShader(value).colors,
              resolveShader(value).points,
            );
        } else if (el.style.getPropertyValue('background-image') === wasFall)
          map['background-image'] = '';
        if (Object.keys(map).length) ops.push(...styleOps([id], map));
      }
      commit(ops, { merge: o?.merge && 'shader' });
    },
    shaderPreview: () =>
      selRef.current.forEach((id) => post({ type: 'shader', id })),
    // Glass, as fields of its own to change after.
    glass: () => styles(GLASS),
    // A surface as a layer in the selected frame, on top of what's in it: it
    // holds it, which needs a place of its own.
    surface: (kind) => {
      const dd = doc.current;
      const id = selRef.current.at(-1);
      const el = id && byId(dd, id);
      if (!el) return;
      const h = stamp(
        dd,
        kind === 'noise' ? noiseLayer() : progressiveBlurLayer(),
      );
      const made = /data-fil-id="([^"]+)"/.exec(h)?.[1];
      const pos = computed?.values?.position;
      const holder = /^(relative|absolute|fixed|sticky)$/.test(pos || '')
        ? []
        : styleOps([id], { position: 'relative' });
      if (
        !commit([
          { t: 'insert', parent: id, before: null, h, ws: indentOf(el) },
          ...holder,
        ])
      )
        return;
      setSel([made]);
      reveal(made);
    },
    paint: (p, val, o) => api.paints({ [p]: val }, o),
    paints: (map, o) => {
      const dd = doc.current;
      const ops = selRef.current.flatMap((id) => {
        const el = byId(dd, id);
        if (!el) return [];
        return Object.entries(map).map(([p, val]) =>
          el.style?.getPropertyValue(p) || p.startsWith('--')
            ? { t: 'style', id, p, v: val }
            : { t: 'attr', id, n: p, v: val === '' ? null : val },
        );
      });
      commit(ops, { merge: o?.merge && 'paint:' + Object.keys(map).join() });
    },
    text: (val) => {
      commit(selRef.current.map((id) => ({ t: 'html', id, h: esc(val) })));
    },
    rename: (name) =>
      commit(attrOps(selRef.current, { 'data-name': name || null })),
    retag: (tag) => {
      const dd = doc.current;
      const id = selRef.current.at(-1);
      const el = byId(dd, id);
      if (!el) return;
      const attrs = [...el.attributes]
        .map((a) => ` ${a.name}="${escAttr(a.value)}"`)
        .join('');
      commit([
        { t: 'replace', id, h: `<${tag}${attrs}>${el.innerHTML}</${tag}>` },
      ]);
    },
    css: (text) => {
      const dd = doc.current;
      const ids = selRef.current;
      if (editBp === 'base')
        return commit(
          attrOps(ids, {
            style: text.replace(/\s*\n\s*/g, ' ').trim() || null,
          }),
        );
      const map = {};
      for (const decl of text.split(';')) {
        const i = decl.indexOf(':');
        if (i > 0) map[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
      }
      // Clear what's no longer there.
      for (const id of ids) {
        const cls = infoOf(dd, id)?.dclass;
        for (const p of Object.keys(dd.sheet[editBp]?.[cls] || {}))
          if (!(p in map)) map[p] = '';
      }
      styles(map);
    },
    /** The selection's changes at breakpoint `at` (Tablet, Phone) gone:
        of properties `props`, or all of them. One undo step. */
    resetBp: (at, props = null, ids = selRef.current) => {
      const dd = doc.current;
      if (!dd || dd.kind !== 'html') return;
      const classes = ids.map((id) => infoOf(dd, id)?.dclass).filter(Boolean);
      const model = resetBpRules(dd.sheet, classes, at, props);
      if (model) commit([{ t: 'sheet', css: buildSheet(model) }]);
    },
    /** Edits at breakpoint `at`: this page's frame there. */
    showBp: (at) => {
      if (at === editBp) return;
      flushEdit();
      setFrameSel(false);
      setPartSel(null);
      pickBp(at);
    },
    font: (value, web, ids = selRef.current) => {
      const ops = fontLinkOps(web);
      ops.push(...styleOps(ids, { 'font-family': value }));
      commit(ops);
      setTimeout(loadPageInfo, 800);
    },
    /** Steps `props` on each selected layer from its own value (an arrow
        key or a drag on a field whose layers differ). */
    stepEach: (props, by, o = {}) => {
      const dd = doc.current;
      const all = computed?.all || {};
      const pairs = selRef.current.map((id) => {
        const el = byId(dd, id);
        const cls = designClass(el?.getAttribute('class') || '');
        const map = {};
        for (const p of props) {
          const own =
            editBp === 'base'
              ? el?.style?.getPropertyValue(p) || dd.sheet.wide?.[cls]?.[p]
              : dd.sheet[editBp]?.[cls]?.[p];
          const from = [own, all[id]?.[p]].find((v) => parseLen(v)) || '0px';
          const next = parseLen(stepLen(from, by, 'px'));
          if (!next) continue;
          let n = next.n;
          if (o.min != null) n = Math.max(o.min, n);
          if (o.max != null) n = Math.min(o.max, n);
          // Already at the limit: leave it as it is.
          if (n === parseLen(from).n) continue;
          // A unitless property (z-index) stays unitless.
          map[p] =
            fmtNum(n, 3) +
            (next.u || (parseLen(all[id]?.[p])?.u === '' ? '' : 'px'));
        }
        return [id, map];
      });
      commit(styleOpsFor(pairs), {
        merge: o.merge && 'each:' + o.merge + props.join(),
      });
    },
    // The page itself, when nothing is selected.
    page: {
      style: (map, o, id = rootId) =>
        commit(styleOps([id], map), {
          merge: o?.merge && 'page:' + Object.keys(map).join(),
        }),
      // A variable changes where the page declares it, so everything that
      // uses it changes with it.
      setVar: (name, value, o) => {
        // A design system's own tokens change in its tokens block.
        if (isSystem && docTokens.some((t) => t.name === name)) {
          setToken(name, value, o);
          clearTimeout(varsT.current);
          varsT.current = setTimeout(loadPageInfo, 250);
          return;
        }
        if (commit(varOps(name, value), { merge: o?.merge && 'var:' + name }))
          noteVar(name);
        clearTimeout(varsT.current);
        varsT.current = setTimeout(loadPageInfo, 250);
      },
      // A font variable, loading the font from Google Fonts when it's one.
      fontVar: (name, value, web) => {
        if (isSystem && docTokens.some((t) => t.name === name)) {
          const next = docTokens.map((t) =>
            t.name === name ? { ...t, value } : t,
          );
          writeTokens(next, { extra: fontLinkOps(web) });
        } else if (commit([...fontLinkOps(web), ...varOps(name, value)]))
          noteVar(name);
        setTimeout(loadPageInfo, 800);
      },
      font: (value, web) => api.font(value, web, [rootId]),
      makeVariables: () => makeVars(),
    },
    pickImage: (cb) => setPicker({ cb }),
    // A new picture for the selected image, made by `model` from
    // `prompt` (and, `fromPicture`, the picture there now; `clear`, on a
    // transparent background): it takes its place when done.
    regenerate: images
      ? async ({ prompt, model, fromPicture, clear }) => {
          const id = selRef.current.at(-1);
          const el = byId(doc.current, id);
          if (!el) return;
          // It shows as being made on the page at once, while it starts.
          setRegen((r) => ({
            ...r,
            [id]: { jobId: null, model: model.name, since: Date.now() },
          }));
          const ref =
            /^facet:asset\/([0-9a-f-]{36})$/.exec(
              el.getAttribute('src') || '',
            )?.[1] || null;
          // The shape it has on the page (its box), else its picture's.
          const [w, h] = pictureShape(computed);
          try {
            const jobId = await images.run({
              asset: base.current,
              prompt,
              model,
              ref,
              fromPicture,
              clear,
              w,
              h,
            });
            if (jobId)
              setRegen((r) =>
                r[id] ? { ...r, [id]: { ...r[id], jobId } } : r,
              );
            else setRegen(({ [id]: _, ...rest }) => rest);
          } catch (e) {
            setRegen(({ [id]: _, ...rest }) => rest);
            if (!/canceled before spending/i.test(e?.message || ''))
              toast(e?.message || 'The picture couldn’t be started.', {
                bad: true,
              });
          }
        }
      : null,
    images,
    regenerating: (id) => regen[id] || null,
    // Fil's image tools on the selected picture, from a menu at `anchor`,
    // when it's a picture from the library.
    editPicture: images?.editFor ? (anchor) => pictureMenu(anchor) : null,
    // The site's pages, for a link to one: its name and address.
    sitePages: site?.pagesOf ? site.pagesOf(base.current) : [],
    // What a link leads to, the page's sections, and a page for a link
    // that leads nowhere (PageSettings.jsx).
    links: pageTools.links,
    // A link inside a list's entry can open that entry's page: { path, on,
    // set(on) }, or null.
    entryLink: () =>
      kind === 'html'
        ? entries.entryLink(
            selRef.current.length === 1
              ? byId(doc.current, selRef.current[0])
              : null,
          )
        : null,
    // What a click on the selection does, and overlays (interactions.js).
    interact: kind === 'html' ? interactTools() : null,
    // The form the selection is in: its name and fields (blocks.js).
    form: kind === 'html' ? formTools() : null,
    editHtml: (html) => setHtmlEdit({ id: selRef.current.at(-1), html }),
    box: () => svgBox(),
    place: (to, o) => {
      const id = selRef.current.at(-1);
      const el = byId(doc.current, id);
      const bb = computed?.bbox;
      if (!el || !bb) return;
      const m0 = parseTransform(el.getAttribute('transform'));
      const from = boxOf(m0, { x: bb[0], y: bb[1], w: bb[2], h: bb[3] });
      const next = { ...from };
      for (const k of ['x', 'y', 'w', 'h'])
        if (Number.isFinite(to[k])) next[k] = to[k];
      if (next.w <= 0 || next.h <= 0) return;
      // Moving keeps the shape; only a new width or height refits it.
      if (to.w == null && to.h == null)
        return commit(
          svgMoveOps(id, el, m0, next.x - from.x, next.y - from.y),
          { merge: o?.merge && 'place' },
        );
      commit(
        svgFitOps(id, el, { x: bb[0], y: bb[1], w: bb[2], h: bb[3] }, m0, next),
        { merge: o?.merge && 'place' },
      );
    },
    rotateTo: (deg, o) => {
      const id = selRef.current.at(-1);
      const el = byId(doc.current, id);
      const bb = computed?.bbox;
      if (!el || !bb) return;
      const m0 = parseTransform(el.getAttribute('transform'));
      const b = boxOf(m0, { x: bb[0], y: bb[1], w: bb[2], h: bb[3] });
      const t = decompose(m0);
      const m1 = mul(
        rotation(deg - t.rotate, b.x + b.w / 2, b.y + b.h / 2),
        m0,
      );
      commit(attrOps([id], { transform: fmtTransform(m1) || null }), {
        merge: o?.merge && 'rotate',
      });
    },
    newGradient: () => {
      const dd = doc.current;
      const ids = selRef.current;
      let defs = dd.root.querySelector(':scope > defs');
      const ops = [];
      const gid = 'g-' + short();
      const grad = `<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c8cff"/><stop offset="1" stop-color="#ff7a59"/></linearGradient>`;
      if (!defs) {
        const html = stamp(dd, `<defs>${grad}</defs>`);
        const first = [...dd.root.children].find((c) => c.hasAttribute(ID));
        ops.push({
          t: 'insert',
          parent: rootId,
          before: first?.getAttribute(ID) || null,
          h: html,
        });
      } else
        ops.push({
          t: 'insert',
          parent: defs.getAttribute(ID),
          before: null,
          h: stamp(dd, grad),
        });
      for (const id of ids)
        ops.push({ t: 'attr', id, n: 'fill', v: `url(#${gid})` });
      commit(ops);
    },
    addStop: (gid) => {
      const dd = doc.current;
      const g = byId(dd, gid);
      const last = g && [...g.querySelectorAll('stop')].at(-1);
      commit([
        {
          t: 'insert',
          parent: gid,
          before: null,
          h: stamp(
            dd,
            `<stop offset="1" stop-color="${escAttr(last?.getAttribute('stop-color') || '#ffffff')}"/>`,
          ),
        },
      ]);
    },
    toggleHidden: () => toggleHidden(),
    /** An SVG fill or stroke as gradient `p` ({ type, angle, stops }): the
        gradient it already points at is rewritten (keeping its id, so a
        drag is one undo step), else a new one goes in <defs>. */
    svgGradient: (prop, p, o) => {
      const dd = doc.current;
      const ids = selRef.current;
      const el = byId(dd, ids.at(-1));
      if (!el) return;
      const tag = p.type === 'radial' ? 'radialGradient' : 'linearGradient';
      const ref = /url\(\s*#([^)\s]+)\s*\)/.exec(
        el.style?.getPropertyValue(prop) || el.getAttribute(prop) || '',
      )?.[1];
      const g = ref && dd.doc.querySelector(`[id="${CSS.escape(ref)}"]`);
      const same = g && g.localName.toLowerCase() === tag.toLowerCase();
      const gid = same ? ref : 'g-' + short();
      const n = (v) => fmtNum(v, 4);
      const rad = ((p.angle ?? 180) * Math.PI) / 180;
      const dx = Math.sin(rad) / 2,
        dy = -Math.cos(rad) / 2;
      const coords =
        p.type === 'radial'
          ? ' cx="0.5" cy="0.5" r="0.5"'
          : ` x1="${n(0.5 - dx)}" y1="${n(0.5 - dy)}" x2="${n(0.5 + dx)}" y2="${n(0.5 + dy)}"`;
      const stops = p.stops
        .slice()
        .sort((a, b) => a.pos - b.pos)
        .map((st) => {
          const c = colorOf(st.color) || { r: 0, g: 0, b: 0, a: 1 };
          return `<stop offset="${n(st.pos / 100)}" stop-color="${fmtColor({ ...c, a: 1 })}"${c.a < 1 ? ` stop-opacity="${n(c.a)}"` : ''}/>`;
        })
        .join('');
      const fid = same ? g.getAttribute(ID) : null;
      const html = `<${tag}${fid ? ` ${ID}="${fid}"` : ''} id="${gid}"${coords}>${stops}</${tag}>`;
      const ops = [];
      if (same) ops.push({ t: 'replace', id: fid, h: stamp(dd, html, false) });
      else {
        const defs = dd.root.querySelector(':scope > defs');
        if (defs)
          ops.push({
            t: 'insert',
            parent: defs.getAttribute(ID),
            before: null,
            h: stamp(dd, html),
          });
        else {
          const first = [...dd.root.children].find((c) => c.hasAttribute(ID));
          ops.push({
            t: 'insert',
            parent: rootId,
            before: first?.getAttribute(ID) || null,
            h: stamp(dd, `<defs>${html}</defs>`),
          });
        }
        for (const id of ids) {
          const e = byId(dd, id);
          if (!e) continue;
          ops.push(
            e.style?.getPropertyValue(prop)
              ? { t: 'style', id, p: prop, v: `url(#${gid})` }
              : { t: 'attr', id, n: prop, v: `url(#${gid})` },
          );
          if (e.getAttribute(`${prop}-opacity`))
            ops.push({ t: 'attr', id, n: `${prop}-opacity`, v: null });
        }
      }
      commit(ops, { merge: o?.merge && 'grad:' + prop });
    },
  };

  /* ---------- interactions: clicks and overlays (interactions.js) ---------- */
  /** An id no layer of the page has, from `stem`. */
  function freeAnchor(dd, stem) {
    const taken = new Set(
      [...dd.doc.querySelectorAll('[id]')].map((e) => e.getAttribute('id')),
    );
    const s = pageSlug(stem) || 'layer';
    let a = s;
    for (let k = 2; taken.has(a); k++) a = `${s}-${k}`;
    return a;
  }
  /** Ops giving layer `el` an id of its own when it has none, and that id. */
  function anchorOps(dd, el, stem) {
    const own = el.getAttribute('id');
    if (own) return [[], own];
    const a = freeAnchor(dd, stem || nameOf(el) || el.localName);
    return [[{ t: 'attr', id: el.getAttribute(ID), n: 'id', v: a }], a];
  }
  /** A component on the page as a click can switch it: its main's
      variants are its states. */
  function stateTarget(el) {
    const dd = doc.current;
    const key = el.getAttribute(COMPONENT);
    const m = mains.find((x) => x.key === key) || null;
    return {
      fil: el.getAttribute(ID),
      anchor: el.getAttribute('id') || '',
      key,
      name:
        isSystem && el.closest('[data-fil-main]')
          ? el.closest('[data-fil-main]').getAttribute('data-fil-name') ||
            compName(el)
          : compName(el),
      variants: m ? pickable(m).map((v) => v.name) : [],
      main: !!m,
      onMain: m && !isSystem ? () => goToMain(m.key) : null,
      label: nameOf(el) || compName(el),
      inList: !!el.closest('[data-fil-each]') && el !== dd.root,
    };
  }
  /** The page's components' state CSS (components.js statesCss), for
      `keys`, where its block has the main as it is now but not its states:
      what a click switching them reads. */
  function stateCssOps(keys) {
    const dd = doc.current;
    if (isSystem || !dd) return [];
    const block =
      dd.doc.querySelector('style[data-fil-components]')?.textContent || '';
    const have = blockKeys(block);
    const list = [...new Set(keys)]
      .map((k) => mains.find((m) => m.key === k))
      .filter(
        (m) =>
          m &&
          pickable(m).length &&
          have.get(m.key) === mainHash(m) &&
          !new RegExp(`\\.fc-${m.key} \\{ --fil-states:`).test(block),
      );
    return list.length ? componentsBlockOps(list) : [];
  }
  function interactTools() {
    const dd = () => doc.current;
    const selected = () => byId(dd(), selRef.current.at(-1));
    return {
      /** The page's overlays: [{ fil, anchor, name }]. */
      overlays: () =>
        dd()?.kind === 'html'
          ? [...dd().doc.querySelectorAll(`[${OVERLAY}]`)].map((el) => ({
              fil: el.getAttribute(ID),
              anchor: el.getAttribute('id') || '',
              name: nameOf(el) || 'Overlay',
            }))
          : [],
      /** The selection's click actions as `list`; `extra` ops in the same
          step. A switch of another component gives it an id first. */
      write: (list, extra = [], attr = CLICK) => {
        const ops = [...extra];
        const keys = [];
        const next = list.map((a) => {
          // A layer picked for a click to open, show or slide: by its id.
          if (a.target?.fil && a.do !== 'state') {
            const { target, ...rest } = a;
            const el = byId(dd(), target.fil);
            if (!el) return rest;
            const [more, anchor] = anchorOps(dd(), el, target.label);
            ops.push(...more);
            return { ...rest, of: anchor };
          }
          if (a.do !== 'state') return a;
          if (a.target?.fil) {
            const el = byId(dd(), a.target.fil);
            if (el) {
              keys.push(el.getAttribute(COMPONENT));
              if (a.target.every)
                return {
                  do: 'state',
                  to: a.to,
                  of: `all ${el.getAttribute(COMPONENT)}`,
                };
              if (a.target.here) return { do: 'state', to: a.to };
              const [more, anchor] = anchorOps(dd(), el, a.target.label);
              ops.push(...more);
              return { do: 'state', to: a.to, of: anchor };
            }
          }
          const { target, ...rest } = a;
          const here =
            selected() &&
            (instanceOf(selected()) || selected().closest(`[${COMPONENT}]`));
          if (here && (!rest.of || rest.of === 'this'))
            keys.push(here.getAttribute(COMPONENT));
          return rest;
        });
        // (At a size, nothing at all is a value of its own: it does nothing there.)
        ops.push(
          ...attrOps(selRef.current, {
            [attr]: formatClick(next) ?? (attr === CLICK ? null : ''),
          }),
        );
        ops.push(...stateCssOps(keys.filter(Boolean)));
        return commit(ops);
      },
      /** A size's clicks gone: it does as the size above it does. */
      resetSize: (attr) => commit(attrOps(selRef.current, { [attr]: null })),
      /** Whether the selection can be dragged by visitors, and how. */
      setDrag: (how) =>
        commit(attrOps(selRef.current, { 'data-fil-drag': how || null })),
      /** A new overlay at the end of the page, opened by the selection's
          click (after `list`, its other actions), and selected to design. */
      newOverlay: (list) => {
        const d0 = dd();
        if (!d0 || d0.kind !== 'html') return;
        const anchor = freeAnchor(d0, 'overlay');
        const h = stamp(
          d0,
          `<div ${OVERLAY}="center" id="${anchor}" data-name="Overlay" style="display: flex; flex-direction: column; gap: 16px; width: 480px; max-width: 100%; padding: 32px; border-radius: 16px; background-color: #ffffff; color: #111111; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.24);">` +
            `<h2 style="margin: 0; font-size: 28px; line-height: 1.15;">Overlay</h2>` +
            `<p style="margin: 0; opacity: 0.7;">Put anything in it: a form, a video, a menu.</p>` +
            `<button type="button" ${CLICK}="close" style="align-self: flex-start; padding: 10px 18px; border: 0; border-radius: 999px; background-color: #111111; color: #ffffff; font: inherit; cursor: pointer;">Close</button>` +
            `</div>`,
        );
        const fid = /data-fil-id="([^"]+)"/.exec(h)?.[1];
        const body = byId(d0, rootId);
        const ops = [
          {
            t: 'insert',
            parent: rootId,
            before: null,
            h,
            ws: body ? indentOf(body) : '',
          },
          ...attrOps(selRef.current, {
            [CLICK]: formatClick([...list, { do: 'open', overlay: anchor }]),
          }),
        ];
        if (!commit(ops)) return;
        setSel([fid]);
        reveal(fid);
      },
      /** The selection as an overlay (or no longer one): given an id to be
          opened by. */
      setOverlay: (o) => {
        const el = selected();
        if (!el || el === dd().root) return;
        if (o == null)
          return commit(attrOps([el.getAttribute(ID)], { [OVERLAY]: null }));
        const [more] = anchorOps(dd(), el, nameOf(el) || 'overlay');
        commit(
          [
            ...more,
            ...attrOps([el.getAttribute(ID)], { [OVERLAY]: formatOverlay(o) }),
          ],
          { merge: 'overlay:' + el.getAttribute(ID) },
        );
      },
      /** Selects layer `fil` (an overlay to design, a component). */
      select: (fil) => {
        if (!byId(dd(), fil)) return;
        setSel([fil]);
        reveal(fil);
      },
      /** What a click on the selection can switch: the component it's in
          (`here`), the page's others, and each kind of them. */
      states: () => {
        const d0 = dd();
        const el = selected();
        if (!d0 || !el) return { here: null, others: [], kinds: [] };
        const hereEl = isSystem
          ? mainRootOf(el)
          : instanceOf(el) || (el.hasAttribute(COMPONENT) ? el : null);
        const all = isSystem
          ? []
          : [...d0.doc.body.querySelectorAll(`[${COMPONENT}]`)].filter(
              (x) =>
                !x.parentElement?.closest(`[${COMPONENT}]`) || x === hereEl,
            );
        const others = all
          .filter((x) => x !== hereEl)
          .slice(0, 40)
          .map(stateTarget);
        const kinds = new Map();
        for (const x of all) {
          const k = x.getAttribute(COMPONENT);
          if (!kinds.has(k)) kinds.set(k, { ...stateTarget(x), count: 0 });
          kinds.get(k).count++;
        }
        return {
          here: hereEl ? stateTarget(hereEl) : null,
          others,
          kinds: [...kinds.values()].filter((k) => k.count > 1),
        };
      },
      /** What a click can open or close, show, or slide: the page's layers
          with an id (`kind` 'slide': its rows that scroll sideways, with an
          id or not), [{ fil, anchor, name }]; `inDetails` whether the
          selection is in a <details> (an FAQ's question). */
      targets: (kind) => {
        const d0 = dd();
        const el = selected();
        if (!d0) return { list: [], inDetails: false };
        const sideways = (x) =>
          /^(auto|scroll)$/.test(x.style?.overflowX || '') ||
          /^(auto|scroll)/.test(x.style?.overflow || '');
        const all = [
          ...d0.doc.body.querySelectorAll(
            kind === 'slide' ? '[style]' : '[id]',
          ),
        ].filter(
          (x) =>
            x !== el &&
            x.hasAttribute(ID) &&
            !x.hasAttribute(OVERLAY) &&
            (kind === 'slide'
              ? sideways(x)
              : !/^(script|style|link|meta|template)$/i.test(x.localName)),
        );
        return {
          list: all.slice(0, 40).map((x) => ({
            fil: x.getAttribute(ID),
            anchor: x.getAttribute('id') || '',
            name: nameOf(x) || x.getAttribute('id') || x.localName,
          })),
          inDetails: !!el?.closest?.('details'),
        };
      },
      /** Layer `anchor` (an id) as a target's name. */
      named: (anchor) => {
        const el = anchor && dd()?.doc.getElementById(anchor);
        return el
          ? {
              fil: el.getAttribute(ID),
              name: nameOf(el) || anchor,
              comp: el.hasAttribute(COMPONENT) ? stateTarget(el) : null,
            }
          : null;
      },
      /** Shows what click `a` does while it's being edited: the overlay it
          opens, the state it switches to. Nothing's saved. */
      peek: (a) => {
        const d0 = dd();
        if (!d0 || !a) return setPeek(null);
        if (a.do === 'open' && a.overlay) {
          const ov = d0.doc.getElementById(a.overlay);
          return setPeek(ov ? { overlay: ov.getAttribute(ID) } : null);
        }
        if (a.do !== 'state') return setPeek(null);
        const el = selected();
        const of = String(a.of || 'this');
        const here =
          el && (instanceOf(el) || (el.hasAttribute(COMPONENT) ? el : null));
        const list =
          of === 'this'
            ? [here]
            : /^all\s+/i.test(of)
              ? [
                  ...d0.doc.body.querySelectorAll(
                    `[${COMPONENT}="${of.replace(/^all\s+/i, '')}"]`,
                  ),
                ]
              : [d0.doc.getElementById(of)];
        const ids = list.filter(Boolean).map((x) => x.getAttribute(ID));
        setPeek(ids.length ? { state: { ids, to: a.to || 'next' } } : null);
      },
      parse: (v) => parseClick(v),
    };
  }

  /* ---------- forms: the fields of the form the selection is in ---------- */
  function formTools() {
    const dd = () => doc.current;
    const formEl = () =>
      byId(dd(), selRef.current.at(-1))?.closest?.('form[data-fil-form]') ||
      null;
    const fieldOf = (fil) => {
      const f = formEl();
      return f
        ? formFields(f).find((x) => x.row.getAttribute(ID) === fil) || null
        : null;
    };
    const others = (fil) =>
      formEl()
        ? formFields(formEl())
            .filter((x) => x.row.getAttribute(ID) !== fil)
            .map((x) => x.name)
        : [];
    const at = (el) => ({
      parent: el.parentElement.getAttribute(ID),
      ws: indentOf(el.parentElement),
    });
    return {
      /** { fil, name, fields: [{ fil, label, name, kind, required, options }] }, or null. */
      of: () => {
        const f = formEl();
        if (!f) return null;
        return {
          fil: f.getAttribute(ID),
          name: f.getAttribute('data-fil-form') || '',
          files: formFiles,
          fields: formFields(f).map((x) => ({
            fil: x.row.getAttribute(ID),
            label: x.label,
            name: x.name,
            kind: x.kind,
            required: x.required,
            options: x.options,
          })),
        };
      },
      /** The form's name, as its answers are kept. */
      rename: (v) => {
        const f = formEl();
        const n = formName(v);
        if (f && n)
          commit(attrOps([f.getAttribute(ID)], { 'data-fil-form': n }));
      },
      /** A new field of `kind`, before the form's button, selected. */
      add: (kind) => {
        const f = formEl();
        if (!f || !FIELD_KINDS[kind]) return;
        const label = FIELD_KINDS[kind].label;
        const h = stamp(
          dd(),
          fieldHtml(kind, {
            label,
            name: fieldName(
              label,
              formFields(f).map((x) => x.name),
            ),
          }),
        );
        const fields = formFields(f);
        const button = f.querySelector('[type="submit"], button:not([type])');
        const ref = button || fields.at(-1)?.row.nextElementSibling || null;
        const parent = ref ? ref.parentElement : f;
        if (
          !commit([
            {
              t: 'insert',
              parent: parent.getAttribute(ID),
              before: ref?.getAttribute(ID) || null,
              h,
              ws: indentOf(parent),
            },
          ])
        )
          return;
        const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
        setSel([id]);
        reveal(id);
      },
      remove: (fil) =>
        fieldOf(fil) && commit([{ t: 'remove', id: fil, ws: true }]),
      /** What the field is called: its label, and the name its answers are kept under. */
      label: (fil, text) => {
        const x = fieldOf(fil);
        const t = String(text || '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!x || !t) return;
        const span = x.row === x.control ? null : x.row.querySelector('span');
        const ops = [
          ...attrOps([x.control.getAttribute(ID)], {
            name: fieldName(t, others(fil)),
          }),
        ];
        if (span) ops.push({ t: 'html', id: span.getAttribute(ID), h: esc(t) });
        else
          ops.push(
            ...attrOps([x.control.getAttribute(ID)], { 'aria-label': t }),
          );
        if (x.row.hasAttribute('data-name'))
          ops.push(...attrOps([fil], { 'data-name': t }));
        commit(ops);
      },
      /** Another kind of field: a field of the same tag changes in place, any
          other is made again with its label, name and required. */
      kind: (fil, kind) => {
        const x = fieldOf(fil);
        const k = FIELD_KINDS[kind];
        if (!x || !k || x.kind === kind) return;
        const was = FIELD_KINDS[x.kind];
        if (
          k.tag === 'input' &&
          was.tag === 'input' &&
          kind !== 'check' &&
          x.kind !== 'check'
        ) {
          const id = x.control.getAttribute(ID);
          return commit(
            attrOps([id], {
              type: k.type,
              autocomplete: k.auto || null,
              placeholder: k.ph || null,
              accept: k.accept || null,
            }),
          );
        }
        const h = stamp(
          dd(),
          fieldHtml(kind, {
            label: x.label,
            name: x.name,
            required: x.required,
            ...(x.options?.length ? { options: x.options } : {}),
          }),
        );
        const { parent, ws } = at(x.row);
        commit([
          { t: 'insert', parent, before: fil, h, ws },
          { t: 'remove', id: fil, ws: true },
        ]);
        const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
        setSel([id]);
      },
      required: (fil, on) => {
        const x = fieldOf(fil);
        if (x)
          commit(
            attrOps([x.control.getAttribute(ID)], { required: on ? '' : null }),
          );
      },
      /** A choice's options, one a line. */
      options: (fil, text) => {
        const x = fieldOf(fil);
        const list = String(text || '')
          .split('\n')
          .map((o) => o.trim())
          .filter(Boolean)
          .slice(0, 50);
        if (x?.kind === 'radio' && list.length) {
          const h = stamp(
            dd(),
            fieldHtml('radio', {
              label: x.label,
              name: x.name,
              required: x.required,
              options: list,
            }),
          );
          const { parent, ws } = at(x.row);
          commit([
            { t: 'insert', parent, before: fil, h, ws },
            { t: 'remove', id: fil, ws: true },
          ]);
          return setSel([/data-fil-id="([^"]+)"/.exec(h)?.[1]]);
        }
        if (!x || x.kind !== 'choice' || !list.length) return;
        const head = x.control.querySelector('option[value=""]');
        commit([
          {
            t: 'html',
            id: x.control.getAttribute(ID),
            h: stamp(
              dd(),
              (head
                ? head.outerHTML.replace(/\sdata-fil-id="[^"]*"/, '')
                : '') + list.map((o) => `<option>${esc(o)}</option>`).join(''),
            ),
          },
        ]);
      },
      /** Whether the form goes in steps, and how many it has. */
      stepCount: () =>
        formEl()?.querySelectorAll('[data-fil-step]').length || 0,
      /** The form in `n` steps of about the same length, with Next and Back,
         or (0) all on one page again. One undo step. */
      steps: (n) => {
        const f = formEl();
        if (!f) return;
        const fid = f.getAttribute(ID);
        const direct = (el) => {
          let x = el;
          while (
            x.parentElement &&
            x.parentElement !== f &&
            !x.parentElement.hasAttribute('data-fil-step')
          )
            x = x.parentElement;
          return x;
        };
        const was = [...f.querySelectorAll('[data-fil-step]')];
        const rows = [...new Set(formFields(f).map((x) => x.row))];
        const rest = [...f.children].filter(
          (c) => !c.hasAttribute('data-fil-step') && !rows.includes(c),
        );
        const clean = (el) => unstamp(el.outerHTML);
        const send = rest.find(
          (c) =>
            c.matches?.(
              'button[type="submit"], input[type="submit"], button:not([type])',
            ) || c.querySelector?.('button[type="submit"]'),
        );
        const others = rest.filter(
          (c) => c !== send && !c.hasAttribute('data-fil-trap'),
        );
        const buttonStyle =
          'padding: 12px 18px; border: 1px solid currentColor; border-radius: 10px; background: transparent; color: inherit; font: inherit; cursor: pointer;';
        let inner;
        if (n > 1) {
          const size = Math.ceil(rows.length / n);
          const parts = Array.from({ length: n }, (_, i) =>
            rows.slice(i * size, (i + 1) * size),
          ).filter((p) => p.length);
          inner = parts
            .map((p, i) => {
              const last = i === parts.length - 1;
              const back = i
                ? `<button type="button" data-fil-back style="${buttonStyle}">Back</button>`
                : '';
              const next = last
                ? send
                  ? clean(send)
                  : ''
                : `<button type="button" data-fil-next style="${buttonStyle}">Next</button>`;
              return `<div data-name="Step ${i + 1}" data-fil-step style="display: flex; flex-direction: column; gap: 16px;">${p.map(clean).join('')}<div data-name="Buttons" style="display: flex; gap: 8px;">${back}${next}</div></div>`;
            })
            .join('');
        } else {
          const sendNow =
            send ||
            was
              .at(-1)
              ?.querySelector(
                'button[type="submit"], button:not([type]):not([data-fil-next]):not([data-fil-back])',
              );
          inner = rows.map(clean).join('') + (sendNow ? clean(sendNow) : '');
        }
        commit([
          {
            t: 'html',
            id: fid,
            h: stamp(dd(), others.map(clean).join('') + inner),
          },
        ]);
        void direct;
      },
      /** Selects the field (its label). */
      select: (fil) => {
        setSel([fil]);
        reveal(fil);
      },
    };
  }

  /* ---------- structure: insert, delete, duplicate, wrap ---------- */
  // Where something dragged onto the page goes, while it's being put in:
  // what works out a place for what's added goes by this first.
  const dropPlace = useRef(null);
  const atPlace = async (place, run) => {
    dropPlace.current = place;
    try {
      return await run();
    } finally {
      dropPlace.current = null;
    }
  };
  const CONTAINS =
    /^(div|section|header|footer|main|nav|article|aside|form|figure|ul|ol|li|body|blockquote|g|svg|a|details|td|th)$/i;
  /** Where something added goes: into the selected frame, or after the
      selected layer, or at the end of the page. */
  function placeFor() {
    if (dropPlace.current) return dropPlace.current;
    const dd = doc.current;
    const id = selRef.current.at(-1);
    const el = id && byId(dd, id);
    if (!el) return { parent: rootId, before: null };
    const tag = el.localName;
    const holds =
      CONTAINS.test(tag) &&
      !(tag === 'a' && isText(el)) &&
      !(dd.kind === 'svg' && tag !== 'g' && tag !== 'svg');
    const after = (x) => {
      let next = x.nextElementSibling;
      while (next && !next.hasAttribute(ID)) next = next.nextElementSibling;
      return {
        parent: parentId(dd, x.getAttribute(ID)) || rootId,
        before: next?.getAttribute(ID) || null,
      };
    };
    // A list that repeats for its data keeps only its entries: what's put
    // straight in it would go at its next render, so it goes after the list.
    if (el.hasAttribute(EACH)) return after(el);
    if (holds) return { parent: id, before: null };
    return after(el.parentElement?.hasAttribute(EACH) ? el.parentElement : el);
  }
  function insertHtml(html, place = placeFor(), { edit } = {}) {
    const dd = doc.current;
    const at = fitPlace(place, tagOf(html));
    const h = stamp(dd, html);
    const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    const parentEl = byId(dd, at.parent);
    const ws = parentEl ? indentOf(parentEl) : '';
    if (!commit([{ t: 'insert', parent: at.parent, before: at.before, h, ws }]))
      return null;
    setSel([id]);
    reveal(id);
    if (edit) setTimeout(() => startText(id), 60);
    return id;
  }
  /* Where a block may go: never inside a paragraph, a heading, a text
     link or the like, which the browser would break open when the saved
     file is read again; there it goes after them instead. */
  const PHRASING =
    /^(a|abbr|b|br|button|cite|code|em|i|img|input|kbd|label|mark|q|s|select|small|span|strong|sub|sup|textarea|time|u|svg|video|audio|canvas|picture|wbr|data|output|meter|progress|var|samp|bdi|bdo)$/i;
  const TEXT_ONLY =
    /^(p|h[1-6]|span|button|label|em|strong|b|i|u|s|small|code|cite|q|sub|sup|mark|abbr|time|caption|legend|summary|dt|pre)$/i;
  const holdsText = (el) =>
    TEXT_ONLY.test(el.localName) || (el.localName === 'a' && isText(el));
  const tagOf = (html) =>
    /^\s*<([a-zA-Z][\w-]*)/.exec(html)?.[1]?.toLowerCase() || 'div';
  function fitPlace(at, tag) {
    const dd = doc.current;
    if (dd.kind === 'svg' || PHRASING.test(tag)) return at;
    let parent = byId(dd, at.parent),
      before = at.before;
    while (parent && parent !== dd.root && holdsText(parent)) {
      let next = parent.nextElementSibling;
      while (next && !next.hasAttribute(ID)) next = next.nextElementSibling;
      before = next?.getAttribute(ID) || null;
      parent = parent.parentElement;
    }
    return { parent: parent?.getAttribute(ID) || rootId, before };
  }
  /** Copies of layers' markup (`htmls`) with design classes of their own,
      and the op that gives them the originals' breakpoint rules, so a
      copy changed at Tablet doesn't change the original too. */
  function ownClasses(htmls) {
    const dd = doc.current;
    const model = structuredClone(dd.sheet);
    let copied = false;
    const out = htmls.map((h) =>
      h.replace(
        /class="([^"]*)"/g,
        (all, v) =>
          'class="' +
          v.replace(/(^|\s)(fd-[a-z0-9]+)(?=\s|$)/g, (m, sp, cls) => {
            const next = 'fd-' + short();
            for (const part of Object.keys(model))
              if (model[part][cls]) {
                model[part][next] = { ...model[part][cls] };
                copied = true;
              }
            return sp + next;
          }) +
          '"',
      ),
    );
    return {
      htmls: out,
      ops: copied ? [{ t: 'sheet', css: buildSheet(model) }] : [],
    };
  }
  const indentOf = (parentEl) => {
    const kid = [...parentEl.childNodes].find(
      (n) => n.nodeType === 3 && /\n/.test(n.data),
    );
    return kid ? kid.data.replace(/^[^\n]*/, '') : '';
  };
  /** A ready-made block (blocks.js), for this page: ids no layer has, the
      site's pages for its links, the canvas's pictures; `input` what its
      Insert asked for (an embed's link). False when that can't be used. */
  async function insertBlock(item, input) {
    // (A section's maker, sections.js, first.)
    const sections = item.section
      ? await sectionTools.load().catch(() => null)
      : null;
    if (item.section && !sections) {
      toast('That section couldn’t be put in. Try again.', { bad: true });
      return false;
    }
    const dd = doc.current;
    const taken = new Set();
    const ctx = {
      id: (stem) => {
        let a = freeAnchor(dd, stem);
        for (let k = 2; taken.has(a); k++) a = `${freeAnchor(dd, stem)}-${k}`;
        taken.add(a);
        return a;
      },
      pages: (site?.pagesOf ? site.pagesOf(base.current) : [])
        .filter((p) => !p.detail)
        .sort((a, b) => b.home - a.home),
      brand: pageTitle(),
      forms: [...dd.doc.querySelectorAll('[data-fil-form]')].map((x) =>
        x.getAttribute('data-fil-form'),
      ),
      // What a filter could do for the page's lists of the site's data (the
      // one the selection is in first).
      lists: pageData?.plain
        ? filterLists(
            dd.doc,
            pageData.plain,
            byId(dd, selRef.current.at(-1)) || null,
          )
        : [],
      // What's on the page, for a block that lists it (On this page), each
      // heading with an id, one of its own when it has none.
      pageName: pageTitle(),
      headings: [...(dd.doc.body?.querySelectorAll('h2') || [])]
        .filter((h) => h.textContent.trim())
        .slice(0, 24)
        .map((el, i) => {
          const have = el.getAttribute('id');
          const id =
            have ||
            `${
              el.textContent
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 40) || 'section'
            }-${i + 1}`;
          return {
            el,
            id,
            text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 80),
            fresh: !have,
          };
        }),
      // The canvas's pictures, else those the page shows already.
      pics: (() => {
        const own = canvasLibrary
          .filter((a) => a.kind === 'image' && !a.archived)
          .sort((a, b) =>
            String(b.created_at || '').localeCompare(
              String(a.created_at || ''),
            ),
          )
          .slice(0, 8)
          .map((a) => ({
            src: `facet:asset/${a.id}`,
            alt: pictureAlt(a).alt || '',
          }));
        if (own.length) return own;
        const seen = new Set();
        return [...dd.doc.body.querySelectorAll('img[src^="facet:asset/"]')]
          .map((x) => ({
            src: x.getAttribute('src'),
            alt: x.getAttribute('alt') || '',
          }))
          .filter((x) => !seen.has(x.src) && seen.add(x.src))
          .slice(0, 8);
      })(),
    };
    // A section is in the page's look (its variables), with its main
    // heading only when the page has none, and the site's Button
    // component for its buttons (as instances with their own words).
    const used = new Map();
    if (item.section) {
      ctx.look = sections.sectionLook(
        [...docTokens, ...pageTokens].map((t) => t.name),
      );
      ctx.hasH1 = !!dd.doc.body.querySelector('h1');
      ctx.button = isSystem
        ? null
        : (label, k) => sectionButton(label, k, used);
    }
    const out = item.make(ctx, input);
    if (out.error) {
      toast(out.error, { quiet: true });
      return false;
    }
    // Its Tablet and Phone changes, on design classes of its own
    // (cssValues.js).
    let html = out.html;
    const model = structuredClone(dd.sheet);
    const names = {};
    html = html.replace(
      /%([a-z]+)%/g,
      (m, n) => (names[n] ||= 'fd-' + short()),
    );
    for (const part of ['tablet', 'phone'])
      for (const [n, decls] of Object.entries(out[part] || {}))
        if (names[n]) model[part][names[n]] = { ...decls };
    const extra =
      out.phone || out.tablet ? [{ t: 'sheet', css: buildSheet(model) }] : [];
    // A menu goes at the top of the page; a section between its parts; the
    // others where you're looking, never inside another block, an FAQ's
    // question, a tab bar, a list or the like: after it (a tab's panel or
    // an overlay may hold one).
    let at = item.section
      ? sectionPlace(item.place === 'end' ? null : await placeInView())
      : await blockPlace(html, item.place);
    // A list's filter goes just before it, and its entries carry the
    // values it reads (siteFilters.js).
    const marks = [];
    for (const [el, hid] of out.ids || [])
      if (el.getAttribute(ID))
        marks.push({ t: 'attr', id: el.getAttribute(ID), n: 'id', v: hid });
    const list = out.values?.list;
    if (list?.isConnected && list.getAttribute(ID)) {
      at = {
        parent: parentId(dd, list.getAttribute(ID)) || rootId,
        before: list.getAttribute(ID),
      };
      for (const [k, v] of entryValues(list, pageData.plain, out.values.paths))
        if (k.getAttribute(ID))
          marks.push({ t: 'attr', id: k.getAttribute(ID), n: 'data-fil-v', v });
    }
    const h = stamp(dd, html);
    const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    const parentEl = byId(dd, at.parent);
    const ops = [
      {
        t: 'insert',
        parent: at.parent,
        before: at.before,
        h,
        ws: parentEl ? indentOf(parentEl) : '',
      },
      ...extra,
      ...marks,
    ];
    // Its instances' CSS, and the system's tokens if the page hasn't taken
    // them yet (as Insert component does).
    if (used.size) ops.push(...componentsBlockOps([...used.values()]));
    const ok =
      used.size && !adopted && sysTokens.length
        ? writeTokens(sysTokens, { node: sys?.node, extra: ops })
        : commit(ops, marks.length || used.size ? { force: true } : undefined);
    if (!ok) return false;
    if (item.section) didStep('insert');
    setSel([id]);
    reveal(id);
    return true;
  }
  /** Where block `html` goes (`place` 'top': the top of the page): where
      you're looking, never inside another block, an FAQ's question, a tab
      bar, a list or the like but after it (a tab's panel or an overlay
      may hold one); with nothing selected, not into a row or grid that
      happens to be in view (a heading beside its text) but after it, at
      full width. */
  async function blockPlace(html, place) {
    const dd = doc.current;
    if (place === 'top')
      return {
        parent: rootId,
        before:
          [...dd.root.children]
            .find((c) => c.hasAttribute(ID))
            ?.getAttribute(ID) || null,
      };
    let at = fitPlace(await placeInView(), 'div');
    const inside = byId(dd, at.parent);
    let past = null;
    for (let x = inside; x && x !== dd.root; x = x.parentElement) {
      if (
        x.matches?.(
          '[data-fil-block], details, summary, [role="tablist"], [data-fil-loop], ul, ol, figure, button, a, label, nav',
        )
      )
        past = x;
      else if (x.matches?.(`[role="tabpanel"], [${OVERLAY}]`)) break;
    }
    if (past)
      at = {
        parent: parentId(dd, past.getAttribute(ID)) || rootId,
        before: nextKnownId(past),
      };
    if (!dropPlace.current && !selRef.current.some((id) => id !== rootId))
      for (let k = 0; k < 4 && at.parent !== rootId; k++) {
        const v = (
          await ask({
            type: 'computed',
            id: at.parent,
            props: ['display', 'flex-direction', 'grid-template-columns'],
          })
        )?.out?.values;
        const row =
          v &&
          ((/flex/.test(v.display) && !/column/.test(v['flex-direction'])) ||
            (/grid/.test(v.display) &&
              String(v['grid-template-columns'] || '')
                .trim()
                .split(/\s+/).length > 1));
        const el = row && byId(dd, at.parent);
        if (!el) break;
        at = {
          parent: parentId(dd, at.parent) || rootId,
          before: nextKnownId(el),
        };
      }
    return fitPlace(at, tagOf(html));
  }
  /** An instance of the site's Button component reading `label` (`kind`
      "secondary": its outline one), noted in `used`; null when the site
      has no such component. */
  function sectionButton(label, kind, used) {
    const secondary = kind === 'secondary';
    const m = mains.find(
      (x) =>
        /button/i.test(x.name) &&
        !/icon/i.test(x.name) &&
        secondary === /secondary|outline|ghost/i.test(x.name),
    );
    if (!m) return null;
    const t = document.createElement('template');
    t.innerHTML = instanceMarkup(m).trim();
    const root = t.content.firstElementChild;
    // Its words: the part holding only text, changed in this instance.
    const part =
      root &&
      [root, ...root.querySelectorAll(`[${PART}]`)].find(
        (e) =>
          e.hasAttribute(PART) && !e.children.length && e.textContent.trim(),
      );
    if (!part) return null;
    part.textContent = label;
    part.setAttribute(
      OVERRIDE,
      [
        ...new Set([
          ...String(part.getAttribute(OVERRIDE) || '')
            .split(/\s+/)
            .filter(Boolean),
          'text',
        ]),
      ].join(' '),
    );
    used.set(m.key, m);
    return root.outerHTML;
  }
  /** Where a section goes for place `at` (null: the end of the page):
      between the page's parts, after the one `at` is in, never inside
      one; before the page's footer rather than after it. The page's parts
      are its body's, or those of the one wrapper (a main, say) holding
      them. */
  function sectionPlace(at) {
    const dd = doc.current;
    const SKIP = /^(script|style|link|meta|noscript|template)$/i;
    const kids = (el) =>
      [...el.children].filter(
        (c) =>
          c.hasAttribute(ID) &&
          !SKIP.test(c.localName) &&
          !c.hasAttribute(OVERLAY),
      );
    let holder = dd.root;
    for (let k = 0; k < 4; k++) {
      const only = kids(holder);
      if (
        only.length !== 1 ||
        !/^(main|div|article)$/i.test(only[0].localName) ||
        kids(only[0]).length < 2
      )
        break;
      holder = only[0];
    }
    let part = at ? byId(dd, at.parent) : null;
    // (Among a main's sections, when it's in one.)
    const main = kids(holder).find((c) => c.localName === 'main');
    if (main && part && main.contains(part) && kids(main).length) holder = main;
    const hid = holder.getAttribute(ID) || rootId;
    const foot = (el) =>
      el.localName === 'footer' ||
      /footer/i.test(
        `${el.getAttribute(COMPONENT) || ''} ${el.getAttribute('data-name') || ''}`,
      );
    if (part && holder.contains(part) && part !== holder) {
      while (part.parentElement && part.parentElement !== holder)
        part = part.parentElement;
      if (part.parentElement === holder)
        return foot(part)
          ? { parent: hid, before: part.getAttribute(ID) }
          : { parent: hid, before: nextKnownId(part) };
    }
    // At the end of the page's parts, before its footer.
    const last = kids(holder).at(-1);
    return {
      parent: hid,
      before: at && last && foot(last) ? last.getAttribute(ID) : null,
    };
  }
  async function insertItem(item, input) {
    const dd = doc.current;
    if (!dd) return;
    // A library's component (libraries.js): brought into the site's system.
    if (item.lib) return insertFromLibrary(item.lib, item.main);
    // A section described for the agent: sent from its panel, about the
    // selection when there is one.
    if (item.agent) {
      if (!agent) return false;
      const after = selRef.current.find((id) => id !== rootId);
      askAgent(describedSection(input, after ? `“${name(after)}”` : null));
      didStep('insert');
      return true;
    }
    // A motion scene's own page, in a frame of its own where you're looking
    // (media.js).
    if (item.scene) {
      const s = item.scene;
      const text = await pageText({ id: s.asset.id, url: s.asset.url }).catch(
        () => null,
      );
      const m =
        text == null
          ? {
              error:
                'That motion scene couldn’t be read. Try again in a moment.',
            }
          : motionHtml(text, s.name);
      if (m.error) {
        toast(m.error, { quiet: true });
        return false;
      }
      return !!insertHtml(m.html, await blockPlace(m.html));
    }
    if (item.make && dd.kind !== 'svg') return insertBlock(item, input);
    if (dd.kind === 'svg') {
      const [w, h] = svgSize(dd);
      const vb = (dd.root.getAttribute('viewBox') || `0 0 ${w} ${h}`)
        .split(/[\s,]+/)
        .map(Number);
      const s = Math.round(Math.min(vb[2], vb[3]) / 4);
      const b = {
        x: Math.round(vb[0] + vb[2] / 2 - s / 2),
        y: Math.round(vb[1] + vb[3] / 2 - s / 2),
        w: s,
        h: s,
      };
      const at = placeFor();
      return insertHtml(
        item.make(b),
        at.parent === rootId || byId(dd, at.parent)?.localName === 'g'
          ? at
          : { parent: rootId, before: null },
      );
    }
    let at = await placeInView();
    // A button, picture or field never goes inside a heading or paragraph
    // (a link may); a section goes after the section it's in, not in it.
    if (item.key !== 'link') at = fitPlace(at, 'div');
    const sec =
      item.key === 'section'
        ? byId(dd, at.parent)?.closest?.('section, header, footer')
        : null;
    const secId = sec?.getAttribute(ID);
    if (secId && secId !== rootId) {
      let next = sec.nextElementSibling;
      while (next && !next.hasAttribute(ID)) next = next.nextElementSibling;
      at = {
        parent: parentId(dd, secId) || rootId,
        before: next?.getAttribute(ID) || null,
      };
    }
    const put = insertHtml(item.html, at, {
      edit: item.key === 'text' || item.key === 'heading',
    });
    if (put && item.key === 'section') didStep('insert');
    return put;
  }
  /** Where something added with nothing selected goes: at the end of the
      block in the middle of the view (the deepest frame there at least
      half as wide as the page), so it lands in the page's content where
      you're looking rather than after its footer. With a selection, or
      nothing there, placeFor's place. */
  const BLOCKS = /^(div|section|header|footer|main|article|aside)$/i;
  async function placeInView() {
    if (dropPlace.current) return dropPlace.current;
    const dd = doc.current;
    const st = stage.current?.getBoundingClientRect();
    const cur = vRef.current;
    if (
      selRef.current.some((id) => id !== rootId) ||
      dd?.kind !== 'html' ||
      !st ||
      !fw ||
      !fh
    )
      return placeFor();
    // (The middle of the view across, or of the page when the view's
    // middle is beside it: over the site's Tablet row, say.)
    const cx = (st.width / 2 - cur.x) / cur.z;
    const x = cx > 0 && cx < fw ? cx : fw / 2;
    const y = clamp((st.height / 2 - cur.y) / cur.z, 1, fh - 1);
    const ids = ((await ask({ type: 'hit', x, y }))?.ids || []).filter(
      (id) => id !== rootId,
    );
    const rects = ids.length
      ? (await ask({ type: 'rectsOf', ids }))?.rects || {}
      : {};
    const id = ids.find((i) => {
      const el = byId(doc.current, i);
      return (
        el &&
        BLOCKS.test(el.localName) &&
        !instanceOf(el) &&
        (rects[i]?.[2] || 0) >= fw / 2
      );
    });
    return id ? { parent: id, before: null } : placeFor();
  }
  /** The selection without layers inside other selected layers, in page
      order, never the page itself. */
  function tops(ids = selRef.current) {
    const dd = doc.current;
    const set = new Set(ids);
    return ids
      .filter((id) => id !== rootId && byId(dd, id))
      .filter(
        (id) =>
          !ancestry(dd, id)
            .slice(1)
            .some((a) => set.has(a)),
      )
      .sort((a, b) =>
        byId(dd, a).compareDocumentPosition(byId(dd, b)) & 4 ? -1 : 1,
      );
  }
  function remove() {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length) return;
    const p = parentId(dd, ids.at(-1));
    if (!commit(ids.map((id) => ({ t: 'remove', id, ws: true })))) return;
    setSel(p && p !== rootId ? [p] : []);
  }
  function duplicate() {
    const dd = doc.current;
    const made = [];
    const ops = [];
    const ids = tops();
    const copies = ownClasses(ids.map((id) => unstamp(byId(dd, id).outerHTML)));
    for (const [i, id] of ids.entries()) {
      const el = byId(dd, id);
      const h = stamp(dd, copies.htmls[i]);
      made.push(/data-fil-id="([^"]+)"/.exec(h)[1]);
      let next = el.nextElementSibling;
      while (next && !next.hasAttribute(ID)) next = next.nextElementSibling;
      const ws =
        el.previousSibling?.nodeType === 3 &&
        /^\s*$/.test(el.previousSibling.data)
          ? el.previousSibling.data
          : '';
      ops.push({
        t: 'insert',
        parent: parentId(dd, id),
        before: next?.getAttribute(ID) || null,
        h,
        ws,
      });
    }
    if (commit([...ops, ...copies.ops])) setSel(made);
  }
  const clip = useRef(null);
  function copy(cut) {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length) return;
    const html = ids.map((id) => unstamp(byId(dd, id).outerHTML)).join('\n');
    clip.current = { html, kind: dd.kind, ids };
    navigator.clipboard?.writeText(html).catch(() => {});
    if (cut) remove();
    else
      toast(
        `Copied ${ids.length === 1 ? 'the layer' : ids.length + ' layers'}`,
        { quiet: true },
      );
  }
  function paste(text) {
    const dd = doc.current;
    if (!dd) return;
    const own =
      clip.current && (!text || text === clip.current.html)
        ? clip.current.html
        : null;
    const html =
      own ??
      (/^\s*</.test(text || '') ? text : text ? `<p>${esc(text)}</p>` : null);
    if (html) pasteHtml(html, own ? besideCopied() : undefined);
  }
  /** Layers pasted while the ones copied are still selected: beside them,
      as Figma does, not inside the frame they'd otherwise go into. */
  function besideCopied() {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length || !ids.every((id) => clip.current?.ids?.includes(id)))
      return undefined;
    const last = byId(dd, ids.at(-1));
    let next = last.nextElementSibling;
    while (next && !next.hasAttribute(ID)) next = next.nextElementSibling;
    return {
      parent: parentId(dd, ids.at(-1)) || rootId,
      before: next?.getAttribute(ID) || null,
    };
  }
  /** Markup added where the selection says (or at `place`), each top-level
      element its own insert, as one step: their ids, or null. */
  function pasteHtml(html, place = placeFor()) {
    const dd = doc.current;
    const copies = ownClasses([html]);
    const at = fitPlace(place, tagOf(html));
    const h = stamp(dd, copies.htmls[0]);
    const t = document.createElement('template');
    t.innerHTML = dd.kind === 'svg' ? `<svg>${h}</svg>` : h;
    const box = dd.kind === 'svg' ? t.content.firstElementChild : t.content;
    const parts = [...box.children];
    if (!parts.length) return null;
    const ops = parts.map((el) => ({
      t: 'insert',
      parent: at.parent,
      before: at.before,
      h: el.outerHTML,
      ws: '',
    }));
    if (!commit([...ops, ...copies.ops])) return null;
    const ids = parts.map((el) => el.getAttribute(ID));
    setSel(ids);
    return ids;
  }
  /** HTML copied from another site's page (webPaste.js): its layers at
      once, then its pictures brought into the library and its fonts
      loaded, in the same undo step while nothing else has changed. A few
      words copied from a paragraph go in as plain text. */
  function pasteWeb(html, text) {
    const dd = doc.current;
    const own = ownNames(
      [...dd.doc.querySelectorAll('style')].map((s) => s.textContent),
    );
    const out = webPaste(html, {
      keep: own.classes,
      vars: own.vars,
      borderBox: own.borderBox,
    });
    if (out?.big)
      return toast(
        'That’s too much to paste at once. Copy a smaller part of the page.',
        { bad: true },
      );
    if (!out || out.plain) return paste(text);
    const ids = pasteHtml(out.html);
    if (!ids) return;
    reveal(ids[0]);
    bringIn(ids, out.fonts, hist.current.done.at(-1));
  }
  /** Layers copied from Figma: read from the copy, made a page's layers
      (named as in Figma), then, as web paste does, the pictures the copy
      carries brought into the library and its fonts loaded, in the same
      undo step. */
  async function pasteFigma(html) {
    const dd = doc.current;
    if (dd?.kind !== 'html')
      return toast(
        'Figma layers paste into a page. Open a page in Design to paste them.',
        { bad: true },
      );
    let out;
    try {
      const read = await readFigmaClipboard(html);
      out = read && figmaPage(read.message);
    } catch {
      out = null;
    }
    if (doc.current !== dd) return;
    if (out?.big)
      return toast(
        'That’s too much to paste at once. Copy a smaller frame in Figma.',
        { bad: true },
      );
    if (!out?.html)
      return toast(
        'That Figma copy couldn’t be read. Copy the frame in Figma again (⌘C), then paste.',
        { bad: true },
      );
    const ids = pasteHtml(out.html);
    if (!ids) return;
    reveal(ids[0]);
    const left = out.spots
      ? ` ${out.spots === 1 ? 'One picture wasn’t' : `${out.spots} pictures weren’t`} in the copy: ${out.spots === 1 ? 'it’s a spot' : 'they’re spots'} to replace or generate.`
      : '';
    toast(
      `Pasted ${out.layers === 1 ? 'a layer' : `${out.layers} layers`} from Figma.${left}`,
      { quiet: !out.spots },
    );
    bringIn(ids, out.fonts, hist.current.done.at(-1));
  }
  async function bringIn(ids, fonts, step) {
    const live = () => ids.map((id) => byId(doc.current, id)).filter(Boolean);
    const urls = [...new Set(live().flatMap((el) => pictureUrls(el)))].slice(
      0,
      MAX_PICTURES,
    );
    const upload = urls.length && dataApi?.pictures;
    if (upload)
      toast(
        `Bringing ${urls.length === 1 ? 'its picture' : urls.length + ' pictures'} into your library…`,
        { quiet: true },
      );
    // Fonts Google Fonts has, linked in the page's head; the rest keep
    // their name and the site's fallbacks.
    const linked = await Promise.all(
      fonts.slice(0, 4).map(async (f) => {
        for (const href of [fontHref(f), fontHref(f, true)]) {
          const ok = await fetch(href, { credentials: 'omit' }).then(
            (r) => r.ok,
            () => false,
          );
          if (ok) return [f.family, href];
        }
        return null;
      }),
    );
    const got = upload ? await dataApi.pictures(urls).catch(() => []) : [];
    const map = new Map(
      urls
        .map((u, i) => [u, got[i]?.id ? `facet:asset/${got[i].id}` : null])
        .filter(([, v]) => v),
    );
    if (!doc.current) return;
    const ops = linked
      .filter(Boolean)
      .flatMap(([family, href]) => fontLinkOps(family, href));
    for (const top of live())
      for (const el of [top, ...top.querySelectorAll('*')]) {
        const id = el.getAttribute(ID);
        if (id)
          for (const { n, v } of pictureSwaps(el, map))
            ops.push({ t: 'attr', id, n, v });
      }
    if (ops.length) commit(ops, { join: step });
    if (!upload) return;
    const missed = urls.length - map.size;
    if (!missed)
      toast(
        `Added ${map.size === 1 ? 'its picture' : map.size + ' pictures'} to your library`,
        { quiet: true },
      );
    else
      toast(
        `${missed === urls.length ? 'Its pictures' : missed === 1 ? 'One picture' : missed + ' pictures'} couldn’t be brought into your library: ${missed === 1 && missed !== urls.length ? 'it still loads' : 'they still load'} from the site.`,
        { bad: missed === urls.length },
      );
  }
  async function wrap() {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length) return;
    const p = parentId(dd, ids[0]);
    if (ids.some((id) => parentId(dd, id) !== p))
      return toast('Pick layers in the same frame to group them.', {
        bad: true,
      });
    // Inside text, a frame would break the text open: a span holds it.
    const inText = dd.kind === 'html' && holdsText(byId(dd, p));
    // In a flex row or column the group flows as its layers did: its frame's
    // gap, and its direction, wrapping and alignment at every breakpoint, so
    // nothing moves; a grid's cells can't be wrapped without moving them.
    let flow = '';
    if (dd.kind === 'html' && !inText && p) {
      const c =
        (
          await ask({
            type: 'computed',
            id: p,
            props: ['display', 'row-gap', 'column-gap'],
          })
        )?.out?.values || {};
      if (doc.current !== dd || ids.some((id) => !byId(dd, id))) return;
      if (/grid/.test(c.display || ''))
        return toast(
          'Layers in a grid can’t be grouped: group the layers inside one cell instead.',
          { bad: true },
        );
      if (/flex/.test(c.display || '')) {
        const [row, col] = [c['row-gap'], c['column-gap']].map((g) =>
          !g || g === 'normal' ? '0px' : g,
        );
        const gap =
          row === col
            ? row === '0px'
              ? ''
              : ` gap: ${row};`
            : ` gap: ${row} ${col};`;
        flow = `display: flex; flex-direction: inherit; flex-wrap: inherit; align-items: inherit;${gap}`;
      }
    }
    const h = stamp(
      dd,
      dd.kind === 'svg'
        ? '<g></g>'
        : inText
          ? '<span></span>'
          : flow
            ? `<div style="${flow}"></div>`
            : '<div></div>',
    );
    const gid = /data-fil-id="([^"]+)"/.exec(h)[1];
    const ops = [
      { t: 'insert', parent: p, before: ids[0], h },
      ...ids.map((id) => ({ t: 'move', id, parent: gid, before: null })),
    ];
    if (commit(ops)) setSel([gid]);
  }
  function unwrap() {
    const dd = doc.current;
    const id = selRef.current.at(-1);
    const el = id && byId(dd, id);
    if (!el || id === rootId) return;
    // Only a group of layers ungroups: never text, a picture or an instance
    // (from the keys as from the menu).
    const ownText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    if (!el.children.length || ownText || instanceOf(el))
      return toast(
        instanceOf(el)
          ? 'An instance ungroups once it’s detached.'
          : 'Nothing to ungroup: it’s not a group of layers.',
        { quiet: true },
      );
    const p = parentId(dd, id);
    const kids = [...el.children]
      .filter((k) => k.hasAttribute(ID))
      .map((k) => k.getAttribute(ID));
    const ops = [];
    if (dd.kind === 'svg') {
      // What the group gave its children, they keep: its transform, its
      // paint where they set none, and its opacity times theirs.
      const gm = parseTransform(el.getAttribute('transform'));
      const gOpacity = parseFloat(el.getAttribute('opacity') ?? '1');
      for (const k of kids) {
        const c = byId(dd, k);
        const map = {};
        if (el.hasAttribute('transform'))
          map.transform =
            fmtTransform(
              mul(gm, parseTransform(c.getAttribute('transform'))),
            ) || null;
        for (const a of SVG_INHERIT)
          if (
            el.hasAttribute(a) &&
            !c.hasAttribute(a) &&
            !c.style?.getPropertyValue(a)
          )
            map[a] = el.getAttribute(a);
        if (Number.isFinite(gOpacity) && gOpacity !== 1)
          map.opacity = fmtNum(
            gOpacity * parseFloat(c.getAttribute('opacity') ?? '1'),
            3,
          );
        ops.push(...attrOps([k], map));
      }
    }
    commit([
      ...ops,
      ...kids.map((k) => ({ t: 'move', id: k, parent: p, before: id })),
      { t: 'remove', id, ws: true },
    ]);
    setSel(kids);
  }
  function reorder(dir) {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length) return;
    const ops = [];
    const list = dir > 0 ? [...ids].reverse() : ids;
    for (const id of list) {
      const el = byId(dd, id);
      const sib = (n) => {
        let s = dir > 0 ? n.nextElementSibling : n.previousElementSibling;
        while (s && (!s.hasAttribute(ID) || ids.includes(s.getAttribute(ID))))
          s = dir > 0 ? s.nextElementSibling : s.previousElementSibling;
        return s;
      };
      const s = sib(el);
      if (!s) continue;
      let before;
      if (dir < 0) before = s.getAttribute(ID);
      else {
        let n = s.nextElementSibling;
        while (n && !n.hasAttribute(ID)) n = n.nextElementSibling;
        before = n?.getAttribute(ID) || null;
      }
      ops.push({ t: 'move', id, parent: parentId(dd, id), before });
    }
    commit(ops);
  }
  const hiddenWas = useRef(new Map());
  /** Hides or shows layers at the size being edited: at Desktop on the
      layer, so at every size a rule doesn't say otherwise; at a smaller
      size as that size's rule. `everywhere` does it at every size. */
  async function toggleHidden(ids = tops(), { everywhere = false } = {}) {
    const dd = doc.current;
    const at = dd.kind === 'html' && !everywhere ? editBp : 'base';
    if (at !== 'base') {
      const pairs = [];
      for (const id of ids) {
        const el = byId(dd, id);
        if (!el) continue;
        if (!hiddenElState(el)) {
          pairs.push([id, { display: 'none' }]);
          continue;
        }
        // Its own rule goes; if a wider size still hides it, this size says how it shows.
        const classes = [infoOf(dd, id)?.dclass];
        const without =
          resetBpRules(dd.sheet, classes, at, ['display']) || dd.sheet;
        const still = hiddenAtBp(without, classes, at, ownHidden(el));
        const was = hiddenWas.current.get(id);
        pairs.push([
          id,
          {
            display: still
              ? was ||
                (await ask({ type: 'naturalDisplay', id }))?.display ||
                'block'
              : '',
          },
        ]);
      }
      return commit(styleOpsFor(pairs));
    }
    const ops = [];
    const classes = [];
    const hide =
      everywhere &&
      ids.some((id) => byId(dd, id) && !hiddenElState(byId(dd, id)));
    for (const id of ids) {
      const el = byId(dd, id);
      if (!el) continue;
      if (dd.kind === 'svg') {
        ops.push({
          t: 'attr',
          id,
          n: 'display',
          v: el.getAttribute('display') === 'none' ? null : 'none',
        });
        continue;
      }
      classes.push(infoOf(dd, id)?.dclass);
      const now = el.style.getPropertyValue('display');
      if (now === 'none' ? everywhere && hide : everywhere && !hide) continue;
      if (now === 'none')
        ops.push({
          t: 'style',
          id,
          p: 'display',
          v: hiddenWas.current.get(id) || '',
        });
      else {
        hiddenWas.current.set(id, now);
        ops.push({ t: 'style', id, p: 'display', v: 'none' });
      }
    }
    const model =
      everywhere && dd.kind === 'html'
        ? clearDisplayRules(dd.sheet, classes)
        : null;
    if (model) ops.push({ t: 'sheet', css: buildSheet(model) });
    commit(ops);
  }
  const toggleLock = (ids = tops()) =>
    setLocked((s) => {
      const next = new Set(s);
      const on = ids.every((id) => next.has(id));
      for (const id of ids) on ? next.delete(id) : next.add(id);
      return next;
    });
  function moveTo(ids, parent, before) {
    const dd = doc.current;
    const list = tops(ids).filter(
      (id) => id !== parent && !ancestry(dd, parent).includes(id),
    );
    const block = list.find(
      (id) => !PHRASING.test(byId(dd, id)?.localName || ''),
    );
    const at = block
      ? fitPlace({ parent, before }, byId(dd, block).localName)
      : { parent, before };
    commit(
      list
        .filter(
          (id) => id !== at.parent && !ancestry(dd, at.parent).includes(id),
        )
        .map((id) => ({ t: 'move', id, parent: at.parent, before: at.before })),
    );
  }
  const styleClip = useRef(null);
  function copyStyle() {
    const info = infos.at(-1);
    if (!info) return;
    styleClip.current = info.svg
      ? Object.fromEntries(
          info.attrs.filter(([k]) =>
            /^(fill|stroke|opacity|stroke-width|fill-opacity|stroke-opacity|stroke-dasharray|stroke-linecap|stroke-linejoin|font-family|font-size|font-weight)$/.test(
              k,
            ),
          ),
        )
      : { ...info.inline };
    toast('Copied the style', { quiet: true });
  }
  function pasteStyle() {
    const s = styleClip.current;
    if (!s) return;
    if (doc.current.kind === 'svg') return commit(attrOps(selRef.current, s));
    styles(s);
  }

  /* ---------- typing in place ---------- */
  function startText(id) {
    const dd = doc.current;
    const el = byId(dd, id);
    if (!el || !isText(el)) return false;
    setSel([id]);
    if (dd.kind === 'svg') {
      setSvgText({ id, value: el.textContent });
      return true;
    }
    setEditing(id);
    post({ type: 'edit', id });
    return true;
  }

  /* ---------- Three.js ---------- */
  const select3 = (path) => {
    setSel([]);
    setThree((t) => (t ? { ...t, sel: path, props: null, animated: null } : t));
    if (path == null) return;
    ask({ type: 'props3', path }).then((r) =>
      setThree((t) =>
        t && t.sel === path ? { ...t, props: r?.props || null } : t,
      ),
    );
  };
  const refresh3 = () => {
    const path = three?.sel;
    if (path == null) return;
    ask({ type: 'props3', path }).then((r) =>
      setThree((t) =>
        t && t.sel === path ? { ...t, props: r?.props || null } : t,
      ),
    );
    ask({ type: 'tree3' }).then((r) =>
      setThree((t) => (t ? { ...t, tree: r?.tree || t.tree } : t)),
    );
  };
  const get3 = (p, prop) => {
    const [head, key] = prop.split('.');
    if (head === 'position' || head === 'rotation' || head === 'scale')
      return p[head]['xyz'.indexOf(key)];
    if (key) return p[head]?.[key];
    return p[head];
  };
  const set3 = (prop, val, o = {}) => {
    const t = three;
    if (t?.sel == null || !t.props) return;
    const op = {
      t: 'three',
      path: t.sel,
      p: prop,
      v: val,
      was: get3(t.props, prop),
      type: t.props.type,
    };
    commit([op], { merge: o.merge && 'three:' + t.sel + prop });
    // What it shows now, and whether the scene's code keeps changing it.
    setTimeout(() => {
      refresh3();
      ask({ type: 'check3', path: t.sel, p: prop }).then((r) =>
        setThree((x) =>
          x && x.sel === t.sel
            ? { ...x, animated: r?.animated ? prop.split('.')[0] : null }
            : x,
        ),
      );
    }, 30);
  };

  /* ---------- pointer ---------- */
  const hovering = useRef(false);
  const moveHover = (e) => {
    if (drag || play || editing) return;
    // Another frame of the site: it lights up, as one to click into.
    const other =
      rowsMode && tool === 'select' && !space ? otherFrame(e) : null;
    const ok = other ? other.key + '|' + other.bp : null;
    if (ok !== pvHover) setPvHover(ok);
    if (other || !live) {
      if (hover) setHover(null);
      return;
    }
    const p = toFrame(e);
    if (!inFrame(p) || left === 'scene') {
      if (hover) setHover(null);
      return;
    }
    if (hovering.current) return;
    hovering.current = true;
    ask({ type: 'hit', x: p[0], y: p[1] }).then((r) => {
      hovering.current = false;
      // (Not when the pointer has gone on to the floating bar meanwhile.)
      setHover(overBar.current ? null : pickHit(r?.ids));
    });
  };
  /** While a press on the stage lasts, nothing on the page is selected
      as text: a drag that leaves the stage doesn't highlight the panels. */
  const holdText = () => {
    document.documentElement.classList.add('dz-pressing');
    try {
      getSelection()?.removeAllRanges();
    } catch {
      /* nothing selected */
    }
    return () => document.documentElement.classList.remove('dz-pressing');
  };
  const listen = (move, up) => {
    const free = holdText();
    const m = (ev) => move(ev);
    const u = (ev) => {
      removeEventListener('pointermove', m);
      removeEventListener('pointerup', u);
      removeEventListener('pointercancel', u);
      free();
      up(ev);
    };
    addEventListener('pointermove', m);
    addEventListener('pointerup', u);
    addEventListener('pointercancel', u);
  };
  /** Follows a press from its start, so a quick drag that ends before the
      page answers still counts: its last move and its end are replayed to
      whoever takes it over with follow(). */
  function track(e) {
    const t = {
      x0: e.clientX,
      y0: e.clientY,
      last: null,
      ended: null,
      move: null,
      end: null,
    };
    const free = holdText();
    const m = (ev) => {
      t.last = ev;
      t.move?.(ev);
    };
    const u = (ev) => {
      removeEventListener('pointermove', m);
      removeEventListener('pointerup', u);
      removeEventListener('pointercancel', u);
      free();
      t.ended = ev;
      t.end?.(ev);
    };
    addEventListener('pointermove', m);
    addEventListener('pointerup', u);
    addEventListener('pointercancel', u);
    return t;
  }
  function follow(t, move, end) {
    t.move = move;
    t.end = end;
    if (t.last) move(t.last);
    if (t.ended) end(t.ended);
  }
  /* ---------- dragged onto the page ---------- */
  /** What's dragged at a point of the screen: { drop } where it would go,
      { over } the picture or video it would replace, or null where it can't
      land. A frame of this page at another size becomes the one edited as
      the drag reaches it. `what`: { replace: tags, section, top }. */
  async function dropAtPoint(ev, what) {
    const other = rowsMode ? otherFrame(ev) : null;
    if (other) {
      if (other.key === me) pickFrame(other);
      return null;
    }
    const p = toFrame(ev);
    if (!inFrame(p) || !live) return null;
    const r = await ask({
      type: 'dropAt',
      x: p[0],
      y: p[1],
      edge: 8 / vRef.current.z,
      replace: what.replace || [],
    });
    if (r?.over) return { over: r.over };
    if (!r?.drop) return null;
    const dd = doc.current;
    if (!what.section && !what.top) return { drop: r.drop };
    const at = what.top
      ? {
          parent: rootId,
          before:
            [...dd.root.children]
              .find((c) => c.hasAttribute(ID))
              ?.getAttribute(ID) || null,
        }
      : sectionPlace(r.drop);
    return {
      drop:
        (await ask({ type: 'placeLine', parent: at.parent, before: at.before }))
          ?.drop || r.drop,
    };
  }
  const showDrop = (at) =>
    setDrag({
      kind: 'place',
      ids: [],
      drop: at?.drop || null,
      swap: at?.over?.rect || null,
      refused: !at,
    });
  // (A drag can outlast this render: reaching another frame changes the size edited.)
  const dropNow = useRef({});
  dropNow.current = {
    dropAtPoint,
    insertItem,
    insertComponent,
    putMedia,
    insertFromLibrary,
  };
  /** Something dragged from Insert or Assets: `what` { label, thumb, replace,
      section, top } says what, and `put(place, over)` puts it there. A press
      that doesn't move is the tile's own click; Esc lets it go. */
  function dragOntoPage(e, what, put) {
    if (
      e.button !== 0 ||
      e.pointerType === 'touch' ||
      kind !== 'html' ||
      status !== 'ready' ||
      viewing ||
      agentRun
    )
      return;
    const x0 = e.clientX,
      y0 = e.clientY;
    let ghost = null,
      asking = false,
      again = null,
      cancelled = false;
    const look = async (ev) => {
      if (asking) return void (again = ev);
      asking = true;
      const at = await dropNow.current.dropAtPoint(ev, what);
      asking = false;
      if (!ghost) return;
      showDrop(at);
      if (again) {
        const n = again;
        again = null;
        look(n);
      }
    };
    const esc = (ev) => {
      if (ev.key !== 'Escape' || !ghost) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      cancelled = true;
      ghost.remove();
      ghost = null;
      setDrag(null);
    };
    addEventListener('keydown', esc, true);
    listen(
      (ev) => {
        if (cancelled) return;
        if (!ghost) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
          ghost = dragGhost(what);
          showDrop(null);
        }
        ghost.style.transform = `translate(${ev.clientX + 12}px, ${ev.clientY + 12}px)`;
        look(ev);
      },
      async (ev) => {
        removeEventListener('keydown', esc, true);
        if (!ghost) return;
        ghost.remove();
        ghost = null;
        // (The press ended on the tile, or wasn't a click at all: no click.)
        const swallow = (c) => {
          c.stopPropagation();
          c.preventDefault();
        };
        addEventListener('click', swallow, true);
        setTimeout(() => removeEventListener('click', swallow, true), 0);
        const at =
          ev.type === 'pointercancel'
            ? null
            : await dropNow.current.dropAtPoint(ev, what);
        setDrag(null);
        if (at)
          await put(
            at.drop ? { parent: at.drop.parent, before: at.drop.before } : null,
            at.over || null,
          );
      },
    );
  }
  /** Files from the computer over the stage. */
  const peekFile = useRef({ asking: false, again: null });
  function fileOver(e) {
    if (
      !holdsFiles(e.dataTransfer) ||
      kind !== 'html' ||
      !dataApi?.uploadMedia ||
      viewing ||
      agentRun
    )
      return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const q = peekFile.current;
    const point = { clientX: e.clientX, clientY: e.clientY };
    const replace = replacesFor(
      [...e.dataTransfer.items]
        .filter((i) => i.kind === 'file')
        .map((i) => i.type),
    );
    const go = async (p) => {
      q.asking = true;
      const at = await dropNow.current.dropAtPoint(p, { replace });
      q.asking = false;
      if (q.gone) return;
      showDrop(at);
      if (q.again) {
        const n = q.again;
        q.again = null;
        go(n);
      }
    };
    q.gone = false;
    if (q.asking) q.again = point;
    else go(point);
  }
  function fileGone(e) {
    if (stage.current?.contains(e.relatedTarget)) return;
    peekFile.current.gone = true;
    setDrag(null);
  }
  async function fileDropped(e) {
    if (
      !holdsFiles(e.dataTransfer) ||
      kind !== 'html' ||
      !dataApi?.uploadMedia ||
      viewing ||
      agentRun
    )
      return;
    e.preventDefault();
    peekFile.current.gone = true;
    const { files, left } = dropFilesOf(e.dataTransfer.files);
    const point = { clientX: e.clientX, clientY: e.clientY };
    const at = files.length
      ? await dropAtPoint(point, {
          replace: replacesFor(files.map((f) => f.type)),
        })
      : null;
    setDrag(null);
    if (!files.length)
      return toast('Only pictures and videos go on a page.', { quiet: true });
    if (left > 0)
      toast(
        `${files.length} added. The other ${left} ${left === 1 ? 'wasn’t a picture or video' : 'weren’t pictures or videos'}, or were one too many.`,
        { quiet: true },
      );
    if (!at)
      return toast('Drop it on the page you’re editing.', { quiet: true });
    toast(
      files.length === 1
        ? `Uploading ${files[0].name}…`
        : `Uploading ${files.length} files…`,
      { quiet: true },
    );
    const place = at.drop
      ? { parent: at.drop.parent, before: at.drop.before }
      : null;
    for (const f of files) {
      const a = await dataApi.uploadMedia(f).catch(() => null);
      if (!a?.id) continue;
      await putMedia(
        { ...a, kind: /^video\//.test(f.type) ? 'video' : a.kind || 'image' },
        place,
        at.over,
      );
    }
  }
  /* ---------- spBox and grids on the stage ---------- */
  // The selected frame's, as it measures itself (bridge.js spBox), and the
  // band or line the pointer's on or dragging: it shows while it is.
  const [spBox, setSpBox] = useState(null);
  const [spHot, setSpHot] = useState(null);
  const spDrag = useRef(false);
  const spOne = sel.length === 1 && sel[0] !== rootId ? sel[0] : null;
  useEffect(() => {
    if (!spOne || !live || kind !== 'html' || spDrag.current)
      return void (spDrag.current || setSpBox(null));
    let on = true;
    ask({ type: 'spacing', id: spOne }).then(
      (r) => on && setSpBox(r?.spacing ? { id: spOne, ...r.spacing } : null),
    );
    return () => {
      on = false;
    };
    // (The page changes in place; `ver` says when.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spOne, ver, live, editBp, fw, kind]);
  /** A band's or a line's drag: `set(by, ev)` from how far it's gone, in the
      page's px, as one undo step. */
  function dragSpacing(e, key, axis, set) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const start = axis === 'x' ? e.clientX : e.clientY;
    const z = vRef.current.z;
    spDrag.current = true;
    setSpHot(key);
    listen(
      (ev) => set(((axis === 'x' ? ev.clientX : ev.clientY) - start) / z, ev),
      async () => {
        spDrag.current = false;
        setSpHot(null);
        const r = await ask({ type: 'spacing', id: selRef.current.at(-1) });
        setSpBox(
          r?.spacing ? { id: selRef.current.at(-1), ...r.spacing } : null,
        );
      },
    );
  }
  function dragPadding(e, b) {
    const from = b.value;
    dragSpacing(e, b.key, b.axis, (by, ev) => {
      const value = dragged(from, by * b.sign);
      styles(
        paddingChange(b.prop, value, { both: ev.shiftKey, all: ev.altKey }),
        { merge: true },
      );
      setSpBox((s) => (s ? { ...s, showing: { key: b.key, value } } : s));
    });
  }
  function dragGap(e, g) {
    const from = g.axis === 'x' ? spBox.gapX : spBox.gapY;
    dragSpacing(e, 'gap-' + g.prop, g.axis, (by) => {
      const value = dragged(from, by);
      styles({ [g.prop]: `${value}px` }, { merge: true });
      setSpBox((s) =>
        s ? { ...s, showing: { key: 'gap-' + g.prop, value } } : s,
      );
    });
  }
  function dragTrack(e, i) {
    const tracks = spBox.tracks;
    dragSpacing(e, 'track-' + i, 'x', (by) => {
      const list = resizedTracks(tracks, i, by);
      if (list) styles({ 'grid-template-columns': list }, { merge: true });
    });
  }
  /** Picture or video `a` in place of the layer it was dropped on, or at `place`. */
  async function putMedia(a, place, over) {
    const src = `facet:asset/${a.id}`;
    if (over) {
      const was = byId(doc.current, over.id);
      if (!was) return;
      const bound = was.getAttribute('data-fil-bind-src');
      commit([
        ...attrOps(
          [over.id],
          a.kind === 'video'
            ? { src }
            : { src, srcset: null, ...pictureAlt(a) },
        ),
        ...(bound ? attrOps([over.id], { 'data-fil-bind-src': null }) : []),
      ]);
      setSel([over.id]);
      if (bound)
        toast('This picture is the page’s own now, not the data’s.', {
          quiet: true,
        });
      return;
    }
    await atPlace(place, () => pickMedia(a, null, { add: true }));
  }
  function startPan(e) {
    const x0 = e.clientX,
      y0 = e.clientY,
      start = vRef.current;
    setDrag({ kind: 'pan' });
    listen(
      (ev) =>
        setView({
          ...start,
          x: start.x + ev.clientX - x0,
          y: start.y + ev.clientY - y0,
        }),
      () => setDrag(null),
    );
  }
  async function down(e) {
    // (A site's stage pans, and its frames open, while the page loads.)
    if (!rowsMode && (!d || status !== 'ready')) return;
    stage.current.focus({ preventScroll: true });
    if (e.button === 1 || space || tool === 'hand') {
      e.preventDefault();
      return startPan(e);
    }
    if (e.button !== 0 || play) return;
    // Another breakpoint of this page, or another page: edited there
    // (unless it's this frame's own handle, over a neighbour when zoomed
    // far out).
    const pl = e.target.closest('[data-pvl]');
    const own = e.target.closest(
      '[data-h], [data-rot], [data-fh], [data-fe], [data-flabel]',
    );
    const other = pl
      ? world?.frames.find((f) => f.key + '|' + f.bp === pl.dataset.pvl)
      : !own && rowsMode && (tool === 'select' || !d)
        ? otherFrame(e)
        : null;
    if (other) return void pickFrame(other, e);
    if (!d || status !== 'ready') return;
    const h = e.target.closest('[data-h]');
    // (On a layer too small on screen for its handles, a press inside it
    // moves it.)
    if (
      h &&
      !pressMoves(
        geoRef.current.rects[selRef.current.at(-1)],
        toFrame(e),
        h.dataset.h,
        vRef.current.z,
      )
    )
      return startResize(e, h.dataset.h);
    if (e.target.closest('[data-rot]')) return startRotate(e);
    // The frame's name selects it; its edges and handles resize it.
    if (e.target.closest('[data-flabel]')) return void selectFrame();
    const edge = e.target.closest('[data-fh], [data-fe]');
    if (edge) {
      selectFrame();
      return startFrameSize(e, edge.dataset.fh || edge.dataset.fe);
    }
    const p = toFrame(e);
    if (tool === 'pen') return penDown(e, p);
    if (tool !== 'select') return startDraw(e, p);
    // A click away from the points being edited lets them go.
    if (vecRef.current?.mode === 'points') setVec(null);
    if (!inFrame(p)) {
      if (!e.shiftKey) {
        setSel([]);
        if (three) select3(null);
        setFrameSel(false);
        setPartSel(null);
      }
      return startMarquee(e);
    }
    setFrameSel(false);
    setPartSel(null);
    // ⌘ held from the press: a marquee over the page's layers, as Figma's
    // (⌘ pressed during a drag still puts the layer inside).
    // A ⌘-click without a drag picks the deepest layer there (inside an
    // instance too), as Figma's deep select.
    if (e.metaKey && kind === 'html' && left !== 'scene') {
      const base = selRef.current.slice();
      if (!e.shiftKey) setSel([]);
      return startMarquee(e, track(e), async () => {
        const r = await ask({ type: 'hit', x: p[0], y: p[1] });
        const dd = doc.current;
        const id = (r?.ids || []).find(
          (x) => x !== rootId && byId(dd, x) && !isLocked(x),
        );
        if (!id) return setSel(e.shiftKey ? base : []);
        setSel(
          e.shiftKey
            ? base.includes(id)
              ? base.filter((x) => x !== id)
              : [...base, id]
            : [id],
        );
      });
    }
    const t = track(e);
    if (left === 'scene' && three) {
      const r = await ask({ type: 'pick3', x: p[0], y: p[1] });
      select3(r?.path ?? null);
      if (r?.path != null) startDrag3(t, r.path);
      return;
    }
    const r = await ask({ type: 'hit', x: p[0], y: p[1] });
    const id = pickHit(r?.ids);
    if (three?.sel != null) select3(null);
    if (!id) return setSel([]);
    // Only the page itself under the pointer (between its sections): a
    // drag is a marquee, a click selects the page.
    if (id === rootId && !e.shiftKey && !three) {
      setSel([]);
      return startMarquee(e, t, () => setSel([rootId]));
    }
    const cur = selRef.current;
    let next;
    if (e.shiftKey)
      next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    else next = cur.includes(id) ? cur : [id];
    setSel(next);
    if (!e.shiftKey && id !== rootId && next.includes(id)) startMove(t, next);
  }
  /** A picture from Assets: in the selected image's place, or added to the
      page at its own shape. */
  async function pickMedia(a, anchor, { add = false } = {}) {
    const src = `facet:asset/${a.id}`;
    const one = !add && sel.length === 1 && byId(doc.current, sel[0]);
    if (a.kind === 'video') return pickVideo(a, one, anchor);
    if (one?.localName === 'img')
      return commit(attrOps([sel[0]], { src, srcset: null, ...pictureAlt(a) }));
    const alt = String(pictureAlt(a).alt || '').replace(/[<>&"]/g, '');
    insertHtml(
      `<img src="${src}" alt="${alt}" style="display: block; width: 320px; max-width: 100%; height: auto; border-radius: 12px;">`,
      await placeInView(),
    );
  }
  /** A library video from Assets (media.js): in the selected video's
      place; with a frame selected, behind its content or added to the
      page, as picked from a menu by its tile (`anchor`); else added where
      you're looking, playing on its own. */
  async function pickVideo(a, one, anchor) {
    const dd = doc.current;
    if (a.size_bytes > VIDEO_HEAVY)
      toast(
        `${a.name || 'This video'} is ${Math.round(a.size_bytes / 1048576)} MB: a page with it takes a while to load.`,
        { quiet: true },
      );
    if (one?.localName === 'video')
      return commit(
        attrOps([one.getAttribute(ID)], { src: `facet:asset/${a.id}` }),
      );
    const holder =
      one &&
      one !== dd.root &&
      !instanceOf(one) &&
      infoOf(dd, one.getAttribute(ID))?.kind === 'frame'
        ? one
        : null;
    const add = async () => {
      const html = videoHtml(
        a.id,
        String(a.name || 'Video').replace(/\.[a-z0-9]+$/i, ''),
      );
      return insertHtml(html, await blockPlace(html));
    };
    if (!holder || !anchor) return add();
    openMenu(
      anchor,
      [
        {
          label: `Behind ${nameOf(holder)}’s content`,
          v: 'bg',
          icon: 'layers',
        },
        { label: 'Add to the page', v: 'add', icon: 'film' },
      ],
      (k) => (k === 'bg' ? videoBehind(holder, a) : add()),
    );
  }
  /** Library video `a` looping behind frame `holder`'s content, filling it
      (its background video swapped when it has one). */
  function videoBehind(holder, a) {
    const dd = doc.current;
    const id = holder.getAttribute(ID);
    const had = [...holder.children].find(
      (c) => c.matches('video[data-fil-bg]') && c.hasAttribute(ID),
    );
    if (had)
      return commit(
        attrOps([had.getAttribute(ID)], { src: `facet:asset/${a.id}` }),
      );
    const h = stamp(dd, bgVideoHtml(a.id));
    const vid = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    const first = [...holder.children].find((c) => c.hasAttribute(ID));
    const styles = Object.entries(bgHolder(holder.style.position)).map(
      ([p, v]) => ({ t: 'style', id, p, v }),
    );
    if (
      !commit([
        {
          t: 'insert',
          parent: id,
          before: first?.getAttribute(ID) || null,
          h,
          ws: indentOf(holder),
        },
        ...styles,
      ])
    )
      return;
    setSel([vid]);
    reveal(vid);
  }
  async function dbl(e) {
    if (!d || play || tool !== 'select') return;
    const p = toFrame(e);
    if (!inFrame(p) || left === 'scene') return;
    const r = await ask({ type: 'hit', x: p[0], y: p[1] });
    const id = pickHit(r?.ids);
    if (!id) return;
    if (startText(id)) return;
    const el = byId(doc.current, id);
    if (el?.localName === 'img')
      setPicker({
        cb: (src, a) =>
          commit(attrOps([id], { src, srcset: null, ...pictureAlt(a) })),
      });
  }

  // Moving: a positioned layer (or any SVG shape) follows the pointer with
  // snapping; a layer in the flow is dragged to a new place among its
  // siblings, or into another frame.
  async function startMove(t, ids) {
    const dd = doc.current;
    const id = ids.at(-1);
    const ctx = (await ask({ type: 'context', id }))?.ctx;
    // A click that let go without moving isn't a drag.
    if (
      !ctx ||
      (t.ended &&
        Math.hypot(t.ended.clientX - t.x0, t.ended.clientY - t.y0) < 3)
    )
      return;
    const svg = dd.kind === 'svg';
    const positional = svg || /^(absolute|fixed)$/.test(ctx.pos);
    const r0 = ctx.rect || geoRef.current.rects[id] || null;
    const x0 = t.x0,
      y0 = t.y0;
    let started = false,
      last = null,
      asking = false;
    const starts = new Map();
    for (const k of ids) {
      const el = byId(dd, k);
      if (!el) continue;
      if (svg)
        starts.set(k, { m: parseTransform(el.getAttribute('transform')) });
    }
    if (!svg && positional)
      for (const k of ids) {
        const c = k === id ? ctx : (await ask({ type: 'context', id: k }))?.ctx;
        if (c)
          starts.set(k, {
            left: parseFloat(c.left) || c.offLeft || 0,
            top: parseFloat(c.top) || c.offTop || 0,
          });
      }
    const ctm = ctx.ctm ? invert(ctx.ctm) : null;
    const opsAt = (dx, dy) => {
      const ops = [];
      for (const [k, s] of starts) {
        if (svg) {
          if (!ctm) continue;
          const [du, dv] = [
            ctm[0] * dx + ctm[2] * dy,
            ctm[1] * dx + ctm[3] * dy,
          ];
          ops.push(...svgMoveOps(k, byId(dd, k), s.m, du, dv));
        } else {
          ops.push({
            t: 'style',
            id: k,
            p: 'left',
            v: fmtNum(Math.round(s.left + dx), 0) + 'px',
          });
          ops.push({
            t: 'style',
            id: k,
            p: 'top',
            v: fmtNum(Math.round(s.top + dy), 0) + 'px',
          });
        }
      }
      return ops;
    };
    const cands = r0 ? snapTargets(ctx) : null;
    // A layer inside an instance has its main's place: it can't move.
    const fixedEl = positional
      ? null
      : ids
          .map((k) => byId(dd, k))
          .find((el) => {
            const i = el && instanceOf(el);
            return i && (i !== el || instanceOf(i.parentElement));
          });
    follow(
      t,
      (ev) => {
        const z = vRef.current.z;
        let dx = (ev.clientX - x0) / z,
          dy = (ev.clientY - y0) / z;
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3)
          return;
        started = true;
        if (positional) {
          if (ev.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
          let guides = [];
          if (r0 && cands && !ev.metaKey) {
            const s = snap(
              [r0[0] + dx, r0[1] + dy, r0[2], r0[3]],
              cands,
              SNAP / z,
              { x: true, y: true },
            );
            dx += s.dx;
            dy += s.dy;
            guides = s.guides;
          }
          last = { dx, dy };
          post({ type: 'ops', ops: opsAt(dx, dy) });
          setDrag({ kind: 'move', guides, ids });
          return;
        }
        // In the flow: where it would land (nowhere: not allowed).
        const p = toFrame(ev);
        setDrag((cur) => ({
          ...(cur || {}),
          kind: 'reorder',
          ids,
          ghost: r0 && [r0[0] + dx, r0[1] + dy, r0[2], r0[3]],
          ...(fixedEl ? { refused: true } : {}),
        }));
        if (asking || fixedEl) return;
        asking = true;
        ask({
          type: 'drop',
          x: p[0],
          y: p[1],
          ids,
          edge: 8 / z,
          nest: ev.metaKey,
        }).then((r) => {
          asking = false;
          last = r?.drop || null;
          setDrag((cur) =>
            cur
              ? {
                  ...cur,
                  drop: last,
                  host: last?.parent || null,
                  refused: !last,
                }
              : cur,
          );
        });
      },
      async (ev) => {
        if (!started) return setDrag(null);
        if (!positional) {
          setDrag(null);
          if (fixedEl) {
            const i = instanceOf(fixedEl);
            return void toast(
              `${compName(instanceOf(i.parentElement) || i)} is an instance: its layers can’t be moved. Detach it (⌥⌘B) to change them, or edit its main component.`,
              { bad: true },
            );
          }
          // Where it lands is where it was let go.
          const p = toFrame(ev);
          const r = await ask({
            type: 'drop',
            x: p[0],
            y: p[1],
            ids,
            edge: 8 / vRef.current.z,
            nest: ev.metaKey,
          });
          last = r?.drop || null;
        }
        setDrag(null);
        if (!last) return;
        if (positional) {
          const ops = opsAt(last.dx, last.dy);
          if (svg) return commit(ops);
          // A layer stretched by its left and right edges keeps its size.
          const now = r0 && geoRef.current.rects[id];
          if (
            now &&
            (Math.abs(now[2] - r0[2]) > 0.5 || Math.abs(now[3] - r0[3]) > 0.5)
          )
            ops.push(
              {
                t: 'style',
                id,
                p: 'width',
                v:
                  fmtNum(
                    r0[2] -
                      (ctx.bs === 'content-box' ? ctx.padX + ctx.borX : 0),
                    1,
                  ) + 'px',
              },
              {
                t: 'style',
                id,
                p: 'height',
                v:
                  fmtNum(
                    r0[3] -
                      (ctx.bs === 'content-box' ? ctx.padY + ctx.borY : 0),
                    1,
                  ) + 'px',
              },
            );
          finishStyles(ops);
          return;
        }
        const target = last;
        if (ev.altKey) {
          // ⌥ drags a copy.
          const made = [];
          const list = tops(ids);
          const copies = ownClasses(
            list.map((k) => unstamp(byId(dd, k).outerHTML)),
          );
          const at = fitPlace(target, tagOf(copies.htmls[0] || ''));
          const ops = copies.htmls.map((html) => {
            const h = stamp(dd, html);
            made.push(/data-fil-id="([^"]+)"/.exec(h)[1]);
            return {
              t: 'insert',
              parent: at.parent,
              before: at.before,
              h,
              ws: '',
            };
          });
          if (commit([...ops, ...copies.ops])) setSel(made);
          return;
        }
        const list = tops(ids).filter((k) => k !== target.before);
        const same = list.every((k) => {
          const el = byId(dd, k);
          let n = el.nextElementSibling;
          while (n && !n.hasAttribute(ID)) n = n.nextElementSibling;
          return (
            parentId(dd, k) === target.parent &&
            (n?.getAttribute(ID) || null) === target.before
          );
        });
        if (!same) moveTo(list, target.parent, target.before);
      },
    );
  }
  // Edges to snap to: the parent's and siblings' sides and middles.
  function snapTargets(ctx) {
    const rects = [ctx.parent, ...(ctx.sibs || [])].filter(Boolean);
    const xs = [],
      ys = [];
    for (const r of rects) {
      xs.push({ v: r[0], r }, { v: r[0] + r[2] / 2, r }, { v: r[0] + r[2], r });
      ys.push({ v: r[1], r }, { v: r[1] + r[3] / 2, r }, { v: r[1] + r[3], r });
    }
    // The guides and the layout grid's columns, while they show.
    if (kind === 'html') {
      const lines = snapLines({
        grid: showGrid ? gridAt(gridsOf(metaText(GRID_META)), editBp) : null,
        guides: showRulers ? guidesOf(metaText(GUIDES_META))[editBp] || [] : [],
        width: fw,
        height: fh,
      });
      xs.push(...lines.xs);
      ys.push(...lines.ys);
    }
    return { xs, ys };
  }
  /** What the page's meta `name` says (its fil:grid, fil:guides). */
  function metaText(name) {
    return (
      (kind === 'html' &&
        doc.current?.doc
          .querySelector(`meta[name="${name}"]`)
          ?.getAttribute('content')) ||
      ''
    );
  }
  /** The page's meta `name` set to `content` (taken out when it's empty),
      as one step. */
  function setMeta(name, content, o) {
    const dd = doc.current;
    if (!dd || kind !== 'html') return;
    const el = dd.doc.querySelector(`meta[name="${name}"]`);
    if (el?.getAttribute(ID)) {
      if ((el.getAttribute('content') || '') === content) return;
      return commit(
        content
          ? [{ t: 'attr', id: el.getAttribute(ID), n: 'content', v: content }]
          : [{ t: 'remove', id: el.getAttribute(ID) }],
        { merge: o?.merge && 'meta:' + name },
      );
    }
    const head = dd.doc.head?.getAttribute(ID);
    if (content && head)
      commit([
        {
          t: 'insert',
          parent: head,
          before: null,
          h: stamp(dd, `<meta name="${name}" content="${escAttr(content)}">`),
        },
      ]);
  }
  /** Breakpoint `editBp`'s layout grid set to `g`. */
  function setGrid(g, o) {
    setMeta(
      GRID_META,
      gridsMeta({
        ...gridsOf(metaText(GRID_META)),
        [editBp]: cleanGrid(g, editBp),
      }),
      o,
    );
    if (!showGrid) toggleGrid();
  }
  /** A drag out of a ruler for a new guide (`axis` 'x' down the page, 'y'
      across it), or of guide `index` to move it; dropped on a ruler, it's
      taken away. */
  function startGuide(e, axis, index = null) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const at = (ev) => {
      const q = toFrame(ev);
      return Math.round(axis === 'x' ? q[0] : q[1]);
    };
    const off = (ev) => {
      const r = stage.current.getBoundingClientRect();
      // (The rulers are drawn, so their code is here.)
      const { RULER } = rulers.now;
      return ev.clientX - r.left < RULER || ev.clientY - r.top < RULER;
    };
    setGuideDrag({ axis, at: at(e), index, out: index == null });
    listen(
      (ev) => setGuideDrag({ axis, at: at(ev), index, out: off(ev) }),
      (ev) => {
        setGuideDrag(null);
        const all = guidesOf(metaText(GUIDES_META));
        const list = [...(all[editBp] || [])];
        if (index != null) list.splice(index, 1);
        else if (off(ev)) return;
        if (!off(ev)) list.push({ axis, at: at(ev) });
        setMeta(GUIDES_META, guidesMeta({ ...all, [editBp]: list }));
      },
    );
  }
  /** How far to move rect `r` ([x, y, w, h]) to meet the nearest edge
      within `th`, and the guides to draw. `which` limits the edges. */
  function snap(r, cands, th, which) {
    const out = { dx: 0, dy: 0, guides: [] };
    const try1 = (mine, list, axis) => {
      let best = null;
      for (const m of mine)
        for (const c of list) {
          const dlt = c.v - m;
          if (
            Math.abs(dlt) <= th &&
            (!best || Math.abs(dlt) < Math.abs(best.d))
          )
            best = { d: dlt, c };
        }
      return best;
    };
    if (which.x) {
      const xs = which.xEdges || [r[0], r[0] + r[2] / 2, r[0] + r[2]];
      const b = try1(xs, cands.xs, 'x');
      if (b) {
        out.dx = b.d;
        out.guides.push({
          x: b.c.v,
          y1: Math.min(r[1], b.c.r[1]),
          y2: Math.max(r[1] + r[3], b.c.r[1] + b.c.r[3]),
        });
      }
    }
    if (which.y) {
      const ys = which.yEdges || [r[1], r[1] + r[3] / 2, r[1] + r[3]];
      const b = try1(ys, cands.ys, 'y');
      if (b) {
        out.dy = b.d;
        out.guides.push({
          y: b.c.v,
          x1: Math.min(r[0], b.c.r[0]),
          x2: Math.max(r[0] + r[2], b.c.r[0] + b.c.r[2]),
        });
      }
    }
    return out;
  }

  // Resizing from a handle: width and height (and the position, for a
  // positioned layer pulled from its left or top); ⇧ keeps the shape.
  async function startResize(e, h) {
    e.stopPropagation();
    const dd = doc.current;
    const id = selRef.current.at(-1);
    if (!id || !geo.rects[id]) return;
    // Followed from the press, so a click that lets go before the page
    // answers is known to be a click (and changes nothing), not a drag
    // that goes on until the next press.
    const t = track(e);
    const ctx = (await ask({ type: 'context', id }))?.ctx;
    // Its size now, as the page has it: never an empty or stale box.
    const r0 = ctx?.rect;
    if (
      !ctx ||
      !r0 ||
      !r0.every(Number.isFinite) ||
      (r0[2] <= 0 && r0[3] <= 0) ||
      selRef.current.at(-1) !== id
    )
      return;
    const svg = dd.kind === 'svg';
    const el = byId(dd, id);
    const positional = /^(absolute|fixed)$/.test(ctx.pos);
    const x0 = e.clientX,
      y0 = e.clientY;
    const cands = snapTargets(ctx);
    const m0 = svg ? parseTransform(el.getAttribute('transform')) : null;
    const bb = svg ? computed?.bbox : null;
    const pinv = svg && ctx.ctm ? invert(ctx.ctm) : null;
    const extraW = ctx.bs === 'content-box' ? ctx.padX + ctx.borX : 0;
    const extraH = ctx.bs === 'content-box' ? ctx.padY + ctx.borY : 0;
    let last = null;
    const rectAt = (ev) => {
      const z = vRef.current.z;
      const dx = (ev.clientX - x0) / z,
        dy = (ev.clientY - y0) / z;
      let [x, y, w, hh] = r0;
      if (h.includes('e')) w = r0[2] + dx;
      if (h.includes('s')) hh = r0[3] + dy;
      if (h.includes('w')) {
        w = r0[2] - dx;
        x = r0[0] + dx;
      }
      if (h.includes('n')) {
        hh = r0[3] - dy;
        y = r0[1] + dy;
      }
      // Snap the edges being pulled.
      if (!ev.metaKey) {
        const s = snap([x, y, w, hh], cands, SNAP / z, {
          x: /[ew]/.test(h),
          y: /[ns]/.test(h),
          xEdges: [h.includes('w') ? x : x + w],
          yEdges: [h.includes('n') ? y : y + hh],
        });
        if (h.includes('e')) w += s.dx;
        if (h.includes('w')) {
          x += s.dx;
          w -= s.dx;
        }
        if (h.includes('s')) hh += s.dy;
        if (h.includes('n')) {
          y += s.dy;
          hh -= s.dy;
        }
        setDrag({ kind: 'resize', guides: s.guides });
      }
      if (ev.shiftKey && r0[2] && r0[3]) {
        const k = r0[2] / r0[3];
        if (/^[ns]$/.test(h)) w = hh * k;
        else hh = w / k;
        if (h.includes('n')) y = r0[1] + r0[3] - hh;
        if (h.includes('w')) x = r0[0] + r0[2] - w;
      }
      return [x, y, Math.max(1, w), Math.max(1, hh)];
    };
    const opsFor = (r) => {
      if (svg) {
        if (!bb || !pinv) return [];
        const to = boxOf(pinv, { x: r[0], y: r[1], w: r[2], h: r[3] });
        return svgFitOps(
          id,
          el,
          { x: bb[0], y: bb[1], w: bb[2], h: bb[3] },
          m0,
          to,
        );
      }
      // Only the sides that moved: a corner pulled sideways sets the width
      // alone, and a layer's height stays its content's.
      const { w: ow, h: oh } = resizedAxes(r0, r);
      const ops = [];
      if (ow)
        ops.push({
          t: 'style',
          id,
          p: 'width',
          v: fmtNum(Math.round(r[2]) - extraW, 0) + 'px',
        });
      if (oh)
        ops.push({
          t: 'style',
          id,
          p: 'height',
          v: fmtNum(Math.round(r[3]) - extraH, 0) + 'px',
        });
      if (ow && positional && h.includes('w'))
        ops.push({
          t: 'style',
          id,
          p: 'left',
          v:
            fmtNum(Math.round((parseFloat(ctx.left) || 0) + r[0] - r0[0]), 0) +
            'px',
        });
      if (oh && positional && h.includes('n'))
        ops.push({
          t: 'style',
          id,
          p: 'top',
          v:
            fmtNum(Math.round((parseFloat(ctx.top) || 0) + r[1] - r0[1]), 0) +
            'px',
        });
      return ops;
    };
    // What the page showed while it was dragged, back as the file has it.
    const shownOps = (ops) =>
      ops.map((o) => ({
        ...o,
        v: byId(dd, o.id)?.style.getPropertyValue(o.p) || '',
      }));
    let shown = [];
    let started = false;
    follow(
      t,
      (ev) => {
        // A press that hasn't really moved (a click, a double-click on the
        // text it edits) changes nothing.
        if (!started && !movedFar(t, ev)) return;
        if (!started) setDrag({ kind: 'resize', guides: [] });
        started = true;
        last = rectAt(ev);
        const ops = opsFor(last);
        if (svg) return sendOps(ops);
        // A side let go back where it was: the page has it as the file does.
        const gone = shown.filter((o) => !ops.some((x) => x.p === o.p));
        post({ type: 'ops', ops: [...shownOps(gone), ...ops] });
        shown = ops;
      },
      (ev) => {
        if (!started || !movedFar(t, ev)) {
          if (started) {
            setDrag(null);
            if (svg) sendOps(svgUndoOps(opsFor(r0)));
            else if (shown.length) post({ type: 'ops', ops: shownOps(shown) });
          }
          return;
        }
        setDrag(null);
        if (!last) return;
        const ops = opsFor(last);
        if (svg) return ops.length ? commit(ops) : null;
        if (!ops.length) {
          if (shown.length) post({ type: 'ops', ops: shownOps(shown) });
          return;
        }
        finishStyles(ops);
      },
    );
  }
  /** SVG shapes shown at `ops` go back to what the file has. */
  function svgUndoOps(ops) {
    const dd = doc.current;
    return ops.map((o) =>
      o.t === 'attr'
        ? { ...o, v: byId(dd, o.id)?.getAttribute(o.n) ?? null }
        : o,
    );
  }
  async function startRotate(e) {
    e.stopPropagation();
    const dd = doc.current;
    const id = selRef.current.at(-1);
    const r0 = geo.rects[id];
    if (!id || !r0) return;
    const sr = stage.current.getBoundingClientRect();
    const cur = vRef.current;
    const cx = sr.left + cur.x + (r0[0] + r0[2] / 2) * cur.z,
      cy = sr.top + cur.y + (r0[1] + r0[3] / 2) * cur.z;
    const a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    const svg = dd.kind === 'svg';
    const el = byId(dd, id);
    const start = svg
      ? decompose(parseTransform(el.getAttribute('transform'))).rotate
      : parseFloat(infoOf(dd, id).inline.rotate || computed?.values?.rotate) ||
        0;
    let deg = start;
    setDrag({ kind: 'rotate' });
    listen(
      (ev) => {
        const a = Math.atan2(ev.clientY - cy, ev.clientX - cx);
        deg = start + ((a - a0) * 180) / Math.PI;
        if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
        deg = Math.round(deg * 10) / 10;
        if (svg) api.rotateTo(deg, { merge: true });
        else
          post({
            type: 'ops',
            ops: [{ t: 'style', id, p: 'rotate', v: fmtNum(deg, 1) + 'deg' }],
          });
      },
      () => {
        setDrag(null);
        if (!svg)
          finishStyles([
            {
              t: 'style',
              id,
              p: 'rotate',
              v: deg ? fmtNum(deg, 1) + 'deg' : '',
            },
          ]);
      },
    );
  }
  /** A frame of the site clicked: another breakpoint of this page is
      edited there (the frame moves, the selection stays, and what was
      clicked is selected once it's there); another page opens in the
      studio, the view staying where it is. */
  const pendingHit = useRef(null);
  function pickFrame(f, e) {
    flushEdit();
    const at = e && e.clientX != null ? toWorld(e) : null;
    const point = at && [at[0] - f.x, at[1] - f.y];
    setPvHover(null);
    if (f.key === me && f.bp === bp) return;
    if (f.key === me) {
      if (point) pendingHit.current = { x: point[0], y: point[1], bp: f.bp };
      setFrameSel(false);
      setPartSel(null);
      setCustom(null);
      setBp(f.bp);
      return;
    }
    studio?.open?.(f.key, { stay: true, bp: f.bp, at: point });
  }
  // What was clicked in the frame, selected once the frame is there.
  useEffect(() => {
    if (!live || asleep || !pendingHit.current || pendingHit.current.bp !== bp)
      return;
    const t = setTimeout(async () => {
      const ph = pendingHit.current;
      pendingHit.current = null;
      if (!ph || ph.bp !== bp) return;
      const r = await ask({ type: 'hit', x: ph.x, y: ph.y });
      const id = pickHit(r?.ids);
      if (id) setSel([id]);
    }, 160);
    return () => clearTimeout(t);
    // pickHit reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bp, live, asleep, ask]);
  /** The frame selected, as Figma selects a frame by its name. */
  function selectFrame() {
    if (kind !== 'html') return;
    flushEdit();
    setSel([]);
    if (three?.sel != null) select3(null);
    setPartSel(null);
    setFrameSel(true);
  }
  // Dragging the frame's edges or corners sets its width and height (the
  // breakpoint follows the width); a left or top edge moves on the stage,
  // as in Figma, while the opposite edge stays put. ⇧ keeps its shape, ⌥
  // resizes from the centre, and the width snaps to the breakpoints.
  function startFrameSize(e, handle) {
    e.stopPropagation();
    const x0 = e.clientX,
      y0 = e.clientY;
    const w0 = fw,
      h0 = fh;
    // Its height is the page's (fit content) until it's dragged.
    const h1 = custom?.h ?? null;
    const tall = /[ns]/.test(handle);
    // The zoom holds while the frame is resized, so its edge stays put
    // under the pointer.
    const v0 = vRef.current;
    setView(v0);
    setDrag({ kind: 'frame' });
    listen(
      (ev) => {
        const z = v0.z;
        const r = frameResize({
          w0,
          h0,
          handle,
          dx: (ev.clientX - x0) / z,
          dy: (ev.clientY - y0) / z,
          shift: ev.shiftKey,
          alt: ev.altKey,
          widths: ev.metaKey ? [] : BREAKPOINTS.map((b) => b.w),
          within: 6 / z,
        });
        setCustom({ w: r.w, h: !rowsMode || tall || ev.shiftKey ? r.h : h1 });
        setView({ ...v0, x: v0.x + r.ox * z, y: v0.y + r.oy * z });
      },
      () => setDrag(null),
    );
  }
  /** The frame set to `w` × `h` (typed in the inspector), its top left
      where it is. */
  function sizeFrame({ w = fw, h }) {
    const hh = h ?? (rowsMode ? (custom?.h ?? null) : fh);
    if (!Number.isFinite(w) || (hh != null && !Number.isFinite(hh))) return;
    setView(vRef.current);
    setCustom({
      w: Math.round(clamp(w, 240, 2560)),
      h: hh == null ? null : Math.round(clamp(hh, 240, 4000)),
    });
  }
  /** Its height the page's (fit content), or set by hand from what it is. */
  function setFit(on) {
    setView(vRef.current);
    if (on)
      setCustom(
        custom?.w != null && custom.w !== bpDef.w
          ? { w: custom.w, h: null }
          : null,
      );
    else setCustom({ w: fw, h: Math.round(clamp(fh, 240, 4000)) });
  }
  // A marquee from the stage: on a drawing, the shapes wholly inside it;
  // on a page, the layers it touches, as Figma picks them (the top-level
  // children of the deepest layer holding them all), lit up as it's
  // dragged. ⇧ adds them to what was selected.
  function startMarquee(e, t = track(e), onClick = null) {
    if (kind !== 'svg' && kind !== 'html') return;
    const sr = stage.current.getBoundingClientRect();
    const a = [e.clientX - sr.left, e.clientY - sr.top];
    const add = e.shiftKey ? selRef.current.slice() : [];
    let box = null,
      asking = false,
      again = false,
      found = [];
    const html = kind === 'html';
    // What the box (on the stage) holds on the page edited, as ids.
    const pickIn = async (b) => {
      const cur = vRef.current;
      const fr = clipBox(
        [
          (b[0] - cur.x) / cur.z,
          (b[1] - cur.y) / cur.z,
          b[2] / cur.z,
          b[3] / cur.z,
        ],
        [0, 0, fw, fh],
      );
      if (!fr) return { ids: [], rects: {} };
      const r = await ask({ type: 'marquee', box: fr });
      const dd = doc.current;
      if (!r || !dd) return { ids: [], rects: {} };
      const known = (r.ids || []).filter(
        (id) => id !== rootId && byId(dd, id) && !isLocked(id),
      );
      let ids = marqueePick(known, (id) =>
        id === rootId ? null : parentId(dd, id) || null,
      ).filter((id) => id !== rootId);
      // An instance is picked whole, as a click picks it.
      ids = [
        ...new Set(
          ids.map((id) => {
            const el = byId(dd, id);
            const inst = el && instanceOf(el);
            return inst && inst !== el ? inst.getAttribute(ID) : id;
          }),
        ),
      ];
      return { ids, rects: r.rects || {} };
    };
    const look = async () => {
      if (asking) return void (again = true);
      asking = true;
      const b = box;
      const got = b ? await pickIn(b) : { ids: [], rects: {} };
      asking = false;
      found = got.ids;
      setDrag((cur) =>
        cur?.kind === 'marquee'
          ? { ...cur, lit: got.ids.map((id) => got.rects[id]).filter(Boolean) }
          : cur,
      );
      if (again) {
        again = false;
        look();
      }
    };
    follow(
      t,
      (ev) => {
        const b = [ev.clientX - sr.left, ev.clientY - sr.top];
        if (!box && Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) return;
        box = [
          Math.min(a[0], b[0]),
          Math.min(a[1], b[1]),
          Math.abs(b[0] - a[0]),
          Math.abs(b[1] - a[1]),
        ];
        setDrag((cur) => ({
          kind: 'marquee',
          box,
          lit: cur?.kind === 'marquee' ? cur.lit : [],
        }));
        if (html) look();
      },
      async () => {
        setDrag(null);
        if (!box || Math.max(box[2], box[3]) < 4) return void onClick?.();
        if (html) {
          const got = await pickIn(box);
          found = got.ids;
          return setSel([...new Set([...add, ...found])]);
        }
        const cur = vRef.current;
        const fr = [
          (box[0] - cur.x) / cur.z,
          (box[1] - cur.y) / cur.z,
          box[2] / cur.z,
          box[3] / cur.z,
        ];
        // Shapes of the drawing wholly inside the box.
        const kids = tree.kids.map((k) => k.id);
        const got = (await ask({ type: 'rectsOf', ids: kids }))?.rects || {};
        const inside = kids.filter((k) => {
          const r = got[k];
          return (
            r &&
            r[0] >= fr[0] &&
            r[1] >= fr[1] &&
            r[0] + r[2] <= fr[0] + fr[2] &&
            r[1] + r[3] <= fr[1] + fr[3]
          );
        });
        setSel([...new Set([...add, ...inside.filter((k) => !isLocked(k))])]);
      },
    );
  }
  const geoRef = useRef(geo);
  geoRef.current = geo;
  // Drawing with a tool: drag out the box (or click for a default size).
  async function startDraw(e, p0) {
    const dd = doc.current;
    const which = tool;
    const sr = stage.current.getBoundingClientRect();
    const a = [e.clientX - sr.left, e.clientY - sr.top];
    let box = null,
      flip = {};
    listen(
      (ev) => {
        const b = [ev.clientX - sr.left, ev.clientY - sr.top];
        flip = { flipX: b[0] < a[0], flipY: b[1] < a[1] };
        let w = Math.abs(b[0] - a[0]),
          h = Math.abs(b[1] - a[1]);
        if (ev.shiftKey) w = h = Math.max(w, h);
        box = [
          b[0] < a[0] ? a[0] - w : a[0],
          b[1] < a[1] ? a[1] - h : a[1],
          w,
          h,
        ];
        setDrag({ kind: 'draw', box });
      },
      async () => {
        setDrag(null);
        setTool('select');
        const cur = vRef.current;
        const fb =
          box && box[2] > 4
            ? [
                (box[0] - cur.x) / cur.z,
                (box[1] - cur.y) / cur.z,
                box[2] / cur.z,
                box[3] / cur.z,
              ]
            : null;
        if (dd.kind === 'svg') {
          const item = SVG_ITEMS.find((i) => i.key === which);
          if (!item) return;
          const rc = (await ask({ type: 'context', id: rootId }))?.ctx;
          const m = rc?.self ? invert(rc.self) : null;
          const f = fb || [p0[0] - 60, p0[1] - 60, 120, 120];
          const b = m
            ? boxOf(m, { x: f[0], y: f[1], w: f[2], h: f[3] })
            : { x: f[0], y: f[1], w: f[2], h: f[3] };
          const r = (n) => Math.round(n);
          const sid = selRef.current.at(-1);
          const into = sid && byId(dd, sid)?.localName === 'g' ? sid : rootId;
          insertHtml(
            item.make({ x: r(b.x), y: r(b.y), w: r(b.w), h: r(b.h) }),
            { parent: into, before: null },
            { edit: false },
          );
          return;
        }
        // On a page: into the frame under where the drawing started.
        const at = (
          await ask({ type: 'drop', x: p0[0], y: p0[1], ids: [], edge: 0 })
        )?.drop;
        const place = at
          ? { parent: at.parent, before: at.before }
          : { parent: rootId, before: null };
        const size = fb
          ? `width: ${Math.round(fb[2])}px; height: ${Math.round(fb[3])}px;`
          : '';
        if (PAGE_SHAPES[which])
          insertHtml(
            pageShape(
              which,
              fb
                ? { w: fb[2], h: fb[3] }
                : { w: 120, h: which === 'line' ? 1 : 120 },
              flip,
            ),
            place,
          );
        else if (which === 'frame')
          insertHtml(
            `<div style="${size || 'width: 240px; height: 160px;'} ${BOX}"></div>`,
            place,
          );
        else if (which === 'image')
          insertHtml(
            `<img src="facet:slot" alt="" style="display: block; ${size || 'width: 320px; aspect-ratio: 4 / 3;'} max-width: 100%; object-fit: cover; border-radius: 12px;">`,
            place,
          );
        else if (which === 'text')
          insertHtml(
            `<p${fb ? ` style="width: ${Math.round(fb[2])}px;"` : ''}>Write something here.</p>`,
            place,
            { edit: true },
          );
      },
    );
  }
  /* ---------- the pen, Edit points and combining shapes ---------- */

  /** A press with the pen at page point `p`: a point (pulled into a curve
      by dragging); on its first point, or a double-click, the path ends. */
  function penDown(e, p) {
    const cur =
      vecRef.current?.mode === 'pen'
        ? vecRef.current
        : { mode: 'pen', nodes: [] };
    const z = vRef.current.z;
    if (
      cur.nodes.length > 1 &&
      Math.hypot(p[0] - cur.nodes[0].p[0], p[1] - cur.nodes[0].p[1]) * z < 8
    )
      return void finishPen({ ...cur, closed: true });
    if (e.detail > 1 && cur.nodes.length > 1) return void finishPen(cur);
    const k = cur.nodes.length;
    setVec({
      ...cur,
      nodes: [...cur.nodes, { p, i: null, o: null }],
      hover: p,
    });
    listen(
      (ev) => {
        const q = toFrame(ev);
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) * vRef.current.z < 3) return;
        // Its handles: out to the pointer, in opposite it.
        setVec((c) =>
          c?.mode === 'pen'
            ? {
                ...c,
                hover: q,
                nodes: c.nodes.map((n, j) =>
                  j === k
                    ? { p, o: q, i: [2 * p[0] - q[0], 2 * p[1] - q[1]] }
                    : n,
                ),
              }
            : c,
        );
      },
      () => {},
    );
  }
  /** The pen's path (`cur`) put in: in an SVG, a path of its own; on a page,
      an SVG as big as it, in the frame under where it began. */
  async function finishPen(cur) {
    setVec(null);
    setTool('select');
    const nodes = (cur?.nodes || []).filter(
      (n, k, all) =>
        !k ||
        Math.hypot(n.p[0] - all[k - 1].p[0], n.p[1] - all[k - 1].p[1]) > 0.5,
    );
    if (nodes.length < 2) return;
    const { mapNodes, nodesBox, nodesPath } = await pathTools.load();
    const dd = doc.current;
    const subs = [{ nodes, closed: !!cur.closed }];
    const look =
      'fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    if (dd.kind === 'svg') {
      const rc = (await ask({ type: 'context', id: rootId }))?.ctx;
      const m = rc?.self ? invert(rc.self) : null;
      const d = nodesPath(
        m ? mapNodes(subs, (q) => point(m, q[0], q[1])) : subs,
      );
      insertHtml(
        `<path d="${d}" ${look} stroke="#222222"/>`,
        { parent: rootId, before: null },
        { edit: false },
      );
      return;
    }
    const [x, y, w, h] = nodesBox(subs);
    const W = Math.max(1, Math.ceil(w)),
      H = Math.max(1, Math.ceil(h));
    const d = nodesPath(mapNodes(subs, (q) => [q[0] - x, q[1] - y]));
    const at = (
      await ask({
        type: 'drop',
        x: nodes[0].p[0],
        y: nodes[0].p[1],
        ids: [],
        edge: 0,
      })
    )?.drop;
    insertHtml(
      `<svg data-name="Path" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${look} stroke="currentColor" style="display: block; overflow: visible;"><path d="${d}"/></svg>`,
      at
        ? { parent: at.parent, before: at.before }
        : { parent: rootId, before: null },
    );
  }
  /** Edit points on SVG shape `id` (a path, or a shape made one first):
      its anchors and handles on the stage, to drag. */
  async function editPoints(id) {
    const dd = doc.current;
    const el = id && byId(dd, id);
    const tag = el?.localName;
    if (!el || el.namespaceURI !== 'http://www.w3.org/2000/svg' || !GEOM[tag])
      return toast('Select a path or a shape to edit its points.', {
        quiet: true,
      });
    const { nodesPath, shapeNodes } = await pathTools.load();
    const ctx = (await ask({ type: 'context', id }))?.ctx;
    const subs = shapeNodes(
      tag,
      (n) => parseFloat(el.getAttribute(n)) || 0,
      (n) => el.getAttribute(n),
    );
    if (!ctx?.self || !subs?.length)
      return toast('This shape has no points to edit.', { quiet: true });
    let pid = id;
    if (tag !== 'path') {
      // A shape becomes a path with its look, as in Figma.
      const keep = [...el.attributes]
        .filter((a) => a.name !== ID && !GEOM[tag].includes(a.name))
        .map((a) => ` ${a.name}="${escAttr(a.value)}"`)
        .join('');
      const h = stamp(dd, `<path${keep} d="${nodesPath(subs)}"/>`);
      pid = /data-fil-id="([^"]+)"/.exec(h)?.[1];
      if (
        !commit([
          { t: 'insert', parent: parentId(dd, id), before: id, h },
          { t: 'remove', id },
        ])
      )
        return;
    }
    setSel([pid]);
    setVec({ mode: 'points', id: pid, subs, m: ctx.self, sel: null, n: 0 });
  }
  /** A drag of an anchor (`which` 'p') or a handle ('i' or 'o') of node
      `ni` of subpath `si`, reshaping the path as one step. A handle keeps
      its partner opposite it while they were in line (⌥ lets it go). */
  function startPointDrag(e, si, ni, which) {
    e.stopPropagation();
    e.preventDefault();
    const v0 = vecRef.current;
    if (v0?.mode !== 'points') return;
    // (Here since Edit points began.)
    const { nodesPath } = pathTools.now;
    const inv = invert(v0.m);
    const toUser = (ev) => {
      const q = toFrame(ev);
      return point(inv, q[0], q[1]);
    };
    const n0 = v0.subs[si].nodes[ni];
    const g = toUser(e);
    const step = 'pts:' + v0.id + ':' + (v0.n + 1);
    const smooth = (a, b) => {
      if (!a || !b) return false;
      const u = [a[0] - n0.p[0], a[1] - n0.p[1]],
        w = [b[0] - n0.p[0], b[1] - n0.p[1]];
      const la = Math.hypot(...u),
        lb = Math.hypot(...w);
      return (
        la > 0 &&
        lb > 0 &&
        Math.abs(u[0] * w[1] - u[1] * w[0]) / (la * lb) < 0.02 &&
        u[0] * w[0] + u[1] * w[1] < 0
      );
    };
    const paired = smooth(n0.i, n0.o);
    let moved = false;
    setVec({ ...v0, sel: [si, ni], n: v0.n + 1 });
    listen(
      (ev) => {
        const q = toUser(ev);
        const dx = q[0] - g[0],
          dy = q[1] - g[1];
        if (
          !moved &&
          Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 2
        )
          return;
        moved = true;
        const by = (h) => h && [h[0] + dx, h[1] + dy];
        let node;
        if (which === 'p') node = { p: by(n0.p), i: by(n0.i), o: by(n0.o) };
        else {
          const moving = by(n0[which]);
          const other = which === 'i' ? 'o' : 'i';
          let partner = n0[other];
          if (paired && partner && !ev.altKey) {
            const len = Math.hypot(partner[0] - n0.p[0], partner[1] - n0.p[1]);
            const ux = n0.p[0] - moving[0],
              uy = n0.p[1] - moving[1];
            const l = Math.hypot(ux, uy) || 1;
            partner = [n0.p[0] + (ux / l) * len, n0.p[1] + (uy / l) * len];
          }
          node = { p: n0.p, [which]: moving, [other]: partner };
        }
        const subs = vecRef.current.subs.map((s, a) =>
          a !== si
            ? s
            : { ...s, nodes: s.nodes.map((x, b) => (b === ni ? node : x)) },
        );
        setVec((c) => (c?.mode === 'points' ? { ...c, subs } : c));
        commit([{ t: 'attr', id: v0.id, n: 'd', v: nodesPath(subs) }], {
          merge: step,
        });
      },
      () => {},
    );
  }
  /** The selected point taken out of the path being edited (a subpath
      keeps two, or three when it's closed). */
  function deletePoint(cur) {
    const [si, ni] = cur.sel;
    const s = cur.subs[si];
    if (s.nodes.length <= (s.closed ? 3 : 2))
      return toast('A path needs more points than that.', { quiet: true });
    const subs = cur.subs.map((x, a) =>
      a !== si ? x : { ...x, nodes: x.nodes.filter((_, b) => b !== ni) },
    );
    if (
      commit([
        { t: 'attr', id: cur.id, n: 'd', v: pathTools.now.nodesPath(subs) },
      ])
    )
      setVec({ ...cur, subs, sel: null });
  }
  /** The selected shapes combined by `op` (pathBoolean.js) into one path,
      in the bottom one's place with its look. */
  async function combineShapes(op) {
    const dd = doc.current;
    const ids = tops().filter((id) => {
      const el = byId(dd, id);
      return (
        el?.namespaceURI === 'http://www.w3.org/2000/svg' && GEOM[el.localName]
      );
    });
    if (ids.length < 2)
      return toast('Select two or more shapes to combine them.', {
        quiet: true,
      });
    const { flatten, mapNodes, shapeNodes, nodesPath } = await pathTools.load();
    const first = byId(dd, ids[0]);
    const shapes = [];
    let toParent = null;
    for (const id of ids) {
      const el = byId(dd, id);
      const ctx = (await ask({ type: 'context', id }))?.ctx;
      const subs =
        ctx?.self &&
        shapeNodes(
          el.localName,
          (n) => parseFloat(el.getAttribute(n)) || 0,
          (n) => el.getAttribute(n),
        );
      if (!subs?.length) continue;
      if (id === ids[0]) toParent = ctx.ctm ? invert(ctx.ctm) : null;
      const rule =
        el.getAttribute('fill-rule') || el.style?.getPropertyValue('fill-rule');
      shapes.push({
        subs: mapNodes(subs, (q) => point(ctx.self, q[0], q[1])),
        evenOdd: rule === 'evenodd',
      });
    }
    if (shapes.length < 2 || !toParent)
      return toast('Those shapes couldn’t be combined.', { quiet: true });
    const local = (q) => point(toParent, q[0], q[1]);
    let d;
    try {
      if (
        shapes.some(({ subs }) =>
          subs.some((s) => s.nodes.some((n) => n.i || n.o)),
        )
      ) {
        const { combineCurves } = await import('./curveBoolean.js');
        d = nodesPath(mapNodes(combineCurves(op, shapes), local));
      } else {
        const polys = combine(
          await loadClipper(),
          op,
          shapes.map(({ subs, evenOdd }) => ({
            polys: flatten(subs, 1).map((x) => x.pts),
            evenOdd,
          })),
        );
        d = polysPath(polys.map((pl) => pl.map(local)));
      }
    } catch {
      return toast('Those shapes couldn’t be combined.', { quiet: true });
    }
    if (!d)
      return toast(
        op === 'intersect'
          ? 'Those shapes don’t overlap.'
          : 'Nothing is left of those shapes.',
        { quiet: true },
      );
    // The bottom shape's look; the result's in its parent's units.
    const keep = [...first.attributes]
      .filter(
        (a) =>
          a.name !== ID &&
          a.name !== 'transform' &&
          a.name !== 'data-name' &&
          !GEOM[first.localName].includes(a.name),
      )
      .map((a) => ` ${a.name}="${escAttr(a.value)}"`)
      .join('');
    const name = BOOLEANS.find(([k]) => k === op)?.[1] || 'Shape';
    const h = stamp(dd, `<path data-name="${name}"${keep} d="${d}"/>`);
    const nid = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    if (
      commit([
        { t: 'insert', parent: parentId(dd, ids[0]), before: ids[0], h },
        ...ids.map((id) => ({ t: 'remove', id })),
      ])
    )
      setSel([nid]);
  }
  async function startDrag3(t, path) {
    const r = await ask({ type: 'props3', path });
    const was = r?.props?.position;
    if (!was) return;
    let moved = false,
      last = null,
      pending = Promise.resolve();
    follow(
      t,
      (ev) => {
        const z = vRef.current.z;
        if (!moved && Math.hypot(ev.clientX - t.x0, ev.clientY - t.y0) < 3)
          return;
        const start = !moved;
        moved = true;
        pending = ask({
          type: 'drag3',
          path,
          dx: (ev.clientX - t.x0) / z,
          dy: (ev.clientY - t.y0) / z,
          start,
          upright: ev.shiftKey,
        }).then((rr) => (last = rr?.pos || last));
      },
      async () => {
        if (!moved) return;
        await pending;
        if (!last) return;
        const type = r.props.type;
        commit(
          ['x', 'y', 'z'].map((a, i) => ({
            t: 'three',
            path,
            p: 'position.' + a,
            v: Math.round(last[i] * 1000) / 1000,
            was: was[i],
            type,
          })),
        );
        refresh3();
      },
    );
  }

  // The Mac sidebar can point at an explicitly attached layer. It receives
  // a name for other objects and can only replace an unchanged plain text.
  useEffect(() => {
    if (!active || asleep || status !== 'ready' || !window.filMacLanguage) return;
    const onText = ({ detail }) => {
      if (lockedRef.current || !doc.current || !detail) return;
      const { original, reveal: jump, replacement } = detail;
      if (!jump && selRef.current.length !== 1) return;
      const id = jump ? original?.id : selRef.current[0];
      if (!id) return;
      const el = byId(doc.current, id);
      if (!el) return;
      const plain = !el.childElementCount && (el.localName === 'text' || isText(el)) &&
        el.textContent?.trim() && el.textContent.length <= 4096;
      const name = (el.getAttribute('data-name') || el.getAttribute('aria-label') ||
        el.localName).slice(0, 160);
      const text = plain ? el.textContent : name;
      const kind = plain ? 'text' : 'object';
      if (!jump && replacement == null) {
        detail.result = { text, id, key: me, kind, name };
        return;
      }
      if (original?.id !== id || original.key !== me || original.text !== text ||
          original.kind !== kind || original.name !== name) return;
      if (jump && replacement == null) {
        setSel([id]);
        reveal(id);
        detail.result = { ok: 'yes' };
        return;
      }
      if (jump || !plain || typeof replacement !== 'string' || !replacement.trim() ||
          replacement.length > 4096 || /[\r\n]/.test(replacement)) return;
      if (commit([{ t: 'html', id, h: esc(replacement) }]) !== false)
        detail.result = { ok: 'yes' };
    };
    window.addEventListener('fil:subscription-text', onText);
    return () => window.removeEventListener('fil:subscription-text',onText);
  });
  /* ---------- wheel: scroll the page, pan or zoom ---------- */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    // A trackpad can send several deltas between paints. Compose every
    // input against the pending view and publish only once per frame.
    let pending = null, frameId = 0, endGesture;
    const queue = (target) => {
      if (originalW && rowsMode) {
        el.classList.add('is-navigating');
        clearTimeout(endGesture);
        endGesture = setTimeout(() => el.classList.remove('is-navigating'), 140);
      }
      pending = target;
      if (!frameId) frameId = requestAnimationFrame(() => {
        frameId = 0;
        const next = pending;
        pending = null;
        vRef.current = next;
        setView(next);
      });
    };
    const wheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const cur = pending || vRef.current;
      if (e.ctrlKey || e.metaKey) {
        // (A mouse wheel's notch is a big step: at most a quarter more or
        // less each, so the zoom never jumps.)
        const z = clamp(cur.z * Math.exp(clamp(-e.deltaY * 0.01, -0.22, 0.22)),
          rowsMode ? MIN_ZS : MIN_Z, MAX_Z);
        const x = e.clientX - r.left, y = e.clientY - r.top;
        queue({ z, x: x - (x - cur.x) * z / cur.z, y: y - (y - cur.y) * z / cur.z });
        return;
      }
      const p = [
        (e.clientX - r.left - cur.x) / cur.z,
        (e.clientY - r.top - cur.y) / cur.z,
      ];
      // A frame as tall as its page has nothing to scroll: the stage pans.
      if (
        kind === 'html' &&
        !space &&
        !fitting &&
        p[0] >= 0 &&
        p[1] >= 0 &&
        p[0] <= fw &&
        p[1] <= fh
      ) {
        post({
          type: 'wheel',
          x: p[0],
          y: p[1],
          dx: e.deltaX / cur.z,
          dy: e.deltaY / cur.z,
        });
        return;
      }
      queue({ ...cur, x: cur.x - e.deltaX, y: cur.y - e.deltaY });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', wheel);
      cancelAnimationFrame(frameId);
      clearTimeout(endGesture);
      el.classList.remove('is-navigating');
    };
    // setView uses stable stage/slot refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, fw, fh, space, post, status, fitting, rowsMode, asleep, active, originalW]);

  /* ---------- keys ---------- */
  const keys = useRef(null);
  keys.current = (e) => {
    if (
      !active ||
      status !== 'ready' ||
      picker ||
      pictureEdit ||
      htmlEdit ||
      askClose
    )
      return;
    // Playing: Esc goes back to the stage, and the page has the keys.
    if (play) {
      if (e.key === 'Escape' && !document.querySelector('.menu.on')) {
        e.preventDefault();
        e.stopPropagation();
        setPlay(null);
      }
      return;
    }
    // The agent's question takes its own keys (Enter, Esc).
    if (e.target.closest?.('.dz-approve')) return;
    // The agent is editing the page, or asking to: nothing else edits it.
    if (lockedRef.current) return;
    // Looking at an earlier version: Esc goes back, nothing else edits.
    if (viewing) {
      if (
        e.key === 'Escape' &&
        !document.querySelector('.menu.on') &&
        !e.target.closest?.('input,textarea')
      ) {
        e.preventDefault();
        if (sideBySide) setSideBySide(false);
        else setViewing(null);
      }
      return;
    }
    // A menu or the colour picker takes its own keys (Esc closes it).
    if (document.querySelector('.menu.on, .dz-pop, .fz-pop')) return;
    const typing = e.target.closest?.(
      'input,textarea,select,[contenteditable]',
    );
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (e.key === 'Alt') setAlt(true);
    if (mod && k === 's') {
      e.preventDefault();
      // Now, as a version of its own.
      if (!dirty)
        return void toast('Saved: every change saves as you go.', {
          quiet: true,
        });
      return void autosave.flush({ force: true, manual: true });
    }
    if (mod && k === 'f' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      return void openFind();
    }
    if (typing) return;
    // The page before or after, as listed in Pages.
    if ((e.key === 'PageDown' || e.key === 'PageUp') && studio) {
      e.preventDefault();
      const ready = studio.list.filter((p) => p.ready);
      const i = ready.findIndex((p) => p.key === studio.current);
      const next =
        ready[
          (i + (e.key === 'PageDown' ? 1 : -1) + ready.length) % ready.length
        ];
      if (next && next.key !== studio.current) studio.open(next.key);
      return;
    }
    // A focused button in the inspector keeps Enter, Space and Tab, so it
    // works from the keyboard.
    if (
      /^(Enter| |Tab)$/.test(e.key) &&
      e.target.closest?.(
        '.dz-right, .dz-tabs, .dz-subtabs, .dz-assets, .dz-pages, .dz-fbar',
      ) &&
      e.target.closest('button,[role=tab],a[href],[tabindex]')
    )
      return;
    if (e.key === ' ' && !e.repeat) {
      setSpace(true);
      e.preventDefault();
      return;
    }
    const done = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    const dd = doc.current;
    const cur = selRef.current;
    // The pen and Edit points take Enter, Esc and Delete first; undo leaves
    // the points (they'd be stale).
    const vv = vecRef.current;
    if (vv?.mode === 'pen') {
      if (e.key === 'Enter' || e.key === 'Escape')
        return (done(), finishPen(vv));
      if (e.key === 'Delete' || e.key === 'Backspace')
        return (done(), setVec({ ...vv, nodes: vv.nodes.slice(0, -1) }));
    }
    if (vv?.mode === 'points') {
      if (e.key === 'Enter' || e.key === 'Escape')
        return (done(), setVec(null));
      if ((e.key === 'Delete' || e.key === 'Backspace') && vv.sel)
        return (done(), deletePoint(vv));
      if (mod && (k === 'z' || k === 'y')) setVec(null);
    }
    if (e.key === 'Escape') {
      done();
      if (tool !== 'select') return setTool('select');
      if (play) return setPlay(null);
      if (three?.sel != null) return select3(null);
      if (frameSel || partSel) {
        setFrameSel(false);
        return setPartSel(null);
      }
      // Nothing to let go of: Esc never closes the file (as in Figma and
      // Framer); the ✕ does.
      if (!cur.length) return;
      const p = parentId(dd, cur.at(-1));
      return setSel(p && p !== rootId ? [p] : []);
    }
    if (mod && k === 'z') return (done(), e.shiftKey ? redo() : undo());
    if (mod && k === 'y') return (done(), redo());
    if (mod && k === 'd') return (done(), duplicate());
    if (mod && k === 'c' && e.altKey) return (done(), copyStyle());
    if (mod && k === 'v' && e.altKey) return (done(), pasteStyle());
    if (mod && k === 'c') return (done(), copy(false));
    if (mod && k === 'x') return (done(), copy(true));
    // ⌃G (on a Mac) shows the layout grid, as in Figma.
    if (
      e.ctrlKey &&
      !e.metaKey &&
      k === 'g' &&
      dd.kind === 'html' &&
      /Mac/i.test(navigator.platform)
    )
      return (done(), toggleGrid());
    if (mod && k === 'g') return (done(), e.shiftKey ? unwrap() : wrap());
    if (mod && e.altKey && e.code === 'KeyK')
      return (done(), createComponent());
    if (mod && e.altKey && e.code === 'KeyB') return (done(), detachInstance());
    if (mod && k === 'h' && e.shiftKey) return (done(), toggleHidden());
    if (mod && k === 'l' && e.shiftKey) return (done(), toggleLock());
    if (mod && e.key === ']') return (done(), reorder(1));
    if (mod && e.key === '[') return (done(), reorder(-1));
    if (mod && k === 'a') return (done(), selectAll());
    if (mod && e.key === '0')
      return (done(), setView({ ...vRef.current, ...centerAt(1) }));
    if (mod && (e.key === '=' || e.key === '+'))
      return (done(), zoomAt(vRef.current.z * 1.25));
    if (mod && e.key === '-') return (done(), zoomAt(vRef.current.z / 1.25));
    if (e.shiftKey && e.code === 'Digit1')
      return (done(), rowsMode ? animateCam(fitAll()) : setView(null));
    if (e.shiftKey && e.code === 'Digit2') return (done(), zoomToSel());
    if (mod) return;
    if (e.key === '?') return (done(), setKeyList(true));
    if (e.key === 'Delete' || e.key === 'Backspace') return (done(), remove());
    if (e.key === 'Enter') {
      done();
      const id = cur.at(-1);
      // A part of the site selected beside the page: open it.
      if (!id && partSel)
        return openPart(placedRef.current.find((p) => p.key === partSel));
      if (!id) return;
      if (e.shiftKey) {
        const p = parentId(dd, id);
        return setSel(p ? [p] : []);
      }
      if (startText(id)) return;
      // A path or a shape: its points, to edit.
      const sel1 = byId(dd, id);
      if (
        sel1?.namespaceURI === 'http://www.w3.org/2000/svg' &&
        GEOM[sel1.localName]
      )
        return void editPoints(id);
      const kid = [...byId(dd, id).children].find((c) => c.hasAttribute(ID));
      if (kid) setSel([kid.getAttribute(ID)]);
      return;
    }
    if (e.key === 'Tab' && cur.length) {
      done();
      const el = byId(dd, cur.at(-1));
      let s = e.shiftKey ? el.previousElementSibling : el.nextElementSibling;
      while (s && (!s.hasAttribute(ID) || /^(script|style)$/.test(s.localName)))
        s = e.shiftKey ? s.previousElementSibling : s.nextElementSibling;
      if (s) setSel([s.getAttribute(ID)]);
      return;
    }
    if (e.key.startsWith('Arrow') && cur.length) {
      done();
      return nudge(e.key, e.shiftKey ? 10 : 1);
    }
    const tools =
      dd.kind === 'svg'
        ? {
            v: 'select',
            h: 'hand',
            r: 'rect',
            o: 'ellipse',
            l: 'line',
            p: 'pen',
            t: 'text',
          }
        : {
            v: 'select',
            h: 'hand',
            f: 'frame',
            r: 'rect',
            o: 'ellipse',
            l: 'line',
            t: 'text',
            i: 'image',
          };
    if (e.shiftKey && k === 'r' && dd.kind === 'html')
      return (done(), toggleRulers());
    if (e.shiftKey && k === 't' && dd.kind === 'html')
      return (done(), setTimeline((on) => !on));
    if (tools[k]) return (done(), setTool(tools[k]));
    if (k === 'p' && dd.kind === 'html') return (done(), togglePlay());
  };
  const keyUp = useRef(null);
  keyUp.current = (e) => {
    if (e.key === 'Alt') setAlt(false);
    if (e.key === ' ') setSpace(false);
  };
  // ⇧⌘V: the clipboard's words alone, without another page's look.
  const plainPaste = useRef(false);
  useEffect(() => {
    const kd = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyV')
        plainPaste.current = e.shiftKey;
      // The motion timeline keeps its arrows, Space, Enter and Esc.
      if (
        /^(Arrow|Escape$| $|Enter$|Tab$)/.test(e.key) &&
        e.target.closest?.('.dz-tl')
      )
        return;
      keys.current(e);
    };
    const ku = (e) => keyUp.current(e);
    const pasted = (e) => {
      if (
        !active ||
        status !== 'ready' ||
        e.target.closest?.('input,textarea,[contenteditable]')
      )
        return;
      e.preventDefault();
      const dt = e.clipboardData;
      const text = dt?.getData('text/plain') || '';
      const html = dt?.getData('text/html') || '';
      const plain = plainPaste.current;
      plainPaste.current = false;
      // Layers copied from Figma (figmaClip.js, figmaPaste.js).
      if (html && !plain && isFigmaHtml(html)) return pasteFigma(html);
      // Another page's HTML (not a layer copied here, nor markup from a
      // code editor, which pastes as it's written).
      if (
        html &&
        !plain &&
        doc.current?.kind === 'html' &&
        !(clip.current && text === clip.current.html) &&
        !sourceCopy(html, text)
      )
        return pasteWeb(html, text);
      paste(text);
    };
    const blur = () => {
      setAlt(false);
      setSpace(false);
    };
    document.addEventListener('keydown', kd, true);
    document.addEventListener('keyup', ku, true);
    document.addEventListener('paste', pasted);
    addEventListener('blur', blur);
    return () => {
      document.removeEventListener('keydown', kd, true);
      document.removeEventListener('keyup', ku, true);
      document.removeEventListener('paste', pasted);
      removeEventListener('blur', blur);
    };
    // paste reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, status]);
  function centerAt(z) {
    const [w, h] = stageSize;
    return {
      z,
      x: Math.round((w - fw * z) / 2),
      y: Math.round(Math.max(PAD + 20, (h - fh * z) / 2)),
    };
  }
  // Arrow keys: a positioned layer (or SVG shape) moves; one in the flow
  // swaps places with its neighbour.
  async function nudge(key, n) {
    const dd = doc.current;
    const ids = tops();
    if (!ids.length) return;
    const dx = key === 'ArrowLeft' ? -n : key === 'ArrowRight' ? n : 0;
    const dy = key === 'ArrowUp' ? -n : key === 'ArrowDown' ? n : 0;
    if (dd.kind === 'svg') {
      const ops = [];
      for (const id of ids) {
        const ctx = (await ask({ type: 'context', snap: false, id }))?.ctx;
        if (!ctx?.ctm) continue;
        const m = invert(ctx.ctm);
        const el = byId(dd, id);
        const [du, dv] = [m[0] * dx + m[2] * dy, m[1] * dx + m[3] * dy];
        ops.push(
          ...svgMoveOps(
            id,
            el,
            parseTransform(el.getAttribute('transform')),
            du,
            dv,
          ),
        );
      }
      return commit(ops, { merge: 'nudge' });
    }
    const ctx = (await ask({ type: 'context', snap: false, id: ids.at(-1) }))?.ctx;
    if (
      ctx &&
      /^(absolute|fixed|relative)$/.test(ctx.pos) &&
      (ctx.pos !== 'relative' ||
        infoOf(dd, ids.at(-1)).inline.left ||
        infoOf(dd, ids.at(-1)).inline.top)
    ) {
      const ops = [];
      for (const id of ids) {
        const c =
          id === ids.at(-1) ? ctx : (await ask({ type: 'context', snap: false, id }))?.ctx;
        if (!c) continue;
        const map = {};
        if (dx) map.left = fmtNum((parseFloat(c.left) || 0) + dx, 1) + 'px';
        if (dy) map.top = fmtNum((parseFloat(c.top) || 0) + dy, 1) + 'px';
        ops.push([id, map]);
      }
      return commit(styleOpsFor(ops), { merge: 'nudge' });
    }
    reorder(dx + dy > 0 ? 1 : -1);
  }

  /* ---------- context menu ---------- */
  // What can be done to the selected layers, keyed as layerPick takes them:
  // the context menu's rows, and the Fil menu's Edit and Object.
  function layerItems() {
    const cur = selRef.current;
    const one = cur.length === 1;
    const id = cur.at(-1);
    const el = id && byId(doc.current, id);
    // Inside an instance its layers stay as they are (the instance itself
    // can move and go).
    const fixed = cur.some((x) => {
      const e = byId(doc.current, x);
      const i = e && instanceOf(e);
      return i && (i !== e || instanceOf(e.parentElement));
    });
    const items = [
      { label: 'Copy', v: 'copy', kbd: '⌘C', disabled: !cur.length },
      { label: 'Cut', v: 'cut', kbd: '⌘X', disabled: !cur.length || fixed },
      {
        label: 'Paste',
        v: 'paste',
        kbd: '⌘V',
        disabled: !clip.current || (!!el && !!instanceOf(el)),
      },
      {
        label: 'Duplicate',
        v: 'dup',
        kbd: '⌘D',
        disabled: !cur.length || fixed,
      },
      {
        label: 'Delete',
        v: 'del',
        kbd: '⌫',
        disabled: !cur.length || fixed,
        danger: true,
      },
      { sep: true },
      {
        label: doc.current?.kind === 'svg' ? 'Group' : 'Wrap in a frame',
        v: 'wrap',
        kbd: '⌘G',
        disabled: !cur.length || fixed,
      },
      {
        label: 'Ungroup',
        v: 'unwrap',
        kbd: '⇧⌘G',
        disabled:
          !one ||
          !el?.children.length ||
          [...(el?.childNodes || [])].some(
            (n) => n.nodeType === 3 && n.textContent.trim(),
          ) ||
          (!!el && !!instanceOf(el)),
      },
      {
        label: 'Move forward',
        v: 'fwd',
        kbd: '⌘]',
        disabled: !cur.length || fixed,
      },
      {
        label: 'Move back',
        v: 'back',
        kbd: '⌘[',
        disabled: !cur.length || fixed,
      },
      { sep: true },
      { label: 'Select parent', v: 'parent', kbd: '⇧↵', disabled: !one },
      ...(cur.length
        ? [
            ...(el && instanceOf(el)
              ? [{ label: 'Select all instances', v: 'same:instances' }]
              : []),
            { label: 'Select same fill', v: 'same:fill' },
            { label: 'Select same stroke', v: 'same:stroke' },
            ...(kind === 'html'
              ? [{ label: 'Select same font', v: 'same:font' }]
              : []),
            { sep: true },
          ]
        : []),
      ...(kind === 'html'
        ? [
            {
              label: 'Copy as HTML',
              v: 'copyhtml',
              disabled: !one || id === rootId,
            },
            {
              label: 'Copy as React',
              v: 'copyreact',
              disabled: !one || id === rootId,
            },
            {
              label: 'Copy CSS',
              v: 'copycss',
              disabled: !one || id === rootId,
            },
            {
              label: 'Copy as PNG',
              v: 'copypng',
              disabled: !one || id === rootId,
            },
            {
              label: 'Export as PNG',
              v: 'exportpng',
              disabled: !one || id === rootId,
            },
            ...(images?.keepOnCanvas
              ? [
                  {
                    label: 'Put a picture on the canvas',
                    v: 'keeppng',
                    disabled: !one || id === rootId,
                  },
                ]
              : []),
            { sep: true },
          ]
        : []),
      { label: 'Copy style', v: 'cstyle', kbd: '⌥⌘C', disabled: !one },
      {
        label: 'Paste style',
        v: 'pstyle',
        kbd: '⌥⌘V',
        disabled: !styleClip.current || !cur.length,
      },
      {
        label: `${el && hiddenElState(el) ? 'Show' : 'Hide'}${hereLabel()}`,
        v: 'hide',
        kbd: '⇧⌘H',
        disabled: !cur.length,
      },
      ...(kind === 'html' &&
      editBp !== 'base' &&
      el &&
      (!hiddenElState(el) || hiddenElsewhere(el))
        ? [
            {
              label: `${hiddenElState(el) ? 'Show' : 'Hide'} at every size`,
              v: 'hideall',
            },
          ]
        : []),
      {
        label:
          cur.length && cur.every((x) => locked.has(x)) ? 'Unlock' : 'Lock',
        v: 'lock',
        kbd: '⇧⌘L',
        disabled: !cur.length,
      },
      { sep: true },
      ...(kind === 'html' && el && instanceOf(el)
        ? [
            {
              label: 'Go to main component',
              v: 'main',
              disabled: !mainFor(instanceOf(el)),
            },
            {
              label: 'Reset overrides',
              v: 'reset',
              disabled: !mainFor(instanceOf(el)),
            },
            { label: 'Detach instance', v: 'detach', kbd: '⌥⌘B' },
          ]
        : kind === 'html'
          ? [
              {
                label: 'Create component',
                v: 'component',
                kbd: '⌥⌘K',
                disabled:
                  !one ||
                  id === rootId ||
                  !!el?.closest('[data-fil-main]') ||
                  (!isSystem && !system),
              },
            ]
          : []),
      { sep: true },
      { label: 'Edit HTML…', v: 'html', disabled: !one || id === rootId },
    ];
    return items;
  }
  function layerPick(k) {
    if (k.startsWith('same:')) return void selectSame(k.slice(5));
    const id = selRef.current.at(-1);
    const el = id && byId(doc.current, id);
    if (k === 'copy') copy(false);
    if (k === 'cut') copy(true);
    if (k === 'paste') paste('');
    if (k === 'dup') duplicate();
    if (k === 'del') remove();
    if (k === 'wrap') wrap();
    if (k === 'unwrap') unwrap();
    if (k === 'fwd') reorder(1);
    if (k === 'back') reorder(-1);
    if (k === 'parent') {
      const p = parentId(doc.current, id);
      if (p) setSel([p]);
    }
    if (k === 'cstyle') copyStyle();
    if (k === 'pstyle') pasteStyle();
    if (k === 'hide') toggleHidden();
    if (k === 'copyhtml' || k === 'copyreact' || k === 'copycss')
      copyCode(k, id);
    if (k === 'copypng') exportAs('copy');
    if (k === 'exportpng') exportAs('layer');
    if (k === 'keeppng') exportAs('keepLayer');
    if (k === 'hideall') toggleHidden(undefined, { everywhere: true });
    if (k === 'lock') toggleLock();
    if (k === 'html') setHtmlEdit({ id, html: unstamp(el.outerHTML) });
    if (k === 'component') createComponent();
    if (k === 'main') goToMain(instanceOf(el)?.getAttribute(COMPONENT));
    if (k === 'reset') resetInstance();
    if (k === 'detach') detachInstance();
  }
  const menu = (at) => openMenu(at, layerItems(), layerPick);
  /** The selected layer's siblings and it, or the page's top layers. */
  function selectAll() {
    const dd = doc.current;
    const cur = selRef.current;
    const p = cur.length ? parentId(dd, cur.at(-1)) || rootId : rootId;
    setSel(
      [...byId(dd, p).children]
        .filter(
          (c) =>
            c.hasAttribute(ID) &&
            !/^(script|style|link|meta|noscript|template)$/.test(c.localName),
        )
        .map((c) => c.getAttribute(ID)),
    );
  }
  /** Where the selected layers are, when they can be moved freely (absolute,
      or shapes in an SVG): [{ id, x, y, w, h, … }], or null. */
  function arrangeBoxes() {
    const dd = doc.current;
    const cur = selRef.current;
    if (!dd || cur.length < 2 || !computed?.where) return null;
    const out = [];
    for (const id of cur) {
      const at = computed.where[id];
      const el = byId(dd, id);
      if (!at || !el) return null;
      if (dd.kind === 'svg') {
        if (!at.bbox) return null;
        const m0 = parseTransform(el.getAttribute('transform'));
        const b = boxOf(m0, {
          x: at.bbox[0],
          y: at.bbox[1],
          w: at.bbox[2],
          h: at.bbox[3],
        });
        out.push({ id, ...b, m0, el });
      } else {
        const pos = computed.all?.[id]?.position;
        if (pos !== 'absolute' && pos !== 'fixed') return null;
        out.push({
          id,
          x: at.rect[0],
          y: at.rect[1],
          w: at.rect[2],
          h: at.rect[3],
          left: at.rect[0] - at.origin[0],
          top: at.rect[1] - at.origin[1],
        });
      }
    }
    return out;
  }
  /** The stack (a flex parent) the selected layers are the only children of,
      with its id and which way it runs; or null. */
  function stackOf() {
    const dd = doc.current;
    const cur = selRef.current;
    if (!dd || dd.kind !== 'html' || cur.length < 2) return null;
    const parents = new Set(cur.map((id) => parentId(dd, id)));
    if (parents.size !== 1) return null;
    const pid = [...parents][0];
    const v = computed?.parent;
    if (!pid || !/flex/.test(v?.display || '')) return null;
    return { id: pid, axis: /^column/.test(v.dir || '') ? 'y' : 'x' };
  }
  function arrangeLayers(how) {
    const boxes = arrangeBoxes();
    const axis = how === 'x' || how === 'y' ? how : null;
    if (!boxes) {
      // In a stack the stack spaces them.
      const st = axis && stackOf();
      if (st && st.axis === axis)
        return commit(
          styleOps([st.id], { 'justify-content': 'space-between' }),
        );
      return;
    }
    const moves =
      how === 'tidy'
        ? tidyBoxes(boxes)
        : axis
          ? distributeBoxes(boxes, axis)
          : alignBoxes(boxes, how);
    const dd = doc.current;
    const ops = [];
    const pairs = [];
    for (const b of boxes) {
      const mv = moves[b.id];
      if (!mv || (!mv.dx && !mv.dy)) continue;
      if (dd.kind === 'svg')
        ops.push(...svgMoveOps(b.id, b.el, b.m0, mv.dx, mv.dy));
      else {
        const map = {};
        if (mv.dx)
          Object.assign(map, {
            left: `${fmtNum(b.left + mv.dx, 2)}px`,
            right: 'auto',
          });
        if (mv.dy)
          Object.assign(map, {
            top: `${fmtNum(b.top + mv.dy, 2)}px`,
            bottom: 'auto',
          });
        pairs.push([b.id, map]);
      }
    }
    if (pairs.length) ops.push(...styleOpsFor(pairs));
    if (ops.length) commit(ops);
  }
  /** Selects what matches the layer selected: every instance of its component
      on the page, or (`by`: 'fill', 'stroke', 'font') the layers with the
      same. */
  async function selectSame(by) {
    const dd = doc.current;
    const id = selRef.current.at(-1);
    const el = id && byId(dd, id);
    if (!el) return;
    let ids = [];
    if (by === 'instances') {
      const inst = instanceOf(el);
      const key = inst?.getAttribute('data-fil-component');
      if (!key) return;
      ids = [
        ...dd.root.querySelectorAll(
          `[data-fil-component="${CSS.escape(key)}"]`,
        ),
      ]
        .filter((x) => x.getAttribute(ID) && !x.closest('[data-fil-main]'))
        .map((x) => x.getAttribute(ID));
    } else ids = (await ask({ type: 'matching', id, by }))?.ids || [];
    ids = ids.filter((x) => byId(doc.current, x) && !isLocked(x));
    if (ids.length < 2)
      return toast(
        `Nothing else on this page has the same ${by === 'instances' ? 'component' : by}.`,
        { quiet: true },
      );
    setSel(ids);
  }
  /** The zoom menu's (and the Fil menu's View) zooms, or a scale. */
  function pickZoom(k) {
    const z = vRef.current.z;
    if (k === 'in') zoomAt(z * 1.25);
    else if (k === 'out') zoomAt(z / 1.25);
    else if (k === 'fit') rowsMode ? animateCam(fitAll()) : setView(null);
    else if (k === 'page') zoomToPage();
    else if (k === 'sel') zoomToSel();
    else setView(centerAt(+k));
  }
  const toggleHistory = () => {
    setPanel((p) => {
      if (p === 'history') return lastPanel.current;
      lastPanel.current = p;
      return 'history';
    });
    setViewing(null);
  };
  /* ---------- the page as a prompt (pagePrompt.js) ---------- */
  /** This page as a prompt that builds it in another tool, as long as Copy
      prompt allows: as it shows here
      (pageDescribe.js), with its library pictures as links that work for a
      day, and its site's pages and data. */
  async function promptOfPage() {
    const [r, { pagePrompt, picturesIn, PROMPT_MAX }] = await Promise.all([
      ask({ type: 'describe' }, 10000),
      promptTools.load(),
    ]);
    if (!r?.desc)
      throw new Error(
        'The page couldn’t be read. Try again once it has loaded.',
      );
    const srcs = picturesIn(r.desc);
    // The frame shows library pictures by links signed for an hour
    // (livify), as whole addresses: each back to its picture, and signed
    // again for a day.
    const whole = (u) => {
      try {
        return new URL(u, window.location.href).href;
      } catch {
        return u;
      }
    };
    const idOf = new Map(
      [...links.current].filter(([, u]) => u).map(([id, u]) => [whole(u), id]),
    );
    // Each data source's values, as the page binds them; the pictures they
    // name by library address get links too.
    const plain = (pageData?.sources || []).map((x) => ({
      name: x.name,
      text: JSON.stringify(plainOf(x.data)),
    }));
    const named = plain.flatMap((x) =>
      [...x.text.matchAll(ADDRESS)].map((m) => m[1]),
    );
    const ids = [
      ...new Set(
        [...srcs.map((x) => idOf.get(whole(x))), ...named].filter(Boolean),
      ),
    ];
    const lasting =
      ids.length && asset.workspace_id
        ? await lastingLinks(asset.workspace_id, ids).catch(() => new Map())
        : new Map();
    const pictures = new Map(
      srcs.map((x) => [
        x,
        idOf.has(whole(x))
          ? lasting.get(idOf.get(whole(x))) || null
          : /^https?:/i.test(x)
            ? x
            : null,
      ]),
    );
    const pages = site?.pagesOf?.(base.current) || [];
    const data = plain.map((x) => ({
      name: x.name,
      data: JSON.parse(
        x.text.replace(
          ADDRESS,
          (m, id) => lasting.get(id) || 'a picture in Fil',
        ),
      ),
    }));
    const ending = new Set(srcs.filter((x) => lasting.has(idOf.get(whole(x)))));
    return pagePrompt(r.desc, {
      pictures,
      until: Date.now() + 24 * 3600 * 1000,
      ending,
      site: { pages, data },
      max: PROMPT_MAX,
    });
  }
  /** Copy prompt: the page's prompt on the clipboard. The clipboard is
      asked at once, with the words to come: Safari lets a click write to
      it, not a moment after. */
  function copyPrompt() {
    const made = promptOfPage();
    let wrote = null;
    try {
      if (typeof ClipboardItem === 'function' && navigator.clipboard?.write)
        wrote = navigator.clipboard.write([
          new ClipboardItem({
            'text/plain': made.then(
              (o) => new Blob([o.text], { type: 'text/plain' }),
            ),
          }),
        ]);
    } catch {
      wrote = null;
    }
    (async () => {
      try {
        const out = await made;
        const ok = wrote
          ? await wrote.then(
              () => true,
              () => copyText(out.text),
            )
          : await copyText(out.text);
        if (!ok) throw new Error('The prompt couldn’t be copied.');
        toast(
          `Prompt copied${out.pictures ? `, with ${out.pictures === 1 ? 'its picture' : `its ${out.pictures} pictures`}` : ''}. Paste it into Claude Code, Lovable, v0 or Cursor.`,
        );
      } catch (err) {
        toast(err?.message || 'The prompt couldn’t be made.', { bad: true });
      }
    })();
  }
  /* ---------- the page as layers, for Figma and Framer (pageLayers.js) ---------- */
  /** This page as layers, as it shows here, its library pictures by links
      that work for a day (the frame's are signed for an hour). */
  /** The page's layers, for Figma with the variables they can use. */
  const layersWithSystem = (to) => {
    if (to !== 'figma') return layersOfPage();
    const tokens = [
      ...new Map([...sysTokens, ...docTokens].map((t) => [t.name, t])).values(),
    ];
    const names = tokens
      .map((t) => /^--text-(.+)-size$/.exec(t.name)?.[1])
      .filter(Boolean);
    return layersOfPage(names).then((L) => ({
      ...L,
      tokens: tokens.map(({ name: n, value, type }) => ({
        name: n,
        value,
        type,
      })),
    }));
  };
  async function layersOfPage(textStyles) {
    const [r, { layerPictures, swapPictures }] = await Promise.all([
      ask({ type: 'layers', title: pageTitle(), textStyles }, 15000),
      copyTools.load(),
    ]);
    if (!r?.layers)
      throw new Error(
        'The page couldn’t be read. Try again once it has loaded.',
      );
    const whole = (u) => {
      try {
        return new URL(u, window.location.href).href;
      } catch {
        return u;
      }
    };
    const idOf = new Map(
      [...links.current].filter(([, u]) => u).map(([id, u]) => [whole(u), id]),
    );
    const srcs = layerPictures(r.layers);
    const ids = [
      ...new Set(srcs.map((x) => idOf.get(whole(x))).filter(Boolean)),
    ];
    const lasting =
      ids.length && asset.workspace_id
        ? await lastingLinks(asset.workspace_id, ids).catch(() => new Map())
        : new Map();
    return swapPictures(r.layers, (u) => lasting.get(idOf.get(whole(u))) || u);
  }
  /** Copy for Figma or Framer (`to`, layerClipboard.js), the clipboard
      written in the click itself, as Safari lets only the click write to
      it: before its code is here too (Design's first seconds), with what
      that code makes once it's come (clickWrite.js). */
  function copyFor(to) {
    const made = layersWithSystem(to);
    if (clipboardTools.now)
      return clipboardTools.now.copyLayers(to, made, toast);
    const tools = clipboardTools.load();
    const out = tools.then((m) => m.layersCopy(to, made));
    const wrote = clickWrite(
      copyType(to),
      out.then((o) => o.text),
    );
    // (Nothing said twice: copyLayers says how it went.)
    wrote?.catch(() => {});
    tools.then(
      (m) => m.copyLayers(to, made, toast, { out, wrote }),
      () => {
        made.catch(() => {});
        out.catch(() => {});
        toast('It couldn’t be copied. Try again.', { bad: true });
      },
    );
  }
  /** Fil's Figma plugin, as a zip to download (layerClipboard.js). */
  const getFigmaPlugin = () =>
    clipboardTools.load().then(
      (m) => m.downloadFigmaPlugin(),
      () =>
        toast('The plugin couldn’t be downloaded. Try again.', { bad: true }),
    );
  const zipSite = async () => {
    try {
      toast('Zipping the site…', { quiet: true });
      await site.download(base.current);
    } catch (err) {
      toast(err?.message || 'The site couldn’t be zipped.', { bad: true });
    }
  };
  /** The Fil menu's File, Edit, View and Object (FilMenu.jsx), as things
      stand when it opens. */
  function filMenus() {
    const L = Object.fromEntries(
      layerItems()
        .filter((it) => it.v)
        .map((it) => [it.v, it]),
    );
    const pick = (...ks) =>
      ks.flatMap((k) => (k === '|' ? [{ sep: true }] : L[k] ? [L[k]] : []));
    const ready = status === 'ready';
    const html = kind === 'html';
    return [
      {
        label: 'File',
        items: [
          { label: 'Save a version', v: 'save', kbd: '⌘S', disabled: !ready },
          ...(history
            ? [
                {
                  label: 'Version history',
                  v: 'history',
                  on: panel === 'history',
                  disabled: !ready,
                },
              ]
            : []),
          { sep: true },
          ...(asset.url
            ? [
                {
                  label: html
                    ? 'Download this page (.html)'
                    : 'Download the file',
                  v: 'dl',
                },
              ]
            : []),
          ...(siteZip
            ? [{ label: 'Download the whole site (.zip)', v: 'zip' }]
            : []),
          ...(html && !isSystem
            ? [
                { sep: true },
                { label: 'Copy prompt', v: 'prompt', disabled: !ready },
                { label: 'Copy for Figma', v: 'figma', disabled: !ready },
                { label: 'Copy for Framer', v: 'framer', disabled: !ready },
              ]
            : []),
        ],
        run: (k) => {
          if (k === 'save')
            return !dirty
              ? toast('Saved: every change saves as you go.', { quiet: true })
              : autosave.flush({ force: true, manual: true });
          if (k === 'history') return toggleHistory();
          if (k === 'dl') return downloadClick(asset)({ preventDefault() {} });
          if (k === 'zip') return zipSite();
          if (k === 'prompt') return copyPrompt();
          if (k === 'figma' || k === 'framer') return copyFor(k);
        },
      },
      {
        label: 'Edit',
        items: !ready
          ? []
          : [
              {
                label: 'Undo',
                v: 'undo',
                kbd: '⌘Z',
                disabled: !hist.current.done.length || working,
              },
              {
                label: 'Redo',
                v: 'redo',
                kbd: '⇧⌘Z',
                disabled: !hist.current.undone.length || working,
              },
              { sep: true },
              ...pick('copy', 'cut', 'paste', 'dup', 'del', '|'),
              { label: 'Select all', v: 'all', kbd: '⌘A' },
              ...pick(
                'parent',
                'same:instances',
                'same:fill',
                'same:stroke',
                'same:font',
                '|',
                'cstyle',
                'pstyle',
              ),
              { sep: true },
              { label: 'Find and replace', v: 'find', kbd: '⌘F' },
            ],
        run: (k) =>
          k === 'find'
            ? openFind()
            : k === 'undo'
              ? undo()
              : k === 'redo'
                ? redo()
                : k === 'all'
                  ? selectAll()
                  : layerPick(k),
      },
      {
        label: 'View',
        items: [
          ...(html && agent?.review
            ? [{ label: 'Review this page', v: 'review' }, { sep: true }]
            : []),
          { label: 'Zoom in', v: 'in', kbd: '⌘+' },
          { label: 'Zoom out', v: 'out', kbd: '⌘−' },
          { label: 'Zoom to 100%', v: '1', kbd: '⌘0' },
          { label: 'Zoom to fit', v: 'fit', kbd: '⇧1' },
          {
            label: 'Zoom to selection',
            v: 'sel',
            kbd: '⇧2',
            disabled: !primaryRect && !frameSel && !selPart,
          },
          ...(html
            ? [
                { sep: true },
                {
                  label: 'Play',
                  v: 'play',
                  kbd: 'P',
                  on: !!play,
                  disabled: !ready,
                },
                { label: 'Options by the selection', v: 'fbar', on: fbarOn },
                {
                  label: 'Motion timeline',
                  v: 'timeline',
                  kbd: '⇧T',
                  on: timeline,
                },
                { label: 'Rulers', v: 'rulers', kbd: '⇧R', on: showRulers },
                { label: 'Layout grid', v: 'grid', kbd: '⌃G', on: showGrid },
                { sep: true },
                ...BREAKPOINTS.map((b) => ({
                  label: b.label,
                  v: 'bp:' + b.id,
                  on: !custom && bp === b.id,
                })),
                { label: 'Breakpoint widths…', v: 'bpw', disabled: !ready },
              ]
            : []),
          { sep: true },
          { label: 'Keyboard shortcuts', v: 'keys', kbd: '?' },
        ],
        run: (k) => {
          if (k === 'keys') return setKeyList(true);
          if (k === 'play') return togglePlay();
          if (k === 'bpw') {
            const r = document
              .querySelector(
                '.dz:not([hidden]) [role="group"][aria-label="Breakpoint"]',
              )
              ?.getBoundingClientRect();
            return setBpWidths({
              anchor: r || {
                top: 80,
                left: innerWidth - 600,
                right: innerWidth - 340,
                bottom: 100,
              },
            });
          }
          if (k === 'review') return runReview();
          if (k === 'fbar') return showFbar(!fbarOn);
          if (k === 'timeline') return setTimeline((on) => !on);
          if (k === 'rulers') return toggleRulers();
          if (k === 'grid') return toggleGrid();
          if (k.startsWith('bp:')) return pickBp(k.slice(3));
          pickZoom(k);
        },
      },
      {
        label: 'Object',
        items: ready
          ? pick(
              'wrap',
              'unwrap',
              'component',
              'main',
              'reset',
              'detach',
              '|',
              'fwd',
              'back',
              '|',
              'hide',
              'hideall',
              'lock',
              '|',
              'copyhtml',
              'copyreact',
              'copycss',
              '|',
              'copypng',
              'exportpng',
              'keeppng',
              '|',
              'html',
            )
          : [],
        run: layerPick,
      },
    ];
  }
  const ownHidden = (el) =>
    el.style?.display === 'none' || el.getAttribute('display') === 'none';
  const classesOf = (el) => [designClass(el.getAttribute('class') || '')];
  /** Whether layer `el` is hidden at the size being edited. */
  // ⌘K's commands (Workspace.jsx CommandMenu, through the canvas), read when
  // it opens.
  if (commands)
    commands.current = {
      get list() {
        if (status !== 'ready') return [];
        return [
          ...menuCommands(filMenus()),
          ...(kind === 'html'
            ? [
                ...layerCommands(tree, (k) => KIND_ICON[k] || 'frame'),
                ...pageCommands(sitePages.filter((p) => p.key !== me)),
                ...insertCommands(items),
              ]
            : []),
        ];
      },
      run: (key) =>
        runCommand(key, {
          menus: filMenus,
          layer: (id) => {
            if (!byId(doc.current, id)) return;
            setLeft('layers');
            setSel([id]);
            reveal(id);
          },
          page: (key2) => studio?.open?.(key2, { stay: true }),
          insert: (k) => {
            const it = items.find((x) => x.key === k);
            if (!it) return;
            if (it.layouts) return insertItem(it.layouts[0]);
            // What asks for something first asks in Insert.
            if (it.ask || it.icons || it.scenes) return setLeft('insert');
            return insertItem(it);
          },
        }),
    };
  useEffect(() => () => commands && (commands.current = null), [commands]);
  const hiddenElState = (el) =>
    hiddenAtBp(
      doc.current?.kind === 'html' ? doc.current.sheet : null,
      classesOf(el),
      editBp,
      ownHidden(el),
    );
  /** Whether it's hidden at some size other than the one being edited. */
  const hiddenElsewhere = (el) =>
    BREAKPOINTS.some(
      (b) =>
        b.id !== editBp &&
        hiddenAtBp(doc.current?.sheet, classesOf(el), b.id, ownHidden(el)),
    );
  /** " at Phone", said after Hide and Show away from Desktop. */
  const hereLabel = () =>
    kind === 'html' && editBp !== 'base'
      ? ` at ${BREAKPOINTS.find((b) => b.id === editBp)?.label}`
      : '';
  async function contextMenu(e) {
    e.preventDefault();
    const other = rowsMode && otherFrame(e);
    if (other) return void pickFrame(other, e);
    const p = toFrame(e);
    if (inFrame(p) && left !== 'scene') {
      const r = await ask({ type: 'hit', x: p[0], y: p[1] });
      const id = pickHit(r?.ids);
      if (id && !selRef.current.includes(id)) setSel([id]);
    }
    menu({ x: e.clientX, y: e.clientY });
  }

  /* ---------- saving and closing ---------- */
  const savingRef = useRef(false);
  /* ---------- version history ---------- */
  const loadHistory = useCallback(
    () => histRef.current?.load(base.current) ?? Promise.resolve([]),
    [],
  );
  /** A version's name (fileHistory.rename); the bar over it says it too. */
  function nameVersion(row, name) {
    const ok = histRef.current?.rename(base.current, row.jobId, name);
    if (ok)
      setViewing((v) =>
        v?.row.jobId === row.jobId
          ? { ...v, row: { ...v.row, name: name || undefined } }
          : v,
      );
    return ok;
  }
  async function viewVersion(row) {
    if (!row) return setViewing(null);
    // (Only looked at, so it opens while the agent works too; restoring
    // waits for it.)
    try {
      const a = await histRef.current.assetOf(row.assetId);
      if (!a?.url) throw new Error('That version isn’t available any more.');
      setViewing({ row, asset: a });
    } catch (e) {
      toast(e?.message || 'That version couldn’t be opened.', { bad: true });
    }
  }
  /** Restores the version being looked at: saved as a new version (made
      from the current one, so nothing drops out of the history), then shown
      as one undo step. */
  async function restore() {
    const v = viewing;
    if (!v || lockedRef.current || v.row.assetId === base.current.id) return;
    await flushEdit();
    // Unsaved changes are kept as their own version first (after any save
    // on its way).
    if (!(await autosave.flush({ force: true, manual: true }))) return;
    // (From the newest version, so nothing saved since drops out.)
    await takeNewest();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      // A file of a site goes back with the whole site: its design system,
      // data and every page as they were then (this file opens again on
      // its restored version). On a branch, the branch alone.
      const on = branchRef.current;
      const site = on
        ? null
        : await restoreWithSite({
            studio,
            key: pageKey,
            row: v.row,
            title,
            toast,
            history: histRef.current,
            current: base.current,
          });
      if (site?.failed) return;
      if (site) {
        if (!site.keys.includes(pageKey)) setViewing(null);
        setHistTick((t) => t + 1);
        return;
      }
      const text = await pageText({ id: v.asset.id, url: v.asset.url });
      const out = await onSave({
        asset: base.current,
        restore: v.row.assetId,
        note: `Restored from ${versionWhen(v.row.at)}`,
        ...(on ? { branch: on.id } : {}),
      });
      if (!out?.asset) return;
      if (on) moveBranch(on.id, out.asset.id);
      base.current = out.asset;
      await swapTo(text, { saved: true });
      setViewing(null);
      setHistTick((t) => t + 1);
      onSaved?.(out, text);
    } catch (e) {
      toast(e?.message || 'That version couldn’t be restored. Try again.', {
        bad: true,
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  /* ---------- the agent ---------- */
  /** Layer `id`, as the agent is told about it: where it is and its HTML
      as the file has it. */
  const focusOf = (id) => {
    const dd = doc.current;
    const el = id && dd && byId(dd, id);
    if (!el || el === dd.root || kind !== 'html') return null;
    const path = [];
    for (let e = el; e && e !== dd.root; e = e.parentElement)
      path.unshift(nameOf(e));
    const head = 'Page › ' + path.join(' › ');
    let html = el.outerHTML.replace(/\sdata-fil-id="[^"]*"/g, '');
    const room = MAX_FOCUS - head.length - 1;
    if (html.length > room) html = html.slice(0, room - 1) + '…';
    return { id, name: nameOf(el), path: head, text: head + '\n' + html };
  };
  // The selected layer's.
  const focus = useMemo(
    () => focusOf(primary),
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [primary, ver, kind],
  );
  useEffect(() => setFocusOff(false), [primary]);
  // The page's length as the agent reads it, a pasted page's stills and
  // fonts as the short placeholders it gets (server/pagePack.js).
  const srcLength = useMemo(() => packedLength(src), [src]);
  /** What `prompt` needs, read by Claude first: an answer ({ reply }) when
      it asks for no change (unless `answer` is false: asked as an edit), a
      new page of the site ({ page: { name, prompt } }) when it asks for one
      and the canvas can make it, one of its pages deleted ({ remove:
      { name } }), else what it makes besides its edit, priced: { edit,
      items, pictures }.
      `thread` is the conversation so far. Planning that fails leaves the
      edit to run on its own, as before, or for a question says so; a page
      asked for in so many words is made all the same (askedPage). */
  async function planMedia(
    prompt,
    asked,
    {
      thread = [],
      answer = true,
      sel = null,
      focusText = null,
      attached = [],
      long = false,
    } = {},
  ) {
    const none = { edit: true, items: [], pictures: [], look: [] };
    if (!agent.plan) return none;
    const dd = doc.current;
    // A page too long to send whole, nothing selected: its parts, of which
    // the plan says which one the change is about (server/pageExcerpt.js).
    const parts = long && !sel ? pageParts(dd.doc) : [];
    const selEl = sel && byId(dd, sel);
    // Its shape on the page: its box as the frame measures it, else its
    // picture's.
    const r = sel && geo.rects?.[sel];
    const box =
      r?.[2] > 0 && r?.[3] > 0
        ? [r[2], r[3]]
        : computed?.bbox?.[2] > 0 && computed?.bbox?.[3] > 0
          ? [computed.bbox[2], computed.bbox[3]]
          : computed?.natural || null;
    const media = !!(images || videos);
    // A selected cutout stays one.
    const clear =
      media &&
      selEl?.localName === 'img' &&
      /^(https?:|blob:|data:image\/)/.test(computed?.src || '')
        ? !!(await isClearPicture(computed.src))
        : false;
    // Which of its pictures are cutouts, so a new one for them is too.
    const pictures = media
      ? await withClear(
          pagePictures(dd.doc, {
            selected: sel,
            box,
            clear,
            idOf: (el) => el.getAttribute(ID),
          }),
          asset.workspace_id,
        )
      : [];
    // The images attached to the message and wired into the page, which
    // the plan says which of to look at.
    const known = agent.attachedOf?.(base.current, attached) || [];
    // The pages of its site, by name, when it can add one (or delete one):
    // which is the home page, and which this one.
    const mine = studio?.list?.find((p) => p.key === me);
    const site = studio?.create
      ? (studio.list || []).filter(
          (p) => p.kind === 'page' && (!mine || p.site === mine.site),
        )
      : [];
    const pages = site.map((p) => p.name);
    let plan;
    try {
      plan = await agent.plan({
        prompt,
        focus: focusText,
        history: asked,
        title: dd.doc.title || '',
        pictures: planPictures(pictures),
        attached: known,
        look: lookOf(dd.doc.head?.outerHTML || ''),
        thread,
        outline: pageOutline(dd.doc),
        answer,
        newPage: !!studio?.create,
        pages,
        home: site.find((p) => p.home)?.name || '',
        here: mine?.kind === 'page' ? mine.name : '',
        ...(parts.length ? { parts: parts.map((p) => p.label) } : {}),
        // It may hand the message to Claude working with Fil's tools.
        ...(work.on && answer ? { work: true } : {}),
      });
    } catch {
      if (answer && asksQuestion(prompt)) return { failed: true };
      // A new page asked for in so many words is still made, from their
      // words, rather than this page rewritten into it (which the edit's
      // keep-the-file check refuses).
      const named = studio?.create ? askedPage(prompt) : '';
      if (named) {
        const bare = (n) =>
          String(n || '')
            .trim()
            .toLowerCase()
            .replace(/\s+page$/, '');
        const had = pages.find((n) => bare(n) === bare(named));
        if (had)
          return {
            reply: `This site has a ${had} page already: it’s in Pages at the top left. Open it there and ask for the change.`,
          };
        return { page: { name: named, prompt } };
      }
      toast(
        'The agent couldn’t plan pictures for this, so it edits the page on its own.',
        { quiet: true },
      );
      return none;
    }
    // The skills and links it read for this (server/agentMedia.js), which
    // its answer says and its plan, directions and edit go on from.
    const reads = plan?.reads?.length ? { reads: plan.reads } : {};
    // For Claude working with Fil's tools (server/designChat.js).
    if (answer && plan?.work && work.on) return { work: true, brief: '' };
    if (answer && plan?.reply) return { reply: plan.reply, ...reads };
    if (plan?.remove?.name && studio?.remove) return { remove: plan.remove };
    if (plan?.page?.name && studio?.create)
      return { page: plan.page, ...reads };
    // Each on the image model used last (one drawing clear backgrounds for
    // a cutout) or the video model used last, in the shape of its spot.
    const items = media
      ? pricedItems(plan?.media, pictures, { images, videos, box })
      : [];
    // The wired pictures the edit has to see, by their ids.
    const look = (plan?.look || []).map((i) => known[i]?.id).filter(Boolean);
    // The part of a long page it's about, by its layer.
    const partId = Number.isInteger(plan?.part)
      ? parts[plan.part]?.el.getAttribute(ID) || null
      : null;
    return {
      edit: plan?.edit !== false || !items.length,
      items,
      pictures,
      look,
      ...(partId ? { partId } : {}),
      ...reads,
    };
  }
  /** Starts item `x` of request `key`: asked with the rest in the thread
      (`approve`), else at the price shown there. Replacing a picture with
      no edit to wait for, it shows as being made on the page as soon as
      it's asked for (once approved). */
  async function makeItem(key, x, { approve = null, now = false } = {}) {
    const api = x.kind === 'video' ? videos : images;
    const showing = () =>
      now &&
      x.at &&
      setRegen((r) => ({
        ...r,
        [x.at]: {
          jobId: null,
          model: x.model.name,
          since: Date.now(),
          kind: x.kind,
          alt: x.alt,
          size: x.size,
          key,
          mark: x.mark,
        },
      }));
    if (!approve) showing();
    try {
      const jobId = await api.run({
        asset: base.current,
        prompt: x.prompt,
        model: x.model,
        w: x.w,
        h: x.h,
        clear: x.clear,
        name: x.name,
        ...(x.res ? { res: x.res } : {}),
        ...(approve
          ? {
              approve: (q) => approve(q).then((yes) => (yes && showing(), yes)),
            }
          : {}),
      });
      if (!jobId) throw new Error('It couldn’t be started.');
      setItem(key, x.mark, { jobId });
      // Placed already (or being made in place): its run, now it has one.
      setRegen((r) => {
        const id = Object.keys(r).find(
          (k) => r[k].key === key && r[k].mark === x.mark,
        );
        return id ? { ...r, [id]: { ...r[id], jobId } } : r;
      });
    } catch (e) {
      setRegen((r) => {
        const id = Object.keys(r).find(
          (k) => r[k].key === key && r[k].mark === x.mark,
        );
        if (!id) return r;
        const { [id]: _, ...rest } = r;
        return rest;
      });
      const declined = /canceled before spending/i.test(e?.message || '');
      setItem(key, x.mark, {
        error: declined ? 'Canceled' : e?.message || 'It couldn’t be started.',
      });
      if (declined && approve) throw e;
    }
  }
  /** Request `key`'s pictures and videos into the page its edit left: each
      where the agent marked it, else (an edit that didn't mark it) the
      picture it replaces, by its address. Made or still on the way, each
      shows as being made there and goes in when it's ready (the regen
      poll); one with nowhere to go stays on the canvas. `old`: the edit
      didn't land, so each goes in the picture it replaces, as it was. */
  function placeMade(key, { old = false } = {}) {
    const m = madeRef.current.find((x) => x.key === key);
    if (!m) return;
    const dd = doc.current;
    const add = {};
    for (const x of m.items) {
      // Every spot the agent marked for it: one logo goes in the header and
      // the footer.
      let els = old
        ? [x.at && byId(dd, x.at)].filter(Boolean)
        : [...dd.doc.querySelectorAll(`[${MAKE}="${x.mark}"]`)];
      if (!els.length && x.src.startsWith('facet:asset/'))
        els = [...dd.doc.querySelectorAll(x.kind === 'video' ? 'video' : 'img')]
          .filter((e) => e.getAttribute('src') === x.src)
          .slice(0, 1);
      const ids = els
        .filter(
          (el) => !(old && x.kind === 'video' && el.localName !== 'video'),
        )
        .map((el) => el.getAttribute(ID))
        .filter(Boolean);
      if (!ids.length) {
        setItem(key, x.mark, { lost: true });
        continue;
      }
      for (const id of ids)
        add[id] = x.error
          ? { drop: true, key, mark: x.mark }
          : {
              jobId: x.jobId || null,
              model: x.model.name,
              since: Date.now(),
              kind: x.kind,
              alt: x.alt,
              size: x.size,
              key,
              mark: x.mark,
            };
    }
    if (Object.keys(add).length) setRegen((r) => ({ ...r, ...add }));
  }
  /** Asks the agent for `prompt`: the page's changes saved first; then what
      it makes besides the edit planned, all of it priced and asked once in
      the thread; then the run on the page's node and each picture and
      video beside it, put in the page as they're made. A request for
      pictures alone makes them in place, with no edit. `ctx` is what goes
      with it (DesignAgent): the layer selected and the pictures wired in,
      kept on everything it leads to in the thread; sent again from there,
      the layer it was sent with, if that layer is still there. */
  async function runAgent({
    prompt,
    model,
    effort,
    history: asked,
    thread = [],
    edit: asEdit = false,
    why = '',
    ctx = null,
    mode = 'edit',
    planned = null,
    planKey = null,
    fixes = null,
    left = [],
    carry = false,
  }) {
    if (!agent || agentRun || agentBusy || vary || kind !== 'html')
      return false;
    let quoted = null;
    const again = ctx?.layer?.id ? focusOf(ctx.layer.id) : null;
    let lay = !ctx
      ? focusOff
        ? null
        : focus
      : !ctx.layer
        ? null
        : again && again.path === ctx.layer.path
          ? again
          : ctx.layer;
    // Asked about a layer, however it was sent (not a step a task took).
    if (lay && !carry) didStep('ask');
    // Its element on the page, when that's surely the one it was sent with.
    let selId = lay && (lay === focus || lay === again) ? lay.id : null;
    // A page too long to send whole goes as the part a change is about.
    const long = (base.current?.size_bytes || 0) > PAGE_WHOLE_MAX;
    let sent = ctx || { layer: lay, pics: [] };
    // The pictures attached to this message alone, sent with it before
    // those wired in (and again from the thread).
    const attached = (sent.pics || []).filter((p) => p.attached);
    // What was sent stays in the thread from here on, as Codex and Claude
    // keep it: being read, then asked, then its answer, its run, or why it
    // didn't run. It never goes back to the box.
    const at = new Date().toISOString();
    // A step of the request's task (agentTask.js): one the task takes on
    // its own (`carry`), or a message of the person's, which starts the
    // task or joins the one going.
    const tid = carry
      ? designTask.now()?.id
      : designTask.begin({ id: 'design:' + at, words: prompt }).task.id;
    // (Open while it's read, priced and started: kept here, not in state,
    // since the task looks at it in the same render it starts.)
    stepRef.current = { task: tid, at, jobId: null, open: true };
    const stage = (s) => setPlanning((p) => (p ? { ...p, stage: s } : p));
    // Each wait until it's approved ends at once when it's canceled (what
    // it was waiting for is then let go: a price asked after is declined).
    const turn = (turnRef.current = agentTurn());
    let read = false;
    setViewing(null);
    setAgentBusy(true);
    setPlanning({ prompt, at, stage: 'read', ctx: sent });
    try {
      // What it edits is its newest version (one saved elsewhere since it
      // opened), then saved first (after any save on its way).
      await takeNewest();
      if (!(await turn.step(autosave.flush({ force: true, manual: true }))))
        throw new Error(
          'The page couldn’t be saved first, so nothing was sent.',
        );
      // What it edits is saved: nothing changes the page now.
      startingRef.current = lockedRef.current = true;
      const plan = await turn.step(
        planMedia(prompt, asked, {
          thread,
          answer: !asEdit,
          sel: selId,
          focusText: lay?.text || null,
          attached,
          long,
        }),
      );
      read = true;
      // Nothing selected on a long page: the part the plan says it's
      // about, shown with the message as if it had been.
      if (plan.partId && !lay) {
        lay = focusOf(plan.partId);
        selId = lay ? plan.partId : null;
        if (lay) {
          sent = { ...sent, layer: lay };
          setPlanning((p) => (p ? { ...p, ctx: sent } : p));
        }
      }
      // More than the page: Claude works on it with Fil's tools, as the
      // canvas's chat does (server/designChat.js), asked first as any paid
      // run is (or started within what's allowed); its reply comes in the
      // thread as it works, and the page's change it ends with is made as
      // this page's edit, the task's next step (below).
      if (plan.work) {
        startingRef.current = lockedRef.current = false;
        stage('price');
        const most = work.host?.price || 0;
        const yes = await turn.step(
          approval.ask({
            prompt,
            ctx: sent,
            work: true,
            model: 'Claude',
            minimum: Math.min(1, most),
            maximum: most,
            left: taskLeft(),
            loop: taskLoop(),
          }),
        );
        if (!yes)
          throw Object.assign(new Error('Canceled before spending anything.'), {
            canceled: true,
            plain: true,
          });
        turn.lock();
        stage('start');
        // What its paid runs may start unasked: as the canvas's chat sends
        // it, within what the task has left (a loop's budget is the OK).
        const ap = loopApproval(
          approvalOf(signedIn, designChat(threadKey)),
          taskLoop(),
        );
        const auto =
          ap.mode === 'ask'
            ? 0
            : Math.min(ap.cap, Math.max(0, taskLeft() - most));
        const { messageId, replyId } = await turn.step(
          work.send(prompt, {
            auto,
            uploads: attached.map((p) => p.id),
            design: {
              ...(lay?.text ? { layer: String(lay.text).slice(0, 2500) } : {}),
              ...(thread.length ? { said: saidText(thread) } : {}),
              // Claude Opus when that's the Claude picked; else the chat's.
              ...(model?.id === 'claude-opus-5-6' ? { model: model.id } : {}),
              effort: ['low', 'medium', 'high'].includes(effort)
                ? effort
                : 'medium',
            },
          }),
        );
        workSent.current.set(messageId, { ctx: sent, at, task: tid });
        if (stepRef.current?.at === at) stepRef.current.work = messageId;
        // What it holds counts as the task's, as an edit's does.
        if (replyId) taskRan({ jobs: [replyId] });
        return true;
      }
      // A question: answered in the thread, free, with nothing saved.
      if (plan.reply || plan.failed) {
        startingRef.current = lockedRef.current = false;
        if (plan.failed)
          throw Object.assign(
            new Error('The agent couldn’t answer just now.'),
            { answer: true },
          );
        setAnswers((a) => [
          ...a,
          {
            key: 'said-' + Date.now(),
            prompt,
            reply: plan.reply,
            ...(plan.open ? { open: plan.open } : {}),
            ...(plan.reads ? { read: readList(plan.reads) } : {}),
            at,
            ctx: sent,
          },
        ]);
        return true;
      }
      // A page of the site deleted, asked first (free), as Pages deletes
      // one: the home page and unsaved pages are refused with why. This
      // one deleted, the home page opens on its Agent tab, the turn there.
      if (plan.remove) {
        startingRef.current = lockedRef.current = false;
        const bare = (n) =>
          String(n || '')
            .trim()
            .toLowerCase();
        const target = (studio.list || []).find(
          (p) =>
            p.kind === 'page' &&
            p.site === studio.list.find((x) => x.key === me)?.site &&
            bare(p.name) === bare(plan.remove.name),
        );
        if (!target)
          throw new Error(`This site has no ${plan.remove.name} page.`);
        const here = target.key === me;
        const keep = (patch, where = threadKey) => {
          const kept = {
            key: 'removed-' + Date.now(),
            prompt,
            name: target.name,
            page: target.key,
            removed: true,
            at,
            ctx: sent,
            ...patch,
          };
          if (where === threadKey) setPagesMade((list) => [...list, kept]);
          else keepThread(where, { pages: [...keptThread(where).pages, kept] });
        };
        if (target.home) {
          keep({
            error: `${target.name} is the home page. Set another page as the home page in Pages first.`,
          });
          return true;
        }
        const yes = await turn.step(
          approval.ask({
            prompt,
            ctx: sent,
            remove: { name: target.name, here },
          }),
        );
        if (!yes)
          throw Object.assign(new Error('Canceled before spending anything.'), {
            canceled: true,
            plain: true,
          });
        turn.lock();
        stage('start');
        let r;
        try {
          r = await studio.remove(target.key, {
            unlink: true,
            raise: true,
            agent: here,
          });
        } catch (e) {
          keep({
            error: e?.message || `The ${target.name} page couldn’t be deleted.`,
          });
          return true;
        }
        if (!r) keep({ error: `The ${target.name} page couldn’t be deleted.` });
        else keep({}, here && r.home ? r.home : threadKey);
        return true;
      }
      // A new page of the site: made below this one, nothing here changed.
      if (plan.page) {
        startingRef.current = lockedRef.current = false;
        if (why) throw new Error(why);
        stage('price');
        const made = await turn.step(
          studio.create({
            mode: 'ai',
            stay: true,
            from: base.current,
            opened: asset,
            name: plan.page.name,
            prompt: plan.page.prompt,
            unsaved: false,
            system: isSystem ? studio.current : sys?.node || null,
            model: model.id,
            effort,
            // Linked from the footer too, when that was asked for.
            links: plan.page.footer ? ['footer'] : [],
            // …and made from the skills and links read for it.
            ...(plan.reads ? { reads: plan.reads } : {}),
            // Its cost, asked in the agent's thread.
            approve: (q) => {
              if (turn.canceled) return Promise.resolve(false);
              const least = q.minimum ?? q.maximum;
              return approval
                .ask({
                  ...q,
                  prompt,
                  ctx: sent,
                  model: q.model || model.name,
                  plan: !!model.plan,
                  page: plan.page,
                  edit: 0,
                  media: [],
                  minimum: least,
                  maximum: q.maximum,
                  left: taskLeft(),
                  loop: taskLoop(),
                })
                .then((yes) => {
                  quoted = yes
                    ? {
                        ...q,
                        minimum: least,
                        maximum: q.maximum,
                        auto: yes === 'auto',
                      }
                    : null;
                  if (yes) {
                    turn.lock();
                    stage('start');
                  }
                  return yes;
                });
            },
          }),
        );
        if (!made?.key)
          throw new Error(`The ${plan.page.name} page couldn’t be started.`);
        taskRan({ jobs: made.jobId ? [made.jobId] : [] });
        // What else was asked with it, which its own run can't make: its
        // footer's link where the site's footer isn't a component, and a
        // change on another page. Each goes to that page's agent as a
        // message of its own (its cost asked there): this page's now, another
        // page's when it's opened.
        const pageName = made.name || plan.page.name;
        const follow = new Map();
        const addFollow = (key, text) =>
          key && follow.set(key, [...(follow.get(key) || []), text]);
        if (plan.page.footer && made.footer === false)
          addFollow(
            threadKey,
            `Add a link to the ${pageName} page (${pageSlug(pageName).replace(/-page$/, '') || 'page'}.html) in this page’s footer.`,
          );
        const on =
          plan.page.also &&
          plan.page.alsoOn &&
          (studio.list || []).find(
            (p) =>
              p.kind === 'page' &&
              p.name === plan.page.alsoOn &&
              p.key !== threadKey,
          );
        if (plan.page.also) addFollow(on ? on.key : threadKey, plan.page.also);
        for (const [key, texts] of follow)
          keepThread(key, {
            next: [
              ...keptThread(key).next,
              {
                prompt: texts.join(' '),
                at: new Date().toISOString(),
                from: pageName,
              },
            ],
          });
        const also = plan.page.also
          ? {
              text: plan.page.also,
              on: on ? on.name : title || pageTitle(),
              key: on ? on.key : threadKey,
              here: !on,
            }
          : null;
        setPagesMade((list) => [
          ...list,
          {
            key: 'page-' + (made.jobId || made.key),
            prompt,
            name: pageName,
            page: made.key,
            jobId: made.jobId || null,
            model: made.model || model.name,
            about: plan.page.prompt,
            at,
            ctx: sent,
            approved: quoted,
            ...(also ? { also } : {}),
            ...(plan.reads ? { read: readList(plan.reads) } : {}),
          },
        ]);
        return true;
      }
      // Plan mode: the change comes back as a plan to read first; a reply
      // refines it (the conversation holds it), and Build it runs it, the plan
      // going with the edit (`planned`).
      if (mode === 'plan' && !planned && !fixes) {
        startingRef.current = lockedRef.current = false;
        stage('plan');
        const dd = doc.current;
        const p = await turn.step(
          agent.writePlan({
            prompt,
            focus: lay?.text || null,
            title: dd.doc.title || '',
            look: lookOf(dd.doc.head?.outerHTML || ''),
            outline: pageOutline(dd.doc),
            thread,
            making: plan.items?.length
              ? makingText(plan.items, plan.pictures)
              : '',
            ...(plan.reads ? { reads: plan.reads } : {}),
          }),
        );
        setAnswers((a) => [
          ...a,
          {
            key: 'plan-' + Date.now(),
            prompt,
            reply: p.summary || 'Here’s the plan.',
            plan: p,
            at,
            ctx: sent,
          },
        ]);
        return true;
      }
      // An edit that can't run now (a key, the model): why.
      if (why && plan.edit) throw new Error(why);
      // The wired pictures it looks at go with it in the thread too.
      sent = withLooked(sent, plan.look);
      setPlanning((p) => (p ? { ...p, ctx: sent } : p));
      const items = plan.items;
      // Directions to compare: Claude names two to four takes on the
      // request, each made by an edit of its own from this page and kept
      // off it, all at one price asked once (always asked: they cost an
      // edit each). They open side by side over the stage, and the one
      // used lands as an edit does (pickDirection).
      const n = directionsOf(mode);
      if (n > 1 && !planned && !fixes && plan.edit) {
        stage('directions');
        const dd = doc.current;
        const dirs = await turn.step(
          agent.directions({
            n,
            prompt,
            focus: lay?.text || null,
            title: dd.doc.title || '',
            look: lookOf(dd.doc.head?.outerHTML || ''),
            outline: pageOutline(dd.doc),
            thread,
            ...(plan.reads ? { reads: plan.reads } : {}),
          }),
        );
        stage('price');
        const all = (q) => {
          if (turn.canceled) return Promise.resolve(false);
          const most = q.maximum * dirs.length,
            least = (q.minimum ?? q.maximum) * dirs.length;
          const short = agent.whyNot?.(model, most);
          if (short) return Promise.reject(new Error(short));
          return approval
            .ask({
              ...q,
              prompt,
              ctx: sent,
              model: model.name,
              plan: !!model.plan,
              editing: true,
              edit: most,
              editMin: least,
              media: [],
              minimum: least,
              maximum: most,
              variants: dirs.length,
            })
            .then((yes) => {
              quoted = yes
                ? { ...q, minimum: least, maximum: most, variants: dirs.length }
                : null;
              if (yes) {
                turn.lock();
                stage('start');
              }
              return yes;
            });
        };
        const from = base.current;
        const text = serialize(doc.current);
        const list = [];
        for (let i = 0; i < dirs.length; i++) {
          const jobId = await turn.step(
            agent.run({
              asset: from,
              opened: asset,
              prompt,
              model,
              effort,
              focus: lay?.text || null,
              ...(long && selId
                ? { part: partOf(byId(doc.current, selId)) }
                : {}),
              history: asked,
              attached: attached.map((p) => p.id),
              look: plan.look,
              brief: directionText(dirs[i], i, dirs.length),
              ...(plan.reads ? { reads: plan.reads } : {}),
              candidate: true,
              // One price for them all, asked with the first.
              approve: i ? () => Promise.resolve(true) : all,
            }),
          );
          if (!jobId) {
            if (!list.length) throw new Error('The agent couldn’t start.');
            break;
          }
          list.push({ jobId, name: dirs[i].name, brief: dirs[i].brief });
        }
        taskRan({ jobs: list.map((x) => x.jobId) });
        const key = 'vary-' + Date.now();
        setVariants((v) => [
          ...v,
          {
            key,
            prompt,
            at,
            ctx: sent,
            from: from.id,
            model: model.name,
            list,
            approved: quoted,
          },
        ]);
        setVary({ key, from, base: text });
        setComparing(key);
        return true;
      }
      const extra = items.reduce((n, x) => n + x.cost, 0);
      // The key for what it makes, before asking.
      const short =
        items.length &&
        (items[0].kind === 'video' ? videos : images).whyNot(
          items[0].model,
          extra,
        );
      if (short) throw new Error(short);
      stage('price');
      // Asked once, for all of it: the edit's least to most, and each
      // picture and video at its one price.
      const ask = (q, total) => {
        if (turn.canceled) return Promise.resolve(false);
        const least = (plan.edit ? (q.minimum ?? q.maximum) : 0) + extra;
        return approval
          .ask({
            ...q,
            prompt,
            ctx: sent,
            model: model.name,
            plan: !!model.plan,
            editing: !!plan.edit,
            edit: plan.edit ? q.maximum : 0,
            editMin: q.minimum ?? q.maximum,
            media: items,
            minimum: least,
            maximum: total,
            left: taskLeft(),
            loop: taskLoop(),
          })
          .then((yes) => {
            quoted = yes
              ? {
                  ...q,
                  minimum: least,
                  maximum: total,
                  media: items.length,
                  auto: yes === 'auto',
                }
              : null;
            if (yes) {
              turn.lock();
              stage('start');
            }
            return yes;
          });
      };
      if (!plan.edit) {
        // Pictures alone: the first asks for them all, the rest go at the
        // price shown, each made in the picture it replaces.
        const key = 'media-' + Date.now();
        changeMade((list) => [
          ...list,
          { key, prompt, edit: false, approved: null, items, at, ctx: sent },
        ]);
        taskRan({ media: [key] });
        startingRef.current = lockedRef.current = false;
        try {
          await turn.step(
            makeItem(key, items[0], {
              approve: (q) => ask(q, extra),
              now: true,
            }),
          );
        } catch (e) {
          changeMade((list) => list.filter((m) => m.key !== key));
          throw e;
        }
        // The first couldn't start before it was asked: nothing was
        // approved, so the rest don't start either, and the thread says why.
        if (!quoted) {
          const first = madeRef.current.find((m) => m.key === key)?.items[0];
          changeMade((list) => list.filter((m) => m.key !== key));
          throw new Error(first?.error || 'It couldn’t be started.');
        }
        changeMade((list) =>
          list.map((m) => (m.key === key ? { ...m, approved: quoted } : m)),
        );
        for (const x of items.slice(1)) makeItem(key, x, { now: true });
        return true;
      }
      const jobId = await turn.step(
        agent.run({
          asset: base.current,
          opened: asset,
          prompt,
          model,
          effort,
          focus: lay?.text || null,
          // (On a long page, where the part is in the file.)
          ...(long && selId ? { part: partOf(byId(doc.current, selId)) } : {}),
          history: asked,
          attached: attached.map((p) => p.id),
          look: plan.look,
          // What's made alongside it, and where each goes.
          ...(items.length ? { making: makingText(items, plan.pictures) } : {}),
          // The plan it builds, as approved (plan mode).
          ...(planned ? { brief: planText(planned) } : {}),
          // …and the skills and links read for it.
          ...(plan.reads ? { reads: plan.reads } : {}),
          // On a branch, kept off the page's node: it lands on the branch.
          ...(branchRef.current ? { candidate: true } : {}),
          // Its cost, asked in the agent's thread, with what it makes.
          approve: (q) => ask(q, q.maximum + extra),
        }),
      );
      if (!jobId) throw new Error('The agent couldn’t start.');
      if (stepRef.current?.at === at) stepRef.current.jobId = jobId;
      taskRan({ jobs: [jobId] });
      // A plan built, or what a look found being fixed (with the findings
      // left unticked), says so.
      if (planKey)
        setAnswers((a) =>
          a.map((x) => (x.key === planKey ? { ...x, built: true } : x)),
        );
      if (fixes)
        setLooks((l) =>
          l.map((x) =>
            x.jobId === fixes
              ? { ...x, fixed: true, ...(left.length ? { left } : {}) }
              : x,
          ),
        );
      setChanged(null);
      if (items.length) {
        changeMade((list) => [
          ...list,
          {
            key: jobId,
            prompt,
            edit: true,
            approved: quoted,
            items,
            at,
            ctx: sent,
          },
        ]);
        for (const x of items) makeItem(jobId, x);
      }
      // The page as sent, for its live view to start from; and the layer it's
      // about, to show it's being worked on.
      setAgentRun({
        jobId,
        prompt,
        model: model.name,
        from: base.current,
        approved: quoted,
        ctx: sent,
        base: serialize(doc.current),
        scope: selId,
        ...(branchRef.current ? { branch: branchRef.current.id } : {}),
        ...(planned ? { brief: planText(planned) } : {}),
        ...(plan.reads ? { read: readList(plan.reads) } : {}),
      });
      return true;
    } catch (e) {
      // Declined, canceled, or it couldn't start: kept in the thread with
      // why, nothing spent, to send again from there (as it was sent, when
      // it was canceled before it was read as a question or a change).
      // Stopped for a message steered in, it's read again with that one.
      const declined =
        !!e?.canceled || /canceled before spending/i.test(e?.message || '');
      if (!(turn.quiet && declined))
        setMissed((m) => [
          ...m,
          {
            jobId: 'ask-' + Date.now(),
            prompt,
            why: declined
              ? 'Nothing was spent'
              : e?.message || 'The agent couldn’t start.',
            canceled: declined,
            answer: !!e?.answer,
            plain: !!e?.plain || (!!e?.canceled && !read && !asEdit),
            at,
            ctx: sent,
          },
        ]);
      return true;
    } finally {
      // Started, the run keeps it locked; else it's free again. Its turn in
      // the thread is what it led to now, in this same render.
      startingRef.current = false;
      if (stepRef.current?.at === at) stepRef.current.open = false;
      if (turnRef.current === turn) turnRef.current = null;
      setPlanning(null);
      setAgentBusy(false);
    }
  }
  /** Uses direction `jobId` of compared request `key`: made the page's
      newest run, it lands as an agent's edit does (and is looked at). */
  async function pickDirection(key, jobId) {
    const v = variants.find((x) => x.key === key);
    if (!v || !agent?.pick || agentRun) return;
    if (base.current?.id !== v.from)
      return void toast(
        'The page has changed since these were made, so they can’t be used now.',
        { bad: true },
      );
    // (On a branch it lands on the branch: the page's node stays as it is.)
    const on = branchRef.current;
    if (!on)
      try {
        await agent.pick(base.current, jobId);
      } catch (e) {
        return void toast(e?.message || 'It couldn’t be used.', { bad: true });
      }
    const i = v.list.findIndex((x) => x.jobId === jobId);
    // The direction used is its task's step's run from here.
    if (stepRef.current?.at === v.at) stepRef.current.jobId = jobId;
    setVariants((list) =>
      list.map((x) => (x.key === key ? { ...x, picked: jobId } : x)),
    );
    setComparing(null);
    setAgentRun({
      jobId,
      prompt: v.prompt,
      model: v.model,
      from: base.current,
      approved: null,
      ctx: v.ctx || null,
      base: vary?.base || serialize(doc.current),
      scope: null,
      ...(on ? { branch: on.id } : {}),
      ...(i >= 0 ? { brief: directionText(v.list[i], i, v.list.length) } : {}),
    });
    setVary(null);
  }
  /** Compared request `key` put away, none used: the page is free again. */
  function putAway(key) {
    setVariants((list) =>
      list.map((x) => (x.key === key ? { ...x, closed: true } : x)),
    );
    setComparing(null);
    if (vary?.key === key) setVary(null);
  }
  // A look on? (The Agent panel's Check results, on unless cleared.)
  const looksOn = () => {
    try {
      return localStorage.getItem('fil.design.agentLook') !== 'off';
    } catch {
      return true;
    }
  };
  /** A look at what run `run`'s edit made (`text`, its page; `list`, the
      layers it changed): the page drawn at a desktop's width and a
      phone's, beside what was asked, for Claude to say whether it did it
      and what's visibly wrong (server/agentPlan.js), free. What it finds
      shows under the run, with Fix these. */
  /* Review this page (pageReview.js): free, and it changes nothing. Its notes
     are pinned to their layers until it's put away. */
  const [review, setReview] = useState(null);
  const [reviewRects, setReviewRects] = useState({});
  async function runReview() {
    if (!agent?.review || kind !== 'html' || status !== 'ready' || review?.busy)
      return;
    setPanel('agent');
    setReview({ busy: true });
    didStep('check');
    try {
      await flushEdit();
      const { layerNames, layerOfNote } = await reviewTools.load();
      const dd = doc.current;
      const r = await agent.review({
        title: dd.doc.title || title || '',
        outline: pageOutline(dd.doc),
        names: layerNames(layersOf(dd)),
        shots: await pageShots(await livify(serialize(dd))),
      });
      const tree2 = layersOf(doc.current);
      setReview({
        ...r,
        notes: (r.notes || []).map((n) => ({
          ...n,
          id: layerOfNote(tree2, n.layer),
        })),
      });
    } catch (e) {
      setReview({
        error: e?.message || 'The page couldn’t be reviewed. Try again.',
      });
    }
  }
  const reviewIds = (review?.notes || []).map((n) => n.id).filter(Boolean);
  useEffect(() => {
    if (!reviewIds.length || !live) return void setReviewRects({});
    let on = true;
    ask({ type: 'rectsOf', ids: reviewIds }).then(
      (r) => on && setReviewRects(r?.rects || {}),
    );
    return () => {
      on = false;
    };
    // (The page changes in place; `ver` says when.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewIds.join(), ver, live, editBp, fw]);
  const goToNote = (id) => {
    if (!id || !byId(doc.current, id)) return;
    setSel([id]);
    reveal(id);
  };
  async function lookAt(run, text, list = []) {
    if (!agent?.look || !looksOn() || kind !== 'html') return;
    const key = run.jobId;
    const put = (patch) =>
      setLooks((l) => [
        ...l.filter((x) => x.jobId !== key),
        { jobId: key, at: new Date().toISOString(), ...patch },
      ]);
    put({ checking: true });
    try {
      const html = await livify(text);
      const shots = await pageShots(html);
      const r = await agent.look({
        prompt: run.prompt,
        focus: run.ctx?.layer?.text || '',
        brief: run.brief || '',
        did: list.length
          ? `Layers it changed: ${list
              .slice(0, 12)
              .map((c) => c.name)
              .join(', ')}.`
          : '',
        shots,
      });
      put({
        ok: !!r.ok,
        summary: r.summary || '',
        issues: r.issues || [],
        fix: r.fix || '',
      });
    } catch (e) {
      put({ error: e?.message || 'It couldn’t be checked.' });
    }
  }
  const agentState = agentRun && agent ? agent.status(agentRun.jobId) : null;
  /** The agent's version `out` (`text`, of `from`) as a new version with what
      was saved from `from` while it worked, or null when nothing was. */
  async function withSavedMeanwhile(from, out, text) {
    let side = histRef.current?.sideOf?.(from, out);
    if (!side) return null;
    try {
      const was = await textOf(from);
      for (let tries = 0; side && tries < 4; tries++) {
        const m = mergedText(kind, was, text, await textOf(side));
        const saved = await onSave({
          asset: side,
          text: m.text,
          auto: true,
          note: 'The agent’s edit, with changes saved while it worked',
          guard: true,
          also: out,
        });
        if (saved?.asset) return { asset: saved.asset, text: m.text };
        if (saved?.moved) keepText(saved.moved.id, saved.text);
        side = saved?.moved || null;
      }
    } catch (e) {
      console.warn(
        'Fil: the agent’s edit couldn’t take in what was saved meanwhile.',
        e,
      );
    }
    return null;
  }
  const landing = useRef(null);
  useEffect(() => {
    if (!agentRun || !agentState) return;
    const st = agentState.status;
    if (['failed', 'nsfw', 'canceled', 'unknown'].includes(st)) {
      const why =
        st === 'canceled'
          ? 'Canceled'
          : agentState.error || 'The agent couldn’t edit the page.';
      if (st !== 'canceled') toast(why, { bad: true });
      setMissed((m) => [
        ...m,
        {
          jobId: agentRun.jobId,
          prompt: agentRun.prompt,
          why,
          canceled: st === 'canceled',
          at: new Date().toISOString(),
          ctx: agentRun.ctx || null,
        },
      ]);
      // What it was making still goes in, in the pictures it replaces.
      placeMade(agentRun.jobId, { old: true });
      setAgentRun(null);
      return;
    }
    if (
      st !== 'completed' ||
      !agentState.asset ||
      landing.current === agentRun.jobId
    )
      return;
    landing.current = agentRun.jobId;
    const run = agentRun;
    let out = agentState.asset;
    (async () => {
      try {
        // On a branch, the edit is the branch's next version, where it is
        // (the page showing it, if it's still on it).
        if (run.branch) {
          const b = branchList().find((x) => x.id === run.branch);
          if (b && b.head === run.from.id) moveBranch(b.id, out.id);
          if (branchRef.current?.id !== run.branch) {
            toast(
              `The agent’s edit is on ${b?.name || 'its branch'}: open it there from the version history.`,
              { quiet: true },
            );
            setHistTick((t) => t + 1);
            placeMade(run.jobId, { old: true });
            return;
          }
        }
        // The file changed some other way meanwhile: keep it, and say where
        // the agent's version is.
        if (base.current.id !== run.from.id) {
          toast(
            'The agent’s edit is saved as a new version. Open it from the version history.',
            { quiet: true },
          );
          setHistTick((t) => t + 1);
          placeMade(run.jobId, { old: true });
          return;
        }
        // A page of a site lands once the canvas has put what it changed in
        // its colours and content into its design system and data, as the
        // version in step with them (finishSite), so what's open is what
        // the canvas shows and the next save goes on from it.
        // (Not a branch's, which is kept off the canvas.)
        const settled = run.branch
          ? null
          : await agent.settled?.(run.jobId).catch(() => null);
        if (settled?.asset?.id) out = settled.asset;
        if (base.current.id !== run.from.id) {
          toast(
            'The agent’s edit is saved as a new version. Open it from the version history.',
            { quiet: true },
          );
          setHistTick((t) => t + 1);
          placeMade(run.jobId, { old: true });
          return;
        }
        let text =
          settled?.text ?? (await pageText({ id: out.id, url: out.url }));
        let before = doc.current;
        {
          // Someone saved while it worked: their changes and its edit go
          // together on top of theirs, so neither drops out.
          const both = run.branch
            ? null
            : await withSavedMeanwhile(run.from, out, text);
          if (both) {
            out = both.asset;
            text = both.text;
          }
          base.current = out;
          await swapTo(text, { saved: true });
        }
        // (A branch's stays off the page's node.)
        if (!run.branch) await agent.adopt?.(run.from, out);
        const list = changedLayers(before, doc.current);
        // Its pictures and videos, where it marked them.
        placeMade(run.jobId);
        setChanged(list);
        setFlash(list.map((c) => c.id));
        setTimeout(() => setFlash([]), 3000);
        setHistTick((t) => t + 1);
        onSaved?.({ asset: out }, text);
        // Then a look at what it made, as a person would see it.
        lookAt(run, text, list);
      } catch (e) {
        toast(e?.message || 'The agent’s edit couldn’t be opened.', {
          bad: true,
        });
      } finally {
        setAgentRun(null);
      }
    })();
    // The run's state is what moves it on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentRun?.jobId, agentState?.status, agentState?.asset?.id]);
  const [flash, setFlash] = useState([]);

  /* ---------- design systems ---------- */
  const isSystem =
    base.current?.mime_type === SYSTEM_MIME || asset.mime_type === SYSTEM_MIME;
  // It saves itself as changes settle (never mid-typing, while the agent
  // works, or while an earlier version is shown); a design system less
  // often, since each of its saves brings its pages up to date.
  const autosave = useAutosave({
    dirty: dirty && status === 'ready',
    change: hist.current.done.at(-1),
    save,
    active,
    ready: () =>
      !editingRef.current && !lockedRef.current && !savingRef.current,
    gap: isSystem ? 60000 : 30000,
  });
  // (Pages:) the site's links change in its files only once each open file
  // has saved (DesignStudio's savedFirst).
  useEffect(
    () => studio?.register?.(pageKey, () => autosave.flush({ force: true })),
    [pageKey, !!studio],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  // Which system the page names (its tokens' data-system), then reading it.
  const tokensEl = () =>
    doc.current?.doc.querySelector('style[data-fil-tokens]') || null;
  useEffect(() => {
    if (status !== 'ready' || kind !== 'html') return;
    if (isSystem) return setSys({ self: true });
    const s0 = systemRef.current;
    if (!s0) {
      setSysKnown(true);
      return setSys(null);
    }
    let on = true;
    s0.of(
      base.current,
      tokensEl()?.getAttribute('data-system') || madeSys.current,
    )
      .then((r) => on && setSys(r))
      .catch(() => on && setSys(null))
      .finally(() => on && setSysKnown(true));
    return () => {
      on = false;
    };
    // Read again when asked (sysTick), after a new version, and when the
    // canvas's systems change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, sysTick, histTick, isSystem, kind, siteStamp]);
  // A system being made on the canvas: look again until it's there.
  useEffect(() => {
    if (!sys?.pending) return;
    const t = setInterval(() => setSysTick((n) => n + 1), 3000);
    return () => clearInterval(t);
  }, [sys?.pending]);
  // The open file's own tokens (live as they're edited), and the system's.
  const docTokens = useMemo(() => {
    const el = tokensEl();
    return el ? cssToTokens(el.textContent) : [];
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver, status]);
  const sysTokens = useMemo(
    () => (isSystem ? docTokens : sys?.text ? tokensOf(sys.text) : []),
    [isSystem, docTokens, sys?.text],
  );
  // Every variable the page's own stylesheets declare for the whole page:
  // its design system when it has no shared one.
  const pageTokens = useMemo(
    () =>
      doc.current && kind === 'html'
        ? pageTokensOf(ownStyles(doc.current).map((el) => el.textContent))
        : [],
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ver, status, kind],
  );
  // Whether it has ever had them (else the banner offers to use them).
  const adopted = !!tokensEl()?.getAttribute('data-system');
  const assetSystem = isSystem
    ? {
        name: systemName(`<title>${doc.current?.doc.title || ''}</title>`),
        tokens: docTokens,
      }
    : sys?.text
      ? // What the page uses: its copy, once it has one.
        {
          name: sys.name,
          tokens: adopted && docTokens.length ? docTokens : sysTokens,
        }
      : sys?.pending
        ? { name: sys.name, tokens: [], pending: true }
        : pageTokens.length
          ? { name: 'This page', tokens: pageTokens, own: true }
          : null;
  const same = (a, b) =>
    tokensToCss(a, { comments: false }) === tokensToCss(b, { comments: false });
  // A page whose tokens aren't its system's (or that has none yet), not
  // counting those changed here, which the system takes on save.
  const mine = (list) =>
    list.filter(
      (t) => !editedVars.current.has(t.name) && !goneVars.current.has(t.name),
    );
  /** The system's tokens taken into the page (with those changed here
      kept, those renamed or deleted here left out), as one step; where the
      page uses one the system no longer has, its new name or its value. */
  function takeSystemTokens() {
    const next = mergeTokens(
      sysTokens.filter((t) => !goneVars.current.has(t.name)),
      docTokens.filter((t) => editedVars.current.has(t.name)),
    );
    const own = new Set(
      pageTokensOf(
        ownStyles(doc.current)
          .filter((el) => !el.hasAttribute('data-fil-tokens'))
          .map((el) => el.textContent),
      ).map((t) => t.name),
    );
    const moves = tokenMoves(docTokens, next, renamesOf(sys?.text || ''), own);
    return writeTokens(next, {
      node: sys?.node,
      extra: Object.keys(moves).length ? toks.moveOps(moves) : [],
    });
  }
  // Variables added, renamed, deleted, described (editorTools.js).
  const toks = tokenTools({
    doc,
    kind,
    isSystem,
    tokensEl,
    docTokens,
    pageTokens,
    ownStyles,
    writeTokens,
    commit,
    editedVars,
    goneVars,
    toast,
    loadPageInfo,
  });
  api.tokens = toks;
  // How many of the page's colours and fonts aren't variables yet, while
  // the Page panel shows.
  const rawVars = useMemo(
    () =>
      kind === 'html' && !isSystem && !primary && doc.current
        ? makeVariables(varItems(), pageTokens).count
        : 0,
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ver, status, primary, pageTokens, isSystem, kind],
  );
  const outdated =
    !isSystem &&
    !!sys?.text &&
    sysTokens.length > 0 &&
    !same(mine(docTokens), mine(sysTokens));
  /* A system's changes not yet saved, for the pages and apps it feeds to
     show while they're open: the file as it is, a moment after each change,
     until it's saved (its pages updated with it) or its changes go. */
  const draftRef = useRef(onDraft);
  draftRef.current = onDraft;
  const saveRef = useRef(null);
  saveRef.current = save;
  useEffect(() => {
    if (!isSystem || status !== 'ready' || !draftRef.current) return;
    if (!dirty && !saving) return void draftRef.current(null);
    const t = setTimeout(
      () =>
        doc.current &&
        draftRef.current?.({
          text: serialize(doc.current),
          save: () => saveRef.current(),
        }),
      250,
    );
    return () => clearTimeout(t);
  }, [ver, dirty, saving, isSystem, status]);
  useEffect(() => () => draftRef.current?.(null), []);
  // A page's system's changes not yet saved, shown over the page in its
  // frame only (bridge.js): never in its file, its undo or what it saves.
  // Without a tokens block it doesn't take the system's tokens, so only
  // its components' CSS shows.
  const draftShown = useDraftLook(
    drafts,
    !isSystem && kind === 'html' ? sys : null,
    { active: !asleep, tokens: !!tokensEl() },
  );
  /* Try a look (looks.js): shown over every frame as a draft of the system
     is, nothing saved, until it's kept. */
  const [tryLook, setTryLook] = useState(null);
  const look = tryLook || draftShown;
  const lookBase = () =>
    isSystem ? docTokens : sysTokens.length ? sysTokens : docTokens;
  function showLook(l) {
    const changed = lookTokens(lookBase(), l);
    setTryLook({
      look: l,
      changed,
      css: tokensToCss(changed, { comments: false }),
      fonts: [fontLink(l.head), fontLink(l.body)],
    });
    didStep('look');
  }
  async function keepLook() {
    const t = tryLook;
    if (!t) return;
    const fontOps = () => fontLinkOps(null);
    const addFonts = (text) => {
      let out = text;
      for (const href of t.fonts)
        if (!out.includes(href.replace(/&/g, '&amp;')) && !out.includes(href))
          out = out.replace(
            /<\/head>/i,
            `<link rel="stylesheet" href="${href.replace(/&/g, '&amp;')}">\n</head>`,
          );
      return out;
    };
    // A site's system: every page follows, and one Undo takes it back.
    if (!isSystem && sys?.asset && sys.text && system?.save) {
      const was = sys.text;
      const put = async (text, note) => {
        const saved = await system.save(sys.asset, text, note, sys.node);
        let others = 0;
        if (saved?.asset && system.updatePages) {
          const r = await system.updatePages(
            saved.asset,
            text,
            new Set([
              ...(studio?.dirty || []),
              ...(studio?.current ? [studio.current] : []),
            ]),
          );
          studio?.refresh?.([sys.node, ...r.keys].filter(Boolean));
          others = r.updated;
        }
        taking.current = true;
        setSysTick((n) => n + 1);
        return others;
      };
      try {
        const others = await put(
          addFonts(
            withGuide(sys.text, mergeTokens(tokensOf(sys.text), t.changed)),
          ),
          `The ${t.look.name} look`,
        );
        setTryLook(null);
        toast(
          `${sys.name} has the ${t.look.name} look${others ? `, and ${others === 1 ? '1 other page' : `${others} other pages`} with it` : ''}.`,
          {
            quiet: true,
            action: {
              label: 'Undo',
              run: () =>
                put(was, `Back from the ${t.look.name} look`).catch((e) =>
                  toast(e?.message || 'That couldn’t be undone.', {
                    bad: true,
                  }),
                ),
            },
          },
        );
      } catch (e) {
        toast(e?.message || 'The look couldn’t be kept. Try again.', {
          bad: true,
        });
      }
      return;
    }
    // A page or a system on its own: one undo step here.
    setTryLook(null);
    const head = doc.current?.doc?.head?.getAttribute(ID);
    const links = head
      ? t.fonts
          .filter(
            (href) =>
              ![...doc.current.doc.querySelectorAll('link[href]')].some(
                (l) => l.getAttribute('href').replace(/&amp;/g, '&') === href,
              ),
          )
          .map((href) => ({
            t: 'insert',
            parent: head,
            before: null,
            h: stamp(
              doc.current,
              `<link rel="stylesheet" href="${href.replace(/&/g, '&amp;')}">`,
            ),
          }))
      : [];
    writeTokens(mergeTokens(docTokens, t.changed), {
      extra: [...links, ...fontOps()],
    });
  }

  /* ---------- the site's stage, shared ---------- */
  // This page as it is now, for its previews (its other breakpoints, Play,
  // and the other pages' editors): a moment after each change.
  const published = useRef(null);
  const publishDoc = useCallback(async () => {
    const dd = doc.current;
    if (!rowsMode || !dd) return;
    const seq = opSeq.current;
    const html = await livify(previewHtml(dd));
    published.current = html;
    stageStore.setPaperWidth(me, html);
    stageStore.setDoc(me, html, seq, docEpoch.current);
  }, [rowsMode, livify, me, stageStore]);
  // Its changes reach its previews as they're made (in place, as in its
  // frame); the whole document follows a moment later, for Play and the
  // other pages' editors (a preview that has every change already keeps
  // the page it shows).
  opBus.current = rowsMode
    ? (seq, ops) => stageStore.sendOps(me, seq, ops)
    : null;
  useEffect(() => {
    if (!rowsMode || status !== 'ready') return;
    const t = setTimeout(publishDoc, published.current == null ? 0 : 400);
    return () => clearTimeout(t);
  }, [rowsMode, status, ver, publishDoc]);
  useEffect(() => () => stageStore?.setDoc(me, null), [stageStore, me]);
  // Text being typed shows in the other breakpoints as it's typed: a copy
  // of the file with it, never the file itself (that takes it when typing
  // ends, as one step).
  const typedIn = useRef(null);
  function publishTyping(id, html) {
    const dd = doc.current;
    if (!dd || !editingRef.current || !byId(dd, id)) return;
    typedIn.current = id;
    opBus.current?.(nextSeq(), [
      { t: 'html', id, h: cleanTyped(dd, id, html) },
    ]);
  }
  /** Typing let go of without a change: its previews show the text as the
      file has it again. */
  function unpublishTyping(id) {
    const el = typedIn.current === id && doc.current && byId(doc.current, id);
    typedIn.current = null;
    if (el) opBus.current?.(nextSeq(), [{ t: 'html', id, h: el.innerHTML }]);
  }
  // The scene drawn under the stage while this page is shown: where each
  // frame of the site is, and which one is live here.
  const lookCss = look?.css || '';
  const lookFonts = (look?.fonts || []).join('\n');
  const scene = useMemo(
    () =>
      rowsMode && world && stageRect
        ? {
            key: me,
            frames: world.frames,
            editable:
              live && status === 'ready' && !asleep ? { key: me, bp } : null,
            rect: stageRect,
            look: lookCss
              ? { css: lookCss, fonts: lookFonts ? lookFonts.split('\n') : [] }
              : null,
          }
        : null,
    [
      rowsMode,
      world,
      stageRect,
      me,
      live,
      status,
      asleep,
      bp,
      lookCss,
      lookFonts,
    ],
  );
  useLayoutEffect(() => {
    if (scene && active && !asleep) stageStore.setScene(scene);
  }, [scene, active, asleep, stageStore]);
  // Opened from Pages (or a link): the stage goes to its row; from one of
  // its frames on the stage, it stays, at the breakpoint clicked.
  const [goRow, setGoRow] = useState(0);
  // (Done once per request: waking again isn't a request.)
  const wentRow = useRef(0);
  const shownSeq = useRef(null);
  useEffect(() => {
    if (!rowsMode || asleep || !show || shownSeq.current === show.seq) return;
    shownSeq.current = show.seq;
    const to = show.bp || bp;
    if (show.at) pendingHit.current = { x: show.at[0], y: show.at[1], bp: to };
    if (show.bp && show.bp !== bp) {
      setCustom(null);
      setBp(show.bp);
    }
    if (!show.stay) setGoRow((n) => n + 1);
    // Each time it's opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show?.seq, asleep, rowsMode]);
  useEffect(() => {
    if (
      !goRow ||
      goRow === wentRow.current ||
      !stageSize[0] ||
      !myRow ||
      status !== 'ready' ||
      asleep
    )
      return;
    wentRow.current = goRow;
    // A suspended WebKit animation can leave a newly selected page far
    // outside the viewport. Anchor imported artboards immediately.
    zoomToPage({ animate: !!sharedCam && !originalW && !document.hidden });
    // Once the stage and the site are laid out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goRow, stageSize[0] > 0, !!myRow, asleep, status]);
  /* ---------- Copy as code ---------- */
  /** Layer `id` for a developer: its code with what it needs, library
      pictures by links that work outside Fil. */
  async function copyCode(how, id) {
    const dd = doc.current;
    const el = id && byId(dd, id);
    if (!el) return;
    // What the page's own CSS gives it, as the frame reads it.
    const [got, { asCss, asReact, asHtml }] = await Promise.all([
      ask({ type: 'cssFor', id, own: how === 'copycss' }),
      codeTools.load(),
    ]);
    const o = {
      sheet: dd.sheet,
      tokens: [...docTokens, ...pageTokens, ...sysTokens],
      parts: SHEET_PARTS.filter((p) => p.id !== 'wide'),
      rules: got?.css || '',
    };
    try {
      const text =
        how === 'copycss'
          ? asCss(el, o)
          : await livify(unstamp(el.outerHTML)).then((h) =>
              how === 'copyreact' ? asReact(h, name(id), o) : asHtml(h, o),
            );
      if (!(await copyText(text)))
        throw new Error('It couldn’t be copied. Try again.');
      toast(
        how === 'copycss'
          ? `Copied ${name(id)}’s CSS.`
          : how === 'copyreact'
            ? `Copied ${name(id)} as a React component.`
            : `Copied ${name(id)} as HTML.`,
        { quiet: true },
      );
    } catch (e) {
      toast(e?.message || 'It couldn’t be copied. Try again.', { bad: true });
    }
  }
  /* ---------- Export: a picture of it ---------- */
  /** The page as it is this moment, at the size edited, as a picture (a PNG
      to crop or save, a JPEG for a PDF): { blob, scale }. */
  async function drawnPage(png = true) {
    await flushEdit();
    const dd = doc.current;
    const html = await livify(serialize(dd));
    const scale = scaleFor(fh);
    return {
      blob: await pagePicture(html, { width: fw, height: bpDef.h, scale, png }),
      scale,
    };
  }
  /** Layer `id`'s picture, a PNG. */
  async function drawnLayer(id) {
    const rect = (await ask({ type: 'rectsOf', ids: [id] }))?.rects?.[id];
    if (!rect) throw new Error('That layer has nothing to show here.');
    const { blob, scale } = await drawnPage();
    return cropPicture(blob, rect, scale);
  }
  const sizeName = () => BREAKPOINTS.find((b) => b.id === editBp)?.label;
  const pageFileName = () => title || asset.name || 'page';
  const pictured = async (run, done) => {
    toast('Drawing it. This takes a few seconds.', { quiet: true });
    try {
      const out = await run();
      done(out);
    } catch (e) {
      toast(e?.message || 'That couldn’t be drawn. Try again.', { bad: true });
    }
  };
  function exportAs(how, id = selRef.current.at(-1)) {
    if (how === 'png')
      return pictured(
        () => drawnPage(),
        ({ blob }) => {
          savePicture(blob, exportName(pageFileName(), sizeName(), 'png'));
          toast('Saved a picture of the page.', { quiet: true });
        },
      );
    if (how === 'pdf')
      return pictured(
        async () => {
          if (doc.current?.kind === 'svg') {
            await flushEdit();
            const root = doc.current.root;
            const dimensions = physicalSize(root);
            if (!dimensions)
              throw Error('Set a valid SVG size before exporting a PDF.');
            const svg = serialize(doc.current);
            const paper = await choosePaper(root, dimensions);
            if (!paper) return null;
            const { width, height } = paper;
            const reply = await fetch('/api/vector-pdf', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                svg,
                width,
                height,
              }),
            });
            if (!reply.ok)
              throw Error(
                'Use self-contained vector shapes and outline text before exporting a vector PDF.',
              );
            return reply.blob();
          }
          const { blob, scale } = await drawnPage(false);
          return pictureAsPdf(blob, scale);
        },
        (blob) => {
          if (!blob) return;
          savePicture(blob, exportName(pageFileName(), sizeName(), 'pdf'));
          toast('Saved a PDF of the page.', { quiet: true });
        },
      );
    if (how === 'layer')
      return pictured(
        () => drawnLayer(id),
        (blob) => {
          savePicture(
            blob,
            exportName(`${pageFileName()} ${name(id)}`, sizeName(), 'png'),
          );
          toast(`Saved a picture of ${name(id)}.`, { quiet: true });
        },
      );
    if (how === 'copy') {
      // (In the click itself: the browser holds its place for the picture.)
      toast('Drawing it. This takes a few seconds.', { quiet: true });
      return copyPicture(drawnLayer(id)).then(
        () => toast('Copied as a picture.', { quiet: true }),
        (e) =>
          toast(e?.message || 'That couldn’t be copied. Try Export as PNG.', {
            bad: true,
          }),
      );
    }
    if (how === 'keep' || how === 'keepLayer')
      return pictured(
        async () => {
          const blob =
            how === 'keep' ? (await drawnPage()).blob : await drawnLayer(id);
          const base2 =
            how === 'keep' ? pageFileName() : `${pageFileName()} ${name(id)}`;
          return images.keepOnCanvas(
            base.current,
            new File([blob], exportName(base2, sizeName(), 'png'), {
              type: 'image/png',
            }),
          );
        },
        () => toast('It’s on the canvas, beside the page.', { quiet: true }),
      );
  }
  /** Play: the page in full, at the breakpoint edited. */
  async function togglePlay() {
    if (play) return setPlay(null);
    await flushEdit();
    setPvHover(null);
    // As it is this moment, typing and all.
    const dd = doc.current;
    const html = dd ? await livify(serialize(dd)) : null;
    if (rowsMode) publishDoc();
    setPlay({ bp: editBp, html });
  }
  // Played, however it was opened (P, View, the bar, the guide's Show me).
  useEffect(() => {
    if (play) didStep('play');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!play]);
  useEffect(() => {
    if (!live) return;
    post({ type: 'look', css: look?.css || '', fonts: look?.fonts || [] });
    // The Page panel reads the page as it shows now.
    const t = setTimeout(loadPageInfo, 60);
    return () => clearTimeout(t);
  }, [live, look, post, loadPageInfo]);
  // The system saved from here: this page, with changes of its own, wasn't
  // updated with the others, so the system's tokens and components come in
  // as one more change, as the preview showed them.
  const taking = useRef(false);
  // The system and data versions whose changes the page has taken in on
  // its own (autoSync): each once, so one undone stays undone.
  // (`taken`: system versions this page took in itself, from a change it
  // made to the system, libraries.js.)
  const synced = useRef({ sys: null, data: null, taken: new Set() });
  // News from a pulse (DesignStudio): its design system or data saved while
  // it's shown (on the way out of their editors), each taken in place once
  // the page has read that very version and has no changes of its own
  // waiting; or, for a design system open here, variables a page handed it,
  // taken as they are (it saves them itself). Each an undoable change that
  // saves as you go.
  const news = useRef({ tokens: null, sys: null, data: null });
  const [newsTick, setNewsTick] = useState(0);
  // Variables handed to a design system and not taken yet (the agent held
  // it) when its editor goes: saved into it as it goes.
  const goingRef = useRef(null);
  goingRef.current = { isSystem, onSave };
  useLayoutEffect(
    () => () => {
      const t = news.current.tokens;
      const { isSystem: sys0, onSave: save0 } = goingRef.current || {};
      if (!t?.length || !sys0 || !doc.current || !save0) return;
      try {
        const cur = serialize(doc.current);
        Promise.resolve(
          save0({
            asset: base.current,
            text: withGuide(cur, mergeTokens(tokensOf(cur), t)),
            auto: true,
          }),
        ).catch(() => {});
      } catch {
        /* nothing left to save from */
      }
    },
    [],
  );
  useEffect(() => {
    if (!pulse) return;
    const n = news.current;
    for (const got of takeNews()) {
      if (got.tokens?.length)
        n.tokens = mergeTokens(n.tokens || [], got.tokens);
      if (got.gone?.length) n.gone = [...(n.gone || []), ...got.gone];
      if (got.sys) n.sys = got.sys;
      if (got.data) n.data = got.data;
      // An entry to show (a link to its page followed in a preview).
      if (got.entry) n.entry = got.entry;
    }
    if (n.sys) setSysTick((t) => t + 1);
    if (n.data) setDataTick((t) => t + 1);
    setNewsTick((t) => t + 1);
    // On each pulse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse]);
  async function saveDraft() {
    const mine = dirty;
    if (!(await look?.save?.())) return;
    if (!mine) return;
    taking.current = true;
    setSysTick((n) => n + 1);
  }
  /** Writes `tokens` as the open file's tokens block, as one undo step:
      rewritten in place, else added to its head before its own breakpoint
      styles, with the fonts the system loads. */
  function writeTokens(
    tokens,
    { merge, node, extra = [], sysText = null } = {},
  ) {
    const dd = doc.current;
    if (!dd || kind !== 'html') return false;
    const css = '\n' + tokensToCss(tokens) + '\n';
    const el = tokensEl();
    const ops = [];
    // A system's style guide shows its tokens as they are now.
    if (isSystem)
      for (const [k, inner] of Object.entries(guideParts(tokens))) {
        const sec = dd.doc.querySelector(`section[data-fil-gen="${k}"]`);
        if (sec?.getAttribute(ID))
          ops.push({
            t: 'html',
            id: sec.getAttribute(ID),
            h: stamp(dd, inner),
          });
      }
    if (el) {
      ops.push({ t: 'html', id: el.getAttribute(ID), h: css });
      if (node && el.getAttribute('data-system') !== node)
        ops.push({
          t: 'attr',
          id: el.getAttribute(ID),
          n: 'data-system',
          v: node,
        });
    } else {
      const head = dd.doc.head;
      if (!head?.getAttribute(ID)) return false;
      const before =
        dd.doc.querySelector('style[data-fil-design]')?.getAttribute(ID) ||
        null;
      ops.push({
        t: 'insert',
        parent: head.getAttribute(ID),
        before,
        h: stamp(
          dd,
          `<style data-fil-tokens${node ? ` data-system="${node}"` : ''}>${css}</style>`,
        ),
      });
    }
    // The fonts the system loads that the page doesn't yet (`sysText`: the
    // system as it's just been saved, when it isn't read again yet).
    const from = sysText ?? sys?.text;
    const links = from
      ? [
          ...from.matchAll(
            /<link[^>]+href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/g,
          ),
        ].map((m) => m[1])
      : [];
    const have = new Set(
      [...dd.doc.querySelectorAll('link[href]')].map((l) =>
        l.getAttribute('href').replace(/&amp;/g, '&'),
      ),
    );
    for (const href of links)
      if (
        !have.has(href.replace(/&amp;/g, '&')) &&
        dd.doc.head?.getAttribute(ID)
      )
        ops.push({
          t: 'insert',
          parent: dd.doc.head.getAttribute(ID),
          before: null,
          h: stamp(dd, `<link rel="stylesheet" href="${href}">`),
        });
    const done = commit([...ops, ...extra], { merge, force: extra.length > 0 });
    // The Page panel's colours and fonts read the page again.
    if (done) setTimeout(loadPageInfo, 60);
    return done;
  }
  /* ---------- site data ---------- */
  // What the page shows from its site's data: { sources: [{ key, name,
  // asset, data }], plain }, read when it opens and after saves.
  const [pageData, setPageData] = useState(null);
  // (As it is now, for a save from the stage that outlives a render.)
  const pageDataRef = useRef(pageData);
  pageDataRef.current = pageData;
  const [dataTick, setDataTick] = useState(0);
  useEffect(() => {
    if (
      status !== 'ready' ||
      kind !== 'html' ||
      isSystem ||
      !dataApi ||
      !active
    )
      return;
    let on = true;
    dataApi
      .of(base.current)
      .then((r) => on && setPageData(r?.sources?.length ? r : null))
      .catch(() => on && setPageData(null))
      .finally(() => on && setDataKnown(true));
    return () => {
      on = false;
    };
    // Read again after a save, when asked, on coming back to the page
    // (its data may have changed in another tab meanwhile), and when the
    // canvas's data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, histTick, dataTick, isSystem, kind, active, siteStamp]);
  // A page whose bound content isn't what its data says now (the data
  // changed while it was open, or before it was updated).
  const contentStale = useMemo(() => {
    if (!pageData || !doc.current) return false;
    const text = serialize(doc.current);
    return bindsData(text) && syncData(text, pageData.plain) !== text;
    // Checked when the data is read, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageData]);
  const [staleOff, setStaleOff] = useState(null);
  async function updateContent() {
    if (!pageData) return;
    setStaleOff(pageData);
    await swapTo(syncData(serialize(doc.current), pageData.plain));
    toast(`Updated from ${pageData.sources.map((s) => s.name).join(', ')}.`, {
      quiet: true,
    });
  }
  // A pulse's change, once its files are read again, taken in place as soon
  // as it's shown and nothing is being typed or run by the agent (on top of
  // its own changes, which it doesn't touch).
  // A detail page asked to show an entry (its page's link followed): once
  // it has its data and its frame is up.
  useEffect(() => {
    const n = news.current;
    if (
      !n.entry ||
      status !== 'ready' ||
      !pageData ||
      !live ||
      !active ||
      lockedRef.current
    )
      return;
    const key = n.entry;
    n.entry = null;
    entries.showEntry(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newsTick, status, pageData, live, active]);
  useEffect(() => {
    const n = news.current;
    if (!n.tokens && !n.gone && !n.sys && !n.data) return;
    if (status !== 'ready' || lockedRef.current) return;
    // Handed variables renamed or deleted on a page: here too, with what
    // uses them (one step), then the others in as they are.
    if (n.gone && isSystem) {
      const have = new Set(docTokens.map((t) => t.name));
      toks.edit({
        rename: n.gone.filter(([a, b]) => b && have.has(a)),
        remove: n.gone.filter(([a, b]) => !b && have.has(a)).map(([a]) => a),
      });
      n.gone = null;
      // The rest once that's in.
      if (n.tokens) setTimeout(() => setNewsTick((t) => t + 1), 0);
    } else if (n.tokens && isSystem) {
      writeTokens(mergeTokens(docTokens, n.tokens));
      n.tokens = null;
    }
    if (!active || editingRef.current || dirty) return;
    // Mid-drag: again once it's let go.
    if (pressing())
      return void setTimeout(() => setNewsTick((t) => t + 1), 600);
    // A version read at least as new as the one it's told of (a later one
    // has it too).
    const read = (a, told) =>
      !!a &&
      (a.id === told.id ||
        Date.parse(a.created_at || 0) >= Date.parse(told.at || 0));
    // Its system's and data's saved versions, once read: taken in on
    // their own (autoSync).
    if (n.sys && read(sys?.asset, n.sys)) n.sys = null;
    if (n.data && pageData?.sources?.some((x) => read(x.asset, n.data)))
      n.data = null;
    // On news, the files read again, and once it's free.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    newsTick,
    sys,
    pageData,
    outdated,
    contentStale,
    active,
    editing,
    status,
    agentRun,
    dirty,
  ]);
  /** For each text bound to data typed into in `ops`, the ops setting its
      other copies on the page (bound to the same value) to the same words. */
  function sameBound(dd, ops) {
    const plain = pageDataRef.current?.plain;
    const out = [];
    for (const op of ops) {
      const el = op.t === 'html' ? byId(dd, op.id) : null;
      const b = el?.hasAttribute('data-fil-bind')
        ? bindingsFor(el, plain).find((x) => x.attr === 'text' && !x.page)
        : null;
      if (!b) continue;
      const t = document.createElement('template');
      t.innerHTML = op.h;
      const words = t.content.textContent;
      for (const other of dd.doc.querySelectorAll('[data-fil-bind]')) {
        const id = other.getAttribute(ID);
        if (
          other === el ||
          !id ||
          other.children.length ||
          other.textContent === words ||
          [...ops, ...out].some((o) => o.id === id)
        )
          continue;
        if (
          bindingsFor(other, plain).some(
            (x) => x.attr === 'text' && x.full === b.full,
          )
        )
          out.push({ t: 'html', id, h: esc(words) });
      }
    }
    return out;
  }
  /** The bound layers typed into, back into the data files they come
      from (each a new version), then into the other pages those feed. */
  async function pushData(auto = false) {
    const ids = [...dataTouched.current];
    dataTouched.current.clear();
    if (!ids.length || !pageData?.sources.length || !dataApi) return;
    const dd = doc.current;
    const edits = [];
    for (const id of ids) {
      const el = byId(dd, id);
      if (!el) continue;
      // What it was is what the page was showing; what's changed goes into
      // the data as it is now.
      for (const b of bindingsFor(el, pageData.plain)) {
        const now =
          b.attr === 'text'
            ? /^(img|source|video)$/.test(el.localName)
              ? el.getAttribute('src') || ''
              : el.textContent
            : b.attr === 'html'
              ? unstamp(el.innerHTML)
              : (el.getAttribute(b.attr) ?? '');
        if (edits.some((e) => e.full === b.full)) continue;
        // Markdown shown as HTML goes back as Markdown, when it changed.
        if (b.attr === 'html' && looksMarkdown(String(b.value ?? ''))) {
          const flat = (h) => h.replace(/>\s+</g, '><').trim();
          if (flat(now) !== flat(markdownHtml(String(b.value))))
            edits.push({ full: b.full, value: htmlMarkdown(now) });
        } else if (now !== String(b.value ?? ''))
          edits.push({ full: b.full, value: now, html: b.attr === 'html' });
      }
    }
    if (!edits.length) return;
    // The files as they are now: edited elsewhere since the page opened,
    // those edits stay.
    const fresh = await dataApi.of(base.current).catch(() => null);
    const names = [];
    for (const src of fresh?.sources?.length
      ? fresh.sources
      : pageData.sources) {
      // The edits, made on a file's data (again on a version saved meanwhile).
      const made = (data) => {
        let next = data;
        for (const e of edits) {
          const [key, i, field] = e.full.split('.');
          const c = next.collections.find((x) => x.key === key);
          // A value at the top of a JSON file is its own field.
          const top =
            !c &&
            !i &&
            next.collections.find(
              (x) => x.key === '$top' && key in (x.items[0] || {}),
            );
          if (!c && !top) continue;
          // A number stays a number, yes or no stays that.
          const f = c
            ? c.fields.find((x) => x.key === (c.list ? field : i))
            : top.fields.find((x) => x.key === key);
          const v =
            f?.type === 'number' && /^-?\d+(\.\d+)?$/.test(e.value.trim())
              ? Number(e.value)
              : f?.type === 'boolean'
                ? /^(true|yes|1)$/i.test(e.value.trim())
                : f?.type === 'markdown' && e.html
                  ? htmlMarkdown(e.value)
                  : e.value;
          next = setPath(next, e.full, v);
        }
        return next;
      };
      const next = made(src.data);
      if (next === src.data) continue;
      try {
        const kindOf = dataKind(src.asset.mime_type) || 'json';
        const out = await saveDataOnTop(
          src.asset,
          writeData(next),
          (theirs, newer) =>
            writeData(
              made(readData(theirs, kindOf, newer.name || src.asset.name)),
            ),
          { auto },
        );
        const text = out?.saved;
        if (out?.asset && dataApi.updatePages) {
          const r = await dataApi.updatePages(
            out.asset,
            text,
            new Set([
              ...(studio?.dirty || []),
              ...(studio?.current ? [studio.current] : []),
            ]),
          );
          studio?.refresh?.([src.key, ...r.keys]);
        }
        names.push(src.name);
      } catch (e) {
        toast(e?.message || `${src.name} couldn’t take the change.`, {
          bad: true,
        });
      }
    }
    if (names.length)
      toast(
        `${names.join(' and ')} ${names.length === 1 ? 'has' : 'have'} the new content, and the pages showing it are updated.`,
        { quiet: true },
      );
    setDataTick((n) => n + 1);
  }
  // A site's collections on this page: entries moved in the data, lists
  // sorted, filtered and linked, detail pages (entryTools.js).
  const entries = entryTools({
    doc,
    hist,
    pageData: () => pageDataRef.current,
    commit,
    saveData: (src, data, note, o) =>
      saveStageData(src.key, src.asset, writeData(data), note, o),
    toast,
    select: (ids) => setSel(ids),
    studio,
    site,
    base,
    opened: asset,
    sysNode: isSystem ? studio?.current : sys?.node || null,
    tokens: sysTokens.length ? sysTokens : docTokens,
    flush: flushEdit,
    serialize: () => serialize(doc.current),
    unsaved: () => (hist.current.done.at(-1) || null) !== hist.current.saved,
  });
  const detail =
    kind === 'html' && !isSystem && pageData && d ? entries.detail() : null;
  // The selection's data, for the inspector: what it's bound to, what it
  // could be, and the actions.
  const dataInfo = (() => {
    if (kind !== 'html' || isSystem || !d || sel.length !== 1 || !pageData)
      return null;
    const el = byId(d, primary);
    if (!el || el === d.root) return null;
    const it = itemOf(el);
    const plain = pageData.plain;
    const each = el.getAttribute(EACH);
    // A paragraph of rich text from the data is part of its binding.
    const host = boundHost(el);
    const within = !!host && host !== el;
    return {
      sources: pageData.sources.map((s) => ({ key: s.key, name: s.name })),
      bindings: bindingsFor(within ? host : el, plain),
      within,
      container:
        el.children.length > 0 && !/^(img|source|video)$/.test(el.localName),
      alike:
        [...el.children].length > 0 &&
        [...el.children].every(
          (k) =>
            k.localName === el.firstElementChild.localName &&
            k.className === el.firstElementChild.className,
        ),
      // A list: what it shows (sorted, filtered, cut short, linked).
      list: each ? entries.listInfo(el) : null,
      entry: it
        ? {
            index: [...it.list.children].indexOf(it.item),
            of: it.list.children.length,
            path: it.list.getAttribute(EACH),
            // In an instance there: its changes are that instance's own.
            own: !!instanceOf(el) && it.item.contains(instanceOf(el)),
            // Its list's, for linking its entries to their pages from here.
            list:
              it.list.getAttribute(EACH) && it.list.hasAttribute(EACH)
                ? entries.listInfo(it.list)
                : null,
            onSelectList: () => setSel([it.list.getAttribute(ID)]),
          }
        : null,
      // A detail page: the entry it shows.
      detail:
        detail && !it
          ? {
              path: detail.path,
              name: detail.entries[detail.index]?.name || null,
            }
          : null,
      can: entries.can(el),
      image: /^(img|source|video)$/.test(el.localName),
      link: el.localName === 'a',
      // Shown only while its data says so (data-fil-if).
      showIf: el.getAttribute('data-fil-if'),
      onUnbindIf: () => entries.unbindIf(el),
      onOpen: (key) => studio?.open(key),
      onBind: (path) => bindTo(el, path),
      // One binding let go (its attribute), what it shows kept.
      onUnbind: (attr) => {
        const target = within ? host : el;
        const n = attr === 'text' ? 'data-fil-bind' : `data-fil-bind-${attr}`;
        commit([{ t: 'attr', id: target.getAttribute(ID), n, v: null }]);
      },
      onRepeat: (path) => repeatFor(el, path),
      onStopRepeat: () => stopRepeat(el),
    };
  })();
  /** Binds `el` (and its copies in a list's other entries) to field
      `path`, showing the data's value now, as one undo step. */
  // (As its field's type has it: "html:body" rich text, "href:url" a
  // link's address, "if:featured" whether it shows; entryTools.js.)
  function bindTo(el, path) {
    entries.bind(el, path);
  }
  /** Repeats container `el` for each entry of list `path`: its first
      layer becomes the design every entry is shown with. */
  function repeatFor(el, path) {
    const dd = doc.current;
    if (!el.firstElementChild)
      return toast('Put the layer each entry is shown with inside it first.', {
        bad: true,
      });
    if (
      !commit(fillOps(dd, el, pageData.plain, { [EACH]: path }), {
        force: true,
      })
    )
      return;
    toast(
      `Repeats for each of ${path}: change the first one and they all follow.`,
      { quiet: true },
    );
  }
  function stopRepeat(el) {
    const kids = [...el.children].slice(1);
    const first = el.firstElementChild;
    commit(
      [
        { t: 'attr', id: el.getAttribute(ID), n: EACH, v: null },
        ...[
          'data-fil-where',
          'data-fil-sort',
          'data-fil-limit',
          'data-fil-paged',
          'data-fil-page-at',
        ]
          .filter((n) => el.hasAttribute(n))
          .map((n) => ({ t: 'attr', id: el.getAttribute(ID), n, v: null })),
        ...(first?.hasAttribute('data-fil-i')
          ? [
              {
                t: 'attr',
                id: first.getAttribute(ID),
                n: 'data-fil-i',
                v: null,
              },
            ]
          : []),
        ...(first?.hasAttribute('hidden')
          ? [{ t: 'attr', id: first.getAttribute(ID), n: 'hidden', v: null }]
          : []),
        ...kids.map((k) => ({ t: 'remove', id: k.getAttribute(ID), ws: true })),
      ],
      { force: true },
    );
  }
  function updateFromSystem() {
    if (takeSystemTokens())
      toast(
        `${adopted ? 'Updated to' : 'Now using'} ${sys?.name || 'its design system'}’s tokens.`,
        { quiet: true },
      );
  }
  /* ---------- components ---------- */
  // The system's main components (this file's, when it's the system), and
  // the page's instances whose main has changed since.
  const wantMains =
    isSystem &&
    (left === 'assets' ||
      (d && primary && !!byId(d, primary)?.closest('[data-fil-main]')));
  const mains = useMemo(
    () =>
      isSystem
        ? wantMains && doc.current
          ? mainsOf(serialize(doc.current))
          : []
        : sys?.text
          ? mainsOf(sys.text)
          : [],
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSystem, wantMains && ver, wantMains, sys?.text, status],
  );
  const stale = useMemo(
    () => (!isSystem && d && mains.length ? staleIn(d.doc.body, mains) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSystem, d, mains, ver],
  );
  // Its system saved from here (saveDraft), read again: its tokens (with
  // the page's own changes to them kept) and components come in.
  useEffect(() => {
    if (!taking.current || !sys?.text) return;
    taking.current = false;
    const tokens = outdated && takeSystemTokens();
    const comps = stale.some((x) => !x.gone)
      ? updateComponents({ quietly: true })
      : 0;
    synced.current.sys = sys.asset?.id || null;
    if (tokens || comps)
      toast(`${title || 'This page'} has ${sys.name}’s changes now.`, {
        quiet: true,
      });
    // Once the system is read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sys]);
  // What the page is built from changed (its data, its components' mains,
  // its design system's tokens): taken in on its own, in place, as soon as
  // nothing is in the way (typing in place, a drag, the agent), as a change
  // that saves as you go. Nothing to click. Each system or data version
  // once, so a change undone stays undone (and its button offers it again).
  // (Once its frame is up: a change made while it loads never reaches it,
  // and the frame would show the page as it opened, its previews and its
  // saves the change.)
  const [syncTick, setSyncTick] = useState(0);
  useEffect(() => {
    if (
      status !== 'ready' ||
      kind !== 'html' ||
      isSystem ||
      !active ||
      !live ||
      lockedRef.current
    )
      return;
    const done = synced.current;
    const dataAt = pageData?.sources.map((x) => x.asset?.id).join() || null;
    const sysAt = sys?.asset?.id || null;
    // (Not over bound text typed here, which goes into the data on save.)
    const data =
      !!dataAt &&
      done.data !== dataAt &&
      contentStale &&
      staleOff !== pageData &&
      !dataTouched.current.size;
    const fresh = !!sysAt && done.sys !== sysAt && !done.taken.has(sysAt);
    const tokens = fresh && outdated && adopted && !!sys?.node;
    const comps = fresh && stale.some((x) => !x.gone);
    if (!data && !tokens && !comps) return;
    // Busy: again in a moment. (Also while Pages moves the site's links in
    // its files: this file then opens again on its new version.)
    if (editingRef.current || pressing() || studio?.holding?.()) {
      const t = setTimeout(() => setSyncTick((n) => n + 1), 700);
      return () => clearTimeout(t);
    }
    if (data) {
      done.data = dataAt;
      setStaleOff(pageData);
      showData(pageData.plain);
    }
    if (tokens || comps) done.sys = sysAt;
    if (tokens) takeSystemTokens();
    if (comps) updateComponents({ quietly: true });
    // On what it reads changing, and once it's free.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    status,
    active,
    live,
    pageData,
    contentStale,
    sys,
    outdated,
    stale,
    editing,
    agentRun,
    syncTick,
  ]);
  const compName = (el) => {
    const key = el?.getAttribute(COMPONENT);
    return (
      mains.find((m) => m.key === key)?.name ||
      (key
        ? (key[0].toUpperCase() + key.slice(1)).replace(/-/g, ' ')
        : 'This layer')
    );
  };
  const nextKnownId = (el) => {
    let n = el.nextElementSibling;
    while (n && !n.hasAttribute(ID)) n = n.nextElementSibling;
    return n?.getAttribute(ID) || null;
  };
  /** Ops putting `list`'s CSS in the page's components block. */
  function componentsBlockOps(list) {
    const dd = doc.current;
    const el = dd.doc.querySelector('style[data-fil-components]');
    const css = '\n' + withChunks(el?.textContent || '', list) + '\n';
    if (el)
      return el.textContent === css
        ? []
        : [{ t: 'html', id: el.getAttribute(ID), h: css }];
    const head = dd.doc.head;
    if (!head?.getAttribute(ID)) return [];
    const before =
      dd.doc.querySelector('style[data-fil-design]')?.getAttribute(ID) || null;
    return [
      {
        t: 'insert',
        parent: head.getAttribute(ID),
        before,
        h: stamp(dd, `<style data-fil-components>${css}</style>`),
      },
    ];
  }
  /** The selected layer as a component (⌥⌘K): its main goes in the design
      system (made from this page first if it has none), with the CSS that
      styles it here, and the layer becomes its first instance. In the
      system itself, the layer becomes a main in Components. */
  async function createComponent() {
    const dd = doc.current;
    const id = selRef.current.at(-1);
    const el = id && dd && byId(dd, id);
    if (!dd || kind !== 'html' || working) return;
    if (!el || id === rootId)
      return toast('Select a layer to make a component of it.', {
        quiet: true,
      });
    const inst = instanceOf(el);
    if (inst)
      return toast(
        `That’s ${inst === el ? 'an instance' : 'inside an instance'} of ${compName(inst)} already.`,
        { quiet: true },
      );
    if (el.closest('[data-fil-main]'))
      return toast('That’s part of a main component already.', { quiet: true });
    if (
      el.querySelector('[data-fil-main]') ||
      el.matches('section[data-fil-gen], .fil-components, .fil-guide')
    )
      return toast(
        'That’s part of the style guide. Make a component of a layer you designed.',
        { quiet: true },
      );
    if (!isSystem && !system)
      return toast(
        'Open this page from its canvas to make components: they live in its design system.',
        { bad: true },
      );
    await flushEdit();
    const name =
      (el.getAttribute('data-name') || nameOf(el) || 'Component')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 40)
        .replace(/^./, (c) => c.toUpperCase()) || 'Component';
    const taken = isSystem
      ? mainsOf(serialize(dd)).map((m) => m.key)
      : mains.map((m) => m.key);
    const key = componentKey(name, taken);
    const got = (await ask({ type: 'extract', id, key }))?.out;
    if (!got)
      return toast('That layer couldn’t be read. Try again.', { bad: true });
    if (got.css.length > 80000)
      return toast(
        'That layer has too much CSS to make a component of. Try a smaller part of it.',
        { bad: true },
      );
    const comp = {
      key,
      name,
      markup: componentMarkup(el, key, got.classes),
      css: got.css,
    };
    if (isSystem) return mainHere(el, comp);
    // The system it goes in: the page's, else one made from the page now.
    let s = sys?.asset && sys.text ? sys : null;
    // A system made now: its tokens go in the page with the instance, as
    // one step.
    let fresh = null;
    if (!s) {
      const made = systemFromPage(serialize(dd), `${pageTitle()} system`);
      const node = await system
        .create({ asset: base.current, mode: 'extract', sys: made })
        .catch((e) => toast(e.message, { bad: true }));
      if (!node) return;
      madeSys.current = node;
      if (made.tokens.length) fresh = { tokens: made.tokens, node };
      s = await system.of(base.current, node);
      if (!s?.asset || !s.text)
        return toast(
          'The design system is still being made. Try again in a moment.',
          { bad: true },
        );
    }
    if (studio?.dirty.has(s.node))
      return toast(
        `Save or discard your changes to ${s.name} first: the component goes in it.`,
        { bad: true },
      );
    const text = withComponent(s.text, comp);
    // As the system has it, so its instances match it exactly.
    const main = mainsOf(text).find((m) => m.key === key);
    try {
      await system.save(s.asset, text, `Added the ${name} component`, s.node);
    } catch (e) {
      return toast(e?.message || 'The component couldn’t be saved.', {
        bad: true,
      });
    }
    studio?.refresh?.([s.node]);
    const ops = [
      ...becomeInstanceOps(el, key, got.classes, mainHash(main)),
      ...componentsBlockOps([main]),
    ];
    const made = fresh
      ? writeTokens(fresh.tokens, { node: fresh.node, extra: ops })
      : commit(ops, { force: true });
    // Undone, the main leaves the system too (and comes back with redo), as
    // the version of it there now has it.
    const step = made && hist.current.done.at(-1);
    if (step && !fresh) {
      const again = (fn, note) => async () => {
        try {
          const now = await system.of(base.current, s.node);
          if (!now?.asset || !now.text) return;
          await system.save(now.asset, fn(now.text), note, now.node);
          studio?.refresh?.([s.node]);
          setSysTick((n) => n + 1);
        } catch (e) {
          toast(e?.message || `${s.name} couldn’t be changed.`, { bad: true });
        }
      };
      step.data = {
        undo: again(
          (t) => withoutComponent(t, key),
          `Removed the ${name} component`,
        ),
        redo: again(
          (t) => withComponent(t, comp),
          `Added the ${name} component`,
        ),
      };
    }
    setSysTick((n) => n + 1);
    toast(
      `Made ${name} a component in ${s.name}. This layer is its first instance; add more from Assets.`,
      { quiet: true },
    );
  }
  /** In the system: `el` becomes main `comp` in its Components. */
  function mainHere(el, comp) {
    const dd = doc.current;
    const head = dd.doc.head;
    const holder =
      dd.doc.querySelector('.fil-components') ||
      dd.doc.querySelector('main') ||
      dd.doc.body;
    if (!head?.getAttribute(ID) || !holder?.getAttribute(ID)) return;
    const cell = stamp(dd, cellOf(comp));
    const cellId = /data-fil-id="([^"]+)"/.exec(cell)?.[1];
    const sec = holder.closest('section[data-fil-gen]');
    const ops = [
      {
        t: 'insert',
        parent: head.getAttribute(ID),
        before:
          dd.doc.querySelector('style[data-fil-design]')?.getAttribute(ID) ||
          null,
        h: stamp(
          dd,
          `<style data-fil-css="${comp.key}">\n${cleanCss(comp.css)}\n</style>`,
        ),
      },
      { t: 'remove', id: el.getAttribute(ID), ws: true },
      { t: 'insert', parent: holder.getAttribute(ID), before: null, h: cell },
      ...(sec?.hasAttribute('hidden')
        ? [{ t: 'attr', id: sec.getAttribute(ID), n: 'hidden', v: null }]
        : []),
    ];
    if (!commit(ops, { force: true })) return;
    const root = byId(dd, cellId)?.querySelector(`[${COMPONENT}]`);
    if (root) {
      setSel([root.getAttribute(ID)]);
      reveal(root.getAttribute(ID));
    }
    toast(
      `${comp.name} is a main component now. Save, then update the pages that use this system.`,
      { quiet: true },
    );
  }
  /** An instance of main `m`, after the selected layer (never inside an
      instance), with its CSS, and the system's tokens if the page hasn't
      taken them yet. In the system, the main is selected instead. */
  function insertComponent(m, there = null, name = null) {
    const dd = doc.current;
    if (!dd || kind !== 'html' || working) return;
    if (isSystem) return focusMain(m.key);
    const { id, ops: put } = instanceOps(m, there, name);
    const ops = [...put, ...componentsBlockOps([m])];
    const ok =
      !adopted && sysTokens.length
        ? writeTokens(sysTokens, { node: sys?.node, extra: ops })
        : commit(ops, { force: true });
    if (!ok) return;
    setSel([id]);
    reveal(id);
  }
  /** The op putting a new instance of main `m` on the page, where `there`
      says (else after the selected layer), never inside an instance, named
      `name` when it's given: { id, ops }. */
  function instanceOps(m, there = null, name = null) {
    const dd = doc.current;
    let place = there || placeFor();
    const inst = byId(dd, place.parent) && instanceOf(byId(dd, place.parent));
    if (inst)
      place = {
        parent: parentId(dd, inst.getAttribute(ID)) || rootId,
        before: nextKnownId(inst),
      };
    const at = fitPlace(place, tagOf(m.markup));
    let markup = instanceMarkup(m);
    if (name && !/^\s*<[a-z][\w-]*\b[^>]*?\sdata-name=/i.test(markup))
      markup = markup.replace(
        /^(\s*<[a-z][\w-]*)/i,
        `$1 data-name="${name.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`,
      );
    const h = stamp(dd, markup);
    const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    const parentEl = byId(dd, at.parent);
    return {
      id,
      ops: [
        {
          t: 'insert',
          parent: at.parent,
          before: at.before,
          h,
          ws: parentEl ? indentOf(parentEl) : '',
        },
      ],
    };
  }
  const selectedInstance = () => {
    const el = doc.current && byId(doc.current, selRef.current.at(-1));
    return el ? instanceOf(el) : null;
  };
  const mainFor = (inst) =>
    mains.find((m) => m.key === inst?.getAttribute(COMPONENT)) || null;
  /** Instance `inst` remade from main `m` (its own changes kept, from
      `from`), as one step. */
  /** An instance's new markup with what it shows from the site's data
      filled in again (an entry of a list shows its own). */
  function refill(html, inst) {
    if (!pageData || !/data-fil-bind/.test(html)) return html;
    const box = document.createElement('template');
    box.innerHTML = html;
    const el = box.content.firstElementChild;
    if (!el) return html;
    const it = itemOf(inst);
    renderData(
      el,
      (it && entryOf(it.item, pageData.plain)) ?? pageData.plain,
      (x) => x,
      pageData.plain,
    );
    return el.outerHTML;
  }
  function remake(inst, m, from = inst) {
    const dd = doc.current;
    const { html: made, lost } = syncedMarkup(dd.doc, from, m);
    const html = refill(made, inst);
    const h = stamp(dd, html);
    const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
    if (
      !commit(
        [
          { t: 'replace', id: inst.getAttribute(ID), h },
          ...componentsBlockOps([m]),
        ],
        { force: true },
      )
    )
      return null;
    setSel([id]);
    return { id, lost };
  }
  function detachInstance() {
    const inst = selectedInstance();
    if (!inst) return;
    // (Its name before the detach takes its component away.)
    const name = compName(inst);
    if (commit(detachOps(inst), { force: true })) {
      setSel([inst.getAttribute(ID)]);
      toast(
        `Detached from ${name}: its layers are yours to change, styled as before.`,
        { quiet: true },
      );
    }
  }
  function resetInstance() {
    const inst = selectedInstance();
    const m = mainFor(inst);
    if (!inst || !m) return;
    const clean = inst.cloneNode(true);
    for (const e of [clean, ...clean.querySelectorAll(`[${OVERRIDE}]`)])
      e.removeAttribute(OVERRIDE);
    if (remake(inst, m, clean)) toast(`Reset to ${m.name}.`, { quiet: true });
  }
  function swapInstance(m) {
    const inst = selectedInstance();
    if (!inst || !m) return;
    // Another component, as it is: this one's own changes don't carry over.
    const clean = inst.cloneNode(true);
    for (const e of [clean, ...clean.querySelectorAll(`[${OVERRIDE}]`)])
      e.removeAttribute(OVERRIDE);
    if (remake(inst, m, clean))
      toast(`Swapped for ${m.name}.`, { quiet: true });
  }
  // Variants, properties, own changes and pushing to the main.
  const comps = componentTools({
    editMainHere: (inst, m) =>
      setEditingMain({ id: inst.getAttribute(ID), name: m.name }),
    doc,
    commit,
    toast,
    setSel,
    post,
    remake,
    refill,
    blockOps: componentsBlockOps,
    mainFor,
    sys,
    system,
    studio,
    setSysTick,
    flushEdit,
  });
  function focusMain(key) {
    const el = doc.current?.doc.querySelector(
      `[data-fil-main="${key}"] [${COMPONENT}]`,
    );
    if (!el) return;
    const id = el.getAttribute(ID);
    setLeft('layers');
    setSel([id]);
    // All of it in view.
    post({ type: 'reveal', id, whole: true });
    // Shown on its own: zoomed to it once the page says where it is.
    zoomOnce.current = id;
  }
  /* Edit main here: this instance stands for its main, on the page and at its
     size, and what's changed on it goes to the main and every instance as you
     go, a moment after each change. */
  const [editingMain, setEditingMain] = useState(null);
  const pushHere = async () => {
    const el = editingMain && byId(doc.current, editingMain.id);
    if (el) await comps.pushToMain(el, { quiet: true });
  };
  useEffect(() => {
    if (!editingMain) return;
    const t = setTimeout(pushHere, 1100);
    return () => clearTimeout(t);
    // (The page changes in place; `ver` says when.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver, editingMain]);
  /** The main component of `key`, in the system (opened beside this page). */
  function goToMain(key) {
    if (isSystem) return focusMain(key);
    if (!sys?.asset) return;
    if (studio) studio.openFile(sys.asset, { focus: key });
    else system?.open(sys.asset);
  }

  /* ---------- libraries ---------- */
  // The workspace's other design systems, whose components and variables
  // this site's system takes as its own, linked to where they came from
  // (libraries.js): read while Assets or Insert shows, and kept up with for
  // the updates of those it's taken from. Which it uses is on its system's
  // node. In the system's own file, what's taken is a step of its own; on
  // a page, a version of the system and a step of the page's.
  const libNode =
    kind === 'html' && system?.libraries
      ? isSystem
        ? pageKey || null
        : sys?.node || null
      : null;
  const libText = useMemo(
    () =>
      !libNode
        ? null
        : isSystem
          ? wantMains && doc.current
            ? serialize(doc.current)
            : null
          : sys?.text || null,
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [libNode, isSystem, wantMains && ver, wantMains, sys?.text, status],
  );
  const libs = useLibraries({
    system,
    node: libNode,
    text: libText,
    wanted: !!libNode && (left === 'assets' || left === 'insert'),
    active: active && status === 'ready',
  });
  const libName = (node) =>
    libs.files.get(node)?.name ||
    libs.list?.find((l) => l.node === node)?.name ||
    'its library';
  // The libraries whose colours and type the site uses (all of them), and
  // the mains it took from libraries, by key.
  const libColours = useMemo(
    () =>
      new Set(
        [...(libText ? tokenLinks(libText) : [])]
          .filter(([, l]) => l.all)
          .map(([n]) => n),
      ),
    [libText],
  );
  const libLinks = useMemo(
    () => (libText ? linkedMains(libText) : new Map()),
    [libText],
  );
  /** The system's file as it is now: this one, or the page's system's. */
  const systemNow = () =>
    isSystem
      ? doc.current
        ? serialize(doc.current)
        : null
      : sys?.text || null;
  /** A change to the site's design system made from a page: `next` (its
      file) saved as a version named `note`, the site's other pages brought
      up to it, and this page's part of it (its instances and variables, and
      what `o.ops()` adds, with `o.mains`' CSS) one step here whose undo
      takes the system back too (`o.back` its version's name). With nothing
      to change here, the step is the system's alone (siteStep). Whether it
      was made. */
  async function siteChange(next, note, o = {}) {
    const s = sys;
    if (!s?.asset || !s.text || !system?.save) return false;
    if (studio?.dirty.has(s.node)) {
      toast(`Save or discard your changes to ${s.name} first.`, { bad: true });
      return false;
    }
    const was = s.text;
    // (Not the pages open with changes of their own, nor this one, which
    // takes it here.)
    const skip = () =>
      new Set([
        ...(studio?.dirty || []),
        ...(studio?.current ? [studio.current] : []),
        ...(pageKey ? [pageKey] : []),
      ]);
    const put = async (text, n) => {
      // (The canvas as it is then: an undo comes after the pages' new
      // versions.)
      const sy = systemRef.current || system;
      const now = await sy.of(base.current, s.node);
      if (!now?.asset)
        throw new Error(`${s.name} couldn’t be read. Try again.`);
      // This page takes it here: neither the version it replaces (until the
      // system's read again) nor this one is taken in by itself as well.
      for (const id of [s.asset.id, now.asset.id])
        if (id) synced.current.taken.add(id);
      const saved = await sy.save(now.asset, text, n, now.node);
      if (saved?.asset) {
        synced.current.sys = saved.asset.id;
        synced.current.taken.add(saved.asset.id);
      }
      const r =
        saved?.asset && sy.updatePages
          ? await sy.updatePages(saved.asset, text, skip()).catch(() => null)
          : null;
      studio?.refresh?.([s.node, ...(r?.keys || [])].filter(Boolean));
      setSysTick((x) => x + 1);
    };
    const fail = (e) =>
      toast(e?.message || `${s.name} couldn’t be changed. Try again.`, {
        bad: true,
      });
    try {
      await put(next, note);
    } catch (e) {
      fail(e);
      return false;
    }
    // This page in step with it, with what the change puts here.
    const sync = componentSyncOps(mainsOf(next));
    const extra = o.ops?.() || [];
    const ops = [
      ...extra,
      ...sync.ops,
      ...componentsBlockOps([...new Set([...sync.used, ...(o.mains || [])])]),
    ];
    const theirs = tokensOf(next);
    const tokens = mergeTokens(
      theirs.filter((t) => !goneVars.current.has(t.name)),
      docTokens.filter((t) => editedVars.current.has(t.name)),
    );
    const retoken =
      theirs.length > 0 &&
      (adopted ? !same(mine(docTokens), mine(tokens)) : extra.length > 0);
    const done = retoken
      ? writeTokens(tokens, { node: s.node, extra: ops, sysText: next })
      : ops.length
        ? commit(ops, { force: true })
        : false;
    const data = {
      undo: () => put(was, o.back || 'Undone').catch(fail),
      redo: () => put(next, note).catch(fail),
    };
    const step = done && hist.current.done.at(-1);
    if (step) step.data = data;
    else siteStep(data);
    toast(o.said || `${note}.`, { quiet: true });
    return true;
  }
  /** Library `lib` ({ node, name }) used by this site or not. */
  async function switchLibrary(lib, on) {
    if (!libNode) return;
    const was = libs.using;
    const list = on
      ? [...new Set([...was, lib.node])]
      : was.filter((n) => n !== lib.node);
    libs.setUsing(list);
    const ok = await system.use(libNode, list).catch(() => false);
    if (!ok) {
      libs.setUsing(was);
      toast(
        `${lib.name} couldn’t be ${on ? 'turned on' : 'turned off'} here. Try again.`,
        { bad: true },
      );
    }
  }
  /** Main `m` of library `lib` here: on a page, an instance of it where
      `there` says (else as Assets adds one), its main brought into the
      site's system first, linked to the library, with what it holds and the
      variables it needs; in the system, the main in its Components. One
      brought in before is used as it is. */
  async function insertFromLibrary(lib, m, there = null) {
    const f = libs.files.get(lib.node);
    const text = systemNow();
    if (!f?.text || kind !== 'html' || working) return;
    if (!text)
      return toast(
        'Open this page from its canvas to use a library: what it takes goes in the site’s design system.',
        { bad: true },
      );
    const r = withLibraryMain(text, f, m.key);
    if (!r)
      return toast(`${lib.name} hasn’t got ${m.name} any more.`, { bad: true });
    const what = `${m.name} from ${lib.name}`;
    if (isSystem) {
      if (r.text !== text) await swapTo(r.text, { note: `Added ${what}` });
      focusMain(r.key);
      return (
        r.text !== text &&
        toast(`Added ${what}. When it changes there, you can update it here.`, {
          quiet: true,
        })
      );
    }
    const main = mainsOf(r.text).find((x) => x.key === r.key);
    if (!main) return;
    // Its layer is named as it is there, though its key here is another
    // (this site had one of that name): Button, not Button 2.
    const name = main.key !== m.key ? m.name : null;
    if (r.text === text) return insertComponent(main, there, name);
    // With the CSS of what it holds instances of.
    const held = new Set(
      [
        ...[main.markup, ...(main.variants || []).map((v) => v.markup)]
          .join('')
          .matchAll(/\sdata-fil-component=["']([\w-]+)["']/g),
      ].map((x) => x[1]),
    );
    let id = null;
    const ok = await siteChange(r.text, `Added ${what}`, {
      ops: () => {
        const got = instanceOps(main, there, name);
        id = got.id;
        return got.ops;
      },
      mains: mainsOf(r.text).filter((x) => held.has(x.key)),
      back: `Removed ${what}`,
      said: `Added ${what}. When it changes there, you can update it here.`,
    });
    if (ok && id && byId(doc.current, id)) {
      setSel([id]);
      reveal(id);
    }
  }
  /** What a library's update brings, in words: "Product card and 3
      variables". */
  const updateWords = (text, r) => {
    const names = r.mains.map((k) => linkedMains(text).get(k)?.name || k);
    const vars = r.tokens.length
      ? r.tokens.length === 1
        ? '1 variable'
        : `${r.tokens.length} variables`
      : '';
    const list = [
      ...names.slice(0, 2),
      ...(names.length > 2 ? [`${names.length - 2} more`] : []),
      ...(vars ? [vars] : []),
    ];
    return list.length > 1
      ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
      : list[0] || 'nothing';
  };
  /** Library `lib`'s changes taken into the site's system (libraries.js
      withLibraryUpdate): the mains taken from it that changed there (or
      `keys`), and the variables taken from it, one changed here too kept
      unless `replaceMine`. One step, the system's version named for it. */
  async function updateLibrary(lib, { keys = null, replaceMine = false } = {}) {
    const f = libs.files.get(lib.node);
    const text = systemNow();
    if (!f?.text || !text || working) return;
    const r = withLibraryUpdate(text, f, { keys, replaceMine });
    if (r.text === text)
      return toast(`Up to date with ${lib.name}.`, { quiet: true });
    const note = `Updated ${updateWords(text, r)} from ${lib.name}`;
    const kept = r.kept.length
      ? `; kept ${r.kept.length === 1 ? 'the value' : `the ${r.kept.length} values`} changed here`
      : '';
    if (isSystem) {
      await swapTo(r.text, { note });
      return toast(`${note}${kept}.`, { quiet: true });
    }
    await siteChange(r.text, note, {
      back: `Back from ${lib.name}’s update`,
      said: `${note}${kept}.`,
    });
  }
  /** Library `lib`'s variables (its colours, type and the rest) taken into
      the site's system, linked to it. */
  async function takeLibraryTokens(lib) {
    const f = libs.files.get(lib.node);
    const text = systemNow();
    if (!f?.text || !text || working) return;
    const next = withLibraryTokens(text, f);
    if (next === text)
      return toast(`${lib.name} has no colours or type to use.`, {
        quiet: true,
      });
    const note = `Colours and type from ${lib.name}`;
    if (isSystem) {
      await swapTo(next, { note });
      return toast(`${note}, linked to it.`, { quiet: true });
    }
    await siteChange(next, note, {
      back: `Back from ${lib.name}’s colours and type`,
      said: `This site uses ${lib.name}’s colours and type now.`,
    });
  }
  /** Main `key` no longer linked to its library: the site's own, as it is. */
  async function detachFromLibrary(key) {
    const text = systemNow();
    const link = text && linkedMains(text).get(key);
    if (!link || working) return;
    const from = libName(link.node);
    const next = withoutLink(text, key);
    const note = `Detached ${link.name} from ${from}`;
    const said = `${link.name} is this site’s own now: ${from}’s changes no longer reach it.`;
    if (isSystem) {
      await swapTo(next, { note });
      const el = doc.current?.doc.querySelector(
        `[data-fil-main="${key}"] [${COMPONENT}]`,
      );
      if (el) setSel([el.getAttribute(ID)]);
      return toast(said, { quiet: true });
    }
    await siteChange(next, note, {
      back: `Linked ${link.name} to ${from} again`,
      said,
    });
  }
  /** What the inspector shows of main `key`'s library, when it came from
      one: its name, whether it's changed there (or here), Update and
      Detach. */
  function libraryOfMain(key) {
    const link = libLinks.get(key);
    if (!link) return null;
    const f = libs.files.get(link.node);
    const ch = libs.changes.get(link.node)?.mains.find((x) => x.key === key);
    const lib = { node: link.node, name: libName(link.node) };
    return {
      name: lib.name,
      gone: f === null || !!ch?.gone,
      changed: !!ch?.changed,
      edited: !!ch?.edited,
      onUpdate: f?.text ? () => updateLibrary(lib, { keys: [key] }) : null,
      onDetach: () => detachFromLibrary(key),
    };
  }

  /* ---------- the site's parts beside the page ---------- */
  // A page of a site shows what's linked to it on the stage, outside its
  // frame (StageParts.jsx): its design system, its data and its
  // components, laid out by stageLayout.js.
  const siteParts = kind === 'html' && !isSystem && status === 'ready';
  // The collections the page shows, in the order it first shows them: its
  // data card opens on the first.
  const shownColls = useMemo(() => {
    const dd = doc.current;
    if (!dd || kind !== 'html') return [];
    const out = [];
    for (const el of dd.doc.querySelectorAll(
      '[data-fil-each],[data-fil-bind]',
    )) {
      // (A list's own entries bind their fields; the list names it.)
      if (el.parentElement?.closest('[data-fil-each]')) continue;
      const k = String(
        el.getAttribute('data-fil-each') ||
          el.getAttribute('data-fil-bind') ||
          '',
      ).split('.')[0];
      if (k && !out.includes(k)) out.push(k);
    }
    return out;
    // `ver` stands for the file changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver, status, kind]);
  const sysFonts = useMemo(() => fontLinks(sys?.text || ''), [sys?.text]);
  const placed = useMemo(() => {
    if (!siteParts) return { parts: [], box: null };
    const list = [];
    // Each card shows its file as the canvas has it (with its link), else
    // as read here: a version just saved has no link yet.
    const shown = (a, text) =>
      a.url
        ? { file: a, text: null }
        : { file: { ...a, url: 'fil:' + a.id }, text: text() };
    // A version looked at: the system and data as they were then.
    const then = (a, key) =>
      moment?.texts[key] != null
        ? {
            file: { ...a, id: 'then:' + a.id + ':' + viewRow, url: 'fil:then' },
            text: moment.texts[key],
          }
        : null;
    if (sys?.asset && sys.text)
      list.push({
        key: 'sys',
        kind: 'system',
        name: sys.name || 'Design system',
        ...(then(sys.asset, sys.node || moment?.sysId) ||
          shown(sys.asset, () => sys.text)),
        w: CARD_W * PART_SCALE,
        h: SYSTEM_H * PART_SCALE,
      });
    for (const s of pageData?.sources || []) {
      const key = 'data:' + s.key;
      const onCanvas = studio?.list.find((x) => x.key === s.key)?.asset;
      list.push({
        key,
        kind: 'data',
        name: s.name,
        src: s,
        prefer: shownColls,
        ...(then(s.asset, s.key) ||
          shown(onCanvas?.url ? onCanvas : s.asset, () => writeData(s.data))),
        w: DATA_W * PART_SCALE,
        h: partSizes[key]?.[1] || 200 * PART_SCALE,
      });
    }
    for (const m of mains) {
      const key = 'comp:' + m.key;
      // As wide as its instance on the page; one the page doesn't use, as
      // wide as it is laid out at the page's width.
      const iw = instW[m.key];
      const got = partSizes[key];
      // (On a site's stage, at the page's own width.)
      const pw = rowsMode ? BREAKPOINTS[0].w : fw;
      list.push({
        key,
        kind: 'comp',
        name: m.name,
        main: m,
        fit: !iw,
        layoutW: iw || pw,
        w: iw || got?.[0] || Math.min(pw, 480),
        h: got?.[1] || 120,
      });
    }
    // A site's parts in a column left of its pages; a page's own around it.
    if (rowsMode) {
      const out = layoutSite({ parts: list });
      return { parts: out.parts, box: list.length ? out.box : null };
    }
    return layoutParts({ fw, fh, parts: list });
    // (studio.list: the canvas's files, read when the canvas draws.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    siteParts,
    sys,
    pageData,
    mains,
    partSizes,
    instW,
    fw,
    fh,
    studio?.list,
    rowsMode,
    moment,
    viewRow,
    shownColls,
  ]);
  placedRef.current = placed.parts;
  useLayoutEffect(() => {
    const b = placed.parts.length ? placed.box : null;
    setPartsBox((cur) => (String(cur) === String(b) ? cur : b));
  }, [placed]);
  // Shown once its parts are known (or after a moment regardless), so the
  // page doesn't jump when they come in.
  useEffect(() => {
    if (settled || status !== 'ready') return;
    // (A site's parts are in a column of their own: nothing moves when
    // they come in.)
    if (
      !siteParts ||
      rowsMode ||
      ((sysKnown || !system) && (dataKnown || !dataApi))
    )
      return void setSettled(true);
    const t = setTimeout(() => setSettled(true), 2500);
    return () => clearTimeout(t);
  }, [
    settled,
    status,
    siteParts,
    sysKnown,
    dataKnown,
    system,
    dataApi,
    rowsMode,
  ]);
  // Each component's width on the page (its first instance's), so its
  // frame beside the page shows it at the size it has there.
  useEffect(() => {
    // (At the page's own width, Desktop, in a site's stage.)
    if (
      !live ||
      !siteParts ||
      !mains.length ||
      (rowsMode && (bp !== 'base' || custom))
    )
      return;
    const t = setTimeout(async () => {
      const dd = doc.current;
      if (!dd) return;
      const ids = {};
      for (const m of mains) {
        const el = [
          ...dd.doc.querySelectorAll(`[${COMPONENT}="${m.key}"]`),
        ].find((x) => x.getAttribute(ID) && !x.closest('[hidden]'));
        if (el) ids[m.key] = el.getAttribute(ID);
      }
      const list = Object.values(ids);
      const got = list.length
        ? (await ask({ type: 'rectsOf', ids: list }))?.rects || {}
        : {};
      const next = {};
      for (const [k, id] of Object.entries(ids))
        if (got[id]?.[2] > 0) next[k] = Math.round(got[id][2]);
      setInstW((cur) =>
        JSON.stringify(cur) === JSON.stringify(next) ? cur : next,
      );
    }, 200);
    return () => clearTimeout(t);
  }, [
    live,
    siteParts,
    mains,
    fw,
    fh,
    ver,
    frameKey,
    rowsMode,
    bp,
    custom,
    ask,
  ]);
  // A layer or a 3D object selected: the frame and the parts aren't.
  useEffect(() => {
    if (!sel.length && three?.sel == null) return;
    setFrameSel(false);
    setPartSel(null);
  }, [sel, three?.sel]);
  const partSize = (key, size) =>
    setPartSizes((cur) =>
      String(cur[key]) === String(size) ? cur : { ...cur, [key]: size },
    );
  function selectPart(key) {
    flushEdit();
    setSel([]);
    if (three?.sel != null) select3(null);
    setFrameSel(false);
    setPartSel(key);
  }
  /** A part opened: the design system or the data beside this page in the
      studio (which keeps this page's changes), a component's main in its
      system. */
  function openPart(p) {
    if (!p) return;
    if (p.kind === 'system') return openSystem();
    if (p.kind === 'comp') return goToMain(p.main.key);
    if (!studio) return;
    const it = studio.list.find((x) => x.key === p.src.key);
    if (it?.asset) studio.openFile(it.asset);
    else studio.open(p.src.key);
  }
  function partMenu(p, at) {
    const items =
      p.kind === 'comp'
        ? [
            { label: 'Edit main component', v: 'open', icon: 'pencil' },
            { label: 'Insert into the page', v: 'insert', icon: 'plus' },
          ]
        : [
            {
              label: `Open ${p.name}`,
              v: 'open',
              icon: p.kind === 'system' ? 'component' : 'database',
            },
          ];
    openMenu(at, items, (k) =>
      k === 'insert' ? insertComponent(p.main) : openPart(p),
    );
  }
  /** The page filled in again from `plain` where it shows the site's data,
      as one step, in place (the frame keeps its scroll and selection). */
  function showData(plain) {
    const dd = doc.current;
    if (!dd || kind !== 'html' || !plain) return;
    const binds = (el) =>
      [...el.attributes].some(
        (a) =>
          a.name === EACH ||
          a.name === 'data-fil-if' ||
          /^data-fil-bind(-|$)/.test(a.name),
      );
    const roots = [...dd.doc.querySelectorAll('[' + ID + ']')].filter((el) => {
      if (!binds(el)) return false;
      for (let a = el.parentElement; a; a = a.parentElement)
        if (binds(a)) return false;
      return true;
    });
    const ops = roots.flatMap((el) => fillOps(dd, el, plain));
    return ops.length ? commit(ops, { force: true }) : false;
  }
  /** A data file saved on top of its newest version: one saved meanwhile
      (another tab's table, an agent's set_data) comes back instead (`moved`),
      or a moment before this (`behind`), with its text; `onto` (its text, it)
      makes this change again on it, and that's saved on top, so the two don't
      split the file and neither drops out. The answer has the text saved
      (`saved`). */
  async function saveDataOnTop(asset, text, onto, o = {}) {
    let from = asset,
      mine = text;
    for (let tries = 0; tries < 5; tries++) {
      const out = await onSave({ asset: from, text: mine, ...o, guard: true });
      const newer = out?.moved || out?.behind;
      if (!newer || typeof out.text !== 'string')
        return out ? { ...out, saved: mine } : out;
      mine = onto(out.text, newer);
      from = newer;
    }
    return null;
  }
  /** Cells of the site's data typed beside the page (DataPreview's edit,
      a moment's worth at a time): the page shows them (at once, `shown`),
      then the data file saves them as a new version and the other pages it
      feeds follow, as the page's own typing does when it saves (pushData). */
  async function saveStageData(key, file, text, note, { show = true } = {}) {
    const was = pageDataRef.current;
    if (!was || !dataApi) return null;
    let data;
    try {
      data = readData(text, dataKind(file.mime_type) || 'json', file.name);
    } catch {
      return null;
    }
    const sources = was.sources.map((s) =>
      s.key === key ? { ...s, data } : s,
    );
    const next = {
      ...was,
      sources,
      plain: plainOf(...sources.map((s) => s.data)),
    };
    pageDataRef.current = next;
    setPageData(next);
    // (Not when the page shows it already: an undo put it back.)
    if (show) showData(next.plain);
    let out = null;
    try {
      // On top of a version saved meanwhile, its entries in with these.
      const kindOf = dataKind(file.mime_type) || 'json';
      let baseData = was.sources.find((s) => s.key === key)?.data || data,
        mineData = data;
      out = await saveDataOnTop(
        file,
        text,
        (theirs, newer) => {
          const t = readData(theirs, kindOf, newer.name || file.name);
          mineData = mergeData(baseData, mineData, t).data;
          baseData = t;
          return writeData(mineData);
        },
        { note, auto: true },
      );
      if (out?.asset && mineData !== data) {
        // What's saved is what the page shows.
        text = out.saved;
        const merged = {
          ...pageDataRef.current,
          sources: pageDataRef.current.sources.map((s) =>
            s.key === key ? { ...s, data: mineData } : s,
          ),
        };
        merged.plain = plainOf(...merged.sources.map((s) => s.data));
        pageDataRef.current = merged;
        setPageData(merged);
        showData(merged.plain);
      }
    } catch (e) {
      toast(e?.message || 'That change couldn’t be saved. Try again.', {
        bad: true,
      });
    }
    if (!out?.asset) {
      // Not saved: the page shows the data as it was.
      pageDataRef.current = was;
      setPageData(was);
      showData(was.plain);
      return null;
    }
    const now = pageDataRef.current;
    const saved = {
      ...now,
      sources: now.sources.map((s) =>
        s.key === key ? { ...s, asset: out.asset } : s,
      ),
    };
    pageDataRef.current = saved;
    setPageData(saved);
    if (dataApi.updatePages)
      try {
        const r = await dataApi.updatePages(
          out.asset,
          text,
          new Set([
            ...(studio?.dirty || []),
            ...(studio?.current ? [studio.current] : []),
          ]),
        );
        studio?.refresh?.([key, ...r.keys]);
        // (This page has it already.)
        const me = studio?.list?.find((x) => x.key === studio.current)?.name;
        const skipped = r.skipped.filter((x) => x !== me);
        if (r.updated || skipped.length)
          toast(
            `${r.updated ? `Updated ${r.updated === 1 ? '1 other page' : `${r.updated} other pages`}.` : ''}${skipped.length ? ` ${skipped.join(', ')} ${skipped.length === 1 ? 'has' : 'have'} unsaved changes: open ${skipped.length === 1 ? 'it' : 'them'} to bring the change in.` : ''}`.trim(),
            { quiet: !skipped.length },
          );
      } catch {
        toast(
          'Saved. The site’s other pages couldn’t be brought up to date: open them to bring the change in.',
          { bad: true },
        );
      }
    return out;
  }
  // The stage's data saves, one after another (an undo's after the cells
  // on their way), and each data file as the page last showed it from the
  // stage: what a step's undo puts back.
  const stageQueue = useRef(Promise.resolve());
  const stageShown = useRef({});
  const queueStage = (fn) => {
    const p = stageQueue.current.then(fn);
    stageQueue.current = p.catch(() => {});
    return p;
  };
  /** Data file `key` put back to `data` (cells typed on the stage, undone
      or redone): saved after the cells on their way, its other pages
      following; this page shows it already. */
  function putStageData(key, data, note) {
    stageShown.current[key] = data;
    flushLive();
    // (Once the cells waiting have started saving.)
    queueStage(() => new Promise((r) => setTimeout(r, 0))).then(() =>
      queueStage(() => {
        const cur = pageDataRef.current?.sources.find((s) => s.key === key);
        return cur
          ? saveStageData(key, cur.asset, writeData(data), note, {
              show: false,
            })
          : null;
      }),
    );
  }
  const dataEdit = (src) => ({
    save: (file, text, note) =>
      queueStage(() => saveStageData(src.key, file, text, note)),
    // A cell typed in: on the page at once (it saves a moment later, with
    // the cells typed after it), as a step whose undo puts the data back
    // too, and the other pages with it.
    shown: (data) => {
      const was = pageDataRef.current;
      if (!data || !was) return;
      const before =
        stageShown.current[src.key] ??
        was.sources.find((s) => s.key === src.key)?.data;
      if (before && JSON.stringify(before) === JSON.stringify(data)) return;
      stageShown.current[src.key] = data;
      if (
        showData(
          plainOf(
            ...was.sources.map((s) => (s.key === src.key ? data : s.data)),
          ),
        ) &&
        before
      ) {
        const step = hist.current.done.at(-1);
        if (step && !step.data)
          step.data = {
            undo: () => putStageData(src.key, before, 'Undone'),
            redo: () => putStageData(src.key, data, 'Redone'),
          };
      }
    },
    open: () =>
      openPart(placedRef.current.find((p) => p.key === 'data:' + src.key)),
  });
  const selPart =
    (partSel && placed.parts.find((p) => p.key === partSel)) || null;

  /** Every instance whose main has changed, remade from it (their own
      changes kept), as one step; how many were. */
  function updateComponents(o = {}) {
    const { ops, used, lost } = componentSyncOps(mains);
    if (!ops.length) return 0;
    if (!commit([...ops, ...componentsBlockOps([...used])], { force: true }))
      return 0;
    if (!o.quietly)
      toast(
        `Updated ${ops.length} ${ops.length === 1 ? 'instance' : 'instances'}${lost ? `; ${lost} of their own changes had nowhere to go` : ''}.`,
        { quiet: true },
      );
    return ops.length;
  }
  /** Ops bringing the page's instances up to `list`, the system's mains
      (their own changes kept): { ops, used (the mains they're of), lost
      (own changes with nowhere to go) }. */
  function componentSyncOps(list) {
    const dd = doc.current;
    const by = new Map(list.map((m) => [m.key, m]));
    const ops = [];
    const used = new Set();
    let lost = 0;
    // This page's own address: its links there are marked as the page shown.
    const here = site?.pagesOf?.(base.current)?.find((x) => x.here);
    const mySlug = here ? linkSlug(here.href) : null;
    const replaced = new Set();
    for (const i of instancesIn(dd.doc.body)) {
      const m = by.get(i.key);
      if (!m || mainHash(m) === i.hash || !i.el.isConnected) continue;
      if (i.el.hasAttribute('data-pen-ref')) {
        if ([...replaced].some((el) => el.contains(i.el))) continue;
        replaced.add(i.el);
      }
      const r = syncedMarkup(dd.doc, i.el, m, by, used);
      lost += r.lost.length;
      let html = r.html;
      const box = document.createElement('template');
      box.innerHTML = html;
      const el = box.content.firstElementChild;
      if (el) {
        // What it shows from the site's data, filled in again (an entry of
        // a list shows its own).
        if (pageData && /data-fil-bind/.test(html)) {
          const it = itemOf(i.el);
          renderData(
            el,
            (it && entryOf(it.item, pageData.plain)) ?? pageData.plain,
            (x) => x,
            pageData.plain,
          );
        }
        if (mySlug != null)
          for (const a of [el, ...el.querySelectorAll('a[href]')].filter((x) =>
            x.matches('a[href]'),
          )) {
            const h = a.getAttribute('href');
            // (A link to a part of a page, index.html#pricing, isn't one.)
            if (linkSlug(h) === mySlug && !/#/.test(h))
              a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
          }
        html = el.outerHTML;
      }
      ops.push({ t: 'replace', id: i.id, h: stamp(dd, html) });
      used.add(m);
    }
    return { ops, used, lost };
  }
  /** Every page this system feeds, brought up to it now it's saved (its
      tokens and components), each a new version; a page open with changes
      of its own says Components updated instead. */
  async function followSystem(asset, text, auto = false) {
    if (!system?.updatePages) return;
    try {
      // Not the file shown now (saved here on the way out to it): it takes
      // the change in place (`pulse`), keeping its selection and undo.
      const shown = !active && studio?.current ? studio.current : null;
      const r = await system.updatePages(
        asset,
        text,
        new Set([...(studio?.dirty || []), ...(shown ? [shown] : [])]),
      );
      studio?.refresh?.(r.keys);
      if (shown) {
        studio?.pulse?.(shown, { sys: { id: asset.id, at: asset.created_at } });
        const name = studio.list?.find((p) => p.key === shown)?.name;
        r.skipped = r.skipped.filter((x) => x !== name);
      }
      if ((r.updated && !auto) || r.skipped.length)
        toast(
          `${r.updated ? `Updated ${r.updated === 1 ? '1 page' : `${r.updated} pages`} to it.` : ''}${r.skipped.length ? ` ${r.skipped.join(', ')} ${r.skipped.length === 1 ? 'has' : 'have'} unsaved changes: open ${r.skipped.length === 1 ? 'it' : 'them'} to bring the change in.` : ''}`.trim(),
          { quiet: !r.skipped.length },
        );
    } catch (e) {
      toast(e?.message || 'The pages couldn’t be updated.', { bad: true });
    }
  }
  /** From the system: saved, then every page it feeds updated to it (its
      tokens and components), each as a new version. Pages open with
      unsaved changes are left for you. */
  async function updateAllPages() {
    if (!isSystem || !system?.updatePages) return;
    const h = hist.current;
    // Saving updates them.
    if ((h.done.at(-1) || null) !== h.saved)
      return void (await autosave.flush({ force: true, manual: true }));
    try {
      const r = await system.updatePages(
        base.current,
        serialize(doc.current),
        studio?.dirty || new Set(),
      );
      studio?.refresh?.(r.keys);
      const skip = r.skipped.length
        ? `${r.updated ? ' ' : ''}${r.skipped.join(', ')} ${r.skipped.length === 1 ? 'has' : 'have'} unsaved changes, so ${r.skipped.length === 1 ? 'it was' : 'they were'} left as ${r.skipped.length === 1 ? 'it is' : 'they are'}: open ${r.skipped.length === 1 ? 'it' : 'them'} to bring the change in.`
        : '';
      toast(
        (r.updated
          ? `Updated ${r.updated === 1 ? '1 page' : `${r.updated} pages`} to this system, ${r.updated === 1 ? 'as a new version' : 'each as a new version'}.`
          : r.skipped.length
            ? ''
            : r.total
              ? 'Every page is up to date.'
              : 'No pages use this system yet.') + skip,
        { quiet: !skip },
      );
    } catch (e) {
      toast(e?.message || 'The pages couldn’t be updated.', { bad: true });
    }
  }
  // Opened to show a main component (Go to main): select it, once the
  // page is live to scroll it into view and say where it is.
  const shownMain = useRef(null);
  useEffect(() => {
    if (
      status !== 'ready' ||
      !live ||
      !showMain?.key ||
      shownMain.current === showMain.seq
    )
      return;
    shownMain.current = showMain.seq;
    setTimeout(() => focusMain(showMain.key), 60);
    // A new request selects again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, live, showMain?.seq]);
  // Opened on the agent (Edit with agent on its node): its tab, and its
  // box focused once it's there.
  const [seed, setSeed] = useState(null);
  useEffect(() => {
    // Opened again after a restore: its history, still shown.
    if (openPanel?.id === 'history' && history) return void setPanel('history');
    if (openPanel?.id !== 'agent' || !agent || kind !== 'html') return;
    setPanel('agent');
    // (With what to ask typed in, not sent.)
    setSeed({ text: openPanel.text || '', n: openPanel.seq });
    // A new request opens it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPanel?.seq]);
  /** The page's Three.js scene as a model of its own, in the 3D editor:
      read in the frame (its objects, the surfaces its shaders draw baked,
      what its loop moves) and made a GLB (model3d/pageScene.js). */
  const toModel3d = async () => {
    if (!open3d || grabbing3 || !three?.ready) return;
    setGrabbing3(true);
    try {
      const { grabCode, grabFile } = await import('../model3d/pageScene.js');
      const r = await ask(
        { type: 'run3', code: grabCode(), opts: { seconds: 6, fade: 1 } },
        90000,
      );
      if (!r) throw new Error('The scene didn’t answer in time. Try again.');
      if (r.error) throw new Error(r.error);
      const name = String(title || asset.name || 'Scene').replace(
        /\.html?$/i,
        '',
      );
      const { file, note } = await grabFile(r.out, {
        html: src,
        name,
        asset: asset.id,
      });
      if (!(await open3d(file, { note, asset })))
        throw new Error('The model couldn’t be added to the canvas.');
    } catch (e) {
      toast(e?.message || 'This scene couldn’t be opened in the 3D editor.', {
        bad: true,
      });
    } finally {
      setGrabbing3(false);
    }
  };
  // Opened to take its scene to the 3D editor (a Three.js scene's Edit in
  // 3D): the Scene tab, then the scene once it has drawn a moment.
  useEffect(() => {
    if (openPanel?.id !== 'open3d') return;
    setLeft('scene');
    const at = (want3.current = Date.now());
    // A scene that never draws: said, not waited on.
    const t = setTimeout(() => {
      if (want3.current !== at) return;
      want3.current = 0;
      toast(
        'Its Three.js scene didn’t draw, so it couldn’t be opened in the 3D editor.',
        { quiet: true },
      );
    }, 20000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPanel?.seq]);
  useEffect(() => {
    if (!want3.current || !three?.ready || !three.tree) return;
    want3.current = 0;
    const t = setTimeout(toModel3d, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [three?.ready, three?.tree]);
  useEffect(() => {
    if (!want3.current || status !== 'ready' || three) return;
    want3.current = 0;
    toast(
      'This page doesn’t draw a Three.js scene, so there’s nothing to open in the 3D editor.',
      { quiet: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, three]);
  /** A message to the agent from the floating bar: in the Agent panel,
      about the selection, sent as if typed there. */
  const askAgent = (text) => {
    setFocusOff(false);
    setPanel('agent');
    setSeed({ text, n: Date.now(), send: true });
  };
  // A message a new page left for this page (its footer's link, a button
  // leading to it): sent in the Agent panel once the agent is free, as if
  // typed there, about the page rather than a selection; its cost is asked
  // as for any edit.
  useEffect(() => {
    if (
      !nextUp.length ||
      status !== 'ready' ||
      kind !== 'html' ||
      !agent ||
      agentBusy ||
      agentRun ||
      approval.asking ||
      planning
    )
      return;
    const [first, ...rest] = nextUp;
    setNextUp(rest);
    setFocusOff(true);
    setPanel('agent');
    setSeed({ text: first.prompt, n: Date.now(), send: true });
    // (The rest wait for this one: agentBusy and agentRun hold them.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextUp, status, kind, agentBusy, agentRun, approval.asking, planning]);
  /* The request's task (agentTask.js): each message is a step (the
     person's, or one the task takes on its own), and so is its run with
     the look at what it made. When the look finds something off, the next
     step fixes it (Fix these, pressed for them), asked or auto-accepted as
     any run is, until a look finds nothing, a run doesn't work, or the
     task's budget or steps run out (Settings › Agents). A plan to build,
     directions to pick or a price to approve hold it for the person; one
     that costs more than the task has left always asks. */
  const { user: signedIn } = useAuth() || {};
  // The step under way: its task, when it was sent, and its run.
  const stepRef = useRef(null);
  const ENDED = ['failed', 'nsfw', 'canceled', 'unknown'];
  const jobCredits = (id) => {
    const st = id && agent?.status(id);
    return st && !ENDED.includes(st.status) ? st.job?.credits || 0 : 0;
  };
  const spentOf = (t) =>
    (t.jobs || []).reduce((n, id) => n + jobCredits(id), 0) +
    madeRef.current
      .filter((m) => m.approved && (t.media || []).includes(m.key))
      .flatMap((m) => m.items)
      .reduce((n, x) => n + (x.error ? 0 : x.cost || 0), 0);
  /** Where task `t`'s newest step is (agentTask.js stepOf). */
  const stepOf = (t) => {
    const st = stepRef.current;
    // A step from before this visit: the newest look at its runs, to fix
    // on Continue.
    if (!st || st.task !== t.id) {
      const l = looks.filter((x) => (t.jobs || []).includes(x.jobId)).at(-1);
      const off =
        !!l &&
        !l.ok &&
        !l.error &&
        !l.checking &&
        !l.fixed &&
        !!l.issues?.length;
      return {
        id: 'kept:' + (l?.jobId || t.id),
        own: false,
        reply: 'done',
        started: true,
        more: off,
        look: off ? l.jobId : null,
      };
    }
    const id = 'step:' + st.at;
    // Read and priced: its price asked waits for the person.
    if (st.open || agentBusy)
      return approval.asking
        ? {
            id: id + ':ask',
            reply: 'done',
            waiting:
              approval.asking.maximum > (approval.asking.left ?? Infinity)
                ? 'over'
                : 'approval',
          }
        : { id, reply: 'writing' };
    const s = {
      id,
      own: true,
      reply: 'done',
      started: false,
      more: false,
      running: false,
      waiting: '',
      failed: false,
    };
    if (st.jobId) {
      s.started = true;
      // Its run going, or landing. (The editor's state can lag this ref by
      // a render either way, so its job's own state counts too.)
      const job = agent?.status(st.jobId)?.status;
      if (
        agentRun?.jobId === st.jobId ||
        agentBusy ||
        !['completed', ...ENDED].includes(job)
      )
        return { ...s, running: true };
      const gone = missed.find((m) => m.jobId === st.jobId);
      if (gone)
        return gone.canceled
          ? { ...s, stopped: true }
          : { id, reply: 'failed', why: 'run' };
      // Then the look at what it made.
      const l = looks.find((x) => x.jobId === st.jobId);
      if (l?.checking) return { ...s, running: true };
      return l && !l.ok && !l.error && !l.fixed && l.issues?.length
        ? { ...s, more: true, look: l.jobId }
        : s;
    }
    // Claude working with Fil's tools: going while its reply is, waiting
    // on a paid run it holds for the person, then the page's change it
    // asked for, made next (below) as the task's next step.
    if (st.work) {
      const r = work.replyTo(st.work);
      if (!r || workGoing(r)) return { ...s, started: true, running: true };
      if (r.status !== 'done') return { id, reply: 'failed', why: 'reply' };
      if (r.plan?.agent?.state === 'waiting' && r.plan.agent.held?.length)
        return { ...s, started: true, waiting: 'approval' };
      if (r.plan?.agent?.state === 'running')
        return { ...s, started: true, running: true };
      // (Going while its change is being sent, until that's a step of its own.)
      return changeOf(r) && (!changeTaken(r.id) || changing.current === r.id)
        ? { ...s, started: true, running: true }
        : { ...s, started: true };
    }
    const v = variants.find((x) => x.at === st.at);
    if (v)
      return v.closed
        ? { ...s, started: true }
        : { ...s, started: true, waiting: 'directions' };
    const p = answers.find((x) => x.at === st.at && x.plan);
    if (p) return p.built ? s : { ...s, waiting: 'build' };
    const m = missed.find((x) => x.at === st.at);
    if (m)
      return m.canceled
        ? { ...s, stopped: true }
        : { id, reply: 'failed', why: m.answer ? 'reply' : 'run' };
    // Answered, or the site or a page changed, or pictures made.
    return {
      ...s,
      started:
        pagesMade.some((x) => x.at === st.at) ||
        made.some((x) => x.at === st.at),
    };
  };
  const designTask = useAgentTask({
    key: threadKey && kind === 'html' && agent ? 'design:' + threadKey : null,
    user: signedIn,
    stepOf,
    spentOf,
    // As much as its last run held, for the fix after it.
    hold: (t) => jobCredits(t.jobs?.at(-1)),
    steered: steerNext(threadKey ? 'design:' + threadKey : null),
    // Fix these, for the person: what the look found, as its next edit.
    carry: (next, info, s) => {
      const l = looks.find((x) => x.jobId === s.look);
      if (!l) return false;
      return new Promise((done) => {
        setPanel('agent');
        setSeed({
          text: fixPrompt(l),
          n: Date.now(),
          send: true,
          fix: l.jobId,
          carry: true,
          done,
        });
      });
    },
  });
  /** What the step under way ran, kept on its task: its runs' jobs and
      the pictures it made alone. */
  function taskRan({ jobs = [], media = [] }) {
    designTask.put((t) =>
      t.id === stepRef.current?.task
        ? {
            ...t,
            jobs: [...(t.jobs || []), ...jobs].slice(-60),
            media: [...(t.media || []), ...media].slice(-30),
          }
        : t,
    );
  }
  /** What the task going on has left, set on a run's price asked: one
      that costs more asks, Auto or not (approvals.js startsUnasked). */
  const taskLeft = () => {
    const t = designTask.now();
    return t && GOING.includes(t.state) && t.id === stepRef.current?.task
      ? Math.max(0, t.budget - spentOf(t))
      : Infinity;
  };
  // Whether that task is a loop (src/data/agentLoop.js), whose budget is
  // the OK to spend it (approvals.js loopApproval).
  const taskLoop = () => {
    const t = designTask.now();
    return inLoop(t) && t.id === stepRef.current?.task;
  };

  // Messages typed while the agent works (agentQueue.js): each sent in the
  // Agent panel, as if typed there, once it's done (its look at the result
  // too, and what a new page left); a steered one at its next step, ahead
  // of the rest. One steered in while the message before is still being
  // read or priced (nothing spent) stops that one, quietly, and the two
  // are read again as one.
  // (Claude working with Fil's tools on a message holds the rest too.)
  const between =
    status === 'ready' &&
    kind === 'html' &&
    !!agent &&
    !agentBusy &&
    !agentRun &&
    !approval.asking &&
    !planning &&
    !vary &&
    !work.busy;
  // The page's change Claude asked for, working with Fil's tools
  // (server/designChat.js): made once, as this page's edit, with what went
  // with the message it answers, a step of the same task.
  useEffect(() => {
    const st = stepRef.current;
    if (!st?.work || !between) return;
    const r = work.replyTo(st.work);
    const change = changeOf(r);
    if (!change || changeTaken(r.id) || changing.current === r.id) return;
    changing.current = r.id;
    // Taken as it's sent (its turn says so), given back if it can't go now.
    takeChange(r.id);
    const was = workSent.current.get(st.work);
    setPanel('agent');
    setSeed({
      text: change,
      n: Date.now(),
      send: true,
      edit: true,
      carry: true,
      ...(was?.ctx ? { ctx: was.ctx } : {}),
      done: (ok) => {
        changing.current = null;
        if (!ok) forgetChange(r.id);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.messages, between]);
  // (A message queued waits while the task goes on; one steered goes at
  // its next step, in place of the fix it would make.)
  const queue = useAgentQueue({
    key: threadKey ? 'design:' + threadKey : null,
    free:
      between &&
      !nextUp.length &&
      !looks.some((l) => l.checking) &&
      designTask.task?.state !== 'running',
    open: between && !nextUp.length,
    send: (x) =>
      new Promise((done) => {
        setPanel('agent');
        setSeed({
          text: x.text,
          ctx: x.with?.ctx || null,
          n: Date.now(),
          send: true,
          done,
        });
      }),
    join: (x) => {
      const t = turnRef.current;
      const now = approval.asking || planning;
      if (!t || t.locked || t.canceled || !now?.prompt) return null;
      t.quiet = true;
      if (approval.asking) approval.asking.answer(false);
      else t.cancel();
      return {
        text: joinText(now.prompt, x.text),
        with: { ctx: joinCtx(now.ctx, x.with?.ctx) },
      };
    },
  });
  // The selection's component, for the inspector.
  const compInfo = (() => {
    if (kind !== 'html' || !d || sel.length !== 1) return null;
    const el = byId(d, primary);
    if (!el || el === d.root) return null;
    const inst = instanceOf(el);
    if (inst) {
      const m = mainFor(inst);
      return {
        type: 'instance',
        name: compName(inst),
        root: inst === el,
        gone: !m,
        stale: !!m && mainHash(m) !== (inst.getAttribute('data-fil-ch') || ''),
        overrides:
          inst.querySelectorAll(`[${OVERRIDE}]`).length +
          (inst.hasAttribute(OVERRIDE) ? 1 : 0),
        others: mains.filter((x) => x !== m),
        onSelect: () => setSel([inst.getAttribute(ID)]),
        onMain: m ? () => goToMain(m.key) : null,
        onReset: m ? resetInstance : null,
        onDetach: detachInstance,
        onSwap: swapInstance,
        onUpdate: updateComponents,
        // Its variant, properties and own changes (editorTools.js).
        ...(m ? comps.instanceInfo(inst, el) : {}),
        // The library its main came from (libraries.js).
        lib: m ? libraryOfMain(m.key) : null,
      };
    }
    const main = isSystem && el.closest('[data-fil-main]');
    if (main) {
      const root = mainRootOf(el);
      return {
        type: 'main',
        name:
          main.getAttribute('data-fil-name') ||
          main.getAttribute('data-fil-main'),
        root: root === el,
        onSelect: root ? () => setSel([root.getAttribute(ID)]) : null,
        onUpdatePages: system?.updatePages ? updateAllPages : null,
        ...(root ? comps.mainInfo(el) : {}),
        lib: libraryOfMain(main.getAttribute('data-fil-main')),
      };
    }
    return { type: 'none', onCreate: createComponent };
  })();
  // A token's value where the page doesn't have it yet: its system's, as
  // the variable's fallback, so it shows before the page takes them.
  const tokenVar = (t) =>
    isSystem || docTokens.some((x) => x.name === t.name)
      ? `var(${t.name})`
      : `var(${t.name}, ${t.value})`;
  /** A colour token on the selection: its fill, or its text for text. */
  function applyToken(t, as) {
    const v = tokenVar(t);
    const prop =
      as === 'text'
        ? 'color'
        : as === 'stroke'
          ? 'border-color'
          : as === 'fill'
            ? 'background-color'
            : infos.every((i) => i.text)
              ? 'color'
              : 'background-color';
    api.style(prop, v);
  }
  function applyTextStyle(s) {
    const map = {};
    for (const [part, prop] of [
      ['family', 'font-family'],
      ['size', 'font-size'],
      ['weight', 'font-weight'],
      ['line-height', 'line-height'],
      ['letter-spacing', 'letter-spacing'],
    ])
      if (s.parts[part]) map[prop] = tokenVar(s.parts[part]);
    api.styles(map);
  }
  /** A token's new value, in the system being edited (one undo step; a
      drag of the colour is one). */
  function setToken(name, value, o) {
    const next = docTokens.map((t) => (t.name === name ? { ...t, value } : t));
    writeTokens(next, { merge: o?.merge && 'token:' + name });
  }
  async function exportSystem(as) {
    const text = isSystem
      ? serialize(doc.current)
      : sys?.text ||
        (pageTokens.length
          ? buildSystem({
              ...systemFromPage(
                serialize(doc.current),
                `${pageTitle()} system`,
              ),
              tokens: pageTokens,
            })
          : null);
    if (!text) return;
    const files = exportFiles(text);
    const name =
      (systemName(text) || 'design-system')
        .replace(/[^\w -]+/g, '')
        .trim()
        .replace(/\s+/g, '-') || 'design-system';
    if (as === 'copy') {
      await navigator.clipboard?.writeText(files['tokens.css']).catch(() => {});
      return toast('Copied the CSS variables.', { quiet: true });
    }
    const [body, type, ext] =
      as === 'zip'
        ? [zipFiles(files), 'application/zip', '.zip']
        : as === 'json'
          ? [files['tokens.json'], 'application/json', '.tokens.json']
          : [files['tokens.css'], 'text/css', '.css'];
    const url = URL.createObjectURL(new Blob([body], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name + ext;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  /** A design system from a file: merged into the system being edited, or
      the page's system (a new version of it), or a new one for this page. */
  async function importSystem(file) {
    try {
      const got = await readSystemFile(
        file.name,
        /\.zip$/i.test(file.name)
          ? new Uint8Array(await file.arrayBuffer())
          : await file.text(),
      );
      if (!got.tokens.length && !got.components.length)
        throw new Error('That file has no design tokens or components in it.');
      const skipped = got.skipped?.length
        ? ` (${got.skipped.length} skipped)`
        : '';
      if ((isSystem || sys?.text) && !got.tokens.length)
        throw new Error(
          'That file has components but no tokens. Drop it on the canvas to add it as its own design system.',
        );
      if (isSystem) {
        const text = withGuide(
          serialize(doc.current),
          mergeTokens(docTokens, got.tokens),
        );
        await swapTo(text);
        return toast(
          `Imported ${got.tokens.length} tokens from ${got.kind}${skipped}.`,
          { quiet: true },
        );
      }
      if (sys?.asset && sys.text) {
        const text = withGuide(
          sys.text,
          mergeTokens(tokensOf(sys.text), got.tokens),
        );
        await system.save(
          sys.asset,
          text,
          `Imported from ${file.name}`,
          sys.node,
        );
        setSysTick((n) => n + 1);
        return toast(
          `Imported ${got.tokens.length} tokens into ${sys.name}${skipped}. Update this page to use them.`,
          { quiet: true },
        );
      }
      if (!system)
        throw new Error(
          'Open this page from its canvas to give it a design system.',
        );
      const node = await system.create({
        asset: base.current,
        mode: 'import',
        sys: { ...got, note: `Imported from ${file.name}` },
      });
      if (node) madeSys.current = node;
      setSysTick((n) => n + 1);
      toast(
        `Added the ${got.name} design system${skipped}. Update this page to use it.`,
        { quiet: true },
      );
    } catch (e) {
      toast(e?.message || 'That file couldn’t be imported.', { bad: true });
    }
  }
  // The page's own name: its title up to a dash or bar, else the file's.
  const pageTitle = () =>
    (
      String(doc.current?.doc.title || '')
        .split(/\s[—–|·-]\s/)[0]
        .trim() || String(asset.name || 'Page').split(/[,:.]/)[0]
    ).slice(0, 48);
  async function createSystem(mode) {
    if (!system)
      return toast(
        'Open this page from its canvas to give it a design system.',
        { bad: true },
      );
    try {
      if (mode === 'ai') {
        // Made from the page as last saved; nothing is saved before the
        // cost is confirmed.
        const h = hist.current;
        const node = await system.create({
          asset: base.current,
          mode: 'ai',
          unsaved: (h.done.at(-1) || null) !== h.saved,
        });
        if (node) madeSys.current = node;
      } else {
        const made = systemFromPage(
          serialize(doc.current),
          `${pageTitle()} system`,
        );
        if (!made.tokens.length)
          throw new Error(
            'This page has no colours or fonts written as variables to make a system from. Try Make one with AI.',
          );
        const node = await system.create({
          asset: base.current,
          mode: 'extract',
          sys: made,
        });
        if (node) madeSys.current = node;
        // The page uses it from now on.
        if (node) writeTokens(made.tokens, { node });
      }
      setSysTick((n) => n + 1);
    } catch (e) {
      if (!/canceled before spending/i.test(e?.message || ''))
        toast(e?.message || 'The design system couldn’t be made.', {
          bad: true,
        });
    }
  }
  async function openSystem() {
    if (!sys?.asset) return;
    // Opened beside this page, which keeps its changes.
    if (studio) return studio.openFile(sys.asset);
    if (!(await autosave.flush({ force: true }))) return;
    system.open(sys.asset);
  }

  /** A new page on the canvas, opened here: blank with this page's (or
      system's) colours and type, a copy of this page as it is now, or
      made by a model from `prompt` to match it (confirmed with its cost
      first). Returns whether it was made or started. */
  async function newPage(
    mode,
    prompt,
    { name: named = '', stay = false, text: brought = null } = {},
  ) {
    const dd = doc.current;
    if (!dd || !studio) return false;
    // A collection's detail page ("detail:products").
    if (mode.startsWith('detail:')) return entries.newDetailPage(mode.slice(7));
    await flushEdit();
    // A page made with AI matches this one as last saved: nothing is saved
    // before its cost is confirmed.
    const h = hist.current;
    const unsaved = (h.done.at(-1) || null) !== h.saved;
    const text = serialize(dd);
    const taken = new Set(studio.list.map((p) => p.name));
    const free = (n) => {
      let i = 2,
        out = n;
      while (taken.has(out)) out = `${n} ${i++}`;
      return out;
    };
    const name = free(
      named
        ? named
        : mode === 'duplicate'
          ? `${title || pageTitle()} copy`
          : mode === 'blank'
            ? 'Untitled page'
            : // What it is, before its details: "Pricing page" from "A pricing
              // page with three plans".
              prompt
                .replace(/\s+/g, ' ')
                .trim()
                .replace(/^(an?|the)\s+/i, '')
                .split(
                  /[,.;:]|\s(?:with|that|for|which|where|using|showing)\s/i,
                )[0]
                .replace(/^(.{45}).*$/, (m, head) =>
                  head.replace(/\s+\S*$/, ''),
                )
                .replace(/^./, (c) => c.toUpperCase()) || 'New page',
    );
    const node = isSystem ? studio.current : sys?.node || null;
    try {
      const made = await studio.create({
        mode,
        stay,
        from: base.current,
        opened: asset,
        name,
        prompt,
        unsaved,
        system: node,
        text:
          mode === 'import'
            ? brought
            : mode === 'duplicate'
              ? text
              : mode === 'blank'
                ? blankPage({
                    title: name,
                    // Its system's tokens, else this page's own variables.
                    tokens: isSystem
                      ? docTokens
                      : sysTokens.length
                        ? sysTokens
                        : docTokens.length
                          ? docTokens
                          : systemFromPage(text).tokens,
                    fonts: fontLinks(isSystem || !sys?.text ? text : sys.text),
                    system: node,
                  })
                : undefined,
      });
      return !!made;
    } catch (e) {
      if (!/canceled before spending/i.test(e?.message || ''))
        toast(e?.message || 'The page couldn’t be made.', { bad: true });
      return false;
    }
  }

  /** A page brought in from elsewhere, as it is there, a new page of the
      site (Pages' Import): a website's (as a link pasted on the canvas
      brings it, links.js), an HTML file's, or, from Figma, its layers
      pasted here. Resolves true once it's made. */
  const importPage = studio?.create
    ? {
        link: async (href, onStep) => {
          if (!studio.importLink) return false;
          try {
            const web = await studio.importLink(href);
            onStep('Adding it as a page');
            return await newPage('import', null, {
              name: web.title,
              text: web.html,
            });
          } catch (e) {
            toast(e?.message || 'That page couldn’t be brought in.', {
              bad: true,
            });
            return false;
          }
        },
        file: async (f) => {
          if (f.size > 2 * 1024 * 1024)
            return void toast(
              'That page is over 2 MB, which is more than a page can be.',
              { bad: true },
            );
          const html = await f.text();
          const named = /<title[^>]*>([^<]*)<\/title>/i
            .exec(html)?.[1]
            ?.replace(/\s+/g, ' ')
            .trim();
          return newPage('import', null, {
            name: named || f.name.replace(/\.html?$/i, ''),
            text: html,
          });
        },
        figfile: async (out) => {
          const source = doc.current;
          let body = out.html;
          const images = /data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g;
          const urls = [...new Set(body.match(images))];
          if (urls.length && dataApi?.pictures) {
            if (urls.length > MAX_PICTURES) throw Error('Too many pictures in this page.');
            const saved = await dataApi.pictures(urls);
            const refs = new Map(urls.map((url, i) => {
              if (!saved?.[i]?.id) throw Error('An image could not be saved.');
              return [url, 'facet:asset/' + saved[i].id];
            }));
            body = body.replace(images, (url) => refs.get(url));
          }
          if (source !== doc.current) throw Error('The active page changed. Please select the file again.');
          const name = out.name.slice(0, 100);
          const { width: w, height: h } = out.bounds;
          const fit = `@media(width < ${w}px){body{height:${h*100/w}vw;overflow:clip}body>div[data-fil-frame]{transform-origin:0 0;scale:calc(100vw / ${w}px)}}`;
          const sheet = `<div data-fil-frame="${w} ${h}" style="position:relative;width:${w}px;height:${h}px">${body}</div>`;
          const text = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)}</title><style>*{box-sizing:border-box}body{margin:0}${fit}</style></head><body>${sheet}</body></html>`;
          if (new Blob([text]).size > 2 * 1024 * 1024) throw Error('This page exceeds 2 MB.');
          return newPage('import', null, { name, text });
        },
        figma: () =>
          toast(
            'In Figma, select the layers and copy them (⌘C), then paste here (⌘V).',
            { quiet: true },
          ),
      }
    : null;

  /** Saves the file as a new version (on its own as changes settle, see
      useAutosave, or now with ⌘S). */
  async function save(opts) {
    const auto = opts?.auto === true;
    const dd = doc.current;
    if (!dd) return false;
    // Another save on its way (a restore, the agent's): not yet.
    if (savingRef.current) return null;
    await flushEdit();
    const h = hist.current;
    if ((h.done.at(-1) || null) === h.saved) {
      if (!auto) toast('Saved: every change saves as you go.', { quiet: true });
      return true;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await merging.current;
      let out, text, top, was;
      // On top of the newest version, with what it changed in this copy: the
      // server says when one was saved that this copy hasn't heard of, or a
      // moment before this one from the same version. A merge that fails
      // saves as it is, so the work is still kept.
      let guard = true;
      let also = null;
      for (let tries = 0; ; tries++) {
        if (tries >= 5) guard = false;
        const known = histRef.current?.newest?.(base.current);
        try {
          if (known && known.id !== base.current?.id)
            await mergeFrom(known, { force: true });
        } catch (e) {
          console.warn(
            'Fil: a newer version couldn’t come in before saving.',
            e,
          );
          guard = false;
        }
        const now = doc.current;
        // What's saved is the file as it is now; changes made while it saves
        // stay unsaved.
        top = h.done.at(-1) || null;
        if (top === h.saved) return true;
        h.pin = top;
        was = baseOf(now);
        text = serialize(now);
        // What changed since the last save, in words, for its version.
        const from = h.saved ? h.done.indexOf(h.saved) + 1 : 0;
        const note =
          kind === 'html'
            ? saveNote(
                now,
                h.done.slice(Math.max(0, from), h.done.indexOf(top) + 1),
              )
            : null;
        out = await onSave({
          asset: base.current,
          text,
          auto,
          ...(branchRef.current ? { branch: branchRef.current.id } : {}),
          ...(note ? { note } : {}),
          ...(guard && !branchRef.current ? { guard } : {}),
          ...(also ? { also } : {}),
        });
        if (!out) return false;
        // On a branch, the branch moves on; the page's node doesn't.
        if (branchRef.current && out.asset)
          moveBranch(branchRef.current.id, out.asset.id);
        const newer = guard && (out.moved || out.behind);
        if (!newer) break;
        // (Saved already, a moment after theirs: it's put on top of theirs.)
        if (out.behind) also = out.asset;
        keepText(newer.id, out.text);
        try {
          await mergeFrom(newer, { force: true });
        } catch (e) {
          console.warn(
            'Fil: a newer version couldn’t come in before saving.',
            e,
          );
          guard = false;
          if (out.behind) break;
        }
      }
      if (out.asset) base.current = out.asset;
      h.saved = top;
      matched.current = was;
      bump();
      setHistTick((t) => t + 1);
      onSaved?.(out, text);
      await pushVars(auto);
      await pushData(auto);
      // A design system's pages follow it.
      if (isSystem && out.asset) await followSystem(out.asset, text, auto);
      return true;
    } catch (e) {
      toast(e?.message || 'The design couldn’t be saved. Try again.', {
        bad: true,
      });
      return false;
    } finally {
      h.pin = null;
      savingRef.current = false;
      setSaving(false);
    }
  }
  /** A page's changes to its design system's variables, into the system
      (a new version of it), then into the other pages it feeds, so the
      whole site follows. */
  async function pushVars(auto = false) {
    const names = [...editedVars.current];
    const gone = [...goneVars.current];
    if (
      (!names.length && !gone.length) ||
      isSystem ||
      !sys?.asset ||
      !sys.text ||
      !system?.save
    )
      return;
    const el = tokensEl();
    if (!el?.getAttribute('data-system')) return;
    const now = cssToTokens(el.textContent).filter((t) =>
      names.includes(t.name),
    );
    const was = tokensOf(sys.text);
    // Those renamed or deleted here, there too (its own uses following,
    // and its renames kept for the other pages).
    const moves = {};
    let renames = renamesOf(sys.text);
    let base = was;
    for (const [a, b] of gone) {
      const t = base.find((x) => x.name === a);
      if (!t) continue;
      moves[a] = b ? { to: b } : { value: t.value };
      if (b) renames = addRename(renames, a, b);
      base = b
        ? base.map((x) => (x.name === a ? { ...x, name: b } : x))
        : base.filter((x) => x.name !== a);
    }
    base = base.map((t) => ({ ...t, value: moveVars(t.value, moves) }));
    const next = mergeTokens(base, now);
    editedVars.current.clear();
    goneVars.current.clear();
    if (same(next, was) && !Object.keys(moves).length) return;
    // Its system open here (shown, or with changes of its own): handed to
    // its editor, which saves them itself, so its versions stay in one line
    // and its pages follow from there.
    if (
      studio?.pulse &&
      sys.node &&
      (studio.current === sys.node || studio.dirty?.has(sys.node))
    ) {
      studio.pulse(sys.node, { tokens: now, gone });
      return;
    }
    try {
      const sysText = withRenames(
        withGuide(moveVarsInHtml(sys.text, moves), next),
        renames,
      );
      const saved = await system.save(
        sys.asset,
        sysText,
        `Variables from ${pageTitle()}`.slice(0, 120),
        sys.node,
      );
      setSysTick((n) => n + 1);
      let others = 0;
      if (saved?.asset && system.updatePages) {
        const r = await system.updatePages(
          saved.asset,
          sysText,
          new Set([
            ...(studio?.dirty || []),
            ...(studio?.current ? [studio.current] : []),
          ]),
        );
        // Its system's editor, open here without changes, reads it again.
        studio?.refresh?.([sys.node, ...r.keys].filter(Boolean));
        others = r.updated;
      }
      if (!auto)
        toast(
          `${sys.name} has the new ${now.length === 1 ? 'variable' : 'variables'}${others ? `, and ${others === 1 ? '1 other page' : `${others} other pages`} updated` : ''}.`,
          { quiet: true },
        );
    } catch (e) {
      toast(e?.message || `${sys.name} couldn’t take the new variables.`, {
        bad: true,
      });
    }
  }
  /** Closing saves what isn't saved yet; it asks only when that fails, or
      a picture on its way would be lost. */
  async function requestClose() {
    await flushEdit();
    const h = hist.current;
    if (
      (h.done.at(-1) || null) !== h.saved &&
      !(await autosave.flush({ force: true }))
    )
      return setAskClose(true);
    if (making) return setAskClose(true);
    onClose();
  }

  /* ---------- drawing ---------- */
  const rects = geo.rects;
  const primaryRect = primary && rects[primary];
  const zoomOnce = useRef(null);
  const zoomRef = useRef(null);
  zoomRef.current = zoomToSel;
  useEffect(() => {
    if (!zoomOnce.current || zoomOnce.current !== primary || !primaryRect)
      return;
    zoomOnce.current = null;
    // Once the page has scrolled it into view: the main with its variants
    // (its cell), whole, at 100% at most.
    setTimeout(async () => {
      const cell = d && byId(d, primary)?.closest('[data-fil-main]');
      const cid = cell?.getAttribute(ID);
      const r = cid
        ? (await ask({ type: 'rectsOf', ids: [cid] }))?.rects?.[cid]
        : null;
      zoomRef.current?.(1, r?.[2] > 0 ? r : null);
    }, 250);
    // Once, when the main's place is known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, primaryRect]);
  const single = sel.length === 1 && primary !== rootId;
  /** Where the floating bar goes: by what's selected on this page and in
      view (its part in the frame), while nothing else has the stage (a
      drag, typing in place, the agent at work, an earlier version, Play,
      another tool). */
  /** The box around what's selected on this page, where it shows on the
      stage (its part in the frame, in view); null when some of it isn't
      measured yet (`whole`), or none of it shows. */
  const selOnStage = (whole = false) => {
    if (!d || (kind !== 'html' && kind !== 'svg') || sel.includes(rootId))
      return null;
    const rs = sel
      .map((id) => rects[id])
      .filter((r) => r && r[2] >= 0 && r[3] >= 0);
    if (!rs.length || (whole && rs.length !== sel.length)) return null;
    const b = S([
      Math.min(...rs.map((r) => r[0])),
      Math.min(...rs.map((r) => r[1])),
      0,
      0,
    ]);
    const e = S([
      Math.max(...rs.map((r) => r[0] + r[2])),
      Math.max(...rs.map((r) => r[1] + r[3])),
      0,
      0,
    ]);
    const x1 = Math.max(b.left, v.x, 0),
      y1 = Math.max(b.top, v.y, 0),
      x2 = Math.min(e.left, v.x + fw * v.z, stageSize[0]),
      y2 = Math.min(e.top, v.y + fh * v.z, stageSize[1]);
    return x2 > x1 && y2 > y1
      ? { left: x1, top: y1, width: x2 - x1, height: y2 - y1 }
      : null;
  };
  const fbarBox = (() => {
    // (An SVG's shapes have theirs too: FloatBar.jsx SvgBar.)
    if (
      !fbarOn ||
      (kind !== 'html' && kind !== 'svg') ||
      status !== 'ready' ||
      asleep ||
      !d ||
      !infos.length ||
      sel.includes(rootId)
    )
      return null;
    if (
      editing ||
      drag ||
      working ||
      viewing ||
      play ||
      frameSel ||
      partSel ||
      tool !== 'select' ||
      space ||
      vec ||
      svgText
    )
      return null;
    if (kind === 'svg' && !svgShapes(infos)) return null;
    return selOnStage(true);
  })();
  const name = (id) => {
    const el = d && byId(d, id);
    return el ? infoOf(d, id).name : '';
  };
  const measure =
    alt && primaryRect && hover && hover !== primary && rects[hover]
      ? measureLines(primaryRect, rects[hover])
      : [];
  const clipStyle = {
    clipPath: `inset(${Math.max(0, v.y - 14)}px ${Math.max(0, stageSize[0] - (v.x + fw * v.z) - 14)}px ${Math.max(0, stageSize[1] - (v.y + fh * v.z) - 14)}px ${Math.max(0, v.x - 14)}px)`,
  };
  // The components of the libraries the site uses (libraries.js), each a
  // group of its own after the rest.
  const libItems = useMemo(
    () =>
      kind !== 'html' || !libNode
        ? []
        : (libs.list || [])
            .filter(
              (l) =>
                libs.using.includes(l.node) && libs.files.get(l.node)?.text,
            )
            .flatMap((l) =>
              mainsOf(libs.files.get(l.node).text).map((m) => ({
                key: `lib:${l.node}:${m.key}`,
                group: `From ${l.name}`,
                label: m.name,
                icon: 'book',
                tip: m.name,
                lib: l,
                main: m,
              })),
            ),
    [kind, libNode, libs.list, libs.using, libs.files],
  );
  const items =
    kind === 'svg'
      ? SVG_ITEMS
      : [
          ...HTML_ITEMS.filter(
            (i) => (agent || !i.agent) && (scenes || !i.scenes),
          ),
          ...libItems,
        ];
  /** The selected text rewritten as `way` asks (quickWords.js), as one undo
      step; left as it is if it was changed while it was written. */
  async function rewrite(way) {
    const id = selRef.current.at(-1);
    const el = byId(doc.current, id);
    if (!el || wording || !images?.words) return;
    const was = el.innerHTML;
    const source = wordsSource(was, el.textContent);
    setWording(id);
    try {
      const out = await images.words({
        way,
        ...source,
        tag: el.localName,
        around: wordsAround(el),
      });
      const now = byId(doc.current, id);
      if (!now || now.innerHTML !== was) return;
      const h =
        out.html != null
          ? keptMarkup(source.html || '', out.html)
          : esc(out.text || '');
      if (h.trim())
        commit([{ t: 'html', id, h: stamp(doc.current, h, false) }]);
    } catch (e) {
      toast(e?.message || 'That couldn’t be rewritten. Try again.', {
        bad: true,
      });
    } finally {
      setWording(null);
    }
  }
  /** The selected picture's alt text, written from the picture. */
  async function writeAlt() {
    const id = selRef.current.at(-1);
    const el = byId(doc.current, id);
    const ref = FILE_SRC.exec(el?.getAttribute('src') || '')?.[1];
    if (!ref || wording || !images?.altText) return;
    const src = el.getAttribute('src');
    setWording(id);
    try {
      const out = await images.altText({ ref, around: wordsAround(el) });
      const now = byId(doc.current, id);
      if (now?.getAttribute('src') === src && out?.text)
        commit(attrOps([id], { alt: out.text }));
    } catch (e) {
      toast(e?.message || 'That couldn’t be written. Try again.', {
        bad: true,
      });
    } finally {
      setWording(null);
    }
  }
  /** The canvas's scenes of `kind` ('motion') for Insert. */
  const sceneList = async (k) => (scenes?.() || []).filter((s) => s.kind === k);
  const TOOLS =
    kind === 'svg'
      ? [
          ['select', 'Select', 'V', 'pointer'],
          ['hand', 'Hand', 'H', 'hand'],
          ['rect', 'Rectangle', 'R', 'square'],
          ['ellipse', 'Ellipse', 'O', 'circle'],
          ['line', 'Line', 'L', 'slash'],
          ['pen', 'Pen', 'P', 'pen-tool'],
          ['text', 'Text', 'T', 'type'],
        ]
      : [
          ['select', 'Select', 'V', 'pointer'],
          ['hand', 'Hand', 'H', 'hand'],
          ['frame', 'Frame', 'F', 'frame'],
          // (The Shape tool's shapes are in its menu: PAGE_SHAPES.)
          [
            'shape',
            PAGE_SHAPES[shapeTool].label,
            PAGE_SHAPES[shapeTool].kbd,
            PAGE_SHAPES[shapeTool].icon,
          ],
          ['pen', 'Pen', null, 'pen-tool'],
          ['text', 'Text', 'T', 'type'],
          ['image', 'Image', 'I', 'image'],
        ];
  const bpLabel =
    kind === 'svg'
      ? `SVG · ${fmtNum(fw)} × ${fmtNum(fh)}`
      : `${BREAKPOINTS.find((b) => b.id === editBp)?.label} · ${fw} × ${fh}`;
  // On a site's stage: each frame named by its page and breakpoint.
  const pageName = (key) =>
    key === me
      ? title || sitePages.find((p) => p.key === key)?.name || 'Page'
      : sitePages.find((p) => p.key === key)?.name ||
        studio?.list?.find((p) => p.key === key)?.name ||
        'Page';
  // A link in Play: a page of the site on the stage.
  const resolvePlay = (href) => {
    const list = sitePages.length
      ? sitePages
      : [{ key: me, name: title || 'Page', asset: base.current }];
    // An entry's own page (products/<entry>): its collection's detail page,
    // showing it.
    const e = entryLinkOf(href);
    const dp = e && list.find((p) => p.detail === e.collection);
    return dp ? { ...dp, entry: e.key } : pageFor(href, list);
  };
  // Labels for the site's other frames, and the one under the pointer.
  const frameLive = status === 'ready' && src != null && !asleep;
  const levels = rowsMode && W ? labelLevels(world.frames, pageName, W.z) : {};
  // A frame's name needs room above it, clear of the frame above in its
  // column (zoomed far out, rows run close): without it, it isn't drawn.
  const roomy = (() => {
    const ok = new Set();
    if (!rowsMode || !W) return ok;
    const last = {};
    for (const f of world.frames) {
      const up = last[f.bp];
      if (!up || (f.y - (up.y + up.h)) * W.z >= 24) ok.add(f.key + '|' + f.bp);
      last[f.bp] = f;
    }
    return ok;
  })();
  // Zoomed far out a row's name goes beside it, on the left, where the
  // site's parts aren't.
  const sideFree = (f) =>
    !partsBox || f.y > partsBox[3] + PART_GAP_SIDE || f.y + f.h < partsBox[1];
  const pvLabels =
    rowsMode && W && !asleep && !play
      ? world.frames
          .filter(
            (f) =>
              !(frameLive && f.key === me && f.bp === bp) ||
              !roomy.has(f.key + '|' + f.bp) ||
              levels[f.bp] >= 3,
          )
          .map((f) => {
            const left = W.x + f.x * W.z,
              top = W.y + f.y * W.z;
            if (top < -80 || top > stageSize[1] + 80 || left > stageSize[0] + 400 ||
                left + f.w * W.z < -400) return null;
            const id = f.key + '|' + f.bp;
            // (Above it when there's room there for its name at all.)
            const above = roomy.has(id) && levels[f.bp] < 3;
            if (!above && (f.bp !== BREAKPOINTS[0].id || !sideFree(f)))
              return null;
            return (
              <div
                key={'l' + id}
                className={
                  'dz-frame-label dz-pv-label is-pick' +
                  (above ? '' : ' is-side') +
                  (pvHover === id ? ' is-hot' : '') +
                  (!above && f.key === me ? ' is-live' : '')
                }
                data-pvl={id}
                data-tip={
                  f.key === me
                    ? `Edit ${BREAKPOINTS.find((b) => b.id === f.bp)?.label}`
                    : `Open ${pageName(f.key)}`
                }
                style={
                  above
                    ? { left, top: top - 22, maxWidth: Math.max(0, f.w * W.z) }
                    : {
                        right: stageSize[0] - left + 10,
                        top: top - 2,
                        maxWidth: 180,
                      }
                }
                onPointerEnter={() => setPvHover(id)}
                onPointerLeave={() => setPvHover(null)}
              >
                {above ? (
                  <FrameName
                    page={pageName(f.key)}
                    bp={f.bp}
                    w={f.w}
                    level={levels[f.bp]}
                    over={overs.get(id)}
                  />
                ) : (
                  <b>{pageName(f.key)}</b>
                )}
              </div>
            );
          })
      : null;
  const hotFrame =
    rowsMode && pvHover && W && !play
      ? world.frames.find((f) => f.key + '|' + f.bp === pvHover)
      : null;
  const cursor =
    drag?.kind === 'pan'
      ? 'grabbing'
      : drag?.kind === 'reorder' && drag.refused
        ? 'not-allowed'
        : space || tool === 'hand'
          ? 'grab'
          : tool !== 'select'
            ? 'crosshair'
            : undefined;

  /* ---------- learning Design here (guide.js) ---------- */
  // Get started with Design, on a page's stage: never in Play, while typing
  // in place, while the agent reads, works or asks, over an earlier version,
  // directions or a picture's tools.
  const guideShown =
    guide.ready &&
    !guide.state.closed &&
    kind === 'html' &&
    !isSystem &&
    status === 'ready' &&
    settled &&
    !asleep &&
    !play &&
    !editing &&
    !svgText &&
    !working &&
    !planning &&
    !approval.asking &&
    !viewing &&
    !comparing &&
    !pictureEdit &&
    !editingMain;
  // The step a Show me was pressed for, and what it says to do next.
  const [guidePoint, setGuidePoint] = useState(null);
  useEffect(() => {
    if (guidePoint && guide.state.done.includes(guidePoint.id))
      setGuidePoint(null);
  }, [guidePoint, guide.state.done]);
  /** The page's main heading: its h1, else its first heading with words. */
  const mainHeading = () => {
    const body = doc.current?.doc?.body;
    const el =
      body &&
      [...body.querySelectorAll('h1, h2, h3')].find(
        (h) => h.getAttribute(ID) && h.textContent.trim(),
      );
    return el ? el.getAttribute(ID) : null;
  };
  // A look unlike the page's to try: a dark one on a light page.
  const lookPick =
    kind === 'html' && status === 'ready' && canTakeLook(lookBase())
      ? lookToTry(
          lookBase().find((t) =>
            /^--(?:color-)?(?:bg|background|page|canvas|base)$/.test(t.name),
          )?.value,
        )
      : null;
  const quoteCards =
    HTML_ITEMS.find((k) => k.key === 'testimonials')?.layouts?.find(
      (l) => l.key === 'quote-cards',
    ) || null;
  /** A step's Show me: it does what the step asks, or opens where it's
      done, and says what's next in the card. */
  function showStep(id) {
    const point = (said = null) => setGuidePoint({ id, said });
    if (id === 'text' || id === 'ask') {
      const mine = selRef.current.find((x) => x !== rootId);
      const h = id === 'ask' && mine ? mine : mainHeading();
      if (!h)
        return point(
          id === 'text'
            ? 'Select a text layer, then double-click it to type.'
            : null,
        );
      setSel([h]);
      reveal(h);
      if (id === 'text') {
        setPanel('design');
        return point(
          'Double-click the selected heading on the page, then type.',
        );
      }
      setFocusOff(false);
      setPanel('agent');
      setSeed({
        text: `What would make ${name(h) ? `“${name(h)}”` : 'this'} stronger?`,
        n: Date.now(),
      });
      return point('Press Return to ask about it. A question changes nothing.');
    }
    if (id === 'insert') {
      setLeft('insert');
      return point('Pick a kind of section in Insert, then a layout.');
    }
    if (id === 'look') {
      if (!lookPick)
        return point('This page has no colour variables for a look to change.');
      showLook(lookPick.look);
      return point('Keep it, or Cancel to go back. The arrows try others.');
    }
    if (id === 'check') {
      if (agent?.review) {
        runReview();
        return point('Its notes are in Agent, each pinned to its layer.');
      }
      return point('Check this page once it’s part of a site.');
    }
    if (id === 'play') {
      if (!play) togglePlay();
      return point();
    }
  }
  // The Agent panel's suggestions for what's selected, each going the way
  // that thing goes: a review, a look and a section free and at once,
  // words and alt text by the free helper, the rest as a message to the
  // agent, priced and asked (or auto-accepted) like any other.
  const chipEl = (() => {
    const ids = sel.filter((x) => x !== rootId);
    return ids.length === 1 && d ? byId(d, ids[0]) : null;
  })();
  const chipKind = selectionKind({
    count: sel.filter((x) => x !== rootId).length,
    tag: chipEl?.localName || '',
    text: !!chipEl && isText(chipEl) && !!chipEl.textContent.trim(),
    // (A block of the page's own, as a section is; not the main around them.)
    part:
      chipEl?.localName === 'div' &&
      (chipEl.parentElement === d?.doc.body ||
        chipEl.parentElement?.localName === 'main'),
  });
  const chips = suggestionsFor(chipKind, {
    review: !!agent?.review && !review,
    look:
      lookPick && !tryLook ? (lookPick.darker ? 'darker' : 'lighter') : null,
    section: !isSystem && !!quoteCards,
    alt: !!images?.altText && FILE_SRC.test(chipEl?.getAttribute('src') || ''),
    words: !!images?.words,
    page: !!studio?.create,
    ask: !!agent,
  });
  const runChip = (key) => {
    if (key === 'review') return runReview();
    if (key === 'look') return lookPick && showLook(lookPick.look);
    if (key === 'testimonials') return quoteCards && insertItem(quoteCards);
    if (key === 'alt') return writeAlt();
    if (key === 'shorter' || key === 'clearer') return rewrite(key);
    if (SENT[key]) askAgent(SENT[key]);
  };

  // The page and its whole site, as the bar's Download has them.
  const siteZip =
    asset.url &&
    site?.download &&
    kind === 'html' &&
    !isSystem &&
    (pageData || sys?.text);
  return (
    <div
      className={
        'scrim on lv-editor dz' + (rowsMode && !asleep ? ' is-rows' : '')
      }
      role="dialog"
      aria-modal="true"
      aria-label="Design"
      hidden={!active}
    >
      <div className="lv-ed-bar dz-bar">
        <FilMenu
          onClose={requestClose}
          site={kind === 'html'}
          menus={filMenus}
          guide={kind === 'html' && !isSystem ? guide.reopen : null}
        />
        {back && (
          <button
            type="button"
            className="icon-btn dz-back"
            aria-label={`Back to ${back.label}`}
            data-tip={`Back to ${back.label}`}
            onClick={back.open}
          >
            <Icon name="arrow-l" />
          </button>
        )}
        <EditorTitle
          name={title || asset.prompt || asset.name}
          onRename={
            studio?.rename && studio.current
              ? (v) => studio.rename(studio.current, v)
              : null
          }
          sub={
            status !== 'ready' ? (
              'Opening…'
            ) : (
              <>
                Design
                <SavesAsYouGo />
              </>
            )
          }
        />
        {/* The tools: in the bar's row on a wide window, a row of their own
            below the file's name on a narrow one (design.css). */}
        <div className="dz-bar-tools">
          <div className="seg" role="group" aria-label="Tool">
            {TOOLS.map(([id, label, key, icon]) => (
              <button
                key={id}
                type="button"
                aria-pressed={
                  id === 'shape' ? !!PAGE_SHAPES[tool] : tool === id
                }
                aria-label={id === 'shape' ? 'Shapes' : label}
                aria-haspopup={id === 'shape' ? 'menu' : undefined}
                data-tip={id === 'shape' ? 'Shapes' : label}
                data-key={key || undefined}
                onClick={(e) =>
                  id === 'shape'
                    ? openMenu(
                        e.currentTarget,
                        Object.entries(PAGE_SHAPES).map(([v, x]) => ({
                          v,
                          label: x.label,
                          icon: x.icon,
                          kbd: x.kbd,
                          on: tool === v,
                        })),
                        (v) => setTool(v),
                      )
                    : setTool(id)
                }
              >
                <Icon name={icon} />
              </button>
            ))}
          </div>
          {kind === 'html' && (
            <button
              type="button"
              className="icon-btn dz-mk-comp"
              aria-label="Create component"
              data-tip={
                compInfo?.type === 'none'
                  ? 'Create component'
                  : compInfo
                    ? 'Already a component'
                    : 'Select a layer to make a component of it'
              }
              data-key="⌥⌘K"
              disabled={
                compInfo?.type !== 'none' || working || (!isSystem && !system)
              }
              onClick={createComponent}
            >
              <Icon name="component" />
            </button>
          )}
          {kind === 'html' && (
            <div className="seg" role="group" aria-label="Breakpoint">
              {BREAKPOINTS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={!custom && bp === b.id}
                  aria-label={b.label}
                  data-tip={`${b.label} · ${b.w} px${b.max ? ` · changes here apply up to ${b.max} px` : b.min ? ` · changes here apply from ${b.min} px` : ' · the page itself'}`}
                  onClick={() => pickBp(b.id)}
                >
                  <Icon name={b.icon} />
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Undo"
            data-tip="Undo"
            data-key="⌘Z"
            disabled={!hist.current.done.length || working}
            onClick={undo}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Redo"
            data-tip="Redo"
            data-key="⇧⌘Z"
            disabled={!hist.current.undone.length || working}
            onClick={redo}
          >
            <Icon name="redo" />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-plain dz-zoom"
            aria-label="Zoom"
            onClick={(e) =>
              openMenu(
                e.currentTarget,
                [
                  { label: 'Zoom in', v: 'in', kbd: '⌘+' },
                  { label: 'Zoom out', v: 'out', kbd: '⌘−' },
                  { label: 'Zoom to fit', v: 'fit', kbd: '⇧1' },
                  // On a site's stage, this page's row; with the site's parts
                  // beside it, the page on its own.
                  ...(rowsMode || placed.parts.length
                    ? [{ label: 'Zoom to page', v: 'page' }]
                    : []),
                  {
                    label: 'Zoom to selection',
                    v: 'sel',
                    kbd: '⇧2',
                    disabled: !primaryRect && !frameSel && !selPart,
                  },
                  { sep: true },
                  { label: '50%', v: 0.5 },
                  { label: '100%', v: 1, kbd: '⌘0' },
                  { label: '200%', v: 2 },
                ],
                (k) => pickZoom(k),
              )
            }
          >
            {Math.round(v.z * 100)}%
            <Icon name="chev-d" />
          </button>
          {kind === 'html' && (
            <button
              type="button"
              className="icon-btn"
              aria-label="Play"
              aria-pressed={!!play}
              data-tip="Play: the page in full, scrolling, as visitors see it"
              data-key="P"
              disabled={status !== 'ready'}
              onClick={togglePlay}
            >
              <Icon name="play" />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            aria-label="Run the page again"
            data-tip="Run the page again (restarts its scripts and animations)"
            onClick={async () => {
              setLive(false);
              setSrc(await livify(liveHtml(doc.current, cfg.current)));
              setFrameKey((k) => k + 1);
              if (three)
                setThree({ ready: false, tree: null, sel: null, props: null });
            }}
          >
            <Icon name="rotate-cw" />
          </button>
        </div>
        <span className="sp" />
        {history && (
          <button
            type="button"
            className="icon-btn"
            aria-label="Version history"
            aria-pressed={panel === 'history'}
            data-tip="Version history"
            onClick={toggleHistory}
          >
            <Icon name="history" />
          </button>
        )}
        {status === 'ready' && (
          <SaveState
            saving={saving}
            dirty={dirty}
            failed={autosave.failed}
            onRetry={() => autosave.flush({ force: true })}
          />
        )}
        {tabs}
        {/* A page goes out as a file, its site as a zip, or as a prompt
            for another tool (Claude Code, Lovable, v0, Cursor). */}
        {kind === 'svg' && status === 'ready' && (
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Export vector PDF"
            data-tip="Vector PDF · Confirm print size for pixel artwork"
            onClick={() => exportAs('pdf')}
          >
            <Icon name="file" />
            <span className="dz-dl-label">Vector PDF</span>
          </button>
        )}
        {kind === 'html' && !isSystem ? (
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Export"
            data-tip="Export"
            onClick={(e) =>
              openMenu(
                e.currentTarget,
                [
                  ...(asset.url
                    ? [{ label: 'This page (.html)', v: 'page', icon: 'file' }]
                    : []),
                  ...(siteZip
                    ? [
                        {
                          label: 'The whole site (.zip)',
                          sub: 'Every page, its pictures, data and design system',
                          v: 'site',
                          icon: 'download',
                        },
                      ]
                    : []),
                  ...(kind === 'html'
                    ? [
                        {
                          label: 'A picture of this page',
                          sub: `PNG of all of it, at ${BREAKPOINTS.find((b) => b.id === editBp)?.label}`,
                          v: 'png',
                          icon: 'image',
                          disabled: status !== 'ready',
                        },
                        {
                          label: 'A PDF of this page',
                          sub: 'One long page',
                          v: 'pdf',
                          icon: 'file',
                          disabled: status !== 'ready',
                        },
                        ...(images?.keepOnCanvas
                          ? [
                              {
                                label: 'A picture on the canvas',
                                sub: 'This page, beside it, ready to use',
                                v: 'keep',
                                icon: 'canvas',
                                disabled: status !== 'ready',
                              },
                            ]
                          : []),
                        ...(sel.length === 1 && sel[0] !== rootId
                          ? [
                              {
                                label: `A picture of ${name(sel[0])}`,
                                sub: 'PNG of this layer',
                                v: 'layer',
                                icon: 'image',
                                disabled: status !== 'ready',
                              },
                            ]
                          : []),
                      ]
                    : []),
                  ...(asset.url ? [{ sep: true }] : []),
                  {
                    label: 'Copy prompt',
                    sub: 'Build it in Claude Code, Lovable, v0 or Cursor',
                    v: 'prompt',
                    icon: 'copy',
                    disabled: status !== 'ready',
                  },
                  { sep: true },
                  {
                    label: 'Copy for Figma',
                    sub: 'Paste it in Fil’s Figma plugin, as layers',
                    v: 'figma',
                    icon: 'copy',
                    disabled: status !== 'ready',
                  },
                  {
                    label: 'Copy for Framer',
                    sub: 'Paste it on a Framer page, as layers',
                    v: 'framer',
                    icon: 'copy',
                    disabled: status !== 'ready',
                  },
                  {
                    label: 'Fil’s Figma plugin',
                    sub: 'Download it, then import it in Figma',
                    v: 'plugin',
                    icon: 'download',
                  },
                ],
                (v) =>
                  v === 'png' || v === 'pdf' || v === 'keep' || v === 'layer'
                    ? exportAs(v)
                    : v === 'page'
                      ? downloadClick(asset)({ preventDefault() {} })
                      : v === 'site'
                        ? zipSite()
                        : v === 'prompt'
                          ? copyPrompt()
                          : v === 'figma' || v === 'framer'
                            ? copyFor(v)
                            : getFigmaPlugin(),
              )
            }
          >
            <Icon name="share" />
            <span className="dz-dl-label">Export</span>
            <Icon name="chev-d" />
          </button>
        ) : (
          asset.url && (
            <a
              className="btn btn-sm"
              href={downloadHref(asset)}
              onClick={downloadClick(asset)}
              target="_blank"
              rel="noreferrer"
              aria-label="Download"
              data-tip="Download the file"
            >
              <Icon name="download" />
              <span className="dz-dl-label">Download</span>
            </a>
          )
        )}
      </div>

      <div
        className={
          'dz-body is-page' + (timeline && kind === 'html' ? ' has-tl' : '')
        }
      >
        <aside className="dz-left" aria-label="Layers">
          {studio && status === 'ready' && kind === 'html' && (
            <DesignPages
              // A page just made: its name ready to type over.
              nameNow={show?.name ? { key: me, seq: show.seq } : null}
              pages={studio.list}
              current={studio.current}
              dirty={studio.dirty}
              isSystem={isSystem}
              canAi={!!agent}
              collections={!isSystem ? entries.collections() : []}
              onOpen={studio.open}
              onNew={newPage}
              onImport={!isSystem ? importPage : null}
              onRename={studio.rename}
              dead={studio.dead}
              actions={pageActions(studio, () => newPage('duplicate'))}
            />
          )}
          {/* On any tab: its components changed while it had changes of its own. */}
          {left !== 'assets' && stale.some((x) => !x.gone) && (
            <button
              type="button"
              className="dz-update dz-data-upd"
              onClick={updateComponents}
            >
              <Icon name="rotate-cw" />
              <span>
                <b>Components updated</b>
                <small>
                  Update{' '}
                  {stale
                    .filter((x) => !x.gone)
                    .map((x) => x.name)
                    .slice(0, 3)
                    .join(', ')}{' '}
                  on this page
                </small>
              </span>
            </button>
          )}
          {contentStale && staleOff !== pageData && (
            <button
              type="button"
              className="dz-update dz-data-upd"
              onClick={updateContent}
            >
              <Icon name="database" />
              <span>
                <b>Content changed</b>
                <small>
                  Update this page from{' '}
                  {pageData.sources.map((s) => s.name).join(', ')}
                </small>
              </span>
            </button>
          )}
          <div
            className={'dz-left-in' + (working ? ' dz-busy' : '')}
            inert={working || undefined}
          >
            <div className="dz-tabs dz-ltabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={left === 'layers'}
                onClick={() => setLeft('layers')}
              >
                Layers
              </button>
              {three && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={left === 'scene'}
                  onClick={() => setLeft('scene')}
                >
                  Scene
                </button>
              )}
              {kind === 'html' && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={left === 'assets'}
                  onClick={() => setLeft('assets')}
                >
                  Assets
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={left === 'insert'}
                onClick={() => setLeft('insert')}
              >
                Insert
              </button>
              {setFind && (
                <button
                  type="button"
                  role="tab"
                  className="dz-ltabs-find"
                  aria-selected={left === 'find'}
                  aria-label="Find"
                  data-tip="Find"
                  data-key="⌘F"
                  onClick={() => (left === 'find' ? closeFind() : openFind())}
                >
                  <Icon name="search" />
                </button>
              )}
            </div>
            <div className="dz-left-b">
              {status === 'ready' && left === 'find' && find && (
                <FindPanel
                  find={find}
                  change={(p) => setFind((f) => ({ ...f, ...p }))}
                  here={{ name: title || 'This page', hits: hereHits }}
                  others={otherHits}
                  busy={otherFound.busy}
                  canReplace={!viewing}
                  onGo={goToHit}
                  onStep={stepHit}
                  onReplace={replaceHit}
                  onReplaceAll={replaceEverywhere}
                  onClose={closeFind}
                  focus={findAsk}
                />
              )}
              {/* A version looked at: its layers, to read. */}
              {status === 'ready' &&
                left === 'layers' &&
                viewing &&
                viewTree && (
                  <>
                    <p className="dz-vlayers">
                      <Icon name="history" />
                      This version’s layers
                    </p>
                    <LayersTree
                      key={viewId}
                      tree={viewTree}
                      sel={[]}
                      hover={null}
                      locked={new Set()}
                      onSelect={() => {}}
                      onHover={() => {}}
                      onToggleHidden={() => {}}
                      onToggleLock={() => {}}
                      onRename={() => {}}
                      onMove={() => {}}
                      onMenu={() => {}}
                    />
                  </>
                )}
              {status === 'ready' &&
                left === 'layers' &&
                tree &&
                !(viewing && viewTree) && (
                  <LayersTree
                    tree={tree}
                    sel={sel}
                    hover={hover}
                    locked={locked}
                    onSelect={(id, add) => {
                      if (three?.sel != null) select3(null);
                      const cur = selRef.current;
                      setSel(
                        add
                          ? cur.includes(id)
                            ? cur.filter((x) => x !== id)
                            : [...cur, id]
                          : [id],
                      );
                      reveal(id);
                    }}
                    onHover={setHover}
                    isHidden={(id) => {
                      const el = byId(doc.current, id);
                      return el ? hiddenElState(el) || hiddenEl(el) : false;
                    }}
                    hereLabel={hereLabel()}
                    onToggleHidden={(id) => toggleHidden([id])}
                    onToggleLock={(id) => toggleLock([id])}
                    onRename={(id, nm) =>
                      commit(attrOps([id], { 'data-name': nm || null }))
                    }
                    onMove={moveTo}
                    onMenu={menu}
                    bpRows={bpRows}
                  />
                )}
              {status === 'ready' && left === 'scene' && three && open3d && (
                <div className="dz-scene-to3d">
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!three.ready || grabbing3}
                    onClick={toModel3d}
                  >
                    {grabbing3 ? (
                      <span className="spin" />
                    ) : (
                      <Icon name="cube" />
                    )}
                    {grabbing3 ? 'Opening in 3D editor…' : 'Open in 3D editor'}
                  </button>
                </div>
              )}
              {status === 'ready' && left === 'scene' && three && (
                <SceneTree
                  tree={three.tree}
                  sel={three.sel}
                  onSelect={select3}
                  onToggle={(path, on) => {
                    const t = three;
                    commit([
                      { t: 'three', path, p: 'visible', v: on, was: !on },
                    ]);
                    setTimeout(
                      () =>
                        ask({ type: 'tree3' }).then((r) =>
                          setThree((x) =>
                            x ? { ...x, tree: r?.tree || t.tree } : x,
                          ),
                        ),
                      30,
                    );
                  }}
                />
              )}
              {status === 'ready' && left === 'insert' && (
                <InsertPanel
                  items={items}
                  onInsert={insertItem}
                  onDragItem={kind === 'html' ? dragOntoPage : null}
                  onPlaced={(place, it, input) =>
                    atPlace(place, () => dropNow.current.insertItem(it, input))
                  }
                  scenes={scenes ? sceneList : null}
                />
              )}
              {status === 'ready' && left === 'assets' && kind === 'html' && (
                <DesignAssets
                  system={assetSystem}
                  isSystem={isSystem}
                  outdated={outdated}
                  selected={sel.length > 0}
                  vars={vars}
                  onApply={applyToken}
                  onApplyText={applyTextStyle}
                  onSetToken={
                    isSystem
                      ? setToken
                      : assetSystem?.own || (adopted && docTokens.length)
                        ? api.page.setVar
                        : null
                  }
                  tokenApi={
                    isSystem ||
                    assetSystem?.own ||
                    (adopted && docTokens.length)
                      ? toks
                      : null
                  }
                  onMakeVariables={
                    kind === 'html' && !isSystem ? makeVars : null
                  }
                  onImport={() => importRef.current?.click()}
                  onExport={exportSystem}
                  onCreate={createSystem}
                  onUpdate={updateFromSystem}
                  onOpenSystem={sys?.asset ? openSystem : null}
                  pending={sys?.pending}
                  missing={sys?.missing ? sys : null}
                  adopted={adopted}
                  components={mains}
                  stale={stale}
                  tokensForPreview={isSystem ? docTokens : sysTokens}
                  fontsForPreview={fontLinks(
                    isSystem
                      ? [...(d?.doc.head?.querySelectorAll('link[href]') || [])]
                          .map((l) => l.outerHTML)
                          .join('')
                      : sys?.text || '',
                  )}
                  looks={
                    canTakeLook(lookBase()) && !viewing && !agentRun
                      ? {
                          list: LOOKS,
                          on: tryLook?.look.id || null,
                          pick: showLook,
                        }
                      : null
                  }
                  onInsertComponent={(...a) =>
                    dropNow.current.insertComponent(...a)
                  }
                  onDragItem={isSystem ? null : dragOntoPage}
                  onOpenMain={(m) => goToMain(m.key)}
                  onUpdateComponents={updateComponents}
                  onUpdatePages={
                    isSystem && system?.updatePages ? updateAllPages : null
                  }
                  canCreate={!!system}
                  workspaceId={asset.workspace_id || null}
                  libraries={
                    libNode && !viewing
                      ? {
                          list: libs.list,
                          using: libs.using,
                          files: libs.files,
                          changes: libs.changes,
                          colours: libColours,
                          onUse: switchLibrary,
                          onInsert: (...a) =>
                            dropNow.current.insertFromLibrary(...a),
                          onUpdate: updateLibrary,
                          onTokens: takeLibraryTokens,
                        }
                      : null
                  }
                  media={{
                    canvas: canvasLibrary,
                    library,
                    replacing:
                      sel.length === 1 && byId(d, sel[0])?.localName === 'img',
                    onPick: pickMedia,
                    onPut: (...a) => dropNow.current.putMedia(...a),
                    onDragItem: dragOntoPage,
                  }}
                />
              )}
              <input
                ref={importRef}
                type="file"
                hidden
                accept=".zip,.json,.css,application/zip,application/json,text/css"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) importSystem(f);
                }}
              />
            </div>
          </div>
        </aside>

        <div
          className={
            'dz-stage' +
            (rowsMode ? ' is-rows' : '') +
            (status === 'ready' && !settled ? ' settling' : '')
          }
          onDragOver={fileOver}
          onDragLeave={fileGone}
          onDrop={fileDropped}
          ref={stage}
          tabIndex={-1}
          style={{ cursor }}
          onPointerDown={down}
          onPointerMove={(e) => {
            moveHover(e);
          }}
          onPointerLeave={() => {
            if (drag) return;
            setHover(null);
            setPvHover(null);
          }}
          onDoubleClick={dbl}
          onContextMenu={contextMenu}
          // A field focused near its edge (a data cell beside the page)
          // would scroll it: the stage pans, it never scrolls.
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.scrollTop || el.scrollLeft) el.scrollTo(0, 0);
          }}
        >
          {(status === 'loading' || (status === 'ready' && !settled)) &&
            !rowsMode && (
              <span className="spin dz-spin" aria-label="Opening the file" />
            )}
          {status === 'error' && (
            <p className="lv-ed-note dz-spin">{problem}</p>
          )}
          {pvLabels}
          {hotFrame && (
            <span
              className="dz-pv-hot"
              style={{
                left: W.x + hotFrame.x * W.z,
                top: W.y + hotFrame.y * W.z,
                width: hotFrame.w * W.z,
                height: hotFrame.h * W.z,
              }}
            />
          )}
          {status === 'ready' && src != null && !asleep && (
            <>
              {/* Its name selects the frame, as in Figma. */}
              <div
                className={
                  'dz-frame-label' +
                  (kind === 'html' ? ' is-pick' : '') +
                  (rowsMode ? ' is-live' : '') +
                  (frameSel ? ' on' : '')
                }
                data-flabel={kind === 'html' ? '' : undefined}
                data-tip={
                  rowsMode && !frameSel ? 'Select the frame' : undefined
                }
                style={{
                  left: v.x,
                  top: v.y - 22,
                  ...(rowsMode ? { maxWidth: Math.max(0, fw * v.z) } : {}),
                }}
              >
                {rowsMode
                  ? roomy.has(me + '|' + bp) && (
                      <FrameName
                        page={pageName(me)}
                        bp={editBp}
                        w={fw}
                        level={levels[bp]}
                        over={overs.get(me + '|' + bp)}
                      />
                    )
                  : bpLabel}
              </div>
              {/* A detail page: the entry it shows, and the others (not while
                  a version is looked at or the agent works: their bar is at
                  the stage's foot, and the page isn't the one edited). */}
              {detail && !(rowsMode && (viewing || agentRun)) && (
                <EntryPager
                  info={detail}
                  // On the site's stage, a pill at the stage's foot, clear of
                  // every row; else over the frame's right end, or a narrow
                  // frame's (a phone's), above its name.
                  style={
                    rowsMode
                      ? {
                          left: '50%',
                          top: 'auto',
                          bottom: 16,
                          transform: 'translateX(-50%)',
                          zIndex: 6,
                        }
                      : fw * v.z < 460
                        ? { left: v.x, top: v.y - 58, transform: 'none' }
                        : { left: v.x + fw * v.z, top: v.y - 30 }
                  }
                  onPick={entries.showEntry}
                />
              )}
              <div
                className={
                  'dz-frame' +
                  (compositeFrame ? ' is-paper' : '') +
                  (kind === 'svg' ? ' svg' : '') +
                  (rowsMode && !live ? ' is-waking' : '')
                }
                style={compositeFrame ? {
                  left: 0, top: 0, width: fw, height: fh, transformOrigin: '0 0',
                  transform: 'translate3d(' + v.x + 'px,' + v.y + 'px,0) scale(' + v.z + ')',
                  boxShadow: '0 0 0 1px var(--line-3)',
                } : {
                  left: v.x,
                  top: v.y,
                  width: fw * v.z,
                  height: fh * v.z,
                }}
              >
                <iframe
                  key={frameKey}
                  ref={frame}
                  title={`Design: ${asset.name}`}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  srcDoc={src}
                  style={{ width: fw, height: fh, transform: compositeFrame ? undefined : 'scale(' + v.z + ')' }}
                />
              </div>
              {!editing && (
                <div
                  className="dz-cover"
                  style={{
                    left: v.x,
                    top: v.y,
                    width: fw * v.z,
                    height: fh * v.z,
                  }}
                />
              )}
              {kind === 'html' && !frameSel && (
                <>
                  <span
                    className="dz-fe e"
                    data-fe="e"
                    style={{ left: v.x + fw * v.z, top: v.y, height: fh * v.z }}
                    data-tip="Drag to change the width"
                  />
                  <span
                    className="dz-fe s"
                    data-fe="s"
                    style={{ left: v.x, top: v.y + fh * v.z, width: fw * v.z }}
                    data-tip="Drag to change the height"
                  />
                </>
              )}
              {/* The frame selected: its outline, its edges and handles to
                  resize it, and its size. */}
              {kind === 'html' && frameSel && (
                <>
                  {/* (On a site's stage its top left is its row's and its
                      column's: it's resized from its right and bottom.) */}
                  <div
                    className="dz-fsel"
                    style={{
                      left: v.x,
                      top: v.y,
                      width: fw * v.z,
                      height: fh * v.z,
                    }}
                  >
                    {(rowsMode ? ['s', 'e'] : ['n', 's', 'e', 'w']).map((h) => (
                      <span
                        key={'e' + h}
                        className={'dz-fedge ' + h}
                        data-fh={h}
                      />
                    ))}
                    {(rowsMode
                      ? ['e', 'se', 's']
                      : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
                    ).map((h) => (
                      <span key={h} className={'dz-fh ' + h} data-fh={h} />
                    ))}
                  </div>
                  <span
                    className="dz-size dz-fsize"
                    style={{
                      left: v.x + (fw * v.z) / 2,
                      top: v.y + fh * v.z + 8,
                    }}
                  >
                    {fw} × {fh}
                    {fitting ? ' · Fit' : ''}
                  </span>
                </>
              )}
              {placed.parts.length > 0 && (
                <StageParts
                  v={rowsMode ? W : v}
                  parts={placed.parts}
                  tokens={sysTokens}
                  fonts={sysFonts}
                  sel={partSel}
                  hover={partHover}
                  onHover={setPartHover}
                  onSelect={selectPart}
                  onOpen={openPart}
                  onMenu={partMenu}
                  onSize={partSize}
                  dataEdit={dataEdit}
                  pan={() => space || tool === 'hand'}
                />
              )}
              <div className={'dz-over'} style={clipStyle} aria-hidden="true">
                {parentOfPrimary &&
                  parentOfPrimary !== rootId &&
                  rects[parentOfPrimary] &&
                  !drag && (
                    <span
                      className="dz-parent"
                      style={S(rects[parentOfPrimary])}
                    />
                  )}
                {hover && !sel.includes(hover) && rects[hover] && !drag && (
                  <span className="dz-hover" style={S(rects[hover])}>
                    {/* Named only with nothing selected, clear of the
                          selection's own labels. */}
                    {!sel.length && v.z >= 0.25 && <i>{name(hover)}</i>}
                  </span>
                )}
                {spacing && primaryRect && geo.box && (
                  <Spacing r={S(primaryRect)} box={geo.box} z={v.z} />
                )}
                {flash.map((id) =>
                  rects[id] ? (
                    <span
                      key={'f' + id}
                      className="dz-flash"
                      style={S(rects[id])}
                    />
                  ) : null,
                )}
                {/* An image being made again: the canvas's generating
                      field over it, with the model making it. */}
                {Object.entries(regen).map(([id, r]) =>
                  rects[id] && !r.drop ? (
                    <span
                      key={'m' + id}
                      className="dz-making"
                      style={S(rects[id])}
                    >
                      <GenField
                        kind={r.kind === 'video' ? 'video' : 'image'}
                        since={new Date(r.since).toISOString()}
                      />
                      <i>
                        <span className="spin" />
                        {r.jobId
                          ? `${r.model} is making a new one`
                          : 'Starting…'}
                      </i>
                    </span>
                  ) : null,
                )}
                {sel.map((id) =>
                  rects[id] ? (
                    <span
                      key={id}
                      className={
                        'dz-sel' +
                        (id === primary && single && !editing ? ' dz-main' : '')
                      }
                      style={S(rects[id])}
                    />
                  ) : null,
                )}
                {primaryRect &&
                  (primaryRect[2] > 0 || primaryRect[3] > 0) &&
                  single &&
                  !editing &&
                  !drag?.ids && (
                    <>
                      <span
                        className="dz-name"
                        style={{
                          left: S(primaryRect).left,
                          top: S(primaryRect).top - 20,
                        }}
                      >
                        {name(primary)}
                      </span>
                      <span
                        className="dz-size"
                        style={{
                          left: S(primaryRect).left + S(primaryRect).width / 2,
                          top: S(primaryRect).top + S(primaryRect).height + 6,
                        }}
                      >
                        {fmtNum(primaryRect[2], 0)} ×{' '}
                        {fmtNum(primaryRect[3], 0)}
                      </span>
                      {handlesFor(
                        primaryRect[2] * v.z,
                        primaryRect[3] * v.z,
                      ).map((h) => {
                        const r = S(primaryRect);
                        const x = h.includes('w')
                          ? r.left
                          : h.includes('e')
                            ? r.left + r.width
                            : r.left + r.width / 2;
                        const y = h.includes('n')
                          ? r.top
                          : h.includes('s')
                            ? r.top + r.height
                            : r.top + r.height / 2;
                        return (
                          <span
                            key={h}
                            className={'dz-h ' + h}
                            data-h={h}
                            style={{ left: x, top: y }}
                          />
                        );
                      })}
                      <span
                        className="dz-rot"
                        data-rot="1"
                        style={{
                          left: S(primaryRect).left + S(primaryRect).width / 2,
                          top: S(primaryRect).top - 26,
                        }}
                        data-tip="Drag to rotate · ⇧ for 15°"
                      />
                    </>
                  )}
                {geo.box3 && three?.sel != null && (
                  <span
                    className={
                      'dz-sel dz-main dz-3d' + (geo.box3.point ? ' point' : '')
                    }
                    style={S(geo.box3.r)}
                  >
                    <i>{three.props?.name || three.props?.type || 'Object'}</i>
                  </span>
                )}
                {drag?.drop && (
                  <>
                    <span className="dz-host" style={S(drag.drop.host)} />
                    <span
                      className="dz-line"
                      style={{
                        ...S(drag.drop.line),
                        width: Math.max(2, drag.drop.line[2] * v.z),
                        height: Math.max(2, drag.drop.line[3] * v.z),
                      }}
                    />
                  </>
                )}
                {drag?.swap && (
                  <span className="dz-host dz-swap" style={S(drag.swap)} />
                )}
                {spBox &&
                  spBox.id === primary &&
                  single &&
                  !editing &&
                  !drag &&
                  !viewing &&
                  !agentRun &&
                  tool === 'select' &&
                  Math.min(spBox.rect[2], spBox.rect[3]) * v.z > 48 && (
                    <>
                      {spBox.tracks &&
                        trackEdges(
                          spBox.content[0],
                          spBox.tracks,
                          spBox.gapX,
                        ).map((t) => {
                          const box = S([
                            t.mid,
                            spBox.content[1],
                            0,
                            spBox.content[3],
                          ]);
                          return (
                            <span
                              key={t.i}
                              className={
                                'dz-sp-track' +
                                (spHot === 'track-' + t.i ? ' on' : '')
                              }
                              role="separator"
                              aria-label={`Column ${t.i + 1} and ${t.i + 2}`}
                              data-tip="Drag to resize the columns"
                              style={{
                                left: box.left,
                                top: box.top,
                                height: box.height,
                              }}
                              onPointerEnter={() => setSpHot('track-' + t.i)}
                              onPointerLeave={() =>
                                !spDrag.current && setSpHot(null)
                              }
                              onPointerDown={(e) => dragTrack(e, t.i)}
                            />
                          );
                        })}
                      {paddingBands(spBox).map((b) => {
                        const box = S(b.rect);
                        const hot = spHot === b.key;
                        // Clear of the resize handles at each side's middle.
                        const at =
                          b.axis === 'y'
                            ? {
                                left: box.left + box.width * 0.16,
                                top: box.top + box.height / 2,
                              }
                            : {
                                left: box.left + box.width / 2,
                                top: box.top + box.height * 0.16,
                              };
                        const inset =
                          b.axis === 'y'
                            ? {
                                top:
                                  at.top +
                                  (b.sign > 0
                                    ? Math.max(0, 7 - box.height / 2)
                                    : -Math.max(0, 7 - box.height / 2)),
                              }
                            : {
                                left:
                                  at.left +
                                  (b.sign > 0
                                    ? Math.max(0, 7 - box.width / 2)
                                    : -Math.max(0, 7 - box.width / 2)),
                              };
                        return (
                          <span key={b.key}>
                            {hot && <span className="dz-sp-band" style={box} />}
                            <span
                              className={
                                `dz-sp-h is-${b.axis}` + (hot ? ' on' : '')
                              }
                              role="slider"
                              aria-label={b.prop.replace('-', ' ')}
                              aria-valuenow={b.value}
                              data-tip={
                                b.prop === 'padding-top'
                                  ? 'Padding top'
                                  : b.prop === 'padding-right'
                                    ? 'Padding right'
                                    : b.prop === 'padding-bottom'
                                      ? 'Padding bottom'
                                      : 'Padding left'
                              }
                              style={{ ...at, ...inset }}
                              onPointerEnter={() => setSpHot(b.key)}
                              onPointerLeave={() =>
                                !spDrag.current && setSpHot(null)
                              }
                              onPointerDown={(e) => dragPadding(e, b)}
                            />
                            {hot && (
                              <span
                                className="dz-sp-n"
                                style={{
                                  left: box.left + box.width / 2,
                                  top: box.top + box.height / 2,
                                }}
                              >
                                {spBox.showing?.key === b.key
                                  ? spBox.showing.value
                                  : fmtNum(b.value, 0)}
                              </span>
                            )}
                          </span>
                        );
                      })}
                      {['column-gap', 'row-gap'].map((prop) => {
                        const list = spBox.gaps.filter((g) => g.prop === prop);
                        if (!list.length) return null;
                        const key = 'gap-' + prop;
                        const hot = spHot === key;
                        const first = S(list[0].rect);
                        return (
                          <span key={prop}>
                            {hot &&
                              list.map((g, i) => (
                                <span
                                  key={i}
                                  className="dz-sp-band is-gap"
                                  style={S(g.rect)}
                                />
                              ))}
                            <span
                              className={
                                `dz-sp-h is-${list[0].axis} is-gap` +
                                (hot ? ' on' : '')
                              }
                              role="slider"
                              aria-label={prop.replace('-', ' ')}
                              data-tip={
                                prop === 'column-gap'
                                  ? 'Gap between columns'
                                  : 'Gap between rows'
                              }
                              style={
                                list[0].axis === 'x'
                                  ? {
                                      left: first.left + first.width / 2,
                                      top:
                                        first.top +
                                        Math.min(14, first.height * 0.2),
                                    }
                                  : {
                                      left: first.left + first.width * 0.3,
                                      top: first.top + first.height / 2,
                                    }
                              }
                              onPointerEnter={() => setSpHot(key)}
                              onPointerLeave={() =>
                                !spDrag.current && setSpHot(null)
                              }
                              onPointerDown={(e) => dragGap(e, list[0])}
                            />
                            {hot && (
                              <span
                                className="dz-sp-n"
                                style={{
                                  left: first.left + first.width / 2,
                                  top: first.top + first.height / 2,
                                }}
                              >
                                {spBox.showing?.key === key
                                  ? spBox.showing.value
                                  : fmtNum(
                                      prop === 'column-gap'
                                        ? spBox.gapX
                                        : spBox.gapY,
                                      0,
                                    )}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </>
                  )}
                {(review?.notes || []).map((n, i) => {
                  const r = n.id && reviewRects[n.id];
                  if (!r || !(r[2] > 0)) return null;
                  const box = S(r);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="dz-rev-pin"
                      aria-label={`Note ${i + 1}`}
                      data-tip={n.note}
                      style={{ left: box.left + box.width, top: box.top }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => goToNote(n.id)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
                {drag?.ghost && (
                  <span
                    className={'dz-ghost' + (drag.refused ? ' is-refused' : '')}
                    style={S(drag.ghost)}
                  />
                )}
                {/* What the marquee would select, as it's dragged. */}
                {drag?.lit?.map((r, i) => (
                  <span
                    key={'lit' + i}
                    className="dz-hover dz-lit"
                    style={S(r)}
                  />
                ))}
                {drag?.guides?.map((g, i) =>
                  g.x != null ? (
                    <span
                      key={i}
                      className="dz-guide v"
                      style={{
                        left: v.x + g.x * v.z,
                        top: v.y + g.y1 * v.z,
                        height: (g.y2 - g.y1) * v.z,
                      }}
                    />
                  ) : (
                    <span
                      key={i}
                      className="dz-guide h"
                      style={{
                        top: v.y + g.y * v.z,
                        left: v.x + g.x1 * v.z,
                        width: (g.x2 - g.x1) * v.z,
                      }}
                    />
                  ),
                )}
                {measure.map((m, i) => (
                  <span
                    key={i}
                    className={'dz-measure ' + (m.w ? 'h' : 'v')}
                    style={{
                      left: v.x + m.x * v.z,
                      top: v.y + m.y * v.z,
                      width: m.w * v.z,
                      height: m.h * v.z,
                    }}
                  >
                    <i>{fmtNum(m.len, 0)}</i>
                  </span>
                ))}
              </div>
              {drag?.box && (
                <span
                  className="dz-marquee"
                  style={{
                    left: drag.box[0],
                    top: drag.box[1],
                    width: drag.box[2],
                    height: drag.box[3],
                  }}
                />
              )}
              {vec && (
                <VectorOverlay vec={vec} v={v} onPoint={startPointDrag} />
              )}
              {/* The layout grid's columns over the page, and the rulers
                  with its guides (layoutGrid.js). */}
              {kind === 'html' && status === 'ready' && !play && showGrid && (
                <div className="dz-grid" aria-hidden="true">
                  {columnsOf(
                    gridAt(gridsOf(metaText(GRID_META)), editBp),
                    fw,
                  ).map((c, i) => (
                    <span
                      key={i}
                      style={{
                        left: v.x + c.x * v.z,
                        top: v.y,
                        width: Math.max(0.5, c.w * v.z),
                        height: fh * v.z,
                      }}
                    />
                  ))}
                </div>
              )}
              {kind === 'html' && status === 'ready' && !play && showRulers && (
                <Rulers
                  v={v}
                  size={stageSize}
                  guides={guidesOf(metaText(GUIDES_META))[editBp] || []}
                  sel={primaryRect || null}
                  drag={guideDrag}
                  onStart={startGuide}
                />
              )}
              {fbarBox && (
                <FloatBar
                  // A new selection starts with its popovers closed.
                  key={sel.join()}
                  box={fbarBox}
                  stage={stageSize}
                  doc={d}
                  infos={infos}
                  computed={computed}
                  bp={editBp}
                  vars={vars}
                  fonts={fonts}
                  served={served}
                  api={api}
                  library={library}
                  component={compInfo}
                  onSpacingHover={setSpacing}
                  onHover={(on) => {
                    overBar.current = on;
                    if (on) setHover(null);
                  }}
                  name={sel.length > 1 ? `${sel.length} layers` : name(primary)}
                  onAsk={agent ? askAgent : null}
                  menu={() => {
                    const L = Object.fromEntries(
                      layerItems()
                        .filter((it) => it.v)
                        .map((it) => [it.v, it]),
                    );
                    const pick = (...ks) =>
                      ks.flatMap((k) =>
                        k === '|' ? [{ sep: true }] : L[k] ? [L[k]] : [],
                      );
                    return [
                      ...pick(
                        'parent',
                        '|',
                        'dup',
                        'wrap',
                        'component',
                        '|',
                        'hide',
                        'lock',
                        'del',
                      ),
                      { sep: true },
                      ...(panel !== 'design'
                        ? [{ label: 'Show in the inspector', v: 'fb:inspect' }]
                        : []),
                      { label: 'Hide this bar', v: 'fb:hide' },
                    ];
                  }}
                  onMenu={(k) => {
                    if (k === 'fb:inspect') return setPanel('design');
                    if (k !== 'fb:hide') return layerPick(k);
                    showFbar(false);
                    toast(
                      'Options by the selection are off. Turn them on again in View, in the Fil menu.',
                      { quiet: true },
                    );
                  }}
                />
              )}
              {svgText && rects[svgText.id] && (
                <input
                  className="dz-svgtext"
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  style={{
                    ...S(rects[svgText.id]),
                    fontSize: Math.max(12, rects[svgText.id][3] * v.z * 0.7),
                  }}
                  value={svgText.value}
                  onChange={(e) =>
                    setSvgText({ ...svgText, value: e.target.value })
                  }
                  onPointerDown={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') e.target.blur();
                    if (e.key === 'Escape') setSvgText(null);
                  }}
                  onBlur={() => {
                    const t = svgText;
                    setSvgText(null);
                    if (t && t.value !== byId(doc.current, t.id)?.textContent)
                      commit([{ t: 'html', id: t.id, h: esc(t.value) }]);
                  }}
                />
              )}
              {!agentRun && !viewing && !tryLook && (
                <DraftBar
                  look={draftShown}
                  onOpen={openSystem}
                  onSave={saveDraft}
                />
              )}
              {guideShown && (
                <DesignGuide
                  guide={guide}
                  size={stageSize}
                  // (Clear of the selection; it measures the bars itself.)
                  avoid={[selOnStage()]}
                  onShow={showStep}
                  pointed={guidePoint}
                  onClosed={() =>
                    toast(
                      'Get started with Design is in Help, in the main menu, whenever you want it again.',
                      { quiet: true },
                    )
                  }
                />
              )}
              {branch && (
                <div
                  className="dz-draft dz-trying"
                  role="status"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="dz-draft-dot" aria-hidden="true" />
                  <span className="dz-draft-t">
                    On the branch <b>{branch.name}</b>. The page itself stays as
                    it was.
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-plain"
                    onClick={leaveBranch}
                  >
                    Back to the page
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary dz-draft-save"
                    onClick={() => mergeBranch(branch)}
                  >
                    Merge
                  </button>
                </div>
              )}
              {editingMain && (
                <div
                  className="dz-draft dz-trying"
                  role="status"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="dz-draft-dot" aria-hidden="true" />
                  <span className="dz-draft-t">
                    Editing the main of <b>{editingMain.name}</b>. Every
                    instance follows.
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary dz-draft-save"
                    onClick={async () => {
                      await pushHere();
                      setEditingMain(null);
                    }}
                  >
                    Done
                  </button>
                </div>
              )}
              {tryLook && (
                <div
                  className="dz-draft dz-trying"
                  role="status"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="dz-draft-dot" aria-hidden="true" />
                  <span className="dz-draft-t">
                    Trying <b>{tryLook.look.name}</b>
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="The look before"
                    data-tip="The look before"
                    onClick={() => showLook(lookBeside(tryLook.look.id, -1))}
                  >
                    <Icon name="chev-l" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="The next look"
                    data-tip="The next look"
                    onClick={() => showLook(lookBeside(tryLook.look.id, 1))}
                  >
                    <Icon name="chev-r" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-plain"
                    onClick={() => setTryLook(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary dz-draft-save"
                    onClick={keepLook}
                  >
                    Keep
                  </button>
                </div>
              )}
              {/* While the agent edits: the page as its edits come in, in
                  place of the frame (LiveEdit.jsx), and the run's bar. */}
              {agentRun && !viewing && (
                <>
                  {agentRun && (
                    <div
                      className="dz-vshield"
                      onPointerDown={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                    />
                  )}
                  <LiveEdit
                    key={(agentRun || null).jobId}
                    jobId={(agentRun || null).jobId}
                    base={(agentRun || null).base ?? null}
                    livify={livify}
                    left={v.x}
                    top={v.y}
                    width={fw}
                    height={fh}
                    vh={vpH}
                    fit={fitting}
                    z={v.z}
                    scope={
                      agentRun?.scope ? rects?.[agentRun.scope] || null : null
                    }
                  />
                  {agentRun && (
                    <div className="dz-vbar is-agent" role="status">
                      <span className="spin" />
                      <span>
                        <b>The agent is editing this page</b>
                        {/* What was asked, or why Cancel didn't stop it. */}
                        <small>
                          {agentRun.cantStop
                            ? `${agentRun.model} can’t stop once it’s started`
                            : agentRun.stopWhy ||
                              (agentRun.prompt.length > 60
                                ? agentRun.prompt.slice(0, 59) + '…'
                                : agentRun.prompt)}
                        </small>
                      </span>
                      {!agentRun.cantStop && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={!!agentRun.canceling}
                          onClick={() =>
                            stopRun(agent, agentRun.jobId, setAgentRun)
                          }
                        >
                          {agentRun.canceling ? 'Canceling…' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
              {viewing && (
                <>
                  <div
                    className={'dz-vshield' + (moment ? ' is-then' : '')}
                    onPointerDown={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  />
                  <VersionPreview
                    key={viewing.asset.id}
                    asset={viewing.asset}
                    kind={kind}
                    left={v.x}
                    top={v.y}
                    width={fw}
                    height={fh}
                    z={v.z}
                  />
                  {sideBySide && kind === 'html' && (
                    <VersionCompare
                      view={viewing}
                      current={base.current}
                      history={history}
                      width={fw}
                    />
                  )}
                  <div className="dz-vbar" role="status">
                    <Icon name="history" />
                    <span>
                      <b>{describeVersion(viewing.row).title}</b>
                      <small>
                        {versionWhen(viewing.row.at)}
                        {moment ? ' · the whole site as it was' : ''}
                      </small>
                    </span>
                    {kind === 'html' &&
                      viewing.row.assetId !== base.current.id &&
                      history && (
                        <button
                          type="button"
                          className={'btn btn-sm' + (sideBySide ? ' on' : '')}
                          aria-pressed={sideBySide}
                          onClick={() => setSideBySide((c) => !c)}
                        >
                          Compare
                        </button>
                      )}
                    {viewing.row.assetId === base.current.id ? (
                      <small className="dz-vnow">
                        This is the current version
                      </small>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={saving || !history || working}
                        data-tip={
                          working
                            ? 'Restore it once the agent is done'
                            : moment
                              ? `${Object.entries(moment.names)
                                  .filter(([k]) => k !== pageKey)
                                  .map(([, n]) => n)
                                  .filter(Boolean)
                                  .join(', ')
                                  .replace(
                                    /, ([^,]*)$/,
                                    ' and $1',
                                  )} go back too, as they were then`
                              : undefined
                        }
                        onClick={restore}
                      >
                        {saving ? <span className="spin" /> : null}
                        Restore this version
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setViewing(null)}
                    >
                      Done
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {timeline && kind === 'html' && (
          <MotionTimeline
            rows={timelineRows}
            selected={sel}
            stage={stage}
            onSelect={(id) => {
              setSel([id]);
              reveal(id);
            }}
            onHover={setHover}
            onSet={(row, value, o) =>
              api.attrOf(row.id, motionAttr(row.kind, timelineBp), value, o)
            }
            onSeek={(items, at) => post({ type: 'motionSeek', items, at })}
            onRest={() => post({ type: 'motionRest' })}
            onClose={() => setTimeline(false)}
          />
        )}
        <aside
          className="dz-right"
          aria-label={panel === 'history' ? 'Version history' : 'Inspector'}
        >
          {status === 'ready' && history && panel === 'history' && (
            <DesignHistory
              load={loadHistory}
              more={(row) =>
                histRef.current?.more?.(row, base.current) ??
                Promise.resolve([])
              }
              refresh={histTick}
              current={base.current.id}
              viewing={viewing?.row.assetId}
              onView={viewVersion}
              nameOf={history.nameOf}
              onName={
                history.rename ? (row, name) => nameVersion(row, name) : null
              }
              branches={
                branches && kind === 'html'
                  ? {
                      list: branchList(),
                      on: branch?.id || null,
                      tick: branchTick,
                      onNew: newBranch,
                      onOpen: openBranch,
                      onMerge: mergeBranch,
                      onDelete: deleteBranch,
                      onLeave: leaveBranch,
                    }
                  : null
              }
              running={!!agentRun}
              viewWhileRunning
              onClose={() => {
                setPanel(lastPanel.current);
                setViewing(null);
              }}
            />
          )}
          {status === 'ready' &&
            agent &&
            kind === 'html' &&
            panel !== 'history' && (
              <div
                className="dz-tabs dz-rtabs"
                role="tablist"
                aria-label="Panel"
              >
                {[
                  ['design', 'Design'],
                  ...(agent ? [['agent', 'Agent']] : []),
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={panel === id}
                    onClick={() => setPanel(id)}
                  >
                    {label}
                    {id === 'agent' && agentRun && <span className="spin" />}
                  </button>
                ))}
              </div>
            )}
          {status === 'ready' &&
            agent &&
            kind === 'html' &&
            panel === 'agent' && (
              <DesignAgent
                agent={agent}
                workspaceId={asset.workspace_id}
                load={loadHistory}
                refresh={histTick}
                focus={focusOff ? null : focus}
                onClearFocus={() => setFocusOff(true)}
                // The page, and what its site's parts add to an edit; a page
                // too long to send whole, about what goes of it: the part
                // selected, the rules for it and an outline
                // (server/pageExcerpt.js).
                pageBytes={
                  ((base.current?.size_bytes || 0) > PAGE_WHOLE_MAX
                    ? Math.min(
                        2 *
                          packedLength(
                            (!focusOff &&
                              focus &&
                              byId(doc.current, focus.id)?.outerHTML) ||
                              '',
                          ) +
                          20000,
                        320 * 1024,
                      )
                    : srcLength) + (agent?.siteBytesOf?.(base.current) || 0)
                }
                pictures={agent?.picturesFor?.(base.current) || []}
                pictureOf={agent?.pictureOf}
                running={
                  agentRun && { ...agentRun, status: agentState?.status }
                }
                busy={agentBusy}
                asking={approval.asking}
                approvals={approval.chat}
                changed={changed}
                missed={missed}
                answers={answers}
                // Messages Claude worked on with Fil's tools, and the page's
                // change one asked for, made from its turn when it wasn't here.
                work={work.on ? work : null}
                workCtx={(id) => workSent.current.get(id)?.ctx || null}
                onWorkChange={(r, change, ctx) => {
                  if (!takeChange(r.id)) return;
                  setPanel('agent');
                  setSeed({
                    text: change,
                    n: Date.now(),
                    send: true,
                    edit: true,
                    ...(ctx ? { ctx } : {}),
                  });
                }}
                sites={[]}
                onOpenSite={null}
                pages={pagesMade}
                pageState={(p) => {
                  // Its node in Pages: being made, made (to open), or gone.
                  const item = studio?.list?.find((x) => x.key === p.page);
                  const st = p.jobId ? agent.status(p.jobId) : null;
                  if (
                    st &&
                    ['failed', 'nsfw', 'canceled', 'cancelled'].includes(
                      st.status,
                    )
                  )
                    return {
                      state: 'bad',
                      error:
                        st.status === 'nsfw'
                          ? 'Held back by the model’s safety check.'
                          : st.status.startsWith('cancel')
                            ? 'Canceled'
                            : st.error || '',
                    };
                  // (Made once it's in step with its site, the version Open opens.)
                  if (item?.ready && item.asset && !item.settling)
                    return { state: 'done' };
                  if (item) return { state: 'making' };
                  // (A node just placed can take a render to be listed.)
                  return {
                    state:
                      st?.status === 'completed' ||
                      (!st?.job && Date.now() - Date.parse(p.at || 0) > 60000)
                        ? 'gone'
                        : 'making',
                  };
                }}
                onOpenPage={studio?.create ? (key) => studio.open(key) : null}
                seed={seed}
                queue={queue}
                planning={planning}
                made={shownMade}
                mediaStatus={(x) =>
                  x.jobId
                    ? (x.kind === 'video' ? videos : images)?.status(x.jobId) ||
                      null
                    : null
                }
                onOpenPart={
                  studio
                    ? (kind) => {
                        // This page's site's data or design system, in Pages.
                        const mine = studio.list?.find((p) => p.key === me);
                        const part = studio.list?.find(
                          (p) =>
                            p.kind === kind &&
                            p.asset &&
                            (!mine || p.site === mine.site),
                        );
                        if (part) studio.open(part.key);
                      }
                    : null
                }
                onSelect={(id) => {
                  setSel([id]);
                  reveal(id);
                }}
                onRun={runAgent}
                // The task it's working through, with Stop and Continue.
                task={designTask}
                // Plan mode, directions to compare and a look at each result.
                modes
                variants={variants}
                varyOn={vary?.key || null}
                variantState={(jobId) => agent.status(jobId)}
                onCompare={(key) => setComparing(key)}
                onPutAway={putAway}
                looks={looks}
                // What to ask, for what's selected (guide.js).
                suggestions={chips}
                onSuggest={runChip}
                suggestBusy={!!wording}
                review={review}
                onReview={agent?.review && kind === 'html' ? runReview : null}
                onReviewNote={goToNote}
                onReviewFix={(skip) => {
                  const notes = review?.notes || [];
                  setReview(null);
                  // (Its code came with the review.)
                  askAgent(reviewTools.now.reviewFixPrompt(notes, skip));
                }}
                onReviewClose={() => setReview(null)}
                onStop={() => turnRef.current?.cancel()}
                onCancel={() =>
                  agentRun && stopRun(agent, agentRun.jobId, setAgentRun)
                }
                onView={(row) => {
                  lastPanel.current = 'agent';
                  setPanel('history');
                  viewVersion(row);
                }}
              />
            )}
          {working &&
            panel === 'design' &&
            (vary && !agentRun ? (
              <div className="dz-locked is-vary" role="status">
                <span>
                  Comparing directions. The page waits until you use one or put
                  them away.
                </span>
                <span className="dz-locked-acts">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => setComparing(vary.key)}
                  >
                    Compare
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => putAway(vary.key)}
                  >
                    Put away
                  </button>
                </span>
              </div>
            ) : (
              <div className="dz-locked" role="status">
                The agent is editing this page…
              </div>
            ))}
          {status === 'ready' && d && panel === 'design' && (
            <div
              className={working ? 'dz-busy' : undefined}
              inert={working || undefined}
            >
              {frameSel && kind === 'html' ? (
                <FrameInspector
                  w={fw}
                  h={fh}
                  bp={editBp}
                  custom={!!custom}
                  onSize={sizeFrame}
                  onPreset={(id) => pickBp(id)}
                  fit={rowsMode ? fitting : undefined}
                  onFit={setFit}
                />
              ) : selPart ? (
                <PartInspector
                  part={selPart}
                  tokens={sysTokens}
                  mains={mains}
                  uses={
                    selPart.kind === 'comp'
                      ? d.doc.querySelectorAll(
                          `[${COMPONENT}="${selPart.main.key}"]`,
                        ).length
                      : 0
                  }
                  onOpen={() => openPart(selPart)}
                  onInsert={() => insertComponent(selPart.main)}
                />
              ) : (
                <DesignInspector
                  doc={d}
                  infos={infos}
                  computed={computed}
                  bp={editBp}
                  vars={vars}
                  fonts={fonts}
                  served={served}
                  api={api}
                  onSpacingHover={setSpacing}
                  library={library}
                  page={
                    kind === 'html' && !primary
                      ? {
                          look: pageLook,
                          raw: isSystem ? 0 : rawVars,
                          system:
                            !isSystem && adopted && sys?.text ? sys.name : null,
                          settings: pageTools.settings,
                          // The layout grid at the breakpoint being edited.
                          grid: {
                            label:
                              BREAKPOINTS.find((b) => b.id === editBp)?.label ||
                              'Desktop',
                            value: gridAt(gridsOf(metaText(GRID_META)), editBp),
                            shown: showGrid,
                            set: setGrid,
                            toggle: toggleGrid,
                          },
                        }
                      : null
                  }
                  component={compInfo}
                  data={dataInfo}
                  three={
                    three && three.sel != null
                      ? {
                          path: three.sel,
                          props: three.props,
                          set: set3,
                          animated: three.animated,
                        }
                      : null
                  }
                />
              )}
            </div>
          )}
        </aside>
      </div>

      {comparing && variants.some((v) => v.key === comparing) && (
        <VariantsView
          v={variants.find((v) => v.key === comparing)}
          status={(jobId) => agent.status(jobId)}
          pageOf={async (st) =>
            guardLinks(
              withInteractions(
                withMotion(
                  await livify(
                    await pageText({ id: st.asset.id, url: st.asset.url }),
                  ),
                ),
              ),
            )
          }
          can={(() => {
            const v = variants.find((x) => x.key === comparing);
            if (v.picked) return 'Used';
            if (v.closed) return 'Put away';
            if (base.current?.id !== v.from)
              return 'The page has changed since';
            if (agentRun) return 'The agent is editing';
            return '';
          })()}
          onUse={(jobId) => pickDirection(comparing, jobId)}
          onPutAway={() => putAway(comparing)}
          onClose={() => setComparing(null)}
        />
      )}
      {keyList && (
        <ShortcutList
          kind={kind}
          find={!!setFind}
          site={(studio?.list || []).filter((p) => p.ready).length > 1}
          onClose={() => setKeyList(false)}
          onGuide={
            kind === 'html' && !isSystem
              ? () => {
                  setKeyList(false);
                  guide.reopen();
                }
              : null
          }
        />
      )}
      {bpWidths && (
        <BreakpointWidths
          anchor={bpWidths.anchor}
          widths={widthsRef.current || breakpointsOf('')}
          site={
            !!studio?.fixSite &&
            (studio?.list || []).some(
              (p) => p.key === pageKey && p.kind === 'page',
            )
          }
          onApply={applyWidths}
          onClose={() => setBpWidths(null)}
        />
      )}
      {play && (
        <PlayView
          store={stageStore}
          pages={
            sitePages.length
              ? sitePages
              : [{ key: me, name: title || 'Page', asset: base.current }]
          }
          start={me}
          own={play.html}
          bp={play.bp}
          resolve={resolvePlay}
          data={pageData?.plain || null}
          workspaceId={asset.workspace_id}
          onClose={() => setPlay(null)}
        />
      )}
      {picker && (
        <ImagePicker
          library={library}
          onUpload={dataApi?.upload}
          onPick={(src, a) => {
            const cb = picker.cb;
            setPicker(null);
            cb(src, a);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {pictureEdit &&
        images?.editFor &&
        createPortal(
          <div className="dz-pic-tools">
            <FullView
              asset={pictureEdit.asset}
              edit={images.editFor({ page: base.current, onFile: usePicture })}
              editing
              tool={pictureEdit.tool}
              use={{
                from: pictureEdit.asset.id,
                label: 'Use on the page',
                onUse: usePicture,
              }}
              onClose={() => setPictureEdit(null)}
            />
          </div>,
          document.body,
        )}
      {htmlEdit && (
        <HtmlDialog
          html={htmlEdit.html}
          svg={kind === 'svg'}
          onApply={(html) => {
            const dd = doc.current;
            const t = document.createElement('template');
            t.innerHTML = kind === 'svg' ? `<svg>${html}</svg>` : html;
            const box =
              kind === 'svg' ? t.content.firstElementChild : t.content;
            if (box.children.length !== 1)
              return toast(
                'Write one element, with everything else inside it.',
                { bad: true },
              );
            const h = stamp(dd, html);
            const id = /data-fil-id="([^"]+)"/.exec(h)?.[1];
            if (commit([{ t: 'replace', id: htmlEdit.id, h }])) setSel([id]);
            setHtmlEdit(null);
          }}
          onClose={() => setHtmlEdit(null)}
        />
      )}
      {askClose && (
        <div
          className="scrim on dz-ask"
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved changes"
        >
          <div className="modal dz-ask-b">
            {!dirty && making ? (
              <>
                <b>A new picture is still being made</b>
                <p>
                  It goes into {title || pageTitle()} when it’s done, while the
                  page is open here. If you close now, it arrives on the canvas
                  as its own node instead.
                </p>
              </>
            ) : (
              <>
                <b>
                  {studio && title
                    ? `Your changes to ${title} aren’t saved yet`
                    : 'Your design changes aren’t saved yet'}
                </b>
                <p>
                  Saving them didn’t work just now. Try again, or close without
                  them.
                  {making &&
                    ' A new picture still being made goes into the page only while it’s open.'}
                  {closeNote && ` ${closeNote}`}
                </p>
              </>
            )}
            <div className="dz-ask-row">
              <button
                type="button"
                className={
                  'btn btn-sm' +
                  (!dirty && making ? ' btn-primary' : ' btn-plain')
                }
                autoFocus={!dirty && making}
                onClick={() => setAskClose(false)}
              >
                {!dirty && making ? 'Keep it open' : 'Keep designing'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  // Thrown away: nothing more saves as it closes.
                  autosave.drop();
                  setAskClose(false);
                  onClose();
                }}
              >
                {!dirty && making ? 'Close anyway' : 'Discard'}
              </button>
              {dirty && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  autoFocus
                  onClick={async () => {
                    if (await autosave.flush({ force: true })) {
                      setAskClose(false);
                      onClose();
                    }
                  }}
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** A frame's name on a site's stage, as long as there's room for
    (labelText, stageLayout.js). */
function FrameName({ page, bp, w, level, over = 0 }) {
  const t = labelText(page, bp, w, level);
  if (!t) return null;
  const [p, d] = t;
  // Wider than its screen: that's what the frame says, as it scrolls sideways.
  if (over > 0)
    return (
      <span className="dz-frame-over">
        <Icon name="warn" />
        {fmtNum(w + over, 0)} px wide
      </span>
    );
  return (
    <>
      {p && <b>{p}</b>}
      {d && <span>{p ? ` · ${d}` : d}</span>}
    </>
  );
}

/** Lines showing the distances between the selection and another layer. */
function measureLines(a, b) {
  const out = [];
  const [ax, ay, aw, ah] = a,
    [bx, by, bw, bh] = b;
  const inside =
    ax >= bx && ay >= by && ax + aw <= bx + bw && ay + ah <= by + bh;
  const midY = ay + ah / 2,
    midX = ax + aw / 2;
  if (inside) {
    out.push({ x: bx, y: midY, w: ax - bx, h: 0, len: ax - bx });
    out.push({
      x: ax + aw,
      y: midY,
      w: bx + bw - ax - aw,
      h: 0,
      len: bx + bw - ax - aw,
    });
    out.push({ x: midX, y: by, w: 0, h: ay - by, len: ay - by });
    out.push({
      x: midX,
      y: ay + ah,
      w: 0,
      h: by + bh - ay - ah,
      len: by + bh - ay - ah,
    });
    return out.filter((m) => m.len > 0.5);
  }
  if (bx > ax + aw)
    out.push({ x: ax + aw, y: midY, w: bx - ax - aw, h: 0, len: bx - ax - aw });
  if (bx + bw < ax)
    out.push({ x: bx + bw, y: midY, w: ax - bx - bw, h: 0, len: ax - bx - bw });
  if (by > ay + ah)
    out.push({ x: midX, y: ay + ah, w: 0, h: by - ay - ah, len: by - ay - ah });
  if (by + bh < ay)
    out.push({ x: midX, y: by + bh, w: 0, h: ay - by - bh, len: ay - by - bh });
  return out;
}

/** Padding (green) inside the selection and margin (orange) around it. */
function Spacing({ r, box, z }) {
  const [mt, mr, mb, ml] = box.m.map((n) => n * z),
    [pt, pr, pb, pl] = box.p.map((n) => n * z),
    [bt, br, bb, bl] = box.b.map((n) => n * z);
  const L = r.left,
    T = r.top,
    W = r.width,
    H = r.height;
  const strips = [
    ['m', L - ml, T - mt, W + ml + mr, mt],
    ['m', L - ml, T + H, W + ml + mr, mb],
    ['m', L - ml, T, ml, H],
    ['m', L + W, T, mr, H],
    ['p', L + bl, T + bt, W - bl - br, pt],
    ['p', L + bl, T + H - bb - pb, W - bl - br, pb],
    ['p', L + bl, T + bt + pt, pl, H - bt - bb - pt - pb],
    ['p', L + W - br - pr, T + bt + pt, pr, H - bt - bb - pt - pb],
  ];
  return strips
    .filter(([, , , w, h]) => w > 0 && h > 0)
    .map(([k, x, y, w, h], i) => (
      <span
        key={i}
        className={'dz-sp ' + k}
        style={{ left: x, top: y, width: w, height: h }}
      />
    ));
}

/** The selected element's markup, to edit by hand. */
function HtmlDialog({ html, svg, onApply, onClose }) {
  const [text, setText] = useState(html);
  return (
    <div
      className="scrim on dz-ask"
      role="dialog"
      aria-modal="true"
      aria-label="Edit HTML"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal dz-code">
        <div className="dz-pickimg-h">
          <b>{svg ? 'Edit markup' : 'Edit HTML'}</b>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <textarea
          className="dz-text dz-area mono"
          value={text}
          spellCheck={false}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') onClose();
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onApply(text);
          }}
        />
        <div className="dz-ask-row">
          <span className="dz-note">⌘↵ to apply · undoable</span>
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => onApply(text)}
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
