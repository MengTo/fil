import { money } from '../data/money.js';
import { needsKey } from '../data/providerKeys.js';
import { MOST_PAST_EDITS } from './imageTools.js';
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFresh, useFreshCalls } from './useFresh.js';
import { supabase as db, unwrap, api, signPaths } from './supabase.js';
import { LINK_TTL } from './linkCache.js';
import { freshLink } from './video/freshLink.js';
import { downloadName } from './downloadName.js';
import { NodeHistory } from './NodeHistory.jsx';
import CanvasHistory from './CanvasHistory.jsx';
import { restoreFields, stampOf, versionWhen, whoOf } from './nodeHistory.js';
import {
  itemsOf,
  renderEdit,
  itemOf as videoItemOf,
  mediaItem,
  movieOf,
  libraryOf,
  skipReason,
  isPageFile,
  fileOf,
} from './video/canvasVideo.js';
import { clipEdit } from './video/clipsEdit.js';
import { languageOf } from './videoTranslate.js';
import { playerFor } from './clipsPlayer.js';
import { sceneDuration } from './video/scene.js';
import { applyOps, TIGHTEN_OPS, exportFormat } from './video/ops.js';
import { useRenderQueue, renderAsk, exportSaid } from './video/renderQueue.js';
import { useMotionQueue } from './motionQueue.js';
import { useLayersQueue, layersAsk } from './video/layersQueue.js';
import { useEyesQueue } from './video/eyesQueue.js';
import { useFrameQueue } from './video/frameQueue.js';
import {
  BEHIND_MOST,
  RUN_LIBRARY_WAIT,
  RUN_RENEW,
  RUN_STALE,
  RUN_STEPS,
  claimLive,
  claimed,
  runExpired,
  runGoing,
  runOn,
  runQueued,
  runToPick,
  runsOn,
  tabGone,
  withAgentRun,
  withMade,
} from './model3d/agentRuns.js';
import { TAB } from './video/renderQueue.js';
import {
  canvasHasTouch,
  fingerAnchor,
  fingerPans,
  HOLD_MS,
  HOLD_SLOP,
  holdsMenu,
  hoverStays,
  pinchFrom,
  pinchView,
  scrollerOf,
} from './canvasTouch.js';
// A phone hasn't the memory to keep a 3D model going out of sight.
const phoneNow = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(pointer: coarse)').matches &&
  !window.matchMedia?.('(min-width: 900px)').matches;
// The Claude a step of the 3D agent runs on (the editor's agent picks its own).
const AGENT_REPLY_MODEL = 'claude-sonnet-5-6';
import {
  addItems as addToEdit,
  newEdit,
  packEdit,
  unpackEdit,
  lengthLabel as editLength,
  RATIOS,
  editBytes,
  MAX_BYTES as EDIT_BYTES,
  keptEdit,
  mergeEdits,
  clipsFileOf,
  getClips,
  putClips,
  fetchClips,
  CLIP_TRIES,
  clipsTryNow,
  clipsMiss,
} from './video/edit.js';
import {
  replaceMedia,
  tidyLanes,
  clipOf,
  newerForm,
  NEWER_EDIT,
} from './video/edit.js';
import { layout, since } from './CanvasCards.jsx';
import ChatPanel, { NodeLink, NodePic } from './ChatPanel.jsx';
import { planPages } from './planPages.js';
import { MarkdownPics } from './markdown.jsx';
import ChatPreview from './ChatPreview.jsx';
import { receiptOf, withReceipt } from './video/clashes.js';
import { CostSec } from './CanvasCost.jsx';
import { hereZone } from '../data/zones.js';
import { scriptOfTake } from './video/camTakes.js';
import {
  REC_NODE,
  backOfNode,
  cleanPair,
  landClean,
  recOf,
  showClean,
  showLook,
  takeAsClip,
  withAuto,
  withNodeLost,
} from './video/recNode.js';
import { useLostNodes } from './video/LostWords.jsx';
import { lostSaid, nodesToCheck } from './video/lostWords.js';
import { noteBacks } from './video/backOver.js';
import { RECORD_WAYS } from './video/record.js';
import {
  partKey,
  pickTakes,
  recordingOf,
  takeGroups,
  takesIn,
} from './video/camTakes.js';
import { setPrompterDocs } from './video/prompterHost.js';
import { gearGraph, gearOfContent, gearRoom } from '../../server/gearPlan.js';
import {
  AnnotationLayer,
  AnnotationProps,
  AnnotationList,
} from './CanvasAnnotations.jsx';
import {
  CATEGORIES,
  cardAt,
  cardRect,
  placeFor,
  movedTo,
} from './annotations.js';
import {
  canvasHash,
  canvasRoute,
  screenHash,
  canvasUrl,
  isId,
} from './canvasLinks.js';
import { setAddress, leaveFor, tabTitle } from './address.js';
import { spots, spotOf, viewOf, anyInView } from './canvasSpot.js';
import CanvasPages from './CanvasPages.jsx';
import {
  SHEET,
  isSheet,
  pagesOf,
  pageIn,
  pageOfItem,
  onPage,
  nextPageName,
  copyName,
  addPage,
  movePage,
  spotKey,
  lastPages,
  firstPageRows,
  PAGE_NAME_MAX,
} from './canvasPages.js';
import {
  Icon,
  KCOL,
  KICON,
  KLABEL,
  useUI,
  ago,
  boardStyle,
  Boundary,
  PartTrouble,
  lazyPart,
} from './ui.jsx';
import {
  ACTIVE,
  jobOf,
  jobLabel,
  modelFor,
  modelsFor,
  settingsFor,
  imageTool,
  fmtRes,
  unavailable,
  makersFor,
  pageText,
  voiceOptions,
  voiceLabel,
  firstModel,
  outputIndex,
  modelItems,
  markRecommended,
  creditsFor,
  creditRange,
  fmtCost,
  CanvasZoom,
  clipLabel,
  clipCat,
  clipIcon,
  pickClip,
  MOTIONS,
  MAX_MOTIONS,
  parseChain,
  rigTaskOf,
  glbInfo,
  nearestRatio,
  knownSize,
  measureSize,
  ratioOf,
  keepPreview,
  previewOf,
  MarkdownLinks,
  MarkdownTasks,
  hostedChanged,
  AssetThumb,
  MEDIA_PLURAL,
  cutoutModels,
} from './media.jsx';
import {
  pageImages,
  pageTitle,
  pageColours,
  STYLE_GUIDE,
  promptShows,
} from '../../server/pageImages.js';
import { accountApprovals } from './approvals.js';
import {
  OFFERS_ANOTHER,
  closestModel,
  failureWords,
  modelOfEndpoint,
} from '../../server/runFailures.js';
import {
  MODEL_TOOLS,
  POST_ICON,
  settingItems,
  settingName,
  motionName,
  GEN,
  OUTPUTS,
  NCOL,
  NICON,
  visualKind,
  Node,
  ArrivingNode,
  Layers,
  Props,
  VaryPopover,
  SoundPanel,
  INSPIRE_PROMPT,
  VARY_PROMPT,
  PlanPopover,
  LibraryPicker,
  docExt,
  steerCredits,
  fillKindOf,
  FILL_STALE,
} from './canvasNodes.jsx';
import { askRead, askClips, askReframe } from './VideoReading.jsx';
import {
  tooBig,
  isDoc,
  isSkillDoc,
  isHtml,
  isPdf,
  pdfPages,
  readDoc,
  readPdfAsset,
  composePrompt,
  docsText,
  htmlText,
  frontMatter,
  cutWords,
} from './docs.js';
import {
  isLongDoc,
  isLongText,
  isEditableDoc,
  docFields,
  newestVersion,
  bytesOf,
  sizeWords,
  TEXT_BYTES,
  DOC_BYTES,
} from './longDocs.js';
import { toggleTask } from './mdBlocks.js';
import {
  docText,
  docTextReady,
  docWholeReady,
  docUpload,
  keepDocText,
  loadDocText,
  onDocText,
  saveDocText,
} from './docTexts.js';
import { TEMPLATES } from './templates.js';
import {
  matching,
  mentionName,
  noteMentions,
  firstBracket,
} from './mentions.js';
import { useNoodles } from './noodles.js';
import { FullView, editSetup, designable } from './ImageEditor.jsx';
import {
  madeFrom as namedAfter,
  toolName,
  UPSCALES,
  isUpscale,
  upscaleOf,
  upscaleSays,
} from './imageTools.js';
import { markOwnIn, syncPage } from './design/components.js';
import { baseFor, keepBase } from './design/agentBase.js';
import {
  readSystemFile,
  buildSystem,
  systemName,
  SYSTEM_MIME,
  STARTER_TOKENS,
  STARTER_FONTS,
  exportFiles,
} from './designSystem.js';
import { MotionPicker } from './MotionPicker.jsx';
import { SectionIconPicker } from './SectionIconPicker.jsx';
import { SECTION_ICON, isSectionIcon } from '../data/sectionIcons.js';
import { askedOf } from './askedWords.js';
import { PASTED_BYTES, PASTED_PICTURES } from './pastedPage.js';
import { splitSystemPrompt } from './splitSystem.js';
import { wholePicture, drawPage } from './pageThumbs.js';
import { siteName } from './webNodes.js';
import {
  meshyRigLive,
  FORMAT_LABEL,
  referencePrompt,
  isSvgAsset,
  isMarkdownAsset,
  isProseAsset,
  durOf,
  MAX_HISTORY_ITEM,
  MAX_CONTEXT,
  asksTransparent,
  TRANSPARENT_IMAGE,
  DRAFT_RES,
  FINAL_RES,
  finalCredits,
  finalReady,
  finalSettings,
  PDF_MIME,
  ARTICLE_MIME,
  TEXT_MIME,
  bestCodeFor,
  bestEffort,
  pageIsMaterial,
  modelTool,
  postBase,
  AGENT_STEP_MODEL,
  hearsSound,
  SOUND_PROMPT,
  soundSecondsOf,
} from '../../server/models.js';
import { keepText } from './pageText.js';
import { canvasLook, linkPath, TINTS } from './canvasSettings.js';
import {
  IMAGE_TEMPLATES,
  templateOf,
  templateFor,
  missingFor,
} from './imageTemplates.js';
import { clearOf, findBeside, findSpot, insertColumn } from './canvasLayout.js';
import { arrangeCanvas } from './canvasArrange.js';
import { CanvasGhosts, CanvasOpening } from './emptyArt.jsx';
import { takeEarly } from './canvasEarly.js';
import { readItems, mergeItems } from './canvasItems.js';
import { allRows } from './allRows.js';
import { libraryName } from './design/libraries.js';
import { Hairline } from './Hairline.jsx';
import { svgMarkup, isSvg, showUrl, readSvg, svgDataUrl } from './svg.js';
import { audioMime, audioLength, AUDIO_ACCEPT } from './audioFiles.js';
import { linkOf, fileFromLink } from './links.js';
import { lottieFileOf, lottiePaste } from './lottieFile.js';
import { keepLottie } from './LottieView.jsx';
import { riveFileOf } from './riveFile.js';
import { keepablePhoto, needsRedraw, photoOnServer } from './photoFile.js';
import { keepRive } from './RiveView.jsx';
import { pastedText } from './pasteText.js';
import {
  pageFor as linkedPage,
  pageSlug,
  siteSlug,
  ownSlug,
  cleanPath,
} from './previewLinks.js';
import {
  isDataAsset,
  readData,
  writeData,
  dataKind,
  plainOf,
  liveData,
  keyOf as dataKey,
  mergedDataText,
} from './siteData.js';
import { changeSystem, changeDataEach, changesByFile } from './siteChanges.js';
import { ACCOUNT_FILE, readAccount } from './agentReply.js';
import {
  isPlanAsset,
  PLAN_FORMATS,
  docsContext,
  dayKey,
  emptyPlan,
  planName,
  readPlan,
  writePlan,
  agentDocs,
  applyTaskChanges,
  applyEventChanges,
  applyCardChanges,
} from './plans.js';
import { THEMES as DECK_THEMES } from './decks.js';
import { isPostAsset } from './posts.js';
import {
  isCustomAsset,
  inputOf,
  outputText,
  NODE_W as CUSTOM_W,
} from './customNode.js';
import { PlanBridge } from './planView.jsx';
import { isCalcDoc, CALC_NAME, withAnswers } from './calc.js';
import {
  MIN_ROW,
  TABLE_MAX_W,
  TABLE_NAME,
  blankTable,
  isTableDoc,
  layoutFields,
  layoutOf,
  fitCols,
  pastedGrid,
  readTable,
  rewrittenTable,
  scaleCols,
  tableMinWidth,
  tableWidth,
  undoCells,
  writeTable,
} from './table.js';
import { useMarks } from './draw/useMarks.js';
import { DrawContext, boardSize } from './draw/DrawBoard.jsx';
import { DrawDock, drawKey } from './draw/DrawDock.jsx';
import { useDraw, drawState, openDrawing } from './draw/drawStore.js';
import {
  BOARD_W as DRAW_W,
  BOARD_H as DRAW_H,
  BOARD_MIN_W as DRAW_MIN_W,
  BOARD_MIN_H as DRAW_MIN_H,
  BOARD_MAX as DRAW_MAX,
  BOARD_INSET as DRAW_INSET,
  drawingKey,
  pictureSvg,
} from './draw/marks.js';
import {
  downloadDrawing,
  drawingPicture,
  svgUrl,
  fileName as drawingFileName,
} from './draw/exportDrawing.js';
import './draw/draw.css';
import {
  CalcFull,
  CalcLinks,
  calcRates,
  HOME as HOME_CURRENCY,
} from './calcView.jsx';
import { markQuiet, flushLive, SiteSync } from './siteLive.js';
import {
  clipData,
  readClip,
  lastClip,
  clipBox,
  pasteOffset,
  pastedItems,
  holdsFiles,
  fileNameOf,
  waitsFor,
  carriedContent,
  copiedContent,
} from './canvasClipboard.js';
import { listed } from './nodeTrash.js';
import { DesignExit, useExit, CANVAS, SITES } from './design/FilMenu.jsx';
import { syncData, bindsData } from './design/dataBind.js';
import {
  namedVersions,
  withOrigin,
  withVersionName,
} from './design/versions.js';
import { siteMoment, endOf } from './design/siteMoment.js';
import {
  detailOf,
  detailPages,
  pagedPages,
  withLoadMore,
  relinkAt,
  entryLinkOf,
} from './detailPages.js';
import {
  drawsClear,
  regenCost,
  regenPrompt,
  regenRefs,
  regenSettings,
} from './design/regen.js';
import { videoCost, videoSettings } from './design/agentMedia.js';
import { makeCost, makeRun, CODE_FORMAT, MAKE_NOUN } from './deck/deckMake.js';
import {
  splitSite,
  editedParts,
  hasSiteParts,
  nameSystem,
  currentLinks,
  withNavLink,
  withFooterLink,
  withFooterHome,
  homeLinks,
  placesOf,
  footerLinks,
  moveLinks,
  removeLinks,
  linksTo,
  renameTitle,
  withSiteChrome,
} from './siteFinish.js';
import { siteHosts, shownIn, isSitePage, sitePartsWords } from './siteHosts.js';
import {
  isReactText,
  withModule,
  withPackages,
  withReactData,
  withRuntime,
} from './reactApp.js';
import {
  planFolder,
  reactApp,
  sitePage as folderPage,
  topNames,
  skipped as leftOut,
  FOLDER_MAX,
  MB,
} from './folderImport.js';
import {
  dropEntries,
  readFolder,
  folderOfFiles,
  hostFiles,
  hostMore,
} from './folderHost.js';
import ImportLink from './ImportLink.jsx';
import { bytes as sizeOf, FILE_MAX, fileTooBig } from '../data/fileSizes.js';
import {
  videoLink,
  thumbOf,
  FROM_LABEL,
  BY_FILE,
  IMPORT_MAX,
} from './videoLinks.js';
import { useVideoImports } from './videoImports.js';
import { takeCanvasAdds, onCanvasAdds } from './libraryAdds.js';
import {
  jobsOf,
  withRun,
  shownRuns,
  ONE_FILE,
  docPageIs,
  pageOn,
  savesFrom,
  headOn,
  saveOver,
  newestOnNode,
  offNode,
  fileOn,
  isOnNode,
} from './nodeRuns.js';
import { useRuns } from './chats.js';
import { downloadApp, withPictures, saveZip } from './appDownload.js';
import { withMotion } from './motion.js';
import { withInteractions } from './interactions.js';
import { pageInStep } from './siteSync.js';
import { useLastModels, saveLastModels, startModelFor } from './lastModels.js';
import { nudgeLive } from './liveBudget.js';
import {
  CULL_FROM,
  FAR_K,
  cullStep,
  cullArea,
  spanOf,
  nearArea,
  linkNear,
} from './canvasCull.js';
import board from './figures/board.js?raw';
import { DriveNodes } from './DriveNode.jsx';
import {
  DRIVE_W,
  DRIVE_MIN_W,
  driveFiles,
  drivePaths,
  freePath,
  roomFor,
  isDrive,
  baseName as driveName,
} from './drive.js';
import { driveSign, startDownload } from './driveApi.js';
import { zipFolder, saveBlob } from './driveZip.js';
import { loadWorkspaceFonts } from './workspaceFonts.js';
import { TEMPLATES_3D } from '../data/templates3d.js';
import { readySheets, useVideoSheets, videoOf } from './videoSheets.js';
import { isFigmaHtml, readFigmaClipboard } from './design/figmaClip.js';
import { figmaPage } from './design/figmaPaste.js';
import { fontHref, MAX_PICTURES } from './design/webPaste.js';
import { tasteAsks, tasteIds, tasteText } from './taste.js';

// The video editor, loaded when a video edit is first opened, or once the
// studio is idle (Workspace.jsx).
export const loadVideoEditor = () => import('./video/VideoEditor.jsx');
const VideoEditor = lazyPart(loadVideoEditor);
// A recording node's recorders (video/RecDialogs.jsx), loaded when one's
// first opened.
const RecDialogs = lazyPart(() => import('./video/RecDialogs.jsx'));
// Slides templates (deck/TemplateGallery.jsx), loaded when it opens.
const TemplateGallery = lazyPart(() =>
  import('./deck/TemplateGallery.jsx').then((m) => ({
    default: m.TemplateGallery,
  })),
);
// The taste picker a new site starts with (TastePicker.jsx), loaded when it
// first opens.
const TastePicker = lazyPart(() => import('./TastePicker.jsx'));

/* The canvas, of nodes, as Figma's is of layers. Items persist in canvas_items
   with per-item versions: note (prompt), image/video/3d/code (generation),
   asset (library reference), doc (text reference) and edge (an input link). */

// What an item that's a node keeps as its type (edges, sections, pages and
// annotations aren't).
const NODE_TYPES = [
  'note',
  'doc',
  'asset',
  'image',
  'video',
  '3d',
  'code',
  'audio',
  'movie',
  'draw',
  'drive',
];
const NODE_W = {
  text: 280,
  // Four setting chips and "+ Add ⚡120" fit on one line from 336 px.
  image: 336,
  video: 320,
  '3d': 280,
  code: 340,
  audio: 320,
  asset: 280,
  doc: 260,
  // A video edit (src/backend/video): its storyboard and Open editor.
  movie: 320,
  // A drawing (src/backend/draw): its board, framed.
  draw: DRAW_W + DRAW_INSET * 2,
  // A Drive (DriveNode.jsx): its files, a row each.
  drive: DRIVE_W,
  // Clips cut from a read video (ClipsNode.jsx): three 9:16 tiles a row.
  clips: 560,
};
// The narrowest each node can be while its footer controls still fit:
// generation nodes carry setting chips and a Generate button with its cost.
const MIN_W = {
  text: 240,
  image: 336,
  video: 300,
  '3d': 280,
  code: 280,
  audio: 300,
  asset: 220,
  doc: 220,
  movie: 280,
  draw: DRAW_MIN_W,
  drive: DRIVE_MIN_W,
  clips: 360,
};
/** The narrowest node `c` of `kind` can be: a skill's document is wide
    enough to read its name and description, a table each column at its
    least. */
const minWidth = (kind, c) =>
  kind === 'doc' && isTableDoc(c)
    ? tableMinWidth(c)
    : kind === 'doc' && isSkillDoc(c)
      ? 320
      : MIN_W[kind] || 220;
const MAX_W = 560;
// Clips grow to five tiles a row; a table as wide as its columns make it.
const maxWidth = (kind, c) =>
  kind === 'draw'
    ? DRAW_MAX
    : kind === 'clips'
      ? 940
      : kind === 'doc' && isTableDoc(c)
        ? TABLE_MAX_W
        : MAX_W;
// A Kanban board starts wide enough for three columns of cards.
const BOARD_W = 520;
// Slides start as wide as a board, at 16:9.
const DECK_W = 520;
// An empty calendar, task list or board's first version, as its history says.
const PLAN_NOTE = {
  calendar: 'New calendar',
  tasks: 'New task list',
  kanban: 'New board',
  deck: 'New slides',
};
// New slides from the + and the right-click: from a template (the
// templates window, deck/TemplateGallery.jsx), blank in a theme
// (decks.js), or written by AI.
const DECK_WAYS = [
  {
    v: 'templates',
    label: 'Templates…',
    sub: 'Pitch decks, reviews, lessons and more',
    icon: 'grid',
  },
  {
    v: 'blank',
    label: 'Blank',
    sub: 'One title slide, in Thread',
    icon: 'slides',
  },
  { sep: 1 },
  {
    v: 'ai',
    label: 'Write with AI',
    sub: 'From a prompt or wired documents',
    icon: 'wand',
  },
];
// The ways to start a design system or site data, as their menus offer them.
const SYSTEM_WAYS = [
  {
    v: 'ai',
    label: 'Make one with AI',
    sub: 'Describe it; you confirm the cost when it runs',
    icon: 'wand',
  },
  {
    v: 'import',
    label: 'Import a file…',
    sub: 'A Fil zip, W3C or Tokens Studio JSON, or CSS variables',
    icon: 'upload',
  },
  {
    v: 'blank',
    label: 'Start from a blank one',
    sub: 'A neutral palette and type scale to change',
    icon: 'palette',
  },
];
const DATA_WAYS = [
  {
    v: 'ai',
    label: 'Make it with AI',
    sub: 'Describe the site; you confirm the cost when it runs',
    icon: 'wand',
  },
  {
    v: 'import',
    label: 'Import a file…',
    sub: 'JSON, CSV or SQL',
    icon: 'upload',
  },
  {
    v: 'blank',
    label: 'Start from a blank one',
    sub: 'The site’s details and one collection to fill in',
    icon: 'database',
  },
];
// A calculator, wide enough for a line and its answer.
const CALC_W = 340;
// What a node can be made from the nodes connected to it as (makeFrom):
// Claude writes these, free…
const FILLS = ['table', 'calc', 'md', 'txt'];
// …and these are Code nodes of their format wired to them, each as wide.
const CODE_FROM = {
  kanban: 520,
  tasks: 340,
  calendar: 340,
  deck: 520,
  system: 340,
  data: 340,
  custom: 384,
};
// The + menu's picks (from a new node's "…") made from what feeds it.
const FROM_PICK = {
  table: 'table',
  calc: 'calc',
  md: 'md',
  txt: 'txt',
  kanban: 'kanban',
  tasks: 'tasks',
  calendar: 'calendar',
  'deck:ai': 'deck',
  'system:ai': 'system',
  'data:ai': 'data',
  custom: 'custom',
  drive: 'drive',
};
// What each says it makes from them, in the menus.
const FROM_SUBS = {
  table: 'Its rows and columns, read by Claude',
  calc: 'Its sums, worked out as you type',
  md: 'Its words as a Markdown document',
  txt: 'Its words as plain text',
  kanban: 'Its tasks as cards, made by AI',
  tasks: 'Its to-dos, made by AI',
  calendar: 'Its dates and deadlines, made by AI',
  deck: 'Slides made from it by AI',
  drive: 'Its files, to download together',
};
// A dragged connection's menu: what it can make from what it's from.
const FROM_MENU = [
  { v: 'table', label: 'Table', icon: 'table' },
  { v: 'calc', label: 'Calculator', icon: 'calculator' },
  { v: 'md', label: 'Markdown', icon: 'hash' },
  { v: 'txt', label: 'Plain text', icon: 'pilcrow' },
  { v: 'kanban', label: 'Kanban board', icon: 'kanban' },
  { v: 'tasks', label: 'Task list', icon: 'list-checks' },
  { v: 'calendar', label: 'Calendar', icon: 'calendar' },
  { v: 'deck', label: 'Slides', icon: 'slides' },
  { v: 'drive', label: 'Drive', icon: 'drive' },
];
// A section: a named frame drawn under the nodes, as in Figma (agents add
// them with the same sizes, server/canvasGraph.js). Around nodes it leaves
// SECTION_PAD at the sides and its title's SECTION_HEAD more at the top.
const SECTION_W = 960,
  SECTION_H = 640,
  SECTION_MIN_W = 240,
  SECTION_MIN_H = 160,
  SECTION_PAD = 48,
  SECTION_HEAD = 56;
// Its resize handles: the corners, then the edges.
const SECTION_HANDLES = ['nw', 'ne', 'se', 'sw', 'n', 'e', 's', 'w'];
const EST_H = {
  text: 180,
  image: 360,
  video: 340,
  '3d': 400,
  code: 380,
  audio: 260,
  asset: 260,
  doc: 220,
  movie: 300,
  draw: DRAW_H + 112,
  drive: 260,
  clips: 640,
};
const GRID = 24; // matches the dot grid
// How tall a web page's node lands, for the space it's given: a Browser's
// address bar included.
const WEB_H = 348;
// A site's design system or data node, with its table or swatches and the
// box to change it (PART_H in server/canvasGraph.js).
const PART_H = 620;
// Nodes whose tops are this close share a row, in the full view's order.
const ROW_SPAN = GRID * 5;
const PAD_L = 272,
  PAD_R = 312;
// The left panel on its Chat tab is wider: 340 px, and the camera's room.
const PAD_CHAT = 360;
// The big chat's column when dragged: at least this wide, at most this
// wide and never leaving the canvas less than DOCK_ROOM.
const DOCK_MIN = 320,
  DOCK_MAX = 1000,
  DOCK_ROOM = 420;
const kindOf = (c) => (c.type === 'note' ? 'text' : c.type);
const cut = (t, max) => {
  const s = String(t || '').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
};
// The documents a review (and a take's check) reads (NOTES_MAX in
// server/review.js): a long story's last pages included.
const NOTES_MAX = 24000;
/** A decision kept on the node it was made for (`decided`), which the
    chat shows (ChatPanel.jsx): Sonnet 5.6's plan or review (`by`), what
    it said and asked, its options and the one picked (-1: run as it
    was). */
const decisionOf = (by, r, picked, extra = {}) => ({
  by,
  at: new Date().toISOString(),
  note: cut(r.summary, 400),
  question: cut(r.question, 160),
  options: (r.options || []).slice(0, 4).map((o) => ({
    label: cut(o.label, 80),
    detail: cut(o.detail, 240),
  })),
  picked,
  ...extra,
});
// Nodes whose text or output can feed a generation node. A drawing feeds
// what a picture does: a picture of it is sent (drawFiles).
const SOURCES = [
  'text',
  'doc',
  'asset',
  'image',
  'video',
  '3d',
  'code',
  'draw',
];
// Node kinds in add order; their position is the keyboard shortcut.
// Generation nodes that can change medium from their model menu.
const SWITCH = ['image', 'video', 'audio', '3d', 'code'];
const ADD = ['text', 'image', 'video', '3d', 'code', 'audio'];
// The kinds with a toolbar button; the rest are under its +.
const BAR = ['text', 'image', 'video', '3d', 'code'];
// What + (More nodes) says of the tools it takes in at a phone's width.
const BAR_SUBS = {
  text: 'Words to wire into what you make',
  '3d': 'A model from words or a picture',
  code: 'A page, a site, slides or a component',
  section: 'A frame to keep nodes together',
};
// The tools that step aside at a phone's width: one finger moves the
// canvas there, so Hand isn't needed.
const BAR_WIDE = new Set(['hand', 'annotate', 'text', '3d', 'code']);
// Claude's suggestion of a kind for a prompt's words (switchKind): asked
// once this many words are written, this long after typing stops, and at
// most this often (ms).
const SUGGEST_WORDS = 3,
  SUGGEST_AFTER = 900,
  SUGGEST_GAP = 10000;
const addLabel = (k) => (k === '3d' ? '3D' : KLABEL[k].toLowerCase());
const snapGrid = (v) => Math.round(v / GRID) * GRID;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => crypto.randomUUID();
// For undo: whether two saved values match, the fields that differ between
// two versions of an item, and whether an item is a link.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const diffKeys = (a, b) =>
  [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(
    (k) => !same(a?.[k], b?.[k]),
  );
const isLink = (c) => c?.type === 'edge';
// Parts of a node that keep the pointer for themselves rather than moving it.
const NOT_GRIP =
  'button,a,input,textarea,select,[contenteditable],.port,[data-rz],model-viewer,video[controls],audio,iframe,[role=slider],[data-select]';

// A new canvas starts with one empty prompt.
export function starterItems() {
  return [
    {
      id: uid(),
      content: { type: 'note', name: 'Prompt', text: '', x: 0, y: 0, w: 260 },
    },
  ];
}

/** A new canvas holding one library file, for Open in canvas on a file
    that's on no canvas yet. */
export function fileItems(asset, doc) {
  // A PDF is a document node showing it, `doc` its text (readPdfAsset; a
  // long one's saved as its file already, longDocs.js).
  const { ratio, cut: _cut, ...read } = doc || {};
  return {
    items: [
      {
        id: uid(),
        content: doc
          ? { type: 'doc', ...read, pdfId: asset.id, x: 0, y: 0, w: NODE_W.doc }
          : {
              type: 'asset',
              assetId: asset.id,
              name: (asset.name || 'Reference').slice(0, 60),
              x: 0,
              y: 0,
              w: NODE_W.asset,
            },
      },
    ],
  };
}

// Settings remembered per model on this device (the last picked of each,
// which new nodes on that model start from), and the menu choice that
// returns a node's aspect ratio to following its reference. Quality isn't
// one: every node starts at the model's default (medium).
const PREF_KEYS = ['ar', 'res', 'n', 'dur', 'voice', 'effort', 'format'];
// Runs Claude Sonnet 5.6 reviews before they start (every kind that makes
// something from a prompt), and the settings it reads.
const REVIEWED = ['image', 'video', '3d', 'code', 'audio'];
const REVIEW_SETTINGS = [
  'ar',
  'res',
  'quality',
  'n',
  'dur',
  'loop',
  'rigging',
  'voice',
  'format',
];
/** What a run sends, as a key: a run with the same key isn't reviewed again. */
const runKey = (kind, plan) =>
  JSON.stringify([
    kind,
    plan.model?.id,
    plan.prompt,
    REVIEW_SETTINGS.map((k) => plan.settings?.[k] ?? null),
    [...plan.images, ...plan.videos].map((a) => a.id),
  ]);
/** Whether a run starts without a review: no Claude key on the server, a
    kind or model that takes a finished file and no prompt (upscales,
    cutouts, rigs and animations), an edit described in the image editor
    beside the image, a skill, written from the flow before it, a
    calendar or task list, kept from its documents, or a post (the review judges
    pages). */
const reviewless = (caps, kind, plan, c) =>
  !caps?.providers?.anthropic ||
  !REVIEWED.includes(kind) ||
  !plan.model ||
  imageTool(plan.model) ||
  !!plan.model.post ||
  // A talking photo's prompt is its script, said word for word.
  !!plan.model.avatar ||
  // Motion control reads no prompt.
  !!c.edit ||
  ['skill', 'post', ...PLAN_FORMATS].includes(plan.settings?.format);
/** The template an Image node's run follows: the one picked, or one its
    prompt names while none is picked. */
const runTemplate = (kind, plan, c) =>
  kind === 'image' && !imageTool(plan.model)
    ? templateOf(c.template) || (!c.template && templateFor(plan.written))
    : null;
/** Whether Generate plans first: the run's review proposes takes to pick
    from. Known once the run was reviewed (`verdicts`, by run key); until
    then a template always proposes, and a run with none of the user's own
    words (only references or notes) most likely does. A node with nothing
    to run yet says Generate. */
const plansFirst = (caps, kind, plan, c, verdicts) =>
  !reviewless(caps, kind, plan, c) &&
  (!!runTemplate(kind, plan, c) ||
    (verdicts[runKey(kind, plan)] ||
      (plan.written?.trim() || !plan.prompt ? 'go' : 'plan')) === 'plan');
// How long a selected node sits unchanged, outside its prompt, before its run
// is reviewed ahead.
const CHECK_AFTER = 1500;
// Space between linked nodes when a review inserts one.
const LINK_GAP = 72;
// A node's footer (its chips and Generate), hidden while it's reviewed.
const FOOT_H = 38;
const AUTO_AR = 'auto';
/** Remembered settings, keeping only PREF_KEYS: ones saved before a key
    stopped being remembered (quality) don't come back. */
const keptPrefs = () =>
  Object.fromEntries(
    Object.entries(readPrefs()).map(([id, set]) => [
      id,
      Object.fromEntries(
        Object.entries(set || {}).filter(([k]) => PREF_KEYS.includes(k)),
      ),
    ]),
  );
function readPrefs(key = 'facet.settings') {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') || {};
  } catch {
    return {};
  }
}
function writePrefs(prefs, key = 'facet.settings') {
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    /* private mode: settings aren't kept */
  }
}

export default function WorkspaceCanvas(props) {
  const [panels, setPanels] = useState({
    left: null,
    right: null,
    sheet: false,
  });
  // Each canvas opens with the left panel closed, whatever the last one had
  // open: set as it changes, so the panel never shows for a frame.
  const [panelsOf, setPanelsOf] = useState(props.canvas?.id);
  if (props.canvas?.id !== panelsOf) {
    setPanelsOf(props.canvas?.id);
    if (panels.left) setPanels((p) => ({ ...p, left: null }));
  }
  if (!props.canvas)
    return (
      <section
        className={'pane cvpane' + (props.active ? ' on' : '')}
        data-pane="canvas"
      >
        <div className="cv" />
        {props.loading && (
          <CanvasOpening id={props.openingId} name={props.opening} />
        )}
        {!props.loading && !props.linkError && !props.trashed && (
          <CanvasGhosts />
        )}
        {!props.loading && (
          <div className="lv-cv-empty">
            {props.linkError || props.trashed ? (
              <span className="tic">
                <Icon name={props.trashed ? 'trash' : 'canvas'} />
              </span>
            ) : (
              // A board of node tiles: the one under the pointer rises.
              <Hairline src={board} crop={[72, 190]} className="lv-hl-card" />
            )}
            {props.trashed ? (
              // A link to a canvas in the Trash says where it went.
              <TrashedCanvas {...props.trashed} />
            ) : props.linkError ? (
              <>
                <h2>Can’t open this canvas</h2>
                <p role="alert">{props.linkError}</p>
                <div className="lv-row">
                  <button
                    type="button"
                    className="btn"
                    onClick={props.retryLink}
                  >
                    Try again
                  </button>
                  <a className="btn btn-primary" href="#studio">
                    Go to workspace
                  </a>
                </div>
              </>
            ) : (
              <>
                <h2>Build whole shots on an infinite canvas.</h2>
                <p>
                  Prompts, stills, clips and models are nodes. Wire a prompt
                  into an image or a video and generate it right here.
                </p>
                {props.editable ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={props.newCanvas}
                  >
                    <Icon name="plus" />
                    New canvas
                  </button>
                ) : (
                  <p className="lv-note">No canvases yet.</p>
                )}
              </>
            )}
          </div>
        )}
      </section>
    );
  return (
    <Board
      key={props.canvas.id}
      {...props}
      panels={panels}
      setPanels={setPanels}
    />
  );
}

/** What a link to a canvas in the Trash shows: when it was moved there, and
    Restore. */
function TrashedCanvas({ name, at, restore, openTrash }) {
  return (
    <>
      <h2>This canvas is in the Trash</h2>
      <p role="status">
        <b>{name}</b> was moved to the Trash {since(at, { on: true })}. Restore
        it to open it again.
      </p>
      <div className="lv-row">
        <button type="button" className="btn btn-primary" onClick={restore}>
          <Icon name="undo" />
          Restore
        </button>
        <button type="button" className="btn" onClick={openTrash}>
          Open the Trash
        </button>
      </div>
    </>
  );
}

function Board({
  active,
  actionsHost,
  canvas,
  canvases,
  assets,
  jobs,
  editable,
  capabilities,
  members = [],
  collaborationEpoch,
  user,
  openCanvas,
  newCanvas,
  duplicateCanvas,
  deleteCanvas,
  generate,
  captions,
  // A voice recording's clean up (server/cleanVoice.js).
  cleanVoice,
  // A video's eye contact by NVIDIA (server/eyeContact.js), in alpha.
  eyeContact,
  // Finer edges on a person cut out of a video (server/matte.js).
  matte,
  // A video coming in from a link (server/videoImport.js), and a large
  // one's upload (Workspace.jsx importVideo).
  videoImport,
  importVideo,
  importTrims = false,
  // A video read (server/videoRead.js): quote, start, load.
  videoRead,
  // Clips found in a read video (server/videoClips.js): quote, start, load.
  videoClips,
  // A read video's words in another language (server/videoTranslate.js):
  // quote, start, status.
  videoTranslate,
  // The 3D editor's requests (server/model3d.js, Workspace's model3d).
  model3d,
  videoEdits,
  vary,
  planNodes,
  pageImagePrompts,
  editPage,
  saveDesign,
  // Each file's versions by the file it was made from (longDocs.js
  // fileVersions), which a long document follows.
  docVersions,
  loadVersions,
  assetOf,
  createCode,
  reviewRun,
  openAsset,
  share,
  dropFiles,
  fail,
  panels,
  setPanels,
  focusNode,
  focusNodeDone,
  // A node to open in the full view's Design tab once loaded (the Sites
  // page's sites), its file as its node shows it.
  designNode,
  designNodeDone,
  // A picture to open on one of its edit tools once loaded ({ id, tool }:
  // Split into layers picked on a library tile).
  editFile,
  editFileDone,
  snapshots,
  saveSnapshot,
  setThumbnail,
  saveSettings,
  stars = [],
  favorite,
  trashAsset,
  workspaceId,
  nameOf,
  photoOf,
  chatLink,
  // The screen the address opens over the canvas (canvasLinks.js):
  // { screen, node, file? }, or null; and whether `editable` is known yet.
  open,
  roleKnown = true,
  // Files kept for a Drive (Workspace.jsx uploadDrive).
  uploadDrive,
  // What ⌘K can do here (Workspace's CommandMenu), filled in below.
  commands,
  colorHistory,
}) {
  const { toast, openMenu, openPanel, ask } = useUI();
  // The node whose Version history the right panel shows (NodeHistory.jsx),
  // and a version of it shown on the canvas in its place.
  const [hist, setHist] = useState(null);
  const [viewingVer, setViewingVer] = useState(null);
  // The big chat (#canvas/<id>/chat): the chat docked beside the canvas. A
  // screen opened over it, whose address names the screen instead, leaves
  // it docked underneath as it was.
  const chatUnder = useRef(chatLink);
  if (!open) chatUnder.current = chatLink;
  const docked = (open ? chatUnder.current : chatLink) != null;
  const paneRef = useRef(null),
    hostRef = useRef(null),
    worldRef = useRef(null);
  useNoodles(hostRef);
  const [W, setW] = useState(0);
  // The pane's height (W is its width), for what's in view.
  const [H, setH] = useState(0);
  // The big chat's width as last dragged in this browser, or null for its
  // default.
  const [dockPick, setDockPick] = useState(
    () => readPrefs('fil.chat').width || null,
  );
  // The page of the canvas shown here (canvasPages.js): the one last
  // shown in this browser, else home.
  const [pageWant, setPageWant] = useState(() => lastPages.get(canvas.id));
  const [rows, setRows] = useState(() => new Map());
  const rowsRef = useRef(rows),
    touched = useRef({}),
    queue = useRef({});
  // Local field changes render instantly; saves merge them onto the newest row.
  const [overlay, setOverlay] = useState({});
  // The same changes as they're staged, before React renders them, for undo.
  const staged = useRef({});
  const gen = useRef({}),
    inFlight = useRef(new Set()),
    // When each node's pending run started, for its timer before a job exists.
    pendingAt = useRef({}),
    nudges = useRef(new Map()),
    nudgedFrom = useRef(new Map());
  const [view, setViewState] = useState({ tx: 0, ty: 0, k: 1 });
  const viewRef = useRef(view);
  const [anim, setAnim] = useState(false);
  const [sels, setSels] = useState([]);
  const [selEdge, setSelEdge] = useState(null);
  // The section picked by its title, and the one being renamed.
  const [secSel, setSecSel] = useState(null);
  const [secRename, setSecRename] = useState(null);
  // The section whose icon picker is open ({ id, rect, anchor }).
  const [secIcon, setSecIcon] = useState(null);
  // Annotations (CanvasAnnotations.jsx): the one picked, the one being
  // written (a new one isn't saved until it says something) and whether
  // they show.
  const [annSel, setAnnSel] = useState(null);
  const [annEdit, setAnnEdit] = useState(null);
  const [annDraft, setAnnDraftNow] = useState(null);
  const annDraftRef = useRef(null);
  const setAnnDraft = (d) => {
    annDraftRef.current = d;
    setAnnDraftNow(d);
  };
  const [showAnn, setShowAnn] = useState(true);
  const [tool, setTool] = useState('move');
  const [space, setSpace] = useState(false);
  // A recording node's recorder open ({ id, step: 'record' | 'look' },
  // video/RecDialogs.jsx).
  const [recOpen, setRecOpen] = useState(null);
  // The slides templates window open ({ at }: where the new slides go).
  const [deckGallery, setDeckGallery] = useState(null);
  // The taste picker open for a site's node (its id), before its first run.
  const [tastePick, setTastePick] = useState(null);
  const [marq, setMarq] = useState(null);
  const [guides, setGuides] = useState([]);
  // The full-screen view: a file, the gallery it steps through, and whether
  // it opened on Edit (the inspector's Edit); a React app's page (route).
  const [full, setFullNow] = useState(null);
  /* A 3D editor whose agent is still at it when it's closed goes on behind
     the canvas, as it is (ModelEditor.jsx `behind`), until the request is
     done and saved; opening the model brings that editor back. Each keeps
     the key it had as the full view, so it's the same editor. A request
     asked for from the canvas or by an agent runs in one too. Each is a
     model in memory and a WebGL context, so there are few. */
  const [behind, setBehind] = useState([]);
  const fullRef = useRef(null);
  fullRef.current = full;
  const behindRef = useRef([]);
  behindRef.current = behind;
  const viewKey = useRef('view');
  const viewKeys = useRef(0);
  // Whether each editor's agent is at work, by its key.
  const agentWork = useRef(new Map());
  const sameModel = (x, y) =>
    x.node && y.node ? x.node === y.node : x.asset?.id === y.asset?.id;
  const setFull = (next) => {
    const was = fullRef.current;
    const back = next && behindRef.current.find((h) => sameModel(h, next));
    const goes =
      was &&
      agentWork.current.get(viewKey.current) &&
      !(next && sameModel(was, next));
    let keep = null;
    if (goes) {
      if (behindRef.current.length < BEHIND_MOST && !phoneNow())
        keep = { ...was, host: viewKey.current, behind: true, at: Date.now() };
      else
        toast(
          phoneNow()
            ? 'A phone can’t keep the agent going with the model closed: it finishes when you open it again.'
            : 'Two agents are working behind the canvas already: this one finishes when you open it again.',
          { quiet: true },
        );
    }
    if (keep) viewKey.current = 'view-' + ++viewKeys.current;
    if (back) viewKey.current = back.host;
    if (keep || back)
      setBehind((list) => [
        ...list.filter((h) => h !== back),
        ...(keep ? [keep] : []),
      ]);
    setFullNow(next);
  };
  // Where the full view is (FullView's onPlace): { of: full, mode, asset },
  // for its address.
  const [fullAt, setFullAt] = useState(null);
  // Where the full view was opened from, for its Fil menu's Back to (the
  // Sites page, else this canvas), kept while it opens other files.
  const [fullFrom, setFullFrom] = useState(null);
  const [exit, exited] = useExit(fullFrom === 'sites' ? SITES : CANVAS);
  // The page picked on each React app's node (its path, /about): what its
  // inspector shows, and where Design and the full view open.
  const [pageSel, setPageSel] = useState({});
  // The page picked in each Website node (siteHosts.js), by the node: what
  // the node's prompt and runs and its inspector are about. Home until one
  // is picked.
  const [sitePick, setSitePick] = useState({});
  // The ×N popover: which node, and the chip it opened from.
  const [varyPop, setVaryPop] = useState(null);
  // Auto: prompts being planned, the plan awaiting confirmation, and each
  // prompt's last plan, reopened while its text is unchanged.
  const [planning, setPlanning] = useState({});
  const [planPop, setPlanPop] = useState(null);
  // A page's pictures: the one being picked from the library, and pages
  // whose picture prompts are being written.
  const [libPick, setLibPick] = useState(null);
  // An image of the user's own picked for one a review would make.
  const [ownPick, setOwnPick] = useState(null);
  const [writing, setWriting] = useState({});
  const planned = useRef(new Map());
  // A chat plan's request before its Prompt node exists: what it would be
  // wired from, by the stand-in prompt's id (chatRows), so its rows read
  // as they will once made.
  const chatInputs = useRef(new Map());
  // A chat plan whose Prompt node was just placed: applied once the canvas
  // has the node and its links (the effect after `placed`).
  const [chatApply, setChatApply] = useState(null);
  // Sonnet 5.6 reviews image, video and 3D runs before they start: the
  // proposal open on each node, and each node's run already reviewed or
  // chosen as it is, which starts without another review.
  const [reviews, setReviews] = useState({});
  const approved = useRef(new Map());
  // Runs reviewed ahead while a node is set up: each run key's review on its
  // way (or null when it failed), and the verdicts back so far, 'plan' when
  // it proposes takes to pick from and 'go' when the run starts as it is.
  const ahead = useRef(new Map());
  const [verdicts, setVerdicts] = useState({});
  // Nodes waiting on images their plan or review made for them: their next
  // run starts without another review.
  const prereviewed = useRef(new Set());
  // Nodes a Generate all is running: the bar that follows it says what's
  // happening, so they don't each say so in a toast.
  const quietRuns = useRef(new Set());
  // Reference sizes arrive after render; each batch re-plans the nodes.
  const [sizeTick, setSizeTick] = useState(0);
  // So do long documents' whole texts (docTexts.js), read from their files.
  const [textTick, setTextTick] = useState(0);
  useEffect(() => onDocText(() => setTextTick((t) => t + 1)), []);
  const toMeasure = useRef(new Map()),
    measured = useRef(new Set());
  // The settings last picked for each model, which new nodes start from.
  const [prefs, setPrefs] = useState(keptPrefs);
  // The model last used for each medium, here or in its composer (picked, or
  // run): new nodes start on it, and that medium's row in a node's model
  // menu switches to it (src/backend/lastModels.js).
  const lastModels = useLastModels();
  /** The model a new node of `kind` starts on: the one last used for that
      medium, while the server can run it, else the medium's default; with
      `images`, the first of those that takes that many references (null
      when none does). An image whose prompt `text` asks for a transparent
      background starts on GPT Image 2.6 Flare, unless that one makes those
      too. */
  const startModel = (kind, text, images = 0) => {
    const ok = (x) => !unavailable(x, capabilities);
    const usual =
      startModelFor(kind, { last: lastModels[kind], ready: ok, images }) ||
      (images ? null : firstModel(kind, capabilities));
    // A transparent PNG from one that can't make it: the default image
    // model when it can (Nano Banana 3.0), else GPT Image 2.6 Flare.
    const clear =
      kind === 'image' &&
      !usual?.transparent &&
      asksTransparent(text) &&
      [modelFor(kind).id, TRANSPARENT_IMAGE]
        .map((id) =>
          modelsFor(kind).find(
            (x) =>
              x.id === id &&
              x.transparent &&
              !imageTool(x) &&
              ok(x) &&
              (x.images || 0) >= images,
          ),
        )
        .find(Boolean);
    return clear || usual;
  };
  /** The model Three.js and SVG are made on (bestCodeFor), while the server
      can run it; null for any other format. */
  const bestModelFor = (format) => {
    const best = bestCodeFor(format);
    return (
      (best &&
        modelsFor('code').find(
          (x) => x.id === best.model && !unavailable(x, capabilities),
        )) ||
      null
    );
  };
  /** The model a new node of `kind` starts on (startModel, for its prompt
      `text`) and its settings, the last picked for it. GPT Image standing
      in for a transparent PNG makes as many images as the usual model. */
  const startWith = (kind, text, extra = {}) => {
    const best = kind === 'code' && bestModelFor(extra.format);
    if (best)
      return {
        model: best,
        settings: settingsFor(best, {
          ...prefs[best.id],
          ...extra,
          effort: bestEffort(extra.format, prefs[best.id]?.effort),
        }),
      };
    const model = startModel(kind, text),
      usual = startModel(kind);
    const count =
      model !== usual && model.n && usual.n
        ? { n: settingsFor(usual, prefs[usual.id] || {}).n }
        : {};
    return {
      model,
      settings: settingsFor(model, { ...prefs[model.id], ...count, ...extra }),
    };
  };
  /** Remembers each [medium, model] in `pairs` as that medium's last used
      generator (not the upscaler, background remover or rigger). */
  const rememberModels = (pairs) => {
    const seen = {};
    for (const [k, x] of pairs)
      if (x && !imageTool(x) && !x.post && lastModels[k] !== x.id)
        seen[k] = x.id;
    if (Object.keys(seen).length) saveLastModels(seen);
  };
  // What was last made from each kind of reference (a library file: an
  // image, video, page…), on this device: its + handle makes that again.
  const [fromRefs, setFromRefs] = useState(() => readPrefs('facet.fromRef'));
  /** A new audio node's model and settings when it's made from a sound
      file (the first of `from`): a sound effect model, as long as that
      sound, to make new versions of it. Otherwise undefined. */
  const soundFrom = (from, kind) => {
    const ref = from?.find((f) => f?.kind === 'asset');
    const a = ref && assetById.get(ref.c.assetId);
    if (kind !== 'audio' || a?.kind !== 'audio') return undefined;
    const start = startModel('audio');
    const m =
      start.audio === 'sfx'
        ? start
        : modelsFor('audio').find(
            (x) => x.audio === 'sfx' && !unavailable(x, capabilities),
          ) || start;
    return {
      model: m.id,
      ...settingsFor(m, {
        ...prefs[m.id],
        ...(a.duration_ms && m.durRange ? { dur: a.duration_ms / 1000 } : {}),
      }),
    };
  };
  /** Remembers that a `kind` node was made from reference node `ref`. */
  const rememberFrom = (ref, kind) => {
    if (ref?.kind !== 'asset') return;
    const from = visualKind(ref, info.get(ref.id));
    if (fromRefs[from] === kind) return;
    setFromRefs((p) => {
      const next = { ...p, [from]: kind };
      writePrefs(next, 'facet.fromRef');
      return next;
    });
  };
  // Measured node heights, so links attach to each node's vertical centre.
  // They stay once a node is no longer drawn (canvasCull.js).
  const [heights, setHeights] = useState({});
  const heightsRef = useRef(heights);
  heightsRef.current = heights;
  // New nodes placed on an estimated height, with where they were placed
  // from, until they're measured (see addNode).
  const settling = useRef(new Map());
  const [temp, setTemp] = useState(null);
  const [dropOn, setDropOn] = useState(null);
  const [dragging, setDragging] = useState('');
  const [fileDrop, setFileDrop] = useState(false);
  const [ltab, setLtab] = useState('chat');
  // The kind of file the Assets tab shows, or every kind.
  const [assetKind, setAssetKind] = useState(null);
  // The chat shown in the Chat tab and the big chat: null for the latest.
  const [chatId, setChatId] = useState(chatLink || null);
  // Something put in the chat's box to send (askChat): { id, text, mentions }.
  const [chatDraft, setChatDraft] = useState(null);
  // The node the big chat shows large over the canvas (ChatPreview.jsx).
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (chatLink == null) return;
    if (chatLink) setChatId(chatLink);
    setLtab('chat');
  }, [chatLink]);
  // Docking the chat (or undocking it) moves what was in view with the
  // room left for the canvas, rather than leaving it under the chat.
  const dockedPad = useRef(null);
  // The minimap shows by default, and stays hidden in this browser once it's
  // been hidden.
  const [mini, setMini] = useState(() => {
    try {
      return localStorage.getItem('facet.minimap') !== 'off';
    } catch {
      return true;
    }
  });
  const toggleMini = () => {
    try {
      localStorage.setItem('facet.minimap', mini ? 'off' : '');
    } catch {
      /* private mode: the choice isn't kept */
    }
    setMini(!mini);
  };
  const [renaming, setRenaming] = useState(null);
  // The Markdown document edited in place, and where it was opened:
  // { id, x, y, scroll } (DocEditor.jsx).
  const [docEditing, setDocEditing] = useState(null);
  // Its workspace's own fonts, for what's on it (workspaceFonts.js).
  useEffect(
    () => void loadWorkspaceFonts(canvas.workspace_id),
    [canvas.workspace_id],
  );
  useEffect(() => setDocEditing(null), [canvas.id]);
  // A document open full screen, as a Code node's Markdown opens, with the
  // inspector beside it: { id, plain, edit, at } (on Edit for an editor,
  // the caret `at` where it was double-clicked).
  const [docFull, setDocFull] = useState(null);
  useEffect(() => setDocFull(null), [canvas.id]);
  const [focusId, setFocusId] = useState(null);
  const [saving, setSaving] = useState(0);
  const [pending, setPending] = useState({});
  const [loaded, setLoaded] = useState(false);
  const drag = useRef(null),
    fitted = useRef(null),
    nudge = useRef(0);

  // Moving the canvas yourself stops following, unless it's only making
  // room for a panel (`keep`). When it last moved: its snapshot waits for
  // it to be still.
  const movedAt = useRef(0);
  const setView = useFresh((v, keep) => {
    viewRef.current = v;
    movedAt.current = performance.now();
    setViewState(v);
  }, []);
  // Which pages, models and videos run, weighed again once the view has
  // settled (liveBudget.js): panned, zoomed, a glide over, a node picked.
  useEffect(() => nudgeLive(), [view, anim, sels, active]);
  const glide = (ms = 540) => {
    setAnim(ms > 600 ? 'slow' : true);
    // A frame past its end, so the last step isn't a snap.
    setTimeout(() => setAnim(false), ms + 80);
  };

  /* ---------- persistence ---------- */
  const applyRow = useFresh((row) => {
    const m = new Map(rowsRef.current);
    const cur = m.get(row.id);
    if (cur && cur.version > row.version) return;
    if (row.deleted) m.delete(row.id);
    else m.set(row.id, row);
    touched.current[row.id] = performance.now();
    rowsRef.current = m;
    setRows(m);
  }, []);
  /** Reads the canvas's items, or takes `early` ones (canvasEarly.js). */
  const load = useFresh(
    async (early) => {
      const start = early?.at ?? performance.now();
      const data = unwrap(await (early?.rows || readItems(db, canvas.id)));
      const m = mergeItems(rowsRef.current, data, touched.current, start);
      rowsRef.current = m;
      setRows(m);
      setLoaded(true);
    },
    [canvas.id],
  );
  useEffect(() => {
    const early = takeEarly(canvas.id);
    load(early).catch(fail);
    const ch = db
      .channel('items:' + canvas.id)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'canvas_items',
          filter: `canvas_id=eq.${canvas.id}`,
        },
        (p) => (p.new?.id ? applyRow(p.new) : load().catch(fail)),
      )
      // Items read early may have missed a change made before these
      // updates began: read once more when they do.
      .subscribe((status) => {
        if (early && status === 'SUBSCRIBED') load().catch(fail);
      });
    const t = setInterval(() => load().catch(fail), 30000);
    return () => {
      db.removeChannel(ch);
      clearInterval(t);
    };
  }, [canvas.id, load, applyRow, fail]);
  const stage = useFresh((changes) => {
    for (const id in changes) {
      gen.current[id] = (gen.current[id] || 0) + 1;
      staged.current[id] = { ...staged.current[id], ...changes[id] };
    }
    setOverlay((o) => {
      const next = { ...o };
      for (const id in changes) next[id] = { ...o[id], ...changes[id] };
      return next;
    });
  }, []);
  /** Drops what's staged for item `id` and not saved (a drag let go where
      it changes nothing): it shows as saved again. */
  const unstage = useFresh((id) => {
    gen.current[id] = (gen.current[id] || 0) + 1;
    delete staged.current[id];
    setOverlay((o) => {
      if (!o[id]) return o;
      const next = { ...o };
      delete next[id];
      return next;
    });
  }, []);
  // An item as it stands with its unsaved changes; null once removed.
  const contentOf = (id) => {
    const row = rowsRef.current.get(id),
      s = staged.current[id];
    if (s?._gone || (!row && !s)) return null;
    return { ...row?.content, ...s };
  };
  // The library's files by id (assetById, below), for a file node made
  // now to start as its file is (madeNow).
  const filesRef = useRef(new Map());
  // The page shown when it isn't home, for what's made now to go on it.
  const sheetRef = useRef(null);
  /** Saves `fields` merged onto the newest row when the request is sent. Field merges
      retry once on a version conflict; an explicit `expected` version (prompt text) reports it,
      or with `moved` answers 'moved', having read what's there. `rebase` works
      the fields out again on what another tab or an agent saved first. */
  const save = useFresh(
    (
      id,
      fields,
      {
        remove = false,
        create = false,
        restore = false,
        expected,
        quiet,
        rebase,
        moved,
      } = {},
    ) => {
      // Made on the page shown, unless it's given one (canvasPages.js).
      if (
        create &&
        !remove &&
        !restore &&
        sheetRef.current &&
        fields &&
        fields.sheet === undefined &&
        fields.type !== 'edge' &&
        !isSheet(fields)
      )
        fields = { ...fields, sheet: sheetRef.current };
      // Part of an undoable step: note what the item held first.
      const step = recording.current;
      if (step && !step.items.has(id)) step.items.set(id, contentOf(id));
      stage({ [id]: remove ? { _gone: true } : fields });
      let token = gen.current[id];
      setSaving((s) => s + 1);
      let want = expected;
      const attempt = async () => {
        const row = rowsRef.current.get(id);
        if (!row && !create) return null; // removed elsewhere: nothing to update
        return unwrap(
          await db.rpc('save_canvas_item', {
            board: canvas.id,
            item: id,
            expected_version: want ?? row?.version ?? 0,
            payload: { ...row?.content, ...fields },
            remove,
          }),
        );
      };
      const run = async () => {
        try {
          let saved;
          for (let tries = 0; ; tries++) {
            try {
              saved = await attempt();
              break;
            } catch (e) {
              if (
                !/CONFLICT/.test(e.message) ||
                tries >= (rebase ? 3 : 1) ||
                (want != null && !rebase)
              )
                throw e;
              await load();
              // Worked out again on what was saved first elsewhere (a table's
              // change, made to its newest cells), so theirs stays too.
              if (rebase) {
                const again = await rebase(rowsRef.current.get(id)?.content);
                if (!again) throw e;
                fields = again;
                // (Still this save's own, to clear when it's done.)
                const mine = gen.current[id] === token;
                stage({ [id]: fields });
                if (mine) token = gen.current[id];
              }
              want = undefined;
            }
          }
          if (saved) applyRow(saved);
          return saved?.version || false;
        } catch (e) {
          const conflict = /CONFLICT/.test(e.message);
          // Someone saved first, and whoever asked will take it in.
          if (conflict && moved) {
            await load().catch(() => {});
            return 'moved';
          }
          if (!(conflict && quiet))
            toast(
              conflict
                ? 'Someone else changed this just now. Showing the latest version.'
                : e.message,
              { bad: true },
            );
          await load().catch(() => {});
          return false;
        } finally {
          setSaving((s) => s - 1);
          if (gen.current[id] === token) {
            delete staged.current[id];
            setOverlay((o) => {
              if (!o[id]) return o;
              const next = { ...o };
              delete next[id];
              return next;
            });
          }
        }
      };
      const p = (queue.current[id] || Promise.resolve()).then(run);
      queue.current[id] = p;
      return p;
    },
    [canvas.id, applyRow, load, toast, stage],
  );

  /* ---------- undo ---------- */
  // Each of the user's own edits is a step: what every item it saved held
  // before and after (null where it didn't exist). Undo and redo write one
  // side back through save, so collaborators see them like any edit. Runs
  // and other automatic saves aren't steps; see `record`.
  const recording = useRef(null),
    history = useRef({ undo: [], redo: [] }),
    // A removed item can't come back under its id, so undo returns it under
    // a new one; older steps and links follow it there.
    alias = useRef(new Map());
  const [steps, setSteps] = useState({ undo: 0, redo: 0 });
  useEffect(() => {
    history.current = { undo: [], redo: [] };
    alias.current.clear();
    setSteps({ undo: 0, redo: 0 });
  }, [canvas.id]);
  /** Runs one of the user's edits as an undoable step. Steps with the same
      `key` a few seconds apart (one field being typed in) become one. A
      gesture shown before it's saved (a drag) passes what its items held
      when it began, as `from`. */
  function record(fn, key, from) {
    if (recording.current) return fn();
    const step = { items: new Map(from) };
    recording.current = step;
    try {
      return fn();
    } finally {
      recording.current = null;
      const changes = [...step.items]
        .map(([id, before]) => ({ id, before, after: contentOf(id) }))
        .filter((c) =>
          c.before && c.after
            ? diffKeys(c.before, c.after).length
            : c.before !== c.after,
        );
      if (changes.length) keep(changes, key);
    }
  }
  function keep(changes, key) {
    const h = history.current,
      last = h.undo.at(-1),
      now = Date.now();
    if (key && last?.key === key && now - last.at < 5000) {
      for (const c of changes) {
        const was = last.changes.find((x) => x.id === c.id);
        if (was) was.after = c.after;
        else last.changes.push(c);
      }
      last.at = now;
    } else {
      h.undo.push({ changes, key, at: now });
      if (h.undo.length > 100) h.undo.shift();
    }
    h.redo = [];
    setSteps({ undo: h.undo.length, redo: 0 });
  }
  /** Undo (`back`) or redo the latest step. A field changed since, in another
      tab or by an agent, is left as it is now. */
  function travel(back) {
    const h = history.current;
    if (!(back ? h.undo : h.redo).length || !guard()) return;
    const step = (back ? h.undo : h.redo).pop();
    const at = (id) => {
      while (alias.current.has(id)) id = alias.current.get(id);
      return id;
    };
    const shown = [];
    let theirs = false;
    // Pages first, nodes before links and annotations, so each returns to
    // its page's and its nodes' new ids.
    const late = (c) =>
      isSheet(c) ? -1 : isLink(c) || c?.type === 'annotation' ? 1 : 0;
    const order = [...step.changes].sort(
      (a, b) => late(a.before || a.after) - late(b.before || b.after),
    );
    for (const c of order) {
      const want = back ? c.before : c.after,
        had = back ? c.after : c.before;
      const id = at(c.id),
        now = contentOf(id);
      if (!want) {
        if (now) save(id, {}, { remove: true });
      } else if (!now) {
        const nid = uid();
        alias.current.set(id, nid);
        const kept = isLink(want)
          ? { ...want, from: at(want.from), to: at(want.to) }
          : want.type === 'annotation' && want.node
            ? { ...want, node: at(want.node) }
            : isSheet(want)
              ? want
              : // It takes the deleted one's place: out of the Trash, its
                // files back in the Library (nodeTrash.js).
                { ...want, _revives: id };
        save(nid, want.sheet ? { ...kept, sheet: at(want.sheet) } : kept, {
          create: true,
          restore: true,
        });
        if (!late(want) && want.type !== 'section') shown.push(nid);
      } else {
        const keys = diffKeys(had, want);
        // A table's cells typed in elsewhere since stay as they are, the cells
        // this step changed taken back around them (table.js).
        const cells =
          keys.includes('text') &&
          isTableDoc(want) &&
          isTableDoc(now) &&
          !isLongDoc(now) &&
          !isLongDoc(want) &&
          now.text !== had?.text
            ? undoCells(had?.text, want.text, now.text)
            : null;
        const mine = (k) => cells != null && (k === 'text' || k === 'size');
        if (keys.some((k) => !mine(k) && !same(now[k], had?.[k])))
          theirs = true;
        else {
          // A long document taken back from a version of its file stays
          // there: it doesn't follow that one (longDocs.js newestVersion).
          const left =
            isLongDoc(want) && had?.textId && had.textId !== want.textId
              ? { declined: had.textId }
              : {};
          save(id, {
            ...Object.fromEntries(
              keys.map((k) => [
                k,
                k === 'sheet' && want[k] ? at(want[k]) : want[k],
              ]),
            ),
            ...left,
            ...(cells != null ? docFields(cells, null, now) : {}),
          });
          if (!late(want) && want.type !== 'section') shown.push(id);
        }
      }
    }
    (back ? h.redo : h.undo).push(step);
    setSteps({ undo: h.undo.length, redo: h.redo.length });
    // On the page it changed, as Figma goes there (canvasPages.js), read
    // with the pages it brought back.
    const live = liveContents(),
      livePages = pagesOf(live);
    const there = [...shown, ...order.map((c) => at(c.id))]
      .map((x) => pageOfItem(x, live.get(x), livePages, (y) => live.get(y)))
      .find((p) => p !== undefined);
    if (there !== undefined && there !== pageRef.current.sheet.id)
      goToSheet(there);
    select(shown);
    if (theirs)
      toast(
        'Part of this has changed since, so that part stays as it is now.',
        { quiet: true },
      );
  }

  /* ---------- derived graph ---------- */
  const { nodes, edges, sections, annotations, sheets, sheet, elsewhere } =
    useMemo(() => {
      const items = new Map();
      for (const [id, r] of rows)
        items.set(id, { c: r.content, version: r.version });
      for (const [id, o] of Object.entries(overlay)) {
        const cur = items.get(id);
        items.set(id, { c: { ...cur?.c, ...o }, version: cur?.version || 0 });
      }
      // Only the page shown (canvasPages.js); every item on a canvas of one.
      const contents = new Map([...items].map(([id, { c }]) => [id, c]));
      const sheets = pagesOf(contents),
        sheet = pageIn(sheets, pageWant);
      const here = sheet.id ? onPage(contents, sheets, sheet.id) : null;
      const nodes = [],
        edges = [],
        sections = [],
        annotations = [],
        // Nodes on other pages, by id, for what names them (a chat's links).
        elsewhere = new Map();
      for (const [id, { c, version }] of items) {
        if (c._gone || isSheet(c)) continue;
        if (here && !here.has(id)) {
          const kind = kindOf(c);
          if (NODE_W[kind])
            elsewhere.set(id, {
              id,
              kind,
              c,
              name:
                c.name ||
                (kind === 'text' ? 'Note' : KLABEL[kind] || 'Reference'),
            });
          continue;
        }
        if (c.type === 'edge') {
          edges.push({ id, from: c.from, to: c.to, c });
          continue;
        }
        // Annotations (CanvasAnnotations.jsx) are apart from the nodes too.
        if (c.type === 'annotation') {
          annotations.push({ id, version, c });
          continue;
        }
        if (c.type === 'section') {
          sections.push({
            id,
            version,
            kind: 'section',
            c,
            name: c.name || 'Section',
            x: c.x ?? 0,
            y: c.y ?? 0,
            w: Math.max(SECTION_MIN_W, c.w ?? SECTION_W),
            h: Math.max(SECTION_MIN_H, c.h ?? SECTION_H),
          });
          continue;
        }
        const kind = kindOf(c);
        if (!NODE_W[kind]) continue;
        nodes.push({
          id,
          version,
          kind,
          c,
          x: c.x ?? 0,
          y: c.y ?? 0,
          // Nodes saved narrower than their minimum show at the minimum.
          w: clamp(
            kind === 'doc' && isTableDoc(c)
              ? tableWidth(c)
              : (c.w ?? NODE_W[kind]),
            minWidth(kind, c),
            maxWidth(kind, c),
          ),
          // A drawing's board height, as someone resizes it too.
          ...(kind === 'draw'
            ? { bh: clamp(c.h ?? DRAW_H, DRAW_MIN_H, DRAW_MAX) }
            : {}),
          name:
            c.name || (kind === 'text' ? 'Note' : KLABEL[kind] || 'Reference'),
        });
      }
      nodes.sort((a, b) => (a.c.z || 0) - (b.c.z || 0));
      // The biggest drawn first, so one inside another shows over it.
      sections.sort((a, b) => b.w * b.h - a.w * a.h);
      const ids = new Set(nodes.map((n) => n.id));
      return {
        nodes,
        edges: edges.filter((e) => ids.has(e.from) && ids.has(e.to)),
        sections,
        annotations,
        sheets,
        sheet,
        elsewhere,
      };
    }, [rows, overlay, pageWant]);
  sheetRef.current = sheet.home ? null : sheet.id;
  const pageRef = useRef(null);
  pageRef.current = { sheet, sheets };
  /** The page item `id` is on (canvasPages.js), read as the canvas stands
      this moment; undefined when it's gone. */
  const sheetOfId = (id) =>
    pageOfItem(id, contentOf(id), pageRef.current.sheets, contentOf);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  // The sidebar only needs to refresh when the active target changes.
  const chatTarget = full || !editable || !active
    ? null
    : sels.length === 1
      ? byId.get(sels[0])
      : !sels.length && byId.size === 1
        ? byId.values().next().value
        : null;
  const chatNode = chatTarget?.id;
  const chatAsset = chatTarget?.c?.assetId;
  useEffect(() => {
    const chat = window.webkit?.messageHandlers?.filChat;
    if (!active || !chat) return;
    const timer = setTimeout(() => chat.postMessage({ action: 'target' }), 100);
    return () => clearTimeout(timer);
  }, [active, chatNode, chatAsset]);
  // The canvas's Markdown documents, a teleprompter's scripts
  // (video/Prompter.jsx): not calculators, pasted pages or JSON formats.
  useEffect(() => {
    setPrompterDocs(
      nodes
        .filter(
          (n) =>
            n.kind === 'doc' &&
            typeof n.c.text === 'string' &&
            n.c.text.trim() &&
            !isCalcDoc(n.c) &&
            !isTableDoc(n.c) &&
            !n.c.pageId &&
            !n.c.url &&
            !/^\s*[[{]/.test(n.c.text),
        )
        .map((n) => ({
          id: n.id,
          name: n.c.name || n.name || 'Document',
          text: docText(n.c),
        })),
    );
    // (A long one's whole text arriving shows too.)
  }, [nodes, textTick]);
  useEffect(() => () => setPrompterDocs([]), []);
  // A website's pages drawn together in one Website node, a tile each
  // (siteHosts.js). Each page stays a node of its own for everything else
  // (its file, runs, versions, links); `drawn` is what the canvas draws,
  // lays out and hit-tests, and an id aimed at a page drawn in a Website
  // node lands on that node (select, rectOf, focus, pins).
  const sites = useMemo(() => siteHosts(nodes, edges), [nodes, edges]);
  const drawn = useMemo(
    () =>
      sites.hostOf.size ? nodes.filter((n) => !sites.hostOf.has(n.id)) : nodes,
    [nodes, sites],
  );
  const sitesRef = useRef(sites);
  sitesRef.current = sites;
  // A page selected before the canvas knew it's drawn in a Website node
  // (Undo selects what it brings back at once): that node instead.
  useEffect(() => {
    if (sels.some((id) => sites.hostOf.has(id)))
      setSels((s) => [...new Set(s.map((id) => shownIn(sites.hostOf, id)))]);
  }, [sels, sites]);
  // Each page of a Website node names it (`host`), written once, quietly:
  // moving the node or a page never makes another page the node.
  useEffect(() => {
    if (!editable || !loaded) return;
    for (const [host, ids] of sites.pagesOf)
      for (const id of ids)
        if (id !== host && contentOf(id) && contentOf(id).host !== host)
          save(id, { host }, { quiet: true });
    // (save and contentOf read the canvas as it is.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites, editable, loaded]);
  const byIdRef = useRef(byId);
  byIdRef.current = byId;
  // Videos coming in from links and large uploads (videoImports.js).
  const imports = useVideoImports({
    save,
    nodeOf: (id) => byIdRef.current.get(id)?.c,
    videoImport,
    importVideo,
    toast,
  });
  /** The page or part shown in Website node `host`: the one picked, else
      home. */
  const pickOf = (host) => {
    const list = sites.pagesOf.get(host);
    if (!list) return host;
    return list.includes(sitePick[host]) ||
      sites.partsOf.get(host)?.includes(sitePick[host])
      ? sitePick[host]
      : list[0];
  };
  // Nodes by id as they're drawn: a page in a Website node is that node.
  const shownById = useFreshCalls(
    () => ({ get: (id) => byId.get(shownIn(sites.hostOf, id)) }),
    [byId, sites],
  );
  // Links as they're drawn: one to or from a page in a Website node is the
  // node's, once (system→About and system→Home are one link to the node).
  const drawnEdges = useMemo(() => {
    if (!sites.hostOf.size) return edges;
    const out = new Map();
    for (const e of edges) {
      const from = shownIn(sites.hostOf, e.from),
        to = shownIn(sites.hostOf, e.to);
      if (from === to) continue;
      const k = from + '>' + to,
        own = from === e.from && to === e.to;
      if (!out.has(k) || (own && out.get(k).from !== out.get(k).e.from))
        out.set(k, own ? { ...e, e } : { ...e, from, to, e });
    }
    return [...out.values()];
  }, [edges, sites]);
  const secById = useMemo(
    () => new Map(sections.map((s) => [s.id, s])),
    [sections],
  );
  const assetById = useMemo(
    () => new Map(assets.map((a) => [a.id, a])),
    [assets],
  );
  filesRef.current = assetById;
  /** A link to library file `id` this tab doesn't list (made after it
      opened: eye contact made again on a take), its row read and its path
      signed now, for a video edit's export and its editor: { url, row }, or
      null when there's no such file (video/freshLink.js). */
  const fileLinkNow = useFresh(
    (id) =>
      freshLink(id, {
        read: async (x) =>
          unwrap(await db.from('assets').select('*').eq('id', x).maybeSingle()),
        sign: (paths) => signPaths(paths, LINK_TTL),
      }),
    [],
  );
  // The document open full screen, as the file it shows (docFile), anew
  // with each version.
  const docShown = docFull ? byId.get(docFull.id) : null;
  // Links to long documents' texts to download (docUrl).
  const docUrls = useRef(new Map());
  // A long one once its whole text is read (docTexts.js).
  const docReady = !!docShown && docWholeReady(docShown.c);
  const docAsset = useMemo(
    () => docShown && docReady && docFile(docShown, docFull.plain),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      docShown?.id,
      docShown?.version,
      docShown?.c.text,
      docShown?.c.textId,
      docShown?.name,
      docFull?.plain,
      docReady,
    ],
  );
  useEffect(() => {
    if (!docShown || docReady) return;
    loadDocText(docShown.c, filesRef.current?.get(docShown.c.textId)).catch(
      (e) => {
        toast(e.message, { bad: true });
        setDocFull(null);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docShown?.id, docShown?.c.textId, docReady]);
  // Long documents' whole texts (docTexts.js), read once the canvas is in,
  // so the runs, reviews, flows and scripts they feed read all of them. One
  // that couldn't be read is tried again a minute later.
  const textFailed = useRef(new Map());
  useEffect(() => {
    if (!loaded) return;
    for (const n of nodes) {
      if (
        n.kind !== 'doc' ||
        docTextReady(n.c) ||
        Date.now() - (textFailed.current.get(n.c.textId) || 0) < 60e3
      )
        continue;
      const id = n.c.textId;
      // (One too long to edit: as much as a run reads.)
      loadDocText(n.c, assetById.get(id), { run: true }).catch(() =>
        textFailed.current.set(id, Date.now()),
      );
    }
  }, [nodes, loaded, assetById]);
  /* A drawing wired into a generation node or a prompt is sent as a
     picture of its board (draw/marks.js pictureSvg): the one its node keeps
     (`png`, made of the marks `pngOf` names) while that's still what it
     shows; else, drawn on since or never sent, a picture of it as it is
     stands in (`standIn`) until a run uploads it (sentDrawings). Every
     drawing's marks come from draw/useMarks.js. */
  const marks = useMarks({
    canvas,
    enabled: active,
    onError: (m) => toast(m, { bad: true }),
  });
  // Pictures uploaded here, by drawing ({ key, asset }), before the library
  // brings them back.
  const drawPngs = useRef(new Map());
  const [drawTick, setDrawTick] = useState(0);
  const standIns = useRef(new Map());
  // Those on their way, by drawing and key (drawingAsset).
  const drawUploads = useRef(new Map());
  /** The picture drawing `n` is sent as now, or null while it's empty. */
  const drawingFileOf = useFresh(
    (n) => {
      if (!n?.c.board) return null;
      const kept = n.c.png && assetById.get(n.c.png);
      const png = kept && !kept.archived ? kept : null;
      // Until its marks are read, the picture it keeps.
      if (!marks.ready) return png;
      const list = marks.marksOf(n.c.board);
      if (!list.length) return null;
      const { w, h } = boardSize(n);
      const key = drawingKey(list, w, h);
      const sent = drawPngs.current.get(n.id);
      if (png && n.c.pngOf === key) return png;
      if (sent?.key === key) return sent.asset;
      const id = `drawing:${n.id}:${key}`,
        name = drawingFileName(n.name, 'png');
      let s = standIns.current.get(n.id);
      if (s?.id !== id || s.name !== name) {
        const url = svgUrl(pictureSvg(list, { w, h }));
        s = {
          id,
          standIn: true,
          drawing: n.id,
          kind: 'image',
          name,
          mime_type: 'image/png',
          url,
          thumb: url,
        };
        standIns.current.set(n.id, s);
      }
      return s;
    },
    [assetById, marks.ready, marks.marksOf, drawTick],
  );
  // Each drawing wired into something, by node.
  const drawFiles = useMemo(() => {
    const out = new Map();
    const feeding = new Set(edges.map((e) => e.from));
    for (const n of nodes) {
      const f = n.kind === 'draw' && feeding.has(n.id) && drawingFileOf(n);
      if (f) out.set(n.id, f);
    }
    return out;
  }, [nodes, edges, drawingFileOf]);
  // Long video edits' clips (video/edit.js keptEdit), read from their own
  // files as the canvas shows their nodes: each read redraws what shows
  // them. A file that couldn't be read is tried again a few seconds on, a
  // few times; with another view showing, once the canvas shows.
  const [clipsTick, setClipsTick] = useState(0);
  const clipsFailed = useRef(new Map());
  const editsApi = useRef(videoEdits);
  editsApi.current = videoEdits;
  const shownNow = useRef(active);
  shownNow.current = active;
  const readClipsOf = (nodeId) => (file) =>
    editsApi.current('load', { nodeId, file }).then((r) => r.clips);
  useEffect(() => {
    if (!editsApi.current) return;
    for (const n of nodes) {
      const file = n.kind === 'movie' && clipsFileOf(n.c.timeline);
      if (
        !file ||
        getClips(file) ||
        !clipsTryNow(clipsFailed.current.get(file), active)
      )
        continue;
      fetchClips(file, readClipsOf(n.id)).then(
        () => setClipsTick((t) => t + 1),
        () => {
          const miss = clipsMiss(
            clipsFailed.current.get(file),
            shownNow.current,
          );
          clipsFailed.current.set(file, miss);
          // Tried again, or (the last time) the editor says so.
          if (!miss.away)
            setTimeout(
              () => setClipsTick((t) => t + 1),
              miss.n < CLIP_TRIES ? 3000 * miss.n : 0,
            );
        },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, clipsTick, active]);
  // Images uploaded to this workspace, newest first: quick answers when a plan
  // asks for something of your own.
  const recentUploads = useMemo(
    () =>
      assets
        .filter((a) => a.kind === 'image' && !a.archived && !a.prompt)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, 4),
    [assets],
  );
  // A run's outputs, and apart from them the image a 3D run was made from
  // when Claude had the reference redrawn first (prepared-N).
  const [outputs, preparedOf] = useMemo(() => {
    const m = new Map(),
      prepared = new Map();
    for (const a of assets) {
      if (a.archived) continue;
      const j = jobOf(a);
      if (/\/prepared-\d+$/.test(a.storage_path)) {
        prepared.set(j, a);
        continue;
      }
      if (!m.has(j)) m.set(j, []);
      m.get(j).push(a);
    }
    // Variants in the order the provider returned them (output-0, output-1…).
    for (const list of m.values())
      list.sort((a, b) => outputIndex(a) - outputIndex(b));
    return [m, prepared];
  }, [assets]);
  const jobById = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]);
  // (As it is now, for work that waits on runs arriving.)
  const jobsRef = useRef(jobById);
  jobsRef.current = jobById;
  // The file each version was saved from (docVersions the other way round).
  const savedFrom = useMemo(() => {
    const m = new Map();
    for (const [from, list] of docVersions || [])
      for (const v of list) m.set(v.id, from);
    return m;
  }, [docVersions]);
  /** The file that file `id` is a version of (saved from it, its run's
      source_asset), or null: a file made from another (a site's design
      system from its page) isn't one. */
  const madeFrom = (id) => {
    const a = assetById.get(id);
    const j = a && jobById.get(jobOf(a));
    if (j?.source_asset && !/^create:/.test(j.provider_request_id || ''))
      return j.source_asset;
    return savedFrom.get(id) || null;
  };
  const inputsOf = useFresh(
    (id) => edges.filter((e) => e.to === id).map((e) => byId.get(e.from)),
    [edges, byId],
  );
  // The output a generation node currently feeds downstream: the variant picked
  // on the node, or the first.
  // A node's gallery: the outputs of all its runs, newest run first.
  const galleryOf = useFresh(
    (n) =>
      shownRuns(n.c, (j) => !!outputs.get(j)?.length).flatMap(
        (j) => outputs.get(j) || [],
      ),
    [outputs],
  );
  const outputOf = useFresh(
    (n) => {
      const list = galleryOf(n);
      return list.find((a) => a.id === n.c.pick) || list[0] || null;
    },
    [galleryOf],
  );
  // Every file on the canvas, for the full view to step through: each
  // node's runs and variations as its gallery has them, or its own file,
  // node by node in reading order (rows top to bottom, each left to right).
  // `fileNode` gives each file's node, to set the nodes apart in the strip.
  const [canvasFiles, fileNode] = useMemo(() => {
    const rows = [];
    for (const n of nodes.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
      const row = rows.at(-1);
      // A node starting near its row's top is in that row.
      if (row && n.y - row[0].y < ROW_SPAN) row.push(n);
      else rows.push([n]);
    }
    const files = [],
      node = new Map();
    for (const n of rows.flatMap((r) => r.sort((a, b) => a.x - b.x))) {
      const gallery = OUTPUTS.includes(n.kind) ? galleryOf(n) : [];
      const own = gallery.length
        ? gallery
        : n.kind === 'movie'
          ? [n.c.out && assetById.get(n.c.out)]
          : n.kind === 'doc'
            ? [
                n.c.pageId && assetById.get(n.c.pageId),
                n.c.pdfId && assetById.get(n.c.pdfId),
              ]
            : [n.c.assetId && assetById.get(n.c.assetId)];
      for (const a of own) {
        if (!a || a.archived || node.has(a.id)) continue;
        node.set(a.id, n.id);
        files.push(a);
      }
    }
    return [files, node];
  }, [nodes, galleryOf, assetById]);
  // A file node whose page the agent is editing (agentJob, set when its run
  // started in the Design tab): it shows the edited page once the run
  // finishes, whether or not the Design tab is still open. A web page or
  // HTML document shows it as its page.
  const adopted = useRef(new Set());
  useEffect(() => {
    if (!editable) return;
    for (const n of nodes) {
      const jid = n.c.agentJob;
      if (!jid || adopted.current.has(jid)) continue;
      const j = jobById.get(jid);
      const out = outputs.get(jid)?.[0];
      if (j?.status === 'completed' && out) {
        adopted.current.add(jid);
        save(n.id, {
          ...(n.kind === 'doc' ? pageOn(n.c, out) : { assetId: out.id }),
          agentJob: null,
        });
      } else if (
        j &&
        ['failed', 'nsfw', 'canceled', 'unknown'].includes(j.status)
      ) {
        adopted.current.add(jid);
        save(n.id, { agentJob: null });
      }
    }
    // `save` is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, jobById, outputs, editable]);
  // The card on Home and the project's page shows a snapshot of the canvas,
  // drawn again a few seconds after what it shows changes (canvasThumb.js),
  // also while another view is open and runs finish; once the canvas has
  // been still for a couple of seconds, so drawing it never lands on a pan.
  useEffect(() => {
    if (!loaded || !editable || !snapshots) return;
    let t;
    const run = () => {
      if (performance.now() - movedAt.current < 2000)
        return void (t = setTimeout(run, 1000));
      const list = [...rowsRef.current.values()];
      const edited = list.reduce(
        (t, r) => (r.updated_at > t ? r.updated_at : t),
        canvas.created_at,
      );
      saveSnapshot(
        canvas.id,
        layout(firstPageRows(list), outputs, assetById, canvas.thumb_node),
        edited,
      );
    };
    t = setTimeout(run, 3000);
    return () => clearTimeout(t);
  }, [
    loaded,
    editable,
    snapshots,
    rows,
    outputs,
    assetById,
    canvas.id,
    canvas.created_at,
    canvas.thumb_node,
    saveSnapshot,
  ]);
  // The canvas's first generation names it (while it's still "Untitled
  // canvas") and becomes its cover in the sidebar; see server/covers.js.
  // Asked once per visit; the server runs it once per canvas.
  const coverAsked = useRef(false);
  useEffect(() => {
    if (coverAsked.current || !editable || canvas.cover) return;
    let first = null;
    for (const n of nodes)
      if (OUTPUTS.includes(n.kind))
        for (const j of jobsOf(n.c))
          for (const a of outputs.get(j) || [])
            if (a.prompt && (!first || a.created_at < first.created_at))
              first = a;
    if (!first) return;
    coverAsked.current = true;
    api('cover', {
      canvasId: canvas.id,
      assetId: first.id,
      ask: accountApprovals(user).help,
    }).catch(() => {});
  }, [nodes, outputs, editable, canvas.id, canvas.cover]);
  /** True when Tripo rigged `asset`'s lean version here (it came from a Rig,
      Animate or rigged generation run, or an earlier Rig or Animate run
      rigged it), so animating it can reuse that rig. Rigs of full-size
      models aren't reused (see tripoSource on the server). The server
      checks every run; this sees the recent ones, for the price shown. */
  const tripoRigged = useFresh(
    (asset) => {
      if (!asset) return false;
      const job = jobById.get(jobOf(asset));
      const st = parseChain(job?.provider_request_id);
      if (job?.status === 'completed' && st?.l && rigTaskOf(st)) return true;
      return jobs.some(
        (j) =>
          j.status === 'completed' &&
          j.usage?.source === asset.id &&
          j.usage?.rig &&
          j.usage.lean,
      );
    },
    [jobById, jobs],
  );
  /** True when Meshy rigged `asset` (it came from a Meshy Rig or Animate
      run, or one rigged it) and still keeps that rig, so animating it with
      Meshy reuses the rig. As above, the server checks every run. */
  const meshyRigged = useFresh(
    (asset) => {
      if (!asset) return false;
      const job = jobById.get(jobOf(asset));
      if (job?.status === 'completed' && meshyRigLive(job.usage)) return true;
      return jobs.some(
        (j) =>
          j.status === 'completed' &&
          j.usage?.source === asset.id &&
          meshyRigLive(j.usage),
      );
    },
    [jobById, jobs],
  );
  /** Whether `model` (Rig or Animate) already has a rig of `asset`. */
  const riggedFor = (model, asset) =>
    model?.provider === 'meshy' ? meshyRigged(asset) : tripoRigged(asset);
  // Auto needs Claude. Until capabilities load, prompts show Auto.
  const canPlan = capabilities ? !!capabilities.providers?.anthropic : true;
  /** Prompt `p`'s medium: Auto unless another was picked; Image when Claude
      can't plan here. Canvases opened from a gallery image once saved
      'asset' here: such a prompt makes what the node it feeds makes. */
  const mediumOf = (p) => {
    let m = p.c.medium || 'auto';
    if (m !== 'auto' && !OUTPUTS.includes(m))
      m =
        edges
          .filter((e) => e.from === p.id)
          .map((e) => byId.get(e.to)?.kind)
          .find((k) => OUTPUTS.includes(k)) || 'auto';
    return m === 'auto' && !canPlan ? 'image' : m;
  };
  /** The nodes wired into a prompt as its references: images, videos,
      documents and pages. They go wherever the prompt goes. */
  const attachedTo = useFresh(
    (x) =>
      x?.kind === 'text'
        ? [
            ...edges
              .filter((e) => e.to === x.id)
              .map((e) => byId.get(e.from))
              .filter(Boolean),
            ...(chatInputs.current.get(x.id) || []),
          ]
        : [],
    [edges, byId],
  );
  /** `list` and the references attached to any prompt in it. */
  const withAttached = useFresh(
    (list) => {
      const seen = new Set();
      return list
        .flatMap((x) => [x, ...attachedTo(x)])
        .filter((x) => x && !seen.has(x.id) && seen.add(x.id));
    },
    [attachedTo],
  );
  /** What a `kind` node can read from the nodes feeding it: documents, and
      the images, videos, 3D models and pages their files make. */
  const sortInputs = useFresh(
    (kind, inputs) => {
      // A Code node revises an HTML document's original page rather than
      // reading its extracted text.
      const pageOf = (x) => {
        const a = x.kind === 'doc' && x.c.pageId && assetById.get(x.c.pageId);
        return kind === 'code' && a && !a.archived ? a : null;
      };
      // A calculator feeds its lines with their answers.
      // A long document's whole text, once it's read (`partial` until then).
      const docs = inputs
        .filter((x) => x.kind === 'doc' && x.c.text && !pageOf(x))
        .map((x) => ({
          id: x.id,
          name: x.c.name || x.name,
          text: isCalcDoc(x.c)
            ? withAnswers(docText(x.c), {
                rates: calcRates(),
                home: HOME_CURRENCY,
              })
            : docText(x.c),
          ...(docTextReady(x.c) ? {} : { partial: true }),
        }));
      const images = [],
        videos = [],
        models = [],
        codes = [],
        sounds = [],
        // Every sound wired in, made or uploaded: what a talking photo says.
        audios = [],
        // Pages pasted from the web, which a run makes again from what they
        // show (server/pastedPages.js).
        pasted = [],
        seen = new Set();
      for (const x of inputs) {
        const a =
          x.kind === 'asset'
            ? assetById.get(x.c.assetId)
            : x.kind === 'draw'
              ? // A drawing, as the picture it's sent (drawFiles); one a
                // chat plan attaches before it's wired in (chatRows), the same.
                drawFiles.get(x.id) || drawingFileOf(x)
              : x.kind === 'doc'
                ? pageOf(x)
                : GEN.includes(x.kind)
                  ? // A 3D node may show a GLB uploaded in its place.
                    outputOf(x) ||
                    (x.kind === '3d' && x.c.assetId
                      ? assetById.get(x.c.assetId)
                      : null)
                  : null;
        // A file wired in twice (to a prompt and to its node) counts once.
        if (!a || a.archived || seen.has(a.id)) continue;
        seen.add(a.id);
        if (a.kind === 'image') images.push(a);
        if (a.kind === 'video') videos.push(a);
        if (a.kind === '3d') models.push(a);
        if (a.kind === 'code') codes.push(a);
        if (a.kind === 'code' && x.kind === 'doc' && x.c.url) pasted.push(a);
        if (a.kind === 'audio' && x.kind === 'asset') sounds.push(a);
        if (a.kind === 'audio') audios.push(a);
      }
      return { docs, images, videos, models, codes, sounds, audios, pasted };
    },
    [assetById, outputOf, drawFiles, drawingFileOf],
  );
  /** What a generation node would send: model, settings, prompt and
      references, including those attached to the prompts feeding it. */
  const planFor = useFresh(
    (kind, c, direct) => {
      void sizeTick; // re-plan once reference sizes are measured
      void textTick; // and once long documents' texts are read
      const model = modelsFor(kind).length ? modelFor(kind, c.model) : null;
      const max = model?.maxPrompt || 4000;
      // A 3D model takes one image: one wired straight in is the one, and
      // beats any attached to a prompt.
      let inputs =
        kind === '3d' && sortInputs(kind, direct).images.length
          ? direct
          : withAttached(direct);
      // What a prompt has attached goes to every node it makes, and each
      // leaves out the files its model can't take: an edit of a video on a
      // model that takes no reference videos is made again from what the
      // video was made from instead. Files wired straight in still count,
      // except into a skill, which reads them from the flow (flowOf).
      const skill = kind === 'code' && settingsFor(model, c).format === 'skill';
      // A calendar or task list reads the documents feeding it whole, apart
      // from its prompt (docsContext).
      const kept =
        kind === 'code' && PLAN_FORMATS.includes(settingsFor(model, c).format);
      // A page model sees a video as its storyboard, one of its images
      // (videoSheets.js).
      const asBoards = kind === 'code' && (model?.images || 0) > 0;
      if (model) {
        const wired = new Set(direct.map((x) => x?.id));
        inputs = inputs.filter((x) => {
          if ((wired.has(x.id) && !skill) || x.kind === 'text') return true;
          const f = sortInputs(kind, [x]);
          return !(
            (f.images.length && !model.images) ||
            (f.videos.length && !model.videos && !asBoards) ||
            (f.models.length && !model.models) ||
            (f.codes.length && !model.codes)
          );
        });
      }
      // A node Auto planned from a prompt has that prompt's text in its own.
      const source = inputs.find(
        (x) => x.kind === 'text' && x.id === c.planFrom,
      );
      const texts = inputs
        .filter((x) => x.kind === 'text' && x !== source)
        .map((x) => (x.c.text || '').trim())
        .filter(Boolean)
        .join(' · ');
      const sorted = sortInputs(kind, inputs);
      const { videos, models, pasted } = sorted;
      // A talking photo says the sound wired in (or attached to its
      // prompt); anywhere else a sound is there to compare with.
      const audios = model?.audios ? sorted.audios : [];
      const sounds = model?.audios ? [] : sorted.sounds;
      const images = sorted.images;
      // A Custom node gives the nodes it's wired into what it outputs
      // (fil.output), as a document, never its page, unless this run is an
      // edit of it.
      const gives = inputs.filter(
        (x) =>
          x?.id !== c.editOf &&
          GEN.includes(x?.kind) &&
          isCustomAsset(outputOf(x)),
      );
      const codes = gives.length
        ? sorted.codes.filter(
            (a) => !gives.some((x) => outputOf(x)?.id === a.id),
          )
        : sorted.codes;
      // A page made as another kind of file (a table page wired into
      // slides) is what this run makes its file from, written whole, not
      // the page it revises (pageIsMaterial).
      const material =
        kind === 'code' &&
        !!model &&
        inputs.some((x) => {
          const a = !gives.includes(x) && sortInputs(kind, [x]).codes[0];
          return (
            !!a &&
            pageIsMaterial(
              a.mime_type === SYSTEM_MIME
                ? 'system'
                : isDataAsset(a)
                  ? 'data'
                  : x.kind === 'code'
                    ? settingsFor(modelFor('code', x.c.model), x.c).format
                    : 'website',
              settingsFor(model, c).format,
            )
          );
        });
      const docs = gives.length
        ? [
            ...sorted.docs,
            ...gives
              .filter((x) => outputText(x.c.out))
              .map((x) => ({
                id: x.id,
                name: x.name,
                text: outputText(x.c.out),
              })),
          ]
        : sorted.docs;
      // A prompt the review rewrote covers the connected text it was written
      // from, until that text changes.
      const covered = !!texts && c.covers === texts;
      let base = [covered ? '' : texts, (c.prompt || '').trim()]
        .filter(Boolean)
        .join('. ');
      // "@Name" of an image or video wired in says which attached file it
      // is, in the order they're sent, for the review and the model alike.
      // A skill reads its flow's own.
      if (!skill)
        base = noteMentions(
          base,
          inputs.flatMap((x) => {
            if (x.kind === 'text') return [];
            const f = sortInputs(kind, [x]);
            const a = f.images[0] || f.videos[0];
            const k = a && (a.kind === 'image' ? images : videos).indexOf(a);
            return a && k >= 0
              ? [
                  {
                    name: mentionName(x.name),
                    note: `attached ${a.kind} ${k + 1}`,
                  },
                ]
              : [];
          }),
        );
      // What the user wrote, before the stand-ins below.
      const written = base;
      // An image alone is enough for a 3D model, an upscale or a cutout; the
      // upscaler reuses the image's own prompt as guidance, and a cutout keeps
      // it so the result is named and searchable like its source.
      if (!base && kind === '3d' && images.length) base = 'Image to 3D model';
      if (!base && imageTool(model) && images.length)
        base = (
          images[0].prompt ||
          (model.cutout ? 'Remove background' : 'Upscale ×2')
        ).slice(0, 1000);
      // Any run with a reference image can go without a prompt: it makes
      // something from the image (referencePrompt). Not a talking photo,
      // whose prompt is what the person says.
      if (!base && images.length && model && !model.avatar)
        base = referencePrompt(kind, settingsFor(model, c).format);
      // A sound it says is enough for a talking photo.
      if (!base && audios.length) base = model.audioPrompt || SOUND_PROMPT;
      // A skill's material is its flow: describing it is optional.
      if (!base && skill) base = referencePrompt(kind, 'skill');
      // A calendar's or a task list's is its documents.
      if (!base && kept && docs.length)
        base = referencePrompt(kind, settingsFor(model, c).format);
      // So is a template's: its details make the prompt (templatePrompt).
      const tpl = kind === 'image' && templateOf(c.template);
      if (!base && tpl) base = tpl.name;
      // The riggers use preset motions and Tripo's tools their settings, not
      // a prompt (but Retexture, which takes words).
      if (model?.post && !model.words)
        base = models.length ? postBase(model) : '';
      // Any other code run reads the documents feeding it whole, beside its
      // prompt, rather than as much of them as fits in the prompt (docsText).
      const read =
        kind === 'code' && !kept && !skill && docs.length
          ? docsText(docs, MAX_CONTEXT)
          : null;
      let issue = unavailable(model, capabilities) || null;
      // Only that what it's made from isn't made yet.
      let issueWaits = false;
      if (!issue && imageTool(model) && images.length !== 1) {
        issue = model.cutout
          ? 'Connect one image to remove its background.'
          : 'Connect one image to upscale.';
        issueWaits = !images.length;
      }
      // A talking photo needs the photo of the person who speaks.
      if (!issue && model?.avatar && images.length !== 1) {
        issue = images.length
          ? `${model.name} takes one photo of a person.`
          : 'Connect a photo of a person to make them talk.';
        issueWaits = !images.length;
      }
      if (!issue && model?.post && models.length !== 1) {
        issue =
          model.post === 'agent'
            ? direct.some((x) => x?.kind === '3d' && !outputOf(x))
              ? 'Waiting for the model wired into it. Generate that first.'
              : 'Connect one 3D model for the agent to change.'
            : modelTool(model)
              ? direct.some((x) => x?.kind === '3d' && !outputOf(x))
                ? 'Waiting for the model wired into it. Generate that first.'
                : `Connect one 3D model to ${model.label}.`
              : `Connect one 3D character to ${model.post}.`;
        issueWaits = !models.length;
      }
      if (model)
        for (const [list, most, noun] of [
          [
            asBoards ? [...images, ...videos] : images,
            model.images || 0,
            'reference images',
          ],
          [asBoards ? [] : videos, model.videos || 0, 'reference videos'],
          [models, model.models || 0, '3D models'],
          [codes, model.codes || 0, 'pages to revise'],
        ])
          if (list.length > most && !issue)
            issue = most
              ? `${model.name} takes up to ${most} ${noun}.`
              : `${model.name} can’t use ${noun}. Pick another model.`;
      // A sound wired straight into a model that doesn't say it (a talking
      // photo switched to another model), or more than it says.
      if (
        !issue &&
        model &&
        !model.audios &&
        modelsFor(kind).some((x) => x.audios) &&
        sortInputs(kind, direct.filter(Boolean)).audios.length
      )
        issue = `${model.name} can’t use sounds. Pick another model.`;
      if (!issue && model?.audios && audios.length > model.audios)
        issue = `${model.name} takes ${model.audios === 1 ? 'one sound' : `up to ${model.audios} sounds`}.`;
      // A sound still to be made is waited for, rather than the prompt read.
      if (
        !issue &&
        model?.audios &&
        !audios.length &&
        direct.some((x) => x?.kind === 'audio' && !outputOf(x))
      ) {
        issue = 'Waiting for the sound wired into it. Generate that first.';
        issueWaits = true;
      }
      if (!issue && base.length > max)
        issue = `${model.name} takes prompts up to ${max.toLocaleString()} characters.`;
      // Until someone picks a ratio for this node, it follows its reference.
      // The first image's size sets the node's ratio, and an upscale's price.
      let autoAr = null,
        size = null;
      if (((model?.ar && !c.arSet) || model?.upscale) && images[0]) {
        size = knownSize(images[0]);
        if (size && model.ar && !c.arSet)
          autoAr = nearestRatio(model.ar, size[0], size[1]);
        // Each reference is measured once; one that can't be read keeps the
        // node's own ratio, and an upscale its top price.
        else if (!size && !measured.current.has(images[0].id))
          toMeasure.current.set(images[0].id, images[0]);
      }
      const asked = kind === 'code' ? askedOf(c) : '';
      return {
        model,
        autoAr,
        settings: model
          ? {
              ...settingsFor(model, autoAr ? { ...c, ar: autoAr } : c),
              // Animating a model its provider rigged skips the rig, and
              // costs less.
              ...(model.post === 'animate'
                ? {
                    rigged: (model.provider === 'meshy'
                      ? meshyRigged
                      : tripoRigged)(models[0]),
                  }
                : {}),
              // Claude checks a reference image before Tripo models it,
              // also one a picture node wired in is still to make (a
              // split's, say), or it's priced as text to 3D.
              ...(model.provider === 'tripo' &&
              (images.length ||
                direct.some((x) => x?.kind === 'image' && !outputOf(x)))
                ? { planned: true }
                : {}),
              ...(model.upscale ? { size } : {}),
              // References and today's euro rate change some prices, and
              // voiceover is priced by the characters read.
              chars: base.length + (read?.length || 0) + asked.length,
              // A talking photo saying a sound, by the sound's length.
              ...(audios.length
                ? { soundSeconds: soundSecondsOf(audios[0]) }
                : {}),
              // Motion control, by the length of the video it copies.
              // A page pasted from the web goes as its outline and up to
              // PASTED_PICTURES pictures of it, written whole
              // (server/pastedPages.js).
              refs:
                images.length +
                (asBoards ? videos.length : 0) +
                Math.min(
                  pasted.length * PASTED_PICTURES,
                  Math.max(
                    0,
                    (model.images || 0) -
                      images.length -
                      (asBoards ? videos.length : 0),
                  ),
                ),
              // (A page model's are storyboards, counted as images.)
              refVideos: asBoards ? 0 : videos.length,
              // A page's run holds its input too, so pages it revises count.
              pageBytes: codes.reduce(
                (n, a) =>
                  n + (pasted.includes(a) ? PASTED_BYTES : a.size_bytes || 0),
                0,
              ),
              ...(material ? { material: true } : {}),
              eurUsd: capabilities?.eurUsd || undefined,
            }
          : null,
        texts,
        covered,
        planSource: source?.name || null,
        // Pages fed in that it matches rather than revises (c.match: a
        // film's scenes, a chat's planned pages).
        matches: kind === 'code' && !!c.match && codes.length > 0,
        docs,
        // What a calendar or task list reads beyond its prompt: today's
        // date and its documents, each with its node id.
        context: kept ? docsContext(docs, dayKey(), MAX_CONTEXT) : read,
        images,
        videos,
        models,
        codes,
        pasted,
        sounds,
        audios,
        issue,
        issueWaits,
        // What the person typed, when a review rewrote it into a page's
        // prompt (askedOf).
        asked,
        // The user's own prompt, without document notes or stand-ins, which
        // the review reads apart.
        written,
        voiceName:
          model?.audio === 'voice' || model?.voiceList
            ? voiceLabel(model, settingsFor(model, c).voice)
            : null,
        // Image, video, 3D and audio models get the prompt alone: Sonnet's
        // review reads the documents and writes what the run needs from
        // them into it. A page's model reads them itself, whole, in its
        // context (as a calendar or task list does); every other model
        // when there's no review, in its prompt.
        prompt: base
          ? composePrompt(
              base,
              !kept &&
                !read &&
                (kind === 'code' || !capabilities?.providers?.anthropic)
                ? docs
                : [],
              max,
            )
          : '',
        // What it was planned from, to plan it again once a long
        // document's whole text is read (withDocTexts).
        plannedFrom: direct,
      };
    },
    [
      assetById,
      outputOf,
      sortInputs,
      withAttached,
      capabilities,
      tripoRigged,
      meshyRigged,
      sizeTick,
      textTick,
    ],
  );
  // Reference images whose shape a node is waiting on, measured after render.
  useEffect(() => {
    const list = [...toMeasure.current.values()];
    toMeasure.current.clear();
    for (const a of list) measured.current.add(a.id);
    if (list.length)
      Promise.all(list.map((a) => measureSize(a).catch(() => null))).then(() =>
        setSizeTick((t) => t + 1),
      );
  });
  const info = useMemo(() => {
    const m = new Map();
    const ready = (kind) =>
      makersFor(kind).filter((x) => !unavailable(x, capabilities));
    // Why node `n`'s latest run (`job`) failed, in plain words, and the
    // closest model to try instead, priced as its Generate would be there
    // (server/runFailures.js; RunFailure.jsx shows them). A battle has its
    // own backups.
    const failureOf = (n, job, plan) => {
      let words = failureWords(job);
      if (!words) return null;
      // Seedance refused a real face: Settings › Your face, where it's there.
      if (words.face) words = { ...words, face: false, detail: words.plain };
      const from = modelOfEndpoint(job.model);
      const near =
        // Not an unconfirmed run: it may still finish.
        from && job.status !== 'unknown' && OFFERS_ANOTHER.includes(words.cause)
          ? closestModel(from, {
              cause: words.cause,
              settings: { ...plan.settings, mask: n.c.mask, pad: n.c.pad },
              refs: {
                images: plan.images?.length || 0,
                videos: plan.videos?.length || 0,
                models: plan.models?.length || 0,
                codes: plan.codes?.length || 0,
              },
              usable: (x) =>
                modelsFor(n.kind).includes(x) && !unavailable(x, capabilities),
            })
          : null;
      if (!near) return { ...words, instead: null };
      // The settings the failed run ran at win over the ones last picked
      // for that model, where it takes them (retryOn).
      const next = planFor(
        n.kind,
        {
          ...n.c,
          model: near.model.id,
          ...settingsFor(near.model, {
            ...prefs[near.model.id],
            ...n.c,
            ...plan.settings,
          }),
        },
        inputsOf(n.id),
      );
      return {
        ...words,
        instead: {
          model: near.model,
          cost: creditRange(next.model, next.settings),
        },
      };
    };
    // The site data wired into a node, as its page shows it: [{ id (the
    // data's node), asset }].
    const dataFeeds = (id) => {
      const out = [];
      for (const x of inputsOf(id)) {
        const a =
          x?.kind === 'asset'
            ? assetById.get(x.c.assetId)
            : x?.kind === 'code'
              ? outputOf(x)
              : null;
        if (a && !a.archived && isDataAsset(a))
          out.push({ id: x.id, asset: a });
      }
      return out;
    };
    // What a table, calculator or document (shown with `i`) is
    // filled from, as a generation node shows its inputs (FillBar): the
    // files and documents wired in, and the prompts' words.
    const fillOf = (n, i) => {
      if (!fillKindOf(n, i)) return {};
      const fed = withAttached(inputsOf(n.id).filter(Boolean));
      if (!fed.length) return {};
      const texts = fed
        .filter((x) => x.kind === 'text' && x.c.text?.trim())
        .map((x) => x.c.text.trim())
        .join(' · ');
      return { fill: { ...sortInputs('code', fed), texts } };
    };
    for (const n of nodes) {
      if (n.kind === 'asset') {
        const asset = assetById.get(n.c.assetId);
        m.set(n.id, {
          asset,
          tripoRigged: tripoRigged(asset),
          meshyRigged: meshyRigged(asset),
          dataFeeds: dataFeeds(n.id),
          // A recording's voice can be cleaned where Cleanvoice is set up
          // (server/cleanVoice.js).
          cleanable:
            !!recOf(n.c) &&
            !!capabilities?.generation &&
            !!capabilities?.providers?.cleanvoice,
          // Its take as recorded, for a clip of it (video/recNode.js takeAsClip).
          raw: n.c.rec?.raw ? assetById.get(n.c.rec.raw) : undefined,
        });
        continue;
      }
      if (n.kind === 'doc') {
        const page = n.c.pageId && assetById.get(n.c.pageId),
          pdf = n.c.pdfId && assetById.get(n.c.pdfId);
        const shown = {
          page: page && !page.archived ? page : null,
          pdf: pdf && !pdf.archived ? pdf : null,
        };
        m.set(n.id, { ...shown, ...fillOf(n, shown) });
        continue;
      }
      if (n.kind === 'movie') {
        const out = n.c.out && assetById.get(n.c.out);
        const movie = movieOf(n.c, assetById);
        m.set(n.id, {
          movie,
          out: out && !out.archived ? out : null,
        });
        continue;
      }
      if (!OUTPUTS.includes(n.kind)) {
        // A drawing: the picture of it what it feeds is sent (drawFiles).
        m.set(
          n.id,
          n.kind === 'draw'
            ? { sent: drawFiles.get(n.id) || null }
            : fillOf(n, {}),
        );
        continue;
      }
      const job = n.c.jobId && jobById.get(n.c.jobId);
      const outs = galleryOf(n);
      const upload = n.c.assetId && assetById.get(n.c.assetId);
      const failed = job && ['failed', 'nsfw', 'unknown'].includes(job.status);
      // The 3D agent as a step: where its run is (model3d/agentRuns.js). One
      // nobody took up in time reads as failed, so nothing waits on it for ever.
      const stepRun =
        n.kind === '3d' && n.c.model === AGENT_STEP_MODEL
          ? runsOn(n.c)[0] || null
          : null;
      const stepWaited = runExpired(stepRun);
      const stepFails =
        stepRun &&
        !outs.length &&
        (stepRun.state === 'failed' ||
          stepRun.state === 'stopped' ||
          stepWaited);
      const stepWhy = stepWaited
        ? 'It waited too long for a Fil tab. Generate asks again.'
        : stepRun?.state === 'stopped'
          ? 'It was stopped before it changed anything.'
          : stepRun?.state === 'failed'
            ? stepRun.error || 'The agent couldn’t finish.'
            : '';
      const status = pending[n.id]
        ? 'gen'
        : runGoing(stepRun) && !stepWaited
          ? 'gen'
          : jobsOf(n.c).some((j) => ACTIVE.includes(jobById.get(j)?.status))
            ? 'gen'
            : outs.length || (upload && !upload.archived)
              ? 'done'
              : failed || stepFails
                ? 'failed'
                : 'idle';
      const plan = planFor(n.kind, n.c, inputsOf(n.id));
      m.set(n.id, {
        ...plan,
        // Whether Generate plans first, unless this run was already
        // reviewed or chosen. A node with results adds without a plan.
        plans:
          status !== 'done' &&
          !prereviewed.current.has(n.id) &&
          approved.current.get(n.id) !== runKey(n.kind, plan) &&
          plansFirst(capabilities, n.kind, plan, n.c, verdicts),
        job,
        outs,
        upload: upload && !upload.archived ? upload : null,
        picked: outputOf(n),
        // An edit's marked copy of its zones, shown with its result.
        marked: (n.c.marked && assetById.get(n.c.marked)) || null,
        // What Tripo modelled, when Claude had the reference redrawn first.
        prepared: outputOf(n)
          ? preparedOf.get(jobOf(outputOf(n))) || null
          : null,
        tripoRigged: tripoRigged(
          outputOf(n) || (upload && !upload.archived ? upload : null),
        ),
        meshyRigged: meshyRigged(
          outputOf(n) || (upload && !upload.archived ? upload : null),
        ),
        // A failed latest run, when earlier results are still in the gallery.
        lastError:
          failed && outs.length
            ? job.error || jobLabel(job)
            : stepRun && outs.length && stepRun.state === 'failed'
              ? stepRun.error
              : null,
        // Why a step of the 3D agent has nothing to show.
        ...(stepFails ? { stepWhy } : {}),
        // Why it failed and what to try instead (failureOf).
        failure: failed ? failureOf(n, job, plan) : null,
        dataFeeds: n.kind === 'code' ? dataFeeds(n.id) : [],
        // A note on a finished run, such as a model that couldn't be rigged.
        note: job?.status === 'completed' ? job.error : null,
        status,
        // Sonnet 5.6's proposal for the next run, until one is chosen.
        review: reviews[n.id] || null,
        // What its rows can pick: the models that run here for this node
        // and for the images it makes first, and each one's last settings.
        reviewPicks: reviews[n.id]
          ? { models: ready(n.kind), images: ready('image'), prefs }
          : null,
        label: pending[n.id]
          ? typeof pending[n.id] === 'string'
            ? pending[n.id]
            : 'Submitting'
          : runGoing(stepRun)
            ? claimLive(stepRun, Date.now(), tabGone)
              ? 'Working'
              : stepRun.by === user?.id
                ? 'Waiting for a tab'
                : `Waiting for ${nameOf?.(stepRun.by)?.split(' ')[0] || 'their'}’s tab`
            : jobLabel(job),
        // The timer starts at the click while a run is planning or submitting.
        since: pending[n.id]
          ? pendingAt.current[n.id]
          : runGoing(stepRun)
            ? stepRun.at
            : jobsOf(n.c)
                .map((j) => jobById.get(j))
                .filter((j) => j && ACTIVE.includes(j.status))
                .map((j) => j.created_at)
                .sort()[0] || job?.created_at,
        // Jobs still running, for the pending tiles of a varied run.
        active: jobsOf(n.c).filter((j) =>
          ACTIVE.includes(jobById.get(j)?.status),
        ).length,
      });
    }
    // A page getting new pictures: which are still being made.
    for (const n of nodes) {
      if (n.kind !== 'code' || !(n.c.fills?.length || writing[n.id])) continue;
      const i = m.get(n.id);
      if (i)
        m.set(n.id, {
          ...i,
          filling: (n.c.fills || []).map((f) => f.index),
          writing: !!writing[n.id],
        });
    }
    // A node waiting on the nodes it's fed (an Auto page on its images): how
    // many aren't done yet, and whether one failed.
    for (const n of nodes) {
      const i = m.get(n.id);
      // A made step being made again (a run's redo) waits as one not made.
      if (!n.c.waitFor?.length || !(i?.status === 'idle')) continue;
      // A library image is there already.
      const left = n.c.waitFor.filter(
        (id) =>
          byId.has(id) &&
          byId.get(id).kind !== 'asset' &&
          m.get(id)?.status !== 'done',
      );
      if (left.length)
        m.set(n.id, {
          ...i,
          waiting: left.length,
          waitFailed:
            left.some((id) => m.get(id)?.status === 'failed') &&
            !left.some((id) => m.get(id)?.status === 'gen'),
          // A component waiting for the design system it's built on
          // (splitInto).
          waitSystem: left.every(
            (id) =>
              byId.get(id).kind === 'code' &&
              byId.get(id).c.format === 'system',
          ),
        });
    }
    // A prompt's Generate runs the idle node it already feeds (as quick()
    // does) or a new one with the remembered settings: what that costs.
    for (const n of nodes) {
      if (n.kind !== 'text') continue;
      const kind = mediumOf(n);
      // What is attached to the prompt, as the nodes it makes will read it.
      const attached = {
        ...sortInputs(kind === 'auto' ? 'image' : kind, inputsOf(n.id)),
        attached: inputsOf(n.id).length,
      };
      // Auto's cost is shown with its plan, before anything runs.
      if (kind === 'auto') {
        m.set(n.id, {
          ...attached,
          medium: kind,
          canPlan,
          planning: !!planning[n.id],
          quickCost: null,
        });
        continue;
      }
      const idle = edges
        .filter((e) => e.from === n.id)
        .map((e) => byId.get(e.to))
        .find(
          (t) =>
            t?.kind === kind &&
            t.c.planFrom !== n.id &&
            m.get(t.id)?.status === 'idle' &&
            !(kind === '3d' && m.get(t.id)?.upload),
        );
      const start = !idle && startWith(kind, n.c.text);
      const plan = idle
        ? m.get(idle.id)
        : start &&
          planFor(kind, { model: start.model.id, ...start.settings }, [n]);
      m.set(n.id, {
        ...attached,
        medium: kind,
        canPlan,
        // The node its Generate runs, when it feeds one waiting to, and
        // every node it goes into.
        runs: idle?.name || null,
        into: edges
          .filter((e) => e.from === n.id)
          .map((e) => byId.get(e.to)?.name)
          .filter(Boolean),
        quickCost: plan?.model ? creditsFor(plan.model, plan.settings) : null,
        // A page it starts holds the most it can cost: shown with the
        // least it's likely to cost (creditRange).
        quickLeast: plan?.model
          ? creditRange(plan.model, plan.settings).min
          : null,
      });
    }
    return m;
  }, [
    clipsTick,
    withAttached,
    canPlan,
    planning,
    nodes,
    edges,
    byId,
    capabilities,
    prefs,
    assetById,
    sortInputs,
    inputsOf,
    jobById,
    galleryOf,
    outputOf,
    preparedOf,
    pending,
    reviews,
    verdicts,
    planFor,
    tripoRigged,
    lastModels,
    drawFiles,
  ]);
  // The canvas's videos get their storyboards while it's open, each once: what
  // Claude sees of a video in the chat, in a page run and through Fil's MCP
  // server (videoSheets.js).
  const canvasVideos = useMemo(
    () => [
      ...new Map(
        nodes
          .map((n) => videoOf(info.get(n.id)))
          .filter(Boolean)
          .map((a) => [a.id, a]),
      ).values(),
    ],
    [nodes, info],
  );
  useVideoSheets({
    workspaceId,
    canvasId: canvas.id,
    videos: canvasVideos,
    on: !!editable,
  });
  // The runs behind the selected nodes' results, for the inspector's time
  // and cost: the workspace has its newest runs; older ones are read here.
  /** The nodes of the site code node `n` is part of (its design system,
      the pages it feeds and the data they read), or just `n`. */
  const siteNodesOf = (n) => {
    const isPart = (x, f) => x?.kind === 'code' && x.c.format === f;
    const sys = isPart(n, 'system')
      ? n
      : inputsOf(n.id).find((x) => isPart(x, 'system'));
    if (!sys) return [n];
    const pages = edges
      .map((e) => e.from === sys.id && byId.get(e.to))
      .filter(
        (x) => x?.kind === 'code' && !['system', 'data'].includes(x.c.format),
      );
    const data = pages.flatMap((p) =>
      inputsOf(p.id).filter((x) => isPart(x, 'data')),
    );
    return [
      ...new Map([sys, ...pages, ...data, n].map((x) => [x.id, x])).values(),
    ];
  };
  // The selected code nodes' sites, whose every run counts in what they cost.
  const costNodes = sels
    .map((id) => byId.get(id))
    .filter((n) => n?.kind === 'code')
    .flatMap(siteNodesOf);
  const runOf = useRuns(
    [
      ...new Set([
        ...sels
          .map((id) => byId.get(id))
          .filter((n) => n && OUTPUTS.includes(n.kind))
          .map((n) => outputOf(n))
          .filter(Boolean)
          .map(jobOf),
        ...costNodes.flatMap((n) => jobsOf(n.c)),
      ]),
    ],
    jobById,
  );
  /** What code node `id` has cost in all, every run it was made with (a page or
      a React app however many times it was made or edited): { credits, runs };
      and, for a page of a site, the whole site's, its pages, design system and
      data: site { credits, pages }, in cents. Null before anything cost. */
  const costOf = (id) => {
    const n = byId.get(id);
    if (n?.kind !== 'code') return null;
    const paid = (x) =>
      jobsOf(x.c)
        .map(runOf)
        .filter(
          (j) => ['completed', 'failed'].includes(j?.status) && j.credits > 0,
        );
    const own = paid(n);
    if (!own.length) return null;
    const all = siteNodesOf(n);
    const pages = all.filter((x) => !['system', 'data'].includes(x.c.format));
    const site = all.length > 1 ? all.flatMap(paid) : null;
    return {
      credits: own.reduce((t, j) => t + j.credits, 0),
      runs: own.length,
      site:
        site && pages.length > 1
          ? {
              credits: site.reduce((t, j) => t + j.credits, 0),
              pages: pages.length,
            }
          : null,
    };
  };

  /* A long document follows its file (longDocs.js newestVersion): a
     version saved outside the canvas, as in the Library's full view, is
     the one the Library lists, so it's saved on the node, quietly and not
     as a step to undo, its text read first. Every node naming the file
     follows, a copy too. Not while it's open full screen here, or a change to
     it is on its way; one that couldn't be read is tried again a minute
     later. */
  const adopting = useRef(new Map());
  const docOpen = useRef(null);
  docOpen.current = docFull?.id ?? null;
  useEffect(() => {
    if (!loaded || !editable || !docVersions?.size) return;
    for (const n of nodes) {
      if (
        n.kind !== 'doc' ||
        !isLongDoc(n.c) ||
        docOpen.current === n.id ||
        staged.current[n.id]
      )
        continue;
      const v = newestVersion(n.c, (id) => docVersions.get(id));
      const tried = v && adopting.current.get(n.id);
      if (
        !v ||
        (tried?.id === v.id && (tried.busy || Date.now() - tried.at < 60e3))
      )
        continue;
      adopting.current.set(n.id, { id: v.id, busy: true });
      const from = n.c.textId;
      const failed = () =>
        adopting.current.set(n.id, { id: v.id, at: Date.now() });
      loadDocText(
        { ...n.c, textId: v.id, size: v.size ?? n.c.size },
        assetById.get(v.id),
      )
        .then((text) => {
          const now = contentOf(n.id);
          // Changed meanwhile, or opened to edit: left as it is.
          if (
            !now ||
            now.textId !== from ||
            docOpen.current === n.id ||
            staged.current[n.id]
          )
            return true;
          return save(n.id, docFields(text, v.id, now), { quiet: true });
        })
        .then((ok) => (ok ? adopting.current.delete(n.id) : failed()), failed);
    }
    // (contentOf and save read the canvas as it is.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, editable, nodes, docVersions, docFull?.id]);

  /* ---------- drawings ---------- */
  // Every drawing's marks (draw/useMarks.js), and the drawing open for
  // drawing here.
  const drawActive = useDraw((s) => s.active);
  const drawNode = (drawActive && editable && byId.get(drawActive)) || null;
  const drawCtx = useFreshCalls(
    () => ({
      marksOf: marks.marksOf,
      change: marks.change,
      travel: marks.travel,
      editable,
      k: view.k,
      panning: tool === 'hand' || space,
      toast: (m) => toast(m, { quiet: true }),
      download: (n, list, kind) =>
        downloadDrawing({
          name: n.name,
          ...boardSize(n),
          list: list.map((m) => ({ id: m.id, z: m.z, d: m.d })),
          kind,
        }).catch(() =>
          toast('The drawing couldn’t be saved as a picture.', { bad: true }),
        ),
    }),
    [
      marks.marksOf,
      marks.change,
      marks.travel,
      editable,
      view.k,
      tool,
      space,
      toast,
    ],
  );
  // The drawing open here closes when it goes, when something else is
  // picked, or when this canvas can't be edited or isn't shown.
  useEffect(() => {
    if (
      drawActive &&
      (!byId.get(drawActive) ||
        !editable ||
        !active ||
        (sels.length && !sels.includes(drawActive)))
    )
      openDrawing(null);
  }, [drawActive, byId, editable, active, sels]);
  useEffect(() => () => openDrawing(null), [canvas.id]);
  // A drawing copied here (a duplicated node or canvas) takes a copy of its
  // marks once it's saved: the same copy whoever's here makes it.
  const forking = useRef(new Set());
  useEffect(() => {
    if (!editable || !marks.ready) return;
    for (const n of nodes) {
      if (
        n.kind !== 'draw' ||
        !n.c.board ||
        !rowsRef.current.has(n.id) ||
        forking.current.has(n.id)
      )
        continue;
      const src =
        n.c.src ||
        (n.c.home && n.c.home !== canvas.id
          ? { canvas: n.c.home, board: n.c.board }
          : null);
      if (!src) continue;
      forking.current.add(n.id);
      marks
        .fork(src.canvas, src.board, n.c.board)
        .then(() => save(n.id, { src: null, home: canvas.id }, { quiet: true }))
        .catch(() => {})
        .finally(() => forking.current.delete(n.id));
    }
    // (save reads the canvas as it is.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, editable, marks.ready, canvas.id]);
  useEffect(() => () => {}, []);

  /* ---------- layout ---------- */
  useLayoutEffect(() => {
    const el = paneRef.current;
    const size = () => {
      setW(el.clientWidth);
      setH(el.clientHeight);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    return () => ro.disconnect();
  }, []);
  const narrow = W > 0 && W < 760;
  // A phone's width: the tools keep their size and the rarer ones move
  // into + (More nodes).
  const tight = W > 0 && W < 520;
  // Its background, links and snapping, kept with it.
  const look = canvasLook(canvas);
  // The inspector opens on its own only for what Auto planned or a run made:
  // prompts, references, links and the empty canvas are all on the canvas
  // already. Its button still opens it for anything.
  const madeByAi = (n) =>
    GEN.includes(n?.kind) && (!!n.c.planFrom || jobsOf(n.c).length > 0);
  const shows =
    sels.length > 0 && !selEdge && sels.every((id) => madeByAi(byId.get(id)));
  // The left panel (chat, layers, assets, templates) opens when asked for:
  // a canvas opens on the canvas itself, at any width.
  const lo = docked || panels.left === true;
  // In the big chat the inspector opens only when asked for: the chat and
  // its preview say what the inspector would.
  const ro = hist
    ? true
    : narrow
      ? (panels.sheet === 'open' || (shows && !panels.sheet)) && !docked
      : docked
        ? panels.right === true && !preview
        : (panels.right ?? shows);
  // The big chat's column: 42% of the pane, from 380 to 600 px, or as wide
  // as it was dragged; on a narrow screen it covers the canvas.
  const dockMax = Math.max(DOCK_MIN, Math.min(DOCK_MAX, W - DOCK_ROOM));
  const dockW = Math.round(
    dockPick
      ? Math.min(dockMax, Math.max(DOCK_MIN, dockPick))
      : Math.min(600, Math.max(380, W * 0.42)),
  );
  /** Sets the big chat's width (null: its default), keeping what's in the
      middle of the canvas in the middle. */
  const sizeDock = (w, keep = true) => {
    const next =
      w == null
        ? Math.round(Math.min(600, Math.max(380, W * 0.42)))
        : Math.round(Math.min(dockMax, Math.max(DOCK_MIN, w)));
    if (next !== dockW) {
      const v = viewRef.current;
      setView({ ...v, tx: v.tx + (next - dockW) / 2 }, true);
    }
    setDockPick(w == null ? null : next);
    if (keep) writePrefs(w == null ? {} : { width: next }, 'fil.chat');
  };
  /** Drags the big chat's edge. */
  const dragDock = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const left = paneRef.current.getBoundingClientRect().left;
    const from = dockW;
    let last = dockW;
    document.documentElement.classList.add('lv-resizing');
    const move = (ev) => {
      const w = Math.round(
        Math.min(dockMax, Math.max(DOCK_MIN, ev.clientX - left)),
      );
      if (w === last) return;
      const v = viewRef.current;
      setView({ ...v, tx: v.tx + (w - last) / 2 }, true);
      setDockPick(w);
      last = w;
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      document.documentElement.classList.remove('lv-resizing');
      if (last !== from) writePrefs({ width: last }, 'fil.chat');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const padL = docked
      ? narrow
        ? 0
        : dockW
      : lo && !narrow
        ? ltab === 'chat'
          ? PAD_CHAT
          : PAD_L
        : 0,
    padR = ro && !narrow ? PAD_R : 0;
  const togglePanel = (side) =>
    setPanels((p) =>
      side === 'left'
        ? docked
          ? p
          : { ...p, left: !lo }
        : narrow
          ? { ...p, sheet: ro ? true : 'open' }
          : { ...p, right: !ro },
    );
  useEffect(() => {
    const was = dockedPad.current;
    dockedPad.current = { docked, padL };
    if (!was || was.docked === docked || !loaded) return;
    const v = viewRef.current;
    glide();
    setView({ ...v, tx: v.tx + (padL - was.padL) / 2 }, true);
  }, [docked, padL, loaded, setView]);

  // Each drawn node's element by id, read once per render of the canvas:
  // snapping a drag measures every node on every move, and a search of
  // the page for each was most of a drag's time on a big board.
  const nodeEls = useRef({ at: -1, map: null }),
    commits = useRef(0);
  useLayoutEffect(() => {
    commits.current++;
  });
  const nodeEl = useFresh((id) => {
    let c = nodeEls.current;
    if (c.at !== commits.current) {
      c = nodeEls.current = { at: commits.current, map: new Map() };
      for (const el of worldRef.current?.querySelectorAll('[data-node]') || [])
        if (!c.map.has(el.dataset.node)) c.map.set(el.dataset.node, el);
    }
    const el = c.map.get(id);
    // (Redrawn by the node itself since: found again.)
    return el && !el.isConnected
      ? worldRef.current?.querySelector(`[data-node="${id}"]`)
      : el;
  }, []);
  const rectOf = useFresh(
    (n0) => {
      // A page in a Website node is where the node is.
      const host = sitesRef.current.hostOf.get(n0.id);
      const n = (host && byIdRef.current.get(host)) || n0;
      const el = nodeEl(n.id);
      // A canvas not laid out (hidden) measures 0, and a node away from the
      // view isn't drawn (canvasCull.js): as it was last drawn, else the
      // estimate.
      return {
        x: n.x,
        y: n.y,
        w: n.w,
        h: el?.offsetHeight || heightsRef.current[n.id] || EST_H[n.kind],
      };
    },
    [nodeEl],
  );
  const fit = useFresh(
    (animate, only) => {
      const host = hostRef.current;
      const Wd = host?.clientWidth,
        Hd = host?.clientHeight;
      if (!Wd || !Hd) return false;
      // Annotations' cards too (their rects have heights, as sections').
      const list = only || [
        ...drawn,
        ...sections,
        ...annotations.map((a) => {
          const n = a.c.node && byId.get(a.c.node);
          return cardRect(cardAt(a.c, n && rectOf(n)));
        }),
      ];
      if (!list.length) {
        setView({
          k: 1,
          tx: padL + (Wd - padL - padR) / 2 - 150,
          ty: Hd / 2 - 140,
        });
        return true;
      }
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const n of list) {
        // Nodes, or rects of nodes not drawn yet.
        const r = 'h' in n ? n : rectOf(n);
        x0 = Math.min(x0, r.x);
        y0 = Math.min(y0, r.y - 24);
        x1 = Math.max(x1, r.x + r.w);
        y1 = Math.max(y1, r.y + r.h);
      }
      // A section's title above it keeps its size at any zoom: room for
      // it when a section is at the top.
      const titled = list.some(
        (n) => n.kind === 'section' && n.y - 24 <= y0 + 48,
      );
      const pad = {
        l: padL + (narrow ? 16 : 48),
        r: padR + (narrow ? 16 : 48),
        t: (narrow ? 64 : 56) + (titled ? 30 : 0),
        b: narrow ? 84 : 92,
      };
      let k = clamp(
        Math.min(
          (Wd - pad.l - pad.r) / (x1 - x0),
          (Hd - pad.t - pad.b) / (y1 - y0),
        ),
        0.25,
        1,
      );
      let tx = pad.l + (Wd - pad.l - pad.r - (x1 - x0) * k) / 2 - x0 * k,
        ty = pad.t + (Hd - pad.t - pad.b - (y1 - y0) * k) / 2 - y0 * k;
      const minK = narrow ? 0.6 : 0.8;
      if (!only && k < minK) {
        k = minK;
        tx = pad.l - x0 * k;
        ty = pad.t + 4 - y0 * k;
      }
      if (animate) glide();
      setView({ k, tx, ty });
      return true;
    },
    [drawn, sections, annotations, byId, padL, padR, narrow, rectOf, setView],
  );
  // The part of the canvas no panel covers, for where it was left
  // (canvasSpot.js).
  const spotBox = () => ({
    l: padL,
    r: padR,
    w: hostRef.current?.clientWidth || W,
    h: hostRef.current?.clientHeight || 0,
  });
  // Where this canvas was left in this browser, read as it opens (its
  // page's, canvasPages.js spotKey), and again as another page opens.
  const [openedAt] = useState(() =>
    spots.get(pageWant ? `${canvas.id}/${pageWant}` : canvas.id),
  );
  const leftAt = useRef(openedAt);
  /** Opens the canvas where it was left, when anything of it shows there:
      whether it did. */
  const restore = () => {
    const box = spotBox();
    if (!leftAt.current || !box.h) return false;
    const v = viewOf(leftAt.current, box);
    if (
      !anyInView(
        [
          ...drawn.map(rectOf),
          ...sections,
          ...annotations.map((a) => {
            const n = a.c.node && byId.get(a.c.node);
            return cardRect(cardAt(a.c, n && rectOf(n)));
          }),
        ],
        v,
        box,
      )
    )
      return false;
    setView(v);
    return true;
  };
  useEffect(() => {
    if (!active || !loaded || !W) return;
    // Opens where it was left (else fitted), and again while the width
    // settles: opening from Home narrows the sidebar over 0.35 s.
    const at = fitted.current;
    if (at && (at.w === W || performance.now() - at.t > 600)) return;
    const raf = requestAnimationFrame(() => {
      // Not over a node brought into view as the canvas opened, or over
      // someone being followed.
      if (fitted.current?.held) return;
      if (restore() || fit(false))
        fitted.current = { w: W, t: at ? at.t : performance.now() };
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, loaded, W, fit]);
  // Kept as it moves, once it's opened, and as the canvas or the tab
  // closes.
  const spotNow = useRef(null);
  const keepSpot = () =>
    spotNow.current &&
    spots.set(
      spotKey(canvas.id, pageRef.current.sheet.id, pageRef.current.sheets),
      spotNow.current,
    );
  useEffect(() => {
    if (!active || !loaded || !fitted.current) return;
    const box = spotBox();
    if (!box.h) return;
    spotNow.current = spotOf(viewRef.current, box);
    const t = setTimeout(keepSpot, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, active, loaded, padL, padR]);
  /* ---------- pages (canvasPages.js) ---------- */
  // The page being renamed in Layers, and what to do once a page asked
  // for shows: a node or a thread on it brought into view.
  const [sheetRename, setSheetRename] = useState(null);
  const sheetThen = useRef(null);
  /** Shows page `id` (one just made too), where it was left in this
      browser, else fitted; `held` keeps the view for what's about to be
      brought into view there, `then` ({ node } or { thread }) once it
      shows. What's picked here is let go. */
  function goToSheet(id, { held = false, then = null } = {}) {
    const { sheet: from, sheets: list } = pageRef.current;
    if (id === from.id) return;
    const to = list.find((p) => p.id === id);
    lastPages.set(canvas.id, to?.home ? null : id);
    leftAt.current = to ? spots.get(spotKey(canvas.id, id, list)) : null;
    fitted.current = held ? { w: W, t: 0, held: true } : null;
    sheetThen.current = then;
    setPageWant(id);
    setSels([]);
    setSecSel(null);
    setAnnSel(null);
    setSelEdge(null);
  }
  useEffect(() => {
    const then = sheetThen.current;
    sheetThen.current = null;
    if (then?.node) showItem(then.node);
    // showItem is recreated every render: the page is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet.id]);
  /** Picks node (or section) `id` and brings it into view, on whichever
      page it's on: whether it's on the canvas. */
  function showItem(id) {
    const there = sheetOfId(id);
    if (there === undefined) return false;
    if (there !== pageRef.current.sheet.id) {
      goToSheet(there, { held: true, then: { node: id } });
      return true;
    }
    const sec = secById.get(id);
    if (sec) {
      select([]);
      setSecSel(id);
      centerOn(sec);
      return true;
    }
    const n = shownById.get(id);
    if (!n) return false;
    select([n.id]);
    centerOn(rectOf(n));
    return true;
  }
  /** The canvas's items as they stand this moment, unsaved changes too:
      a Map of id → content. */
  const liveContents = () => {
    const out = new Map();
    for (const id of new Set([
      ...rowsRef.current.keys(),
      ...Object.keys(staged.current),
    ])) {
      const c = contentOf(id);
      if (c) out.set(id, c);
    }
    return out;
  };
  /** Adds a page after page `after` (the one shown) and opens it, its name
      ready to type over, as Figma does. */
  function addSheet(after = pageRef.current.sheet.id) {
    if (!guard()) return;
    const list = pageRef.current.sheets;
    const made = addPage(list, nextPageName(list), after, uid);
    record(() => made.forEach(([id, c]) => save(id, c, { create: true })));
    const id = made.at(-1)[0];
    goToSheet(id);
    setSheetRename(id);
    setPanels((p) => ({ ...p, left: true }));
    setLtab('layers');
  }
  /** Names page `id` `name`; the one page of a canvas without pages is
      saved then, as home. */
  function renameSheet(id, name) {
    const v = String(name || '')
      .trim()
      .slice(0, PAGE_NAME_MAX);
    const p = pageRef.current.sheets.find((x) => x.id === id);
    if (!p || !v || v === p.name || !guard()) return;
    record(() =>
      id
        ? save(id, { name: v })
        : save(
            uid(),
            { type: SHEET, name: v, rank: 0, home: true },
            { create: true },
          ),
    );
  }
  /** Moves page `id` to place `to` in the list (0 first). */
  function reorderSheet(id, to) {
    const moves = movePage(pageRef.current.sheets, id, to);
    if (!moves.length || !guard()) return;
    record(() => moves.forEach(([pid, rank]) => save(pid, { rank })));
  }
  /** A copy of page `id` after it, with everything on it (canvasClipboard.js
      pastedItems, where it was), opened; the one page of a canvas without
      pages is saved first, as home. */
  function copySheet(id) {
    if (!guard()) return;
    const list = pageRef.current.sheets;
    const p = list.find((x) => x.id === id);
    if (!p) return;
    const all = liveContents();
    const items = [...onPage(all, list, id)].map((x) => ({
      id: x,
      content: all.get(x),
    }));
    const made = addPage(list, copyName(list, p.name), id, uid);
    const to = made.at(-1)[0];
    const copies = pastedItems(
      { canvas: canvas.id, items },
      { newId: uid, canvas: canvas.id },
    );
    record(() => {
      made.forEach(([x, c]) => save(x, c, { create: true }));
      for (const it of copies)
        save(
          it.id,
          it.content.type === 'edge'
            ? it.content
            : { ...it.content, sheet: to },
          { create: true },
        );
    });
    goToSheet(to);
  }
  /** Deletes page `id` and everything on it, its nodes to the Trash, as
      one step to undo; asked first when it holds nodes. A canvas keeps
      one page at least. */
  async function deleteSheet(id) {
    const list = pageRef.current.sheets;
    const p = list.find((x) => x.id === id);
    if (!p || list.length < 2 || !guard()) return;
    const all = liveContents();
    const gone = onPage(all, list, id);
    const count = [...gone].filter((x) =>
      NODE_TYPES.includes(all.get(x)?.type),
    ).length;
    if (
      count &&
      !(await ask({
        title: `Delete “${p.name}”?`,
        text: `Its ${count === 1 ? 'node goes' : `${count} nodes go`} to the Trash with it. Undo brings the page back.`,
        confirm: 'Delete page',
        danger: true,
      }))
    )
      return;
    const i = list.indexOf(p);
    const next = list[i + 1] || list[i - 1];
    if (pageRef.current.sheet.id === id) goToSheet(next.id);
    record(() => {
      // Links from it to another page go too.
      for (const [x, c] of all)
        if (c.type === 'edge' && (gone.has(c.from) || gone.has(c.to)))
          gone.add(x);
      for (const x of gone) save(x, {}, { remove: true });
      save(id, {}, { remove: true });
      if (p.home) save(next.id, { home: true });
    });
    toast(`Deleted “${p.name}”`, { quiet: true });
  }
  /** Moves nodes `ids` and sections `secs` (with what they hold) to page
      `to` ('new': a new page), where they are, as Figma's Move to page; a
      Website node with its pages and parts. Links to what stays here are
      cut, a page showing only its own. */
  function moveToSheet(ids, to, secs = []) {
    if (!guard()) return;
    const list = pageRef.current.sheets;
    const made =
      to === 'new'
        ? addPage(list, nextPageName(list), list.at(-1).id, uid)
        : [];
    const target = made.length ? made.at(-1)[0] : to;
    const name = made.length
      ? made.at(-1)[1].name
      : list.find((p) => p.id === to)?.name;
    if (!target || target === pageRef.current.sheet.id) return;
    const moving = new Set();
    const add = (x) =>
      [
        ...(sitesRef.current.pagesOf.get(x) || [x]),
        ...(sitesRef.current.partsOf.get(x) || []),
      ].forEach((y) => moving.add(y));
    for (const sid of secs) {
      const sec = secById.get(sid);
      if (!sec) continue;
      moving.add(sid);
      for (const x of insideSection(sec))
        x.kind === 'section' ? moving.add(x.id) : add(x.id);
    }
    ids.forEach(add);
    // (Annotations on them follow them there: pageOfItem.)
    const all = liveContents();
    let cut = 0;
    record(() => {
      made.forEach(([x, c]) => save(x, c, { create: true }));
      for (const x of moving) save(x, { sheet: target });
      for (const [x, c] of all)
        if (c.type === 'edge' && moving.has(c.from) !== moving.has(c.to)) {
          save(x, {}, { remove: true });
          cut++;
        }
    });
    select([]);
    setSecSel(null);
    const count = [...moving].filter(
      (x) =>
        NODE_TYPES.includes(all.get(x)?.type) &&
        !sitesRef.current.hostOf.has(x),
    ).length;
    toast(
      `Moved ${count === 1 ? 'a node' : `${count} nodes`} to “${name}”${cut ? ` · ${cut === 1 ? 'a link' : `${cut} links`} to this page cut` : ''}`,
      { action: { label: 'Go to page', run: () => goToSheet(target) } },
    );
  }
  /** The Move to page items of a node's or section's menu: every other
      page, and a new one. */
  const moveSheetItems = () => [
    ...sheets
      .filter((p) => p.id !== sheet.id)
      .map((p) => ({ v: 'page:' + p.id, label: p.name, icon: 'file' })),
    { v: 'page:new', label: 'New page', icon: 'plus' },
  ];
  /** Copies the link to page `id`: the canvas open on it. */
  const copySheetLink = (id) =>
    navigator.clipboard
      .writeText(
        canvasUrl(location.origin, canvas.id, { screen: 'node', node: id }),
      )
      .then(
        () => toast('Link copied'),
        () => toast('The link couldn’t be copied.', { bad: true }),
      );
  /** A page's menu (its row's right-click or ⋯, the canvas name's pages). */
  function sheetMenu(id, at) {
    const p = sheets.find((x) => x.id === id);
    if (!p) return;
    openMenu(
      at,
      [
        { h: p.name },
        { v: 'rename', label: 'Rename', icon: 'type', disabled: !editable },
        {
          v: 'copy',
          label: 'Duplicate page',
          icon: 'dup',
          disabled: !editable,
        },
        { v: 'link', label: 'Copy link to page', icon: 'link', disabled: !id },
        { sep: 1 },
        {
          v: 'del',
          label: 'Delete page',
          icon: 'trash',
          danger: 1,
          disabled: !editable || sheets.length < 2,
        },
      ],
      (v) => {
        if (v === 'rename') {
          setPanels((x) => ({ ...x, left: true }));
          setLtab('layers');
          setSheetRename(id ?? 'home');
        }
        if (v === 'copy') copySheet(id);
        if (v === 'link') copySheetLink(id);
        if (v === 'del') deleteSheet(id);
      },
    );
  }
  /** Who else is on each page (by page id), for its row in Layers. */
  /** The pages, from the canvas's name while Layers is hidden: each to go
      to, and a new one. */
  function sheetsMenu(anchor) {
    openMenu(
      anchor,
      [
        { h: 'Pages' },
        ...sheets.map((p) => ({
          v: 'go:' + (p.id ?? ''),
          label: p.name,
          icon: 'file',
          on: p.id === sheet.id,
        })),
        ...(editable
          ? [{ sep: 1 }, { v: 'new', label: 'New page', icon: 'plus' }]
          : []),
      ],
      (v) => {
        if (v === 'new') addSheet();
        else if (v.startsWith('go:')) goToSheet(v.slice(3) || null);
      },
    );
  }
  useEffect(() => {
    addEventListener('pagehide', keepSpot);
    return () => {
      removeEventListener('pagehide', keepSpot);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toWorld = (cx, cy) => {
    const r = hostRef.current.getBoundingClientRect(),
      v = viewRef.current;
    return [(cx - r.left - v.tx) / v.k, (cy - r.top - v.ty) / v.k];
  };
  const zoomAt = useFresh(
    (cx, cy, f, animate) => {
      const r = hostRef.current.getBoundingClientRect(),
        v = viewRef.current;
      const px = cx - r.left,
        py = cy - r.top,
        k = clamp(v.k * f, 0.2, 3);
      if (animate) glide();
      setView({
        k,
        tx: px - ((px - v.tx) * k) / v.k,
        ty: py - ((py - v.ty) * k) / v.k,
      });
    },
    [setView],
  );
  const zoomCenter = (f) => {
    const r = hostRef.current.getBoundingClientRect();
    zoomAt(
      r.left + padL + (r.width - padL - padR) / 2,
      r.top + r.height / 2,
      f,
      true,
    );
  };
  useEffect(() => {
    const host = hostRef.current;
    // A scrolling area inside a node (a Markdown preview, a long prompt)
    // takes the wheel while it has room to scroll that way. They scroll
    // only up and down: a mostly sideways scroll always moves the canvas.
    const scrolls = (e) => {
      if (e.ctrlKey || e.metaKey) return false;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return false;
      for (let el = e.target; el && el !== host; el = el.parentElement) {
        if (el.scrollHeight <= el.clientHeight + 1) continue;
        const y = getComputedStyle(el).overflowY;
        if (y !== 'auto' && y !== 'scroll') continue;
        if (
          e.deltaY < 0
            ? el.scrollTop > 0
            : el.scrollTop + el.clientHeight < el.scrollHeight - 1
        )
          return true;
      }
      return false;
    };
    const wheel = (e) => {
      if (scrolls(e)) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey)
        zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
      else {
        const v = viewRef.current;
        setView({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY });
      }
    };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => host.removeEventListener('wheel', wheel);
  }, [zoomAt, setView]);
  // Two fingers pinch the canvas: it zooms and moves with them, the point
  // between them staying under them. The second finger ends what the first
  // began (a node it moved stays where it is), and until both are off, the
  // one left does nothing. Listened to before the canvas's own handlers, so
  // a node's controls never see the second finger.
  const endPress = useRef(null);
  endPress.current = () => onPointerUp(null);
  // A finger held still on a node opens its menu, as a right-click does
  // (canvasTouch.js holdsMenu): what it began ends without a tap, and the
  // menu opens beside the finger. False when there's no menu there.
  const holdMenu = useRef(null);
  holdMenu.current = (target, x, y) => {
    if (tool !== 'move' || drawState().active || !target.isConnected)
      return false;
    const nodeEl = target.closest('.node');
    if (!holdsMenu(target, !!nodeEl && sels.includes(nodeEl.dataset.node)))
      return false;
    onPointerUp(null);
    getSelection()?.removeAllRanges();
    onContextMenu({
      preventDefault() {},
      target,
      clientX: x,
      clientY: y,
      at: fingerAnchor(x, y),
    });
    return true;
  };
  useEffect(() => {
    const host = hostRef.current;
    const down = new Map();
    let pinch = null;
    // What the fingers slide under a still pointer isn't hovered, so a
    // pinch never plays or pauses a video (canvasTouch.js hoverStays).
    const hover = hoverStays(host);
    // The finger that may be held: where it landed, its timer, and whether
    // it opened a menu (then the click its lift may send is dropped, so it
    // can't land on a row of the menu, and the browser's own long-press
    // menu is never shown over it).
    const held = { id: null, x: 0, y: 0, target: null, timer: 0, fired: false };
    const letGo = () => {
      clearTimeout(held.timer);
      held.timer = 0;
      held.id = null;
    };
    const fire = () => {
      held.timer = 0;
      if (down.size !== 1 || pinch || !down.has(held.id)) return;
      held.fired = holdMenu.current(held.target, held.x, held.y);
      // Nor the hover a held finger leaves under the menu.
      if (held.fired) hover.hold();
    };
    const press = (e) => {
      if (e.pointerType !== 'touch') return;
      down.set(e.pointerId, [e.clientX, e.clientY]);
      if (down.size === 1) {
        // A new finger's clicks are its own.
        window.removeEventListener('click', swallow, true);
        letGo();
        held.fired = false;
        Object.assign(held, {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          target: e.target,
          timer: setTimeout(fire, HOLD_MS),
        });
      } else letGo();
      if (down.size < 2) return;
      e.stopPropagation();
      e.preventDefault();
      if (down.size > 2) return;
      endPress.current();
      hover.hold();
      pinch = pinchFrom(
        viewRef.current,
        [...down.values()],
        host.getBoundingClientRect(),
      );
      for (const id of down.keys())
        try {
          host.setPointerCapture(id);
        } catch {
          // A finger already off.
        }
    };
    const move = (e) => {
      if (!down.has(e.pointerId)) return;
      down.set(e.pointerId, [e.clientX, e.clientY]);
      // A finger moving the canvas or a node on it (a tap doesn't move).
      if (drag.current?.moved) hover.hold();
      if (
        held.timer &&
        e.pointerId === held.id &&
        Math.hypot(e.clientX - held.x, e.clientY - held.y) > HOLD_SLOP
      )
        letGo();
      // Once its menu is open, the held finger moves nothing.
      if (held.fired && e.pointerId === held.id) return e.stopPropagation();
      if (!pinch) return;
      e.stopPropagation();
      if (down.size < 2) return;
      setView(
        pinchView(pinch, [...down.values()], host.getBoundingClientRect()),
      );
    };
    const swallow = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const lift = (e) => {
      if (!down.delete(e.pointerId)) return;
      if (e.pointerId === held.id) {
        letGo();
        if (held.fired) {
          e.stopPropagation();
          window.addEventListener('click', swallow, {
            capture: true,
            once: true,
          });
          setTimeout(() => {
            window.removeEventListener('click', swallow, true);
            held.fired = false;
          }, 350);
        }
      }
      if (!pinch) return;
      e.stopPropagation();
      if (!down.size) pinch = null;
    };
    // The browser's own long press (Chrome on Android): ours opens the menu
    // then, if it hasn't yet, and the browser's is never shown.
    const longPress = (e) => {
      if (held.timer) {
        clearTimeout(held.timer);
        fire();
      }
      if (held.fired) swallow(e);
    };
    // While the canvas has the fingers, nothing under them scrolls: a
    // document or a chat in a node that isn't picked would take the drag
    // for itself and the canvas would stop. (And while a Browser node is
    // picked the canvas lets fingers scroll, for its page: workspace.css.)
    const hold = (e) => {
      if (e.cancelable && canvasHasTouch(drag.current, pinch))
        e.preventDefault();
    };
    // Safari's own pinch would zoom the whole page.
    const gesture = (e) => e.preventDefault();
    host.addEventListener('pointerdown', press, true);
    host.addEventListener('pointermove', move, true);
    host.addEventListener('pointerup', lift, true);
    host.addEventListener('pointercancel', lift, true);
    host.addEventListener('contextmenu', longPress, true);
    host.addEventListener('touchmove', hold, { passive: false });
    host.addEventListener('gesturestart', gesture);
    host.addEventListener('gesturechange', gesture);
    return () => {
      hover.stop();
      host.removeEventListener('pointerdown', press, true);
      host.removeEventListener('pointermove', move, true);
      host.removeEventListener('pointerup', lift, true);
      host.removeEventListener('pointercancel', lift, true);
      host.removeEventListener('contextmenu', longPress, true);
      window.removeEventListener('click', swallow, true);
      letGo();
      host.removeEventListener('touchmove', hold);
      host.removeEventListener('gesturestart', gesture);
      host.removeEventListener('gesturechange', gesture);
    };
  }, [setView]);

  /* ---------- editing ---------- */
  const select = (ids) => {
    // A page drawn in a Website node: the node, with that page picked.
    const picks = {};
    const shown = ids.map((id) => {
      const host = sitesRef.current.hostOf.get(id);
      if (host) picks[host] = id;
      return host ?? id;
    });
    if (Object.keys(picks).length) setSitePick((p) => ({ ...p, ...picks }));
    setSels([...new Set(shown)]);
    setSelEdge(null);
    setSecSel(null);
    setAnnSel(null);
    setPanels((p) => (p.sheet ? { ...p, sheet: false } : p));
  };
  /** What section `s` holds, which moves with it: the nodes whose middle
      is inside it, and the smaller sections wholly inside it (sectionHolds
      in server/canvasGraph.js). */
  const insideSection = (s) => {
    const inside = (x, y) =>
      x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
    return [
      ...drawn.filter((n) => {
        const r = rectOf(n);
        return inside(r.x + r.w / 2, r.y + r.h / 2);
      }),
      ...sections.filter(
        (o) =>
          o.id !== s.id &&
          o.w * o.h < s.w * s.h &&
          o.x >= s.x &&
          o.y >= s.y &&
          o.x + o.w <= s.x + s.w &&
          o.y + o.h <= s.y + s.h,
      ),
    ];
  };
  /** A new section (⇧S, the toolbar's Section): around the selected nodes
      (and the picked section), else 960 × 640 in the middle of the view;
      named straight away. */
  function addSection() {
    if (!guard()) return;
    const around = [
      ...sels
        .map((x) => byId.get(x))
        .filter(Boolean)
        .map(rectOf),
      ...(secSel && secById.get(secSel) ? [secById.get(secSel)] : []),
    ];
    let box;
    if (around.length) {
      const x =
          Math.floor(
            (Math.min(...around.map((r) => r.x)) - SECTION_PAD) / GRID,
          ) * GRID,
        y =
          Math.floor(
            (Math.min(...around.map((r) => r.y)) - SECTION_PAD - SECTION_HEAD) /
              GRID,
          ) * GRID;
      const right = Math.max(...around.map((r) => r.x + r.w)) + SECTION_PAD,
        bottom = Math.max(...around.map((r) => r.y + r.h)) + SECTION_PAD;
      box = {
        x,
        y,
        w: Math.max(SECTION_MIN_W, Math.ceil((right - x) / GRID) * GRID),
        h: Math.max(SECTION_MIN_H, Math.ceil((bottom - y) / GRID) * GRID),
      };
    } else {
      const host = hostRef.current,
        v = viewRef.current;
      const cx = (padL + (host.clientWidth - padL - padR) / 2 - v.tx) / v.k,
        cy = (host.clientHeight / 2 - v.ty) / v.k;
      box = {
        x: snapGrid(cx - SECTION_W / 2),
        y: snapGrid(cy - SECTION_H / 2),
        w: SECTION_W,
        h: SECTION_H,
      };
    }
    let i = sections.length + 1;
    while (sections.some((s) => s.name === `Section ${i}`)) i++;
    const id = uid();
    record(() => {
      save(
        id,
        { type: 'section', name: `Section ${i}`, ...box },
        { create: true },
      );
      for (const o of roomAbove(box)) save(o.id, { y: o.y, h: o.h });
    });
    select([]);
    setSecSel(id);
    setSecRename(id);
  }
  /** The sections around a new one at `box` that grow upward to keep their
      titles clear of its title, smallest first (roomAbove in
      server/canvasGraph.js). */
  const roomAbove = (box) => {
    const out = [];
    let inner = box;
    for (const o of sections
      .filter(
        (o) =>
          o.x <= box.x &&
          o.y <= box.y &&
          o.x + o.w >= box.x + box.w &&
          o.y + o.h >= box.y + box.h,
      )
      .sort((a, b) => a.w * a.h - b.w * b.h)) {
      const gap = inner.y - o.y;
      if (gap >= SECTION_HEAD) {
        inner = o;
        continue;
      }
      const by = Math.ceil((SECTION_HEAD - gap) / GRID) * GRID;
      inner = { id: o.id, x: o.x, y: o.y - by, w: o.w, h: o.h + by };
      out.push(inner);
    }
    return out;
  };
  /** A section's new name, from its title's field (null: left as it was). */
  function renameSection(id, name) {
    setSecRename(null);
    const s = secById.get(id),
      next = String(name ?? '')
        .trim()
        .slice(0, 80);
    if (!s || !next || next === s.name || !guard()) return;
    record(() => save(id, { name: next }));
  }
  /** Section `s`'s picture (a logo from the library) as an image's src,
      or null: then it shows its preset icon, else the Section icon. */
  const sectionLogo = (s) => {
    const a = s.c.logo && assetById.get(s.c.logo);
    return (a && !a.archived && (previewOf(a.id) || a.thumb || a.url)) || null;
  };
  /** Section `id`'s icon: a preset's name, or `logo`, a library picture
      (null for each: back to the Section icon), as one undo step. */
  function setSectionIcon(id, { icon = null, logo = null }) {
    setSecIcon(null);
    const s = secById.get(id);
    if (!s || !guard()) return;
    if ((s.c.icon || null) === icon && (s.c.logo || null) === logo) return;
    record(() => save(id, { icon, logo }));
  }
  /** Opens section `id`'s icon picker under its icon (or closes it). */
  function pickSectionIcon(id) {
    const el = hostRef.current?.querySelector(
      `[data-section="${id}"] [data-sicon]`,
    );
    if (!el || !editable) return;
    setSecIcon((o) =>
      o?.id === id
        ? null
        : { id, rect: el.getBoundingClientRect(), anchor: el },
    );
  }
  /** Removes section `id` alone: what it holds stays where it is. */
  function removeSection(id) {
    if (!secById.get(id) || !guard()) return;
    record(() => save(id, {}, { remove: true }));
    setSecSel(null);
  }
  const maxZ = () => Math.max(0, ...nodes.map((n) => n.c.z || 0));
  // Latest nodes plus spots handed out whose nodes aren't among them yet,
  // so async callbacks (uploads finishing, several files in one drop, the
  // Design tab's pictures starting together) never stack nodes.
  const latest = useRef(drawn);
  const placed = useRef([]);
  // Files being uploaded, each shown where its node will land (addFiles).
  const [arriving, setArriving] = useState([]);
  const arrivingRef = useRef([]);
  const setArrivals = (fn) => {
    arrivingRef.current = fn(arrivingRef.current);
    setArriving(arrivingRef.current);
  };
  useEffect(() => {
    latest.current = drawn;
    // A spot stays taken until a node is there: an earlier render's nodes
    // can land here after a spot is handed out but before its node shows.
    // One whose node never came is let go after a few seconds.
    if (!placed.current.length) return;
    const now = Date.now(),
      rects = drawn.map((n) => ({ x: n.x, y: n.y, w: n.w, h: EST_H[n.kind] }));
    placed.current = placed.current.filter(
      (p) => now - p.at < 5000 && clearOf(rects, p.x, p.y, p.w, p.h),
    );
  }, [drawn]);
  // A chat plan's Prompt node is on the canvas with its links: its nodes
  // are made from it, as Auto makes them (applyChat).
  useEffect(() => {
    if (!chatApply) return;
    const { pop, from, at } = chatApply;
    const ready =
      byId.has(pop.id) &&
      from.every((id) => edges.some((e) => e.from === id && e.to === pop.id));
    if (!ready && Date.now() - at < 15000) return;
    setChatApply(null);
    if (!ready)
      return toast('The plan’s prompt didn’t reach the canvas. Try again.', {
        bad: true,
      });
    const { choice, keep, go, refs } = chatApply;
    applyPlan(pop, choice, keep, go, refs, true);
  });
  // Every node's rectangle but `ignore`'s, and spots just handed out.
  // `moved` has nodes just moved right, by how far (id → dx), before
  // they're drawn there.
  const taken = (ignore, moved) => [
    ...latest.current
      .filter((n) => n.id !== ignore)
      .map((n) =>
        moved?.has(n.id)
          ? { ...rectOf(n), x: rectOf(n).x + moved.get(n.id) }
          : rectOf(n),
      ),
    ...placed.current,
    ...arrivingRef.current.map((f) => ({ ...f, h: EST_H.asset })),
  ];
  // The new node a pick from its "…" is taking the place of (inPlace).
  const swapping = useRef(null);
  /** A spot for a `w` × `h` node near (x, y), clear of every node and of
      spots just handed out (findSpot, canvasLayout.js). `ignore` is a node
      to look past: the one being placed again, else the one being
      replaced. */
  const freeSpot = (x, y, w, h, dir, ignore) => {
    const spot = findSpot(
      taken(ignore ?? swapping.current),
      x,
      y,
      w,
      h,
      dir,
      GRID,
    );
    placed.current.push({ x: spot[0], y: spot[1], w, h, at: Date.now() });
    return spot;
  };
  const centerOn = (r) => {
    const host = hostRef.current,
      v = viewRef.current;
    const Wd = host?.clientWidth,
      Hd = host?.clientHeight;
    if (!Wd || !Hd) return;
    const sx = r.x * v.k + v.tx,
      sy = r.y * v.k + v.ty;
    if (
      sx > padL + 20 &&
      sx + r.w * v.k < Wd - padR - 20 &&
      sy > 50 &&
      sy + r.h * v.k < Hd - 90
    )
      return;
    glide();
    setView({
      k: v.k,
      tx: padL + (Wd - padL - padR) / 2 - (r.x + r.w / 2) * v.k,
      ty: Hd / 2 - (r.y + r.h / 2) * v.k,
    });
  };
  const center = () => {
    const host = hostRef.current,
      v = viewRef.current;
    return [
      (padL + (host.clientWidth - padL - padR) / 2 - v.tx) / v.k,
      (host.clientHeight / 2 - v.ty) / v.k,
    ];
  };
  const autoName = (kind, base = KLABEL[kind]) => {
    let i = nodes.filter((n) => n.kind === kind).length + 1;
    while (nodes.some((n) => n.name === `${base} ${i}`)) i++;
    return `${base} ${i}`;
  };
  /** What a tool's result from node `src` is called: "Portrait A · cutout",
      with a number when there's one already. */
  const calledAfter = (src, what, asset) =>
    freeName(
      toolName(
        src?.name || src?.c?.name || asset?.name || asset?.prompt,
        what,
      ).slice(0, 56),
    );
  /** Name `base`, with a number if a node has it, or one of `taken` (names just
      handed out, which it joins). */
  const freeName = (base, taken = []) => {
    let name = base;
    for (
      let i = 2;
      nodes.some((n) => n.name === name) || taken.includes(name);
      i++
    )
      name = `${base} ${i}`;
    taken.push(name);
    return name;
  };
  const guard = () => {
    if (editable) return true;
    toast('Viewers can’t edit this canvas.', { bad: true });
    return false;
  };
  const midY = (n) => n.y + (heights[n.id] ?? EST_H[n.kind]) / 2;
  /** Snaps a dragged node's edges and centre to nearby nodes, else to the grid. */
  function snap(lead, x, y, moving) {
    const { w, h } = rectOf(lead),
      th = 6 / viewRef.current.k;
    const skip = new Set(moving.map((n) => n.id));
    let bx = null,
      by = null;
    const near = (best, v, ov, R) =>
      Math.abs(ov - v) <= th && (!best || Math.abs(ov - v) < Math.abs(best.d))
        ? { d: ov - v, at: ov, o: R }
        : best;
    for (const o of drawn) {
      if (skip.has(o.id)) continue;
      const R = rectOf(o);
      for (const v of [x, x + w / 2, x + w])
        for (const ov of [R.x, R.x + R.w / 2, R.x + R.w])
          bx = near(bx, v, ov, R);
      for (const v of [y, y + h / 2, y + h])
        for (const ov of [R.y, R.y + R.h / 2, R.y + R.h])
          by = near(by, v, ov, R);
    }
    // Lined up with a neighbour, or else on the grid when the canvas snaps.
    const grid = (v) => (look.snap ? snapGrid(v) : v);
    const nx = bx ? x + bx.d : grid(x),
      ny = by ? y + by.d : grid(y);
    const lines = [];
    if (bx)
      lines.push({
        x1: bx.at,
        y1: Math.min(ny, bx.o.y) - 16,
        x2: bx.at,
        y2: Math.max(ny + h, bx.o.y + bx.o.h) + 16,
      });
    if (by)
      lines.push({
        x1: Math.min(nx, by.o.x) - 16,
        y1: by.at,
        x2: Math.max(nx + w, by.o.x + by.o.w) + 16,
        y2: by.at,
      });
    return [Math.round(nx), Math.round(ny), lines];
  }
  /** New node content with the registry defaults for its medium, on the
      model its prompt `text` (what feeds it) starts it on. */
  const fresh = (kind, extra = {}, text) => {
    const start = modelsFor(kind).length ? startWith(kind, text, extra) : null;
    return {
      type: kind === 'text' ? 'note' : kind,
      name: autoName(kind),
      ...(kind === 'text' ? { text: '' } : { prompt: '' }),
      // New nodes start from the settings last picked for this model.
      ...(start ? { model: start.model.id, ...start.settings } : {}),
      w: NODE_W[kind],
      z: maxZ() + 1,
      ...extra,
    };
  };
  /** Node `x`'s file: a reference's, or what a run made. */
  const fileOfNode = (x) =>
    (x.kind === 'asset'
      ? assetById.get(x.c.assetId)
      : GEN.includes(x.kind)
        ? outputOf(x)
        : null) || null;
  /** Whether Claude can make a table, calculator, document or survey from
      node `x` (makeFrom): a prompt's or document's words, a picture, a page. */
  /** Whether node `x` holds or makes a 3D model, which what it can go
      through can be made from: a model on its own (not an FBX). */
  const isModelSource = (x) =>
    x?.kind === 'asset'
      ? assetById.get(x.c.assetId)?.kind === '3d'
      : x?.kind === '3d' && x.c.model !== 'tripo-fbx';
  const fillSource = (x) =>
    !!x &&
    (x.kind === 'text' ||
      x.kind === 'doc' ||
      x.kind === 'draw' ||
      ['image', 'code'].includes(fileOfNode(x)?.kind));
  const canFeed = (from, to) => {
    if (!from || !to || from.id === to.id) return false;
    // A table, calculator, document or survey takes what it's filled from.
    if (fillKindOf(to, info.get(to.id))) return fillSource(from);
    if (!(OUTPUTS.includes(to.kind) || to.kind === 'text')) return false;
    const k =
      from.kind === 'asset'
        ? assetById.get(from.c.assetId)?.kind
        : from.kind === 'draw'
          ? 'image'
          : from.kind;
    if (
      from.kind === 'asset' &&
      !['image', 'video', '3d', 'code', 'audio'].includes(k)
    )
      return false;
    // A prompt takes references (images, videos, documents and pages) that go
    // into whatever it makes. It never takes another prompt, and nothing
    // makes a 3D model's use of one from a prompt.
    if (to.kind === 'text')
      return from.kind !== 'text' && k !== '3d' && SOURCES.includes(from.kind);
    // Pages only feed pages and 3D models only feed 3D nodes (to be rigged).
    // A sound file sits wired into the audio node that makes its new
    // versions (or a prompt), to compare with: no model hears it, but a
    // talking photo, which says it (hearsSound). A Custom node feeds
    // anything that reads words, with what it gives (planFor).
    if (
      k === 'code' &&
      to.kind !== 'code' &&
      !(
        to.kind !== '3d' &&
        from.kind === 'code' &&
        isCustomAsset(outputOf(from))
      )
    )
      return false;
    if (k === '3d' && to.kind !== '3d') return false;
    if (k === 'audio' && to.kind !== 'audio' && !hearsSound(to)) return false;
    // An FBX is the end of a line: no model reads one.
    if (from.kind === '3d' && from.c.model === 'tripo-fbx') return false;
    // An audio node's sound feeds only a talking photo, which says it.
    return (
      SOURCES.includes(from.kind) || (from.kind === 'audio' && hearsSound(to))
    );
  };
  // True when `b` can already be reached from `a`, so a link b → a would loop.
  const reaches = (a, b) => {
    const seen = new Set(),
      stack = [a];
    while (stack.length) {
      const id = stack.pop();
      if (id === b) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      edges.filter((e) => e.from === id).forEach((e) => stack.push(e.to));
    }
    return false;
  };
  const bbox = (list) => {
    const R = list.map(rectOf);
    return {
      x: Math.min(...R.map((r) => r.x)),
      y: Math.min(...R.map((r) => r.y)),
      r: Math.max(...R.map((r) => r.x + r.w)),
      b: Math.max(...R.map((r) => r.y + r.h)),
    };
  };
  /** Adds a node at `at`, beside `sources` (all wired into it), or at the centre. */
  function addNode(kind, at, sources, extra, how) {
    // As one undoable step.
    return record(() => placeNode(kind, at, sources, extra, how));
  }
  // `quiet`: made from the full view, so the canvas behind it neither
  // selects, focuses nor moves to it (the Design tab keeps the keys).
  function placeNode(kind, at, sources, extra, { quiet, focus = true } = {}) {
    if (!guard()) return null;
    // A node made wider than its kind (a Kanban board) is placed as wide.
    const w = extra?.w || NODE_W[kind],
      h = EST_H[kind];
    // Like the prototype: a single selected source feeds the new node.
    const feeds = (
      sources || (!at && sels.length === 1 ? [byId.get(sels[0])] : [])
    ).filter(
      (x) => x && OUTPUTS.includes(kind) && canFeed(x, { id: '_', kind }),
    );
    let x, y, from;
    if (at) [x, y] = at;
    else if (feeds.length) {
      // Beside its sources, at their height: further right when that's taken.
      const B = bbox(feeds);
      from = [B.r + 72, B.y, 'right'];
    } else {
      const [cx, cy] = center();
      from = [cx - w / 2, cy - h / 2];
    }
    if (from) [x, y] = freeSpot(from[0], from[1], w, h, from[2]);
    const id = uid();
    const content = fresh(
      kind,
      {
        x: snapGrid(x),
        y: snapGrid(y),
        ...extra,
      },
      feeds.map((f) => f.c.text || '').join('\n'),
    );
    save(id, content, { create: true });
    // Placed on an estimate of its height: once it's measured, it moves if
    // it turns out to cover another node.
    if (from)
      settling.current.set(id, {
        x: from[0],
        y: from[1],
        dir: from[2],
        at: Date.now(),
      });
    for (const f of feeds)
      save(uid(), { type: 'edge', from: f.id, to: id }, { create: true });
    if (feeds.length && !sources)
      toast(`Added ${content.name}, fed by ${feeds[0].name}`, { quiet: true });
    if (quiet) return { id, content, feeds };
    select([id]);
    // A node made with its file (an empty board) has no prompt to type yet.
    if (focus) setFocusId(id);
    centerOn({ x: content.x, y: content.y, w, h });
    return { id, content, feeds };
  }
  // A new node that covers another once it's measured moves to the nearest
  // empty space, looked for from where it was placed from.
  useEffect(() => {
    for (const [id, f] of settling.current) {
      const h = heights[id];
      if (h == null) {
        if (Date.now() - f.at > 5000) settling.current.delete(id);
        continue;
      }
      settling.current.delete(id);
      const n = byId.get(id);
      if (!n || clearOf(taken(id), n.x, n.y, n.w, h)) continue;
      const [x, y] = freeSpot(f.x, f.y, n.w, h, f.dir, id);
      save(id, { x: snapGrid(x), y: snapGrid(y) });
      centerOn({ x, y, w: n.w, h });
    }
  }, [heights]);
  function addAsset(asset, at, exact, more) {
    // As one undoable step.
    return record(() => placeAsset(asset, at, exact, more));
  }
  /** A reference node for `asset`: at the pointer (`at`) unless that would
      cover another node, or in the middle; `exact` places it at `at`, where
      its upload has been showing. `more`: what else it keeps (a note). */
  function placeAsset(asset, at, exact, more) {
    if (!guard()) return;
    // A PDF goes on as a document showing it, once its text is read.
    if (asset.kind === 'pdf')
      return void readPdfAsset(asset).then((doc) =>
        addDoc({ ...doc, pdfId: asset.id }, at),
      );
    // Dropped files land at the pointer unless that would cover another node.
    let [x, y] = at || center();
    if (!exact)
      [x, y] = at
        ? freeSpot(x, y, 280, 260)
        : freeSpot(x - 140, y - 130, 280, 260);
    const id = uid();
    save(
      id,
      {
        type: 'asset',
        assetId: asset.id,
        name: (asset.name || 'Reference').slice(0, 60),
        ...more,
        x: snapGrid(x),
        y: snapGrid(y),
        w: NODE_W.asset,
        z: maxZ() + 1,
      },
      { create: true },
    );
    select([id]);
    if (!at) centerOn({ x, y, w: NODE_W.asset, h: EST_H.asset });
    return id;
  }
  function addDoc(doc, at) {
    // As one undoable step; a long one once its file is saved (keptDoc).
    if (!doc.cut && !isLongText(doc.text))
      return record(() => placeDoc(doc, at));
    return keptDoc(doc).then(
      (d) => record(() => placeDoc(d, at)),
      (e) => toast(e.message, { bad: true }),
    );
  }
  /** Document `doc` (readDoc's) as its node keeps it: a PDF only part of
      whose text was read says how much, and text past what a node holds
      is uploaded as its file first (longDocs.js), as large as a file may be.
      Throws why it couldn't be. */
  async function keptDoc(doc) {
    const { cut, ...d } = doc;
    if (cut) toast(cutWords(doc));
    if (!isLongText(d.text)) return d;
    const fields = await uploadDocText(d, d.text);
    // A page's or PDF's size stays its file's.
    return {
      ...d,
      ...fields,
      ...(d.pdfId || d.pageId || /pdf|html/i.test(d.mime || '')
        ? { size: d.size }
        : {}),
    };
  }
  /** Long `text` of document content `c` uploaded as a file of this
      workspace, as any file is: the fields its node then has. */
  async function uploadDocText(c, text) {
    const [asset] = await new Promise((done, failed) =>
      dropFiles([docUpload(c, text)], done, failed, { quiet: true, doc: true }),
    );
    if (!asset)
      throw new Error(
        `${c.name || 'The document'} couldn’t be kept. Try again.`,
      );
    keepDocText(asset.id, text);
    return docFields(text, asset.id, c);
  }
  function placeDoc({ ratio, ...doc }, at) {
    // A web page shows as the site, as wide as a page node; a PDF its first
    // page, 20 px narrower than the node, up to 420 px tall, with about 90 px
    // above and below.
    const w = doc.url ? NODE_W.code : NODE_W.doc,
      h =
        doc.pdfId && ratio
          ? 90 + Math.min(420, (w - 20) * ratio)
          : doc.url
            ? WEB_H
            : EST_H.doc;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const id = uid();
    save(
      id,
      {
        type: 'doc',
        ...doc,
        x: snapGrid(x),
        y: snapGrid(y),
        w,
        z: maxZ() + 1,
      },
      { create: true },
    );
    select([id]);
    if (!at) centerOn({ x, y, w, h });
    return id;
  }
  /** A new empty Markdown (`md`) or plain text document at `at` (by
      default the middle of the view), "Untitled.md", open to write in
      where it lands. Free. */
  function addBlankDoc(md, at) {
    if (!guard()) return null;
    const ext = md ? 'md' : 'txt';
    let name = `Untitled.${ext}`;
    for (let i = 2; nodes.some((n) => n.kind === 'doc' && n.name === name); i++)
      name = `Untitled ${i}.${ext}`;
    const id = record(() =>
      placeDoc(
        { name, mime: md ? 'text/markdown' : 'text/plain', size: 0, text: '' },
        at,
      ),
    );
    setDocEditing({ id });
    return id;
  }
  // The same versioned page and component nodes as a native Fil design.
  // Place the connected set only after every page has been prepared.
  async function importPenSite({name,system,inputs},at){
    if(!guard()||!createCode)throw Error('A writable canvas is required.');
    if(system&&new Blob([system]).size>400*1024)throw Error('The design system exceeds 400 KB.');
    if(inputs.some(f=>new Blob([f.text]).size>8*1024*1024))throw Error('A Pen page exceeds 8 MB. No pages were placed.');
    const files=[...(system?[{kind:'system',name,text:system}]:[]),...inputs.map(f=>({...f,kind:'page'}))];
    if(!files.length)return;
    const made=[];
    for(const f of files){
       const out=await createCode({kind:f.kind,reason:'import',name:f.name,text:f.text,note:'Imported from Pen'});
       if(!out?.job?.id||!out.asset?.id)throw Error('Not all Pen files could be saved. No partial layout was placed.');
       keepText(out.asset.id,f.text);
       made.push({...f,out});
    }
    if(!guard())throw Error('The canvas changed. Open the destination before importing.');
    const [cx,cy]=at||center();
    const [x,y]=freeSpot(cx-210,cy-170,Math.min(5,Math.max(1,inputs.length))*600+(system?550:0),Math.max(1,Math.ceil(inputs.length/5))*700);
    let systemId,first;
    record(()=>{
      for(const [i,f] of made.entries()){
        const sys=f.kind==='system', j=i-(system?1:0);
        const pos=sys?[x,y]:[x+(system?550:0)+(j%5)*600,y+Math.floor(j/5)*700];
        const node=placeNode('code',pos,[],{format:sys?'system':system?'site':'website',name:f.name,prompt:f.name,jobs:[f.out.job.id],jobId:f.out.job.id,w:420},{quiet:true});
        if(!node)throw Error('Could not place the Pen page.');
        if(sys){
          systemId=node.id;
          freshSystems.current.set(systemId,{asset:f.out.asset,text:f.text});
        }else{
          if(!first)first=node;
          if(systemId)save(uid(),{type:'edge',from:systemId,to:node.id},{create:true});
        }
      }
    });
    if(first){
      select([first.id]);
      centerOn({x:first.content.x,y:first.content.y,w:420,h:EST_H.code});
    }
  }
  /** Files dropped or picked: documents become text references, media is
      uploaded, and a design system's file (an exported zip, design tokens
      as JSON, CSS variables) becomes a design system node. */
  async function addFiles(files, at, { shown = false, more = null } = {}) {
    if (!guard()) return;
    if (files.some((f) => /\.pen$/i.test(f.name))) {
      const { penFiles } = await import('./penImport.js');
      const used = new Set(), expanded = [];
      for (const file of files) {
        if (!/\.pen$/i.test(file.name)) continue;
        try {
          expanded.push(
            ...(await penFiles(file, toast, {
              files,
              used,
              pictures: importPictures,
              create: (spec) => importPenSite(spec, at),
            })),
          );
        } catch (error) {
          toast(error.message, { bad: true });
        }
      }
      for(const file of files)
        if (!/\.(?:pen|glsl)$/i.test(file.name) && !used.has(file))
          expanded.push(file);
      if (!expanded.length) return;
      files = expanded;
    }
    // A photo storage won't keep as it is (an iPhone's HEIC or ProRAW DNG)
    // is drawn again first, so it arrives as the picture it will be
    // (photoFile.js), on the server when this browser can't draw it (a
    // HEIC in Chrome); one that can't be read anywhere says so.
    if (files.some(needsRedraw)) {
      const ready = [];
      const onServer = (f) => {
        toast(`Opening ${f.name}…`, { quiet: true });
        return photoOnServer(f, {
          store: db.storage.from('library'),
          ask: api,
          workspaceId: canvas.workspace_id,
        });
      };
      for (const f of files) {
        if (!needsRedraw(f)) ready.push(f);
        else
          await keepablePhoto(f, { onServer }).then(
            (p) => ready.push(p),
            (e) =>
              toast(e.message || `${f.name} couldn’t be read.`, { bad: true }),
          );
      }
      files = ready;
    }
    const rest = [],
      asData = [],
      lotties = [],
      rives = [];
    for (const f of files) {
      // A Lottie animation (a Lottie JSON or a .lottie) is a node of its
      // own, playing (lottieFile.js), kept as it came.
      const lottie = await lottieFileOf(f).catch((e) => {
        toast(e.message || `${f.name} couldn’t be read.`, { bad: true });
        return false;
      });
      if (lottie === false) continue;
      if (lottie) {
        lotties.push(lottie);
        continue;
      }
      // A Rive animation (.riv) too (riveFile.js).
      const rive = await riveFileOf(f).catch((e) => {
        toast(e.message || `${f.name} couldn’t be read.`, { bad: true });
        return false;
      });
      if (rive === false) continue;
      if (rive) {
        rives.push(rive);
        continue;
      }
      if (/\.(zip|json|css)$/i.test(f.name) && createCode) {
        const sys = await readSystemFile(
          f.name,
          /\.zip$/i.test(f.name)
            ? new Uint8Array(await f.arrayBuffer())
            : await f.text(),
        ).catch((e) =>
          /\.zip$/i.test(f.name) ? toast(e.message, { bad: true }) : null,
        );
        if (sys?.tokens?.length || sys?.components?.length) {
          await importSystem(sys, { at, note: `Imported from ${f.name}` });
          continue;
        }
        if (/\.zip$/i.test(f.name)) {
          if (sys) toast('That zip has no design system in it.', { bad: true });
          continue;
        }
      }
      // SQL is only ever data. JSON and CSV stay documents to read, and
      // can be the site's data instead, when they read as data.
      if (/\.sql$/i.test(f.name) && (await dataFile(f, at))) continue;
      if (/\.(json|csv)$/i.test(f.name) && createCode && (await readsAsData(f)))
        asData.push(f);
      rest.push(f);
    }
    if (asData.length)
      toast(
        asData.length === 1
          ? `Added ${asData[0].name} as a document.`
          : `Added ${asData.length} files as documents.`,
        {
          action: {
            label: 'Use as site data',
            run: async () => {
              for (const f of asData) await dataFile(f, at);
            },
          },
        },
      );
    files = rest;
    const docs = files.filter((f) => isDoc(f));
    let media = files.filter((f) => !isDoc(f));
    for (const f of docs) {
      // As large as any upload may be.
      const why = tooBig(f, undefined);
      if (why) {
        toast(why, { bad: true });
        continue;
      }
      const pdf = isPdf(f);
      // A document of the same name that has only its text (added before
      // pages and PDFs were kept) gets the file, rather than a second node.
      const twin =
        (isHtml(f) || pdf) &&
        nodes.find(
          (n) =>
            n.kind === 'doc' &&
            (n.c.name || n.name) === f.name &&
            !info.get(n.id)?.[pdf ? 'pdf' : 'page'],
        );
      if (twin) {
        const pages = pdf
          ? (await readDoc(f, undefined).catch(() => null))?.pages
          : null;
        dropFiles([f], (added) => {
          if (!added[0]) return;
          save(
            twin.id,
            pdf
              ? { pdfId: added[0].id, ...(pages ? { pages } : {}) }
              : { pageId: added[0].id },
          );
          select([twin.id]);
        });
        continue;
      }
      let doc;
      try {
        doc = await readDoc(f, undefined);
      } catch (e) {
        if (!(e.noText && pdf)) {
          toast(e.message, { bad: true });
          continue;
        }
        // A PDF without text (a scan, or slides saved as pictures) still
        // shows its pages; they can be added as pictures to use instead.
        doc = {
          name: f.name.slice(0, 120),
          mime: PDF_MIME,
          size: f.size,
          text: '',
          pages: e.pages,
          ratio: e.ratio,
        };
      }
      // An HTML file is also kept as a page, so the node can render it and
      // a Code node can revise the original; a PDF is kept to show its pages.
      if (isHtml(f))
        dropFiles([f], (added) =>
          addDoc({ ...doc, ...more, pageId: added[0]?.id }, at),
        );
      else if (pdf)
        dropFiles(
          [f],
          (added) => {
            addDoc({ ...doc, pdfId: added[0]?.id }, at);
            if (!doc.text)
              toast(`${f.name} has no text for prompts, only pictures.`, {
                action: {
                  label: 'Add pages as pictures',
                  run: () => addPdfPages(f, at),
                },
              });
          },
          // Kept as its text alone where it can't be kept whole.
          () => (doc.text ? addDoc(doc, at) : addPdfPages(f, at)),
        );
      else addDoc(doc, at);
    }
    // A video larger than an upload may be comes in as an import, its
    // upload shown on its node (videoImports.js).
    const large = importVideo
      ? media.filter(
          (f) =>
            /^video\/(mp4|quicktime|webm|x-m4v)$/.test(f.type) &&
            f.size > FILE_MAX,
        )
      : [];
    for (const f of large) {
      if (f.size > IMPORT_MAX) {
        toast(
          `${f.name} is ${sizeOf(f.size)}: a video brought in can be up to ${sizeOf(IMPORT_MAX)}.`,
          { bad: true },
        );
        continue;
      }
      placeImport(
        {
          from: 'file',
          title: f.name.replace(/\.(mp4|m4v|mov|webm)$/i, ''),
          total: f.size,
          got: 0,
          status: 'uploading',
          via: 'upload',
        },
        { at, more },
      ).then((id) => imports.begin(id, { file: f }));
    }
    if (large.length) media = media.filter((f) => !large.includes(f));
    if (media.length) receive(media, at, undefined, { shown, more });
    // Kept as their bytes (a library file of kind 'file' typed as a Lottie),
    // each showing at once as read here.
    if (lotties.length)
      receive(
        lotties.map((l) => l.file),
        at,
        undefined,
        {
          shown,
          more,
          raw: true,
          then: (_, rows) =>
            rows.forEach((a, i) => a && keepLottie(a.id, lotties[i].parsed)),
        },
      );
    if (rives.length)
      receive(
        rives.map((r) => r.file),
        at,
        undefined,
        {
          shown,
          more,
          raw: true,
          then: (_, rows) =>
            rows.forEach((a, i) => a && keepRive(a.id, rives[i].bytes)),
        },
      );
  }
  /** Folders dropped (folderImport.js): a React project becomes a React
      app, a folder with an index.html a website that runs as it is, their files
      kept for the page; another folder's files are added as files are. One at a
      time, each shown where its node lands as it uploads. */
  // Folders dropped this session, by their files' address: what each one left
  // out, still on the computer, so a page that asks for one of its files
  // (hostedShim's fil-missing) can have it added after all.
  const dropped = useRef(new Map());
  /** `paths` of a folder dropped at `base` that were left out, added to
      its hosted files (within a site's limits), its pages reloaded. */
  async function addLeftOut(base, paths) {
    const site = dropped.current.get(base);
    if (!site || !guard()) return;
    const files = paths.map((p) => site.left.get(p)).filter(Boolean);
    if (!files.length) return;
    // Within a site's size, page and files in all.
    const after =
      site.page +
      site.hosted.bytes +
      files.reduce((n, f) => n + f.file.size, 0);
    if (after > FILE_MAX)
      return toast(fileTooBig(site.name, after), { bad: true });
    try {
      site.hosted = await hostMore(db, {
        prefix: site.prefix,
        name: site.name,
        files,
        names: site.names,
        hosted: site.hosted,
      });
      for (const f of files) site.left.delete(f.path);
      hostedChanged(base);
      for (const frame of document.querySelectorAll('iframe'))
        frame.contentWindow?.postMessage({ type: 'fil-reload', base }, '*');
      toast(
        `Added ${files.length === 1 ? files[0].path : `${files.length} more files`} to ${site.name}.`,
      );
    } catch (e) {
      toast(e.message || String(e), { bad: true });
    }
  }
  const addLeftOutRef = useRef(addLeftOut);
  addLeftOutRef.current = addLeftOut;
  // A page of a folder dropped this session asking for files it left out:
  // offered once each, a moment after it asks (a page asks for several).
  useEffect(() => {
    const asked = new Map();
    let timer = 0;
    const offer = () => {
      for (const [base, paths] of asked) {
        const site = dropped.current.get(base);
        const want = [...paths].filter((p) => site?.left.has(p));
        if (!want.length) continue;
        toast(
          want.length === 1
            ? `${site.name} needs ${want[0]}, which was left out.`
            : `${site.name} needs ${want.length} files that were left out.`,
          {
            action: {
              label: want.length === 1 ? 'Add it' : 'Add them',
              run: () => addLeftOutRef.current(base, want),
            },
          },
        );
      }
      asked.clear();
    };
    const hear = (e) => {
      const d = e.data;
      if (!d || d.type !== 'fil-missing' || typeof d.url !== 'string') return;
      for (const [base, site] of dropped.current) {
        if (!d.url.startsWith(base)) continue;
        let path = d.url.slice(base.length);
        try {
          path = decodeURIComponent(path);
        } catch {}
        if (!site.left.has(path) || site.offered.has(path)) return;
        site.offered.add(path);
        (asked.get(base) || asked.set(base, new Set()).get(base)).add(path);
        clearTimeout(timer);
        timer = setTimeout(offer, 1200);
        return;
      }
    };
    window.addEventListener('message', hear);
    return () => {
      window.removeEventListener('message', hear);
      clearTimeout(timer);
    };
  }, [toast]);
  async function addFolders(entries, at) {
    for (const entry of entries) await addFolder(entry, at);
  }
  async function addFolder(entry, at) {
    if (!guard()) return;
    if (!createCode)
      return toast('Folders can’t be added here.', { bad: true });
    const w = NODE_W.code,
      h = EST_H.code;
    const [cx, cy] = at || center();
    const [x, y] = at
      ? freeSpot(cx, cy, w, h)
      : freeSpot(cx - w / 2, cy - h / 2, w, h);
    const held = {
      id: uid(),
      x: snapGrid(x),
      y: snapGrid(y),
      w,
      name: entry.name,
      size: 0,
      kind: 'code',
      folder: true,
      status: 'Reading',
    };
    setArrivals((list) => [...list, held]);
    const update = (o) =>
      setArrivals((list) =>
        list.map((f) => (f.id === held.id ? { ...f, ...o } : f)),
      );
    const leave = () =>
      setArrivals((list) => list.filter((f) => f.id !== held.id));
    let unhost = null;
    try {
      // (Dropped, a folder's entry; picked, its files already read.)
      const folder = entry.createReader
        ? await readFolder(entry, (n) =>
            update({ status: `Reading ${n.toLocaleString('en-US')} files` }),
          )
        : entry;
      const byPath = new Map(folder.files.map((f) => [f.path, f]));
      const read = (p) => byPath.get(p).file.text();
      const plan = await planFolder(folder.name, folder.files, read, {
        fileMax: FILE_MAX,
        partial: folder.partial,
      });
      if (plan.kind === 'unsupported' || plan.kind === 'many')
        throw new Error(plan.why);
      // What it doesn't use, which stays on the computer.
      const some = (names) =>
        names.slice(0, 3).join(', ') +
        (names.length > 3 ? ` and ${names.length - 3} more` : '');
      // A folder that holds no site: the files the canvas takes from it.
      if (plan.kind === 'files') {
        leave();
        const files = plan.files.map((p) => byPath.get(p).file);
        if (!folder.files.length)
          return toast(`${folder.name} is empty.`, { bad: true });
        if (!files.length)
          return toast(
            `${folder.name} has no website, pictures, video, sound, models or documents in it.`,
            { bad: true },
          );
        if (files.length > 40)
          return toast(
            `${folder.name} has ${files.length} files the canvas can show, and no website. Drop up to 40 of them at a time.`,
            { bad: true },
          );
        if (plan.left.count)
          toast(
            `Left out ${plan.left.count === 1 ? 'a file' : `${plan.left.count} files`} from ${folder.name} the canvas doesn’t show: ${some(plan.left.names)}.`,
            { quiet: true },
          );
        return addFiles(files, at);
      }
      const react = plan.kind === 'react';
      const up = plan.upload;
      // Only what it uses is hosted (folderImport.js usedFiles), and only
      // so many files of that.
      if (up.over || up.files.length > FOLDER_MAX.files)
        throw new Error(
          `${folder.name} uses over ${FOLDER_MAX.files.toLocaleString('en-US')} files: ${FOLDER_MAX.files.toLocaleString('en-US')} is the most a site can have.`,
        );
      // Named as its node will be: React, or a simple page's HTML.
      update({
        size: up.bytes,
        status: up.files.length ? 'Uploading' : 'Adding',
        label: react ? 'React' : 'HTML',
      });
      // A website's root addresses (/images/a.png) reach its hosted files;
      // a React app's are public/'s, which Vite serves at its root.
      const names = topNames(
        up.files
          .filter((f) => !react || !f.path.startsWith('src/'))
          .map((f) => f.path),
      );
      const html = plan.html ? await read(plan.html) : '';
      const modules = react
        ? await Promise.all(
            plan.modules.map(async (p) => ({
              path: p.slice(plan.root.length),
              code: await read(p),
            })),
          )
        : null;
      const make = (base) =>
        react
          ? reactApp({
              name: folder.name,
              pkg: plan.pkg,
              html,
              modules,
              base,
              names,
            })
          : { text: folderPage(html, { base, names }), warnings: [] };
      // Whether it's too big to keep, known before anything uploads (with
      // an address as long as its files' will have).
      const size = new Blob([
        make(
          up.files.length
            ? `${location.origin}/s/${canvas.workspace_id}/${uid()}/`
            : null,
        ).text,
      ]).size;
      if (size > FOLDER_MAX.page)
        throw new Error(
          react
            ? `${folder.name}’s code is ${(size / MB).toFixed(1)} MB: an app here can hold ${FOLDER_MAX.page / MB} MB.`
            : `${folder.name}’s index.html is over ${FOLDER_MAX.page / MB} MB.`,
        );
      // A site is held to a size, page and files in all.
      const tooBig = fileTooBig(folder.name, size + up.bytes);
      if (tooBig) throw new Error(tooBig);
      const hosted = up.files.length
        ? await hostFiles(db, {
            workspaceId: canvas.workspace_id,
            name: folder.name,
            files: up.files.map((f) => ({
              path: f.path,
              file: byPath.get(f.from).file,
            })),
            names: react ? null : names,
            onProgress: ({ done, total, bytes, of }) =>
              update({
                status: `Uploading ${done} of ${total}`,
                progress: of ? bytes / of : 1,
              }),
          })
        : null;
      unhost = hosted?.remove || null;
      // What it left out stays at hand this session, to add after all.
      if (hosted)
        dropped.current.set(hosted.base, {
          name: folder.name.slice(0, 60),
          prefix: hosted.prefix,
          hosted: { count: hosted.count, bytes: hosted.bytes },
          names: react
            ? null
            : topNames([...up.files, ...up.left].map((f) => f.path)),
          left: new Map(
            up.left.map((f) => [
              f.path,
              { path: f.path, file: byPath.get(f.from).file },
            ]),
          ),
          offered: new Set(),
          page: size,
        });
      const { text, warnings } = make(hosted?.base || null);
      const left = [...up.skipped, ...warnings];
      // Larger than a file may be: said once.
      const over = up.skipped.filter(
        (p) => byPath.get(p)?.size > FILE_MAX,
      ).length;
      update({ status: 'Adding', progress: 1 });
      const name = folder.name.slice(0, 60);
      // (A repository's says where it's from.)
      const note = (folder.note || `From the folder ${name}`).slice(0, 120);
      const out = await createCode({
        kind: 'page',
        reason: 'import',
        name,
        text,
        note,
      });
      unhost = null;
      leave();
      record(() =>
        placeNode('code', [held.x, held.y], [], {
          format: react ? 'react' : 'website',
          name,
          prompt: '',
          note,
          jobs: [out.job.id],
          jobId: out.job.id,
        }),
      );
      const files = up.files.length
        ? ` with its ${up.files.length === 1 ? 'file' : `${up.files.length} files`}`
        : '';
      const unused = up.unused?.count
        ? ` Left out ${up.unused.count === 1 ? 'a file' : `${up.unused.count} files`} it doesn’t use (${sizeOf(up.unused.bytes)}): ${some(up.unused.names)}.`
        : '';
      toast(
        (react
          ? `Added ${name} as a React app${files}.`
          : `Added ${name} as a website${files}.`) +
          unused +
          (over
            ? ` ${over === 1 ? 'One file is' : `${over} files are`} over ${sizeOf(FILE_MAX)}, the most a file can be, and ${over === 1 ? 'was' : 'were'} left out.`
            : left.length
              ? ` ${unused ? 'Also left out' : 'Left out'}: ${some(left)}.`
              : ''),
        {
          ...(left.length ? { bad: true } : {}),
          // Free's limit, with the plans; else the rest of its page files,
          // should the site need them after all.
          ...(over
            ? { action: { label: 'See plans', run: () => {} } }
            : hosted &&
                up.rest.length &&
                size + up.bytes + up.rest.reduce((n, f) => n + f.size, 0) <=
                  FILE_MAX
              ? {
                  action: {
                    label: 'Add the rest',
                    run: () =>
                      addLeftOutRef.current(
                        hosted.base,
                        up.rest.map((f) => f.path),
                      ),
                  },
                }
              : {}),
        },
      );
    } catch (e) {
      leave();
      // Its files, when it went no further, go again.
      unhost?.();
      console.warn('A folder couldn’t be added', e);
      toast(e.message || String(e), {
        bad: true,
        ...(e.plans ? { action: { label: 'See plans', run: () => {} } } : {}),
      });
    }
  }
  /** The first pages of PDF `f` as image references at `at`, in page
      order. */
  async function addPdfPages(f, at) {
    const pages = await pdfPages(f).catch(() => null);
    if (!pages?.files.length)
      return toast(`${f.name} couldn’t be read as a PDF.`, { bad: true });
    const n = pages.files.length;
    const which =
      n < pages.of
        ? `Its first ${n} of ${pages.of} pages are`
        : n === 1
          ? 'Its page is'
          : 'Its pages are';
    toast(`${which} being added as pictures.`, { quiet: true });
    // A reference node is its picture, 20 px narrower than the node, with
    // about 90 px above and below.
    receive(
      pages.files,
      at,
      Math.round(90 + (NODE_W.asset - 20) * pages.tallest),
    );
  }
  /** A design system node holding `sys` ({name, tokens, components,
      fonts}), saved as its first version, at `at` or beside `link` (a page
      node it then feeds). Returns the node's id. */
  async function importSystem(sys, { at, note, link, reason = 'import' } = {}) {
    if (!guard() || !createCode) return null;
    try {
      const text = buildSystem(sys);
      if (new Blob([text]).size > 400 * 1024)
        throw new Error('That design system is too big: 400 KB at most.');
      const out = await createCode({
        kind: 'system',
        reason,
        name: sys.name,
        text,
        note,
        ...(link && reason === 'extract' ? { from: link.asset.id } : {}),
      });
      const page = link && liveNodeOf(link.asset);
      const spot = at || (page ? systemSpot(page) : undefined);
      let id = null;
      record(() => {
        const placed = placeNode(
          'code',
          spot,
          [],
          {
            format: 'system',
            name: sys.name,
            prompt: /system$/i.test(sys.name)
              ? sys.name
              : `${sys.name} design system`,
            jobs: [out.job.id],
            jobId: out.job.id,
          },
          { quiet: !!link },
        );
        id = placed?.id || null;
        if (id && page)
          save(
            uid(),
            { type: 'edge', from: id, to: page.id },
            { create: true },
          );
      });
      if (id) freshSystems.current.set(id, { asset: out.asset, text });
      toast(
        /system$/i.test(sys.name)
          ? `Added ${sys.name}`
          : `Added the ${sys.name} design system`,
        { quiet: true },
      );
      return id;
    } catch (e) {
      fail(e);
      return null;
    }
  }
  const pickSystem = useRef(null);
  const pickData = useRef(null);
  /** A data node holding `text`, a file of `format` (json, csv, sql), saved
      as its first version, at `at`. Returns its id. */
  async function importData({
    name,
    text,
    format,
    at,
    reason = 'import',
    note,
  }) {
    if (!guard() || !createCode) return null;
    try {
      const out = await createCode({
        kind: 'data',
        format,
        reason,
        name,
        text,
        ...(note ? { note } : {}),
      });
      let id = null;
      record(() => {
        const placed = placeNode('code', at, [], {
          format: 'data',
          name,
          prompt: name,
          jobs: [out.job.id],
          jobId: out.job.id,
        });
        id = placed?.id || null;
      });
      toast(`Added ${name}`, { quiet: true });
      return id;
    } catch (e) {
      fail(e);
      return null;
    }
  }
  /** An empty calendar, task list or Kanban board (To do, In progress,
      Done), saved free as its first version, at `at` (by default where a
      new node goes), a board wide enough for its columns. Returns its
      node's id. */
  async function addPlan(format, at, o = {}) {
    if (!guard() || !createCode) return null;
    const text = emptyPlan(format, o),
      name = planName(text, format);
    try {
      const out = await createCode({
        kind: 'plan',
        format,
        reason: 'new',
        name,
        text,
        note: PLAN_NOTE[format],
      });
      // Its text is here already: the tile draws it at once, without
      // reading the file back.
      if (out.asset?.id) keepText(out.asset.id, text);
      let id = null;
      record(() => {
        const placed = placeNode(
          'code',
          at,
          [],
          {
            format,
            name,
            prompt: '',
            jobs: [out.job.id],
            jobId: out.job.id,
            ...(format === 'kanban' && { w: BOARD_W }),
            ...(format === 'deck' && { w: DECK_W }),
          },
          { focus: false },
        );
        id = placed?.id || null;
      });
      return id;
    } catch (e) {
      fail(e);
      return null;
    }
  }
  const addBoard = (at) => addPlan('kanban', at);
  /** Slides (decks.js) at `at`, free: `how` 'templates' opens the
      templates to pick from, 'blank' is one slide in Thread, a theme its
      sample story and a template's id that template (deckTemplates.js);
      or, `how` 'ai', a Slides node to write them. */
  function addDeck(how = 'thread', at) {
    if (how === 'ai')
      return addNode('code', at, [], {
        format: 'deck',
        name: 'Slides',
        w: DECK_W,
      });
    if (how === 'templates') return setDeckGallery({ at });
    if (how === 'blank')
      return addPlan('deck', at, { theme: 'thread', sample: false });
    return addPlan(
      'deck',
      at,
      DECK_THEMES.some((t) => t.id === how)
        ? { theme: how }
        : { template: how },
    );
  }
  /** A new drawing at `at` (else where a new node goes), open for drawing
      with the pen. */
  function addDrawing(at) {
    if (!guard()) return null;
    const w = NODE_W.draw,
      h = EST_H.draw;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'draw',
          name: autoName('draw'),
          board: uid(),
          home: canvas.id,
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          h: DRAW_H,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    select([id]);
    setTool('move');
    openDrawing(id, 'draw');
    centerOn({ x, y, w, h });
    return id;
  }
  /** Opens drawing node `id` for drawing here (with `pen` when it's
      empty), or closes it (`on` false). Small on screen, it's brought
      near. */
  function enterDrawing(id, on = true) {
    if (!on) return openDrawing(null);
    const n = byId.get(id);
    if (n?.kind !== 'draw' || !guard()) return;
    select([id]);
    setTool('move');
    openDrawing(id, marks.marksOf(n.c.board).length ? 'select' : 'draw');
    // Brought near when it's small on screen, or when it doesn't fit there.
    const r = rectOf(n),
      v = viewRef.current,
      host = hostRef.current;
    if (!host) return;
    const sw = r.w * v.k,
      sh = r.h * v.k,
      left = r.x * v.k + v.tx,
      top = r.y * v.k + v.ty;
    const small = sw < host.clientWidth * 0.45 && sh < host.clientHeight * 0.45;
    const off =
      left < padL - 8 ||
      top < 0 ||
      left + sw > host.clientWidth - padR + 8 ||
      top + sh > host.clientHeight - 90;
    if (small || off) fit(true, [n]);
  }
  function addCalc(at) {
    if (!guard()) return null;
    const w = CALC_W,
      h = EST_H.doc;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'doc',
          calc: true,
          name: CALC_NAME,
          text: '',
          size: 0,
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    select([id]);
    setFocusId(id);
    if (!at) centerOn({ x, y, w, h });
    return id;
  }
  /** A new table (tableView.jsx) at `at` (by default the middle of the
      view): empty, typing in its first cell, or holding `cells` (rows of
      them, pasted), its header row first. Free. */
  function addTable(at, cells = null) {
    if (!guard()) return null;
    const t = cells
      ? readTable(writeTable({ cells, align: [] }))
      : blankTable();
    const L = layoutOf(cells ? { cols: fitCols(t) } : {}, t);
    const w = L.cols.reduce((a, b) => a + b, 0),
      h = 90 + 37 * t.cells.length;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const id = uid();
    const text = writeTable(t);
    const make = (fields) =>
      record(() =>
        save(
          id,
          {
            type: 'doc',
            table: true,
            name: TABLE_NAME,
            ...fields,
            ...layoutFields(L),
            x: snapGrid(x),
            y: snapGrid(y),
            w,
            z: maxZ() + 1,
          },
          { create: true },
        ),
      );
    if (isLongText(text))
      // A long one (longDocs.js) is kept as its file.
      docFileFields({}, text).then(make, (e) =>
        toast(e.message, { bad: true }),
      );
    else make(docFields(text));
    select([id]);
    if (!cells) setFocusId(id);
    if (!at) centerOn({ x, y, w, h });
    return id;
  }

  /* ---------- made from what's connected ---------- */

  // A node made from the nodes connected to it: a table, calculator or document
  // Claude writes from them, filling in as it's written (server/fillFrom.js); a
  // board, list, calendar, slides, design system, site data or custom node as a
  // Code node wired to them, made when its Generate is pressed; a Drive holding
  // their files.
  /** The nodes feeding node `n`, and the references attached to the
      prompts among them. */
  const feedersOf = (n) => withAttached(inputsOf(n.id).filter(Boolean));
  /** Whether `what` can be made from nodes `from`. */
  const makesFrom = (what, from) => {
    if (CODE_FROM[what])
      return (
        createCode && from.some((x) => canFeed(x, { id: '_', kind: 'code' }))
      );
    if (what === 'drive')
      return !!uploadDrive && from.some((x) => fileOfNode(x)?.url);
    return FILLS.includes(what) && from.some(fillSource);
  };
  /** `what` made from nodes `from` at `at` (else beside them), as `ask`
      (the words of the node it's picked on) says. Its id, or null. */
  function makeFrom(what, from, at, ask = '') {
    if (!guard() || !from.length) return null;
    if (CODE_FROM[what])
      return addNode('code', at, from, {
        format: what,
        w: CODE_FROM[what],
        ...(what === 'kanban'
          ? { name: 'Board' }
          : what === 'custom'
            ? { name: 'Custom node' }
            : {}),
        ...(ask.trim() ? { prompt: ask } : {}),
      });
    if (what === 'drive') return driveFrom(from, at);
    if (!FILLS.includes(what)) return null;
    const t = blankTable();
    const shape = {
      table: {
        type: 'doc',
        table: true,
        name: TABLE_NAME,
        ...docFields(writeTable(t)),
        ...layoutFields(layoutOf({}, t)),
        w: 540,
      },
      calc: {
        type: 'doc',
        calc: true,
        name: CALC_NAME,
        text: '',
        size: 0,
        w: CALC_W,
      },
      md: {
        type: 'doc',
        name: 'Untitled.md',
        mime: 'text/markdown',
        text: '',
        size: 0,
        w: 420,
      },
      txt: {
        type: 'doc',
        name: 'Untitled.txt',
        mime: 'text/plain',
        text: '',
        size: 0,
        w: 420,
      },
    }[what];
    const w = shape.w;
    let x, y;
    if (at) [x, y] = freeSpot(at[0], at[1], w, 240);
    else {
      const B = bbox(from);
      [x, y] = freeSpot(B.r + 72, B.y, w, 240, 'right');
    }
    const id = uid();
    // Wired to what it's made from (not the references a prompt among them
    // holds), its direction the words it was picked on, waiting for its
    // Generate as a page does (fillNode).
    const held = new Set(from.flatMap(attachedTo).map((f) => f.id));
    const wire = from.filter(
      (f) => !held.has(f.id) && canFeed(f, { id, kind: 'doc', c: shape }),
    );
    record(() => {
      save(
        id,
        {
          ...shape,
          ...(ask.trim() ? { ask: ask.trim().slice(0, 2000) } : {}),
          x: snapGrid(x),
          y: snapGrid(y),
          z: maxZ() + 1,
        },
        { create: true },
      );
      for (const f of wire)
        save(uid(), { type: 'edge', from: f.id, to: id }, { create: true });
    });
    select([id]);
    setFocusId(id);
    // Beside them, or dropped where it doesn't fit in the view: in view.
    const v = viewRef.current,
      host = hostRef.current;
    const left = x * v.k + v.tx,
      top = y * v.k + v.ty;
    if (
      !at ||
      (host &&
        (left < 0 ||
          top < 0 ||
          left + w * v.k > host.clientWidth ||
          top + 240 * v.k > host.clientHeight - 90))
    )
      centerOn({ x, y, w, h: 240 });
    return id;
  }
  /** Filling until Claude has written it: "Reading “…”…" over the node, with
      the first of nodes `from`. */
  const fillingFrom = (from) => ({
    at: Date.now(),
    from: from.slice(0, 3).map((f) => String(f.name).slice(0, 80)),
  });
  // The nodes this tab is filling, each as it was before: written, it's one
  // step to undo (the effect below).
  const fills = useRef(new Map());
  // Each long table's changes in this tab, saved one after another (tableEdit).
  const longEdits = useRef(new Map());
  /** Table, calculator, document or survey `id` written by Claude from the
      nodes wired into it, as its Generate asks (its price on the button):
      a run of its own, held at FILL_CREDITS and charged what it used
      (server/fillFrom.js). */
  function fillNode(id) {
    const n = byId.get(id);
    const what = n && fillKindOf(n, info.get(id));
    if (
      !what ||
      !guard() ||
      (n.c.filling && Date.now() - (n.c.filling.at || 0) < FILL_STALE)
    )
      return;
    const from = feedersOf(n).slice(0, 12);
    if (!from.length)
      return toast(
        'Connect a picture, a document or a prompt to make it from.',
        { quiet: true },
      );
    const { filling: _filling, fillError: _error, ...before } = contentOf(id);
    fills.current.set(id, before);
    save(id, { filling: fillingFrom(from), fillError: null });
    api('fillFrom', {
      workspaceId: canvas.workspace_id,
      canvasId: canvas.id,
      nodeId: id,
      kind: what,
      from: from.map((f) => f.id),
      ask: String(n.c.ask || '').slice(0, 2000),
      paymentSource: null,
    }).catch((e) => {
      fills.current.delete(id);
      if (contentOf(id)) save(id, { filling: null });
      toast(e?.message || 'Claude couldn’t make this just now. Try again.', {
        bad: true,
      });
    });
  }
  // A node this tab filled, once Claude has written it: one step back to
  // how it was (a failed one has nothing to undo).
  useEffect(() => {
    for (const [id, before] of fills.current) {
      const c = contentOf(id);
      if (c?.filling) continue;
      fills.current.delete(id);
      if (!c || c.fillError) continue;
      const { filling: _filling, fillError: _error, ...after } = c;
      if (diffKeys(before, after).length)
        keep(
          [
            {
              id,
              before: { ...before, filling: null, fillError: null },
              after: { ...after, filling: null, fillError: null },
            },
          ],
          null,
        );
    }
  });
  /** A Drive at `at` (else beside them) holding the files of nodes
      `from`, each copied in as a file of its own. Its id. */
  async function driveFrom(from, at) {
    const files = [
      ...new Map(
        from
          .map(fileOfNode)
          .filter((a) => a?.url && !a.archived)
          .map((a) => [a.id, a]),
      ).values(),
    ];
    if (!files.length) return null;
    const B = bbox(from);
    const id = addDrive(at || [B.r + 72, B.y]);
    if (!id) return null;
    try {
      const items = await Promise.all(
        files.map(async (a) => {
          const r = await fetch(a.url);
          if (!r.ok) throw new Error();
          const blob = await r.blob();
          const name = downloadName(a);
          return {
            file: new File([blob], name, {
              type: blob.type || a.mime_type || '',
            }),
            path: name,
          };
        }),
      );
      await addToDrive(id, items);
    } catch {
      toast(
        'The files couldn’t be copied into the Drive. Drop them in instead.',
        { bad: true },
      );
    }
    return id;
  }
  /** A new Drive (DriveNode.jsx) at `at` (by default the middle of the
      view), empty: each file dropped on it gets its own download link.
      Free; what it holds counts in the workspace's storage. */
  function addDrive(at) {
    if (!guard()) return null;
    const w = NODE_W.drive,
      h = EST_H.drive;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'drive',
          name: autoName('drive'),
          files: [],
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    select([id]);
    if (!at) centerOn({ x, y, w, h });
    return id;
  }
  /** A new recording node (video/recNode.js) of `of` ('screen', 'mic',
      'camera') at `at` (by default the middle of the view), its recorder
      opened (`step`: 'record', or null for none).
      Free; the take goes into the library as an upload does. */
  function addRecording(of, at, step = 'record') {
    if (!guard()) return null;
    const w = NODE_W.asset,
      h = EST_H.asset;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const base = REC_NODE[of].name;
    let i = nodes.filter((n) => recOf(n.c) === of).length + 1;
    while (nodes.some((n) => n.name === `${base} ${i}`)) i++;
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'asset',
          assetId: null,
          rec: { of },
          name: `${base} ${i}`,
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    select([id]);
    if (!at) centerOn({ x, y, w, h });
    if (step) setRecOpen({ id, step });
    return id;
  }
  /** What the chat's agent captured of the screen for reply `message`
      (CaptureCard.jsx): a screen take (`take`, cropped to `crop`) as a new
      screen recording node, or a screenshot (`file`) as a picture, beside
      the reply's answer (`near`), else in the middle of the view. Resolves
      to the recording's node (a picture lands as an upload does). */
  async function keepCapture({ kind, take, file, crop, name, message, near }) {
    if (!guard())
      throw new Error(
        'Only people who can edit this canvas can capture onto it.',
      );
    const by = near ? byId.get(near) : null;
    const at = by ? [by.x + (by.w || NODE_W.asset) + GRID * 3, by.y] : null;
    if (kind === 'screenshot')
      return void receive([file], at, null, {
        shown: true,
        more: { captured: message, ...(name ? { name } : {}) },
      });
    const asset = await new Promise((done) =>
      dropFiles(
        [take.file],
        (added) => done(added?.[0] || null),
        () => done(null),
        { quiet: true },
      ),
    );
    if (!asset) throw new Error('The recording couldn’t be saved. Try again.');
    const { screenTakeRec } = await import('./captureKeep.js');
    const rec = await screenTakeRec(take, asset, crop);
    const w = NODE_W.asset,
      h = EST_H.asset;
    let [x, y] = at || center();
    [x, y] = at ? freeSpot(x, y, w, h) : freeSpot(x - w / 2, y - h / 2, w, h);
    const base = REC_NODE.screen.name;
    let i = nodes.filter((n) => recOf(n.c) === 'screen').length + 1;
    while (nodes.some((n) => n.name === `${base} ${i}`)) i++;
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'asset',
          assetId: null,
          rec,
          captured: message,
          name: name || `${base} ${i}`,
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    chatFocus.current = id;
    setChatFocusAt(Date.now());
    return id;
  }
  /** A design system made `how` (SYSTEM_WAYS: with AI, from a file or
      blank) at `spot`, by default where a new node goes. Returns what's
      made, but for a file, which is picked first. */
  function addSystem(how, spot) {
    if (how === 'ai')
      return addNode('code', spot, [], {
        format: 'system',
        name: 'Design system',
      });
    if (how === 'blank')
      return importSystem(
        {
          name: 'Design system',
          tokens: STARTER_TOKENS,
          components: [],
          fonts: STARTER_FONTS,
        },
        { at: spot, reason: 'new', note: 'Blank design system' },
      );
    if (how === 'import') {
      pickSystem.current = spot || null;
      document.getElementById('lv-pick-system')?.click();
    }
  }
  /** Site data made `how` (DATA_WAYS), like addSystem. */
  function addData(how, spot) {
    if (how === 'ai')
      return addNode('code', spot, [], { format: 'data', name: 'Site data' });
    if (how === 'blank')
      return importData({
        name: 'Site data',
        format: 'json',
        reason: 'new',
        at: spot,
        note: 'Blank site data',
        text:
          JSON.stringify(
            {
              site: { name: 'My site', tagline: '', description: '' },
              items: [{ slug: 'first', name: 'First entry', description: '' }],
            },
            null,
            2,
          ) + '\n',
      });
    if (how === 'import') {
      pickData.current = spot || null;
      document.getElementById('lv-pick-data')?.click();
    }
  }
  /** A 3D template (templates3d.js) as a 3D model of their own, as if its
      file were dropped here: theirs to open in the 3D editor and change. */
  async function addTemplate3d(id) {
    const tpl = TEMPLATES_3D.find((x) => x.id === id);
    if (!tpl) return;
    try {
      const res = await fetch(tpl.file);
      if (!res.ok)
        throw new Error('That template couldn’t be loaded. Try again.');
      const file = new File([await res.blob()], `${tpl.name}.glb`, {
        type: 'model/gltf-binary',
      });
      receive([file], undefined, undefined, {
        more: { note: `Started from the ${tpl.name} template.` },
      });
    } catch (e) {
      toast(e?.message || 'That template couldn’t be loaded. Try again.', {
        bad: true,
      });
    }
  }
  /** What's picked from new node `n`'s "…" made in its place (inPlace
      below): `add` places it at `n`'s spot, and once it's made (what `add`
      returns, or resolves to) `n` goes, as part of the same step to undo.
      Nothing made (a file or template still to pick), `n` stays. */
  function inPlace(n, add) {
    swapping.current = n.id;
    let made;
    try {
      made = add([n.x, n.y]);
    } finally {
      if (!made?.then) swapping.current = null;
    }
    Promise.resolve(made).then((done) => {
      if (swapping.current === n.id) swapping.current = null;
      if (!done || !contentOf(n.id)) return;
      // Into the step that made it, the one just taken.
      const last = history.current.undo.at(-1);
      if (last && !last.key) last.key = `in-place:${n.id}`;
      record(() => removeNow([n.id]), last?.key);
    });
  }
  /** The toolbar's +: the nodes without a button of their own, each made where
      a new node goes, a board, task list or calendar empty. From a new node's
      "…" (`n`), in that node's place; Audio there switches it, its words and
      links kept. */
  const morePresets = (anchor, n) => {
    // A new node with nodes feeding it: what's picked is made from them.
    const from = n ? feedersOf(n) : [];
    const sub = (what, plain) =>
      from.length && makesFrom(what, from) ? FROM_SUBS[what] : plain;
    return openMenu(
      anchor,
      [
        // At a phone's width the tools these are on step aside (cv-tight).
        ...(tight && !n
          ? [
              ...['text', '3d', 'code'].map((k) => ({
                v: 'bar:' + k,
                label: KLABEL[k],
                sub: BAR_SUBS[k],
                icon: KICON[k],
                color: k === 'text' ? undefined : KCOL[k],
                disabled: !editable,
              })),
              {
                v: 'bar:section',
                label: 'Section',
                sub: BAR_SUBS.section,
                icon: 'frame',
                disabled: !editable,
              },
              { sep: 1 },
            ]
          : []),
        {
          v: 'audio',
          label: KLABEL.audio,
          sub: 'Voiceovers, sound effects and music',
          kbd: String(ADD.indexOf('audio') + 1),
          icon: KICON.audio,
          color: KCOL.audio,
        },
        {
          v: 'md',
          label: 'Markdown',
          sub: sub('md', 'Headings, lists and links as you write'),
          icon: 'hash',
          disabled: !editable,
        },
        {
          v: 'txt',
          label: 'Plain text',
          sub: sub('txt', 'Just words, no formatting'),
          icon: 'pilcrow',
          disabled: !editable,
        },
        {
          v: 'deck:templates',
          label: 'Slides',
          sub: 'Edit, present and export',
          kbd: '⇧ P',
          icon: 'slides',
          disabled: !createCode,
          items: DECK_WAYS.map((w) => (w.sep ? w : { ...w, v: 'deck:' + w.v })),
        },
        {
          v: 'kanban',
          label: 'Kanban board',
          sub: sub('kanban', 'Cards to drag from column to column'),
          kbd: '⇧ K',
          icon: 'kanban',
          disabled: !createCode,
        },
        {
          v: 'tasks',
          label: 'Task list',
          sub: sub('tasks', 'To-dos by when they’re due'),
          icon: 'list-checks',
          disabled: !createCode,
        },
        {
          v: 'calendar',
          label: 'Calendar',
          sub: sub('calendar', 'Deadlines, launches and events'),
          icon: 'calendar',
          disabled: !createCode,
        },
        {
          v: 'calc',
          label: 'Calculator',
          sub: sub('calc', 'Sums in words, answered as you type'),
          kbd: '⇧ M',
          icon: 'calculator',
        },
        {
          v: 'table',
          label: 'Table',
          sub: sub('table', 'Rows and columns, sized as you like'),
          kbd: '⇧ G',
          icon: 'table',
          disabled: !editable,
        },
        {
          v: 'drawing',
          label: 'Drawing',
          sub: 'Sketch on a board',
          kbd: '⇧ D',
          icon: 'scribble',
          color: KCOL.draw,
          disabled: !editable,
        },
        {
          v: 'drive',
          label: 'Drive',
          sub: sub('drive', 'Files of any kind, in folders'),
          icon: 'drive',
          color: KCOL.drive,
          disabled: !editable,
        },
        {
          label: 'Record',
          sub: 'You, your screen or your voice',
          icon: 'screen-share',
          disabled: !editable,
          // The same four ways as the video editor's Record menus.
          items: RECORD_WAYS.map(([way, label, line, icon]) => ({
            v: 'rec:' + way,
            label,
            sub: line,
            icon,
            color: way === 'mic' ? KCOL.audio : KCOL.video,
          })),
        },
        {
          v: 'agent3d',
          label: '3D agent',
          sub: 'Changes a wired model, and checks it',
          icon: 'wand',
          color: KCOL['3d'],
          disabled: !editable || !model3d,
        },
        {
          label: '3D template',
          sub: 'Rigged characters to change',
          icon: 'cube',
          color: KCOL['3d'],
          disabled: !editable,
          items: TEMPLATES_3D.map((x) => ({
            v: 'tpl:' + x.id,
            label: x.name,
            sub: x.note,
            icon: (
              <img className="lv-tpl" src={x.thumb} alt="" loading="lazy" />
            ),
          })),
        },
        { sep: 1 },
        {
          label: 'Design system',
          sub: 'Colours, type and components',
          icon: 'palette',
          disabled: !createCode,
          items: SYSTEM_WAYS.map((w) => ({ ...w, v: 'system:' + w.v })),
        },
        {
          label: 'Site data',
          sub: 'Content for pages, edited as a CMS',
          icon: 'database',
          disabled: !createCode,
          items: DATA_WAYS.map((w) => ({ ...w, v: 'data:' + w.v })),
        },
        // What's elsewhere, brought in: a page's copy, or as dropping a
        // folder or files does.
        {
          label: 'Import',
          sub: 'A website, a folder or files',
          icon: 'download',
          disabled: !editable,
          items: [
            {
              v: 'import:link',
              label: 'Clone a website…',
              sub: 'A copy of its page, to change',
              icon: 'copy',
            },
            {
              v: 'import:folder',
              label: 'From a folder…',
              sub: 'A React project or a site',
              icon: 'folder',
              disabled: !createCode,
            },
            {
              v: 'import:files',
              label: 'Files…',
              sub: 'Pictures, videos, documents and pages',
              icon: 'upload',
            },
          ],
        },
      ],
      (v) => {
        const [what, how] = String(v).split(':');
        if (what === 'bar')
          return how === 'section' ? addSection() : addNode(how);
        if (n && what === 'audio') return switchKind(n.id, 'audio');
        if (n && what === 'deck' && how === 'templates')
          return setDeckGallery({ swap: n.id });
        // A 3D template, or a file to pick, lands where a new node goes
        // once it's in, beside `n`.
        if (what === 'tpl') return addTemplate3d(how);
        if (how === 'import')
          return what === 'system' ? addSystem(how) : addData(how);
        if (what === 'import') {
          if (how === 'link')
            return openPanel(
              anchor,
              (close) => (
                <ImportLink
                  close={close}
                  onImport={(href) => pasteLink.current(href, { inView: true })}
                />
              ),
              { label: 'Clone a website' },
            );
          if (how === 'folder') return importFolderIn.current?.click();
          return openUpload();
        }
        // What it makes, at `at` (else where a new node goes): made from
        // what feeds `n`, where it can be.
        const make = (at) => {
          const as = FROM_PICK[v];
          if (as && from.length && makesFrom(as, from))
            return makeFrom(
              as,
              from,
              at,
              (n.kind === 'text' ? n.c.text : n.c.prompt) || '',
            );
          if (what === 'audio') return addNode('audio');
          if (what === 'md' || what === 'txt')
            return addBlankDoc(what === 'md', at);
          if (what === 'deck') return addDeck(how, at);
          if (PLAN_NOTE[what]) return addPlan(what, at);
          if (what === 'calc') return addCalc(at);
          if (what === 'agent3d')
            return addNode('3d', at, [], {
              model: AGENT_STEP_MODEL,
              name: autoName('3d', '3D agent'),
            });
          if (what === 'table') return addTable(at);
          if (what === 'drawing') return addDrawing(at);
          if (what === 'drive') return addDrive(at);
          if (what === 'custom')
            return addNode('code', at || null, null, {
              format: 'custom',
              name: 'Custom node',
              w: CUSTOM_W + 24,
            });
          if (what === 'rec') return addRecording(how, at);
          if (what === 'system') return addSystem(how, at);
          if (what === 'data') return addData(how, at);
        };
        if (n) inPlace(n, make);
        else make();
      },
      // Typed into as it opens: "text", "record", "wordmark"…
      { find: 'Find a node' },
    );
  };
  /** A data file dropped or picked, as a data node when it reads as data.
      Returns whether it did. */
  async function readsAsData(f) {
    try {
      readData(await f.text(), /\.csv$/i.test(f.name) ? 'csv' : 'json', f.name);
      return true;
    } catch {
      return false;
    }
  }
  async function dataFile(f, at) {
    const format = /\.json$/i.test(f.name)
      ? 'json'
      : /\.csv$/i.test(f.name)
        ? 'csv'
        : /\.sql$/i.test(f.name)
          ? 'sql'
          : null;
    if (!format || !createCode) return false;
    const text = await f.text();
    try {
      readData(text, format, f.name);
    } catch (e) {
      if (format === 'sql') toast(e.message, { bad: true });
      return format === 'sql';
    }
    const name =
      f.name
        .replace(/\.\w+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim() || 'Site data';
    await importData({
      name,
      text,
      format,
      at,
      note: `Imported from ${f.name}`,
    });
    return true;
  }
  // Systems' versions saved here, by node, until the canvas has read them
  // back: what a page reads as its system meanwhile.
  const freshSystems = useRef(new Map());
  /** The pages a system node feeds (its links to them). */
  const pagesFedBy = (id) => {
    const out = [];
    for (const key of rowsRef.current.keys()) {
      const e = contentOf(key);
      if (e?.type !== 'edge' || e.from !== id) continue;
      const c = contentOf(e.to);
      if (
        c &&
        ['code', 'asset'].includes(kindOf(c)) &&
        c.format !== 'system' &&
        c.format !== 'data'
      )
        out.push({ id: e.to, kind: kindOf(c), c });
    }
    return out;
  };
  /** The site data feeding page node `id` (its links from data files):
      [{ node, asset }]. */
  const dataFeeding = (id) => {
    const out = [];
    for (const key of rowsRef.current.keys()) {
      const e = contentOf(key);
      if (e?.type !== 'edge' || e.to !== id) continue;
      const c = contentOf(e.from);
      const k = c && kindOf(c);
      const a =
        k === 'asset'
          ? assetById.get(c.assetId)
          : k === 'code'
            ? outputOf({ c })
            : null;
      if (a && isDataAsset(a))
        out.push({ node: { id: e.from, kind: k, c }, asset: a });
    }
    return out;
  };
  // Data files' versions saved here, by node, until the canvas has read
  // them back: what their pages read meanwhile.
  const freshData = useRef(new Map());
  /** Each of `sources` read as data (the version saved here, until the
      canvas has it), skipping any that can't be read. */
  const readSources = (sources) =>
    Promise.all(
      sources.map(async ({ node, asset }) => {
        const f = freshData.current.get(node.id);
        const mine = f && asset.id !== f.asset.id && f.was === asset.id;
        const a = mine ? f.asset : asset;
        try {
          const text = mine ? f.text : await pageText(a);
          return {
            node,
            asset: a,
            data: readData(text, dataKind(a.mime_type), a.name),
          };
        } catch {
          return null;
        }
      }),
    ).then((list) => list.filter(Boolean));
  /** The data page `asset` shows: where it comes from, and its values
      merged as the page reads them. */
  const dataOfPage = async (asset, page) => {
    const node = nodeOfPage(asset, page);
    if (!node) return { sources: [], plain: {} };
    const sources = await readSources(dataFeeding(node.id));
    return {
      sources: sources.map((s) => ({
        key: s.node.id,
        name: s.node.c.name || s.asset.name,
        asset: s.asset,
        data: s.data,
      })),
      plain: plainOf(...sources.map((s) => s.data)),
    };
  };
  /** Every page data file `dataAsset` feeds, filled in again from it (and
      the other data feeding each), each as a new version; pages open with
      unsaved changes (`skip`, by node) are left alone. */
  async function updateDataPages(
    dataAsset,
    text,
    skip = new Set(),
    page = null,
  ) {
    const dn = nodeOfPage(dataAsset, page);
    if (!dn) throw new Error('This data isn’t on the canvas.');
    if (!guard()) return { updated: 0, skipped: [], keys: [], total: 0 };
    // The canvas may still name the version before this one.
    const was = outputOf({ c: dn.c });
    freshData.current.set(dn.id, {
      asset: dataAsset,
      text,
      was: was?.id || null,
    });
    const fed = pagesFedBy(dn.id);
    const keys = [],
      skipped = [];
    for (const p of fed) {
      const a =
        p.kind === 'asset' ? assetById.get(p.c.assetId) : outputOf({ c: p.c });
      if (
        !a ||
        a.kind !== 'code' ||
        isSvgAsset(a) ||
        isProseAsset(a) ||
        isDataAsset(a) ||
        isPlanAsset(a) ||
        isPostAsset(a) ||
        a.mime_type === SYSTEM_MIME
      )
        continue;
      const name = byId.get(p.id)?.name || p.c.name || a.name;
      if (skip.has(p.id)) {
        skipped.push(name);
        continue;
      }
      const sources = await readSources(dataFeeding(p.id));
      const plain = plainOf(...sources.map((s) => s.data));
      // A React app's data is its own block; a page's, what it binds.
      // (Its tile showed the change already: siteLive.js.)
      const done = await saveInStep(
        a,
        p.id,
        (before) =>
          isReactText(before)
            ? withReactData(before, plain)
            : syncData(before, plain),
        `Updated from ${dn.c.name || dataAsset.name}`,
        { quiet: true },
      );
      if (!done) continue;
      keys.push(p.id);
    }
    return { updated: keys.length, skipped, keys, total: fed.length };
  }
  /** The pages and design systems on the canvas, as the Design tab lists
      them: systems first, then pages in the order they were added. A Code
      node that hasn't made anything yet is listed only while it runs. */
  const designPages = () => {
    const page = (a) =>
      a?.kind === 'code' &&
      !isProseAsset(a) &&
      !isSvgAsset(a) &&
      !isPlanAsset(a) &&
      !isPostAsset(a) &&
      !!a.url;
    const out = [];
    for (const n of nodes) {
      let a = null;
      let running = false;
      if (n.kind === 'code') {
        if (
          ['svg', 'skill', 'article', 'text', 'post', ...PLAN_FORMATS].includes(
            n.c.format,
          )
        )
          continue;
        a = outputOf(n);
        running = info.get(n.id)?.status === 'gen';
        if ((a && !page(a)) || (!a && !running)) continue;
      } else if (n.kind === 'asset') {
        a = assetById.get(n.c.assetId);
        if (!page(a)) continue;
      } else continue;
      const system = n.c.format === 'system' || a?.mime_type === SYSTEM_MIME;
      const data = n.c.format === 'data' || isDataAsset(a);
      out.push({
        key: n.id,
        name: n.name,
        kind: system ? 'system' : data ? 'data' : 'page',
        asset: a,
        ready: !!a,
        running,
        // A page just made, being brought in step with its site.
        settling: !!a && settlingPage(n),
        // A collection's detail page: a page per entry, at its address.
        ...(n.c.detail && !system && !data
          ? { detail: n.c.detail, sub: `${n.c.detail}/:slug` }
          : {}),
      });
    }
    // Each file's site: the files its design system or data links it to
    // (a page on its own is a site of its own), named by its first file.
    const up = new Map(out.map((p) => [p.key, p.key]));
    const root = (k) => (up.get(k) === k ? k : root(up.get(k)));
    const kindBy = new Map(out.map((p) => [p.key, p.kind]));
    for (const e of edges)
      if (
        up.has(e.from) &&
        up.has(e.to) &&
        (kindBy.get(e.from) !== 'page' || kindBy.get(e.to) !== 'page')
      )
        up.set(root(e.to), root(e.from));
    for (const p of out) {
      const of = byId.get(p.key)?.c.pageOf;
      if (of && up.has(of)) up.set(root(p.key), root(of));
    }
    for (const p of out) p.site = root(p.key);
    // A part of a site still called "Code 3" is shown by what it is: an
    // app by its site's name, the site's first page Home.
    for (const p of out) {
      if (
        p.kind !== 'page' ||
        !/^(code|website|site|page)( \d+)?$/i.test(p.name)
      )
        continue;
      const sys = out.find((x) => x.site === p.site && x.kind === 'system');
      if (!sys) continue;
      if (byId.get(p.key)?.c.format === 'react')
        p.name = sys.name.replace(/\s+(design\s+)?system$/i, '') || p.name;
      else if (siteSlugOf(p.key) === '') p.name = 'Home';
    }
    // (Pages:) a site page's address (`slug`, "" for the home page, which
    // is `home`), and whether it's a page of a site its design system feeds.
    for (const p of out) {
      if (p.kind !== 'page') continue;
      const sys = systemNodeFor(p.key);
      p.inSite =
        !!sys &&
        byId.get(p.key)?.c.format !== 'react' &&
        pagesFedBy(sys.id).some((x) => x.id === p.key);
      p.slug = p.inSite ? siteSlugOf(p.key) : null;
      p.home = p.slug === '';
      p.path = (p.inSite && contentOf(p.key)?.path) || null;
    }
    // Systems first, then data, then pages, the home page first of them.
    const rank = (p) => ({ system: 0, data: 1 })[p.kind] ?? (p.home ? 2 : 3);
    return out.sort((x, y) => rank(x) - rank(y));
  };
  /** A new page below page `from` (or fed by its design system `system`,
      a node id): blank or duplicated from `text` (free), or made by a
      model from `prompt` to match the page and its system (paid, confirmed
      first: in the Design agent's thread with `approve`, on its `model` id
      and `effort`, with the skills and links its planner read, `reads`).
      Returns {key, asset} for a page made now, {key, jobId}
      for one being made, or null; with the open pages its link changed
      (`refreshed`). */
  async function createPage({
    mode,
    on = null,
    from,
    opened,
    name: asked,
    prompt,
    system,
    text,
    unsaved,
    dirty = [],
    quietly = false,
    detail = null,
    model: modelId = null,
    effort = null,
    approve = null,
    links = [],
    reads = null,
  }) {
    if (!guard() || !createCode) return null;
    const src = nodeOfPage(from, on) || nodeOfPage(opened, on);
    const sysNode = system ? byId.get(system) : null;
    // A name whose address no other page of the site has (Pricing and
    // Pricing page would both be pricing.html; Home is the home page's).
    const slugOfName = (n) => {
      const sl = pageSlug(n).replace(/-page$/, '');
      return sl === 'index' || sl === 'home' ? '' : sl;
    };
    const used = new Set(
      (sysNode ? pagesFedBy(sysNode.id) : src ? [src] : []).map((p) =>
        siteSlugOf(p.id),
      ),
    );
    const stem =
      String(asked || '').trim() && pageSlug(asked)
        ? String(asked).trim()
        : 'Page';
    let name = stem;
    for (let k = 2; used.has(slugOfName(name)); k++) name = `${stem} ${k}`;
    // Pages open with unsaved changes keep them: they're told instead.
    const skip = new Set(dirty);
    // The site's data feeding the page it came from feeds the new one too.
    const datas = src ? dataFeeding(src.id) : [];
    // Below the page it came from (its site's pages in a column under it),
    // else beside its system, without taking the canvas's focus from the
    // Design tab.
    const fromPage =
      src &&
      !['system', 'data'].includes(src.c.format) &&
      !isDataAsset(from) &&
      from?.mime_type !== SYSTEM_MIME
        ? byId.get(src.id)
        : null;
    // Its site's Website node (siteHosts.js), which it's drawn in: the node
    // the site's pages are drawn in, else its one page so far.
    const sitePages = (
      sysNode
        ? pagesFedBy(sysNode.id).map((p) => p.id)
        : src
          ? [byId.get(src.id)?.c.pageOf || src.id, src.id]
          : []
    ).filter((x) => isSitePage(byId.get(x)));
    const { hostOf, pagesOf } = sitesRef.current;
    const host =
      sitePages
        .map((x) => hostOf.get(x) ?? (pagesOf.has(x) ? x : null))
        .find(Boolean) ||
      sitePages[0] ||
      null;
    const place = (extra) => {
      let at = [0, 0];
      const H = host && byId.get(host);
      if (H) at = [H.x + GRID, H.y + GRID];
      else if (fromPage) {
        const B = bbox([fromPage]);
        at = freeSpot(B.x, B.b + 72, NODE_W.code, EST_H.code, 'down');
      } else if (sysNode || src) {
        const B = bbox([sysNode || byId.get(src.id)]);
        at = freeSpot(B.r + 72, B.y, NODE_W.code, EST_H.code, 'right');
      }
      const id = uid();
      record(() => {
        // A page made beside a page on its own is of its site (Pages).
        const of =
          src && !sysNode && !datas.length
            ? { pageOf: byId.get(src.id)?.c.pageOf || src.id }
            : {};
        save(
          id,
          fresh('code', {
            x: snapGrid(at[0]),
            y: snapGrid(at[1]),
            ...extra,
            ...of,
            ...(H ? { host } : {}),
          }),
          { create: true },
        );
        if (sysNode)
          save(
            uid(),
            { type: 'edge', from: sysNode.id, to: id },
            { create: true },
          );
        for (const dsrc of datas)
          save(
            uid(),
            { type: 'edge', from: dsrc.node.id, to: id },
            { create: true },
          );
      });
      // Shown in its Website node as it's made.
      if (H) setSitePick((p) => ({ ...p, [host]: id }));
      return id;
    };
    // A page of a site (a design system or data feeding it) is a site's.
    const siteFormat =
      sysNode || datas.length || src?.c.format === 'site' ? 'site' : 'website';
    // A duplicate keeps the page's model and settings, not its runs.
    // (Nor its place in the site: the home page's mark or its address.)
    const like =
      src?.kind === 'code'
        ? (({
            chat: _c,
            jobs: _j,
            jobId: _k,
            replaced: _rp,
            pick: _p,
            runs: _r,
            agentJob: _a,
            x: _x,
            y: _y,
            z: _z,
            name: _n,
            home: _h,
            path: _pa,
            ...keep
          }) => keep)(src.c)
        : { format: siteFormat };
    if (mode !== 'ai') {
      // The site's navigation links to it first, so it's made in step:
      // the link to it marked as the page shown, the site's data in it.
      let body = text,
        refreshed = [];
      if (sysNode) {
        // (A collection's detail page is reached from its entries, not
        // the navigation.)
        const linked = detail
          ? null
          : await linkNewPage(sysNode.id, name, skip).catch((e) => {
              console.warn('Nav link', e);
              return null;
            });
        refreshed = linked?.keys || [];
        const sysAsset = outputOf(sysNode);
        const sysNow =
          linked?.text || (sysAsset ? await pageText(sysAsset) : null);
        const sources = await readSources(datas);
        // (Pages:) a blank page of a site starts with its navigation and
        // footer, so it's never a dead end.
        if (mode === 'blank' && sysNow) body = withSiteChrome(body, sysNow);
        body = pageInStep(body, {
          system: sysNow
            ? { text: sysNow, node: sysNode.id, feeding: [sysNode.id] }
            : null,
          plain: sources.length ? plainOf(...sources.map((x) => x.data)) : null,
          slug: slugOfName(name),
        });
      }
      const out = await createCode({
        kind: 'page',
        reason: mode === 'duplicate' ? 'duplicate' : 'new',
        name,
        text: body,
        ...(mode === 'duplicate' ? { from: from.id } : {}),
      });
      // (A reply without its run or file: said plainly, nothing placed.)
      if (!out?.job?.id || !out?.asset)
        throw new Error(`${name} couldn’t be made. Try again.`);
      const id = place({
        ...(mode === 'duplicate' ? like : { format: siteFormat, prompt: '' }),
        name,
        jobs: [out.job.id],
        jobId: out.job.id,
        // The collection it shows an entry of, a page per entry.
        ...(detail ? { detail } : {}),
      });
      if (!quietly)
        toast(
          name === stem || !asked
            ? `Added ${name}`
            : `Added ${name}: ${asked} would have had another page’s address.`,
          { quiet: name === stem },
        );
      return { key: id, asset: out.asset, refreshed, name };
    }
    // (The agent's model, else Claude Sonnet 5.6.)
    const model =
      (modelId &&
        makersFor('code').find(
          (m) => m.id === modelId && !unavailable(m, capabilities),
        )) ||
      makersFor('code').find(
        (m) => m.id === 'claude-sonnet-5-6' && !unavailable(m, capabilities),
      ) ||
      makersFor('code').find((m) => !unavailable(m, capabilities));
    if (!model) throw new Error('No model can make a page here yet.');
    const sysAsset = sysNode && outputOf(sysNode);
    const format =
      like.format && !['system', 'data'].includes(like.format)
        ? like.format
        : siteFormat;
    // Its node goes on the canvas once the cost is confirmed, not before.
    let id = null;
    let linking = null;
    const jobId = uid();
    try {
      await generate({
        onStart: () => {
          id = place({
            format,
            name,
            prompt,
            model: model.id,
            jobId,
            jobs: [jobId],
            runs: 1,
          });
          // The site's navigation links to it.
          if (sysNode)
            linking = linkNewPage(sysNode.id, name, skip, {
              footer: links.includes('footer'),
            }).catch((e) => {
              console.warn('Nav link', e);
              return null;
            });
        },
        id: jobId,
        medium: 'code',
        model: model.id,
        prompt,
        // A whole page: thought through at least as much as Balanced.
        ...settingsFor(model, {
          format,
          effort: effort === 'high' ? 'high' : 'medium',
        }),
        // The page it matches, as a reference rather than to edit, and its
        // design system.
        references: [
          ...(sysAsset ? [sysAsset.id] : []),
          ...datas.map((x) => x.asset.id),
          ...(from.mime_type !== SYSTEM_MIME && !isDataAsset(from)
            ? [from.id]
            : []),
        ],
        fresh: true,
        // The skills and links the agent read for it (server/agentMedia.js).
        ...(reads?.length ? { reads } : {}),
        ask: {
          title: `New page: ${name}`,
          detail: `${model.name} makes this page to match ${src?.c.name || from.name}${unsaved ? ' as last saved' : ''}${sysAsset ? ' and its design system' : ''}${datas.length ? ', showing the site’s data' : ''}: the same header, footer, colours and type. It shows in Pages and in the site’s node on the canvas while it’s made.`,
          confirm: 'Make page',
          // (The agent's thread asks, not a dialog, saying which model.)
          ...(approve
            ? { approve: (q) => approve({ ...q, model: model.name }) }
            : {}),
        },
      });
    } catch (e) {
      // It didn't start: its node and link go too.
      if (id) removeWithLinks(id);
      throw e;
    }
    // The open pages its link changed open again on their new versions.
    const linked = linking ? await linking : null;
    // (`footer`: whether the footer links to it, when that was asked for.)
    return {
      key: id,
      jobId,
      name,
      model: model.name,
      refreshed: linked?.keys || [],
      footer: links.includes('footer') ? !!linked?.footer : null,
    };
  }
  /** Node `id` and the links to and from it, as one undoable step. */
  function removeWithLinks(id) {
    record(() => {
      for (const key of [...rowsRef.current.keys()]) {
        const e = contentOf(key);
        if (e?.type === 'edge' && (e.from === id || e.to === id))
          save(key, {}, { remove: true });
      }
      save(id, {}, { remove: true });
    });
  }
  /** Where a page's new design system goes: to its left, where there's
      room. */
  const systemSpot = (page) => {
    const n = byId.get(page.id);
    const x = (n?.x ?? page.c.x) - NODE_W.code - 96,
      y = n?.y ?? page.c.y;
    return freeSpot(x, y, NODE_W.code, PART_H);
  };
  /** The design system feeding page node `id` (a Code node making one),
      read from the canvas as it is this moment. */
  const systemNodeFor = (id, named = null) => {
    let first = null;
    for (const key of rowsRef.current.keys()) {
      const e = contentOf(key);
      if (e?.type !== 'edge' || e.to !== id) continue;
      const c = contentOf(e.from);
      if (!c || kindOf(c) !== 'code' || c.format !== 'system') continue;
      if (!named || e.from === named) return { id: e.from, c };
      first ||= { id: e.from, c };
    }
    return first;
  };
  /* Libraries (design/libraries.js): the workspace's other design systems, on
     this canvas and the others, whose components and variables a site's system
     can take. */
  /** Every design system in the workspace with a file but `except` (a
      site's own): [{ node, canvas, canvasName, here (on this canvas),
      name (its site's), asset }]. */
  async function librariesFor(except) {
    const out = [];
    const add = (id, c, cv) => {
      if (
        !c ||
        id === except ||
        out.some((x) => x.node === id) ||
        c.type !== 'code' ||
        c.format !== 'system'
      )
        return;
      const file = outputOf({ c });
      if (!file || file.archived) return;
      out.push({
        node: id,
        canvas: cv.id,
        canvasName: cv.name || 'Canvas',
        here: cv.id === canvas.id,
        name: libraryName(c.name || file.name),
        asset: file,
      });
    };
    for (const key of rowsRef.current.keys()) add(key, contentOf(key), canvas);
    const others = (canvases || []).filter(
      (x) =>
        x.id !== canvas.id &&
        !x.deleted_at &&
        (!x.workspace_id || x.workspace_id === canvas.workspace_id),
    );
    for (let i = 0; i < others.length; i += 40) {
      const some = others.slice(i, i + 40);
      const { data, error } = await allRows((from, to) =>
        db
          .from('canvas_items')
          .select('id,canvas_id,content')
          .in(
            'canvas_id',
            some.map((x) => x.id),
          )
          .eq('deleted', false)
          .eq('content->>format', 'system')
          .order('id')
          .range(from, to),
      );
      if (error)
        throw new Error(
          'The workspace’s design systems couldn’t be read. Try again.',
        );
      for (const r of data || [])
        add(r.id, r.content, some.find((x) => x.id === r.canvas_id) || {});
    }
    return out.sort(
      (a, b) => Number(b.here) - Number(a.here) || a.name.localeCompare(b.name),
    );
  }
  /** Library `node`'s file as it is now: { node, asset, text, name }, or
      null when it's gone or has none. */
  async function systemLibraryOf(node) {
    let c = contentOf(node);
    if (!c) {
      const { data } = await db
        .from('canvas_items')
        .select('id,canvas_id,content,deleted')
        .eq('id', node)
        .maybeSingle();
      c = data && !data.deleted ? data.content : null;
    }
    if (!c || c.type !== 'code' || c.format !== 'system') return null;
    const file = outputOf({ c });
    if (!file || file.archived) return null;
    const text = await pageText(file);
    return {
      node,
      asset: file,
      text,
      name: libraryName(c.name || systemName(text)),
    };
  }
  /** The nodes linked into node `id`, read from the canvas as it is this
      moment. */
  const linksInto = (id) => {
    const out = [];
    for (const key of rowsRef.current.keys()) {
      const e = contentOf(key);
      if (e?.type === 'edge' && e.to === id) out.push(e.from);
    }
    return out;
  };

  /* ---------- sites ---------- */
  // A site run's page, once made, taken apart into its design system and
  // its data (siteFinish.js), each its own node linked to it; or, when
  // they feed it already, what it added to them. Once per run.
  const finishing = useRef(new Set());
  // Each run being taken apart here, by job: what the page's node shows
  // once it's done (the agent's edit waits for it, agent.settled).
  const siteSettling = useRef(new Map());
  // The runs being taken apart here this moment, by job.
  const settlingNow = useRef(new Set());
  const [, setSettledTick] = useState(0);
  /** Site page node `n`'s newest run's file, when it's still to be taken
      apart here; else null. */
  const toFinish = (n) => {
    if (n.kind !== 'code' || (n.c.format !== 'site' && n.c.format !== 'react'))
      return null;
    const job = n.c.jobId;
    const j = job && jobById.get(job);
    if (
      !j ||
      j.status !== 'completed' ||
      n.c.split === job ||
      finishing.current.has(job)
    )
      return null;
    // A version saved in the Design tab or here isn't a run.
    if (/^(design|sync|restore|create):/.test(j.provider_request_id || ''))
      return null;
    const a = outputOf(n);
    return a && a.storage_path.split('/')[1] === job ? a : null;
  };
  /** Whether node `n`'s newest run is still to be taken apart here, or
      being taken apart: a page just made opens once it's in step with its
      site (designPages `settling`). */
  const settlingPage = (n) =>
    !!editable &&
    !!createCode &&
    n.kind === 'code' &&
    (settlingNow.current.has(n.c.jobId) || !!toFinish(n));
  useEffect(() => {
    if (!editable || !createCode) return;
    for (const n of nodes) {
      const a = toFinish(n);
      if (!a) continue;
      const job = n.c.jobId;
      finishing.current.add(job);
      settlingNow.current.add(job);
      const done = finishSite(n, a, job)
        // Not claimed: looked at again once the canvas has its newest.
        .then(
          (done) => (
            done === false && finishing.current.delete(job),
            done || null
          ),
        )
        .catch((e) => {
          console.warn('A site’s parts couldn’t be made', e);
          toast(
            'This site’s design system and data couldn’t be made apart from its page. Its page is as it was made.',
            { bad: true },
          );
          return null;
        })
        .finally(() => {
          settlingNow.current.delete(job);
          setSettledTick((t) => t + 1);
        });
      siteSettling.current.set(job, done);
      // (Kept a while for an edit landing late; a later try's stays.)
      done.then(() =>
        setTimeout(
          () =>
            siteSettling.current.get(job) === done &&
            siteSettling.current.delete(job),
          60000,
        ),
      );
    }
  });
  /** The pages of the site fed by system node `sysId` (else page `id`
      alone) as their addresses are worked out (previewLinks.js siteSlug):
      [{ id, name, c }], each as its node holds it now (just saved too),
      with `patch` (by node: { name, home, path }) on top. */
  const siteList = (sysId, id, patch = null) =>
    (sysId
      ? pagesFedBy(sysId)
      : [{ id, c: contentOf(id) || byId.get(id)?.c || {} }]
    ).map((p) => {
      const c = {
        ...(contentOf(p.id) || p.c || {}),
        ...(patch?.get(p.id) || {}),
      };
      return {
        id: p.id,
        name: patch?.get(p.id)?.name ?? (c.name || byId.get(p.id)?.name || ''),
        c,
      };
    });
  /** A site's page's address (as its links name it): "" for its home
      page (the one marked so, else named Home or Index, else the first of
      the pages its design system feeds), else its path or its name's slug.
      `renamed`: its address once it has that name; `patch`, as siteList. */
  const siteSlugOf = (id, renamed = null, patch = null) => {
    if (!byId.get(id) && !contentOf(id)) return '';
    const sys = systemNodeFor(id);
    const changes = new Map(patch || []);
    if (renamed != null) changes.set(id, { ...changes.get(id), name: renamed });
    const site = siteList(sys?.id, id, changes);
    const me = site.find((p) => p.id === id);
    return me
      ? siteSlug(site, me)
      : ownSlug({
          name: renamed ?? byId.get(id)?.name,
          c: contentOf(id) || {},
        });
  };
  /** The site fed by system `sysId` with its links to page `id` moved from
      address `from` to `to` (renamed `fromName` → `toName`): the system's
      components and every page, each a new version. */
  async function relinkSite(
    sysId,
    id,
    { from, to, fromName, toName },
    { retitle = null } = {},
  ) {
    // (Its address once renamed: siteSlugOf with the name it's taking.)
    return moveSiteLinks(sysId, [{ id, from, to, fromName, toName }], {
      retitle,
      patch: new Map([[id, { name: toName }]]),
      note: `Links to ${toName}`,
    });
  }
  /* ---------- pages: addresses, the home page, deleting (Pages, Page settings) ----------
     A page's address is its node's `path` (set in its Page settings), else
     its name's slug; the site's home page is the node marked `home`, else
     as before (previewLinks.js siteSlug). Moving a page moves every link
     to it across its site, as renaming one does. */
  /** The site fed by system `sysId` with its links to pages moved
      (`moves`: [{ id, from, to, fromName, toName }], all at once, so two
      pages can trade addresses) in its system's components and every
      page, each page's links to itself marked as the page shown, at its
      address once `patch` (by node, as siteList) is made; each a new
      version. `retitle` ({ id, from, to }): that page's <title>, when it
      was its old name, takes its new one. */
  async function moveSiteLinks(
    sysId,
    moves,
    { patch = null, note = 'Links moved', retitle = null, drop = null } = {},
  ) {
    if (!guard()) return null;
    const sn = byId.get(sysId);
    const sysAsset = sn && outputOf(sn);
    let sysText = sysAsset ? await pageText(sysAsset) : null;
    // `drop`: the slug of a page going, its navigation's links taken out.
    const edit = (t) =>
      drop != null
        ? removeLinks(moveLinks(t, moves), drop)
        : moveLinks(t, moves);
    const nextSys = sysText && edit(sysText);
    // The files changed, by node, for the Design tab to read again.
    const keys = [];
    if (sysText && nextSys !== sysText) {
      keys.push(sysId);
      const out = await saveDesign({
        asset: sysAsset,
        text: nextSys,
        note: note.slice(0, 120),
      });
      const cur = liveNodeOf(sysAsset);
      if (cur && out?.job)
        await save(cur.id, versionOf(cur, out.job, sysAsset));
      if (cur && out?.asset)
        freshSystems.current.set(cur.id, {
          asset: out.asset,
          text: nextSys,
          prev: sysAsset.id,
        });
      sysText = nextSys;
    }
    const site = siteList(sysId, null, patch);
    const moved = new Set(moves.map((m) => m.id));
    let updated = 0;
    for (const p of pagesFedBy(sysId)) {
      const a =
        p.kind === 'asset' ? assetById.get(p.c.assetId) : outputOf({ c: p.c });
      if (
        !a ||
        a.kind !== 'code' ||
        isSvgAsset(a) ||
        isProseAsset(a) ||
        isDataAsset(a) ||
        isPlanAsset(a) ||
        isPostAsset(a) ||
        a.mime_type === SYSTEM_MIME
      )
        continue;
      const me = site.find((x) => x.id === p.id);
      const done = await saveInStep(
        a,
        p.id,
        (before) => {
          if (isReactText(before)) return before;
          let after = edit(before);
          if (sysText) after = syncPage(after, sysText, sysId, linksInto(p.id));
          after = currentLinks(
            after,
            me ? siteSlug(site, me) : siteSlugOf(p.id),
          );
          if (retitle?.id === p.id)
            after = renameTitle(after, retitle.from, retitle.to);
          return after;
        },
        note,
      );
      if (!done) continue;
      keys.push(p.id);
      if (!moved.has(p.id)) updated++;
    }
    return { updated, keys };
  }
  /** Page node `id`'s own file with `edit` (text → text) made, as a new
      version; its node when it changed, else null. */
  async function editPageFile(id, edit, note) {
    const n = byId.get(id);
    const a =
      n && (n.kind === 'asset' ? assetById.get(n.c.assetId) : outputOf(n));
    if (!a?.url || a.kind !== 'code') return null;
    return (await saveInStep(a, id, edit, note)) ? id : null;
  }
  /** Page `a` (on node `nodeId`) brought in step with its site: `step` (its
      text → the text it should have now, or a promise of it) made on it and
      saved as a new version on top of its newest one. A version saved there
      meanwhile (someone's save in Design, an agent's) comes back instead, or
      a moment before this one, with its text, and `step` is made on that in
      turn, so the page doesn't split in two and their change stays in it.
      { out, cur }, or null when there was nothing to change or it couldn't
      be saved. */
  async function saveInStep(a, nodeId, step, note, { quiet = false } = {}) {
    let from = a,
      before = await pageText(a);
    for (let tries = 0; tries < 5; tries++) {
      const after = await step(before);
      if (after === before) return null;
      const { out, cur } = await saveOnNode({
        asset: from,
        text: after,
        reason: 'sync',
        note: String(note).slice(0, 120),
        quiet,
        page: nodeId,
        guard: true,
      });
      const newer = out?.moved || out?.behind;
      if (!newer || typeof out.text !== 'string')
        return out?.asset ? { out, cur } : null;
      before = out.text;
      from = newer;
    }
    return null;
  }
  /** A site's files changed together (breakpoint widths): `pages` ([{ key,
      edit, note }]) each page's own file, `system` (text → text) its design
      system `sysId`'s, its pages brought up to it; each a new version. Files
      open in the Design tab with changes not saved (`unsaved`, by node) wait
      for them. Returns { keys } changed. */
  async function fixSiteFiles(
    sysId,
    { pages = [], system = null, note = 'Changed across the site' } = {},
    { unsaved } = {},
  ) {
    if (!guard()) return null;
    const waiting = [
      ...pages.map((p) => p.key),
      ...(system && sysId ? [sysId] : []),
    ].filter((k) => unsaved?.has(k));
    if (waiting.length)
      throw new Error(
        `Save ${waiting.map((k) => byId.get(k)?.name || 'a page').join(', ')} first.`,
      );
    const keys = [];
    for (const p of pages)
      if (await editPageFile(p.key, p.edit, `${p.note || note}`))
        keys.push(p.key);
    if (system && sysId) {
      const sn = byId.get(sysId);
      const sysAsset = sn && outputOf(sn);
      if (!sysAsset?.url)
        throw new Error('This site’s design system has nothing saved yet.');
      const before = await pageText(sysAsset);
      const text = system(before);
      if (text !== before) {
        const out = await saveDesign({
          asset: sysAsset,
          text,
          note: note.slice(0, 120),
        });
        const cur = liveNodeOf(sysAsset);
        if (cur && out?.job)
          await save(cur.id, versionOf(cur, out.job, sysAsset));
        if (cur && out?.asset)
          freshSystems.current.set(cur.id, {
            asset: out.asset,
            text,
            prev: sysAsset.id,
          });
        keys.push(sysId);
        const r = await updateSystemPages(sysAsset, text, unsaved || new Set());
        keys.push(...r.keys);
      }
    }
    return { keys };
  }
  /** Why the site's links can't change now: a file of it with changes not
      saved in the Design tab (`unsaved`, by node) would put the old ones
      back when it's saved. Null when they can. */
  const unsavedIn = (sysId, unsaved) => {
    const waiting = [sysId, ...pagesFedBy(sysId).map((p) => p.id)].filter((x) =>
      unsaved?.has(x),
    );
    return waiting.length
      ? `Save ${waiting.map((x) => byId.get(x)?.name || 'a page').join(', ')} first: the site’s links change with this.`
      : null;
  };
  /** Page node `id` at address `path` (typed, cleaned to a slug): its node
      keeps the path (none when it's its name's slug), and every link to it
      in its site follows. Returns { to, updated, keys } or throws why not. */
  async function setPagePath(id, path, { unsaved } = {}) {
    if (!guard()) return null;
    const sys = systemNodeFor(id);
    if (!sys || !pagesFedBy(sys.id).some((p) => p.id === id))
      throw new Error('Only a page of a site has an address of its own.');
    const from = siteSlugOf(id);
    if (from === '')
      throw new Error(
        'The home page is at / (index.html). Set another page as the home page to move this one.',
      );
    const to = cleanPath(path);
    if (!to) throw new Error('Type an address, like /menu.');
    if (to === 'index' || to === 'home')
      throw new Error(
        `/${to} is the home page’s address. Use Set as home page instead.`,
      );
    if (to === from) return { to, updated: 0, keys: [] };
    const taken = pagesFedBy(sys.id).find(
      (p) => p.id !== id && siteSlugOf(p.id) === to,
    );
    if (taken)
      throw new Error(
        `${byId.get(taken.id)?.name || 'Another page'} is at /${to} already.`,
      );
    const why = unsavedIn(sys.id, unsaved);
    if (why) throw new Error(why);
    const n = byId.get(id);
    // Its name's own slug: no path of its own, so it follows its name again.
    const own = ownSlug({ name: n?.name, c: {} }) === to ? null : to;
    record(() => save(id, { path: own }));
    const r = await moveSiteLinks(sys.id, [{ id, from, to }], {
      patch: new Map([[id, { path: own }]]),
      note: `${n?.name || 'A page'} at /${to}`,
    });
    return { to, updated: r?.updated || 0, keys: r?.keys || [] };
  }
  // Old versions' texts, by file (a file never changes): read once while
  // the Design tab goes back in time.
  const versionTexts = useRef(new Map());
  /** The site node `id`'s file is part of, as it was while its version
      `row` was current (design/siteMoment.js): { site: false } for a file
      that isn't part of a site, else { site: true, moment, files, keys,
      sysId, dataBy, nameOf }. `unsaved`: files open with changes not yet
      saved, which it waits for. */
  async function siteMomentOf(id, row, { unsaved } = {}) {
    const own = contentOf(id) || byId.get(id)?.c;
    if (!own || !row?.assetId) return { site: false };
    const fileOf = (key) => {
      const c = contentOf(key) || byId.get(key)?.c;
      if (!c) return null;
      const k = kindOf(c);
      return k === 'asset'
        ? assetById.get(c.assetId) || null
        : k === 'code'
          ? outputOf({ c })
          : null;
    };
    const mine = fileOf(id);
    if (!mine) return { site: false };
    const isPage = (a) =>
      !!a &&
      a.kind === 'code' &&
      !isSvgAsset(a) &&
      !isProseAsset(a) &&
      !isDataAsset(a) &&
      !isPlanAsset(a) &&
      !isPostAsset(a) &&
      a.mime_type !== SYSTEM_MIME;
    const type =
      own.format === 'system' || mine.mime_type === SYSTEM_MIME
        ? 'system'
        : isDataAsset(mine)
          ? 'data'
          : isPage(mine)
            ? 'page'
            : null;
    if (!type) return { site: false };
    // The site: its design system, its pages (those the system feeds; else
    // the page, or those the data feeds) and the data feeding them.
    const firstPage = type === 'data' ? pagesFedBy(id)[0]?.id : null;
    const sysId =
      type === 'system'
        ? id
        : systemNodeFor(type === 'page' ? id : firstPage)?.id || null;
    const pageIds = (
      sysId
        ? pagesFedBy(sysId).map((p) => p.id)
        : type === 'page'
          ? [id]
          : pagesFedBy(id).map((p) => p.id)
    ).filter((k) => isPage(fileOf(k)));
    const dataBy = new Map();
    for (const p of pageIds)
      for (const d of dataFeeding(p)) dataBy.set(d.node.id, d.asset);
    if (type === 'data' && !dataBy.has(id)) dataBy.set(id, mine);
    if (!sysId && !dataBy.size) return { site: false };
    const keys = [...(sysId ? [sysId] : []), ...dataBy.keys(), ...pageIds];
    const waiting = keys.filter((k) => unsaved?.has(k));
    if (waiting.length)
      throw new Error(
        `Save ${waiting.map((k) => byId.get(k)?.name || 'a page').join(', ')} first: the whole site goes back with this.`,
      );
    // Each part's file now and its versions, older ones read on until they
    // reach the moment.
    const nameOf = (k) => byId.get(k)?.name || contentOf(k)?.name || '';
    const files = new Map(
      keys.map((k) => [
        k,
        k === sysId ? fileOf(k) : dataBy.get(k) || fileOf(k),
      ]),
    );
    const mineRows = await fileHistory.load(mine);
    const end = endOf(mineRows, row);
    const versionsOf = async (k) => {
      if (k === id) return mineRows;
      let rows = await fileHistory.load(files.get(k));
      for (let i = 0; i < 4 && end; i++) {
        const last = [...rows].reverse().find((x) => 'from' in x);
        if (
          !last?.from ||
          last.kind === 'create' ||
          Date.parse(last.at) < Date.parse(end)
        )
          break;
        const more = await fileHistory.more(last);
        if (!more.length) break;
        rows = [
          ...rows,
          ...more.filter((x) => !rows.some((r) => r.jobId === x.jobId)),
        ];
      }
      return rows;
    };
    const texts = versionTexts.current;
    const read = (r) => {
      if (!texts.has(r.assetId))
        texts.set(
          r.assetId,
          assetOf(r.assetId)
            .then((a) =>
              a
                ? pageText(a)
                : Promise.reject(
                    new Error('A version of this site isn’t there any more.'),
                  ),
            )
            .catch((e) => {
              texts.delete(r.assetId);
              throw e;
            }),
        );
      return texts.get(r.assetId);
    };
    const parts = await Promise.all(
      keys.map(async (k) => {
        const a = files.get(k);
        const t = k === sysId ? 'system' : dataBy.has(k) ? 'data' : 'page';
        const text = await pageText(a);
        return {
          key: k,
          type: t,
          versions: await versionsOf(k),
          text,
          ...(t === 'data'
            ? { kind: dataKind(a.mime_type) || 'json', name: a.name }
            : {}),
          ...(t === 'page'
            ? {
                data: dataFeeding(k).map((d) => d.node.id),
                links: linksInto(k),
                slug: isReactText(text) ? null : siteSlugOf(k),
              }
            : {}),
        };
      }),
    );
    const moment = await siteMoment({ anchor: id, row, parts, read });
    return {
      site: true,
      moment,
      files,
      keys,
      sysId,
      dataBy,
      nameOf,
      types: Object.fromEntries(parts.map((p) => [p.key, p.type])),
    };
  }
  /** The site node `id`'s file is part of as it was while its version
      `row` was current, to look at (nothing saved): { site: false }, or
      { site: true, texts, types, names } by node. */
  async function siteMomentView(id, row) {
    const m = await siteMomentOf(id, row);
    if (!m.site) return m;
    return {
      site: true,
      texts: Object.fromEntries(m.moment.final),
      types: m.types,
      names: Object.fromEntries(m.keys.map((k) => [k, m.nameOf(k)])),
      sysId: m.sysId,
    };
  }
  /** Node `id`'s file back to its version `row`, with the whole site it's
      part of: its design system, its data and every page as they were
      while that version was current, in step with one another
      (siteMomentOf), each a new version (`note` on the file's own,
      `withNote` on the others'). Nothing else follows (each part is put
      back as it was). Returns { site: false } for a file that isn't part
      of a site (restored on its own), else { keys, count, asset, text,
      names }: the files changed, by node, and the file's own new version. */
  async function restoreSite(id, row, { unsaved, note, withNote } = {}) {
    if (!guard()) return null;
    const m = await siteMomentOf(id, row, { unsaved });
    if (!m.site) return m;
    const { moment, files, sysId, dataBy, nameOf } = m;
    // The system first, then the data, then the pages, this file last.
    const order = (w) =>
      w.key === id ? 3 : w.key === sysId ? 0 : dataBy.has(w.key) ? 1 : 2;
    let asset = null,
      text = null;
    const changed = [];
    for (const w of [...moment.writes].sort((a, b) => order(a) - order(b))) {
      const from = files.get(w.key);
      const said = (w.key === id ? note : withNote) || note;
      const { out } = await saveOnNode({
        asset: from,
        ...(w.restore
          ? { restore: w.restore }
          : { text: w.text, reason: 'restore' }),
        ...(said ? { note: said.slice(0, 120) } : {}),
      });
      if (!out?.asset)
        throw new Error(
          `${nameOf(w.key) || 'A file'} couldn’t be restored. Try again.`,
        );
      changed.push(w.key);
      // What pages read meanwhile, until the canvas has the new versions.
      if (w.key === sysId)
        freshSystems.current.set(sysId, {
          asset: out.asset,
          text: w.text,
          prev: from.id,
        });
      else if (dataBy.has(w.key))
        freshData.current.set(w.key, {
          asset: out.asset,
          text: w.text,
          was: from.id,
        });
      if (w.key === id) {
        asset = out.asset;
        text = w.text;
      }
    }
    return {
      site: true,
      keys: changed,
      count: changed.length,
      asset,
      text,
      names: changed
        .filter((k) => k !== id)
        .map(nameOf)
        .filter(Boolean),
    };
  }
  /** Page node `id` as its site's home page, at index.html: it's marked
      so (and no other page is), the page that was home moves to its own
      address, and every link follows the page it led to. Returns { from,
      was, wasAt, keys } or throws why not. */
  async function setHomePage(id, { unsaved } = {}) {
    if (!guard()) return null;
    const sys = systemNodeFor(id);
    const pages = sys ? pagesFedBy(sys.id) : [];
    if (!pages.some((p) => p.id === id))
      throw new Error('Only a page of a site can be its home page.');
    const from = siteSlugOf(id);
    if (from === '') return { keys: [] };
    const why = unsavedIn(sys.id, unsaved);
    if (why) throw new Error(why);
    const old = pages.find((p) => siteSlugOf(p.id) === '');
    // Marked home, the others not; the old home page at its own address.
    const patch = new Map(
      pages.map((p) => [p.id, { home: p.id === id ? true : null }]),
    );
    let wasAt = old
      ? ownSlug({
          name: byId.get(old.id)?.name,
          c: { ...contentOf(old.id), home: null },
        })
      : null;
    // Its own address is another page's (or this page's own, now home):
    // the next free one.
    if (old) {
      const others = new Set(
        pages
          .filter((p) => p.id !== old.id && p.id !== id)
          .map((p) => siteSlugOf(p.id)),
      );
      const base = wasAt;
      for (let k = 2; others.has(wasAt); k++) wasAt = `${base}-${k}`;
      if (wasAt !== ownSlug({ name: byId.get(old.id)?.name, c: {} }))
        patch.set(old.id, { home: null, path: wasAt });
    }
    record(() => {
      for (const [pid, f] of patch)
        if (!!contentOf(pid)?.home !== !!f.home || 'path' in f) save(pid, f);
    });
    const moves = [
      { id, from, to: '' },
      ...(old ? [{ id: old.id, from: '', to: wasAt }] : []),
    ];
    const r = await moveSiteLinks(sys.id, moves, {
      patch,
      note: `${byId.get(id)?.name || 'A page'} is the home page`,
    });
    return {
      from,
      was: old ? byId.get(old.id)?.name || 'The old home page' : null,
      wasAt,
      keys: r?.keys || [],
    };
  }
  /** How many links lead to page node `id` in its site: { nav, other,
      pages } (pages: the names of those whose own content links there). */
  async function pageLinkCount(id) {
    const sys = systemNodeFor(id);
    if (!sys) return { nav: 0, other: 0, pages: [] };
    const slug = siteSlugOf(id);
    const sysAsset = outputOf(byId.get(sys.id) || { c: sys.c });
    const fromSys = sysAsset
      ? linksTo(await pageText(sysAsset).catch(() => ''), slug)
      : { nav: 0 };
    let nav = fromSys.nav,
      other = 0;
    const names = [];
    for (const p of pagesFedBy(sys.id)) {
      if (p.id === id) continue;
      const a =
        p.kind === 'asset' ? assetById.get(p.c.assetId) : outputOf({ c: p.c });
      if (!a?.url) continue;
      const t = await pageText(a).catch(() => '');
      // An instance of the navigation counts once, in the system.
      const doc = new DOMParser().parseFromString(t, 'text/html');
      for (const el of doc.querySelectorAll('[data-fil-component]'))
        el.remove();
      const n = linksTo(doc.documentElement.outerHTML, slug);
      if (n.nav) nav += fromSys.nav ? 0 : n.nav;
      if (n.other) {
        other += n.other;
        names.push(byId.get(p.id)?.name || 'A page');
      }
    }
    return { nav, other, pages: names };
  }
  /** Page node `id` deleted: its node goes as any node deleted on the
      canvas does (its file stays in the library; the toast or ⌘Z on the
      canvas brings it back), and, `unlink`, its site's navigation stops
      linking to it. The home page isn't deleted. `onUndo(run)`: how Undo
      runs `run` (the Design tab holds its files while it does); `run`
      resolves to the files it changed ({ keys }). */
  async function deletePage(
    id,
    { unlink = true, unsaved, onUndo = (run) => run() } = {},
  ) {
    if (!guard()) return null;
    const n = byId.get(id);
    if (!n) return null;
    const sys = systemNodeFor(id);
    const inSite = !!sys && pagesFedBy(sys.id).some((p) => p.id === id);
    const slug = inSite ? siteSlugOf(id) : null;
    if (inSite && slug === '')
      throw new Error(
        'This is the home page. Set another page as the home page first.',
      );
    if (inSite && unlink) {
      const why = unsavedIn(
        sys.id,
        new Set([...(unsaved || [])].filter((x) => x !== id)),
      );
      if (why) throw new Error(why);
    }
    const name = n.name;
    removeWithLinks(id);
    const step = history.current.undo.at(-1);
    let keys = [];
    if (inSite && unlink) {
      const r = await moveSiteLinks(sys.id, [], {
        drop: slug,
        note: `${name} deleted`,
      }).catch((e) => {
        console.warn('Links to a deleted page', e);
        return null;
      });
      keys = r?.keys || [];
    }
    toast(`Deleted ${name}`, {
      quiet: true,
      action: {
        label: 'Undo',
        run: () => {
          if (history.current.undo.at(-1) !== step)
            return toast('It changed since: undo it on the canvas with ⌘Z.', {
              quiet: true,
            });
          onUndo(async () => {
            travel(true);
            if (!inSite || !unlink) return null;
            // Its navigation link back, as a new page gets one, once the
            // canvas has it again (read from the newest render).
            await new Promise((r) => setTimeout(r, 120));
            return latestPages.current
              .linkNewPage(sys.id, name)
              .catch((e) => (console.warn('Nav link', e), null));
          });
        },
      },
    });
    return { keys, name };
  }
  /** A copy of page node `id` as it's saved (its name, the site's
      navigation linking it), below it; as createPage. */
  async function duplicatePage(id, o = {}) {
    const n = byId.get(id);
    const a =
      n && (n.kind === 'asset' ? assetById.get(n.c.assetId) : outputOf(n));
    if (!a?.url) throw new Error('This page has nothing saved to copy yet.');
    const text = await pageText(a);
    const sys = systemNodeFor(id);
    // Its title, when it was the page's name, is the copy's name (and
    // follows it when it's renamed).
    return createPage({
      mode: 'duplicate',
      from: a,
      name: `${n.name} copy`,
      text: renameTitle(text, n.name, `${n.name} copy`),
      system: sys?.id || null,
      on: id,
      ...o,
    });
  }
  /** Every page system `sysAsset` (its new version, `text`) feeds, brought
      up to its tokens and components (components.js syncPage), its links
      to itself still the current page's, each as a new version; pages open
      with unsaved changes (`skip`, by node) are left alone. */
  async function updateSystemPages(
    sysAsset,
    text,
    skip = new Set(),
    page = null,
  ) {
    const sn = nodeOfPage(sysAsset, page);
    if (!sn) throw new Error('This design system isn’t on the canvas.');
    if (!guard()) return { updated: 0, skipped: [], keys: [], total: 0 };
    const fed = pagesFedBy(sn.id);
    const keys = [],
      skipped = [];
    for (const p of fed) {
      const a =
        p.kind === 'asset' ? assetById.get(p.c.assetId) : outputOf({ c: p.c });
      if (
        !a ||
        a.kind !== 'code' ||
        isSvgAsset(a) ||
        isProseAsset(a) ||
        isDataAsset(a) ||
        isPlanAsset(a) ||
        isPostAsset(a)
      )
        continue;
      const name = byId.get(p.id)?.name || p.c.name || a.name;
      if (skip.has(p.id)) {
        skipped.push(name);
        continue;
      }
      const done = await saveInStep(
        a,
        p.id,
        async (before) => {
          let after = syncPage(before, text, sn.id, linksInto(p.id));
          if (after !== before) {
            // Its content from its data again, and its own link the current one.
            const sources = await readSources(dataFeeding(p.id));
            if (sources.length)
              after = syncData(after, plainOf(...sources.map((s) => s.data)));
            after = currentLinks(after, siteSlugOf(p.id));
          }
          return after;
        },
        `Updated from ${systemName(text)}`,
      );
      if (!done) continue;
      keys.push(p.id);
    }
    return { updated: keys.length, skipped, keys, total: fed.length };
  }
  /** Page `asset`'s whole site, downloaded as a zip: each page as its
      address (index.html, about.html), their library pictures in images/,
      the data feeding them in data/, and their design system's export in
      design-system/. */
  async function downloadSite(asset, page = null) {
    const node = nodeOfPage(asset, page);
    if (!node) throw new Error('This page isn’t on the canvas.');
    const own = await pageText(
      asset.url ? asset : outputOf(byId.get(node.id) || node) || asset,
    );
    const mimeOf = (id) => assetById.get(id)?.mime_type || null;
    if (isReactText(own)) {
      const name = await downloadApp(own, {
        title: byId.get(node.id)?.name || node.c.name || asset.name,
        workspaceId,
        mimeOf,
      });
      return toast(
        `Downloaded ${name}.zip, a Vite project: npm install, then npm run dev.`,
        { quiet: true },
      );
    }
    const sys = systemNodeFor(node.id);
    const pages = sys
      ? pagesFedBy(sys.id)
      : [{ id: node.id, kind: node.kind, c: node.c }];
    let files = {};
    // Detail pages' own pages, one folder down (products/<slug>.html).
    const deep = new Set();
    for (const p of pages) {
      const a =
        p.kind === 'asset' ? assetById.get(p.c.assetId) : outputOf({ c: p.c });
      if (
        !a ||
        a.kind !== 'code' ||
        isSvgAsset(a) ||
        isProseAsset(a) ||
        isDataAsset(a) ||
        isPlanAsset(a) ||
        isPostAsset(a) ||
        a.mime_type === SYSTEM_MIME
      )
        continue;
      const text = await pageText(a);
      // Its data as it goes out: no drafts, no entry before its time.
      const live = async () =>
        plainOf(
          ...(await readSources(dataFeeding(p.id))).map((s) =>
            liveData(s.data),
          ),
        );
      if (detailOf(text)) {
        // A collection's detail page: a page per entry.
        for (const e of detailPages(text, await live(), { relink: false })) {
          files[e.path] = e.html;
          deep.add(e.path);
        }
        continue;
      }
      // A paged list: a page for each of its pages after the first
      // (blog/page/2.html), its pager linking them.
      const slug = siteSlugOf(p.id) || '';
      let own = text;
      if (bindsData(text)) {
        const plain = await live();
        own = withLoadMore(syncData(text, plain, { here: slug }));
        for (const e of pagedPages(own, plain, slug)) {
          files[e.path] = e.html;
          deep.add(e.path);
        }
      }
      files[`${slug || 'index'}.html`] = own;
    }
    const pageCount = Object.keys(files).length;
    // What plays their motion and interactions goes with them.
    for (const path of Object.keys(files))
      files[path] = withInteractions(withMotion(files[path]));
    // The data, its pictures as the pages show them (from the site's root).
    for (const src of dataFeeding(node.id))
      files[
        `data/${dataKey(src.node.c.name || 'data')}.${dataKind(src.asset.mime_type) || 'json'}`
      ] = await pageText(src.asset);
    files = await withPictures(files, { workspaceId, mimeOf });
    // …and from a folder down (two for a list's pages), for the entries'
    // pages.
    for (const path of deep)
      files[path] = relinkAt(
        files[path],
        '../'.repeat(path.split('/').length - 1),
      );
    const sysAsset = sys && outputOf({ c: sys.c });
    if (sysAsset)
      for (const [k, v] of Object.entries(
        exportFiles(await pageText(sysAsset)),
      ))
        files[`design-system/${k}`] = v;
    const name =
      (sys?.c.name || byId.get(node.id)?.name || 'site')
        .replace(/\s*(design\s+)?system$/i, '')
        .replace(/[^\w -]+/g, '')
        .trim()
        .replace(/\s+/g, '-') || 'site';
    saveZip(files, name);
    toast(
      `Downloaded ${name}.zip: ${pageCount === 1 ? '1 page' : `${pageCount} pages`}, ready for any web host.`,
      { quiet: true },
    );
  }
  /** A picture from the computer for a page or its data (the Design tab's
      image picker): into the library as a file dropped on the canvas goes. Its
      asset, or null. */
  function uploadPicture(file, options) {
    if (!/^image\//.test(file?.type || '')) {
      toast('Choose a picture: PNG, JPEG, WebP, GIF or SVG.', { bad: true });
      return Promise.resolve(null);
    }
    const why = tooBig(file, undefined);
    if (why) {
      toast(why, { bad: true });
      return Promise.resolve(null);
    }
    return new Promise((done) =>
      dropFiles(
        [file],
        (added) => done(added?.[0] || null),
        () => done(null),
        options,
      ),
    );
  }
  /** A picture or a video dropped on a page in the Design tab: into the
      library, as a page's pictures are, its asset back. */
  function uploadMedia(file) {
    if (/^image\//.test(file?.type || ''))
      return uploadPicture(file, { quiet: true });
    if (!/^video\//.test(file?.type || '')) return Promise.resolve(null);
    const why = tooBig(file, undefined);
    if (why) {
      toast(why, { bad: true });
      return Promise.resolve(null);
    }
    return new Promise((done) =>
      dropFiles(
        [file],
        (added) => done(added?.[0] || null),
        () => done(null),
        { quiet: true },
      ),
    );
  }
  /** Pictures a page pasted from another site shows (the Design tab's
      paste from the web, design/webPaste.js), by address: each fetched as
      a pasted link is (by the browser, else the server) and added to the
      library quietly. Their assets in the same order, null for any that
      couldn't be. */
  async function importPictures(urls) {
    const one = async (url) => {
      try {
        let file;
        if (/^data:/i.test(url)) {
          const blob = await (await fetch(url)).blob();
          const ext =
            { 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' }[blob.type] ||
            blob.type.split('/')[1] ||
            'png';
          file = new File([blob], `Pasted picture.${ext}`, { type: blob.type });
        } else
          file = (
            await fileFromLink(url, {
              workspaceId: canvas.workspace_id,
              canvasId: canvas.id,
              api,
              htmlText,
            })
          ).file;
        if (!/^image\//.test(file?.type || '') || tooBig(file, undefined))
          return null;
        return await new Promise((done) =>
          dropFiles(
            [file],
            (added) => done(added?.[0] || null),
            () => done(null),
            { quiet: true },
          ),
        );
      } catch {
        return null;
      }
    };
    // A few at a time.
    const out = [];
    for (let i = 0; i < urls.length; i += 4)
      out.push(...(await Promise.all(urls.slice(i, i + 4).map(one))));
    return out;
  }
  /** The page of `from`'s site (the pages its design system feeds, else
      it alone) that link `href` opens, or null. */
  const sitePage = (href, from, on = null) => {
    const node = from && nodeOfPage(from, on);
    if (!node) return null;
    const sys = systemNodeFor(node.id);
    const ids = new Set(sys ? pagesFedBy(sys.id).map((p) => p.id) : [node.id]);
    const list = designPages().filter(
      (p) => p.kind === 'page' && p.asset && ids.has(p.key),
    );
    // An entry's own page: its collection's detail page.
    const e = entryLinkOf(href);
    const dp = e && list.find((p) => p.detail === e.collection);
    return dp ? dp.asset : linkedPage(href, list)?.asset || null;
  };
  // (Pages:) these as the newest render has them, for what runs later
  // (a deleted page's Undo).
  const latestPages = useRef(null);
  latestPages.current = { linkNewPage: (...a) => linkNewPage(...a) };
  /** A new page of the site fed by system node `sysId`: a link to it in
      the site's navigation (its nav component), and every page brought up
      to it. */
  async function linkNewPage(
    sysId,
    name,
    skip = new Set(),
    { footer: inFooter = false } = {},
  ) {
    const sn = byId.get(sysId);
    const sysAsset = sn && outputOf(sn);
    if (!sysAsset) return null;
    const text = await pageText(sysAsset);
    const slug = pageSlug(name).replace(/-page$/, '');
    if (!slug) return null;
    const navNext = withNavLink(text, { name, slug });
    let next = navNext || text;
    // Its footer's link too, when it was asked for (`footer`: whether the
    // footer links to it now; false when the site's footer isn't one of its
    // components, which links can be added to).
    let footer = null;
    let footed = null;
    if (inFooter) {
      footed = withFooterLink(next, { name, slug });
      footer = !!footed || footerLinks(next, slug);
      if (footed) next = footed;
    }
    // The footer's links to parts of the home page lead there from the new
    // page too, as the navigation's do.
    const homed = withFooterHome(next);
    if (homed) next = homed;
    if (next === text) return { text, keys: [], skipped: [], footer };
    const where =
      navNext && footed
        ? 'the navigation and the footer'
        : navNext
          ? 'the navigation'
          : footed
            ? 'the footer'
            : null;
    const out = await saveDesign({
      asset: sysAsset,
      text: next,
      note: (where
        ? `A link to ${name} in ${where}`
        : 'The footer’s links to the home page’s parts'
      ).slice(0, 120),
    });
    const cur = liveNodeOf(sysAsset);
    if (cur && out?.job) await save(cur.id, versionOf(cur, out.job, sysAsset));
    if (cur && out?.asset)
      freshSystems.current.set(cur.id, {
        asset: out.asset,
        text: next,
        prev: sysAsset.id,
      });
    const r = out?.asset
      ? await updateSystemPages(out.asset, next, skip)
      : null;
    return {
      text: next,
      keys: r?.keys || [],
      skipped: r?.skipped || [],
      footer,
    };
  }
  /** What the run that made `asset` said it did (agentReply.js
      replyAccount), kept beside its file; null without one. */
  const runAccount = (asset) =>
    db
      ? db.storage
          .from('library')
          .download(asset.storage_path.replace(/[^/]+$/, ACCOUNT_FILE))
          .then(({ data }) => (data ? data.text() : null))
          .then((t) => (t ? readAccount(t) : null))
          .catch(() => null)
      : Promise.resolve(null);
  async function finishSite(n, asset, job) {
    // Claimed on the version read: another tab, or an agent, that took it
    // apart first changed it, and this one lets it be.
    const claimed = await save(
      n.id,
      { split: job },
      { expected: rowsRef.current.get(n.id)?.version ?? 0, quiet: true },
    );
    if (!claimed) return false;
    const text = await pageText(asset);
    const sysNode = systemNodeFor(n.id);
    let sysAsset = sysNode && outputOf({ c: sysNode.c });
    let sysText = sysAsset ? await pageText(sysAsset) : null;
    // Every data file feeding it, in order: an app's data block is all of
    // them, merged.
    const datas = await Promise.all(
      dataFeeding(n.id).map(async (d) => ({
        ...d,
        text: await pageText(d.asset).catch(() => null),
      })),
    );
    const src = datas[0] || null;
    let dataText = src?.text ?? null;
    // A part's new version on its node: a file node shows the new file.
    const onNode = async (was, out) => {
      const cur = liveNodeOf(was);
      if (cur && out?.asset)
        await save(
          cur.id,
          cur.kind === 'asset'
            ? { assetId: out.asset.id }
            : versionOf(cur, out.job, was),
        );
      return cur;
    };
    // An edit of the page (the agent's, a steer) that changed its colours
    // or an app's content: those go into its design system and each data
    // file first, every other page following once, so bringing it in step
    // below keeps them.
    const from = jobById.get(job)?.source_asset;
    // What the agent's reply changed in the site's data and design system
    // themselves (agentReply.js siteChanges), kept beside its file, and
    // what of it couldn't be made.
    const told =
      from && from !== asset.id
        ? await runAccount(asset).then((a) => a?.site || null)
        : null;
    const refused = [];
    let toldDone = false;
    // The system before the agent's own changes to it: what the page's
    // instances are told apart from (markOwnIn), so a main it changed is
    // followed, not taken for each instance's own change.
    let sysBefore = sysText;
    if (
      from &&
      from !== asset.id &&
      (sysText || datas.some((d) => d.text != null))
    ) {
      const was = await (
        assetById.get(from)?.url
          ? Promise.resolve(assetById.get(from))
          : assetOf?.(from)
      )
        .then((a) => (a ? pageText(a) : null))
        .catch(() => null);
      const by = `from ${n.c.name || 'its page'}`;
      let sysOut = null;
      const dataOuts = [];
      let sysNext =
        was && sysText
          ? editedParts(text, was, { systemText: sysText }).system
          : null;
      if (sysNext) sysBefore = sysNext;
      if (told?.system && sysText) {
        const r = changeSystem(sysNext ?? sysText, told.system);
        refused.push(...r.failed);
        if (r.done.length) {
          sysNext = r.text;
          toldDone = true;
        }
      }
      if (sysNext && sysAsset) {
        const out = await saveDesign({
          asset: sysAsset,
          text: sysNext,
          note: `${told?.system ? 'Changed' : 'Colours and type'} ${by}`.slice(
            0,
            120,
          ),
        });
        const cur = await onNode(sysAsset, out);
        if (cur && out?.asset) {
          freshSystems.current.set(cur.id, {
            asset: out.asset,
            text: sysNext,
            prev: sysAsset.id,
          });
          sysOut = out.asset;
          sysAsset = out.asset;
        }
        sysText = sysNext;
      }
      // Its data changes, each in the file that has its collection.
      const toldData = told?.data
        ? changesByFile(
            told.data,
            datas.map((d) => {
              try {
                return d.text == null
                  ? []
                  : readData(
                      d.text,
                      dataKind(d.asset.mime_type) || 'json',
                      d.asset.name,
                    ).collections.map((c) => c.key);
              } catch {
                return [];
              }
            }),
          )
        : [];
      for (const [i, d] of datas.entries()) {
        if (d.text == null) continue;
        // (A collection it added goes in its first data.)
        let next = was
          ? editedParts(text, was, {
              data: {
                text: d.text,
                kind: dataKind(d.asset.mime_type),
                name: d.asset.name,
              },
              adds: i === 0,
            }).data
          : null;
        if (toldData[i] && Object.keys(toldData[i]).length) {
          try {
            const kind = dataKind(d.asset.mime_type) || 'json';
            const r = changeDataEach(
              readData(next ?? d.text, kind, d.asset.name),
              toldData[i],
              { name: d.node.c.name || d.asset.name, create: i === 0 },
            );
            refused.push(...r.failed);
            if (r.done.length) {
              const t = writeData(r.data);
              if (t !== (next ?? d.text)) {
                next = t;
                toldDone = true;
              }
            }
          } catch (e) {
            refused.push(e.message);
          }
        }
        if (!next) continue;
        const out = await saveDesign({
          asset: d.asset,
          text: next,
          note: `Content ${by}`.slice(0, 120),
        });
        await onNode(d.asset, out);
        if (out?.asset) {
          // What pages read it as until the canvas has it (readSources).
          freshData.current.set(d.node.id, {
            asset: out.asset,
            text: next,
            was: d.asset.id,
          });
          dataOuts.push({ asset: out.asset, text: next });
          d.asset = out.asset;
        }
        d.text = next;
      }
      // The other pages, each once: those its system feeds (with their
      // data as it is now), then those only its data feeds.
      const skip = new Set([n.id]);
      if (sysOut)
        for (const k of (
          await updateSystemPages(sysOut, sysText, skip).catch((e) =>
            console.warn('Pages after a system edit', e),
          )
        )?.keys || [])
          skip.add(k);
      for (const d of dataOuts)
        for (const k of (
          await updateDataPages(d.asset, d.text, skip).catch((e) =>
            console.warn('Pages after a data edit', e),
          )
        )?.keys || [])
          skip.add(k);
      dataText = src?.text ?? dataText;
    }
    if (refused.length)
      toast(
        `${refused.length === 1 ? 'One change' : `${refused.length} changes`} the agent asked for in the site couldn’t be made: ${refused.slice(0, 2).join(' ')}`,
        { bad: true },
      );
    if (!hasSiteParts(text)) {
      // An edit of a page already apart from its parts: what it gave its
      // instances of their own (each card a drawing of its own) marked as
      // theirs, so updates from their mains keep it. That's the version
      // the edit lands as.
      let marked =
        from && from !== asset.id && sysText
          ? markOwnIn(text, sysBefore || sysText)
          : text;
      // A page made new for the site (the agent's new page) was made from
      // the system as it was when it started, before the navigation linked
      // it (linkNewPage), and the pages brought up to that passed it by
      // while it was made: in step now, its own link the current one.
      const made =
        !from &&
        n.c.format === 'site' &&
        !!sysNode &&
        !!sysText &&
        !isReactText(text);
      // The page in step with what the agent changed in the system and
      // data, as every other page is.
      if (toldDone || made) {
        if (sysNode && sysText)
          marked = syncPage(marked, sysText, sysNode.id, linksInto(n.id));
        const plain = (() => {
          try {
            return plainOf(
              ...datas
                .filter((d) => d.text != null)
                .map((d) =>
                  readData(
                    d.text,
                    dataKind(d.asset.mime_type) || 'json',
                    d.asset.name,
                  ),
                ),
            );
          } catch {
            return null;
          }
        })();
        if (plain) marked = syncData(marked, plain);
      }
      if (made) {
        const slug = siteSlugOf(n.id);
        marked = currentLinks(marked, slug);
        // Its own links to parts of the home page it doesn't have (the
        // hero's #early-access, from the page it was made to match) go to
        // them there.
        const home =
          slug !== '' &&
          pagesFedBy(sysNode.id).find(
            (p) => p.id !== n.id && siteSlugOf(p.id) === '',
          );
        const homeAsset =
          home &&
          (home.kind === 'asset'
            ? assetById.get(home.c.assetId)
            : outputOf({ c: home.c }));
        const homeText = homeAsset
          ? await pageText(homeAsset).catch(() => null)
          : null;
        if (homeText) marked = homeLinks(marked, placesOf(homeText));
      }
      if (marked === text) return;
      const out = await saveDesign({
        asset,
        text: marked,
        reason: 'sync',
        note:
          toldDone || made
            ? 'In step with its design system and data'
            : 'Each instance’s own changes kept',
      });
      const cur = liveNodeOf(asset);
      if (cur && out?.job)
        await save(cur.id, { ...versionOf(cur, out.job, asset), split: job });
      return out?.asset ? { asset: out.asset, text: marked } : undefined;
    }
    const site = /<title>([^<]*)<\/title>/i
      .exec(text)?.[1]
      ?.split(/\s[—–|·-]\s/)[0]
      ?.trim()
      .replace(/&amp;/g, '&');
    const name = (
      n.c.name && !/^(code|website|site|page)( \d+)?$/i.test(n.c.name)
        ? n.c.name
        : site || 'Site'
    ).slice(0, 60);
    const r = splitSite(text, {
      name,
      systemText: sysText,
      data: src
        ? { text: dataText, kind: dataKind(src.asset.mime_type) }
        : null,
    });
    let sysId = sysNode?.id || null,
      sysFinal = sysText;
    const spot = systemSpot(n);
    if (r.system?.created) {
      const out = await createCode({
        kind: 'system',
        reason: 'extract',
        name: `${name} system`,
        text: r.system.text,
        from: asset.id,
        note: `Made with ${name}`,
      });
      record(() => {
        const placed = placeNode(
          'code',
          spot,
          [],
          {
            format: 'system',
            name: `${name} system`,
            prompt: `${name} design system`,
            jobs: [out.job.id],
            jobId: out.job.id,
          },
          { quiet: true },
        );
        sysId = placed?.id || null;
        if (sysId)
          save(
            uid(),
            { type: 'edge', from: sysId, to: n.id },
            { create: true },
          );
      });
      if (sysId)
        freshSystems.current.set(sysId, {
          asset: out.asset,
          text: r.system.text,
        });
      sysFinal = r.system.text;
    } else if (r.system?.added && sysAsset) {
      const out = await saveDesign({
        asset: sysAsset,
        text: r.system.text,
        note: `Components from ${name}`.slice(0, 120),
      });
      const cur = liveNodeOf(sysAsset);
      if (cur && out?.job)
        await save(cur.id, versionOf(cur, out.job, sysAsset));
      if (cur && out?.asset)
        freshSystems.current.set(cur.id, {
          asset: out.asset,
          text: r.system.text,
          prev: sysAsset.id,
        });
      sysFinal = r.system.text;
    }
    let dataFinal = dataText,
      dataAsset = src?.asset || null;
    if (r.data?.created) {
      const out = await createCode({
        kind: 'data',
        format: 'json',
        reason: 'extract',
        name: `${name} data`,
        text: r.data.text,
        from: asset.id,
        note: `Made with ${name}`,
      });
      const at = freeSpot(
        spot[0],
        spot[1] + PART_H + GRID * 2,
        NODE_W.code,
        PART_H,
      );
      record(() => {
        const placed = placeNode(
          'code',
          at,
          [],
          {
            format: 'data',
            name: `${name} data`,
            prompt: `${name} data`,
            jobs: [out.job.id],
            jobId: out.job.id,
          },
          { quiet: true },
        );
        if (placed?.id)
          save(
            uid(),
            { type: 'edge', from: placed.id, to: n.id },
            { create: true },
          );
      });
      dataFinal = r.data.text;
      dataAsset = out.asset;
    } else if (r.data?.added && src) {
      const out = await saveDesign({
        asset: src.asset,
        text: r.data.text,
        note: `Collections from ${name}`.slice(0, 120),
      });
      await onNode(src.asset, out);
      dataFinal = r.data.text;
      if (out?.asset) dataAsset = out.asset;
    }
    // The page: its tokens and components the system's, its content the
    // data's.
    let page = r.page;
    if (sysId && sysFinal)
      page = syncPage(
        nameSystem(page, sysId),
        sysFinal,
        sysId,
        linksInto(n.id),
      );
    // A React app reads its data from its own block, kept as the data's.
    const react = isReactText(page);
    if (!react) page = currentLinks(page, siteSlugOf(n.id));
    if (dataFinal && dataAsset) {
      try {
        // (With the other data feeding it, as the app reads them all.)
        const rest = datas.slice(1).flatMap((d) => {
          try {
            return d.text == null
              ? []
              : [
                  readData(
                    d.text,
                    dataKind(d.asset.mime_type) || 'json',
                    d.asset.name,
                  ),
                ];
          } catch {
            return [];
          }
        });
        const plain = plainOf(
          readData(
            dataFinal,
            dataKind(dataAsset.mime_type) || 'json',
            dataAsset.name,
          ),
          ...rest,
        );
        page = react ? withReactData(page, plain) : syncData(page, plain);
      } catch {
        /* the data doesn't read: the page keeps its values */
      }
    }
    // A React app's runtime as the studio writes it.
    if (react) page = withRuntime(page);
    const out = await saveDesign({
      asset,
      text: page,
      reason: 'sync',
      note: from
        ? 'In step with its design system and data'
        : 'Its design system and data are files of their own now',
    });
    const cur = liveNodeOf(asset);
    // Named for what it is, unless it has a name of its own: an app by its
    // site's, a site's first page Home.
    // (Its name as it is now: one typed meanwhile stays.)
    const now = cur?.c.name ?? n.c.name;
    const own = now && !/^(code|website|site|page)( \d+)?$/i.test(now);
    const others = sysId && pagesFedBy(sysId).some((p) => p.id !== n.id);
    let rename = own ? null : react ? name : others ? null : 'Home';
    if (rename && nodes.some((m) => m.id !== n.id && m.name === rename))
      rename = null;
    if (cur && out?.job)
      await save(cur.id, {
        ...versionOf(cur, out.job, asset),
        split: job,
        ...(rename ? { name: rename } : {}),
      });
    // What the page is now, which it returns: { asset, text }.
    const settled = out?.asset ? { asset: out.asset, text: page } : null;
    const made = [
      r.system?.created && 'design system',
      r.data?.created && 'data',
    ].filter(Boolean);
    const added = [
      r.system?.added &&
        `${r.system.added.length} ${r.system.added.length === 1 ? 'component' : 'components'}`,
      r.data?.added && `${r.data.added.join(', ')}`,
    ].filter(Boolean);
    // Content written into the page with no data to hold it.
    const lost = !r.data && !src && r.dataIssue;
    // An edit's own thread says it's done.
    if (from && !made.length && !added.length && !lost) return settled;
    toast(
      (made.length
        ? `${name}’s ${made.join(' and ')} ${made.length > 1 ? 'are' : 'is'} on the canvas, linked to it: change them and every page follows.`
        : added.length
          ? `${name} added ${added.join(' and ')} to the site.`
          : `${name} is ready.`) +
        (lost
          ? react
            ? r.dataIssue === 'unreadable'
              ? ' Its data couldn’t be read, so it has no data node: the app shows the error until its data block is put right.'
              : ' It came with no data, so it has no data node.'
            : ` Its content stays written in the page: ${r.dataIssue === 'unreadable' ? 'the data with it couldn’t be read' : 'it came with no data'}.`
          : ''),
      { quiet: !lost },
    );
    return settled;
  }

  /** Whether page `web`'s site lets other sites frame it: read by the
      browser, it can't see what it says, and the server can. Null if not
      known. */
  async function framedSite(web) {
    if (web.framed != null) return web.framed;
    const seen = await api('fetchLink', {
      url: web.url,
      workspaceId: canvas.workspace_id,
      canvasId: canvas.id,
    }).catch(() => null);
    return typeof seen?.frameable === 'boolean' ? seen.frameable : null;
  }
  /** A pasted web page as a Clone: a copy of its HTML kept in Fil, with a
      document of its text for prompts, shown as that copy and never as the
      site (src/backend/links.js, webNodes.js). */
  async function addWeb(web, at, more) {
    if (!guard()) return;
    const page = new File([web.html], `${web.title}.html`, {
      type: 'text/html',
    });
    let doc;
    try {
      const why = tooBig(page, undefined);
      if (why) throw new Error(why);
      doc = await readDoc(
        new File([web.text], web.title, { type: 'text/plain' }),
        undefined,
      );
    } catch (e) {
      return toast(e.message, { bad: true });
    }
    dropFiles(
      [page],
      (added) => {
        addDoc(
          {
            ...doc,
            mime: 'text/html',
            url: web.url,
            pageId: added[0]?.id,
            ...more,
          },
          at,
        );
        toast(`Cloned ${siteName(web.url)}`);
      },
      undefined,
      { quiet: true },
    );
  }
  /** Uploads `files`, each shown at once where its node will land, from
      the file itself, until its node takes the spot. A picture keeps
      showing from the file, so the node appears without loading it back.
      `then(nodes, added)` hears the nodes made ({ id, kind, x, y, w }) and
      their files, in the order given (null for one that didn't upload). */
  // `raw`: kept as their bytes, library files of kind 'file' (a Lottie, a
  // Rive file).
  function receive(
    files,
    at,
    rowH,
    { shown = false, more = null, then = null, raw = false } = {},
  ) {
    const [cx, cy] = at || center();
    const w = NODE_W.asset,
      h = EST_H.asset;
    // With `rowH` (a PDF's pages), in order, in rows of up to five that far
    // apart, as one block in a free spot.
    const cols = Math.min(files.length, 5),
      dx = Math.ceil((w + GRID) / GRID) * GRID,
      dy = Math.ceil((rowH + GRID) / GRID) * GRID,
      bw = (cols - 1) * dx + w,
      bh = (Math.ceil(files.length / cols) - 1) * dy + rowH;
    const block =
      rowH &&
      (at
        ? freeSpot(cx, cy, bw, bh)
        : freeSpot(cx - bw / 2, cy - bh / 2, bw, bh)
      ).map(snapGrid);
    const held = files.map((f, i) => {
      const [x, y] = block
        ? [block[0] + (i % cols) * dx, block[1] + Math.floor(i / cols) * dy]
        : at
          ? freeSpot(cx, cy, w, h)
          : freeSpot(cx - w / 2, cy - h / 2, w, h);
      const kind = raw
        ? 'file'
        : f.type.startsWith('image/')
          ? 'image'
          : f.type.startsWith('video/')
            ? 'video'
            : audioMime(f)
              ? 'audio'
              : /\.glb$/i.test(f.name)
                ? '3d'
                : 'code';
      return {
        id: uid(),
        x: snapGrid(x),
        y: snapGrid(y),
        w,
        name: f.name,
        size: f.size,
        kind,
        // Not an SVG: a link to the file itself would open as a page on
        // this site, scripts and all. It shows once uploaded.
        url:
          ['image', 'video'].includes(kind) && !isSvg(f)
            ? URL.createObjectURL(f)
            : null,
      };
    });
    setArrivals((list) => [...list, ...held]);
    const done = (added = []) => {
      const ids = new Set(held.map((f) => f.id));
      setArrivals((list) => list.filter((f) => !ids.has(f.id)));
      const placed = held.map((f, i) => {
        const a = added[i];
        if (a && f.kind === 'image') keepPreview(a.id, f.url);
        else if (f.url) URL.revokeObjectURL(f.url);
        const id = a ? addAsset(a, [f.x, f.y], true, more) : null;
        return id
          ? { id, kind: 'asset', x: f.x, y: f.y, w: NODE_W.asset }
          : null;
      });
      then?.(
        placed,
        held.map((f, i) => added[i] || null),
      );
      // A capture from the browser: in view, picked, and a note away.
      const last = held.findLast((f, i) => added[i]);
      if (shown && last) {
        centerOn({ x: last.x, y: last.y, w: last.w, h: EST_H.asset });
        toast(
          held.length === 1
            ? `Added ${last.name}`
            : `Added ${held.length} files`,
          {
            action: {
              label: 'Annotate',
              run: () => {
                chooseTool('annotate');
                toast('Click the page where a note goes.', { quiet: true });
              },
            },
          },
        );
      }
    };
    // A capture says it's added itself, with Annotate.
    dropFiles(
      files,
      done,
      () => done(),
      shown || raw
        ? {
            ...(shown ? { quiet: true } : null),
            ...(raw ? { raw: true } : null),
          }
        : undefined,
    );
  }
  function insertTemplate(cat, t) {
    // As one undoable step.
    return record(() => placeTemplate(cat, t));
  }
  /** The toolbar's Templates (templates.js): each group's templates, a
      prompt wired into the node it's for. */
  const templatesMenu = (anchor) =>
    openMenu(
      anchor,
      [
        { h: 'Add a prompt and its node' },
        ...TEMPLATES.map((cat) => ({
          label: cat.name,
          sub:
            cat.items.length > 3
              ? `${cat.items[0].name}, ${cat.items[1].name} and ${cat.items.length - 2} more`
              : cat.items.map((t) => t.name).join(', '),
          icon: cat.icon,
          items: cat.items.map((t) => ({
            v: cat.id + ':' + t.id,
            label: t.name,
            sub:
              t.medium === 'code'
                ? t.format === 'post'
                  ? 'Social post'
                  : 'Website'
                : [KLABEL[t.medium], t.ar].filter(Boolean).join(' · '),
            icon: KICON[t.medium],
            color: KCOL[t.medium],
          })),
        })),
      ],
      (v) => {
        const [c, id] = String(v).split(':');
        const cat = TEMPLATES.find((x) => x.id === c);
        const t = cat?.items.find((x) => x.id === id);
        if (t) insertTemplate(cat, t);
      },
      { find: 'Find a template' },
    );
  function placeTemplate(cat, t) {
    if (!guard()) return;
    const pw = NODE_W.text,
      gw = NODE_W[t.medium],
      gh = EST_H[t.medium];
    const [cx, cy] = center();
    let [x, y] = freeSpot(
      cx - (pw + 72 + gw) / 2,
      cy - gh / 2,
      pw + 72 + gw,
      gh,
    );
    x = snapGrid(x);
    y = snapGrid(y);
    const p = uid(),
      g = uid();
    save(
      p,
      {
        ...fresh('text'),
        name: `${t.name} prompt`,
        text: t.prompt,
        medium: t.medium,
        x,
        y: y + GRID * 2,
      },
      { create: true },
    );
    save(
      g,
      {
        ...fresh(t.medium, {
          ar: t.ar,
          ...(t.format ? { format: t.format } : {}),
        }),
        name: `${cat.name} · ${t.name}`,
        x: x + pw + 72,
        y,
        z: maxZ() + 2,
      },
      { create: true },
    );
    save(uid(), { type: 'edge', from: p, to: g }, { create: true });
    select([p]);
    centerOn({ x, y, w: pw + 72 + gw, h: gh });
    toast(`Added ${t.name}. Replace the [brackets], then generate.`, {
      quiet: true,
    });
  }
  // Prompt text: save against the version the edit started from. If only other
  // fields (position, links, outputs) changed meanwhile, merge instead of conflicting.
  function editText(id, field, value, base) {
    // A document's text too long for its node is saved as its file first.
    if (field === 'text' && byId.get(id)?.kind === 'doc' && isLongText(value))
      return editLongDoc(id, value, base);
    // As an undoable step; a burst of typing in one field is one step.
    return record(() => {
      if (field === 'prompt') toTransparent(id, value);
      return writeText(id, field, value, base);
    }, `text:${id}:${field}`);
  }
  /** Document `id`'s `text`, past what its node holds, saved as its file
      (longDocs.js) and then on the node, as editText saves it. Its
      version, false when it was changed elsewhere, or null when it couldn't be
      saved (a toast says why). */
  async function editLongDoc(id, text, base) {
    let fields;
    try {
      if (bytesOf(text) > DOC_BYTES)
        throw new Error(`Fil edits documents up to ${sizeWords(DOC_BYTES)}.`);
      fields = await docFileFields(contentOf(id), text);
    } catch (e) {
      toast(e.message, { bad: true });
      return null;
    }
    return record(
      () => writeText(id, 'text', text, base, fields),
      `text:${id}:text`,
    );
  }
  /** The fields document content `c` has for long `text`, once it's saved
      as its file: a new version of the one it has, or its first. Throws
      why it couldn't be saved. */
  const docFileFields = (c, text) =>
    saveDocText(c, text, {
      workspaceId: canvas.workspace_id,
      canvasId: canvas.id,
    });
  /** An image node whose prompt starts asking for a transparent background
      moves to a model that makes one (startModel: the default, Nano Banana
      3.0, else GPT Image 2.6 Flare) when its model can't (Nano Banana 3.0
      fills every pixel), keeping the settings Flare takes. Only
      as the ask is written, so a model picked after it stays. */
  function toTransparent(id, prompt) {
    const n = byId.get(id);
    if (n?.kind !== 'image') return;
    const was = info.get(id)?.model;
    if (!was || was.transparent || imageTool(was)) return;
    if (!asksTransparent(prompt, true) || asksTransparent(n.c.prompt)) return;
    if (info.get(id)?.status === 'gen') return;
    const to = startModel('image', prompt);
    if (!to.transparent) return;
    save(id, {
      model: to.id,
      ...settingsFor(to, { ...prefs[to.id], ...n.c }),
    });
    toast(
      `${was.name} can’t make transparent PNGs, so this image runs on ${to.name}.`,
      { quiet: true },
    );
  }
  async function writeText(id, field, value, base, fields = null) {
    // A document's size follows its text (and a long one's `fields` are
    // its file's, editLongDoc).
    const doc = field === 'text' && byId.get(id)?.kind === 'doc';
    fields ||= doc ? docFields(value, null, contentOf(id)) : { [field]: value };
    if (!base) return save(id, fields);
    const saved = await save(id, fields, {
      expected: base.version,
      quiet: true,
    });
    if (saved) return saved;
    // Saved anyway when only other fields changed meanwhile: a document
    // compared by all its text.
    const latest = rowsRef.current.get(id)?.content;
    return latest && (doc ? docText(latest) : latest[field] || '') === base.text
      ? save(id, fields)
      : false;
  }
  /** What Claude makes of document `id`'s `text` as `instruction` asks
      (server/docEdit.js): { text, summary }. */
  function docEditCall(id, text, mode, instruction) {
    const n = byId.get(id);
    // What it feeds, so Claude knows what it's for.
    const feeds = edges
      .filter((e) => e.from === id)
      .map((e) => byId.get(e.to))
      .filter(Boolean)
      .slice(0, 12)
      .map((x) => `${x.name} (${KLABEL[x.kind] || x.kind})`.slice(0, 120));
    return api('docEdit', {
      workspaceId: canvas.workspace_id,
      canvasId: canvas.id,
      nodeId: id,
      name: String(n?.name || '').slice(0, 200),
      text,
      mode,
      instruction,
      feeds,
    });
  }
  /** Document node `n` as a file the full view reads and edits (Lightbox's
      `doc`): Markdown, or plain text when `plain`, as it is at `version`,
      all of a long one (longDocs.js). */
  function docFile(n, plain, text = docText(n.c), version = n.version) {
    // (As the node is now: a version just saved has a new file.)
    const c = contentOf(n.id) || n.c;
    const id = `doc:${n.id}:${version}`;
    // One too long to edit in Fil reads as plain text, whatever it is.
    const tooLong = !isEditableDoc(c);
    // Read as it shows, not fetched.
    keepText(id, text);
    return {
      id,
      kind: 'code',
      // An article downloads as <name>.md, a skill would as SKILL.md.
      mime_type: plain || tooLong ? TEXT_MIME : ARTICLE_MIME,
      name: n.name,
      url: docUrl(n.id, c, text),
      size_bytes: tooLong ? c.size : bytesOf(text),
      workspace_id: canvas.workspace_id,
      doc: { node: n.id, version, text, ...(tooLong ? { tooLong: true } : {}) },
    };
  }
  /** A link to document `id`'s `text` (its content `c`), to download: a
      short one's own words, a long one's file, or a copy of it held here
      (the latest only, per document). */
  function docUrl(id, c, text) {
    if (!isLongDoc(c))
      return 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    const file = assetById.get(c.textId);
    if (file?.url) return file.url;
    const was = docUrls.current.get(id);
    if (was) URL.revokeObjectURL(was);
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    docUrls.current.set(id, url);
    return url;
  }
  useEffect(
    () => () => docUrls.current.forEach((u) => URL.revokeObjectURL(u)),
    [],
  );
  /** `text` saved on the document file `a` shows (docFile), as one step to
      undo: against `base` (the editor's), else the version `a` is, or over
      whatever's there when `base` is null. The file it is now ({ asset }),
      or null when it wasn't saved. */
  async function writeDoc(a, text, base) {
    if (!guard()) return null;
    const n = byId.get(a.doc.node);
    if (!n) {
      toast(`${a.name} was deleted meanwhile.`, { bad: true });
      return null;
    }
    const version = await editText(
      n.id,
      'text',
      text,
      base === undefined ? { text: a.doc.text, version: a.doc.version } : base,
    );
    return version
      ? { asset: docFile(n, a.mime_type === TEXT_MIME, text, version) }
      : null;
  }
  /** Markdown document `id` rewritten or added to by Claude Sonnet 5.6
      (server/docEdit.js) as `instruction` asks, saved as one step to undo;
      the toast says what changed and can undo it. Throws why it couldn't,
      for the inspector's box (canvasNodes.jsx DocAsk). */
  async function askDoc(id, mode, instruction) {
    const n = byId.get(id);
    if (!n || !guard()) return false;
    if (isLongDoc(n.c) || bytesOf(n.c.text) > TEXT_BYTES)
      throw new Error(
        `Ask Claude works on documents up to ${TEXT_BYTES.toLocaleString()} bytes.`,
      );
    const base = { text: n.c.text || '', version: n.version };
    const out = await docEditCall(id, base.text, mode, instruction);
    const now = contentOf(id);
    if (!now) throw new Error(`${n.name} was deleted meanwhile.`);
    if ((now.text || '') !== base.text)
      throw new Error(`${n.name} changed while Claude was writing. Try again.`);
    if (out.text === base.text) {
      toast(`Claude left ${n.name} as it was.`, { quiet: true });
      return true;
    }
    // (Longer than its node holds, saved as its file first.)
    const saved = isLongText(out.text)
      ? await editLongDoc(id, out.text, base)
      : record(() => writeText(id, 'text', out.text, base));
    const kept = history.current.undo.at(-1);
    // (Not saved: a toast said why.)
    if (saved === null) return false;
    if (!(await saved))
      throw new Error(`${n.name} was changed just now. Try again.`);
    toast(`Updated ${n.name} · ${out.summary}`, {
      action: {
        label: 'Undo',
        // The step itself while it's the latest; else its text put back.
        run: () =>
          history.current.undo.at(-1) === kept
            ? travel(true)
            : guard() && record(() => writeText(id, 'text', base.text)),
      },
    });
    return true;
  }
  function remove(ids) {
    // A Website node goes with every page drawn in it, and with its design
    // system and data while they're drawn in it (dragged out, they stay).
    const hosts = ids.filter((id) => sitesRef.current.pagesOf.has(id));
    const pages = hosts.flatMap((id) => sitesRef.current.pagesOf.get(id));
    const parts = hosts.flatMap((id) => sitesRef.current.partsOf.get(id) || []);
    const site = hosts.length === 1 ? websiteOf(byId.get(hosts[0])) : null;
    // As one undoable step.
    const was = history.current.undo.at(-1);
    const out = record(() =>
      removeNow([...new Set([...ids, ...pages, ...parts])]),
    );
    const kept = history.current.undo.at(-1);
    // (Nothing deleted: not editable here.)
    if (kept === was) return out;
    const action = {
      label: 'Undo',
      run: () =>
        history.current.undo.at(-1) === kept
          ? travel(true)
          : toast('It changed since: undo it on the canvas with ⌘Z.', {
              quiet: true,
            }),
    };
    // Each node goes to the Trash with its files (nodeTrash.js).
    const gone = ids.map((id) => byId.get(id)).filter(Boolean);
    if (pages.length)
      toast(
        `Deleted ${site ? site.name : 'the websites'}: ${sitePartsWords(
          pages.length,
          parts.map((id) => byId.get(id)?.c.format),
        )}`,
        { action },
      );
    else if (gone.length)
      toast(
        `Moved ${gone.length === 1 ? gone[0].name : `${gone.length} nodes`} to the Trash`,
        { action },
      );
    return out;
  }
  function removeNow(ids) {
    if (!guard()) return;
    const set = new Set(ids);
    for (const e of edges)
      if (set.has(e.from) || set.has(e.to)) save(e.id, {}, { remove: true });
    for (const a of annotations)
      if (set.has(a.c.node)) save(a.id, {}, { remove: true });
    for (const id of ids) if (byId.has(id)) save(id, {}, { remove: true });
    setSels((s) => s.filter((x) => !set.has(x)));
  }
  // The variant last clicked in a node's gallery: Delete removes it alone,
  // until anything else in a node is clicked.
  const variantSel = useRef(null);
  function removeSelection() {
    if (annSel && !sels.length && !selEdge) return removeAnnotation(annSel);
    // A section picked by its title goes alone; what it holds stays.
    if (secSel && !sels.length && !selEdge) return removeSection(secSel);
    const v = variantSel.current;
    if (v && sels.length === 1 && sels[0] === v.node && !selEdge) {
      const n = byId.get(v.node);
      const a = n && galleryOf(n).find((x) => x.id === v.asset);
      if (a && galleryOf(n).length > 1) return trashVariant(n, a);
    }
    if (selEdge) {
      const e = edges.find((x) => x.id === selEdge);
      if (e && guard()) record(() => save(e.id, {}, { remove: true }));
      setSelEdge(null);
    } else if (sels.length) remove(sels);
  }
  /** Moves one image of node `n`'s gallery to the trash, the node keeping
      the rest; the toast undoes it. */
  async function trashVariant(n, a) {
    if (!guard()) return;
    variantSel.current = null;
    const picked = n.c.pick === a.id;
    if (!(await trashAsset(a, true))) return;
    if (picked) save(n.id, { pick: null });
    toast('Image moved to trash', {
      action: {
        label: 'Undo',
        run: async () => {
          if ((await trashAsset(a, false)) && picked)
            save(n.id, { pick: a.id });
        },
      },
    });
  }
  /** Copies the nodes picked, or `ids` (a node's menu's: picked as it
      opened, so not yet in this render's `sels`). */
  function duplicate(ids = sels) {
    // A Website node: a copy of the page picked in it (its design system or
    // data picked: of its home page), a page of its site.
    if (ids.length === 1 && sitesRef.current.pagesOf.has(ids[0])) {
      if (!guard()) return;
      const pages = sitesRef.current.pagesOf.get(ids[0]);
      const pick = pickOf(ids[0]);
      duplicatePage(pages.includes(pick) ? pick : pages[0]).catch((e) =>
        toast(e?.message || 'The page couldn’t be copied.', { bad: true }),
      );
      return;
    }
    // As one undoable step.
    return record(() => duplicateNow(ids));
  }
  function duplicateNow(ids = sels) {
    if (!ids.length || !guard()) return;
    const map = new Map();
    let z = maxZ();
    for (const id of ids) {
      const n = byId.get(id);
      if (!n) continue;
      const nid = uid();
      map.set(id, nid);
      // A copy isn't what a chat made: only the original answers for it,
      // and only the original is being filled (fillNode).
      const { chat: _chat, filling: _filling, fillError: _error, ...c } = n.c;
      // A drawing's copy draws on a board of its own, its marks copied once
      // it's saved.
      if (n.kind === 'draw')
        Object.assign(c, {
          board: uid(),
          src: { canvas: canvas.id, board: n.c.board },
          home: canvas.id,
        });
      save(
        nid,
        {
          // A video edit's captions read from its original's until it has
          // them.
          ...copiedContent(c, id),
          name: n.name + ' copy',
          x: n.x + GRID * 2,
          y: n.y + GRID * 2,
          z: ++z,
        },
        { create: true },
      );
    }
    for (const e of edges)
      if (map.has(e.from) && map.has(e.to))
        save(
          uid(),
          { type: 'edge', from: map.get(e.from), to: map.get(e.to) },
          { create: true },
        );
    select([...map.values()]);
  }
  /* ---------- copy and paste (canvasClipboard.js) ---------- */
  /** The file node `n` brings when it's pasted into another workspace: its
      own, its page or PDF, its export, or the run picked on it. */
  const fileToCarry = (n) => {
    const a =
      n.kind === 'asset'
        ? assetById.get(n.c.assetId)
        : n.kind === 'doc'
          ? assetById.get(n.c.pdfId || n.c.pageId || n.c.assetId)
          : n.kind === 'movie'
            ? assetById.get(n.c.out)
            : OUTPUTS.includes(n.kind)
              ? outputOf(n)
              : null;
    return a?.storage_path
      ? {
          path: a.storage_path,
          name: a.name || n.name,
          mime: a.mime_type || '',
        }
      : null;
  };
  /** What ⌘C copies: the section picked with what it holds, else the
      annotation picked, else the nodes picked (a Website node with every
      page and part drawn in it) with their annotations; and the links
      among them.
      `pick` names them instead ({ sels, sec, ann }: a menu's, picked as it
      opened). Returns { clip, what } (what was copied, in words), or null
      when nothing is picked. */
  function clipOfSelection(pick = { sels, sec: secSel, ann: annSel }) {
    const picked = pick.sels || [];
    const sec = pick.sec && !picked.length ? secById.get(pick.sec) : null;
    const ann =
      !sec && pick.ann && !picked.length ? annById.get(pick.ann) : null;
    const held = sec
      ? insideSection(sec)
      : ann
        ? []
        : picked.map((id) => byId.get(id)).filter(Boolean);
    const secs = [sec, ...held.filter((x) => x.kind === 'section')].filter(
      Boolean,
    );
    const ids = new Set(
      held
        .filter((x) => x.kind !== 'section')
        .flatMap((n) => [
          ...(sitesRef.current.pagesOf.get(n.id) || [n.id]),
          ...(sitesRef.current.partsOf.get(n.id) || []),
        ]),
    );
    if (!secs.length && !ids.size && !ann) return null;
    const items = [];
    for (const s of secs)
      items.push({
        id: s.id,
        content: contentOf(s.id) || s.c,
        rect: { x: s.x, y: s.y, w: s.w, h: s.h },
      });
    for (const id of ids) {
      const n = byId.get(id);
      if (!n) continue;
      const file = holdsFiles(n.c) ? fileToCarry(n) : null;
      items.push({
        id,
        content: contentOf(id) || n.c,
        rect: rectOf(n),
        ...(file ? { file } : {}),
      });
    }
    // A Website node's pages stay one site where they're pasted: without
    // their design system they're of the home page's (pageOf).
    for (const [host, pages] of sitesRef.current.pagesOf) {
      if (
        !ids.has(host) ||
        edges.some(
          (e) =>
            pages.includes(e.to) &&
            ids.has(e.from) &&
            byId.get(e.from)?.c.format === 'system',
        )
      )
        continue;
      for (const it of items)
        if (
          pages.includes(it.id) &&
          it.id !== pages[0] &&
          !pages.includes(it.content.pageOf)
        )
          it.content = { ...it.content, pageOf: pages[0] };
    }
    for (const e of edges)
      if (ids.has(e.from) && ids.has(e.to))
        items.push({ id: e.id, content: e.c });
    for (const a of annotations)
      if (a.c.node && ids.has(a.c.node)) items.push({ id: a.id, content: a.c });
    if (ann)
      items.push({
        id: ann.id,
        content: ann.c,
        rect: { x: ann.at.x, y: ann.at.y, w: 240, h: 80 },
      });
    const one = held.length === 1 && held[0];
    const what = sec
      ? `“${sec.name}” and what it holds`
      : ann
        ? 'the note'
        : one
          ? `“${(sitesRef.current.pagesOf.has(one.id) && websiteOf(one)?.name) || one.name}”`
          : `${held.length} nodes`;
    return {
      clip: {
        fil: 1,
        id: uid(),
        workspace: canvas.workspace_id,
        canvas: canvas.id,
        items,
      },
      what,
    };
  }
  // The copy pasted last and how many times, so pasting it again on its
  // own canvas steps each copy down and right of the one before.
  const pastes = useRef({ id: null, times: 0 });
  /** Copies what's picked (or `pick`, clipOfSelection) to the clipboard
      (the copy event `e`'s, else by a copy command); `cut` takes it off
      the canvas too. False when nothing's picked. */
  function copySelection(e, cut = false, pick) {
    const { clip, what } = clipOfSelection(pick) || {};
    if (!clip || (cut && !guard())) return false;
    // A long document's words for other apps: all of them, once read.
    const words = new Map(
      clip.items
        .filter((it) => isLongDoc(it.content))
        .map((it) => [it.id, docText(it.content)]),
    );
    const { html, text } = clipData(clip, words);
    if (e?.clipboardData) {
      e.preventDefault();
      e.clipboardData.setData('text/html', html);
      e.clipboardData.setData('text/plain', text);
    } else writeClip(html, text);
    pastes.current = { id: clip.id, times: 0 };
    if (cut) {
      const ids = clip.items
        .filter(
          (it) => !['edge', 'annotation', 'section'].includes(it.content.type),
        )
        .map((it) => it.id);
      record(() => {
        removeNow(ids);
        for (const it of clip.items)
          if (
            it.content.type === 'section' ||
            (it.content.type === 'annotation' && !ids.includes(it.content.node))
          )
            save(it.id, {}, { remove: true });
      });
      select([]);
    }
    toast(`${cut ? 'Cut' : 'Copied'} ${what}`, { quiet: true });
    return true;
  }
  /** Puts `html` and `text` on the clipboard outside a copy event (a
      menu's Copy): through a copy command, else the async clipboard. */
  function writeClip(html, text) {
    const put = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.clipboardData.setData('text/html', html);
      e.clipboardData.setData('text/plain', text);
    };
    document.addEventListener('copy', put, { capture: true, once: true });
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.removeEventListener('copy', put, { capture: true });
    if (!ok)
      navigator.clipboard
        ?.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' }),
          }),
        ])
        .catch(() => toast('That couldn’t be copied.', { bad: true }));
  }
  /** The canvas in view, in canvas units: below the header, above the
      dock, between the panels. */
  const viewRect = () => {
    const host = hostRef.current,
      v = viewRef.current;
    if (!host?.clientWidth) return null;
    return {
      x: (padL - v.tx) / v.k,
      y: (50 - v.ty) / v.k,
      w: (host.clientWidth - padL - padR) / v.k,
      h: (host.clientHeight - 140) / v.k,
    };
  };
  /** Pastes copy `clip` here: at `at` (Paste here), else where it was
      copied when that's in view, else in the middle of the view. Into
      another workspace, nodes holding files bring their file alone. */
  async function pasteClip(clip, at = null) {
    if (!guard()) return;
    const box = clipBox(clip);
    const own = clip.canvas === canvas.id;
    const here = own && clip.items.some((it) => it.rect && contentOf(it.id));
    const times = pastes.current.id === clip.id ? pastes.current.times + 1 : 1;
    pastes.current = { id: clip.id, times };
    let {
      d: [dx, dy],
      kept,
    } = pasteOffset(box, {
      view: viewRect(),
      at,
      own,
      here,
      times,
      step: GRID * 2,
      grid: GRID,
    });
    // Somewhere new: clear of what's there.
    if (!kept) {
      const [x, y] = freeSpot(box.x + dx, box.y + dy, box.w, box.h);
      if (x !== box.x + dx || y !== box.y + dy)
        [dx, dy] = [snapGrid(x) - box.x, snapGrid(y) - box.y];
    }
    const away = clip.workspace !== canvas.workspace_id;
    // Into another workspace, nodes holding files come as their files
    // (below), under the ids they're pasted with: their links and notes
    // wait for them.
    // So do long documents (longDocs.js): their text is saved as a file
    // of this one.
    const carried = new Set(
      away
        ? clip.items
            .filter(
              (it) =>
                NODE_TYPES.includes(it.content.type) &&
                (holdsFiles(it.content) || isLongDoc(it.content)),
            )
            .map((it) => it.id)
        : [],
    );
    const list = pastedItems(clip, {
      newId: uid,
      canvas: canvas.id,
      dx,
      dy,
      z: maxZ(),
    });
    const late = list.filter((it) => carried.has(it.from));
    const later = new Set(late.map((it) => it.id));
    // A node cut and pasted in its workspace takes its place in the Trash
    // (nodeTrash.js): out of it, its files back in the Library.
    const revives = (it) =>
      !away && listed(it.content) && !contentOf(it.from)
        ? { ...it.content, _revives: it.from }
        : it.content;
    // One undoable step with the files that come within a few seconds.
    const step = `paste:${clip.id}:${times}`;
    record(() => {
      for (const it of list)
        if (!later.has(it.id) && !waitsFor(it, later).length)
          save(it.id, revives(it), { create: true });
    }, step);
    const made = list
      .filter(
        (it) =>
          !later.has(it.id) &&
          !['edge', 'annotation', 'section'].includes(it.content.type),
      )
      .map((it) => it.id);
    // A section copied with what it holds is picked by its title, as it was.
    const sec =
      clip.items[0].content.type === 'section' &&
      list.find((it) => it.from === clip.items[0].id);
    const note = list.find(
      (it) => it.content.type === 'annotation' && !it.content.node,
    );
    select(sec ? [] : made);
    if (sec) setSecSel(sec.id);
    else if (!made.length && note) setAnnSel(note.id);
    centerOn({ x: box.x + dx, y: box.y + dy, w: box.w, h: box.h });
    if (!late.length) return;
    // Into another workspace: each file brought into this one's library,
    // shown uploading where its node lands, then its node and the links
    // and notes on it, picked with the rest while they're still picked.
    const fileOf = new Map(clip.items.map((it) => [it.id, it.file]));
    const pasted = new Set([...made, ...later]);
    const fileKind = (mime = '', name = '') =>
      mime.startsWith('image/')
        ? 'image'
        : mime.startsWith('video/')
          ? 'video'
          : mime.startsWith('audio/')
            ? 'audio'
            : /gltf|\.glb$/i.test(mime + name)
              ? '3d'
              : 'code';
    setArrivals((l) => [
      ...l,
      ...late
        .filter((it) => fileOf.get(it.from))
        .map((it) => ({
          id: 'paste:' + it.id,
          x: it.content.x,
          y: it.content.y,
          w: NODE_W.asset,
          name: it.content.name || 'File',
          kind: fileKind(fileOf.get(it.from).mime, fileOf.get(it.from).name),
          url: null,
        })),
    ]);
    const came = new Set(),
      saved = new Set();
    let left = 0;
    const brought = [];
    await Promise.all(
      late.map(async (it) => {
        const file = fileOf.get(it.from);
        const c = it.content;
        try {
          let content = c;
          if (holdsFiles(c)) {
            if (!file) throw new Error();
            const { data, error } = await db.storage
              .from('library')
              .createSignedUrl(file.path, 600);
            if (error) throw error;
            const r = await fetch(data.signedUrl);
            if (!r.ok) throw new Error();
            const blob = await r.blob();
            const type = file.mime || blob.type;
            const f = new File([blob], fileNameOf(file.name, type), { type });
            // A run's page comes as a document showing it, as a dropped one
            // would; a page or PDF of a document stays that document's.
            const own =
              c.type === 'asset' ||
              (c.type === 'doc' && (c.pageId || c.pdfId || undefined));
            const read =
              !own && (isHtml(f) || isPdf(f))
                ? await readDoc(f, undefined).catch(() => null)
                : null;
            const doc = read && (await keptDoc(read));
            const [asset] = await new Promise((done, failed) =>
              dropFiles([f], done, failed, { quiet: true }),
            );
            if (!asset) throw new Error();
            if (asset.kind === 'image') keepPreview(asset.id, await showUrl(f));
            content = carriedContent(c, asset, {
              doc,
              w: doc ? NODE_W.doc : NODE_W.asset,
            });
          }
          // A long document's text, saved again as a file of this
          // workspace.
          if (isLongDoc(content) && content.textId === c.textId)
            content = {
              ...content,
              ...(await uploadDocText(content, await loadDocText(c))),
            };
          came.add(it.id);
          record(() => {
            save(it.id, content, { create: true });
            for (const x of list)
              if (
                !saved.has(x.id) &&
                waitsFor(x, later).length &&
                waitsFor(x, later).every((id) => came.has(id))
              ) {
                saved.add(x.id);
                save(x.id, x.content, { create: true });
              }
          }, step);
          setSels((s) =>
            !sec && s.every((x) => pasted.has(x)) && (s.length || !made.length)
              ? [...s, it.id]
              : s,
          );
          if (holdsFiles(c)) brought.push(c.name || 'The node');
        } catch {
          left++;
        } finally {
          setArrivals((l) => l.filter((x) => x.id !== 'paste:' + it.id));
        }
      }),
    );
    const said = [
      brought.length &&
        `${brought.length === 1 ? `“${brought[0]}” came as its file` : `${brought.length} nodes came as their files`}: runs and versions stay in the other workspace.`,
      left &&
        `${left === 1 ? 'One node' : `${left} nodes`} couldn’t come from the other workspace.`,
    ].filter(Boolean);
    if (said.length)
      toast(said.join(' '), { quiet: true, bad: !!left && !brought.length });
  }
  /** Links every source into `to`; returns how many links were made. */
  function link(sources, to) {
    // As one undoable step.
    return record(() => linkNow(sources, to));
  }
  function linkNow(sources, to) {
    if (!guard()) return 0;
    let made = 0;
    for (const from of sources) {
      if (!canFeed(from, to) || reaches(to.id, from.id)) continue;
      if (edges.some((e) => e.from === from.id && e.to === to.id)) continue;
      save(uid(), { type: 'edge', from: from.id, to: to.id }, { create: true });
      made++;
    }
    if (made)
      toast(
        made === 1
          ? `Connected ${sources[0].name} to ${to.name}`
          : `Connected ${made} inputs to ${to.name}`,
        { quiet: true },
      );
    else
      toast(
        to.kind === 'text'
          ? 'A prompt takes images, videos, documents and pages as references.'
          : fillKindOf(to, info.get(to.id))
            ? `${to.name} is made from prompts, documents, pictures and pages.`
            : 'Connect prompts, documents or images into an image, video or 3D node.',
        { quiet: true },
      );
    return made;
  }
  function align(kind) {
    // As one undoable step.
    return record(() => alignNow(kind));
  }
  function alignNow(kind) {
    const list = sels.map((id) => byId.get(id)).filter(Boolean);
    if (list.length < 2 || !guard()) return;
    const R = list.map((n) => ({ n, r: rectOf(n) }));
    const x0 = Math.min(...R.map((o) => o.r.x)),
      x1 = Math.max(...R.map((o) => o.r.x + o.r.w)),
      y0 = Math.min(...R.map((o) => o.r.y)),
      y1 = Math.max(...R.map((o) => o.r.y + o.r.h));
    const place = (n, x, y) =>
      save(n.id, { x: Math.round(x), y: Math.round(y) });
    if (kind === 'dh' || kind === 'dv') {
      const h = kind === 'dh';
      const s = [...R].sort((a, b) => (h ? a.r.x - b.r.x : a.r.y - b.r.y));
      const total = s.reduce((t, o) => t + (h ? o.r.w : o.r.h), 0);
      const gap = ((h ? x1 - x0 : y1 - y0) - total) / (s.length - 1);
      let at = h ? x0 : y0;
      for (const o of s) {
        place(o.n, h ? at : o.r.x, h ? o.r.y : at);
        at += (h ? o.r.w : o.r.h) + gap;
      }
      return;
    }
    for (const { n, r } of R)
      place(
        n,
        { l: x0, c: (x0 + x1) / 2 - r.w / 2, r: x1 - r.w }[kind] ?? r.x,
        { t: y0, m: (y0 + y1) / 2 - r.h / 2, b: y1 - r.h }[kind] ?? r.y,
      );
  }
  /** Why no run can start right now, or ''. */
  const blocked = () =>
    capabilities?.generation
      ? ''
      : 'Fil’s server isn’t answering. Try again in a moment.';
  /** Drawing node `id`'s picture as it is now, in the library: drawn and
      uploaded, and kept on the node (`png`, `pngOf`) for the runs after.
      Rejects with `shown` when the upload has said why it failed. */
  function drawingAsset(id) {
    const n = byId.get(id);
    if (!n?.c.board)
      return Promise.reject(
        new Error('That drawing isn’t on the canvas any more.'),
      );
    const list = marks.marksOf(n.c.board);
    const { w, h } = boardSize(n);
    const key = drawingKey(list, w, h);
    const at = `${id}:${key}`;
    if (!drawUploads.current.has(at)) {
      const going = (async () => {
        const file = await drawingPicture({ name: n.name, w, h, list });
        const added = await new Promise((ok, no) =>
          dropFiles(
            [file],
            ok,
            (e) => no({ shown: true, message: e?.message }),
            { quiet: true },
          ),
        );
        const asset = added?.[0];
        if (!asset) throw new Error('The drawing couldn’t be uploaded.');
        keepPreview(asset.id, URL.createObjectURL(file));
        const url = svgUrl(pictureSvg(list, { w, h }));
        const kept = { ...asset, url, thumb: url };
        drawPngs.current.set(id, { key, asset: kept });
        setDrawTick((t) => t + 1);
        save(id, { png: asset.id, pngOf: key }, { quiet: true });
        return kept;
      })();
      drawUploads.current.set(at, going);
      going.catch(() => drawUploads.current.delete(at));
    }
    return drawUploads.current.get(at);
  }
  /** `plan` with each drawing in it as the picture it's sent, in the
      library: those drawn on since they were last sent (stand-ins) are
      uploaded now, while node `id` shows it's starting. Null when one
      can't be, said in a toast. */
  async function sentDrawings(id, plan) {
    if (inFlight.current.has(id)) return null;
    inFlight.current.add(id);
    setPending((p) => ({ ...p, [id]: 'Submitting' }));
    try {
      const ids = [
        ...new Set(plan.images.filter((a) => a.standIn).map((a) => a.drawing)),
      ];
      const made = new Map(
        await Promise.all(ids.map(async (x) => [x, await drawingAsset(x)])),
      );
      const seen = new Set();
      const images = plan.images
        .map((a) => (a.standIn ? made.get(a.drawing) : a))
        .filter((a) => a && !seen.has(a.id) && seen.add(a.id));
      return { ...plan, images };
    } catch (e) {
      if (!e?.shown)
        toast(e?.message || 'The drawing couldn’t be sent.', { bad: true });
      return null;
    } finally {
      inFlight.current.delete(id);
      setPending(({ [id]: _, ...rest }) => rest);
    }
  }
  /** `plan` (a `kind` node's, with content `c`) planned again once the
      long documents it reads are read whole (docTexts.js), or null when
      one can't be (a toast says why). */
  async function withDocTexts(kind, c, plan) {
    try {
      await Promise.all(
        plan.docs
          .filter((d) => d.partial)
          .map((d) => {
            const x = byIdRef.current.get(d.id);
            return (
              x &&
              loadDocText(x.c, filesRef.current?.get(x.c.textId), { run: true })
            );
          }),
      );
    } catch (e) {
      toast(e.message, { bad: true });
      return null;
    }
    return planFor(kind, c, plan.plannedFrom);
  }
  async function submit(id, kind, plan, c) {
    // Never submit a second paid job for a node that is already generating.
    if (inFlight.current.has(id)) return;
    // A long document it reads goes whole, read first if it isn't yet.
    if (
      plan.docs?.some((d) => d.partial) &&
      !(plan = await withDocTexts(kind, c, plan))
    )
      return;
    // A drawing wired in goes as its picture, uploaded first when it's been
    // drawn on since it was last sent.
    if (
      plan.images?.some((a) => a.standIn) &&
      !(plan = await sentDrawings(id, plan))
    )
      return;
    const quiet = quietRuns.current.delete(id);
    // The model a run uses is the one new nodes of its kind start on, but
    // not GPT Image picked for a transparent PNG, nor the one an editor
    // tool runs on (an outpaint's, a camera angle's, or the marked-area
    // model Inpaint moves to): other images stay on the default.
    if (
      !(
        kind === 'image' &&
        (asksTransparent(plan.prompt) || c.pad || c.tool || c.mask)
      )
    )
      rememberModels([[kind, plan.model]]);
    inFlight.current.add(id);
    pendingAt.current[id] = new Date().toISOString();
    // A skill is written from the whole flow before it, with its images; a
    // calendar or task list from its documents (plan.context).
    const flow =
      kind === 'code' && plan.settings?.format === 'skill'
        ? flowOf(id, plan.model?.images || 0)
        : null;
    // A page model sees an attached video as its storyboard: made here
    // first when it isn't yet (videoSheets.js).
    if (kind === 'code' && plan.videos?.length)
      await readySheets(
        { workspaceId, canvasId: canvas.id },
        plan.videos,
        15000,
      );
    const refs = [
      ...(flow ? flow.images : plan.images),
      ...plan.videos,
      ...plan.models,
      ...plan.codes,
      // The sound a talking photo says.
      ...(plan.audios || []),
    ].map((a) => a.id);
    const count = plan.settings?.n || 1;
    // An edit's marked area applies to the image it was drawn on, while that
    // image comes first, and on a model that edits marked areas.
    const mask =
      c.mask && plan.model?.masks && plan.images[0]?.id === c.maskFor
        ? c.mask
        : null;
    // So does an outpaint's new space.
    const pad =
      !mask && c.pad && plan.model?.masks && plan.images[0]?.id === c.padFor
        ? c.pad
        : null;
    let prompts = [plan.prompt],
      settings = plan.settings,
      context = null;
    const taste =
      kind === 'code' && (plan.settings?.format || 'site') === 'site'
        ? tasteIds((contentOf(id) || c).taste)
        : null;
    try {
      // Several images: Claude Sonnet 5.6 writes a direction for each, and
      // each image runs as its own job with its own prompt.
      // An edit runs as written: every image is a take on the same change,
      // and so does Repeat: takes of the prompt as written, to keep the best.
      if (
        count > 1 &&
        capabilities?.providers?.anthropic &&
        !c.edit &&
        c.vary !== 'same'
      ) {
        setPending((p) => ({ ...p, [id]: 'Planning' }));
        // Directions this node already ran, newest first, so another run
        // keeps to the same work without repeating them.
        const previous = jobsOf(c)
          .slice()
          .reverse()
          .map(
            (j) =>
              (
                jobById.get(j)?.prompt ||
                outputs.get(j)?.[0]?.prompt ||
                ''
              ).split('\n\nVariation: ')[1],
          )
          .filter(Boolean)
          .slice(0, 8)
          .map((d) => d.slice(0, 400));
        try {
          const out = await vary({
            prompt: plan.prompt,
            medium: kind,
            count,
            strength: c.vary || 'high',
            direction: c.varyNote || '',
            previous,
            references: plan.images.map((a) => a.id),
          });
          const max = plan.model.maxPrompt || 4000;
          prompts = out.variations.map((v) => {
            const tail = `\n\nVariation: ${v}`;
            return plan.prompt.slice(0, max - tail.length) + tail;
          });
          settings = { ...plan.settings, n: 1 };
          context = out.context || null;
        } catch {
          toast(
            'Variations couldn’t be planned, so these use your prompt alone.',
            { quiet: true },
          );
        }
      }
      // A page pasted from the web goes with a picture of all of it, drawn
      // first when it has none, before the run is priced (pageThumbs.js
      // wholePicture; it's usually drawn while the node was selected).
      if (kind === 'code' && plan.pasted?.length) {
        setPending((p) => ({ ...p, [id]: 'Drawing the page' }));
        await Promise.all(plan.pasted.map((a) => wholePicture(a)));
      }
      setPending((p) => ({ ...p, [id]: 'Submitting' }));
      const ids = prompts.map(() => uid());
      const results = await Promise.allSettled(
        prompts.map((prompt, k) =>
          generate({
            id: ids[k],
            medium: kind,
            maxCents: creditsFor(plan.model, settings),
            prompt,
            model: plan.model.id,
            ...settings,
            // (With the hero's photograph drawn in the picker.)
            references:
              taste?.picture && !refs.includes(taste.picture)
                ? [...refs, taste.picture]
                : refs,
            ...(flow
              ? { context: flow.text }
              : plan.context
                ? { context: plan.context }
                : {}),
            ...(plan.asked ? { asked: plan.asked } : {}),
            // A site's look, picked before its first run (taste.js).
            ...(taste ? { taste } : {}),
            // A film's scene matches the style frames wired into it, rather
            // than editing them.
            ...(kind === 'code' && c.match && plan.codes.length
              ? { fresh: true }
              : {}),
            ...(mask ? { mask } : {}),
            ...(pad ? { pad } : {}),
            ...(c.edit && c.fit != null ? { fit: c.fit } : {}),
            ...(c.edit ? { tool: c.tool || 'inpaint' } : {}),
            ...(c.edit && c.keepDetail ? { keepDetail: true } : {}),
            ...(c.fileNamed && c.name ? { fileName: c.name } : {}),
          }),
        ),
      );
      const started = ids.filter((_, k) => results[k].status === 'fulfilled');
      if (!started.length) throw results[0].reason;
      // The runs join the gallery; the picked image stays picked.
      const linked = {
        jobId: started[started.length - 1],
        ...withRun(c, started),
        // A step a run makes again: what it showed gives way to the new
        // run once that has its file (nodeRuns.js), one picture still.
        ...(contentOf(id)?.redoOf?.length
          ? (() => {
              const w = withRun(c, started);
              const gone = contentOf(id).redoOf.filter(
                (j) => w.jobs.includes(j) && !started.includes(j),
              );
              return {
                replaced: {
                  ...w.replaced,
                  ...Object.fromEntries(gone.map((j) => [j, started.at(-1)])),
                },
                redoOf: null,
              };
            })()
          : {}),
        runs: (c.runs || 0) + 1,
        // A step Generate all checks: the takes Claude picks from.
        ...(contentOf(id)?.checkBy === user.id ? { checkJobs: started } : {}),
        // A varied run is one job per image; a plain run is one job for all.
        varied: prompts.length > 1,
        ...(context ? { varyContext: context.slice(0, 60) } : {}),
        // A generated model replaces an uploaded one on this node.
        ...(kind === '3d' ? { assetId: null } : {}),
      };
      // Merged onto the newest version, so a concurrent move or edit can't drop the job link.
      if (await save(id, linked)) {
        if (!quiet)
          toast(
            prompts.length > 1
              ? `Generating ${prompts.length} variations${context ? ` · ${context}` : ''}`
              : `Generating ${c.name || KLABEL[kind]}`,
            { quiet: true },
          );
      } else
        toast('Generation started. Its result will be in the library.', {
          bad: true,
        });
      if (started.length < ids.length)
        toast(
          `${ids.length - started.length} of the variations couldn’t start: ${results.find((r) => r.status === 'rejected').reason?.message || 'unknown error'}`,
          { bad: true },
        );
    } catch (e) {
      fail(e);
    } finally {
      inFlight.current.delete(id);
      setPending((p) => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  }
  /** Site part `id` (a page, an app, a design system or data) edited as
      its steering prompt asks (`c.steer`): an agent edit of its file, as
      the Design tab's agent makes, saved in its place as a new version.
      Its own prompt, the brief it was made from, goes along as what's
      been done. Costs what its Edit button says, unless the quote is more.
      Whether it started. */
  async function steerNode(id, typed) {
    const n = byId.get(id),
      i = info.get(id);
    if (
      !n ||
      !i ||
      n.kind !== 'code' ||
      i.status === 'gen' ||
      inFlight.current.has(id)
    )
      return false;
    // As it is now, with saves still on their way; what's typed, if it
    // hasn't been saved yet.
    const c = contentOf(id) || n.c;
    const asset = outputOf({ c });
    const ask = String(typed ?? c.steer ?? '').trim();
    if (!asset || !i.model) return false;
    if (!ask) {
      toast('Say what should change, in the box above Edit.', { quiet: true });
      return false;
    }
    const brief = String(c.prompt || '').trim();
    const credits = steerCredits(i.model, i.settings, ask, brief, asset);
    const why = blocked();
    if (why) {
      toast(why, { bad: true });
      return false;
    }
    inFlight.current.add(id);
    pendingAt.current[id] = new Date().toISOString();
    setPending((p) => ({ ...p, [id]: 'Submitting' }));
    const jobId = uid();
    try {
      await generate({
        id: jobId,
        medium: 'code',
        maxCents: credits,
        model: i.model.id,
        prompt: ask,
        ...i.settings,
        references: [asset.id],
        source: asset.id,
        // A calendar or task list keeps reading its documents.
        ...(i.context ? { context: i.context } : {}),
        ...(brief
          ? {
              history: [
                brief.length > MAX_HISTORY_ITEM
                  ? brief.slice(0, MAX_HISTORY_ITEM - 1) + '…'
                  : brief,
              ],
            }
          : {}),
      });
      // In its file's place once it's made; the steering prompt is spent.
      const saved = await save(id, {
        ...withRun(c, jobId, jobOf(asset)),
        jobId,
        runs: (c.runs || 0) + 1,
        steer: '',
      });
      if (saved) toast(`Editing ${c.name || n.name}`, { quiet: true });
      else
        toast('The edit started. Its result will be in the library.', {
          bad: true,
        });
      return !!saved;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      inFlight.current.delete(id);
      setPending((p) => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  }
  /** The Seedance draft take `asset` on node `id` (made by run `job`, its
      status, usage and time) made final: the same take again at FINAL_RES
      from the draft's task, a new run of the node beside the draft, for
      what its button says. Whether it started. */
  async function makeFinal(id, asset, job) {
    const n = byId.get(id);
    const model = modelsFor('video').find((m) => m.endpoint === asset?.model);
    if (
      !n ||
      !asset ||
      !model?.draft ||
      !finalReady(job) ||
      inFlight.current.has(id)
    )
      return false;
    const credits = finalCredits(model, job.usage.draft);
    const why = blocked();
    if (why) {
      toast(why, { bad: true });
      return false;
    }
    const c = contentOf(id) || n.c;
    inFlight.current.add(id);
    pendingAt.current[id] = new Date().toISOString();
    setPending((p) => ({ ...p, [id]: 'Submitting' }));
    const jobId = uid();
    try {
      await generate({
        id: jobId,
        medium: 'video',
        maxCents: credits,
        model: model.id,
        // The draft's: BytePlus makes the final from the draft as it was.
        prompt: String(asset.prompt || n.c.prompt || 'Final').slice(0, 4000),
        ...finalSettings(job.usage.draft),
        references: [],
        finalOf: asset.id,
      });
      const saved = await save(id, {
        ...withRun(c, jobId),
        jobId,
        runs: (c.runs || 0) + 1,
      });
      if (saved)
        toast(`Making the draft final at ${FINAL_RES}`, { quiet: true });
      else
        toast('The final started. Its result will be in the library.', {
          bad: true,
        });
      return !!saved;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      inFlight.current.delete(id);
      setPending((p) => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  }
  async function run(id) {
    const n = byId.get(id),
      i = info.get(id);
    if (!n || !i || !GEN.includes(n.kind) || i.status === 'gen') return;
    // (The 3D agent holds a reply's most at a time, up to its price in all.)
    const why = blocked();
    if (why) return toast(why, { bad: true });
    if (i.issue) return toast(i.issue, { bad: true });
    if (i.model?.post === 'agent') return askAgentStep(id, i);
    // A node with results adds more to its grid, as it is: it was reviewed
    // or planned before its first run. A step a run makes again (its chat
    // asked for a change) is reviewed again, from its briefs as they are.
    const adding = i.status === 'done';
    // A site part with its file is edited (its steering prompt), never run
    // again into another take, with or without a prompt of its own.
    if (
      adding &&
      n.kind === 'code' &&
      ONE_FILE.includes(i.settings?.format) &&
      outputOf(n)
    )
      return steerNode(id);
    // A prompt that names a template ("Create YouTube cover") picks it; the
    // review then proposes takes from its skill.
    let c = n.c;
    if (!adding && n.kind === 'image' && !n.c.template && !imageTool(i.model)) {
      const named = templateFor(i.written);
      if (named) c = { ...c, ...setTemplate(id, named.id) };
    }
    const tpl = n.kind === 'image' && templateOf(c.template);
    const need = missingFor(tpl, i.images?.length || 0);
    if (need.length) {
      select([id]);
      return toast(
        `The ${tpl.name} template needs a ${need[0].toLowerCase()}: connect one.`,
        { bad: true },
      );
    }
    if (!i.prompt) {
      setFocusId(id);
      select([id]);
      return toast(
        i.model?.avatar
          ? 'Write what they say, or connect a Prompt node or a sound first.'
          : 'Write a prompt, or connect a Prompt node first.',
        { bad: true },
      );
    }
    if (adding) return submit(id, n.kind, i, n.c);
    // A new site picks its look first, a decision at a time and free
    // (TastePicker.jsx), unless it has (or skipped it): not one Generate all
    // or an agent runs, which don't stop to ask.
    if (
      n.kind === 'code' &&
      (i.settings?.format || 'site') === 'site' &&
      !outputOf(n) &&
      tasteAsks(contentOf(id) || n.c) &&
      !quietRuns.current.has(id)
    ) {
      select([id]);
      return setTastePick({
        id,
        session: uid(),
        run: true,
        draft: draftFor(id, { picture: true }),
      });
    }
    await review(
      id,
      n.kind,
      c === n.c ? i : planFor(n.kind, c, inputsOf(id)),
      c,
    );
  }
  /** Sonnet's quick draft of a new site for its taste picker, by its brief
      (server/tasteDraft.js): its parts, each a promise of its answer (null
      when it failed), asked once a brief. The hero's photograph (about 2¢,
      Fil pays) only once the picker opens (`picture`), not when it's
      drafted ahead. */
  const drafts = useRef(new Map());
  function draftFor(id, { picture = false } = {}) {
    const brief = String(info.get(id)?.prompt || '')
      .trim()
      .slice(0, 4000);
    if (!brief || !capabilities?.providers?.anthropic) return null;
    const ask = (part) =>
      api('tasteDraft', {
        workspaceId,
        canvasId: canvas.id,
        part,
        brief,
      }).catch((e) => {
        console.warn('Taste draft', part, e?.message);
        return null;
      });
    if (!drafts.current.has(brief))
      drafts.current.set(
        brief,
        Object.fromEntries(
          ['words', 'looks', 'art'].map((part) => [part, ask(part)]),
        ),
      );
    const d = drafts.current.get(brief);
    if (picture && !d.picture && capabilities?.providers?.byteplus)
      d.picture = ask('picture');
    return { ...d };
  }
  // A new site's node, selected and sat unchanged for a moment, is drafted
  // ahead, so its picker opens on it (as its run is reviewed ahead).
  useEffect(() => {
    if (!editable || sels.length !== 1) return;
    const id = sels[0],
      n = byId.get(id),
      i = info.get(id);
    if (
      !n ||
      !i ||
      n.kind !== 'code' ||
      (i.settings?.format || 'site') !== 'site' ||
      !i.prompt ||
      i.status !== 'idle' ||
      outputOf(n) ||
      !tasteAsks(contentOf(id) || n.c)
    )
      return;
    if (drafts.current.has(String(i.prompt).trim().slice(0, 4000))) return;
    let t;
    const wait = () => {
      t = setTimeout(() => {
        const el = document.activeElement;
        if (
          el?.closest?.(`[data-node="${id}"]`) &&
          el.matches('textarea, input, [contenteditable="true"]')
        )
          return wait();
        draftFor(id);
      }, CHECK_AFTER);
    };
    wait();
    return () => clearTimeout(t);
    // It reads this render's state; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sels, info, editable, capabilities]);
  /** The taste picker's end for node `id` (`tastePick`): its picks
      (`picks`, null when it was closed) kept on the node, as `c.taste`
      (empty when every step was skipped, so it doesn't ask again), and the
      run it was opened for started. */
  function tasteDone({ id, run: go }, picks) {
    setTastePick(null);
    if (!byId.has(id)) return;
    if (!picks || !guard()) return;
    const taste = tasteIds(picks) || {};
    record(() => save(id, { taste }));
    if (go) run(id);
  }
  /** Picks template `tplId` (None for any other) on Image node `id`: the
      node takes its shape, and on Generate the review proposes takes from
      its skill. Returns the node's changed fields. */
  function setTemplate(id, tplId) {
    const n = byId.get(id);
    if (!n || !guard()) return {};
    const tpl = templateOf(tplId);
    if (n.c.template && (tpl?.id || 'none') === n.c.template) return {};
    const model = info.get(id)?.model;
    const fields = {
      template: tpl?.id || 'none',
      ...(tpl?.ar && model?.ar?.includes(tpl.ar)
        ? { ar: tpl.ar, arSet: true }
        : {}),
    };
    record(() => save(id, fields));
    return fields;
  }
  /** The Template menu of Image node `id`: None, or a kind of image made
      well, each with its icon. */
  function templateMenu(id, anchor) {
    const n = byId.get(id);
    if (!n || !guard()) return;
    const tpl = templateOf(n.c.template);
    openMenu(
      anchor,
      [
        { h: 'Template' },
        {
          v: 'none',
          label: 'None',
          sub: 'Your prompt, as written',
          icon: 'image',
          on: !tpl,
        },
        ...IMAGE_TEMPLATES.map((t) => ({
          v: t.id,
          label: t.name,
          sub: t.blurb,
          icon: t.icon,
          on: tpl?.id === t.id,
        })),
      ],
      (v) => setTemplate(id, v),
    );
  }
  /** What typing "/" or "@" in node `id`'s prompt lists, matching `q`, in
      groups. "/" lists the skills it can follow (skill documents on the
      canvas, then skills in the library) and its templates (an Image node's
      own, then the toolbar's templates for what it makes). "@" lists
      the files it can use: on the canvas, then in the library. */
  function mentionsFor(id, trigger, q) {
    const n = byId.get(id);
    if (!n || !editable) return [];
    const i = info.get(id) || {};
    const wired = new Set(inputsOf(id).map((x) => x?.id));
    const usable = (x) => canFeed(x, n) && !reaches(id, x.id);
    const connected = (x) => (wired.has(x.id) ? 'Connected' : null);
    if (trigger === '/') {
      const docSkills = nodes.filter(
        (x) => x.kind === 'doc' && isSkillDoc(x.c) && usable(x),
      );
      const from = new Set(docSkills.map((x) => x.c.fromAsset));
      const skills = [
        ...docSkills.map((x) => {
          const meta = new Map(frontMatter(x.c.text).meta || []);
          return {
            key: x.id,
            type: 'skillNode',
            node: x.id,
            label: meta.get('name') || x.c.name || x.name,
            sub: meta.get('description') || 'Skill on this canvas',
            icon: 'book',
            note: connected(x),
          };
        }),
        // A skill a Code node wrote, kept in the library: picking it adds
        // it to the canvas as a document.
        ...(canFeed({ id: '_', kind: 'doc', c: {} }, n)
          ? assets
              .filter(
                (a) => isMarkdownAsset(a) && !a.archived && !from.has(a.id),
              )
              .map((a) => ({
                key: a.id,
                type: 'skillAsset',
                asset: a.id,
                label: a.name,
                sub: 'Skill in your library',
                icon: 'book',
              }))
          : []),
      ];
      const medium = n.kind === 'text' ? null : n.kind;
      const templates = [
        // An Image node's templates, as its Template chip picks them.
        ...(n.kind === 'image' && i.model && !imageTool(i.model)
          ? IMAGE_TEMPLATES.map((t) => ({
              key: 'tpl:' + t.id,
              type: 'imageTemplate',
              id: t.id,
              label: t.name,
              sub: t.blurb,
              icon: t.icon,
              color: KCOL.image,
              note: n.c.template === t.id ? 'On' : null,
              words: [t.short, t.id],
            }))
          : []),
        ...TEMPLATES.flatMap((cat) =>
          cat.items
            .filter((t) => !medium || t.medium === medium)
            .map((t) => ({
              key: t.id,
              type: 'template',
              cat: cat.id,
              id: t.id,
              label: `${cat.name}: ${t.name}`,
              sub: t.prompt,
              icon: KICON[t.medium],
              color: KCOL[t.medium],
              words: [t.name, cat.name, t.id],
            })),
        ),
      ];
      return [
        // By name, as Claude Code finds its commands.
        {
          h: 'Skills',
          items: matching(skills, q, (it) => [it.label]),
        },
        {
          h: 'Templates',
          items: matching(templates, q, (it) => [it.label, ...it.words], 10),
        },
      ];
    }
    // "@": the kinds of file its model takes (a prompt takes any it can).
    const m = OUTPUTS.includes(n.kind) ? i.model : null;
    const takes = (k) =>
      !m ||
      k === 'doc' ||
      ({ image: m.images, video: m.videos, '3d': m.models, code: m.codes }[k] ??
        0) > 0;
    const fileOf = (x) =>
      x.kind === 'asset'
        ? assetById.get(x.c.assetId)
        : GEN.includes(x.kind)
          ? outputOf(x)
          : null;
    const look = (k, a) => ({
      thumb: k === 'image' && a ? a.thumb || a.url : null,
      icon: k === 'doc' ? 'book' : KICON[k],
      color: k === 'doc' ? 'var(--fg-3)' : KCOL[k],
    });
    const here = [],
      shown = new Set();
    // The nearest first.
    const far = (x) => Math.hypot(x.x - n.x, x.y - n.y);
    for (const x of [...nodes].sort((a, b) => far(a) - far(b))) {
      if (x.id === id || x.kind === 'text' || !usable(x)) continue;
      const a = x.kind === 'doc' ? null : fileOf(x);
      if (a) shown.add(a.id);
      if (x.kind !== 'doc' && (!a || a.archived || isMarkdownAsset(a)))
        continue;
      const k = x.kind === 'doc' ? 'doc' : a.kind;
      if (!takes(k)) continue;
      here.push({
        key: x.id,
        type: 'node',
        node: x.id,
        label: x.name,
        sub: [
          k === 'doc' ? 'Document' : KLABEL[k],
          a && a.name !== x.name ? a.name : null,
        ]
          .filter(Boolean)
          .join(' · '),
        note: connected(x),
        ...look(k, a),
      });
    }
    // Library files not on the canvas yet: picking one adds it beside the
    // node, wired in.
    const library = assets
      .filter(
        (a) =>
          !a.archived &&
          !shown.has(a.id) &&
          !isMarkdownAsset(a) &&
          takes(a.kind) &&
          canFeed({ id: '_', kind: 'asset', c: { assetId: a.id } }, n),
      )
      .map((a) => ({
        key: a.id,
        type: 'asset',
        asset: a.id,
        label: mentionName(a.name) || KLABEL[a.kind],
        sub: KLABEL[a.kind],
        ...look(a.kind, a),
      }));
    return [
      {
        h: 'On this canvas',
        items: matching(here, q, (it) => [it.label, it.sub]),
      },
      {
        h: 'Library',
        items: matching(library, q, (it) => [it.label], q ? 8 : 5),
      },
    ];
  }
  /** Picks `item` from node `id`'s "/" or "@" menu (mentionsFor): wires in
      the file or skill, or applies the template. Returns what takes the
      place of the "/" or "@" typed: the file's "@name", the skill's
      "/name", a template's prompt with its first [bracket] selected, or
      nothing for an Image node's template, which its chip shows. */
  function mention(id, item) {
    const n = byId.get(id);
    if (!n || !guard()) return null;
    const wire = (x) =>
      !inputsOf(id).some((y) => y?.id === x.id) && linkNow([x], n);
    if (item.type === 'node' || item.type === 'skillNode') {
      const x = byId.get(item.node);
      if (!x) return null;
      record(() => wire(x));
      return {
        text: (item.type === 'node' ? '@' : '/') + mentionName(item.label),
      };
    }
    if (item.type === 'asset') {
      const a = assetById.get(item.asset);
      if (!a) return null;
      const name = mentionName(a.name) || KLABEL[a.kind];
      record(() => {
        const w = NODE_W.asset,
          [x, y] = freeSpot(n.x - w - 72, n.y, w, EST_H.asset, 'below');
        const nid = uid();
        save(
          nid,
          {
            type: 'asset',
            assetId: a.id,
            name,
            x: snapGrid(x),
            y: snapGrid(y),
            w,
            z: maxZ() + 1,
          },
          { create: true },
        );
        save(uid(), { type: 'edge', from: nid, to: id }, { create: true });
      });
      toast(`Added ${name}, connected to ${n.name}`, { quiet: true });
      return { text: '@' + name };
    }
    if (item.type === 'skillAsset') {
      const a = assetById.get(item.asset);
      if (!a) return null;
      // Read, then added beside the node as a document wired into it.
      pageText(a)
        .then((md) =>
          readDoc(
            new File([md], `${a.name}.md`, { type: 'text/markdown' }),
            undefined,
          ),
        )
        .then(keptDoc)
        .then((doc) => {
          const cur = byId.get(id);
          if (!cur) return;
          record(() => {
            const w = NODE_W.doc,
              [x, y] = freeSpot(cur.x - w - 72, cur.y, w, EST_H.doc, 'below');
            const did = uid();
            save(
              did,
              {
                type: 'doc',
                ...doc,
                fromAsset: a.id,
                x: snapGrid(x),
                y: snapGrid(y),
                w,
                z: maxZ() + 1,
              },
              { create: true },
            );
            save(uid(), { type: 'edge', from: did, to: id }, { create: true });
          });
          toast(`Added the ${a.name} skill, connected to ${cur.name}`, {
            quiet: true,
          });
        })
        .catch(() =>
          toast(`The ${a.name} skill couldn’t be read. Try again.`, {
            bad: true,
          }),
        );
      return { text: '/' + mentionName(a.name) };
    }
    if (item.type === 'imageTemplate') {
      setTemplate(id, item.id);
      toast(`Using the ${templateOf(item.id)?.name} template`, { quiet: true });
      return { text: '' };
    }
    if (item.type === 'template') {
      const t = TEMPLATES.find((c) => c.id === item.cat)?.items.find(
        (x) => x.id === item.id,
      );
      if (!t) return null;
      // A Prompt makes what the template is for; a node takes its shape
      // where its model has it.
      if (n.kind === 'text' && n.c.medium !== t.medium)
        chooseSettings(id, { medium: t.medium });
      else if (t.format && n.kind === 'code')
        chooseSettings(id, { format: t.format });
      else if (t.ar && info.get(id)?.model?.ar?.includes(t.ar))
        chooseSettings(id, { ar: t.ar });
      return { text: t.prompt, select: firstBracket(t.prompt) };
    }
    return null;
  }
  // A node waiting on the nodes it's fed (an Auto page on its images) starts
  // once they're done, or gives up when one fails. It starts as planned,
  // without another review: what it waited for was made for it, and a
  // review would only ask again how to get them.
  const unwaited = useRef(new Set());
  useEffect(() => {
    if (!editable || !capabilities) return;
    // Components whose design system didn't finish, told about at once.
    const unbuilt = [];
    for (const n of nodes) {
      if (!n.c.waitFor?.length) {
        unwaited.current.delete(n.id);
        continue;
      }
      if (unwaited.current.has(n.id)) continue;
      const i = info.get(n.id);
      if (!i || n.c.waitBy !== user.id || (i.waiting && !i.waitFailed))
        continue;
      unwaited.current.add(n.id);
      save(n.id, { waitFor: null, waitBy: null });
      if (i.status !== 'idle') continue;
      if (n.kind === 'movie') continue;
      if (i.waitFailed && i.waitSystem) unbuilt.push(n.name);
      else if (i.waitFailed)
        toast(
          `An image for ${n.name} didn’t finish, so it hasn’t started. Retry the image, or generate ${n.name} without it.`,
          { bad: true },
        );
      else {
        prereviewed.current.add(n.id);
        run(n.id);
      }
    }
    if (unbuilt.length)
      toast(
        unbuilt.length === 1
          ? `The design system didn’t finish, so ${unbuilt[0]} hasn’t started. Generate the design system again, then ${unbuilt[0]}.`
          : `The design system didn’t finish, so the ${unbuilt.length} components built on it haven’t started. Generate the design system again, then each of them.`,
        { bad: true },
      );
    // run reads this render's state; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info, editable, capabilities]);
  // A page getting new pictures (fillPage) takes them once every one it
  // waits for is made, as a new version of the page.
  const filled = useRef(new Set());
  useEffect(() => {
    if (!editable) return;
    for (const n of nodes) {
      const fills = n.c.fills;
      if (!fills?.length || n.c.fillBy !== user.id) continue;
      const key = n.id + JSON.stringify(fills);
      if (filled.current.has(key)) continue;
      const states = fills.map((f) => {
        const m = byId.get(f.node),
          st = m && info.get(m.id)?.status,
          out = m && outputOf(m);
        return {
          f,
          out: st === 'done' && out && out.id !== f.from ? out : null,
          over: !m || st === 'failed',
        };
      });
      if (!states.every((x) => x.out || x.over)) continue;
      filled.current.add(key);
      const reps = states
        .filter((x) => x.out)
        .map((x) => ({ index: x.f.index, src: `facet:asset/${x.out.id}` }));
      const missed = states.length - reps.length;
      if (!reps.length) {
        save(n.id, { fills: null, fillBy: null, fillPage: null });
        toast(`No new pictures were made for ${n.name}.`, { bad: true });
        continue;
      }
      editPage({ pageId: n.c.fillPage, replacements: reps })
        .then(({ job }) =>
          save(n.id, {
            ...versionOf(n, job, assetById.get(n.c.fillPage)),
            fills: null,
            fillBy: null,
            fillPage: null,
          }),
        )
        .then(() =>
          toast(
            `${n.name} has ${reps.length} new ${reps.length === 1 ? 'picture' : 'pictures'}${missed ? `; ${missed} didn’t finish` : ''}.`,
            { quiet: !missed, bad: !!missed },
          ),
        )
        .catch((e) => {
          save(n.id, { fills: null, fillBy: null, fillPage: null });
          fail(e);
        });
    }
    // editPage and save read this render's state; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info, editable]);
  /** What node `id`'s review is sent: the run (`plan`, with content `c`) and
      `answer`, the user's own direction for an open review. */
  /** The documents wired into a run as a review reads them. */
  const notesOf = (plan, c) =>
    plan.docs
      .filter((d) => d.id !== c.templateDoc)
      .map((d) => `${d.name}: ${d.text}`)
      .join('\n')
      .slice(0, NOTES_MAX);
  function reviewAsk(id, kind, plan, c, answer) {
    // A template: the review plans takes from its skill, which the prompts
    // it writes never quote. A skill an earlier review wrote for the node
    // (templateDoc) is no longer read.
    const tpl = kind === 'image' && templateOf(c.template);
    const skill = tpl ? tpl.skill.slice(0, 20000) : '';
    return {
      kind,
      model: plan.model.id,
      // Images the review proposes to make first start on the model a new
      // image node would.
      imageModel: startModel('image').id,
      // With no prompt, a reference image says what to make: the review
      // judges that. A 3D model reviews its image alone.
      prompt:
        plan.written ||
        (kind !== '3d' && plan.images.length
          ? referencePrompt(kind, plan.settings?.format)
          : '') ||
        (tpl ? `A ${tpl.name}` : ''),
      // A story's whole script and its skill, say; and a new site's look,
      // picked already (taste.js), which the review leaves as it is.
      notes: [
        notesOf(plan, c),
        kind === 'code' && (plan.settings?.format || 'site') === 'site'
          ? tasteText((contentOf(id) || c).taste)
          : '',
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, NOTES_MAX),
      ...(tpl ? { template: { name: tpl.name, skill } } : {}),
      settings: Object.fromEntries(
        REVIEW_SETTINGS.map((k) => [k, plan.settings?.[k] ?? null]),
      ),
      references: [...plan.images, ...plan.videos].map((a) => a.id),
      // What each reference is: the node it comes from, and whether a node
      // feeding this one made it (a page's planned pictures, say).
      about: [...plan.images, ...plan.videos].map((a) => {
        const x = withAttached(inputsOf(id)).find((y) =>
          y?.kind === 'asset'
            ? y.c.assetId === a.id
            : GEN.includes(y?.kind) && outputOf(y)?.id === a.id,
        );
        return {
          name: (x?.name || a.name || '').slice(0, 80),
          made: !!x && x.kind !== 'asset',
        };
      }),
      // The pages it revises, which the review reads an outline of.
      pages: plan.codes.slice(0, 4).map((a) => a.id),
      // Where the result goes next changes what it should be.
      feeds: edges
        .filter((e) => e.from === id)
        .map((e) => byId.get(e.to)?.kind)
        .filter((k) => GEN.includes(k)),
      ...(answer
        ? { direction: answer.text, asked: answer.question || '' }
        : {}),
    };
  }
  // A Code node set up to make a page from one pasted from the web: the
  // picture of all of it is drawn ahead while it's selected, so Generate
  // doesn't wait for it (pageThumbs.js wholePicture).
  useEffect(() => {
    if (!editable || sels.length !== 1 || byId.get(sels[0])?.kind !== 'code')
      return;
    for (const a of info.get(sels[0])?.pasted || []) wholePicture(a);
  }, [editable, sels, byId, info]);
  // The node being set up is reviewed ahead: once the one selected has sat
  // unchanged for a moment, outside its prompt field, Sonnet 5.6 reviews the
  // run it would start. Its button then says Plan or Generate truthfully,
  // and pressing it doesn't wait. Each run is reviewed once; a template
  // always proposes takes, so it isn't asked ahead.
  useEffect(() => {
    if (!editable || sels.length !== 1) return;
    const id = sels[0],
      n = byId.get(id),
      i = info.get(id);
    if (
      !n ||
      !i ||
      i.status !== 'idle' ||
      i.review ||
      i.waiting ||
      !i.prompt ||
      i.issue ||
      // A drawing drawn on since it was last sent is uploaded as the run
      // starts, and reviewed then.
      i.images.some((a) => a.standIn) ||
      reviewless(capabilities, n.kind, i, n.c) ||
      runTemplate(n.kind, i, n.c) ||
      prereviewed.current.has(id) ||
      blocked()
    )
      return;
    const key = runKey(n.kind, i);
    if (ahead.current.has(key) || approved.current.get(id) === key) return;
    let t;
    const wait = () => {
      t = setTimeout(() => {
        // Still writing in this node: wait until they're done.
        const el = document.activeElement;
        if (
          el?.closest?.(`[data-node="${id}"]`) &&
          el.matches('textarea, input, [contenteditable="true"]')
        )
          return wait();
        if (ahead.current.has(key)) return;
        ahead.current.set(
          key,
          reviewRun(reviewAsk(id, n.kind, i, n.c)).then(
            (out) => {
              setVerdicts((v) => ({
                ...v,
                [key]:
                  out?.verdict === 'improve' && out.options?.length
                    ? 'plan'
                    : 'go',
              }));
              return out;
            },
            // Not asked again ahead; Generate asks for itself.
            () => null,
          ),
        );
      }, CHECK_AFTER);
    };
    wait();
    return () => clearTimeout(t);
    // The review reads this render's state; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sels, info, editable, capabilities]);
  /** Starts a run once Claude Sonnet 5.6 has reviewed it: a run set up well
      goes straight on; otherwise the node asks which proposal to take.
      `answer` is the user's own direction for an open review, which asks
      again. A review done ahead (as the node was set up) is used as is.
      Upscales, cutouts, rigs, animations, edits and skills run without
      one (reviewless). */
  async function review(id, kind, plan, c, answer) {
    // So is a long document wired in, whole (withDocTexts).
    if (
      plan.docs?.some((d) => d.partial) &&
      !(plan = await withDocTexts(kind, c, plan))
    )
      return;
    // A drawing wired in is reviewed as the picture it's sent.
    if (
      plan.images?.some((a) => a.standIn) &&
      !(plan = await sentDrawings(id, plan))
    )
      return;
    const key = runKey(kind, plan);
    const go = () => submit(id, kind, plan, c);
    if (
      reviewless(capabilities, kind, plan, c) ||
      (!answer && approved.current.get(id) === key)
    )
      return go();
    if (!answer && prereviewed.current.delete(id)) {
      approved.current.set(id, key);
      return go();
    }
    // A review already running, or this run's question already open.
    if (inFlight.current.has(id) || (!answer && reviews[id]?.key === key))
      return;
    inFlight.current.add(id);
    pendingAt.current[id] = new Date().toISOString();
    setPending((p) => ({
      ...p,
      [id]:
        answer || plansFirst(capabilities, kind, plan, c, verdicts)
          ? 'Planning'
          : 'Reviewing',
    }));
    setReviews(({ [id]: _, ...rest }) => rest);
    let out = null;
    try {
      // Reviewed ahead (or on its way): that review, unless it failed.
      out =
        (!answer && (await ahead.current.get(key))) ||
        (await reviewRun(reviewAsk(id, kind, plan, c, answer)));
    } catch (e) {
      toast(
        `${e.message || 'The review didn’t finish.'} Generating as it is.`,
        { quiet: true },
      );
    } finally {
      inFlight.current.delete(id);
      setPending(({ [id]: _, ...rest }) => rest);
    }
    // A server older than this page answers with one proposal, which
    // becomes the only option.
    if (out && !Array.isArray(out.options)) {
      const one = ['prompt', 'ar', 'dur', 'model', 'prepare'].some(
        (k) => out[k],
      );
      out = {
        ...out,
        question: 'Use this proposal?',
        options: one
          ? [
              {
                label: out.prepare
                  ? `Make ${out.prepare.name}`
                  : 'Proposed changes',
                detail: '',
                prompt: out.prompt || null,
                ar: out.ar || null,
                dur: out.dur || null,
                model: out.model || null,
                prepare: out.prepare || null,
              },
            ]
          : [],
      };
    }
    if (out && !answer)
      setVerdicts((v) => ({
        ...v,
        [key]: out.verdict === 'improve' && out.options.length ? 'plan' : 'go',
      }));
    // With the node's model, shape and length it reviewed: once one is
    // changed, the options' own proposal for it no longer applies.
    if (out?.verdict === 'improve' && out.options.length) {
      const r = {
        ...out,
        key,
        // The user's own answer to the question before, for askedOf.
        ...(answer ? { direction: answer.text } : {}),
        at: {
          model: plan.model?.id,
          ar: plan.settings?.ar ?? null,
          dur: plan.settings?.dur ?? null,
        },
      };
      return setReviews((v) => ({ ...v, [id]: r }));
    }
    approved.current.set(id, key);
    if (out?.summary && !quietRuns.current.has(id))
      toast(`Reviewed · ${out.summary}`, { quiet: true });
    await submit(id, kind, plan, c);
  }
  /** A choice on node `id`'s review: `pick` takes option `index` (with
      `text`, its prompt as edited, `sections`, its images' prompts, and
      `parts`, the files it makes as kept and edited, and `system`, whether
      they're built on a design system made first: see splitInto),
      making its images first when it has some, each on the model and
      settings in `images` or with the user's own image in its place, and
      the option's model, shape and length unless `keep` names them (picked
      for the node since it was reviewed); `direct` asks again with the
      user's own direction (`text`); `as-is` runs the node unchanged;
      `close` drops the question. */
  function chooseReview(
    id,
    choice,
    {
      index = 0,
      text = '',
      sections,
      parts,
      system = false,
      images = [],
      keep = [],
    } = {},
  ) {
    const r = reviews[id];
    const n = byId.get(id),
      i = info.get(id);
    if (choice === 'direct') {
      if (!r || !n || !i || !text.trim()) return;
      return review(id, n.kind, i, n.c, {
        text: text.trim().slice(0, 500),
        question: r.question,
      });
    }
    setReviews(({ [id]: _, ...rest }) => rest);
    if (!r || choice === 'close' || !n || !i || !guard()) return;
    if (choice === 'as-is') {
      save(id, { decided: decisionOf('review', r, -1) });
      approved.current.set(id, runKey(n.kind, i));
      return run(id);
    }
    const o = r.options[index];
    if (!o) return;
    if (o.parts?.length)
      return splitInto(
        n,
        r,
        index,
        (parts || o.parts).filter((x) => x?.prompt?.trim()),
        text || o.prompt || '',
        keep,
        system,
      );
    // The node takes the option's prompt, and its shape, length and model
    // unless they were picked for the node since it was reviewed.
    const fields = {};
    const prompt = (o.prepare ? o.prompt : text || o.prompt)?.trim();
    if (prompt) {
      fields.prompt = prompt;
      // Connected prompt text is in the rewrite; it isn't added again.
      fields.covers = i.texts || null;
      // The words the rewrite replaces, which the chat shows as what was
      // asked: the first ones while the prompt is still an earlier
      // review's.
      const own =
        n.c.asked && n.c.decided?.prompt === n.c.prompt
          ? n.c.asked
          : n.c.prompt;
      if (own?.trim() && own.trim() !== prompt) fields.asked = own.trim();
    }
    fields.decided = decisionOf('review', r, index, {
      prompt: fields.prompt || null,
      ...(r.direction ? { direction: r.direction } : {}),
    });
    const by = (k) => o[k] && !keep.includes(k);
    if (by('model')) {
      const m = modelFor(n.kind, o.model);
      Object.assign(fields, {
        model: m.id,
        ...settingsFor(m, { ...prefs[m.id], ...n.c }),
      });
    }
    if (by('ar')) Object.assign(fields, { ar: o.ar, arSet: true });
    if (by('dur')) fields.dur = o.dur;
    const c = { ...n.c, ...fields };
    /** Runs the node with its fields saved: reviewed, so straight away. */
    const start = () => {
      if (Object.keys(fields).length) save(id, fields);
      const plan = planFor(n.kind, c, inputsOf(id));
      const why = blocked() || plan.issue;
      if (why) return toast(why, { bad: true });
      approved.current.set(id, runKey(n.kind, plan));
      submit(id, n.kind, plan, c);
    };
    // A template's take was picked here: after its portrait, it runs as is.
    if (o.prepare && n.kind === 'image' && templateOf(n.c.template))
      prereviewed.current.add(id);
    if (o.prepare || o.sections?.length) {
      const page = n.kind === 'code';
      const list = [
        ...(o.prepare
          ? [{ ...o.prepare, prompt: text || o.prepare.prompt, refs: true }]
          : []),
        ...(o.sections || []).map((x, j) => ({
          ...x,
          prompt: sections?.[j] || x.prompt,
        })),
      ]
        .map((x, j) => ({
          ...x,
          // Its model and settings as set on the review, or an image of
          // the user's own.
          ...Object.fromEntries(
            Object.entries(images[j] || {}).filter(([, v]) => v != null),
          ),
        }))
        // An image of the user's own the page is already fed stays put.
        .filter(
          (x) =>
            !(
              page &&
              x.own &&
              inputsOf(id).some(
                (s) => s.kind === 'asset' && s.c.assetId === x.own.id,
              )
            ),
        );
      if (!list.length) return start();
      if (Object.keys(fields).length) save(id, fields);
      // A page keeps its references, which it shows, and starts once its
      // images are done.
      return prepareFor(n, list, page ? { keep: true, wait: true } : {});
    }
    start();
  }
  /** Takes option `index` of node `n`'s review `r` that makes several files
      (`list`, each { name, prompt }: a page's sections as HTML components,
      say): the node makes the first, and a new Code node for each of the
      others, wired from all that feeds the node, makes the rest, in a grid
      from where the node stands. Each sends its own prompt, then `shared`,
      which sets what they all have in common (one new brand, say). With
      `system`, a design system made first from what feeds the node and
      `shared` (splitSystem.js), in a column in front of the node, feeds
      every one, and they start once it's done; otherwise all start at
      once. Either way reviewed; the option's model too, unless `keep` names
      it. */
  function splitInto(n, r, index, list, shared, keep = [], system = false) {
    const o = r.options[index];
    const i = info.get(n.id);
    if (!list.length || !i) return;
    const m =
      o.model && !keep.includes('model') ? modelFor('code', o.model) : null;
    // The person's own words, which every part's run reads (askedOf).
    const own =
      n.c.asked && n.c.decided?.prompt === n.c.prompt ? n.c.asked : n.c.prompt;
    const decided = (prompt) =>
      decisionOf('review', r, index, {
        prompt,
        ...(r.direction ? { direction: r.direction } : {}),
      });
    const fieldsOf = (x) => {
      const prompt = [x.prompt.trim(), shared.trim()]
        .filter(Boolean)
        .join('\n\n');
      return {
        ...(m
          ? { model: m.id, ...settingsFor(m, { ...prefs[m.id], ...n.c }) }
          : {}),
        format: 'component',
        prompt,
        // Connected prompt text is in the rewrite; it isn't added again.
        covers: i.texts || null,
        ...(own?.trim() && own.trim() !== prompt ? { asked: own.trim() } : {}),
        decided: decided(prompt),
      };
    };
    const sources = inputsOf(n.id);
    const first = { ...n.c, ...fieldsOf(list[0]) };
    const plan = planFor('code', first, sources);
    // The design system they're built on, on the same model, when there
    // are several to match.
    let sys = null;
    if (system && list.length > 1) {
      const prompt = splitSystemPrompt(
        list.map((x) => x.name),
        shared,
      );
      const c = fresh('code', {
        model: plan.model.id,
        ...settingsFor(plan.model, { ...first, format: 'system' }),
        format: 'system',
        name: 'Design system',
        prompt,
        covers: i.texts || null,
        ...(own?.trim() ? { asked: own.trim() } : {}),
        decided: decided(prompt),
      });
      sys = { id: uid(), c, plan: planFor('code', c, sources) };
    }
    // None starts unless all can; each component reads the design system
    // too.
    const why = blocked() || plan.issue || sys?.plan.issue;
    if (why) return toast(why, { bad: true });
    // A node still named as it was made takes its part's name.
    const named = (x) => x.name.slice(0, 60);
    // Waiting for the design system, they start once it's done.
    const waits = sys ? { waitFor: [sys.id], waitBy: user.id } : {};
    const fields = {
      ...fieldsOf(list[0]),
      ...(/^Code \d+$/.test(n.c.name || '') ? { name: named(list[0]) } : {}),
      ...waits,
    };
    // The node as it stands once its review closes, with its footer back.
    const card = worldRef.current?.querySelector(
      `[data-node="${n.id}"] .lv-review`,
    );
    const t = { ...rectOf(n), id: n.id };
    if (card) t.h -= card.offsetHeight - FOOT_H;
    const w = t.w,
      h = Math.max(t.h, plannedH('code', first)),
      gap = LINK_GAP / 2;
    // The design system in a column in front of the node, after what feeds
    // it, with what's in its way moved right (insertColumn), first, so
    // what waits for it finds it.
    const moved = new Map();
    if (sys) {
      sys.h = plannedH('code', sys.c);
      const left = sources
        .map((x) => ({ ...rectOf(x), id: x.id }))
        .filter((b) => b.x + b.w <= t.x);
      const col = insertColumn({
        nodes: drawn.map((x) =>
          x.id === t.id ? t : { ...rectOf(x), id: x.id },
        ),
        edges,
        target: t,
        left,
        w,
        h: sys.h,
        gap: LINK_GAP,
        grid: GRID,
      });
      for (const id of col.moving) {
        const x = byId.get(id);
        if (!x) continue;
        moved.set(id, col.dx);
        // The node moves with its own fields, in one save.
        if (id === n.id) fields.x = x.x + col.dx;
        else save(id, { x: x.x + col.dx });
      }
      t.x += col.dx;
      Object.assign(sys.c, { x: Math.round(col.x), y: snapGrid(t.y), w });
      placed.current.push({
        x: sys.c.x,
        y: sys.c.y,
        w,
        h: sys.h,
        at: Date.now(),
      });
      save(sys.id, sys.c, { create: true });
      for (const e of edges.filter((e) => e.to === n.id))
        save(
          uid(),
          { type: 'edge', from: e.from, to: sys.id },
          { create: true },
        );
      save(uid(), { type: 'edge', from: sys.id, to: n.id }, { create: true });
    }
    save(n.id, fields);
    // One grid with the node first when the room around it is clear, else
    // the others in a block of their own beside it.
    const others = [...taken(n.id, moved), t];
    let cols = list.length <= 4 ? list.length : list.length <= 9 ? 3 : 4;
    let cell = (at) => [
      t.x + (at % cols) * (w + gap),
      t.y + Math.floor(at / cols) * (h + gap),
    ];
    if (!list.slice(1).every((_, k) => clearOf(others, ...cell(k + 1), w, h))) {
      const more = list.length - 1;
      cols = more <= 3 ? more : more <= 9 ? 3 : 4;
      const rows = Math.ceil(more / cols);
      const [bx, by] = findSpot(
        others,
        t.x + w + LINK_GAP,
        t.y,
        cols * (w + gap) - gap,
        rows * (h + gap) - gap,
        'right',
        GRID,
      );
      cell = (at) => [
        bx + ((at - 1) % cols) * (w + gap),
        by + Math.floor((at - 1) / cols) * (h + gap),
      ];
    }
    placed.current.push({ ...t, at: Date.now() });
    const settings = settingsFor(plan.model, first);
    const runs = [{ id: n.id, c: { ...n.c, ...fields } }];
    list.slice(1).forEach((x, k) => {
      const [cx, cy] = cell(k + 1);
      placed.current.push({ x: cx, y: cy, w, h, at: Date.now() });
      const id = uid();
      const c = fresh('code', {
        model: plan.model.id,
        ...settings,
        ...fieldsOf(x),
        name: named(x),
        // In line with the node, wherever it stands.
        x: Math.round(cx),
        y: Math.round(cy),
        w,
        ...waits,
      });
      save(id, c, { create: true });
      for (const e of edges.filter((e) => e.to === n.id))
        save(uid(), { type: 'edge', from: e.from, to: id }, { create: true });
      if (sys)
        save(uid(), { type: 'edge', from: sys.id, to: id }, { create: true });
      runs.push({ id, c });
    });
    select([...(sys ? [sys.id] : []), ...runs.map((x) => x.id)]);
    const R = [
      ...(sys ? [{ x: sys.c.x, y: sys.c.y, w, h: sys.h }] : []),
      ...runs.map((x, k) =>
        k ? { x: x.c.x, y: x.c.y, w, h } : { x: t.x, y: t.y, w, h },
      ),
    ];
    const bx = Math.min(...R.map((b) => b.x)),
      by = Math.min(...R.map((b) => b.y));
    const box = {
      x: bx,
      y: by,
      w: Math.max(...R.map((b) => b.x + b.w)) - bx,
      h: Math.max(...R.map((b) => b.y + b.h)) - by,
    };
    const k = viewRef.current.k,
      host = hostRef.current;
    if (
      box.w * k > host.clientWidth - padL - padR - 80 ||
      box.h * k > host.clientHeight - 140
    )
      fit(true, R);
    else centerOn(box);
    if (sys) {
      approved.current.set(sys.id, runKey('code', sys.plan));
      submit(sys.id, 'code', sys.plan, sys.c);
      // The waiting effect starts each once it's done, as reviewed.
      for (const x of runs) prereviewed.current.add(x.id);
      return toast(
        `Making the design system first. ${runs.length === 1 ? runs[0].c.name : `The ${runs.length} components`} ${runs.length === 1 ? 'starts' : 'start'} when it’s done.`,
        { quiet: true },
      );
    }
    for (const x of runs) {
      const p = planFor('code', x.c, sources);
      approved.current.set(x.id, runKey('code', p));
      submit(x.id, 'code', p, x.c);
    }
  }
  /** Makes the images a review proposed (`list`: name, prompt, model, shape,
      resolution and quality, and refs when the target's reference images go
      into it) and inserts them in front of `target`, in a column, each
      feeding it. One with `own`, an image of the user's own, goes in as
      that library image instead, made of nothing. Whatever is in the
      column's way (the target, a node sitting between it and its
      references) moves right with what follows (see insertColumn). For a 3D
      model or video the new image takes the references' place on the
      target; with `keep` (a page) they stay, since the page shows them. The
      target runs once the user has seen the image, or with `wait`, by
      itself once every image is done. */
  function prepareFor(target, list, { keep = false, wait = false } = {}) {
    const isImage = (x) => {
      const a =
        x?.kind === 'asset'
          ? assetById.get(x.c.assetId)
          : x?.kind === 'image'
            ? outputOf(x)
            : null;
      return a?.kind === 'image' && !a.archived;
    };
    const direct = inputsOf(target.id);
    const sources = direct.filter(isImage);
    // Images attached to a prompt feeding the target feed the new image too.
    // They stay on the prompt; the new image, wired straight in, is the one
    // a 3D target reads (see planFor).
    const wired = withAttached(direct).filter(isImage);
    const w = NODE_W.image;
    // The target as it stands once its review closes, with its footer back.
    const card = worldRef.current?.querySelector(
      `[data-node="${target.id}"] .lv-review`,
    );
    const t = { ...rectOf(target), id: target.id };
    if (card) t.h -= card.offsetHeight - FOOT_H;
    // The new images, in one column top-aligned with the target.
    const planned = list.map((p) => {
      if (p.own) {
        // Its picture at the node's width (4:3 until it's measured), under
        // its header and above its footer.
        const size = knownSize(p.own);
        return {
          p,
          content: {
            type: 'asset',
            assetId: p.own.id,
            name: (p.name || p.own.name || 'Reference').slice(0, 60),
            w: NODE_W.asset,
            z: maxZ() + 1,
          },
          h: 89 + (NODE_W.asset - 20) * (size ? size[1] / size[0] : 3 / 4),
        };
      }
      let model = modelFor('image', p.model);
      if (unavailable(model, capabilities))
        model = firstModel('image', capabilities);
      const content = fresh('image', {
        name: p.name,
        prompt: p.prompt.trim(),
        model: model.id,
        ...settingsFor(model, {
          ...prefs[model.id],
          ar: p.ar,
          ...(p.res ? { res: p.res } : {}),
          ...(p.quality ? { quality: p.quality } : {}),
          n: 1,
        }),
        ...(p.ar ? { arSet: true } : {}),
      });
      return { p, content, h: plannedH('image', content) };
    });
    // In the gap between the references and the target when it's clear;
    // otherwise right after the references (or in the target's place), with
    // everything in the way pushed right, so the column covers no node.
    const left = sources
      .map((s) => ({ ...rectOf(s), id: s.id }))
      .filter((r) => r.x + r.w <= t.x);
    const { x, dx, moving } = insertColumn({
      nodes: drawn.map((n) => (n.id === t.id ? t : { ...rectOf(n), id: n.id })),
      edges,
      target: t,
      left,
      w,
      h:
        planned.reduce((s, m) => s + m.h, 0) +
        (LINK_GAP / 2) * (planned.length - 1),
      gap: LINK_GAP,
      grid: GRID,
    });
    for (const id of moving) {
      const n = byId.get(id);
      if (n) save(id, { x: n.x + dx });
    }
    if (!keep)
      for (const s of wired) {
        const old = edges.find((e) => e.from === s.id && e.to === target.id);
        if (old) save(old.id, {}, { remove: true });
      }
    let y = t.y;
    const made = planned.map(({ p, content: c, h }) => {
      const id = uid();
      const content = { ...c, x, y: snapGrid(y) };
      y += h + LINK_GAP / 2;
      save(id, content, { create: true });
      const feeds = p.refs && !p.own ? wired : [];
      for (const s of feeds)
        save(uid(), { type: 'edge', from: s.id, to: id }, { create: true });
      save(uid(), { type: 'edge', from: id, to: target.id }, { create: true });
      return {
        id,
        content,
        h,
        plan: p.own ? null : planFor('image', content, feeds),
      };
    });
    const making = made.filter((m) => m.plan);
    select(made.map((m) => m.id));
    // The references, the new images and the target, in one view.
    fit(true, [
      ...left,
      ...made.map((m) => ({ x, y: m.content.y, w, h: m.h })),
      { ...t, x: t.x + dx },
    ]);
    const why = blocked() || making.find((m) => m.plan.issue)?.plan.issue;
    if (why) return toast(why, { bad: true });
    // Sonnet 5.6 wrote these prompts; they run without another review.
    for (const m of making) {
      approved.current.set(m.id, runKey('image', m.plan));
      submit(m.id, 'image', m.plan, m.content);
    }
    const name = target.c.name || KLABEL[target.kind];
    const what =
      making.length === 1 ? making[0].content.name : `${making.length} images`;
    if (!wait)
      return toast(
        making.length
          ? `Making ${what} first. Generate ${name} once it looks right.`
          : `Your image is in. Generate ${name} when you’re ready.`,
        {
          quiet: true,
        },
      );
    // The waiting effect starts the target once every image is done (a
    // library image already is).
    prereviewed.current.add(target.id);
    save(target.id, { waitFor: made.map((m) => m.id), waitBy: user.id });
    toast(
      making.length
        ? `Making ${what} first. ${name} starts when they’re done.`
        : `${name} starts with your images.`,
      { quiet: true },
    );
  }
  /** Creates a node fed by `sources` and generates it straight away when possible. */
  function generateInto(kind, sources) {
    const made = addNode(kind, null, sources);
    if (!made) return;
    const plan = planFor(kind, made.content, made.feeds);
    const why = blocked() || plan.issue;
    if (why) return toast(why, { bad: true });
    if (!plan.prompt)
      return toast('Add direction to the new node, then generate.', {
        quiet: true,
      });
    review(made.id, kind, plan, made.content);
  }
  // Generate straight from a prompt: reuse an idle node it already feeds, or make one.
  function quick(id, anchor) {
    const p = byId.get(id);
    if (!p || !guard()) return;
    const kind = mediumOf(p);
    if (!(p.c.text || '').trim()) {
      setFocusId(id);
      return toast('Write a prompt first.', { quiet: true });
    }
    if (kind === 'auto') return autoPlan(id, anchor);
    const idle = edges
      .filter((e) => e.from === id)
      .map((e) => byId.get(e.to))
      .find(
        (t) =>
          t?.kind === kind &&
          // Auto's nodes carry their own prompt, not this one.
          t.c.planFrom !== id &&
          info.get(t.id)?.status === 'idle' &&
          !(kind === '3d' && info.get(t.id)?.upload),
      );
    if (idle) {
      select([idle.id]);
      centerOn(rectOf(idle));
      return run(idle.id);
    }
    generateInto(kind, [p]);
  }
  /** The Generate button of prompt `id` on the canvas, to anchor its plan. */
  const generateButton = (id) =>
    hostRef.current?.querySelector(
      `.node[data-node="${id}"] .node-f .btn-primary`,
    );
  /** Auto: Claude Sonnet 5.6 plans the nodes prompt `id` becomes, and the
      plan waits for confirmation. The same text reopens its last plan. */
  async function autoPlan(id, anchor) {
    const p = byId.get(id);
    const text = (p.c.text || '').trim();
    const why = blocked();
    if (why) return toast(why, { bad: true });
    const open = (plan) => {
      const a = anchor?.isConnected ? anchor : generateButton(id);
      if (!a) return;
      setPlanPop({
        id,
        text,
        plan,
        rect: a.getBoundingClientRect(),
        anchor: a,
      });
    };
    // What is attached to the prompt: the plan knows to use it rather than
    // ask for it, and is made again if it changes.
    const att = sortInputs('image', inputsOf(id));
    // Its videos and code files are ones the prompt may ask to change: an
    // edit is planned as the same kind and format, and runs on the file's
    // own model and settings.
    const sources = inputsOf(id).map(editSource).filter(Boolean).slice(0, 4);
    // Pages attached (a page pasted from the web, say), which the plan
    // reads an outline of: a request to take one apart goes by its real
    // sections. They aren't counted as documents too.
    const read = sortInputs('code', inputsOf(id));
    const pages = read.codes.slice(0, 4).map((a) => a.id);
    const references = {
      images: att.images.length,
      videos: att.videos.length,
      docs: read.docs.length,
      ...(sources.length
        ? {
            sources: sources.map((s) => ({
              kind: s.kind,
              format: s.format,
              model: s.model?.name || null,
              prompt: s.prompt,
              ar: s.kind === 'video' ? s.settings.ar || null : null,
              dur: s.kind === 'video' ? s.settings.dur || null : null,
            })),
          }
        : {}),
    };
    const refKey = JSON.stringify({ references, pages });
    const last = planned.current.get(id);
    if (last?.text === text && last.refKey === refKey) return open(last.plan);
    if (planning[id]) return;
    setPlanning((s) => ({ ...s, [id]: true }));
    try {
      const plan = await planNodes({
        prompt: text,
        references,
        ...(pages.length ? { pages } : {}),
        nodeId: id,
      });
      // Each edit names the node whose file it makes again.
      for (const o of plan.options)
        for (const pn of o.nodes)
          pn.editOf = pn.edit ? sources[pn.edit - 1]?.id || null : null;
      planned.current.set(id, { text, refKey, plan });
      open(plan);
    } catch (e) {
      toast(
        `${e.message || 'This prompt couldn’t be planned.'} Pick a medium to generate it directly.`,
        { bad: true },
      );
    } finally {
      setPlanning((s) => {
        const next = { ...s };
        delete next[id];
        return next;
      });
    }
  }
  /** Whether planned node `pn` has every image it needs among `refs` (one
      per need: an asset, false for a stand-in, or unanswered). */
  const hasRefs = (pn, refs = []) =>
    !!pn.uses?.length && pn.uses.every((i) => refs[i]);
  /** The reference nodes feeding a planned node, as planFor reads them. */
  const refInputs = (pn, refs) =>
    hasRefs(pn, refs)
      ? pn.uses.map((i) => ({
          id: 'ref-' + refs[i].id,
          kind: 'asset',
          c: { assetId: refs[i].id },
        }))
      : [];
  /** Which of `shots` (planned images, each with a shape) leads the look:
      one named as the hero, else the widest. */
  const leadShot = (shots) => {
    const named = shots.findIndex((x) => /\bhero\b/i.test(x.name || ''));
    if (named >= 0) return named;
    const wide = (ar = '4:3') => {
      const [a, b] = ar.split(':').map(Number);
      return a / b;
    };
    return shots.reduce(
      (k, x, i) => (wide(x.ar) > wide(shots[k].ar) ? i : k),
      0,
    );
  };
  /** `fields` for an image matched to a lead: its prompt says to take the
      lead's look from its reference. */
  const styled = (fields) => ({
    ...fields,
    prompt: `${STYLE_GUIDE}\n\n${fields.prompt}`,
  });
  /** Node `n`'s fields once `job`, a new version of its file `from`,
      joins it: in the gallery in that file's place (nodeRuns.js). */
  // (`also`: a version it takes in as well, which goes from the gallery with it.)
  const versionOf = (n, job, from, also = null) => {
    const v = withRun(n.c, job.id, from ? jobOf(from) : null);
    return {
      ...(also ? withRun({ ...n.c, ...v }, job.id, jobOf(also)) : v),
      pick: null,
    };
  };
  /** The page node `id` shows: the file, its HTML and its pictures. */
  async function pageOf(id) {
    const n = byId.get(id),
      page = n && outputOf(n);
    if (!page) return null;
    const html = await pageText(page);
    return { n, page, html, imgs: pageImages(html) };
  }
  /** New pictures for page `id`'s pictures at `indexes`: one an image node
      feeding the page made runs that node again; the rest get new image
      nodes from prompts Claude Sonnet 5.6 writes, the lead first and the
      others matched to it. The page takes them, as a new version, once
      they're made (the filling effect). */
  async function fillPage(id, indexes) {
    if (!guard() || writing[id] || byId.get(id)?.c.fills?.length) return;
    const why = blocked();
    if (why) return toast(why, { bad: true });
    let p;
    try {
      p = await pageOf(id);
    } catch {
      return toast('The page couldn’t be read. Try again.', { bad: true });
    }
    if (!p) return;
    const target = p.imgs.filter((x) => indexes.includes(x.index));
    const again = [],
      others = [];
    for (const x of target) {
      const maker =
        x.asset &&
        inputsOf(id).find(
          (m) =>
            m.kind === 'image' && galleryOf(m).some((a) => a.id === x.asset),
        );
      if (maker && !again.some((a) => a.maker.id === maker.id))
        again.push({ x, maker });
      else others.push(x);
    }
    let planned = null;
    if (others.length) {
      setWriting((w) => ({ ...w, [id]: true }));
      try {
        planned = await pageImagePrompts({
          title: pageTitle(p.html),
          colours: pageColours(p.html),
          images: others.map((x) => ({
            index: x.index,
            alt: x.alt,
            heading: x.heading,
            next: x.next,
            kind: x.kind,
          })),
        });
      } catch (e) {
        return toast(e.message || 'The prompts couldn’t be written.', {
          bad: true,
        });
      } finally {
        setWriting(({ [id]: _, ...rest }) => rest);
      }
    }
    const page = byId.get(id);
    if (!page) return;
    // New image nodes stand in a column left of the page, the lead first.
    const shots = planned?.images || [];
    const lead = shots.find((x) => x.lead);
    const order = lead ? [lead, ...shots.filter((x) => x !== lead)] : shots;
    const made = [];
    let below = page.y;
    for (const x of order) {
      const pn = { kind: 'image', name: x.name, prompt: x.prompt, ar: x.ar };
      const follows = lead && x !== lead;
      const base = plannedFields(pn, null, [], follows ? 1 : 0);
      const fields = follows ? styled(base) : base;
      const h = plannedH('image', fields);
      const [nx, ny] = freeSpot(
        page.x - NODE_W.image - LINK_GAP * 2,
        below,
        NODE_W.image,
        h,
        true,
      );
      below = ny + h;
      const nid = uid();
      const c = {
        ...fresh('image', { x: snapGrid(nx), y: snapGrid(ny) }),
        ...fields,
        planFrom: null,
      };
      made.push({ id: nid, x, c, follows });
    }
    const leadId = made[0]?.id;
    for (const m of made) {
      if (m.follows) Object.assign(m.c, { waitFor: [leadId], waitBy: user.id });
      save(m.id, m.c, { create: true });
      save(uid(), { type: 'edge', from: m.id, to: id }, { create: true });
      if (m.follows)
        save(uid(), { type: 'edge', from: leadId, to: m.id }, { create: true });
    }
    save(id, {
      fills: [
        ...again.map(({ x, maker }) => ({
          index: x.index,
          node: maker.id,
          from: outputOf(maker)?.id || null,
        })),
        ...made.map((m) => ({ index: m.x.index, node: m.id, from: null })),
      ],
      fillBy: user.id,
      fillPage: p.page.id,
    });
    for (const { maker } of again) run(maker.id);
    const first = made[0];
    if (first) {
      const plan = planFor('image', first.c, []);
      if (plan.issue) toast(plan.issue, { bad: true });
      else review(first.id, 'image', plan, first.c);
    }
    const n = again.length + made.length;
    toast(
      `Making ${n} ${n === 1 ? 'picture' : 'pictures'} for ${page.name}${made.length > 1 ? ', the first setting the look' : ''}.`,
      { quiet: true },
    );
  }
  /** Puts `src` (a library image's address, or an Aura preset's link) in
      page `id`'s picture `index`, as a new version of the page. */
  async function pickPageImage(id, index, src) {
    const n = byId.get(id),
      page = n && outputOf(n);
    if (!page || !guard()) return;
    try {
      const { job } = await editPage({
        pageId: page.id,
        replacements: [{ index, src }],
      });
      await save(id, versionOf(byId.get(id) || n, job, page));
      toast(`Updated ${n.name}`, { quiet: true });
    } catch (e) {
      fail(e);
    }
  }
  /** The flow before node `id`, for a skill to be written from: each node
      upstream as a numbered step, farthest first (what it is, its model and
      settings, its prompt, document or file, what it was asked to change,
      what it made and which steps fed it), and up to `most` of the images
      it showed, the latest result first. */
  const flowOf = (id, most = 8) => {
    const far = new Map();
    let ring = inputsOf(id).filter(Boolean);
    for (let d = 1; ring.length && d <= 30; d++) {
      const next = [];
      for (const x of ring) {
        if (x.id === id || far.get(x.id) >= d) continue;
        far.set(x.id, d);
        next.push(...inputsOf(x.id).filter(Boolean));
      }
      ring = next;
    }
    const steps = [...far.keys()]
      .map((x) => byId.get(x))
      .filter(Boolean)
      .sort((a, b) => far.get(b.id) - far.get(a.id) || a.x - b.x)
      .slice(-60);
    const num = new Map(steps.map((n, i) => [n.id, i + 1]));
    // The images it showed, the results nearest this node first.
    const images = [];
    const fileOf = (n) => {
      const i = info.get(n.id);
      return n.kind === 'asset' ? i?.asset : i?.picked || i?.outs?.[0] || null;
    };
    for (const n of [...steps].reverse()) {
      const a = fileOf(n);
      if (a?.kind === 'image' && !images.includes(a) && images.length < most)
        images.push(a);
    }
    const shown = (a) =>
      images.includes(a) ? ` (attached image ${images.indexOf(a) + 1})` : '';
    const clip = (t, max) => {
      const s = String(t || '').trim();
      return s.length > max ? s.slice(0, max) + '…' : s;
    };
    const text = steps
      .map((n) => {
        const i = info.get(n.id) || {};
        const st = i.settings || {};
        const fed = inputsOf(n.id)
          .filter((x) => x && num.has(x.id))
          .map((x) => `step ${num.get(x.id)}`);
        const a = fileOf(n);
        const what =
          n.kind === 'text'
            ? 'Prompt'
            : n.kind === 'doc'
              ? isCalcDoc(n.c)
                ? 'Calculator'
                : `Document (${docExt(n.c)})`
              : n.kind === 'asset'
                ? `Reference ${a?.kind || 'file'}`
                : `${KLABEL[n.kind]} node`;
        const how = i.model
          ? [
              i.model.name,
              FORMAT_LABEL[st.format],
              st.ar,
              st.res && fmtRes(st.res),
              st.quality && `${st.quality} quality`,
              st.n > 1 && `${st.n} images`,
              st.dur && `${st.dur} s`,
              st.effort && `${st.effort} effort`,
              st.rigging && st.rigging !== 'off' && st.rigging,
              st.voice &&
                `voice ${voiceOptions(i.model, { all: true }).find((x) => x.v === st.voice)?.label || st.voice}`,
            ]
              .filter(Boolean)
              .join(' · ')
          : '';
        return [
          `Step ${num.get(n.id)} · ${what} "${n.name}"${how ? ` · ${how}` : ''}`,
          fed.length && `Fed by ${fed.join(', ')}.`,
          n.kind === 'text' && clip(n.c.text, 4000),
          n.kind === 'doc' &&
            clip(
              isCalcDoc(n.c)
                ? withAnswers(docText(n.c), {
                    rates: calcRates(),
                    home: HOME_CURRENCY,
                  })
                : docText(n.c),
              6000,
            ),
          n.kind === 'asset' && a && `File: "${a.name}"${shown(a)}`,
          OUTPUTS.includes(n.kind) &&
            (n.c.prompt || '').trim() &&
            `${n.c.edit || n.c.editOf ? 'Asked to change' : 'Prompt'}: ${clip(n.c.prompt, 4000)}`,
          OUTPUTS.includes(n.kind) &&
            (i.outs?.length
              ? `Made ${i.outs.length} ${i.outs.length === 1 ? 'version' : 'versions'}; the one used: ${a?.kind || n.kind}${a ? shown(a) : ''}.`
              : 'Not generated yet.'),
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n')
      .slice(0, 60000);
    return { text: text || 'This node has nothing before it.', images };
  };
  /** Turn into skill: a Code node writing a SKILL.md from the flow before
      node `id`, on Claude Sonnet 5.6 where it runs. It waits for Generate,
      which shows the cost, and takes optional direction in its prompt. */
  function turnIntoSkill(id) {
    const src = byId.get(id);
    if (!src || !guard()) return;
    const model =
      [modelFor('code', 'claude-sonnet-5-6'), ...makersFor('code')].find(
        (m) => m && !unavailable(m, capabilities),
      ) || firstModel('code', capabilities);
    const made = addNode('code', null, [src], {
      model: model.id,
      name: autoName('code', 'Skill'),
      ...settingsFor(model, { ...prefs[model.id], format: 'skill' }),
    });
    if (made)
      toast(
        'Skill added. It reads the whole flow before it; add direction if you like, then Generate.',
        { quiet: true },
      );
  }
  /** The video or code file node `x` holds, as something a prompt it's wired
      into can ask to change (an SVG is code, kept as an image): its kind,
      format and prompt, and the model and settings its node made it with
      (none for a file only uploaded there). Null for anything else. */
  const editSource = (x) => {
    if (!x || x.kind === 'text') return null;
    const f = sortInputs('code', [x]);
    const a = f.videos[0] || f.codes[0] || f.images.find(isSvgAsset);
    if (!a) return null;
    const kind = a.kind === 'video' ? 'video' : 'code';
    // As its node runs them, with the shape it took from a start frame.
    const i = x.kind === kind ? info.get(x.id) : null;
    const model = i?.model || null;
    const settings = (model && i.settings) || {};
    return {
      id: x.id,
      kind,
      format:
        kind === 'code'
          ? isSvgAsset(a)
            ? 'svg'
            : settings.format && settings.format !== 'svg'
              ? settings.format
              : 'website'
          : null,
      model,
      settings,
      prompt: (a.prompt || '').trim().slice(0, 2000) || null,
    };
  };
  /** A new version of edit source `s`'s file: its node's own model and
      settings, in its format; for a file only uploaded, the first model
      that takes it. `direct` is for a node the file feeds straight in, so
      a video goes to a model that takes reference videos. Otherwise it's an
      edit (`editOf` names the file's node), fed what the file was made from
      (recipeOf), so a model that can't take the file itself still makes it
      again. */
  const editFields = (s, direct = false) => {
    const ready = (m) => m && !unavailable(m, capabilities);
    const takes = (m) => s.kind !== 'video' || m.videos > 0;
    const own = ready(s.model) && (!direct || takes(s.model)) ? s.model : null;
    const model =
      own ||
      makersFor(s.kind).find((m) => ready(m) && takes(m)) ||
      firstModel(s.kind, capabilities);
    // Its own settings, or on another model those that carry over, in its
    // shape whatever else is attached.
    const settings = settingsFor(model, {
      ...(own ? {} : prefs[model.id]),
      ...byId.get(s.id)?.c,
      ...(s.settings.ar ? { ar: s.settings.ar } : {}),
      ...(s.format ? { format: s.format } : {}),
    });
    return {
      model: model.id,
      ...settings,
      ...(model.ar && settings.ar ? { arSet: true } : {}),
      ...(direct ? {} : { editOf: s.id }),
    };
  };
  /** What an edit of a file is fed besides its prompt: what the file was
      made from (its start frame, references and documents). */
  const recipeOf = (pn) =>
    pn.editOf && byId.has(pn.editOf)
      ? withAttached(inputsOf(pn.editOf)).filter((x) => x.kind !== 'text')
      : [];
  /** A planned node's content: the model new nodes of its kind start with
      (one that takes the reference images, when given, or makes its sound),
      the plan's prompt (or its stand-in prompt), shape, rigging, length and
      format, and one image per run. An edit of an attached file runs on the
      file's own model and settings instead (editFields). */
  const plannedFields = (pn, promptId, refs, extra = 0) => {
    const src = pn.editOf && editSource(byId.get(pn.editOf));
    if (src && src.kind === pn.kind)
      return {
        name: pn.name,
        prompt: pn.prompt,
        planFrom: promptId,
        ...editFields(src),
      };
    const withRefs = hasRefs(pn, refs);
    // A model picked for it in the plan.
    const picked = pn.model && planModels(pn).find((m) => m.id === pn.model);
    // A transparent PNG needs a model that makes one (startModel).
    const clear = pn.kind === 'image' && startModel('image', pn.prompt);
    const model =
      picked ||
      (clear?.transparent && asksTransparent(pn.prompt) && clear) ||
      // Taking its references (a follower takes the lead's too): the model
      // it would start on when that takes them.
      ((withRefs || extra) &&
        startModel(
          pn.kind,
          pn.prompt,
          (withRefs ? pn.uses.length : 0) + extra,
        )) ||
      // A sound: the model new nodes start on when it makes that sound
      // (ElevenLabs v4 for a voiceover), else the first that does.
      (pn.sound &&
        [startModel(pn.kind), ...makersFor(pn.kind)].find(
          (m) => m?.audio === pn.sound && !unavailable(m, capabilities),
        )) ||
      (pn.kind === 'code' && bestModelFor(pn.format)) ||
      startModel(pn.kind);
    // The planned length where the model takes any, else its nearest one.
    const dur =
      pn.dur && model.durRange
        ? durOf(model, pn.dur)
        : pn.dur && model.dur
          ? model.dur.reduce((a, b) =>
              Math.abs(b - pn.dur) < Math.abs(a - pn.dur) ? b : a,
            )
          : null;
    const chosen = {
      ...(pn.ar ? { ar: pn.ar } : {}),
      ...(pn.kind === 'image' ? { n: 1 } : {}),
      ...(pn.kind === '3d' ? { rigging: pn.rigging } : {}),
      ...(pn.format ? { format: pn.format } : {}),
      ...(pn.kind === 'code' && model === bestModelFor(pn.format)
        ? { effort: bestEffort(pn.format, prefs[model.id]?.effort) }
        : {}),
      ...(dur ? { dur } : {}),
      // A voice the chat planned it in (server/chat.js voice).
      ...(pn.voice ? { voice: pn.voice } : {}),
    };
    return {
      name: pn.name,
      prompt: withRefs || !pn.uses?.length ? pn.prompt : pn.placeholder,
      planFrom: promptId,
      model: model.id,
      ...settingsFor(model, { ...prefs[model.id], ...chosen }),
      ...(pn.ar ? { arSet: true } : {}),
    };
  };
  /** The models a planned node can be made with here: its kind's makers
      that run, an audio node's only those that make its sound. */
  const planModels = (pn) =>
    makersFor(pn.kind).filter(
      (m) =>
        !unavailable(m, capabilities) && (!pn.sound || m.audio === pn.sound),
    );
  /** Plan `plan` with node `j` of option `k` changed by `patch` (its model
      or shape, as picked in the plan). */
  const planWith = (plan, k, j, patch) => ({
    ...plan,
    options: plan.options.map((o, i) =>
      i !== k
        ? o
        : {
            ...o,
            nodes: o.nodes.map((pn, n) => (n === j ? { ...pn, ...patch } : pn)),
          },
    ),
  });
  /** Model, prompt, credits and any issue for each node of each planned
      option, given the images `refs` answering its needs. */
  const planRows = (pop, refs) => {
    // A chat's plan prices its rows on a stand-in prompt (chatRows).
    const p = pop.virtual || byId.get(pop.id);
    return pop.plan.options.map((o, k) =>
      o.nodes.map((pn, j) => {
        const fields = plannedFields(pn, pop.id, refs);
        const plan = planFor(pn.kind, fields, [
          p,
          ...refInputs(pn, refs),
          ...pagesFor(pop, k, j),
          ...recipeOf(pn),
        ]);
        return {
          model:
            (plan.model?.name || KLABEL[pn.kind]) +
            (pn.voiceName ? ` · ${pn.voiceName}` : ''),
          // What can be changed here before it's made: the model, and the
          // shape when the model has a choice. Not for an edit, which keeps
          // its file's own.
          picks: !fields.editOf && !!plan.model,
          modelId: plan.model?.id || null,
          models: planModels(pn),
          ar: plan.settings?.ar || null,
          ars: plan.model?.ar || [],
          format: plan.settings?.format
            ? FORMAT_LABEL[plan.settings.format]
            : null,
          // An edit names the node whose file it makes again.
          edits: fields.editOf ? byId.get(fields.editOf)?.name || null : null,
          // Until each need is answered, show the prompt that uses it.
          prompt: pn.uses?.some((i) => refs[i] === undefined)
            ? pn.prompt
            : fields.prompt,
          refs: hasRefs(pn, refs),
          credits: creditsFor(plan.model, plan.settings),
          // A page holds the most it can cost and is charged for its
          // tokens: the least it's likely to cost (the same for the rest).
          least: creditRange(plan.model, plan.settings).min,
          // A 3D model is made from an image, never from a stand-in's words.
          issue:
            plan.issue ||
            (pn.kind === '3d' &&
            !plan.images.length &&
            !pn.uses?.some((i) => refs[i] === undefined)
              ? 'A 3D model is made from an image. Add one, or leave this out.'
              : null),
        };
      }),
    );
  };
  /** About how tall a planned node grows once its prompt and first result
      show, so the nodes stacked below it start clear of it. */
  const plannedH = (kind, c) => {
    const w = c.w || NODE_W[kind];
    const [a, b] = ratioOf(kind, c.ar).split('/').map(Number);
    const lines = Math.ceil((c.prompt || '').length / ((w - 40) / 6.6));
    return 150 + Math.min(lines * 18 + 16, 300) + ((w - 24) * b) / a;
  };
  /** Makes the confirmed nodes of a plan, wired from its prompt (and from
      the images `refs` given for its needs), and runs them when `go`. Empty
      nodes the prompt already feeds are used first. Images planned for a
      page feed it; the page waits for them and starts once they're done. */
  function applyPlan(pop, choice, keep, go, refs = [], fromChat = false) {
    const p = byId.get(pop.id);
    // A chat's plan leaves the canvas's own open plan be.
    if (!fromChat) setPlanPop(null);
    if (!p || !guard()) return;
    // The canvas's history chat keeps this plan (the plan action): it now
    // shows what the plan made.
    if (!fromChat && pop.plan.chatMessage)
      api('chatApply', {
        workspaceId,
        messageId: pop.plan.chatMessage,
        promptId: p.id,
      }).catch(() => {});
    const option = pop.plan.options[choice];
    const todo = keep.map((j) => option.nodes[j]);
    save(p.id, {
      decided: decisionOf(
        'plan',
        {
          summary: pop.plan.context,
          options: pop.plan.options.map((o) => ({
            label: o.label,
            detail: o.summary,
          })),
        },
        choice,
      ),
    });
    // What each kept node feeds and is fed by, by its place in `todo`.
    const at = new Map(keep.map((k, j) => [k, j]));
    const feeds = todo.map((pn) =>
      (pn.feeds || []).map((t) => at.get(t)).filter((t) => t !== undefined),
    );
    const fedBy = todo.map((_, j) =>
      todo.flatMap((__, i) => (feeds[i].includes(j) ? [i] : [])),
    );
    // A page's images look like one shoot: one leads, and the others are
    // made after it with it as their style reference.
    const leadOf = todo.map(() => null);
    fedBy.forEach((list) => {
      const shots = list.filter(
        (i) => todo[i].kind === 'image' && !todo[i].design,
      );
      if (shots.length < 2) return;
      const lead = leadShot(shots.map((i) => todo[i]));
      for (const i of shots)
        if (i !== shots[lead] && leadOf[i] == null) leadOf[i] = shots[lead];
    });
    // Each kept node as it would run, wired as planned.
    const plans = todo.map((pn, j) =>
      planFor(pn.kind, plannedFields(pn, p.id, refs), [
        p,
        ...refInputs(pn, refs),
        ...recipeOf(pn),
        ...pagesFor(pop, choice, keep[j]),
      ]),
    );
    // A new page fed pages is made in their style, not as an edit of them
    // (only an edit revises its page), unless it's a file of another kind
    // made from them.
    const matches = todo.map(
      (pn, j) =>
        pn.kind === 'code' &&
        !pn.editOf &&
        plans[j].codes?.length > 0 &&
        !plans[j].settings?.material,
    );
    const fieldsOf = (j) => ({
      ...(leadOf[j] == null
        ? plannedFields(todo[j], p.id, refs)
        : styled(plannedFields(todo[j], p.id, refs, 1))),
      ...(matches[j] ? { match: true } : {}),
    });
    // Runs only when everything can: a page left waiting on images that
    // never ran would wait forever.
    const short = go && blocked();
    if (short) toast(short, { bad: true });
    go = go && !short;
    // Each image given for a need, as a library node below the prompt (or
    // one already on the canvas), for the nodes that use it.
    const refNodes = [];
    let under = p.y + rectOf(p).h + 48;
    refs.forEach((a, i) => {
      if (!a || !todo.some((pn) => hasRefs(pn, refs) && pn.uses.includes(i)))
        return;
      const there = nodes.find(
        (n) => n.kind === 'asset' && n.c.assetId === a.id,
      );
      if (there) return (refNodes[i] = there);
      const [x, y] = freeSpot(p.x, under, NODE_W.asset, EST_H.asset, true);
      under = y + EST_H.asset;
      const n = {
        id: uid(),
        kind: 'asset',
        x: snapGrid(x),
        y: snapGrid(y),
        w: NODE_W.asset,
        c: {
          type: 'asset',
          assetId: a.id,
          name: (a.name || 'Reference').slice(0, 60),
          x: snapGrid(x),
          y: snapGrid(y),
          w: NODE_W.asset,
          z: maxZ() + 1,
        },
      };
      save(n.id, n.c, { create: true });
      refNodes[i] = n;
    });
    /** Wires into node `id` (planned as `pn`, the `j`th kept) the images
        it uses, for an edit what its file was made from, and in a chat's
        plan with more pages than it reads, its own (planPages.js). */
    const wire = (id, pn, j) =>
      [
        ...(hasRefs(pn, refs) ? pn.uses.map((i) => refNodes[i]) : []),
        ...recipeOf(pn),
        ...pagesFor(pop, choice, keep[j]),
      ]
        .filter(
          (x) =>
            x.id !== id && !edges.some((e) => e.from === x.id && e.to === id),
        )
        .map((x) => {
          save(uid(), { type: 'edge', from: x.id, to: id }, { create: true });
          return x;
        });
    // Never-run nodes fed only by this prompt, with no prompt of their own.
    const spare = edges
      .filter((e) => e.from === p.id)
      .map((e) => byId.get(e.to))
      .filter(
        (t) =>
          t &&
          SWITCH.includes(t.kind) &&
          !jobsOf(t.c).length &&
          !t.c.assetId &&
          !(t.c.prompt || '').trim() &&
          info.get(t.id)?.status === 'idle' &&
          !imageTool(info.get(t.id)?.model) &&
          !info.get(t.id)?.model?.post &&
          inputsOf(t.id).length === 1,
      );
    // Same kind first; any other spare node changes kind.
    const reuse = todo.map((pn) => {
      const k = spare.findIndex((t) => t.kind === pn.kind);
      return k < 0 ? null : spare.splice(k, 1)[0];
    });
    reuse.forEach((t, j) => (reuse[j] = t || spare.shift() || null));
    const ids = todo.map((_, j) => reuse[j]?.id || uid());
    // A page fed planned images waits for them when the plan runs, and an
    // image matched to a lead waits for the lead.
    const waits = (j) => {
      const on = [...fedBy[j], ...(leadOf[j] == null ? [] : [leadOf[j]])];
      return go && on.length
        ? { waitFor: on.map((i) => ids[i]), waitBy: user.id }
        : {};
    };
    // Each planned node's result, in plan order.
    const slots = [];
    // Empty nodes first, keeping the room each will grow into clear of the
    // new ones.
    todo.forEach((pn, j) => {
      const t = reuse[j];
      if (!t) return;
      const patch = {
        ...fieldsOf(j),
        ...waits(j),
        ...(t.kind !== pn.kind
          ? {
              type: pn.kind,
              w: Math.max(t.c.w || NODE_W[pn.kind], MIN_W[pn.kind]),
            }
          : {}),
      };
      save(t.id, patch);
      const c = { ...t.c, ...patch };
      placed.current.push({ x: t.x, y: t.y, w: t.w, h: plannedH(pn.kind, c) });
      slots[j] = { id: t.id, kind: pn.kind, c, refs: wire(t.id, pn, j) };
    });
    // New nodes stack in columns of three beside the prompt; the pages
    // images feed stand in a column after them.
    const x0 = p.x + p.w + 72;
    const unmade = todo.flatMap((_, j) => (reuse[j] ? [] : [j]));
    const first = unmade.filter((j) => !fedBy[j].length),
      after = unmade.filter((j) => fedBy[j].length);
    let added = 0,
      below = p.y;
    for (const j of [...first, ...after]) {
      const pn = todo[j];
      if (added === first.length) {
        // The fed column starts after the last column of images.
        added = Math.ceil(first.length / 3) * 3;
        below = p.y;
      } else if (added % 3 === 0) below = p.y;
      const fields = { ...fieldsOf(j), ...waits(j) };
      const w = NODE_W[pn.kind],
        h = plannedH(pn.kind, fields);
      const [x, y] = freeSpot(
        x0 + Math.floor(added++ / 3) * 400,
        below,
        w,
        h,
        true,
      );
      below = y + h;
      const id = ids[j];
      const c = {
        ...fresh(pn.kind, { x: snapGrid(x), y: snapGrid(y) }),
        ...fields,
      };
      save(id, c, { create: true });
      save(uid(), { type: 'edge', from: p.id, to: id }, { create: true });
      slots[j] = { id, kind: pn.kind, c, refs: wire(id, pn, j) };
    }
    // Planned images into the pages they're for, and each lead into the
    // images matched to it.
    feeds.forEach((list, i) =>
      list.forEach((t) =>
        save(
          uid(),
          { type: 'edge', from: ids[i], to: ids[t] },
          { create: true },
        ),
      ),
    );
    leadOf.forEach(
      (l, i) =>
        l != null &&
        save(
          uid(),
          { type: 'edge', from: ids[l], to: ids[i] },
          { create: true },
        ),
    );
    planned.current.delete(p.id);
    const made = slots.filter(Boolean);
    if (!made.length) return;
    select(made.map((m) => m.id));
    const R = [
      rectOf(p),
      ...refNodes.filter(Boolean).map(rectOf),
      ...made.map((m) => ({
        x: m.c.x,
        y: m.c.y,
        w: m.c.w || NODE_W[m.kind],
        h: plannedH(m.kind, m.c),
      })),
    ];
    const bx = Math.min(...R.map((r) => r.x)),
      by = Math.min(...R.map((r) => r.y));
    const box = {
      x: bx,
      y: by,
      w: Math.max(...R.map((r) => r.x + r.w)) - bx,
      h: Math.max(...R.map((r) => r.y + r.h)) - by,
    };
    // Bring the prompt and its new nodes into view, zooming out if needed.
    const k = viewRef.current.k,
      host = hostRef.current;
    if (
      box.w * k > host.clientWidth - padL - padR - 80 ||
      box.h * k > host.clientHeight - 140
    )
      fit(true, R);
    else centerOn(box);
    const label =
      keep.length === option.nodes.length
        ? option.label
        : `${keep.length} ${keep.length === 1 ? 'node' : 'nodes'}`;
    if (!go)
      return toast(`Added ${label}. Nothing runs until you generate.`, {
        quiet: true,
      });
    // Nodes that wait start later (see the waiting effect); the rest now.
    const runs = made
      .filter((m) => !m.c.waitFor)
      .map((m) => ({ ...m, plan: planFor(m.kind, m.c, [p, ...m.refs]) }));
    const waiting = made.filter((m) => m.c.waitFor);
    if (waiting.length)
      toast(
        `Making ${runs.length} ${runs.length === 1 ? 'image' : 'images'} first. ${waiting.map((m) => m.c.name).join(' and ')} starts when they’re done.`,
        { quiet: true },
      );
    // Each runs through the review like any other run: Sonnet wrote these
    // prompts, so most go straight on, but a 3D model from text, say, is
    // asked about first.
    for (const r of runs) {
      if (r.plan.issue) toast(r.plan.issue, { bad: true });
      else review(r.id, r.kind, r.plan, r.c);
    }
  }
  /** A chat plan's pages, when it builds on more than its pages read
      (planPages.js): those wired into its Prompt node, and each planned
      node's own. Null when they all go through the Prompt node. */
  const chatPages = (plan, from, refs) =>
    planPages(plan, from, {
      isPage: (n) => sortInputs('code', [n]).codes.length > 0,
      most: (pn) =>
        pn.kind === 'code'
          ? modelFor('code', plannedFields(pn, null, refs).model)?.codes || 0
          : 0,
    });
  /** The pages node j of option k of `pop`'s plan is wired itself. */
  const pagesFor = (pop, k, j) =>
    (pop.pages?.[k]?.[j] || []).map((id) => byId.get(id)).filter(Boolean);
  /** Rows for a chat plan's confirmation (ChatPanel.jsx) before its Prompt
      node exists: priced on a stand-in prompt wired from what the plan
      builds on and the files sent with it, as planRows prices Auto's. */
  const chatRows = (m, plan, uploadIds, refs) => {
    const id = 'chat:' + m.id;
    const from = (plan.attach || []).map((x) => byId.get(x)).filter(Boolean);
    const split = chatPages(plan, from, refs);
    chatInputs.current.set(id, [
      ...(split ? from.filter((n) => split.shared.includes(n.id)) : from),
      ...uploadIds.map((a) => ({
        id: 'up:' + a,
        kind: 'asset',
        c: { assetId: a },
      })),
    ]);
    return planRows(
      {
        id,
        plan,
        pages: split?.own,
        virtual: {
          id,
          kind: 'text',
          x: 0,
          y: 0,
          w: NODE_W.text,
          c: { type: 'note', text: plan.request, medium: 'auto' },
        },
      },
      refs,
    );
  };
  /** Makes a chat reply's plan on this canvas, as Auto makes a prompt's:
      a Prompt node holding the request, wired from the canvas nodes it
      builds on and the files sent with the message, then the planned
      nodes beside it (applyPlan, once the canvas has the prompt). The
      server lets only the first to confirm make it (chatApply), so two
      people confirming at once make it once. `auto`: started without
      asking (src/backend/approvals.js), which the reply then says. */
  async function applyChat(
    m,
    plan,
    uploadIds,
    choice,
    keep,
    go,
    refs,
    ask,
    auto = false,
  ) {
    if (!guard()) return;
    // The message's own Prompt node (server/chat.js placeQuestion) takes the
    // plan: its words become the plan's request, kept as `asked`.
    const own = byId.get(ask);
    const reuse = own?.kind === 'text' ? own : null;
    const id = reuse ? reuse.id : uid();
    try {
      const { ok } = await api('chatApply', {
        workspaceId,
        messageId: m.id,
        promptId: id,
        ...(auto ? { auto: true } : {}),
      });
      if (!ok)
        return toast('This plan is already being made.', { quiet: true });
    } catch (e) {
      return toast(e.message || 'This plan couldn’t be made.', { bad: true });
    }
    // PDFs sent with it, read for their text first.
    const pdfDocs = new Map(
      await Promise.all(
        uploadIds
          .map((x) => assetById.get(x))
          .filter((a) => a?.kind === 'pdf')
          .map(async (a) => [
            a.id,
            // (Its text left out when it's too long to keep: the PDF shows.)
            await readPdfAsset(a).then((d) =>
              keptDoc(d).catch((e) => {
                toast(e.message, { bad: true });
                const { cut: _cut, ...rest } = d;
                return { ...rest, text: '' };
              }),
            ),
          ]),
      ),
    );
    const from = (plan.attach || []).map((x) => byId.get(x)).filter(Boolean);
    const w = NODE_W.text,
      h = EST_H.text;
    // Beside what it builds on, else below everything.
    let at;
    if (reuse) at = [reuse.x, reuse.y];
    else if (from.length) {
      const R = from.map(rectOf);
      at = freeSpot(
        Math.max(...R.map((r) => r.x + r.w)) + LINK_GAP,
        Math.min(...R.map((r) => r.y)),
        w,
        h,
        'right',
      );
    } else if (drawn.length) {
      const R = drawn.map(rectOf);
      at = freeSpot(
        Math.min(...R.map((r) => r.x)),
        Math.max(...R.map((r) => r.y + r.h)) + 120,
        w,
        h,
        true,
      );
    } else {
      const [cx, cy] = center();
      at = freeSpot(cx - w / 2 - 200, cy - h / 2, w, h);
    }
    const [x, y] = at.map(snapGrid);
    // The files sent with the message, as library nodes left of the
    // prompt (or the ones already on the canvas).
    const fileNodes = [];
    let below = y;
    for (const a of uploadIds.map((x) => assetById.get(x))) {
      if (!a || a.archived) continue;
      const pdf = a.kind === 'pdf';
      const there = nodes.find((n) =>
        pdf
          ? n.kind === 'doc' && n.c.pdfId === a.id
          : n.kind === 'asset' && n.c.assetId === a.id,
      );
      if (there) {
        fileNodes.push(there.id);
        continue;
      }
      // A PDF is a document showing it, its text read before (pdfDocs).
      const { ratio, ...doc } = pdfDocs.get(a.id) || {};
      const w = pdf ? NODE_W.doc : NODE_W.asset,
        h = pdf && ratio ? 90 + Math.min(420, (w - 20) * ratio) : EST_H.asset;
      const [fx, fy] = freeSpot(x - w - LINK_GAP, below, w, h, true);
      below = fy + h + 24;
      const fid = uid();
      save(
        fid,
        {
          ...(pdf
            ? { type: 'doc', ...doc, pdfId: a.id }
            : {
                type: 'asset',
                assetId: a.id,
                name: (a.name || 'Reference').slice(0, 60),
              }),
          x: snapGrid(fx),
          y: snapGrid(fy),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      );
      fileNodes.push(fid);
    }
    if (reuse)
      save(id, {
        text: plan.request,
        medium: 'auto',
        ...(reuse.c.text && reuse.c.text !== plan.request
          ? { asked: reuse.c.text }
          : {}),
        ...(plan.context ? { name: plan.context.slice(0, 60) } : {}),
      });
    else
      save(
        id,
        {
          ...fresh('text', { x, y, text: plan.request, medium: 'auto' }),
          ...(plan.context ? { name: plan.context.slice(0, 60) } : {}),
          chat: { id: m.chat_id, msg: m.id },
        },
        { create: true },
      );
    // More pages than its nodes read: each is wired its own (planPages.js).
    const split = chatPages(plan, from, refs);
    const shared = split
      ? from.filter((n) => split.shared.includes(n.id))
      : from;
    const sources = [...new Set([...fileNodes, ...shared.map((n) => n.id)])];
    for (const f of sources)
      if (!edges.some((e) => e.from === f && e.to === id))
        save(uid(), { type: 'edge', from: f, to: id }, { create: true });
    setChatApply({
      pop: {
        id,
        text: plan.request,
        plan,
        ...(split ? { pages: split.own } : {}),
      },
      from: sources,
      choice,
      keep,
      go,
      refs,
      at: Date.now(),
    });
  }
  /** Adds a Magnific upscale node, or a Remove background node, fed by `id`
      for its image `asset`. It waits for Generate, like any other node, so
      nothing is spent until then. */
  function imageToolNode(id, asset, modelId, name) {
    const src = byId.get(id);
    if (!src || !guard()) return;
    const model = modelFor('image', modelId);
    const why = unavailable(model, capabilities);
    if (why) return toast(why, { bad: true });
    // The node feeds its picked variant, so pick the one being worked on.
    if (
      src.c.jobId &&
      src.c.pick !== asset.id &&
      outputOf(src)?.id !== asset.id
    )
      save(id, { pick: asset.id });
    addNode('image', null, [src], {
      model: model.id,
      name: calledAfter(src, name, asset),
      // Its files take its name too, not the words it runs on.
      fileNamed: true,
    });
  }
  const upscale = (id, asset, v = 'upscale') =>
    imageToolNode(id, asset, upscaleOf(v).model, upscaleOf(v).name);
  const cutout = (id, asset) =>
    imageToolNode(id, asset, 'remove-background', 'cutout');
  /** Splits node `id`'s character picture `asset` for 3D: Claude plans its
      body as a T-pose turnaround and each piece of gear alone
      (server/gearSplit.js), and they go on beside it in one step
      (gearPlan.js gearGraph): each picture's node fed by this one, each 3D
      node by its picture, all waiting for Generate, so nothing is spent
      until then. A piece's 3D node keeps where it's worn, for equipping
      it on the body in the 3D editor. */
  const splitting = useRef(new Set());
  /** The gear a split made for the character whose 3D model is `asset`:
      each 3D node equipped on its node, with its model once it's made,
      for the 3D editor to put on its bones (model3d/equip.js). */
  const gearFor = (asset, page = null) => {
    const body = page ? nodeOfPage(asset, page) : nodeOf(asset);
    if (!body) return [];
    return nodes.flatMap((n) => {
      const g = n.kind === '3d' && gearOfContent(n.c);
      return g && g.body === body.id
        ? [{ ...g, assetId: outputOf(n)?.id || null, node: n.id }]
        : [];
    });
  };
  async function splitGear(id, asset) {
    const src = byId.get(id);
    if (!src || !guard() || splitting.current.has(id)) return;
    splitting.current.add(id);
    toast(`Looking at ${src.name} for its gear…`, { quiet: true });
    let plan;
    try {
      plan = await api('splitGear', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        assetId: asset.id,
        prompt: (src.c.prompt || '').slice(0, 2000),
        name: (src.name || '').slice(0, 120),
      });
    } catch (e) {
      return toast(e.message, { bad: true });
    } finally {
      splitting.current.delete(id);
    }
    const from = byId.get(id);
    if (!from) return;
    record(() => {
      // The nodes feed its picked variant, so pick the one being split.
      if (
        from.c.jobId &&
        from.c.pick !== asset.id &&
        outputOf(from)?.id !== asset.id
      )
        save(id, { pick: asset.id });
      // Laid out once to measure, then again where there's room for it all.
      const sizes = { imageW: NODE_W.image, modelH: EST_H['3d'] + 80 };
      const space = gearRoom(gearGraph(plan, sizes), {
        imageW: NODE_W.image,
        modelW: NODE_W['3d'],
      });
      const B = bbox([from]);
      const [x, y] = freeSpot(B.r + 72, B.y, space.w, space.h, 'right');
      const nodes = gearGraph(plan, { ...sizes, x, y });
      const ids = new Map([
        ['source', id],
        ...nodes.map((n) => [n.ref, uid()]),
      ]);
      for (const n of nodes) {
        save(
          ids.get(n.ref),
          fresh(n.kind, {
            x: snapGrid(n.at[0]),
            y: snapGrid(n.at[1]),
            name: n.name,
            ...(n.prompt ? { prompt: n.prompt } : {}),
            ...n.settings,
            ...n.fixed,
            // Equipped on the body's 3D node, by its id on this canvas.
            ...(n.gear
              ? { gear: { ...n.gear, body: ids.get(n.gear.body) } }
              : {}),
            ...(n.note ? { note: n.note } : {}),
          }),
          { create: true },
        );
        save(
          uid(),
          { type: 'edge', from: ids.get(n.from), to: ids.get(n.ref) },
          { create: true },
        );
      }
      select(nodes.map((n) => ids.get(n.ref)));
      fit(true, [rectOf(from), { x, y, ...space }]);
    });
    toast(
      plan.note ||
        (plan.gear.length
          ? `Split ${plan.gear.length === 1 ? 'one piece' : `${plan.gear.length} pieces`} of gear off ${plan.subject}`
          : `${plan.subject} has no gear to split: its T-pose turnaround is ready to make`),
    );
  }
  /** Opens the full screen on Edit for node `id`'s image `asset`, on
      `tool` (Inpaint unless another is named). */
  const openEditor = (id, asset, tool) =>
    guard() &&
    byId.has(id) &&
    setFull({ asset, editing: true, tool, node: id });
  /** A video's Clips, Reframe and video editor, from its full view's rail
      (video/videoTools.js): on the node showing `asset`, the full view
      closed as by its ✕. Clips and Reframe ask to read the video first. */
  const videoActs = (asset) => {
    const n = nodeOf(asset);
    if (!n) return null;
    const leave = () => {
      setFull(null);
      setFullFrom(null);
      exited();
    };
    return {
      clips:
        n.kind === 'asset'
          ? () => {
              leave();
              if (n.c.read?.status === 'done') return askClips(n.id);
              askRead(n.id);
              toast('Clips are cut from what it says: read it first.', {
                quiet: true,
              });
            }
          : undefined,
      reframe:
        n.kind === 'asset' && videoClips
          ? () => {
              leave();
              if (n.c.read?.status === 'done') return askReframe(n.id);
              askRead(n.id);
              toast('Reframe frames it by what it sees: read it first.', {
                quiet: true,
              });
            }
          : undefined,
      editor: () => {
        leave();
        toVideo([n.id], document.querySelector(`[data-node="${n.id}"]`));
      },
    };
  };
  /** The node showing `asset`: its file's node (a web page's or HTML
      document's, by its page), or the node a run of it came from; else
      the file node (or page) showing a newer version of it, the nearest. */
  const nodeOf = (asset) =>
    nodes.find(
      (n) =>
        n.c.assetId === asset.id ||
        docPageIs(n.c, asset) ||
        jobsOf(n.c).includes(jobOf(asset)),
    ) || nearestVersion(nodes, asset);
  /** Of nodes `list`, the file node (or page, or one-file node) showing
      the nearest newer version of `asset`, or null: the one an edit of the
      version before (the full view's, a moment behind) is saved on. */
  const nearestVersion = (list, asset) => {
    let best = null,
      most = Infinity;
    for (const n of list) {
      const saves = asset?.id
        ? savesFrom(
            headOn(n.c, ONE_FILE.includes(n.c?.format) ? outputOf(n) : null),
            asset.id,
            madeFrom,
          )
        : -1;
      if (saves > 0 && saves < most) [best, most] = [n, saves];
    }
    return best;
  };
  /** The version of `a` its node shows now (a site's part, a page saved
      since in Design or kept in step with its data), or `a`. */
  const newestOf = (a) => {
    const n = a?.id && nodeOf(a);
    if (!n) return a;
    if (n.kind === 'asset') return assetById.get(n.c.assetId) || a;
    if (n.kind === 'doc') return assetById.get(n.c.pageId) || a;
    if (ONE_FILE.includes(n.c.format)) return outputOf(n) || a;
    // Another page, or picture, of the node's: its own newest version.
    let j = jobOf(a);
    for (const seen = new Set(); n.c.replaced?.[j] && !seen.has(j); ) {
      seen.add(j);
      j = n.c.replaced[j];
    }
    return j === jobOf(a)
      ? a
      : (outputs.get(j) || []).find((x) => x.kind === a.kind) || a;
  };
  // What the full view asks of the canvas (siteLive.js SiteSync).
  const siteSync = {
    newest: newestOf,
    feedsOf: (a) => {
      const n = nodeOf(a);
      return (n && info.get(n.id)?.dataFeeds) || [];
    },
  };
  /* What a calendar or task list asks of the canvas (planView.jsx), on its
     tile, in the inspector and in the full view: a tick saved as a new
     version on its node, the nodes its items name as their source (by id,
     else by name) brought into view, and the documents feeding it. One
     value while the canvas is the same, its work done as it is now. */
  /** Every version of a file, newest first, as its Version history shows
      them (DesignHistory.jsx's rows): the full view's versions, and a
      post's beside its editor. */
  /** A file a history began from, by id (withOrigin). */
  const versionFile = async (id) =>
    assetById.get(id) ||
    unwrap(
      await db
        .from('assets')
        .select('id,name,storage_path,created_at,created_by,prompt,model')
        .eq('id', id)
        .maybeSingle(),
    );
  const fileHistory = {
    // The newest version of the file on its node (`page`, the one it's open
    // on), saved from it since (an agent's edit or a fix made elsewhere, a
    // save in another tab); the file itself when there's none (nodeRuns.js
    // newestOnNode). The Design tab goes on from it, so it never saves or
    // edits an older copy.
    newest: (asset, page) => {
      const n = nodeOfPage(asset, page);
      if (!n) return asset;
      return newestOnNode(n.c, asset, {
        head: ONE_FILE.includes(n.c.format) ? outputOf(n) : null,
        assetOf: (id) => assetById.get(id) || null,
        fileOf: (job) => outputs.get(job)?.[0] || null,
        jobOf,
        madeFrom,
      });
    },
    // Whether files `asset` and `id` are versions of one file.
    sameLine: (asset, id) =>
      savesFrom(asset.id, id, madeFrom) >= 0 ||
      savesFrom(id, asset.id, madeFrom) >= 0,
    // The newest version on the file's node saved from `asset` that isn't on
    // the same line as `out`, or `out` on its: what someone saved while the
    // agent made `out` (design/mergeDoc.js puts the two together).
    sideOf: (asset, out, page) => {
      const n = nodeOfPage(asset, page);
      if (!n) return null;
      for (const job of jobsOf(n.c).slice().reverse()) {
        const f = outputs.get(job)?.[0];
        if (!f?.id || f.id === out.id) continue;
        if (
          savesFrom(f.id, asset.id, madeFrom) > 0 &&
          savesFrom(f.id, out.id, madeFrom) < 0 &&
          savesFrom(out.id, f.id, madeFrom) < 0
        )
          return f;
      }
      return null;
    },
    // The file node `nodeId` shows, when `asset` was saved beside it and so
    // has fallen off it (nodeRuns.js offNode); and whether file `older` is a
    // version `newer` was saved on from, or `newer` itself.
    offNode: (asset, nodeId) =>
      offNode(contentOf(nodeId), asset, {
        assetOf: (id) => assetById.get(id) || null,
        madeFrom,
      }),
    isBefore: (older, newer) => savesFrom(newer, older, madeFrom) >= 0,
    // Whether node `nodeId` shows file `file` or a version saved on from it:
    // a copy of a file on another node or canvas goes its own way from there.
    isOnNode: (file, nodeId) =>
      isOnNode(contentOf(nodeId), file, { jobOf, madeFrom }),
    // A version's name goes on the file's node, by its run; false when the
    // file isn't on this canvas.
    rename: (asset, jobId, name) => {
      if (!guard()) return null;
      const n = asset && liveNodeOf(asset);
      if (!n) return false;
      save(n.id, {
        versionNames: withVersionName(n.c.versionNames, jobId, name),
      });
      return true;
    },
    // Every version of the file, with their names.
    load: async (asset) =>
      namedVersions(
        await readVersions(asset),
        liveNodeOf(asset)?.c.versionNames,
      ),
    // The versions before `row` (the oldest shown, when the
    // history stopped at its most): from the file it was made
    // from, back to where the file was made.
    more: async (row, asset) => {
      if (!row?.from || !loadVersions) return [];
      const from = assetById.get(row.from) || { id: row.from };
      const got = await loadVersions(from);
      const made = got.findIndex((r) => r.kind === 'create');
      return namedVersions(
        await withOrigin(
          made >= 0 ? got.slice(0, made + 1) : got,
          from,
          versionFile,
        ),
        asset && liveNodeOf(asset)?.c.versionNames,
      );
    },
    assetOf,
    nameOf,
  };
  /** Every version of `asset`, newest first (fileHistory.load). */
  async function readVersions(asset) {
    const got = loadVersions ? await loadVersions(asset) : [];
    const n = liveNodeOf(asset);
    /** The node's runs (as versions) other than those in `skip`. */
    const runRows = async (skip) => {
      const order = n ? jobsOf(n.c) : [asset.storage_path.split('/')[1]];
      const ids = new Set(order.filter((j) => !skip.has(j)));
      if (!ids.size) return [];
      // What each run was, from how it was made: a free
      // save says (design:, restore:…).
      const { data: runs } = await db
        .from('generation_jobs')
        .select(
          'id,provider_request_id,prompt,model,created_by,created_at,credits',
        )
        .in('id', [...ids]);
      const run = new Map((runs || []).map((j) => [j.id, j]));
      return assets
        .filter(
          (a) =>
            ids.has(a.storage_path.split('/')[1]) &&
            /\/output-0$/.test(a.storage_path),
        )
        .map((a) => {
          const jid = a.storage_path.split('/')[1];
          const j = run.get(jid);
          const prefix = String(j?.provider_request_id || '').split(':')[0];
          return {
            jobId: jid,
            assetId: a.id,
            kind: ['design', 'edit', 'restore', 'sync', 'create'].includes(
              prefix,
            )
              ? prefix
              : 'generated',
            prompt: j?.prompt || a.prompt,
            model: j?.model || a.model,
            by: j?.created_by || a.created_by,
            at: j?.created_at || a.created_at,
            credits: j?.credits || 0,
          };
        });
    };
    const newest = (list) => list.sort((a, b) => (a.at < b.at ? 1 : -1));
    // A file made from another (a site's data and design
    // system, from its page) starts where it was made:
    // the versions before are the other file's. The file it
    // began as is there too (an upload has no run).
    const made = got.findIndex((r) => r.kind === 'create');
    const chain = await withOrigin(
      made >= 0 ? got.slice(0, made + 1) : got,
      asset,
      versionFile,
    );
    // A site part's other runs are its versions too: made
    // again, it shows only its newest on the canvas. (Other
    // nodes show each run, each with its own history.)
    return newest([
      ...chain,
      ...(n && ONE_FILE.includes(n.c.format)
        ? await runRows(new Set(chain.map((r) => r.jobId)))
        : []),
    ]);
  }
  /** The file run `job` made and its text, once the canvas has it (a run
      just put on a node arrives a moment after the node does): `none` for
      a run that isn't a version (still going, failed, made nothing), null
      when its file can't be read. */
  const runText = async (job) => {
    for (let looks = 0; looks < 12; looks++) {
      const a = [...filesRef.current.values()].find(
        (x) =>
          x.storage_path?.split('/')[1] === job &&
          /\/output-0/.test(x.storage_path) &&
          x.url,
      );
      if (a)
        return pageText(a)
          .then((text) => ({ asset: a, text }))
          .catch(() => null);
      const j = jobsRef.current.get(job);
      if (j && j.status !== 'completed') return 'none';
      await new Promise((ok) => setTimeout(ok, 300));
    }
    return 'none';
  };
  const planAct = useRef(null);
  planAct.current = {
    save: async (
      asset,
      text,
      note,
      { guard: only = false, node: on = null } = {},
    ) => {
      if (!guard() || !saveDesign) return null;
      // The node it's shown on (a pasted copy shows its original's file
      // until it's saved), else the node showing the file.
      const n =
        (on &&
        byId.get(on) &&
        isOnNode(contentOf(on), asset, { jobOf, madeFrom })
          ? byId.get(on)
          : null) || nodeOf(asset);
      // Slides: on top of the version its editor has and no other. A newer one
      // saved meanwhile (an agent's write_file, another tab) comes back instead
      // (`moved`), or after it (`behind`, kept off the node), with its text,
      // for the editor to bring in and save again on top.
      if (only) {
        const id =
          n && isOnNode(contentOf(n.id), asset, { jobOf, madeFrom })
            ? n.id
            : null;
        if (!id) {
          const { out } = await saveOnNode({
            asset,
            text,
            note,
            quiet: true,
            guard: true,
            page: n?.id || null,
            node: n?.id || null,
          });
          return out || null;
        }
        const out = await saveDesign({
          asset,
          text,
          note,
          guard: true,
          node: id,
        });
        if (!out?.asset || out.moved || out.behind) return out || null;
        markQuiet(out.asset.id);
        // Its node takes it only while it still shows the version it was
        // saved from: one put there in the moment this saved (an agent's
        // write_file) comes back as `behind` too, rather than going under.
        // Runs on top that made no file (failed, still going) don't count.
        // Not put on its node: not saved, to be tried again.
        for (let tries = 0; tries < 4; tries++) {
          const row = rowsRef.current.get(id);
          if (!row) return out;
          const runs = jobsOf(row.content);
          for (
            let i = runs.length - 1;
            i >= 0 && runs[i] !== jobOf(asset) && runs[i] !== out.job.id;
            i--
          ) {
            const other = await runText(runs[i]);
            if (!other) return null;
            if (other !== 'none')
              return { ...out, behind: other.asset, text: other.text };
          }
          const done = await save(
            id,
            versionOf(
              { id, kind: kindOf(row.content), c: row.content },
              out.job,
              asset,
            ),
            { expected: row.version, moved: true, quiet: true },
          );
          if (done && done !== 'moved') return out;
          if (!done) return null;
        }
        return null;
      }
      // On top of its node's newest version when that's newer: a change to
      // an older one would branch off and be missing from the history.
      const from = saveOver(
        asset,
        n && ONE_FILE.includes(n.c.format) ? outputOf(n) : null,
        madeFrom,
      );
      const { out } = await saveOnNode({
        asset: from,
        text,
        note,
        quiet: true,
        ...(n ? { page: n.id } : {}),
      });
      return out?.asset || null;
    },
    node: (source) => {
      const s = String(source || '').trim();
      if (!s) return null;
      const low = s.toLowerCase();
      const n =
        byId.get(s) ||
        nodes.find((x) => x.name === s) ||
        nodes.find((x) => x.name?.toLowerCase() === low);
      return n ? { id: n.id, name: n.name } : null;
    },
    open: (id) => {
      if (full) {
        setFull(null);
        setFullFrom(null);
        exited();
      }
      chatBridge.current.focus?.(id);
    },
    docs: (asset) => {
      const n = asset && nodeOf(asset);
      return n ? sortInputs('code', withAttached(inputsOf(n.id))).docs : [];
    },
    // A Custom node's page (CustomNode.jsx): its node (by id, else the node
    // showing `asset`), the nodes wired into it as the page reads them
    // (customNode.js inputOf: words whole, files by their links, another
    // Custom node by what it gives), and saving what it keeps and gives.
    custom: (id, asset) => {
      const n = (id && byId.get(id)) || (asset && nodeOf(asset));
      if (!n) return null;
      const inputs = inputsOf(n.id)
        .filter(Boolean)
        .map((x) => {
          if (x.kind === 'text')
            return inputOf({
              id: x.id,
              name: x.name,
              kind: 'text',
              text: x.c.text || '',
            });
          if (x.kind === 'doc')
            return inputOf({
              id: x.id,
              name: x.c.name || x.name,
              kind: 'doc',
              text: isCalcDoc(x.c)
                ? withAnswers(docText(x.c), {
                    rates: calcRates(),
                    home: HOME_CURRENCY,
                  })
                : docText(x.c),
            });
          const a =
            x.kind === 'asset'
              ? assetById.get(x.c.assetId)
              : GEN.includes(x.kind)
                ? outputOf(x)
                : null;
          if (a && isCustomAsset(a))
            return inputOf({
              id: x.id,
              name: x.name,
              kind: 'custom',
              text: outputText(x.c.out),
              data: x.c.out?.data,
            });
          return inputOf({
            id: x.id,
            name: x.name,
            kind: a ? a.kind : x.kind,
            ...(a && !a.archived ? { url: a.url, mime: a.mime_type } : {}),
          });
        });
      return {
        node: n,
        inputs,
        editable,
        save: (patch) => editable && save(n.id, patch),
      };
    },
    full: (asset) => setFull({ asset, items: null }),
    history: fileHistory,
    // Claude's hashtags or rewrites for a post's item
    // (server/postSuggest.js), from its full view's editor.
    suggest: (asset, body) => {
      const n = nodeOf(asset);
      return api('postSuggest', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        nodeId: n?.id || null,
        ...body,
      });
    },
    // A calendar's agent (server/planEdit.js): the changes to make to it,
    // from its full view's bar.
    planEdit: (asset, body) => {
      const n = nodeOf(asset);
      return api('planEdit', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        nodeId: n?.id || null,
        ...body,
      });
    },
    // Files added to the library (a post's photo, a clip of its video):
    // their assets; `o` uploadFiles' (quiet, onProgress).
    upload: (files, o) => new Promise((ok, no) => dropFiles(files, ok, no, o)),
    // The largest file kept (a post's clips).
    fileMax: () => FILE_MAX,
    // The workspace's library (a slide's picture, picked as Design picks).
    library: () => assets,
    // An X profile to post a post as (server/postProfile.js).
    profile: (handle) =>
      api('postProfile', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        handle,
      }),
    // A post on X a post quotes, from its link (server/postProfile.js).
    quote: (link) =>
      api('postQuote', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        link,
      }),
    // A deck's agent, in its Slides editor, and what its Generate makes.
    agent: (asset) => deckAgentFor(asset),
    make: () => deckMakers(),
    // The node a deck's on.
    deckNode: (asset) => (asset && nodeOf(asset)?.id) || null,
    // The file a version was saved from (a deck's editor bringing in one
    // saved elsewhere).
    versionFrom: (id) => madeFrom(id),
    // A slide's browser (deck/SlideView.jsx), read as a Browser node is:
    // whether its site lets other sites frame it (`onFramed`, as soon as
    // it's known), then a picture of the page at `width` × `height`, kept
    // in the library: { src, url }, or null.
    site: async (url, { width = 1280, height = 800, onFramed } = {}) => {
      const got = await fileFromLink(url, {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        api,
        htmlText,
      }).catch(() => null);
      if (!got?.web) return null;
      onFramed?.(await framedSite(got.web).catch(() => null));
      // Only its loading screen here: a picture of that is none of the page.
      if (got.web.shell) return null;
      const w = Math.round(Math.max(320, Math.min(2560, width))),
        h = Math.round(Math.max(320, Math.min(2560, height)));
      const blob = await drawPage(got.web.html, {
        width: w,
        height: h,
        scale: Math.min(1.5, 2400 / Math.max(w, h)),
      }).catch(() => null);
      if (!blob) return null;
      const file = new File([blob], `${siteName(url)}.jpg`, {
        type: 'image/jpeg',
      });
      const [asset] = await new Promise((done) =>
        dropFiles([file], done, () => done([]), { quiet: true }),
      );
      return asset?.id
        ? { src: `facet:asset/${asset.id}`, url: URL.createObjectURL(blob) }
        : null;
    },
  };
  const planBridge = useFreshCalls(
    () => ({
      save: editable ? (...a) => planAct.current.save(...a) : null,
      suggest: editable ? (...a) => planAct.current.suggest(...a) : null,
      planEdit: editable ? (...a) => planAct.current.planEdit(...a) : null,
      upload: editable ? (...a) => planAct.current.upload(...a) : null,
      fileMax: () => planAct.current.fileMax(),
      library: () => planAct.current.library(),
      agent: (a) => planAct.current.agent(a),
      make: () => planAct.current.make(),
      deckNode: (a) => planAct.current.deckNode(a),
      versionFrom: (id) => planAct.current.versionFrom(id),
      site: editable ? (...a) => planAct.current.site(...a) : null,
      profile: editable ? (...a) => planAct.current.profile(...a) : null,
      quote: editable ? (...a) => planAct.current.quote(...a) : null,
      // A file's versions, and one of them to read (a post's, beside its
      // editor).
      versions: (a) => planAct.current.history.load(a),
      versionOf: (id) => planAct.current.history.assetOf?.(id),
      node: (s) => planAct.current.node(s),
      open: (id) => planAct.current.open(id),
      docs: (a) => planAct.current.docs(a),
      full: (a) => planAct.current.full(a),
      custom: (id, a) => planAct.current.custom(id, a),
    }),
    // Read again when the canvas changes (a source renamed, a document
    // wired in).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, edges, editable],
  );
  // Opening the full view saves the cells typed in on data tiles, so the
  // page it shows, and Design, have them.
  useEffect(() => {
    if (full) flushLive();
  }, [!!full]);
  // The canvas's site data and design systems as they are now: when it
  // changes, the pages open in Design read them again and take them in.
  const siteStamp = nodes
    .filter(
      (n) =>
        n.kind === 'code' && (n.c.format === 'data' || n.c.format === 'system'),
    )
    .map((n) => n.id + ':' + (outputOf(n)?.id || ''))
    .join();
  /** nodeOf, from the rows as saved this moment rather than as last drawn
      (for work that runs on after a save). */
  const liveNodeOf = (asset) => {
    const job = jobOf(asset);
    const items = [];
    for (const id of rowsRef.current.keys()) {
      const c = contentOf(id);
      if (!c || c.type === 'edge') continue;
      if (
        c.assetId === asset.id ||
        docPageIs(c, asset) ||
        jobsOf(c).includes(job)
      )
        return { id, kind: kindOf(c), c };
      items.push({ id, kind: kindOf(c), c });
    }
    return nearestVersion(items, asset);
  };
  /** The node of a file open on node `page`: that one while the file's on
      it, as of two nodes showing one file (one pasted from the other) it's
      the one being worked on; else the one showing it in `page`'s site, as a
      site pasted whole shows its original's files; else its node, as
      liveNodeOf finds it. */
  const nodeOfPage = (asset, page) => {
    const c = page ? contentOf(page) : null;
    if (isOnNode(c, asset, { jobOf, madeFrom }))
      return { id: page, kind: kindOf(c), c };
    if (!asset) return null;
    const near =
      c &&
      siteNodesOf({ id: page, kind: kindOf(c), c }).find((n) =>
        isOnNode(contentOf(n.id), asset, { jobOf, madeFrom }),
      );
    return near
      ? { id: near.id, kind: kindOf(contentOf(near.id)), c: contentOf(near.id) }
      : liveNodeOf(asset);
  };
  /** A new version of `asset` (saveDesign's `change`), saved on the node
      that made it, which shows it now, or on `page`, the node it's open on:
      { out, cur (that node) }. */
  async function saveOnNode({
    asset,
    quiet = false,
    saver = saveDesign,
    also = null,
    node = null,
    page = null,
    more = null,
    ...change
  }) {
    const mine =
      page && isOnNode(contentOf(page), asset, { jobOf, madeFrom })
        ? page
        : null;
    const out = await saver({
      asset,
      ...change,
      ...(mine ? { node: mine } : {}),
    });
    // Not saved: a newer version comes in first (design/mergeDoc.js). Or (a
    // 3D model, `node` given) saved a moment after one, to be saved again on
    // top of it: the node goes straight to that, so nobody fetches this one.
    if (out?.moved || (node && out?.behind)) return { out, cur: null };
    // One its node shows already: no flourish when it arrives.
    if (quiet) markQuiet(out?.asset?.id);
    // The node as it is now: it may have run meanwhile (or been made a
    // moment ago).
    // (`node`: the one it was opened on, even if the file has fallen off it.)
    // (A guarded save on top of a version the server named, `moved` or
    // `behind`, that this canvas hasn't heard of yet: the node it was asked
    // on, `page`.)
    const n =
      (mine && byId.get(mine)) ||
      (node && byId.get(node)) ||
      nodeOf(asset) ||
      (change.guard && page && !liveNodeOf(asset) && byId.get(page)) ||
      null;
    const row = n && rowsRef.current.get(n.id);
    const cur =
      (n && (row ? { ...n, c: row.content } : n)) || liveNodeOf(asset);
    if (cur && out?.asset) {
      // (`more`: what goes with the version, in the same change of the node.)
      const with_ = more ? more(cur.c) : null;
      if (cur.kind === 'asset')
        await save(cur.id, { assetId: out.asset.id, ...with_ });
      else if (cur.kind === 'doc')
        await save(cur.id, { ...pageOn(cur.c, out.asset), ...with_ });
      else if (out.job)
        await save(cur.id, {
          ...versionOf(cur, out.job, asset, also),
          ...with_,
        });
    }
    return { out, cur };
  }
  /** Site data changed on its node (cells typed in, a moment's worth at
      a time): saved as a new version, and the pages it feeds brought up to
      date. Its tile and theirs show the change already (siteLive.js). */
  async function saveDataEdit(asset, text, note, page = null) {
    if (!guard() || !saveDesign) return null;
    try {
      // On top of the newest version on its node: one saved meanwhile (another
      // tab's table, an agent's set_data) comes back instead, or a moment
      // before this, with its text; its entries go in with these (siteData.js
      // mergedDataText: where both changed one value, this one's) and that's
      // saved on top, so the file doesn't split.
      let from = asset,
        was = null,
        out = null;
      for (let tries = 0; tries < 5; tries++) {
        ({ out } = await saveOnNode({
          asset: from,
          text,
          note,
          quiet: true,
          page,
          guard: true,
        }));
        const newer = out?.moved || out?.behind;
        if (!newer || typeof out.text !== 'string') break;
        was ??= await pageText(asset);
        text = mergedDataText(
          was,
          text,
          out.text,
          dataKind(asset.mime_type) || 'json',
          asset.name,
        ).text;
        was = out.text;
        from = newer;
        out = null;
      }
      if (!out?.asset) return null;
      let r;
      try {
        r = await updateDataPages(out.asset, text, new Set(), page);
      } catch {
        toast(
          'Saved. Its pages couldn’t be brought up to date: open them to bring the change in.',
          { bad: true },
        );
        return out;
      }
      toast(
        r.updated || r.skipped.length
          ? `Saved. ${r.updated ? `Updated ${r.updated === 1 ? '1 page' : `${r.updated} pages`}.` : ''}${r.skipped.length ? ` ${r.skipped.join(', ')} ${r.skipped.length === 1 ? 'has' : 'have'} unsaved changes: open ${r.skipped.length === 1 ? 'it' : 'them'} to bring the change in.` : ''}`.trim()
          : 'Saved',
        { quiet: !r.skipped.length },
      );
      return out;
    } catch (e) {
      toast(e?.message || 'That change couldn’t be saved. Try again.', {
        bad: true,
      });
      return null;
    }
  }
  /** Runs an edit from the full screen's Edit as a new image node fed by
      the edited image's node: the prompt, and the mask (saved in the
      workspace's masks folder) limiting the change to the marked areas. An
      SVG made in code runs again as a Code node making an SVG, on the model
      and settings picked in the editor. The `marked` copy of the zones goes
      to the library and is kept on the edit (`marked`), shown with its
      result; an SVG's is wired in too, as the model's only view of where
      the changes go. Returns whether it started, so the editor stays open
      when it didn't. */
  async function runEdit({
    prompt,
    mask,
    pad,
    model,
    settings,
    fit,
    original,
    asset,
    svg,
    marked,
    pictures = [],
    keepDetail = false,
    name = 'Edit',
    tool,
  }) {
    const src = nodeOf(asset);
    if (!guard()) return false;
    if (!src) {
      toast('This image isn’t on the canvas any more.', { bad: true });
      return false;
    }
    const id = src.id;
    let path = null;
    if (mask) {
      path = `${canvas.workspace_id}/masks/${uid()}.png`;
      const { error } = await db.storage
        .from('library')
        .upload(path, mask, { contentType: 'image/png' });
      if (error) {
        fail(error);
        return false;
      }
    }
    // The node feeds its picked variant, so pick the one being edited.
    const feed =
      src.c.jobId && src.c.pick !== asset.id && outputOf(src)?.id !== asset.id
        ? { ...src, c: { ...src.c, pick: asset.id } }
        : src;
    if (feed !== src) save(id, { pick: asset.id });
    // The marked copy goes to the library first, so it can be shown and,
    // for an SVG, sent; a picture's quietly, as the full view stays open.
    const copy =
      marked &&
      (await new Promise((done) =>
        dropFiles(
          [marked],
          (added) => done(added[0] || null),
          () => done(null),
          { quiet: !svg },
        ),
      ));
    if (svg && marked && !copy) return false;
    // Pictures added to its zones: in the library, in order, as they're sent.
    const extras = [];
    for (const file of pictures) {
      // One from the library is sent as it is.
      if (!(file instanceof Blob)) {
        extras.push(file);
        continue;
      }
      const added = await new Promise((done) =>
        dropFiles(
          [file],
          (got) => done(got[0] || null),
          () => done(null),
          { quiet: true },
        ),
      );
      if (!added) return false;
      extras.push(added);
    }
    if (svg) {
      const made = addNode('code', null, [src], {
        model: model.id,
        name: autoName('code', 'Edit'),
        prompt,
        ...settings,
        format: 'svg',
        edit: true,
        marked: copy?.id || null,
      });
      if (!made) return false;
      // Shown under the edit and wired into it, so the marks sit beside
      // the prompt.
      let pin = null;
      if (copy) {
        const [x, y] = freeSpot(
          made.content.x,
          made.content.y + EST_H.code + 48,
          NODE_W.asset,
          EST_H.asset,
          true,
        );
        pin = {
          id: uid(),
          kind: 'asset',
          c: {
            type: 'asset',
            assetId: copy.id,
            name: copy.name.slice(0, 60),
            x: snapGrid(x),
            y: snapGrid(y),
            w: NODE_W.asset,
            z: maxZ() + 1,
          },
        };
        record(() => {
          save(pin.id, pin.c, { create: true });
          save(
            uid(),
            { type: 'edge', from: pin.id, to: made.id },
            { create: true },
          );
        });
      }
      setFull(null);
      const plan = planFor('code', made.content, [feed]);
      // Added just now, so read from the upload rather than the library.
      if (copy) plan.images = [...plan.images, copy];
      if (plan.issue) toast(plan.issue, { bad: true });
      else submit(made.id, 'code', plan, made.content);
      return true;
    }
    const made = addNode(
      'image',
      null,
      [src],
      {
        model: model.id,
        name:
          tool === 'outpaint'
            ? calledAfter(src, 'outpaint', asset)
            : autoName('image', name),
        ...(tool === 'outpaint' ? { fileNamed: true } : {}),
        prompt,
        n: settings.n,
        res: settings.res,
        quality: settings.quality,
        // Original follows the image's shape, as a node fed an image does;
        // a ratio picked in the editor stays.
        ...(original ? {} : { ar: settings.ar, arSet: true }),
        edit: true,
        ...(fit != null ? { fit } : {}),
        ...(keepDetail ? { keepDetail: true } : {}),
        mask: path,
        maskFor: path ? asset.id : null,
        // An outpaint's new space around the image, filled on each run.
        ...(pad ? { pad, padFor: asset.id } : {}),
        // The editor tool it came from: its model isn't the one new image
        // runs start on.
        ...(tool ? { tool } : {}),
        marked: copy?.id || null,
        // The editor stays open over it, with the keys and a phone's keyboard its own.
      },
      { focus: false },
    );
    if (!made) return false;
    // Each picture added sits under the edit, wired into it.
    extras.forEach((file, i) => {
      const [x, y] = freeSpot(
        made.content.x + i * (NODE_W.asset + 24),
        made.content.y + EST_H.image + 48,
        NODE_W.asset,
        EST_H.asset,
        true,
      );
      const pin = {
        id: uid(),
        c: {
          type: 'asset',
          assetId: file.id,
          name: file.name.slice(0, 60),
          x: snapGrid(x),
          y: snapGrid(y),
          w: NODE_W.asset,
          z: maxZ() + 1,
        },
      };
      record(() => {
        save(pin.id, pin.c, { create: true });
        save(
          uid(),
          { type: 'edge', from: pin.id, to: made.id },
          { create: true },
        );
      });
    });
    const plan = planFor('image', made.content, [feed]);
    if (plan.issue) {
      toast(plan.issue, { bad: true });
      return false;
    }
    // Added just now, so read from the upload rather than the library.
    if (extras.length) plan.images = [...plan.images, ...extras];
    // The full view stays open on it, saying it's being made, and moves
    // onto what it makes (followEdit); so no toast says so too.
    quietRuns.current.add(made.id);
    submit(made.id, 'image', plan, made.content);
    return { node: made.id };
  }
  /* A picture on a page, edited from the Design tab (Edit, in its Image
     section). It needn't be on this canvas, so each run is the file's own
     rather than a node's edit, and shows beside the page as Regenerate's
     does. */
  // (`on`: the node the page is open on, so a pasted copy's pictures go
  // beside it, not beside the page it was copied from, which shows the
  // same file.)
  const besidePage = (pageAsset, w, h, on = null) => {
    const page = nodeOfPage(pageAsset, on);
    const anchor = page && byId.get(page.id);
    return anchor
      ? freeSpot(bbox([anchor]).r + 72, bbox([anchor]).y, w, h, 'right')
      : undefined;
  };
  /** Starts an edit (Inpaint, Outpaint, Angle) of a page's picture: `{ job }`,
      which the full view stays open on (followPictureEdit), or false. */
  async function runPictureEdit(
    pageAsset,
    { prompt, mask, pad, model, settings, fit, asset, maxCents, name = 'Edit' },
    on = null,
  ) {
    if (!guard()) return false;
    const id = uid();
    const page = nodeOfPage(pageAsset, on);
    try {
      let path = null;
      if (mask) {
        path = `${canvas.workspace_id}/masks/${uid()}.png`;
        const { error } = await db.storage
          .from('library')
          .upload(path, mask, { contentType: 'image/png' });
        if (error) throw error;
      }
      await generate({
        id,
        medium: 'image',
        maxCents,
        prompt,
        model: model.id,
        ...settings,
        ...(fit != null ? { fit } : {}),
        references: [asset.id],
        ...(path ? { mask: path } : {}),
        // An outpaint's new space around the image.
        ...(pad ? { pad } : {}),
        ask: {
          title: 'An edit of a picture',
          detail: `${model.name} changes a picture on ${page?.c.name || 'this page'}. It shows on the canvas beside the page.`,
          confirm: 'Make picture',
        },
        onStart: () =>
          record(() => {
            placeNode(
              'image',
              besidePage(pageAsset, NODE_W.image, EST_H.image, on),
              [],
              {
                name: autoName('image', name),
                prompt,
                model: model.id,
                ...settings,
                arSet: true,
                jobId: id,
                jobs: [id],
                runs: 1,
              },
              { quiet: true },
            );
          }),
      });
    } catch (e) {
      if (!/canceled before spending/i.test(e?.message || '')) fail(e);
      return false;
    }
    return { job: id };
  }
  /** How that edit is going (editSetup's `follow`): its run, and the
      pictures it made. */
  const followPictureEdit = (ref) => {
    const outs = assets
      .filter(
        (a) =>
          !a.archived &&
          a.kind === 'image' &&
          a.storage_path?.split('/')[1] === ref?.job,
      )
      .sort((a, b) => outputIndex(a) - outputIndex(b));
    if (outs.length) return { status: 'done', outs };
    const j = jobById.get(ref?.job);
    // Finished but not on the canvas yet: still coming.
    if (!j || ACTIVE.includes(j.status) || j.status === 'completed')
      return { status: 'gen', outs: [] };
    const words = failureWords(j);
    return {
      status: 'failed',
      outs: [],
      error: words ? `${words.title}. ${words.detail}` : j.error || jobLabel(j),
    };
  };
  /** Keeps what Crop or Effects made of a page's picture, beside the page,
      and hands it to `onFile`. Returns whether it was kept. */
  const keepPictureFile = (pageAsset, files, asset, onFile, on = null) =>
    new Promise((done) =>
      dropFiles(
        files,
        (added) => {
          done(true);
          const a = added?.[0];
          if (!a) return;
          const at = besidePage(pageAsset, NODE_W.asset, EST_H.asset, on);
          if (at)
            record(() =>
              save(
                uid(),
                {
                  type: 'asset',
                  assetId: a.id,
                  name: (a.name || 'Image').slice(0, 60),
                  x: snapGrid(at[0]),
                  y: snapGrid(at[1]),
                  w: NODE_W.asset,
                  z: maxZ() + 1,
                },
                { create: true },
              ),
            );
          onFile(a);
        },
        () => done(false),
        { of: asset, quiet: true },
      ),
    );
  /** Remove background and Upscale ×2 on a page's picture: each one model,
      no prompt to write, so they run straight from the menu that names
      their price. */
  const pictureTool = (kind) =>
    isUpscale(kind)
      ? modelFor('image', upscaleOf(kind).model)
      : cutoutModels()[0];
  const pictureToolCost = (kind, size) => {
    const tool = pictureTool(kind);
    return tool ? creditsFor(tool, { eurUsd: capabilities?.eurUsd, size }) : 0;
  };
  async function runPictureTool({
    asset: pageAsset,
    file,
    kind,
    size,
    page: on = null,
  }) {
    if (!guard()) return null;
    const tool = pictureTool(kind);
    const id = uid();
    const page = nodeOfPage(pageAsset, on);
    const name = upscaleOf(kind)?.title || 'Remove background';
    const prompt = String(file.prompt || file.name || name).slice(0, 1000);
    await generate({
      id,
      medium: 'image',
      maxCents: pictureToolCost(kind, size),
      model: tool.id,
      prompt,
      references: [file.id],
      ask: {
        title: name,
        detail: `${tool.name} changes a picture on ${page?.c.name || 'this page'}. It shows on the canvas beside the page.`,
        confirm: name,
      },
      onStart: () =>
        record(() => {
          placeNode(
            'image',
            besidePage(pageAsset, NODE_W.image, EST_H.image, on),
            [],
            {
              name: autoName('image', name),
              prompt,
              model: tool.id,
              jobId: id,
              jobs: [id],
              runs: 1,
            },
            { quiet: true },
          );
        }),
    });
    return id;
  }
  /** How an edit the full view started is going (editSetup's `follow`), as
      its node shows it. A node that's gone, or whose run never started
      (its price turned down), is gone. */
  /** The edits already made in the line `asset` is part of, from the picture
      they started from on: each an Image node wired from what it edited. */
  const pastEdits = (asset) => {
    const picture = (n) =>
      n.c.assetId ? assetById.get(n.c.assetId) : outputOf(n);
    const own = nodeOf(asset);
    if (!own) return [];
    let root = own;
    for (let up = 0; root.c.edit && up < 24; up++) {
      const parent = inputsOf(root.id).find((x) => x && picture(x));
      if (!parent) break;
      root = parent;
    }
    const list = [],
      seen = new Set([root.id]);
    const walk = (n) => {
      const from = n === own ? asset : picture(n);
      for (const e of edges) {
        const k = e.from === n.id && byId.get(e.to);
        if (
          !k ||
          !from ||
          seen.has(k.id) ||
          k.kind !== 'image' ||
          !k.c.edit ||
          !info.get(k.id)?.outs?.length
        )
          continue;
        seen.add(k.id);
        list.push({ ref: { node: k.id }, from, label: 'Edit' });
        walk(k);
      }
    };
    walk(root);
    return list.slice(-MOST_PAST_EDITS);
  };
  const followEdit = (ref) => {
    const n = ref?.node && byId.get(ref.node);
    const i = n && info.get(n.id);
    if (!i) return { status: 'gone' };
    const status =
      i.status === 'idle'
        ? inFlight.current.has(n.id)
          ? 'gen'
          : 'gone'
        : i.status;
    return {
      status: status === 'done' && !i.outs?.length ? 'gen' : status,
      outs: i.outs || [],
      name: n.name || n.c.name,
      error:
        status === 'failed'
          ? i.failure
            ? `${i.failure.title}. ${i.failure.detail}`
            : i.job?.error || jobLabel(i.job)
          : null,
    };
  };
  /** Keeps what Crop or Grid cut from `asset` as new files, on the canvas
      beside its node: one, or a grid of them laid out as they were cut
      (`cols` across; `ratios`, each one's height over width), once they're
      uploaded. Returns whether they were. */
  /** The video eye contact made of `from` (library file `id`, made by
      server/eyeContact.js), on the canvas beside `from`'s node (once,
      however often it's opened), given back to show. */
  async function keepEyeVideo(id, from) {
    const a = await assetOf?.(id);
    if (!a) return null;
    const src = nodeOf(from);
    if (src && guard() && !nodes.some((n) => n.c.assetId === id)) {
      const B = bbox([src]);
      const w = NODE_W.asset;
      const [x, y] = freeSpot(B.r + 72, B.y, w, B.b - B.y, 'right');
      const nid = uid();
      record(() =>
        save(
          nid,
          {
            type: 'asset',
            assetId: id,
            name: String(a.name || 'Video')
              .replace(/\.\w{2,5}$/, '')
              .slice(0, 60),
            x: snapGrid(x),
            y: snapGrid(y),
            w,
            z: maxZ() + 1,
          },
          { create: true },
        ),
      );
      select([nid]);
    }
    return a;
  }
  // A video's eye contact (video/EyeContactSection.jsx): NVIDIA's run, its
  // video beside the take, a library file as it's opened (NVIDIA's video,
  // to put the take's own eyes back on, video/realEyes.js) and how large
  // a file may be.
  const eyesHost = eyeContact
    ? { run: eyeContact, done: keepEyeVideo, asset: assetOf, fileMax: FILE_MAX }
    : null;
  /** `then` 'video': opens the video editor on them once they're placed
      (Export video's Open in video editor, MotionExport.jsx). */
  function keepEditFiles(
    files,
    asset,
    { cols = 1, ratios = [], onProgress, stay = false, then = null } = {},
  ) {
    // (A Drive's file, its video say: beside the Drive it's in.)
    const src =
      nodeOf(asset) ||
      (asset?.kind === 'file' &&
        nodes.find(
          (n) =>
            n.kind === 'drive' &&
            driveFiles(n.c).some((f) => f.id === asset.id),
        )) ||
      null;
    if (!guard()) return false;
    if (!src) {
      toast('This image isn’t on the canvas any more.', { bad: true });
      return false;
    }
    const from = src.name || src.c?.name;
    return new Promise((done) =>
      dropFiles(
        files.map((f) => namedAfter(f, from)),
        (added) => {
          done(true);
          if (!stay) setFull(null);
          if (!added?.length) return;
          // Laid out as cut, each row as tall as its tallest file.
          const w = NODE_W.asset,
            gap = GRID;
          const tall = (i) =>
            Math.round(w * Math.min(2, ratios[i] || 0.75)) + 64;
          const rowsH = [];
          added.forEach((_, i) => {
            const r = Math.floor(i / cols);
            rowsH[r] = Math.max(rowsH[r] || 0, tall(i));
          });
          const W = cols * w + (cols - 1) * gap,
            H = rowsH.reduce((a, b) => a + b, 0) + (rowsH.length - 1) * gap;
          const B = bbox([src]);
          // Right beside it, and outside any section it isn't in.
          const mx = (B.x + B.r) / 2,
            my = (B.y + B.b) / 2;
          const others = sections.filter(
            (s) => !(mx > s.x && mx < s.x + s.w && my > s.y && my < s.y + s.h),
          );
          const [x0, y0] = findBeside(
            [...taken(), ...others],
            B,
            W,
            H,
            72,
            GRID,
          );
          placed.current.push({ x: x0, y: y0, w: W, h: H, at: Date.now() });
          const ids = [],
            names = [];
          record(() =>
            added.forEach((a, i) => {
              const r = Math.floor(i / cols),
                c = i % cols;
              const id = uid();
              ids.push(id);
              save(
                id,
                {
                  type: 'asset',
                  assetId: a.id,
                  name: freeName(
                    (a.name || 'Image').replace(/\.\w{2,5}$/, '').slice(0, 56),
                    names,
                  ),
                  x: snapGrid(x0 + c * (w + gap)),
                  y: snapGrid(
                    y0 + rowsH.slice(0, r).reduce((p, q) => p + q + gap, 0),
                  ),
                  w,
                  z: maxZ() + 1 + i,
                },
                { create: true },
              );
            }),
          );
          select(ids);
          centerOn({ x: x0, y: y0, w: W, h: H });
          if (then === 'video') toVideoSoon(ids);
        },
        () => done(false),
        // A trim of a video brought in is kept as large as it was.
        {
          of: asset,
          quiet: stay,
          onProgress:
            onProgress && (({ sent, total }) => onProgress(sent, total)),
        },
      ),
    );
  }
  /** Library file `a`, called what its node on this canvas is called (a run's
      file is named after its prompt), and found by either name. */
  const namedFile = (a) => {
    const n = byId.get(fileNode.get(a.id));
    const name = n?.name || n?.c?.name;
    return name
      ? { ...a, name, prompt: `${a.name || ''} ${a.prompt || ''}` }
      : a;
  };
  /** What the image editor's Layers (LayerEditor.jsx) asks of the canvas,
      for the image `asset` on its node: the composition kept there, runs
      started from it (a picture made of it joins the node's grid, the
      picture it shows staying as it was), their state, files' links, quiet
      uploads, and the canvas's pictures to add. */
  const layerHost = {
    // The composition `asset` is the picture of, or one of the files of.
    comp: (asset) => {
      const n = nodeOf(asset);
      const c = (n && contentOf(n.id)) || n?.c;
      const l = c?.layers;
      if (!l) return null;
      return l.of === asset.id ||
        l.split === jobOf(asset) ||
        l.items?.some((it) => it.asset === asset.id)
        ? l
        : null;
    },
    asset: (id) => assetById.get(id) || null,
    save: (asset, comp) => {
      const n = nodeOf(asset);
      if (n && editable) save(n.id, { layers: comp });
    },
    start: async (
      asset,
      { model, prompt, settings, refs, fit, maxCents, grid },
    ) => {
      const n = nodeOf(asset);
      if (!n || !guard()) return null;
      const id = uid();
      try {
        await generate({
          id,
          medium: 'image',
          maxCents,
          prompt: prompt.slice(0, 4000),
          model: model.id,
          ...settings,
          ...(fit != null ? { fit } : {}),
          references: refs,
        });
      } catch (e) {
        fail(e);
        return null;
      }
      if (grid && n.kind !== 'asset') {
        const c = contentOf(n.id) || n.c;
        save(n.id, {
          jobs: [...jobsOf(c), id],
          pick: c.pick || outputOf({ ...n, c })?.id || asset.id,
        });
      }
      return id;
    },
    job: (id) => {
      const j = jobById.get(id);
      // A split says how many layers it made, so its files are waited for
      // until all of them are here.
      const n = j?.usage?.layers;
      return {
        status: j?.status || 'queued',
        error: j?.error || '',
        files: outputs.get(id) || [],
        expect: Number.isInteger(n) ? n + 1 : 1,
        // Known once Seedream answers, before its layers are saved.
        total: Number.isInteger(n) ? n + 1 : null,
      };
    },
    url: (assetId) => assetById.get(assetId)?.url || null,
    upload: (file, o) =>
      new Promise((done) =>
        dropFiles(
          [file],
          (added) => done(added?.[0] || null),
          () => done(null),
          o,
        ),
      ),
    // This canvas's pictures, newest first, each by its node's name.
    images: canvasFiles
      .filter((a) => a.kind === 'image' && a.url && !isSvgAsset(a))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .map(namedFile),
    // The picker for the whole library.
    pictures: (p) => (
      <LibraryPicker
        title="Add a picture"
        {...p}
        assets={assets
          .filter((a) => a.kind === 'image' && !isSvgAsset(a))
          .map(namedFile)}
      />
    ),
    // Its pictures and videos, for a page's background in Export video.
    media: (p) => (
      <LibraryPicker
        title="Background"
        kinds={['image', 'video']}
        {...p}
        assets={assets
          .filter(
            (a) => (a.kind === 'image' && !isSvgAsset(a)) || a.kind === 'video',
          )
          .map(namedFile)}
      />
    ),
    keep: (file, asset) => keepEditFiles([file], asset, { stay: true }),
  };
  /** Adds a step of the 3D agent fed by `id` for its 3D model `asset`: as
      Rig and Animate, it waits for words and Generate. */
  function agentStepNode(id, asset, at = null) {
    const src = id && byId.get(id);
    if (!guard()) return null;
    if (
      src &&
      asset &&
      src.c.jobId &&
      src.c.pick !== asset.id &&
      outputOf(src)?.id !== asset.id
    )
      save(id, { pick: asset.id });
    // (As wide as its chips and Generate fit on one line, as Tripo's tools are.)
    return addNode('3d', at, src ? [src] : [], {
      model: AGENT_STEP_MODEL,
      name: autoName('3d', '3D agent'),
      w: 340,
    });
  }
  /** Adds a Rig or Animate node fed by `id` for its 3D model `asset`. Like
      every node, it waits for Generate, which shows what the run costs.
      Tripo's, unless Meshy rigged the model, so Meshy's library animates
      it on that rig. */
  function postNode(id, asset, post, at = null) {
    const src = byId.get(id);
    if (!src || !guard()) return;
    const provider =
      post === 'animate' && meshyRigged(asset) ? 'meshy' : 'tripo';
    const model = modelsFor('3d').find(
      (m) => m.post === post && m.provider === provider,
    );
    const settings = {
      ...settingsFor(model, {}),
      ...(post === 'animate' ? { rigged: riggedFor(model, asset) } : {}),
    };
    const why = unavailable(model, capabilities);
    if (why) return toast(why, { bad: true });
    if (info.get(id)?.status === 'gen')
      return toast('Wait for this model to finish first.', { bad: true });
    // The node feeds its picked variant, so pick the one being rigged.
    if (
      asset &&
      src.c.jobId &&
      src.c.pick !== asset.id &&
      outputOf(src)?.id !== asset.id
    )
      save(id, { pick: asset.id });
    const made = addNode('3d', at, [src], {
      model: model.id,
      name: autoName('3d', post === 'rig' ? 'Rig' : 'Animate'),
      ...(post === 'animate' && settings.motions
        ? { motions: settings.motions }
        : {}),
    });
    if (!made) return;
    // A skeleton the rigger didn't make can't take motions, so it rigs again.
    const most = model.actions ? 'up to ten' : 'up to five';
    if (post === 'animate' && asset)
      glbInfo(asset).then((g) =>
        toast(
          g?.rigged && !settings.rigged
            ? `This model has its own skeleton; ${model.provider === 'meshy' ? 'Meshy' : 'Tripo'} will rig it again to add motions. Choose ${most}, then generate.`
            : `Choose ${most} motions, then generate.`,
          { quiet: true },
        ),
      );
  }
  /** Adds a node running Tripo's tool `post` (Split into parts, Retexture,
      Retopology, Upscale textures, Convert to FBX) on node `id`'s 3D model
      `asset` (none yet: what the node will make), at `at` or beside it. Like
      every node it waits for Generate, which shows what the run costs. */
  function toolNode(id, asset, post, at = null) {
    const src = byId.get(id);
    if (!src || !guard()) return;
    const model = MODEL_TOOLS.find((m) => m.post === post);
    const why = unavailable(model, capabilities);
    if (why) return toast(why, { bad: true });
    // The node feeds its picked variant, so pick the one it's run on.
    if (
      asset &&
      src.c.jobId &&
      src.c.pick !== asset.id &&
      outputOf(src)?.id !== asset.id
    )
      save(id, { pick: asset.id });
    // (As wide as its chips and Generate fit on one line.)
    return addNode('3d', at, [src], {
      model: model.id,
      name: autoName('3d', model.label),
      w: model.preset ? 400 : model.mesh ? 380 : 340,
    });
  }
  /** The rows for what a model can go through: Rig (until it has a
      skeleton) and Animate, then Tripo's tools, each with its price (a node
      waits for Generate). */
  function modelToolRows(src, asset, rigged = false) {
    const rig = modelsFor('3d').find(
      (m) => m.post === 'rig' && m.provider === 'tripo',
    );
    const anim = modelsFor('3d').find(
      (m) =>
        m.post === 'animate' &&
        m.provider === (meshyRigged(asset) ? 'meshy' : 'tripo'),
    );
    const row = (v, m, s = {}) => ({
      v,
      label:
        m.post === 'rig' ? 'Rig' : m.post === 'animate' ? 'Animate' : m.label,
      sub: m.by.replace(/^(Tripo|Meshy|Claude) · (\w)/, (_, __, c) =>
        c.toUpperCase(),
      ),
      icon: POST_ICON[m.post],
      color: KCOL['3d'],
      kbd: `${money(creditsFor(m, s))}`,
      disabled: !!unavailable(m, capabilities),
    });
    return [
      ...(rigged ? [] : [row('post:rig', rig)]),
      row('post:animate', anim, { rigged: riggedFor(anim, asset) }),
      ...MODEL_TOOLS.map((m) => row(`tool:${m.post}`, m)),
      // The 3D agent, in words, by code.
      row(
        'agent:step',
        modelsFor('3d').find((m) => m.id === AGENT_STEP_MODEL),
      ),
    ];
  }
  /** What a row of modelToolRows does: its node, wired from `src`. */
  function pickModelTool(v, src, asset, at = null) {
    const [how, what] = String(v).split(':');
    if (how === 'tool') return toolNode(src.id, asset, what, at);
    if (how === 'agent') return agentStepNode(src.id, asset, at);
    if (how === 'post') return postNode(src.id, asset, what, at);
  }
  /** The menu of what 3D model `asset` (on node `src`; none yet: what it
      will make) can go through, at `anchor`, its new node at `at`. */
  async function modelMenu(anchor, src, asset, { at = null, title } = {}) {
    if (!src || !guard()) return;
    const glb = asset ? await glbInfo(asset).catch(() => null) : null;
    const name = String(asset?.name || src.name)
      .split(' · ')[0]
      .replace(/\.glb$/i, '');
    openMenu(
      anchor,
      [
        { h: title || `Make from ${name}` },
        ...modelToolRows(src, asset, !!glb?.rigged),
      ],
      (v) => pickModelTool(v, src, asset, at),
    );
  }
  /** Tripo's tools for 3D model `asset` on node `id`, from its tile. */
  const toolMenu = (id, asset, anchor) =>
    modelMenu(anchor, byId.get(id), asset);
  /** Meshy's motions for an Animate node: a searchable picker of its
      library, up to ten, saved as they're chosen. */
  function actionMenu(id, anchor) {
    const n = byId.get(id),
      i = info.get(id);
    if (!n || !i?.settings?.actions || !guard()) return;
    const each = creditsFor(i.model, { rigged: true, actions: [0] });
    openPanel(
      anchor,
      () => (
        <MotionPicker
          initial={i.settings.actions}
          max={i.model.actions}
          each={each}
          onChange={(list) => record(() => save(id, { actions: list }))}
        />
      ),
      { label: 'Motions', className: 'lv-mp-panel' },
    );
  }
  /** Up to five motions for a node, toggled in a menu that stays open. */
  function motionMenu(id, anchor) {
    const n = byId.get(id),
      st = info.get(id)?.settings;
    if (!n || !st?.motions) return;
    let list = st.motions;
    const items = () => [
      { h: `Motions · ${list.length} of ${MAX_MOTIONS}` },
      ...MOTIONS.map((m) => ({
        v: m,
        label: motionName(m),
        sub: m === 'sit' ? 'Biped characters' : undefined,
        icon: clipIcon(m),
        on: list.includes(m),
        keep: true,
        disabled: !list.includes(m) && list.length >= MAX_MOTIONS,
      })),
    ];
    openMenu(anchor, items(), (v) => {
      if (!guard()) return items();
      list = list.includes(v)
        ? list.length > 1
          ? list.filter((x) => x !== v)
          : list
        : MOTIONS.filter((x) => x === v || list.includes(x));
      record(() => save(id, { motions: list }));
      return items();
    });
  }
  /** The motions in a rigged model, to play one on its node. */
  function clipMenu(id, clips, anchor) {
    const n = byId.get(id);
    if (!n) return;
    const current = pickClip(clips, n.c.clip);
    openMenu(
      anchor,
      [
        { h: 'Motion' },
        ...clips.map((c) => ({
          v: c,
          label: clipLabel(c),
          sub: clipCat(c),
          icon: clipIcon(c),
          on: c === current,
        })),
      ],
      (v) => guard() && record(() => save(id, { clip: v })),
    );
  }
  /* The video editor (src/backend/video): a video edit node keeps its edit
     (`c.timeline`, edit.js packed) and its last export (`c.out`). */
  const [movieOpen, setMovieOpen] = useState(null);
  // The video edit open in View (VideoEditor.jsx `view`), by its node: a
  // double-click on it, its full-view button, its comments; else Edit.
  const [movieView, setMovieView] = useState(null);
  useEffect(() => {
    if (!movieOpen) setMovieView(null);
  }, [movieOpen]);
  // A video edit opened to make its captions (the chat asked): its
  // Captions panel opens with it, priced.
  const [movieAsk, setMovieAsk] = useState(null);
  /** Adds what nodes `ids` show (videos, pictures, sounds, a prompt's
      words) to a video edit and opens it: the edit among them, else one
      picked from a menu at `anchor` when the canvas has any, else a new
      one beside them. */
  // The video editor on nodes `ids` just placed, once this canvas has them
  // and their files (a few tries, a render or two later).
  const toVideoNow = useRef(null);
  toVideoNow.current = (ids) => {
    if (!ids.every((id) => byId.has(id) && info.get(id)?.asset)) return false;
    toVideo(ids, document.querySelector(`[data-node="${ids[0]}"]`));
    return true;
  };
  const toVideoSoon = (ids, tries = 12) =>
    setTimeout(
      () =>
        toVideoNow.current?.(ids) || (tries > 0 && toVideoSoon(ids, tries - 1)),
      250,
    );
  function toVideo(ids, anchor) {
    if (!guard()) return;
    const list = ids.map((id) => byId.get(id)).filter(Boolean);
    const { items, skipped } = itemsOf(list, (id) => info.get(id));
    const target = list.find((n) => n.kind === 'movie');
    if (!items.length) {
      if (target) return setMovieOpen(target.id);
      const n = skipped[0];
      return toast(
        n
          ? `${n.name} ${skipReason(n, info.get(n.id))}.`
          : 'Select videos, pictures, sounds or prompts.',
        { quiet: true },
      );
    }
    // An HTML scene goes in as long as its page says it plays; a video with
    // no length kept as long as its file is.
    const sized = sizedItems(items);
    const lengths = Promise.all(
      items
        .filter((it) => it.html)
        .map((it) =>
          pageText(assetById.get(it.asset)).then(
            (h) => (it.len = sceneDuration(h)),
            () => {},
          ),
        ),
    );
    const go = async (movieId) => {
      await lengths;
      await sized;
      const src = list.filter((n) => items.some((it) => it.node === n.id));
      const id = movieId
        ? appendMovie(movieId, items, src)
        : placeMovie(items, src);
      if (!id) return;
      if (skipped.length)
        toast(
          `Left out ${skipped.length === 1 ? skipped[0].name : skipped.length + ' nodes'}: nothing to add from ${skipped.length === 1 ? 'it' : 'them'} yet.`,
          { quiet: true },
        );
      setMovieOpen(id);
    };
    if (target) return go(target.id);
    const movies = nodes.filter((n) => n.kind === 'movie');
    if (!movies.length || !anchor) return go(null);
    openMenu(
      anchor,
      [
        { h: 'Add to' },
        ...movies.map((m) => {
          const mv = info.get(m.id)?.movie;
          return {
            v: m.id,
            label: m.name,
            icon: 'clapper',
            sub: mv?.clips
              ? `${mv.clips} ${mv.clips === 1 ? 'clip' : 'clips'} · ${editLength(mv.length)}`
              : 'Empty',
          };
        }),
        { sep: true },
        { v: 'new', label: 'New video edit', icon: 'plus' },
      ],
      (v) => go(v === 'new' ? null : v),
    );
  }
  /** Clips found in video node `video` (ClipsNode.jsx), `opts` { count,
      length, focus, quote } agreed: into Clips node `opts.item` again,
      else a new one beside the video, wired from it. */
  async function startClips(video, { item, ...opts }) {
    if (!guard() || !videoClips) throw new Error('Editor access is required.');
    const v = byId.get(video);
    if (!v) throw new Error('That video isn’t on this canvas.');
    let id = item && byId.get(item)?.kind === 'clips' ? item : null;
    if (!id) {
      const w = NODE_W.clips,
        h = EST_H.clips;
      const B = bbox([v]);
      const [x, y] = freeSpot(B.r + 72, B.y, w, h, 'right');
      id = uid();
      const made = record(() => {
        const p = save(
          id,
          {
            type: 'clips',
            name: autoName('clips'),
            video,
            opts: { count: opts.count, length: opts.length, focus: opts.focus },
            x: snapGrid(x),
            y: snapGrid(y),
            w,
            z: maxZ() + 1,
          },
          { create: true },
        );
        save(uid(), { type: 'edge', from: video, to: id }, { create: true });
        return p;
      });
      if (!(await made))
        throw new Error('The Clips node couldn’t be added. Try again.');
      select([id]);
      centerOn({ x, y, w, h });
    }
    try {
      return await videoClips('start', { node: video, item: id, ...opts });
    } catch (e) {
      save(
        id,
        {
          run: {
            status: 'failed',
            at: new Date().toISOString(),
            err: e.message,
          },
        },
        { quiet: true },
      );
      throw e;
    }
  }
  /** The video Clips node `id`'s clips play from: { url, asset, len, name },
      or null when it's gone from the canvas. */
  function clipsSource(id) {
    const v = byId.get(byId.get(id)?.c?.video);
    const a = v && fileOf(v, info.get(v.id));
    return a?.kind === 'video' && a.url
      ? {
          url: a.url,
          asset: a.id,
          len: a.duration_ms > 0 ? a.duration_ms / 1000 : undefined,
          name: v.name || a.name,
        }
      : null;
  }
  /** Clip `clip` of Clips node `id` kept as a 9:16 video edit beside it
      (video/clipsEdit.js), its captions saved as the edit's; the edit's id.
      `size` is the source's width and height, when the preview knows it. */
  async function keepClip(id, clip, size) {
    if (!guard()) return null;
    const n = byId.get(id);
    const was = contentOf(id)?.kept?.[clip.id];
    if (was && byId.get(was)) return was;
    const src = clipsSource(id);
    if (!n || !src) {
      toast('The video these clips came from isn’t on the canvas any more.', {
        bad: true,
      });
      return null;
    }
    // Stacked pieces framed by the camera bubble found all through them.
    const framed = src.url
      ? await playerFor(src.url, src.asset).refine(clip)
      : clip;
    const { edit, track } = clipEdit(framed, {
      asset: src.asset,
      len: src.len,
      w: size?.w,
      h: size?.h,
      name: src.name,
      look: contentOf(id)?.look,
    });
    const w = NODE_W.movie,
      h = EST_H.movie;
    const B = bbox([n]);
    const before = Object.values(contentOf(id)?.kept || {}).filter((m) =>
      byId.get(m),
    ).length;
    const [x, y] = freeSpot(B.r + 72, B.y + before * (h + 24), w, h, 'down');
    const mid = uid();
    const made = await new Promise((done) =>
      keepTimeline(edit, (timeline) =>
        done(
          record(() => {
            const p = save(
              mid,
              {
                type: 'movie',
                name: String(clip.title || 'Clip').slice(0, 60),
                x: snapGrid(x),
                y: snapGrid(y),
                w,
                z: maxZ() + 1,
                timeline,
              },
              { create: true },
            );
            save(uid(), { type: 'edge', from: id, to: mid }, { create: true });
            save(id, {
              kept: { ...(contentOf(id)?.kept || {}), [clip.id]: mid },
            });
            return p;
          }),
        ),
      ),
    );
    if (!made) return null;
    if (track && captions)
      captions('save', { nodeId: mid, track }).catch((e) =>
        toast(`The clip’s captions couldn’t be kept: ${e.message}`, {
          bad: true,
        }),
      );
    return mid;
  }
  /** All of video node `video` in a new shape `ratio` (9:16, 4:5 or 1:1),
      framed as Clips frames its clips (its reading's shots, the camera
      bubble and faces found in its frames; video/clipsEdit.js), as a
      video edit beside it with its words as captions, off; opened in the
      editor. `onProgress` hears how far it's looked (0–1). Free. */
  async function reframeVideo(video, { ratio = '9:16', onProgress } = {}) {
    if (!guard() || !videoClips) throw new Error('Editor access is required.');
    const v = byId.get(video);
    const a = v && fileOf(v, info.get(v.id));
    if (a?.kind !== 'video' || !a.url)
      throw new Error('That video isn’t on this canvas any more.');
    const { clip } = await videoClips('reframe', { node: video });
    const player = playerFor(a.url, a.id);
    const framed = await player.refine(clip, { ratio, onProgress });
    const size = player.size() || (await player.measure());
    const len = a.duration_ms > 0 ? a.duration_ms / 1000 : clip.secs;
    const { edit, track } = clipEdit(framed, {
      asset: a.id,
      len,
      w: size?.w,
      h: size?.h,
      name: v.name || a.name,
      ratio,
      captions: false,
    });
    const w = NODE_W.movie,
      h = EST_H.movie;
    const B = bbox([v]);
    const [x, y] = freeSpot(B.r + 72, B.y, w, h, 'right');
    const mid = uid();
    const made = await new Promise((done) =>
      keepTimeline(edit, (timeline) =>
        done(
          record(() => {
            const p = save(
              mid,
              {
                type: 'movie',
                name: `${String(v.name || a.name || 'Video')
                  .replace(/\.[a-z0-9]{2,4}$/i, '')
                  .slice(0, 50)} · ${ratio}`,
                x: snapGrid(x),
                y: snapGrid(y),
                w,
                z: maxZ() + 1,
                timeline,
              },
              { create: true },
            );
            save(
              uid(),
              { type: 'edge', from: video, to: mid },
              { create: true },
            );
            return p;
          }),
        ),
      ),
    );
    if (!made) throw new Error('The video edit couldn’t be added. Try again.');
    if (track && captions)
      captions('save', { nodeId: mid, track }).catch((e) =>
        toast(`Its captions couldn’t be kept: ${e.message}`, { bad: true }),
      );
    setMovieOpen(mid);
    return mid;
  }
  /** Video items of `items` with no length kept (one added before videos
      had theirs saved) measured from their files, so their clips run as
      long as they do rather than five seconds. */
  const sizedItems = (items) =>
    Promise.all(
      items.map(async (it) => {
        if (it.kind !== 'video' || it.len > 0) return;
        const s = await audioLength(assetById.get(it.asset)?.url);
        if (s) it.len = s;
      }),
    );
  /** Video node `video` translated into `lang` (server/videoTranslate.js),
      its price `quote` agreed: a video edit of all of it beside it, named
      for the language, whose captions the run puts in that language (with
      its `voice`, its dub in the video's place); opened in the editor
      once they're on (as long as the video: `secs`,
      its reading's length, where its file's can't be told; not `open`
      when it's one of several languages). `onStatus` hears the run's status
      as it goes. */
  async function translateVideo(
    video,
    { lang, voice = false, quote, secs, open = true, onStatus },
  ) {
    if (!guard() || !videoTranslate)
      throw new Error('Editor access is required.');
    const v = byId.get(video);
    if (!v) throw new Error('That video isn’t on this canvas any more.');
    const { items } = itemsOf([v], (id) => info.get(id));
    if (!items.length) throw new Error('That video isn’t ready yet.');
    await sizedItems(items);
    if (!(items[0].len > 0) && secs > 0) items[0].len = secs;
    const w = NODE_W.movie,
      h = EST_H.movie;
    const B = bbox([v]);
    const [x, y] = freeSpot(B.r + 72, B.y, w, h, 'right');
    const mid = uid();
    const name = `${String(v.name || 'Video')
      .replace(/\.[a-z0-9]{2,4}$/i, '')
      .slice(0, 44)} · ${languageOf(lang) || lang}`;
    const made = await new Promise((done) =>
      keepTimeline(startEdit(items), (timeline) =>
        done(
          record(() => {
            const p = save(
              mid,
              {
                type: 'movie',
                name,
                x: snapGrid(x),
                y: snapGrid(y),
                w,
                z: maxZ() + 1,
                timeline,
              },
              { create: true },
            );
            save(
              uid(),
              { type: 'edge', from: video, to: mid },
              { create: true },
            );
            return p;
          }),
        ),
      ),
    );
    if (!made) throw new Error('The video edit couldn’t be added. Try again.');
    const { job } = await videoTranslate('start', {
      node: video,
      item: mid,
      lang,
      voice,
      quote,
    });
    onStatus?.('queued');
    // Followed while the panel's open; the captions land either way.
    for (let i = 0; i < 400; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      const st = await videoTranslate('status', { job }).catch(() => null);
      if (!st) continue;
      onStatus?.(st.status);
      if (st.status === 'completed') {
        if (st.error) toast(st.error, { quiet: true });
        if (open) setMovieOpen(mid);
        return mid;
      }
      if (st.status === 'failed')
        throw new Error(st.error || 'It couldn’t be translated.');
    }
    return mid;
  }
  /** Clips node `id`'s kept clip `clipId` opened in the video editor. */
  function openKept(id, clipId) {
    const m = contentOf(id)?.kept?.[clipId];
    if (m && byId.get(m)) return setMovieOpen(m);
    if (!guard()) return;
    const kept = { ...(contentOf(id)?.kept || {}) };
    delete kept[clipId];
    save(id, { kept });
    toast('That video edit was removed from the canvas.', { quiet: true });
  }
  /** Every clip of Clips node `id` kept (all of `list` when none are yet)
      made into an MP4, each on its video edit. */
  async function exportClips(id, list, size) {
    if (!guard()) return;
    const kept = contentOf(id)?.kept || {};
    let ids = list.map((c) => kept[c.id]).filter((m) => m && byId.get(m));
    if (!ids.length) {
      ids = [];
      for (const c of list) {
        const m = await keepClip(id, c, size);
        if (m) ids.push(m);
      }
    }
    for (const m of ids) queueExport(m);
    if (ids.length)
      toast(
        `Exporting ${ids.length === 1 ? 'the clip' : `${ids.length} clips`}: each MP4 lands on its video edit.`,
        { quiet: true },
      );
  }
  /** A new video edit node of `items`, beside `src` (wired into it). Its
      shape is the first scene's node's, else the first scene's file's
      once the editor reads it. */
  function placeMovie(items, src, { edit: made, extra, link = true } = {}) {
    const edit = made || startEdit(items);
    const w = NODE_W.movie,
      h = EST_H.movie;
    let from;
    if (src.length) {
      const B = bbox(src);
      from = [B.r + 72, B.y, 'right'];
    } else {
      const [cx, cy] = center();
      from = [cx - w / 2, cy - h / 2];
    }
    const [x, y] = freeSpot(from[0], from[1], w, h, from[2]);
    const id = uid();
    const name = autoName('movie', 'Video edit'),
      z = maxZ() + 1;
    keepTimeline(edit, (timeline) =>
      record(() => {
        save(
          id,
          {
            type: 'movie',
            name,
            x: snapGrid(x),
            y: snapGrid(y),
            w,
            z,
            timeline,
            ...extra,
          },
          { create: true },
        );
        if (link)
          for (const n of src)
            save(uid(), { type: 'edge', from: n.id, to: id }, { create: true });
      }),
    );
    select([id]);
    centerOn({ x, y, w, h });
    return id;
  }
  /** Edit `edit` as its node keeps it, handed to `then`: at once when it
      fits on the node, else once its clips are saved in their own file
      (video/edit.js keptEdit). */
  function keepTimeline(edit, then, failed = () => {}) {
    // (Made in a newer Fil than this tab's: kept as it is, video/edit.js FORM.)
    if (newerForm(edit)) {
      toast(NEWER_EDIT, { bad: true });
      return failed();
    }
    const kept = keptEdit(packEdit(edit));
    if (!kept.file) return then(kept.timeline);
    putClips(kept.file, kept.clips);
    editsApi.current('save', { clips: kept.clips }).then(
      ({ file }) => {
        putClips(file, kept.clips);
        then(file === kept.file ? kept.timeline : { ...kept.timeline, file });
      },
      (e) => {
        toast(`The video edit couldn’t be kept: ${e.message}`, { bad: true });
        failed();
      },
    );
  }
  /** For an edit about to be made from what video edit `id` holds right now:
      gives what `save` needs to keep it (`next`, with `fields` beside it), so
      if someone saves first, what they changed stays too (edit.js mergeEdits)
      rather than this going over it. Call it when the edit's read, before
      anything that takes a moment. */
  function editFromNow(id) {
    const from = contentOf(id)?.timeline;
    const expected = rowsRef.current.get(id)?.version;
    return (next, fields = {}) => ({
      expected,
      rebase: async (content) => {
        const file = clipsFileOf(content?.timeline);
        if (file) await fetchClips(file, readClipsOf(id));
        const theirs = unpackEdit(content?.timeline);
        if (!theirs || newerForm(theirs)) return null;
        const lost = [];
        const merged = unpackEdit(
          mergeEdits(
            packEdit(unpackEdit(from) || newEdit()),
            packEdit(next),
            packEdit(theirs),
            [],
            { lost },
          ),
        );
        const timeline = await new Promise((done) =>
          keepTimeline(merged, done, () => done(null)),
        );
        // Whoever saved first is told what this went over (video/clashes.js).
        const row = rowsRef.current.get(id);
        const receipt = receiptOf(
          lost,
          row?.edited_by !== user.id && !row?.edited_by_agent
            ? row?.edited_by
            : null,
        );
        return (
          timeline && {
            timeline,
            ...fields,
            ...(receipt ? { clash: withReceipt(content?.clash, receipt) } : {}),
          }
        );
      },
    });
  }
  /** Video edit `id`'s edit, its clips read first when they're in a file
      of their own; null (said in a toast) when they can't be. */
  async function editNow(id) {
    const t = contentOf(id)?.timeline;
    const file = clipsFileOf(t);
    if (file)
      try {
        await fetchClips(file, readClipsOf(id));
      } catch (e) {
        toast(e.message || 'This video edit’s clips couldn’t be read.', {
          bad: true,
        });
        return null;
      }
    return unpackEdit(contentOf(id)?.timeline) || newEdit();
  }
  // ⌘K's video commands (Workspace.jsx CommandMenu): the open editor's
  // own while it's open (VideoEditor.jsx fills this), else the canvas's.
  const videoCommands = useRef(null);
  // The Design tab's, while a page or an app is open in it.
  const designCommands = useRef(null);
  function videoCommandList() {
    const movies = nodes.filter((n) => n.kind === 'movie');
    const picked = sels
      .map((id) => byId.get(id))
      .filter((n) => n && n.kind !== 'movie');
    const count = editable
      ? itemsOf(picked, (id) => info.get(id)).items.length
      : 0;
    const these = count === 1 ? 'the selected node' : `${count} selected nodes`;
    const g = 'Video';
    return [
      ...(count
        ? [
            {
              g,
              l: `Add ${these} to a new video edit`,
              sub: 'Video editor, timeline, scenes, compose',
              i: 'clapper',
              cmd: 'video:new-from',
            },
            ...movies.map((m) => ({
              g,
              l: `Add ${these} to “${m.name}”`,
              sub: 'Video editor, timeline, scenes',
              i: 'clapper',
              cmd: 'video:add:' + m.id,
            })),
          ]
        : []),
      ...(editable
        ? [
            {
              g,
              l: 'New video edit',
              sub: 'Video editor, timeline, compose',
              i: 'clapper',
              cmd: 'video:new',
            },
          ]
        : []),
      ...movies.flatMap((m) => [
        {
          g,
          l: `Open “${m.name}” in the video editor`,
          sub: 'Video edit, timeline',
          i: 'clapper',
          cmd: 'video:open:' + m.id,
        },
        ...(editable && info.get(m.id)?.movie?.clips
          ? [
              {
                g,
                l: `Export “${m.name}” as an MP4`,
                sub: 'Video edit, render, 1080p',
                i: 'download',
                cmd: 'video:export:' + m.id,
              },
              {
                g,
                l: `Export “${m.name}” as a WebM`,
                sub: 'Video edit, render, 1080p, see-through',
                i: 'download',
                cmd: 'video:export:' + m.id + ':webm',
              },
              {
                g,
                l: `Export “${m.name}” as a GIF`,
                sub: 'Video edit, animated GIF, 480p, loops',
                i: 'download',
                cmd: 'video:export:' + m.id + ':gif',
              },
            ]
          : []),
      ]),
    ];
  }
  function runVideoCommand(key) {
    const [, what, id, as] = key.split(':');
    if (what === 'new-from')
      return toVideo(
        sels.filter((x) => byId.get(x)?.kind !== 'movie'),
        null,
      );
    if (what === 'add') {
      const list = sels
        .map((x) => byId.get(x))
        .filter((n) => n && n.kind !== 'movie');
      const { items } = itemsOf(list, (x) => info.get(x));
      if (!items.length || !guard()) return;
      appendMovie(
        id,
        items,
        list.filter((n) => items.some((it) => it.node === n.id)),
      );
      return setMovieOpen(id);
    }
    if (what === 'new') {
      if (!guard()) return;
      return setMovieOpen(placeMovie([], []));
    }
    if (what === 'open') return byId.has(id) && setMovieOpen(id);
    if (
      what === 'export' &&
      queueExport(id, undefined, exportFormat(as) || 'mp4')
    )
      toast(exportSaid(byId.get(id)?.name, exportFormat(as) || 'mp4'), {
        quiet: true,
      });
  }
  /** A video of camera recording `id`'s takes (video/camTakes.js): each
      section's best take (else its last) in the script's order, in a new
      video edit beside them, opened in the editor, which trims each take's
      quiet start and end once it has measured them, then opens Captions
      with their price. */
  function takesVideo(id) {
    if (!guard()) return;
    const items = nodes.map((x) => ({ id: x.id, c: x.c }));
    const root = recordingOf(items, id);
    const takes = pickTakes(takeGroups(items, root))
      .map((x) => byId.get(x.id))
      .filter(Boolean);
    const list = takes
      .map((n) => videoItemOf(n, info.get(n.id)))
      .filter(Boolean);
    if (!list.length)
      return toast('There’s no take to make a video of yet.', { quiet: true });
    const movie = placeMovie(list, takes, {
      extra: { name: `${byId.get(root)?.name || 'Camera recording'} · Video` },
    });
    if (!movie) return;
    setMovieAsk({ id: movie, op: 'ends', files: list.map((it) => it.asset) });
    setMovieOpen(movie);
  }
  /** A new edit of `items`, in the first scene's node's shape (else the
      first scene's file's, once it's read). */
  function startEdit(items) {
    const first = items.find(
      (it) => it.kind === 'video' || it.kind === 'image',
    );
    const ar = first && info.get(first.node)?.settings?.ar;
    const ratio = RATIOS.some((r) => r[0] === ar) ? ar : null;
    return addToEdit(
      ratio ? newEdit({ ratio }) : { ...newEdit(), auto: true },
      items,
    )[0];
  }
  /** Reply `message`'s video edit made in video edit `node`, kept on the
      reply too (server/chat.js chatMade): the node's `fromChat` holds the
      last 20, so older ones would offer Apply again. */
  function markChatVideo(message, node) {
    api('chatMade', {
      workspaceId: canvas.workspace_id,
      messageId: message,
      nodeId: node,
    }).catch(() => {});
  }
  /** A chat reply's video edit, confirmed on its card (server/chat.js
      videoOfReply): nodes `ids` added (to video edit `to`, or a new one
      beside them), then its `commands` (ops.js), and its MP4 asked for
      with `export`. Marked with the message (`fromChat`) so its card knows
      it's done. Returns the video edit's id. */
  function applyChatVideo(v, message) {
    if (!guard()) return null;
    const target = v.to ? byId.get(v.to) : null;
    if (v.to && target?.kind !== 'movie') {
      toast('That video edit isn’t on the canvas any more.', { bad: true });
      return null;
    }
    // A long edit's clips first.
    if (
      target &&
      clipsFileOf(contentOf(target.id)?.timeline) &&
      !unpackEdit(contentOf(target.id)?.timeline)
    ) {
      editNow(target.id).then((e) => e && applyChatVideo(v, message));
      return target.id;
    }
    const src = v.ids.map((id) => byId.get(id)).filter(Boolean);
    const items = src
      .map((n) => videoItemOf(n, info.get(n.id)))
      .filter(Boolean);
    const item = (ref) => {
      const n = ref.node && byId.get(ref.node);
      if (n) return videoItemOf(n, info.get(n.id));
      const a = ref.file && assetById.get(ref.file);
      return a ? mediaItem({ kind: 'asset', name: a.name, c: {} }, a) : null;
    };
    let edit = target
      ? unpackEdit(contentOf(target.id)?.timeline) || newEdit()
      : startEdit(items);
    if (target && items.length) [edit] = addToEdit(edit, items);
    // Removing pauses or filler words is checked first, in the editor's
    // Tighten, which measures the sound (ops.js TIGHTEN_OPS).
    const tighten = (v.commands || []).find((c) => TIGHTEN_OPS.includes(c?.op));
    const { edit: next, results } = applyOps(
      edit,
      (v.commands || []).filter((c) => !TIGHTEN_OPS.includes(c?.op)),
      { item },
    );
    if (editBytes(next) > EDIT_BYTES) {
      toast('That’s more than one video edit holds. Remove some clips first.', {
        bad: true,
      });
      return null;
    }
    // Captions cost money: made from the editor's Captions panel, opened with
    // its price.
    const wantsCaptions = results.some((r) => r.ok && r.generate);
    const marks = (c) => [...(c?.fromChat || []).slice(-19), message];
    // Its MP4, made by the export queue.
    const asked = exportFormat(v.export);
    const render = asked ? { render: renderAsk(asked, 'chat') } : {};
    // Its scenes to open as layers, by the layers queue.
    const scenes = results.filter((r) => r.ok && r.layers).map((r) => r.layers);
    if (scenes.length) render.layers = layersAsk(scenes, 'chat');
    let id = target?.id;
    if (target) {
      const used = [...new Set(next.clips.map((c) => c.node).filter(Boolean))]
        .map((x) => byId.get(x))
        .filter(Boolean);
      const linked = new Set(
        edges.filter((e) => e.to === id).map((e) => e.from),
      );
      const beside = { fromChat: marks(target.c), ...render };
      const made = editFromNow(id)(next, beside);
      keepTimeline(next, (timeline) =>
        record(() => {
          save(id, { timeline, ...beside }, made);
          for (const n of used)
            if (!linked.has(n.id))
              save(
                uid(),
                { type: 'edge', from: n.id, to: id },
                { create: true },
              );
        }),
      );
    } else
      id = placeMovie(items, src, {
        edit: next,
        extra: { fromChat: [message], ...render },
      });
    if (id) markChatVideo(message, id);
    if (wantsCaptions && id) {
      setMovieAsk(id);
      setMovieOpen(id);
    } else if (tighten && id) {
      setMovieAsk({ id, ...tighten });
      setMovieOpen(id);
    }
    const missed = results.filter((r) => !r.ok);
    if (missed.length)
      toast(
        `${missed.length === 1 ? 'One change' : `${missed.length} changes`} couldn’t be made: ${missed[0].error}`,
        { quiet: true },
      );
    return id;
  }

  /* ---------- the chat's canvas actions ---------- */
  // What a reply proposed besides making nodes (server/chatActions.js),
  // done from its cards (ChatActions.jsx). A node one adds keeps
  // `chatAction`, "<message>:<k>", so its card knows it's done.
  /** The node reply `message`'s `k`th action added, or null. */
  const actNode = (message, k) =>
    nodes.find((n) => n.c.chatAction === `${message}:${k}`) || null;
  /** The node an action names: by id, or "+k", the one the reply's `k`th
      action added. */
  const actRef = (message, ref) =>
    (typeof ref === 'string' && ref.startsWith('+')
      ? actNode(message, Number(ref.slice(1)))
      : byId.get(ref)) || null;
  /** Whether reply `message`'s `k`th action `a` shows done on the canvas. */
  function chatActDone(message, k, a) {
    if (a.op === 'add') return !!actNode(message, k);
    if (a.op === 'remove') return !byId.has(a.node);
    if (a.op === 'connect' || a.op === 'disconnect') {
      const from = actRef(message, a.from),
        to = actRef(message, a.to);
      const linked =
        !!from &&
        !!to &&
        edges.some((e) => e.from === from.id && e.to === to.id);
      return a.op === 'connect' ? linked : !linked;
    }
    const n = actRef(message, a.node);
    if (!n) return false;
    if (a.op === 'rename') return n.name === a.name;
    if (a.op === 'note') return (n.c.note || '') === a.text;
    if (a.op === 'voice') return n.c.voice === a.voice;
    // Done once, as the node keeps (a list's change and a ZIP happen once).
    if (a.op === 'list' || a.op === 'zip')
      return (n.c.chatActs || []).includes(`${message}:${k}`);
    // (A table's as it keeps it: its Markdown table alone.)
    if (a.op === 'write')
      return (
        (n.kind === 'doc' ? docText(n.c) : n.c.text || '') ===
        (n.kind === 'doc' && isTableDoc(n.c)
          ? writeTable(readTable(a.text))
          : a.text)
      );
    return false;
  }
  /** What node an add action `a` makes, as its node keeps it (but where it
      goes): a list's `file` (its Code node's fields) and a long note's
      `kept` come saved already. */
  function addedContent(a, { file, kept } = {}) {
    const name = a.name || '';
    // As addPlan places one.
    if (file) return fresh('code', file);
    if (a.kind === 'note' || a.kind === 'skill') {
      const about = {
        name:
          a.kind === 'skill'
            ? `${name || 'Skill'} SKILL.md`
            : `${name || 'Note'}.md`,
        mime: 'text/markdown',
      };
      return {
        type: 'doc',
        ...about,
        ...(kept || docFields(addText(a))),
        ...(a.kind === 'skill' ? { w: 320 } : {}),
      };
    }
    if (a.kind === 'calculator')
      return {
        type: 'doc',
        calc: true,
        name: name || CALC_NAME,
        ...docFields(a.text),
        w: CALC_W,
      };
    if (a.kind === 'table') {
      // As wide as its columns, each as wide as its words.
      const t = readTable(a.text);
      const L = layoutOf({ cols: fitCols(t) }, t);
      return {
        type: 'doc',
        table: true,
        name: name || TABLE_NAME,
        ...(kept || docFields(addText(a))),
        ...layoutFields(L),
        w: L.cols.reduce((x, y) => x + y, 0),
      };
    }
    if (a.kind === 'drawing')
      return {
        type: 'draw',
        name: name || autoName('draw'),
        board: uid(),
        home: canvas.id,
        h: DRAW_H,
      };
    if (a.kind === 'drive')
      return { type: 'drive', name: name || autoName('drive'), files: [] };
    return null;
  }
  /** The text a note, skill or table action `a` saves. */
  const addText = (a) =>
    a.kind === 'skill'
      ? `---\nname: ${a.name || 'Skill'}\ndescription: ${a.description}\n---\n\n${a.text}\n`
      : a.kind === 'table'
        ? writeTable(readTable(a.text))
        : a.text;
  /** Reply `message`'s actions `list` ([{ k, a }]),
      confirmed on its card: done as one step to undo, what they add beside
      node `near` (the message's answer or Prompt node), then picked and in
      view (else what they changed). Resolves to the added nodes' ids, or
      null when they couldn't be done (a toast says why). */
  async function applyChatActions(message, list, near) {
    if (!guard()) return null;
    // Saved first: a task list's, board's or calendar's file, and a note
    // too long for its node.
    const saved = new Map();
    try {
      for (const { k, a } of list) {
        if (a.op !== 'add' || actNode(message, k)) continue;
        if (PLAN_FORMATS.includes(a.kind)) {
          if (!createCode)
            throw new Error(
              'Task lists, boards and calendars can’t be made here.',
            );
          const name = a.name || planName(a.text, a.kind);
          const out = await createCode({
            kind: 'plan',
            format: a.kind,
            reason: 'new',
            name,
            text: a.text,
            note: PLAN_NOTE[a.kind],
          });
          if (out.asset?.id) keepText(out.asset.id, a.text);
          saved.set(k, {
            file: {
              format: a.kind,
              name,
              prompt: '',
              jobs: [out.job.id],
              jobId: out.job.id,
              w: a.kind === 'kanban' ? BOARD_W : NODE_W.code,
            },
          });
        } else if (
          (a.kind === 'note' || a.kind === 'skill' || a.kind === 'table') &&
          isLongText(addText(a))
        ) {
          const { name, mime, ...kept } = await keptDoc({
            name: a.name,
            mime: 'text/markdown',
            text: addText(a),
          });
          saved.set(k, { kept });
        }
      }
    } catch (e) {
      fail(e);
      return null;
    }
    const from = near && byId.get(near);
    const r = from ? rectOf(from) : null;
    const [x0, y0] = r ? [r.x + r.w + 72, r.y] : center();
    const added = [];
    // Nodes changed in place, in view when nothing's added.
    const touched = [];
    const ids = new Map();
    record(() => {
      let y = y0;
      for (const { k, a } of list) {
        if (a.op === 'add') {
          if (actNode(message, k)) continue;
          const content = addedContent(a, saved.get(k));
          if (!content) continue;
          const w =
            content.w ||
            NODE_W[content.type === 'draw' ? 'draw' : content.type] ||
            NODE_W.doc;
          const h =
            content.h ||
            EST_H[content.type === 'draw' ? 'draw' : content.type] ||
            EST_H.doc;
          // What it feeds is to its right, as a wire runs; the rest go in a
          // column beside the message.
          const fed = (a.into || [])
            .map((ref) => actRef(message, ref))
            .find(Boolean);
          const [x, yy] = fed
            ? freeSpot(fed.x - w - 72, fed.y, w, h)
            : freeSpot(x0, y, w, h);
          if (!fed) y = yy + h + 40;
          const id = uid();
          save(
            id,
            {
              ...content,
              x: snapGrid(x),
              y: snapGrid(yy),
              w,
              z: maxZ() + 1,
              chatAction: `${message}:${k}`,
            },
            { create: true },
          );
          ids.set(k, {
            id,
            kind: content.type === 'note' ? 'text' : content.type,
          });
          added.push(id);
          // Wired into what it's for.
          for (const to of (a.into || [])
            .map((ref) => actRef(message, ref))
            .filter(Boolean))
            if (canFeed({ id, kind: ids.get(k).kind, c: content }, to))
              save(
                uid(),
                { type: 'edge', from: id, to: to.id },
                { create: true },
              );
          continue;
        }
        // A node added in this same step isn't in byId yet.
        const ref = (v) =>
          typeof v === 'string' &&
          v.startsWith('+') &&
          ids.has(Number(v.slice(1)))
            ? {
                id: ids.get(Number(v.slice(1))).id,
                kind: ids.get(Number(v.slice(1))).kind,
                c: {},
              }
            : actRef(message, v);
        if (a.op === 'connect' || a.op === 'disconnect') {
          const f = ref(a.from),
            t = ref(a.to);
          if (!f || !t) continue;
          if (a.op === 'disconnect') {
            for (const e of edges)
              if (e.from === f.id && e.to === t.id)
                save(e.id, {}, { remove: true });
          } else if (
            canFeed(f, t) &&
            !reaches(t.id, f.id) &&
            !edges.some((e) => e.from === f.id && e.to === t.id)
          )
            save(
              uid(),
              { type: 'edge', from: f.id, to: t.id },
              { create: true },
            );
          continue;
        }
        const n = ref(a.node);
        if (!n || !byId.has(n.id)) continue;
        if (a.op !== 'remove') touched.push(n.id);
        if (a.op === 'rename') save(n.id, { name: a.name });
        if (a.op === 'note') save(n.id, { note: a.text || null });
        if (a.op === 'write') {
          // A table's layout made to fit what it's become (table.js).
          const tb =
            n.kind === 'doc' && isTableDoc(n.c)
              ? rewrittenTable(n.c, a.text)
              : null;
          const text = tb ? tb.text : a.text;
          if (n.kind === 'doc' && isLongText(text)) editLongDoc(n.id, text);
          else writeText(n.id, 'text', text);
          if (tb) save(n.id, tb.fields);
        }
        if (a.op === 'remove') removeNow([n.id]);
        // A voice that reads only on some models moves the node to the first, as the menu does.
        if (a.op === 'voice') pickVoice(n.id, a.voice);
      }
    });
    // A list's change (by its own agent) and a ZIP take a moment each:
    // made one at a time, each marked done on its node.
    for (const { k, a } of list) {
      if (a.op !== 'list' && a.op !== 'zip') continue;
      const n = byId.get(a.node);
      if (!n || chatActDone(message, k, a)) continue;
      try {
        if (a.op === 'list') await changeListByChat(n, a);
        else await zipByChat(n, a);
        const c = contentOf(n.id) || n.c;
        save(n.id, {
          chatActs: [...(c.chatActs || []).slice(-19), `${message}:${k}`],
        });
        touched.push(n.id);
      } catch (e) {
        toast(e.message || `${n.name} couldn’t be changed. Try again.`, {
          bad: true,
        });
      }
    }
    if (added.length || touched.length)
      showOnCanvas(added.length ? added : touched);
    return added;
  }
  /** Nodes `ids` a reply's canvas actions made or changed, picked and in
      view on the canvas once they're there . */
  function showOnCanvas(ids) {
    if (docked) setPreview(null);
    if (narrow) setPanels((p) => ({ ...p, left: false }));
    chatFocus.current = [ids].flat();
    setChatFocusAt(Date.now());
  }
  /** Task list, board or calendar `n`'s items changed as `a.change` says,
      by its own agent (server/planEdit.js, as its full view's bar asks it),
      reading every item and the documents feeding it: a new version.
      Throws what went wrong, or that nothing needed changing. */
  async function changeListByChat(n, a) {
    const asset = outputOf({ c: contentOf(n.id) || n.c });
    if (!asset || !saveDesign)
      throw new Error(`${n.name} has nothing to change yet.`);
    const kind = n.c.format;
    const text = await pageText(asset);
    const out = await api('planEdit', {
      workspaceId: canvas.workspace_id,
      canvasId: canvas.id,
      nodeId: n.id,
      kind,
      text,
      instruction: a.change,
      today: dayKey(),
      zone: hereZone(),
      docs: agentDocs(sortInputs('code', withAttached(inputsOf(n.id))).docs),
    });
    const apply = {
      tasks: applyTaskChanges,
      calendar: applyEventChanges,
      kanban: applyCardChanges,
    }[kind];
    const { plan, applied } = apply(
      readPlan(text, kind),
      Array.isArray(out?.changes) ? out.changes : [],
    );
    const said = String(out?.summary || '').trim();
    if (!applied.length)
      throw new Error(said || `Nothing in ${n.name} needed changing.`);
    const next = writePlan(plan);
    const { out: kept } = await saveOnNode({
      asset,
      text: next,
      note: `Chat: ${said || a.change}`.slice(0, 120),
      quiet: true,
    });
    if (!kept?.asset)
      throw new Error(`${n.name} couldn’t be saved. Try again.`);
    keepText(kept.asset.id, next);
  }
  /** Drive `n`'s files (or folder `a.folder`'s) zipped into `a.name`.zip,
      added to it. */
  async function zipByChat(n, a) {
    const all = driveFiles(contentOf(n.id) || n.c).filter(
      (f) => !a.folder || f.path.startsWith(a.folder + '/'),
    );
    const files = all.filter((f) => !assetById.get(f.id)?.archived);
    if (!files.length)
      throw new Error(
        `Nothing in ${n.name} can be zipped: its files are in the Trash.`,
      );
    const links = await driveSign(files.map((f) => f.id));
    const { blob, zipped } = await zipFolder(files, a.folder, {
      links,
      dateOf: (f) => assetById.get(f.id)?.created_at,
    });
    if (!zipped)
      throw new Error(
        `Nothing in ${n.name} can be zipped: its files were deleted, or they’re in the Trash.`,
      );
    const [f] = await addToDrive(n.id, [
      {
        file: new File([blob], `${a.name}.zip`, { type: 'application/zip' }),
        path: `${a.name}.zip`,
      },
    ]);
    if (!f) throw new Error(`${a.name}.zip couldn’t be added to ${n.name}.`);
  }
  /** Video edit `movieId` with `items` added after what's in it, `src`
      wired into it. */
  function appendMovie(movieId, items, src) {
    const edit = unpackEdit(contentOf(movieId)?.timeline);
    // A long edit's clips first.
    if (!edit && clipsFileOf(contentOf(movieId)?.timeline)) {
      editNow(movieId).then((e) => e && appendMovie(movieId, items, src));
      return movieId;
    }
    const [next] = addToEdit(edit || newEdit(), items);
    const linked = new Set(
      edges.filter((e) => e.to === movieId).map((e) => e.from),
    );
    const made = editFromNow(movieId)(next);
    keepTimeline(next, (timeline) =>
      record(() => {
        save(movieId, { timeline }, made);
        for (const n of src)
          if (!linked.has(n.id))
            save(
              uid(),
              { type: 'edge', from: n.id, to: movieId },
              { create: true },
            );
      }),
    );
    return movieId;
  }
  // Exports asked for by agents, the chat and the command menu, made here
  // when this tab has the canvas open (renderQueue.js).
  // (`raw`: kept as it is, a file typed by itself, as a Lottie dropped on
  // the canvas is: lottieFile.js.)
  const uploadOne = (file, { raw = false } = {}) =>
    new Promise((done) =>
      dropFiles(
        [file],
        (added) => done(added?.[0] || null),
        () => done(null),
        raw ? { raw: true } : undefined,
      ),
    );
  // What's queued for a browser on this canvas (exports, frames, layers),
  // for an open tab.
  const queuesHere = editable;
  // Every video edit on the canvas, on whichever of its pages: an export
  // asked for one on a page not shown here is made all the same (it sat
  // "queued" while the tab showed another page).
  const allMovies = [
    ...nodes.filter((n) => n.kind === 'movie'),
    ...[...elsewhere.values()].filter((n) => n.kind === 'movie'),
  ];
  const renderProgress = useRenderQueue({
    movies: allMovies,
    editable,
    // (Whose exports into Downloads are made here: video/exportAsks.js.)
    me: user?.id || null,
    version: (id) => rowsRef.current.get(id)?.version ?? 0,
    save,
    url: (id) => assetById.get(id)?.url || null,
    // What made each file (music ducks under voices: video/mix.js).
    asset: (id) => assetById.get(id) || null,
    // One made after this tab opened: a link signed for it now.
    link: fileLinkNow,
    // Its captions' words, drawn into the MP4.
    track: captions
      ? async (nodeId, file) => (await captions('load', { nodeId, file })).track
      : null,
    // A long edit's clips, from their own file.
    clips: (nodeId, file) => fetchClips(file, readClipsOf(nodeId)),
    upload: uploadOne,
    // A WebM or a GIF made of video edit `id`: a file node beside it.
    land: (id, a) => {
      const src = byId.get(id);
      if (!src || !editable) return null;
      const B = bbox([src]);
      const w = NODE_W.asset;
      const [x, y] = freeSpot(B.r + 72, B.y, w, B.b - B.y, 'right');
      const nid = uid();
      save(
        nid,
        {
          type: 'asset',
          assetId: a.id,
          name: String(a.name || 'Video')
            .replace(/\.\w{2,5}$/, '')
            .slice(0, 60),
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
        },
        { create: true },
      );
      return nid;
    },
    fileMax: FILE_MAX,
    toast,
  });
  /** A frame of video node `id` kept as picture `a`: a file node right beside
      the video, outside any section it isn't in; its id. `ratio` its shape. */
  const landFrame = (id, a, ratio = 0.5625) => {
    const src = byId.get(id);
    if (!src || !editable) return null;
    const w = NODE_W.asset,
      h = Math.round(w * Math.min(2, ratio)) + 64;
    const B = bbox([src]);
    const mx = (B.x + B.r) / 2,
      my = (B.y + B.b) / 2;
    const others = sections.filter(
      (s) => !(mx > s.x && mx < s.x + s.w && my > s.y && my < s.y + s.h),
    );
    const [x, y] = findBeside([...taken(), ...others], B, w, h, 72, GRID);
    placed.current.push({ x, y, w, h, at: Date.now() });
    const nid = uid();
    save(
      nid,
      {
        type: 'asset',
        assetId: a.id,
        name: String(a.name || 'Frame')
          .replace(/\.\w{2,5}$/, '')
          .slice(0, 60),
        x: snapGrid(x),
        y: snapGrid(y),
        w,
        z: maxZ() + 1,
      },
      { create: true },
    );
    return nid;
  };
  // Kept without a word of its own: what's kept says so, or lands in view.
  const uploadQuiet = (file) =>
    new Promise((done) =>
      dropFiles(
        [file],
        (added) => done(added?.[0] || null),
        () => done(null),
        { quiet: true },
      ),
    );
  // Frames an agent asked for (video/frameQueue.js).
  useFrameQueue({
    nodes: nodes.filter((n) => n.c?.render?.frames),
    editable: queuesHere,
    version: (id) => rowsRef.current.get(id)?.version ?? 0,
    save,
    url: (id) => assetById.get(id)?.url || null,
    asset: (id) => assetById.get(id) || null,
    track: captions
      ? async (nodeId, file) => (await captions('load', { nodeId, file })).track
      : null,
    clips: (nodeId, file) => fetchClips(file, readClipsOf(nodeId)),
    upload: uploadQuiet,
    land: landFrame,
    fileMax: FILE_MAX,
    toast,
  });
  // Videos of a Lottie, a Rive file or a page an agent or the chat asked
  // for (motionQueue.js): made here, landing beside their nodes.
  useMotionQueue({
    nodes: nodes.filter((n) => n.c?.motionAsk),
    editable: queuesHere,
    version: (id) => rowsRef.current.get(id)?.version ?? 0,
    save,
    asset: (id) => assetById.get(id) || null,
    upload: uploadQuiet,
    land: landFrame,
    fileMax: FILE_MAX,
    toast,
  });
  // Scenes an agent or the chat asked to open as layers (video/layersQueue.js).
  useLayersQueue({
    movies: nodes.filter((n) => n.kind === 'movie'),
    editable: queuesHere,
    version: (id) => rowsRef.current.get(id)?.version ?? 0,
    save,
    editNow,
    keep: keepTimeline,
    url: (id) => assetById.get(id)?.url || null,
    asset: (id) => assetById.get(id) || null,
    toast,
  });
  // Takes an agent's fix_cameras left for a browser (video/eyesQueue.js).
  const eyesWork = useEyesQueue({
    movies: nodes.filter((n) => n.kind === 'movie'),
    editable,
    eyes: eyesHost,
    toast,
  });
  /* Runs of the 3D agent asked for from the canvas (a step's Generate) or by
     an agent (MCP edit_model), or that lost their tab while they went: a tab
     of the person who asked takes one up, with the row's version so only one
     does, and works on it behind the canvas, or in the editor when that's
     open on it (model3d/agentRuns.js). One at a time here, once it's known
     what this person may do (a page just opened doesn't yet). Not on a phone,
     which hasn't the memory. */
  const runToTake =
    editable && !!model3d && !!capabilities && !phoneNow() && user?.id
      ? nodes.find(
          (n) =>
            n.c.agentRuns &&
            runToPick(runOn(n.c, user.id), user.id, Date.now(), tabGone),
        )
      : null;
  const runsMine =
    !!user?.id &&
    nodes.some((n) => n.c.agentRuns && runGoing(runOn(n.c, user.id)));
  const [runLook, setRunLook] = useState(0);
  useEffect(() => {
    if (!runsMine) return;
    const t = setInterval(() => setRunLook((k) => k + 1), RUN_RENEW);
    return () => clearInterval(t);
  }, [runsMine]);
  const runTaking = useRef(false);
  const stopRunRef = useRef(null);
  const runToTakeId = runToTake ? runOn(runToTake.c, user.id).id : null;
  useEffect(() => {
    if (!runToTakeId || runTaking.current) return;
    const open =
      !!fullRef.current &&
      (fullRef.current.node === runToTake.id ||
        nodeOf(fullRef.current.asset)?.id === runToTake.id);
    if (!open && behindRef.current.length) return;
    runTaking.current = true;
    // How long before looking at it again, when it can't be settled now.
    let later = 0;
    (async () => {
      const n = runToTake;
      const c = contentOf(n.id) || n.c;
      const r = runOn(c, user.id);
      const file = agentFileOf(n);
      const put = (next, opts) =>
        save(
          n.id,
          { agentRuns: withAgentRun(contentOf(n.id) || n.c, user.id, next) },
          { quiet: true, ...opts },
        );
      const end = (error) =>
        put({
          ...r,
          state: 'failed',
          error,
          claim: null,
          ended: new Date().toISOString(),
        });
      if (!file) {
        // (What this browser kept of the library may not have it yet.)
        if (performance.now() < RUN_LIBRARY_WAIT) return void (later = 2000);
        return void (await end('It has no 3D model to change.'));
      }
      // Theirs to spend, and nobody else's write (agentRunSig).
      const { ok } = await api('model3dRunSign', { run: r });
      if (!ok)
        return void (await end(
          'This ask couldn’t be confirmed as yours, so it didn’t run.',
        ));
      // As the row is now, not as it was before that answer came: a claim that
      // came in meanwhile (another tab, a Mac) isn't written over.
      const now = runOn(contentOf(n.id) || n.c, user.id);
      if (now?.id !== r.id || !runToPick(now, user.id, Date.now(), tabGone))
        return;
      if (
        !(await put(claimed(now, TAB), {
          expected: rowsRef.current.get(n.id)?.version ?? 0,
        }))
      )
        return;
      if (!open)
        setBehind((list) => [
          ...list,
          {
            asset: file,
            editing: true,
            node: n.id,
            fixed: !isOnNode(contentOf(n.id) || n.c, file, { jobOf, madeFrom }),
            behind: true,
            host: 'run-' + r.id,
            at: Date.now(),
          },
        ]);
    })()
      .catch((e) => {
        later = 15000;
        console.warn('Fil: a 3D agent’s run couldn’t be taken up.', e);
      })
      .finally(() =>
        setTimeout(() => {
          runTaking.current = false;
          setRunLook((k) => k + 1);
        }, later),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runToTakeId, behind.length, runLook]);
  // An editor behind the canvas whose run has gone quiet (it broke, or was
  // put down elsewhere) lets go, and a queued run says so rather than wait.
  useEffect(() => {
    for (const h of behind) {
      if (!h.node || Date.now() - (h.at || 0) < 20000) continue;
      const c = contentOf(h.node);
      const r = runOn(c, user?.id);
      const quiet =
        r?.claim?.tab === TAB &&
        Date.now() - Date.parse(r.claim.at) > RUN_STALE;
      if (r && runGoing(r) && r.claim?.tab === TAB && !quiet) continue;
      setBehind((list) => list.filter((x) => x !== h));
      if (quiet && runQueued(r))
        save(
          h.node,
          {
            agentRuns: withAgentRun(c, user.id, {
              ...r,
              state: 'failed',
              error:
                'The 3D editor behind the canvas stopped. Generate asks again.',
              claim: null,
              ended: new Date().toISOString(),
            }),
          },
          { quiet: true },
        );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runLook]);
  useEffect(() => {
    return undefined;
  }, []);
  useEffect(() => {
    return undefined;
  }, [loaded, runToTakeId, behind.length, runLook, !!capabilities, eyesWork]);
  useEffect(() => {
    return undefined;
  }, []);
  /** Asks for video edit `id` made into `format` ('mp4', 'webm' or 'gif';
      `res` its short side, as the export queue takes it), by the export
      queue: an MP4 on its node, a WebM or a GIF beside it. */
  const queueExport = (id, res, format = 'mp4') =>
    guard() &&
    byId.get(id)?.kind === 'movie' &&
    save(id, { render: renderAsk(format, 'studio', res) });
  // What the open video edit asks of the canvas (VideoEditor.jsx's host).
  const movieNode = movieOpen ? byId.get(movieOpen) : null;
  // Its edit, once its clips are here (clipsTick). Once up, the editor
  // stays up while a change from elsewhere names clips still on their way
  // (it takes them in when they come).
  const movieTimeline = movieNode ? contentOf(movieNode.id)?.timeline : null;
  const movieEdit = movieNode
    ? unpackEdit(movieTimeline) ||
      (clipsFileOf(movieTimeline) ? null : newEdit())
    : null;
  const movieUp = useRef(null);
  if (!movieNode) movieUp.current = null;
  else if (movieEdit) movieUp.current = movieNode.id;
  const editorReady = !!movieNode && movieUp.current === movieNode.id;
  // (Changed since in a newer Fil than this tab's, video/edit.js FORM: to
  // look at, with Reload.)
  const movieNewer = newerForm(movieTimeline);
  const videoHost = movieNode && {
    // Its node.
    node: movieNode.id,
    editable: editable && !movieNewer,
    newer: movieNewer,
    url: (id) => assetById.get(id)?.url || null,
    asset: (id) => assetById.get(id) || null,
    // One made after this tab opened: a link signed for it now.
    link: fileLinkNow,
    // The canvas's media, but this edit's own export.
    library: libraryOf(
      canvasFiles.filter((a) => a.id !== movieNode.c.out),
      fileNode,
      byId,
      (id) => assetById.get(id),
    ),
    // Saved from the node's version `from`, it answers 'moved' if that's no
    // longer what's there, having written nothing.
    // `clash`: whose values it went over (video/clashes.js).
    save: async (
      timeline,
      clips = timeline.clips || [],
      from = null,
      clash = null,
    ) => {
      // (Not over one changed in a newer Fil, video/edit.js FORM.)
      if (
        !editable ||
        newerForm(contentOf(movieNode.id)?.timeline) ||
        newerForm(timeline)
      )
        return true;
      const told = clash?.length
        ? {
            clash: clash.reduce(
              withReceipt,
              rowsRef.current.get(movieNode.id)?.content?.clash,
            ),
          }
        : {};
      const v = await save(
        movieNode.id,
        { timeline, ...told },
        from != null ? { expected: from, moved: true } : {},
      );
      if (v === false || v === 'moved') return v;
      // Each node it plays a file of is wired into it.
      const linked = new Set(
        edges.filter((e) => e.to === movieNode.id).map((e) => e.from),
      );
      for (const from of new Set(clips.map((c) => c.node).filter(Boolean)))
        if (byId.has(from) && !linked.has(from))
          save(
            uid(),
            { type: 'edge', from, to: movieNode.id },
            { create: true },
          );
      return v;
    },
    rename: editable
      ? (name) => {
          const t = String(name || '')
            .trim()
            .slice(0, 60);
          if (t) save(movieNode.id, { name: t });
        }
      : null,
    // Edit `edit` as a new node beside this one, opened (a copy in another
    // shape): its captions read from this one's until it has them.
    copyEdit: editable
      ? (edit, name) => {
          const { timeline } = copiedContent(
            { type: 'movie', timeline: { cap: edit.cap } },
            movieNode.id,
          );
          const made = edit.cap ? { ...edit, cap: timeline.cap } : edit;
          setMovieOpen(
            placeMovie([], [movieNode], {
              edit: made,
              link: false,
              extra: { name, w: movieNode.w },
            }),
          );
        }
      : null,
    // What its translation left to say (video/TranslateNote.jsx), until read.
    // Whether the node's newest save was this person's, or an agent's for
    // them, or nobody's named (captions made again, a translation: whoever
    // asked may well be here).
    fromMe: () => {
      const r = rowsRef.current.get(movieNode.id);
      return !r?.edited_by || r.edited_by === user.id;
    },
    // Who made the node's newest save, as its history says it (nodeHistory.js);
    // null if it was you.
    editedBy: () => {
      const r = rowsRef.current.get(movieNode.id);
      if (
        !r ||
        (r.edited_by === user.id && !r.edited_by_agent) ||
        (!r.edited_by && !r.edited_by_agent)
      )
        return null;
      return whoOf(r.edited_by, r.edited_by_agent, (id) => person(id));
    },
    // This person, who else made the node's newest save, and what its saves have
    // said they went over (video/clashes.js).
    me: user.id,
    savedBy: () => {
      const by = rowsRef.current.get(movieNode.id)?.edited_by;
      return by && by !== user.id ? by : null;
    },
    clashes: () => rowsRef.current.get(movieNode.id)?.content?.clash || null,
    personOf: (id) => whoOf(id, false, (x) => person(x)),
    translated: movieNode.c.translated || null,
    seenTranslated: editable
      ? () =>
          save(movieNode.id, {
            translated: { lang: movieNode.c.translated?.lang },
          })
      : null,
    keep: (file) =>
      new Promise((done) => {
        if (!guard()) return done(false);
        dropFiles(
          [file],
          (added) => {
            const a = added?.[0];
            if (a) save(movieNode.id, { out: a.id });
            done(!!a);
          },
          () => done(false),
        );
      }),
    fileMax: FILE_MAX,
    // The frame showing, kept as a picture beside the edit.
    keepFrame: editable
      ? async (file, ratio) => {
          if (!guard()) return false;
          const a = await uploadQuiet(file);
          return !!a && !!landFrame(movieNode.id, a, ratio);
        }
      : null,
    // A file from the computer for the edit (the Insert tab's Upload): into the
    // library as a drop on the canvas goes, `onProgress` hearing its bytes go,
    // then a file node left of the edit; the clip it makes, or null.
    upload: editable
      ? (file, onProgress) =>
          new Promise((done) =>
            dropFiles(
              [file],
              (added) =>
                done(added?.[0] ? clipFileOf(added[0], movieNode.id) : null),
              () => done(null),
              { quiet: true, onProgress },
            ),
          )
      : null,
    // Its captions (server/captions.js): priced and made (when this person
    // can generate and ElevenLabs is on), read and saved.
    captions: captions
      ? {
          can:
            editable &&
            !!capabilities?.generation &&
            !!capabilities?.providers?.elevenlabs,
          quote: (only, service) =>
            captions('quote', { nodeId: movieNode.id, only, service }),
          start: (only, quote, service, hide) =>
            captions('start', {
              nodeId: movieNode.id,
              only,
              quote,
              service,
              ...(hide ? { hide: true } : {}),
            }),
          status: (job) => captions('status', { nodeId: movieNode.id, job }),
          load: (file) => captions('load', { nodeId: movieNode.id, file }),
          save: (track) => captions('save', { nodeId: movieNode.id, track }),
        }
      : null,
    // Studio Sound on a clip's file (server/cleanVoice.js, Cleanvoice):
    // priced, started (its button with the price was the confirmation) and
    // followed until its clean sound is in the library.
    clean: cleanVoice
      ? {
          can:
            editable &&
            !!capabilities?.generation &&
            !!capabilities?.providers?.cleanvoice,
          quote: (fileId, opts) => cleanVoice('quote', { fileId, opts }),
          start: (fileId, opts, quote) =>
            guard()
              ? cleanVoice('start', { fileId, opts, quote })
              : Promise.reject(new Error('Editor access is required.')),
          status: (job) => cleanVoice('status', { job }),
        }
      : null,
    // Finer edges on a person cut out of a clip (server/matte.js, VEED):
    // priced, the stretch it plays sent, started (its button with the
    // price was the confirmation) and followed; its mask read by a link.
    matte: matte
      ? {
          can:
            editable &&
            !!capabilities?.generation &&
            !!capabilities?.providers?.fal,
          quote: (clip) => matte('quote', { nodeId: movieNode.id, clip }),
          check: () => matte.check(),
          upload: (asset, blob, o) =>
            guard()
              ? matte.upload(asset, blob, o)
              : Promise.reject(new Error('Editor access is required.')),
          start: (clip, quote, upload, frames) =>
            guard()
              ? matte('start', {
                  nodeId: movieNode.id,
                  clip,
                  quote,
                  upload,
                  frames,
                })
              : Promise.reject(new Error('Editor access is required.')),
          status: (job) => matte('status', { job }),
          link: (asset, file) =>
            matte('link', { nodeId: movieNode.id, asset, file }),
        }
      : null,
    // A long edit's clips, in their own file (server/videoEdits.js).
    clips: videoEdits
      ? {
          load: readClipsOf(movieNode.id),
          save: (clips) => videoEdits('save', { clips }),
        }
      : null,
    // Where its files' sound is quiet, as the editor measured it, kept for
    // agents removing pauses (server/videoEdits.js).
    quiet:
      videoEdits && editable ? (files) => videoEdits('quiet', { files }) : null,
    // Agents' changes kept for an undo (server/mcpTools.js undoKept), and
    // the edit as one found it, to put back (server/videoEdits.js).
    agentUndo: () => rowsRef.current.get(movieNode.id)?.content?.undo || null,
    readUndo:
      videoEdits && editable
        ? (file) =>
            videoEdits('undo', { nodeId: movieNode.id, file }).then(
              (r) => r.timeline,
            )
        : null,
    reveal: (nodeId) => {
      setMovieOpen(null);
      showItem(nodeId);
    },
    // A scene's file from the library (ClipMedia.jsx's Replace): pictures
    // or videos (or only `kinds`), beside the inspector; `done` gets it as a
    // clip takes it, or as its library row when it's `bare` (a picture an
    // HTML scene's slot shows, SceneSection.jsx).
    pickMedia: editable
      ? ({ kind, kinds = ['image', 'video'], label, anchor, bare, done }) => {
          const beside = () => {
            const r = anchor.getBoundingClientRect();
            const left =
              anchor.closest('.dz-right')?.getBoundingClientRect().left ??
              r.left;
            return {
              left: left - 8,
              right: left - 8,
              top: r.top - 8,
              bottom: r.top - 8,
              width: 0,
              height: 0,
            };
          };
          const at = {
            get isConnected() {
              return anchor.isConnected;
            },
            getBoundingClientRect: beside,
          };
          setOwnPick({
            rect: beside(),
            anchor: at,
            label,
            kind,
            kinds,
            align: 'right',
            done: (a) => done(bare ? a : clipFileOf(a, movieNode.id)),
          });
        }
      : null,
    // New pictures and videos for its scenes (ClipMedia.jsx's Generate),
    // and pictures turned into motion design (a Code node making a scene
    // in HTML, motionAsk.js): each a run on the canvas, its node wired into
    // this edit and marked with the clip it's for (`into`), which takes its
    // file when it's made (the editor follows it, or the canvas once the
    // editor's closed). Its button, with its price, was the confirmation.
    make: (() => {
      if (!editable) return null;
      const of = (k) =>
        makersFor(k).filter((m) => !unavailable(m, capabilities));
      const image = of('image'),
        video = of('video'),
        code = of('code').filter((m) => m.format?.includes('motion'));
      if (!image.length && !video.length && !code.length) return null;
      return {
        image: image.length ? { models: image } : null,
        video: video.length ? { models: video } : null,
        motion: code.length ? { models: code } : null,
        whyNot: (model, cost) => unavailable(model, capabilities) || blocked(),
        run: async ({
          clip,
          near,
          kind,
          model,
          settings,
          references,
          prompt,
          words,
          cost,
          from,
          name,
        }) => {
          if (!guard()) return null;
          const movieId = movieNode.id;
          const id = uid();
          const word =
            kind === 'motion'
              ? 'motion design'
              : kind === 'video'
                ? 'video'
                : 'picture';
          // Motion design is a Code node's run.
          const medium = kind === 'motion' ? 'code' : kind;
          await generate({
            id,
            medium,
            model: model.id,
            prompt,
            ...settings,
            references,
            maxCents: cost,
            ask: {
              title: kind === 'motion' ? 'Motion design' : `A new ${word}`,
              detail: `${model.name} makes ${kind === 'motion' ? '' : 'a '}${word} for ${name.replace(/ · (picture|video|motion)$/, '')}. It goes in the clip’s place when it’s done, and shows on the canvas wired into this video edit.`,
              confirm: `Make ${word}`,
            },
            onStart: () =>
              record(() => {
                // Beside the picture it starts from, else under the
                // clip's node, else left of the edit.
                const src = from && byId.get(from);
                const own = near && byId.get(near);
                const movie = byId.get(movieId);
                const w = NODE_W[medium],
                  h = EST_H[medium];
                const at = src
                  ? freeSpot(bbox([src]).r + 72, bbox([src]).y, w, h, 'right')
                  : own
                    ? freeSpot(own.x, bbox([own]).b + 48, w, h, 'down')
                    : freeSpot(
                        (movie?.x ?? 0) - w - 72,
                        movie?.y ?? 0,
                        w,
                        h,
                        'down',
                      );
                const made = placeNode(
                  medium,
                  at,
                  src ? [src] : [],
                  {
                    name: name.slice(0, 60),
                    prompt: words,
                    model: model.id,
                    ...settings,
                    arSet: true,
                    jobId: id,
                    jobs: [id],
                    runs: 1,
                    into: { movie: movieId, clip, by: user.id },
                  },
                  { quiet: true },
                );
                if (made)
                  save(
                    uid(),
                    { type: 'edge', from: made.id, to: movieId },
                    { create: true },
                  );
              }),
          });
          return id;
        },
      };
    })(),
    // Those runs for this edit's clips, as they go.
    making: nodes
      .filter((n) => n.c.into?.movie === movieNode.id)
      .map((n) => {
        const j = jobById.get(n.c.jobId);
        const a =
          n.kind === 'asset' ? assetById.get(n.c.assetId) || null : outputOf(n);
        return {
          node: n.id,
          job: n.c.jobId || null,
          name: n.name || '',
          clip: n.c.into.clip,
          kind: n.kind,
          mine: n.c.into.by === user.id,
          look: n.c.rec?.look || null,
          model: info.get(n.id)?.model?.name || 'The model',
          status: j?.status || 'submitting',
          error: j?.error || '',
          // (Motion design's: its page.)
          asset:
            a &&
            (a.kind === 'image' ||
              a.kind === 'video' ||
              (n.kind === 'code' && isPageFile(a)))
              ? a
              : null,
          // (A recording's clean file: its take, with the clean sound on it.)
          take:
            n.kind === 'asset' && a
              ? takeAsClip(n.c, a.id, assetById.get(n.c.rec?.raw))
              : null,
        };
      }),
    placed: (nodeId) =>
      editable && byId.has(nodeId) && save(nodeId, { into: null }),
    // The teleprompter script a clip's take was read from, if it's known.
    scriptOfClip: (c) =>
      scriptOfTake(
        c.node && contentOf(c.node),
        contentOf,
        (id) => contentOf(id)?.text,
      ),
    // What a clip's clean sound lost: its recording's node has lost the same.
    lostLanded: (raw, clean, got) => lostOnNodes(raw, clean, got),
    // A camera take's eye contact by NVIDIA (video/EyeContactSection.jsx,
    // server/eyeContact.js), in alpha: its video lands beside the take.
    eyes: eyesHost,
    // An agent fixing its cameras (server/cameraFix.js): how it's going.
    camFix: contentOf(movieNode.id)?.camFix || null,
    // Its agent (video/AgentTab.jsx): the canvas's chat, in a chat of this
    // edit's own (`agentChat` on the node), sent with the editor's view
    // (server/videoAgent.js); a reply's changes are made in the editor and
    // marked here (`fromChat`), as the chat's card marks them.
    agent: {
      node: movieNode.id,
      chat: movieNode.c.agentChat || null,
      applied: movieNode.c.fromChat || [],
      user,
      nameOf,
      // The most a reply holds, working with Fil's tools as every agent does.
      price: capabilities?.chatToolCost || capabilities?.chatCost || 0,
      // The workspace's runs (each reply's shares its id), for what its
      // task has spent.
      jobs: jobById,
      why:
        capabilities && !capabilities.providers?.anthropic
          ? needsKey('anthropic', 'The agent')
          : '',
      blocked,
      keep: (chatId) => editable && save(movieNode.id, { agentChat: chatId }),
      // Its workspace, for the skills in its box's + (composerBits.jsx).
      workspaceId: canvas.workspace_id,
      send: (body) =>
        api('chat', {
          ...body,
          workspaceId: canvas.workspace_id,
          canvasId: canvas.id,
          uploads: [],
          mentions: [],
          tz: hereZone(),
        }),
      retry: (messageId) =>
        api('chatRetry', { workspaceId: canvas.workspace_id, messageId }),
      made: (message) => {
        if (!editable) return;
        save(movieNode.id, {
          fromChat: [
            ...(contentOf(movieNode.id)?.fromChat || []).slice(-19),
            message,
          ],
        });
        markChatVideo(message, movieNode.id);
      },
      exportNow: (format) =>
        queueExport(movieNode.id, undefined, format || 'mp4'),
      item: (ref) => {
        const n = ref.node && byId.get(ref.node);
        if (n) return videoItemOf(n, info.get(n.id));
        const a = ref.file && assetById.get(ref.file);
        return a ? mediaItem({ kind: 'asset', name: a.name, c: {} }, a) : null;
      },
      items: (ids) =>
        ids
          .map((id) => byId.get(id))
          .filter(Boolean)
          .map((n) => videoItemOf(n, info.get(n.id)))
          .filter(Boolean),
      // The nodes a reply names, as the chat shows them; opened on the canvas.
      link: (href, label, key) => {
        const to = /^node:([0-9a-f-]{36})$/i.exec(href)?.[1];
        return to && byId.has(to) ? (
          <NodeLink
            key={key}
            n={byId.get(to)}
            i={info.get(to)}
            label={label}
            onOpen={(id) => videoHost.reveal(id)}
          />
        ) : null;
      },
      openChat: (chatId) => {
        setMovieOpen(null);
        chatBridge.current.collapse(chatId);
      },
    },
  };
  /** The 3D editor's agent (model3d/Model3dAgent.jsx): the canvas's chat,
      in a chat of the model's node's own (`agentChat` on it), sent with the
      editor's scene and views (server/model3dChat.js), with files and
      mentioned nodes as the canvas's chat sends them. */
  function model3dAgentFor(asset, page = null, host = null) {
    // (`fixed`: a step of the agent, working from the file wired into it.)
    const n =
      host?.fixed && byId.get(page)
        ? byId.get(page)
        : asset && (page ? nodeOfPage(asset, page) : nodeOf(asset));
    if (!n) return null;
    const on = contentOf(n.id) || n.c;
    const key = host?.key;
    return {
      node: n.id,
      chat: on.agentChat || null,
      // What this person's asked of it, and what's in its file already
      // (model3d/agentRuns.js), kept on the node; claims and renewals only
      // if nothing else has changed it meanwhile.
      run: runOn(on, user?.id),
      made: on.agentMade || null,
      putRun: (run, { guard: only = false, renew = false } = {}) =>
        editable
          ? save(
              n.id,
              { agentRuns: withAgentRun(contentOf(n.id) || n.c, user.id, run) },
              {
                quiet: true,
                ...(only || renew
                  ? { expected: rowsRef.current.get(n.id)?.version ?? 0 }
                  : {}),
              },
            )
          : false,
      noteMade: (ids) =>
        editable &&
        save(
          n.id,
          { agentMade: withMade((contentOf(n.id) || n.c).agentMade, ids) },
          { quiet: true },
        ),
      behind: !!host?.behind,
      onWork: key
        ? (on) =>
            on
              ? agentWork.current.set(key, true)
              : agentWork.current.delete(key)
        : null,
      // Over: a host behind the canvas says so and goes.
      ended: (out) => {
        if (!behindRef.current.some((h) => h.host === key)) return;
        setBehind((list) => list.filter((h) => h.host !== key));
        agentWork.current.delete(key);
        if (out) tellAgentDone(n.id, out);
      },
      user,
      nameOf,
      // The most a reply holds, working with Fil's tools as every agent does.
      price: capabilities?.chatToolCost || capabilities?.chatCost || 0,
      // The most a reply holds on each Claude it may pick, and the
      // workspace's runs (each reply's shares its id), for what it cost.
      prices: capabilities?.agentCost || null,
      jobs: jobById,
      why:
        capabilities && !capabilities.providers?.anthropic
          ? needsKey('anthropic', 'The agent')
          : '',
      blocked,
      keep: (chatId) => editable && save(n.id, { agentChat: chatId }),
      // Its workspace, for the skills in its box's + (composerBits.jsx).
      workspaceId: canvas.workspace_id,
      send: (body) =>
        api('chat', {
          ...body,
          workspaceId: canvas.workspace_id,
          canvasId: canvas.id,
          tz: hereZone(),
        }),
      retry: (messageId) =>
        api('chatRetry', { workspaceId: canvas.workspace_id, messageId }),
      // Sonnet's ideas of what to ask, from the model as it is (free).
      ideas: (body) =>
        api('model3dIdeas', {
          ...body,
          workspaceId: canvas.workspace_id,
          canvasId: canvas.id,
        }),
      upload: (files) =>
        new Promise((done) =>
          dropFiles(
            files,
            (added) => done(added || []),
            () => done([]),
          ),
        ),
      file: (id) => assetById.get(id) || null,
      // Nodes to mention (all but the model's own), with their pictures.
      mentionItems: (chosen = []) => [
        {
          h:
            nodes.length > 1
              ? 'Mention a node'
              : 'No other nodes on this canvas yet',
        },
        ...nodes
          .filter((x) => x.id !== n.id)
          .slice(0, 60)
          .map((x) => ({
            v: x.id,
            label: x.name,
            icon: <NodePic n={x} i={info.get(x.id)} className="lv-menu-pic" />,
            color: NCOL[x.kind],
            on: chosen.includes(x.id),
          })),
      ],
      nodeName: (id) => byId.get(id)?.name || '',
      // The nodes a reply names, as the chat shows them.
      link: (href, label, key) => {
        const to = /^node:([0-9a-f-]{36})$/i.exec(href)?.[1];
        return to && byId.has(to) ? (
          <NodeLink
            key={key}
            n={byId.get(to)}
            i={info.get(to)}
            label={label}
            onOpen={(id) => (
              setFull(null),
              select([id]),
              fit(true, [byId.get(id)])
            )}
          />
        ) : null;
      },
      openChat: (chatId) => {
        setFull(null);
        chatBridge.current.collapse(chatId);
      },
    };
  }
  /** What a request that went on out of sight came to, said as a finished
      run is: on its node (its tile's tag), and in a toast with the way to
      it. */
  function tellAgentDone(id, out) {
    const name = byId.get(id)?.name || 'The model';
    const words =
      out.state === 'failed'
        ? `${name}: the agent couldn’t finish.`
        : out.state === 'stopped'
          ? `${name}: the agent stopped.`
          : out.offers?.length
            ? `${name}: the agent is done, and a paid run waits for your yes.`
            : `${name}: the agent is done.`;
    toast(words, {
      quiet: out.state === 'done',
      bad: out.state === 'failed',
      action: { label: 'Open', run: () => openAgentNode(id) },
    });
  }
  /** Node `id`'s model opened in its 3D editor, on the agent's thread (the
      one going on behind the canvas, if it is). */
  function openAgentNode(id) {
    const n = byId.get(id);
    const here = behindRef.current.find((h) => h.node === id);
    if (here)
      return setFull({
        asset: here.asset,
        editing: true,
        node: id,
        fixed: here.fixed,
      });
    const a = n && agentFileOf(n);
    if (a && guard())
      setFull({
        asset: a,
        editing: true,
        node: id,
        fixed: !isOnNode(contentOf(id) || n.c, a, { jobOf, madeFrom }),
      });
  }
  /** The model a run on node `n` changes: its own, else what's wired in. */
  const agentFileOf = (n) =>
    outputOf(n) ||
    (n.c.assetId && assetById.get(n.c.assetId)) ||
    info.get(n.id)?.models?.[0] ||
    null;
  /** Generate on a step of the 3D agent: what it's to do, kept on the node
      for a tab of this person's to work on (below), within its price. The
      button's price is the ask. */
  function askAgentStep(id, i) {
    const n = byId.get(id);
    const words = String(i.prompt || '').trim();
    if (!words) {
      setFocusId(id);
      select([id]);
      return toast('Write what should change, or connect a Prompt node.', {
        bad: true,
      });
    }
    if (!agentFileOf(n))
      return toast('Connect one 3D model for the agent to change.', {
        bad: true,
      });
    const refs = inputsOf(id)
      .filter(
        (x) =>
          x &&
          (x.kind === 'image' ||
            (x.kind === 'asset' &&
              assetById.get(x.c.assetId)?.kind === 'image')),
      )
      .map((x) => x.id)
      .slice(0, i.model.images);
    // (Who pays is what's picked now: where it ends up made, nobody's there to pick.)
    const asked = {
      id: uid(),
      how: 'step',
      by: user.id,
      at: new Date().toISOString(),
      words: words.slice(0, 4000),
      refs,
      most: creditsFor(i.model, {}),
      steps: RUN_STEPS,
      model: AGENT_REPLY_MODEL,
      effort: 'medium',
      state: 'asked',
    };
    // (Signed for this person: what's on the node is theirs to spend.)
    api('model3dRunSign', {
      run: asked,
      sign: true,
      canvas: canvas.id,
      node: id,
    })
      .then(({ sig }) => {
        save(id, {
          agentRuns: withAgentRun(contentOf(id) || n.c, user.id, {
            ...asked,
            sig,
          }),
        });
      })
      .catch((e) =>
        toast(e.message || 'The agent couldn’t be asked.', { bad: true }),
      );
  }
  /** A run that waited too long for a tab, asked again from where it got to
      (within what it has left). */
  function carryAgentRun(id) {
    const c = contentOf(id) || byId.get(id)?.c;
    const r = runOn(c, user?.id);
    if (!r || !runGoing(r) || !guard()) return;
    const next = {
      ...r,
      at: new Date().toISOString(),
      claim: null,
      state: 'asked',
      stop: false,
    };
    api('model3dRunSign', {
      run: next,
      sign: true,
      canvas: canvas.id,
      node: id,
    })
      .then(({ sig }) =>
        save(id, {
          agentRuns: withAgentRun(contentOf(id) || c, user.id, {
            ...next,
            sig,
          }),
        }),
      )
      .catch((e) =>
        toast(e.message || 'The agent couldn’t be asked.', { bad: true }),
      );
  }
  stopRunRef.current = stopAgentRun;
  /** Stop, on a tile: the tab on it stops after the step under way; with
      nobody on it, it stops here. */
  function stopAgentRun(id) {
    const c = contentOf(id) || byId.get(id)?.c;
    const r = runOn(c, user?.id);
    if (!r || !runGoing(r) || !guard()) return;
    const live = claimLive(r, Date.now(), tabGone);
    save(
      id,
      {
        agentRuns: withAgentRun(
          c,
          user.id,
          live
            ? { ...r, stop: true }
            : {
                ...r,
                state: 'stopped',
                stop: true,
                claim: null,
                ended: new Date().toISOString(),
              },
        ),
      },
      { quiet: true },
    );
  }
  /** The Slides editor's agent (deck/DeckAgent.jsx) for deck `asset`: as
      the 3D editor's, the canvas's chat asked from inside the editor, its
      thread kept on the deck's node; `put` sends the deck and its slides'
      pictures into a message's folder, and `ideas` asks Sonnet what to ask
      (free). */
  function deckAgentFor(asset) {
    const n = asset && nodeOf(asset);
    if (!n) return null;
    const base = model3dAgentFor(asset);
    return {
      ...base,
      put: (blob, name, folder) => model3d.send(blob, name, folder),
      ideas: (body) =>
        api('deckIdeas', {
          ...body,
          workspaceId: canvas.workspace_id,
          canvasId: canvas.id,
        }),
    };
  }
  /** What a slide's Generate makes (deck/GeneratePop.jsx): a picture, a
      video, a page or a 3D model for deck `asset`, run beside its node on
      the canvas, as Design's Regenerate is; the editor puts the result on
      the slide once `status` has it. Null where nothing can run. */
  function deckMakers() {
    const kinds = {};
    for (const kind of ['image', 'video', 'code', '3d']) {
      const models = makersFor(kind).filter(
        (m) => !unavailable(m, capabilities),
      );
      if (models.length) kinds[kind] = models;
    }
    if (!Object.keys(kinds).length) return null;
    return {
      kinds,
      // The most it costs, as the server quotes it (deckMake.js).
      costOf: (kind, model, o) => makeCost(kind, model, o),
      whyNot: (model, cost) => unavailable(model, capabilities) || blocked(),
      run: async ({
        asset,
        kind,
        model,
        prompt,
        ref,
        fromPicture,
        w,
        h,
        name,
      }) => {
        if (!guard()) return null;
        const deckNode = nodeOf(asset);
        const id = uid();
        const run = makeRun(kind, model, { w, h, ref, fromPicture, prompt });
        const {
          medium,
          model: _m,
          prompt: asked,
          references,
          fresh,
          planned,
          ...settings
        } = run;
        const noun = MAKE_NOUN[kind];
        await generate({
          ...run,
          id,
          // The price on its button is the confirmation: it asks again only
          // when the quote comes back higher.
          maxCents: makeCost(kind, model, { w, h, ref, fromPicture, prompt }),
          ask: {
            title: `A new ${noun}`,
            detail: `${model.name} makes a ${noun} for ${deckNode?.c.name || 'these slides'}${references.length ? ', starting from the picture there now' : ''}. It goes on the slide when it’s done, and shows on the canvas beside the slides.`,
            confirm: `Make ${noun}`,
          },
          onStart: () =>
            record(() => {
              const anchor = deckNode && byId.get(deckNode.id);
              const at = anchor
                ? freeSpot(
                    bbox([anchor]).r + 72,
                    bbox([anchor]).y,
                    NODE_W[kind],
                    EST_H[kind],
                    'right',
                  )
                : undefined;
              // The node keeps what the run was: its model and settings.
              placeNode(
                kind,
                at,
                [],
                {
                  name,
                  prompt,
                  model: model.id,
                  ...settings,
                  ...(kind === 'code' ? { format: CODE_FORMAT } : {}),
                  ...(kind === 'image' || kind === 'video'
                    ? { arSet: true }
                    : {}),
                  jobId: id,
                  jobs: [id],
                  runs: 1,
                },
                { quiet: true },
              );
            }),
        });
        return id;
      },
      // A run's state and, once made, its file (never a 3D run's picture
      // made on the way).
      status: (jobId, kind) => {
        const j = jobById.get(jobId);
        const out =
          assets.find(
            (a) =>
              a.storage_path === `${workspaceId}/${jobId}/output-0` &&
              a.kind === kind,
          ) ||
          (kind === 'image'
            ? assets.find(
                (a) =>
                  a.storage_path.split('/')[1] === jobId && a.kind === 'image',
              )
            : null);
        return {
          status: j?.status || 'submitting',
          error: j?.error || '',
          asset: out || null,
        };
      },
    };
  }
  /** Library file `a` as a video edit's clip takes it: from its node on
      the canvas, else from a new file node left of edit `movieId` (which
      the edit's save wires in). */
  function clipFileOf(a, movieId) {
    const len = a.duration_ms > 0 ? a.duration_ms / 1000 : undefined;
    const on = fileNode.get(a.id);
    if (on && on !== movieId && byId.has(on))
      return {
        kind: a.kind,
        asset: a.id,
        node: on,
        name: byId.get(on).name || a.name,
        len,
      };
    const movie = byId.get(movieId);
    const [x, y] = freeSpot(
      (movie?.x ?? 0) - NODE_W.asset - 72,
      movie?.y ?? 0,
      NODE_W.asset,
      EST_H.asset,
      'down',
    );
    const id = uid();
    record(() =>
      save(
        id,
        {
          type: 'asset',
          assetId: a.id,
          name: (a.name || 'File').slice(0, 60),
          x: snapGrid(x),
          y: snapGrid(y),
          w: NODE_W.asset,
          z: maxZ() + 1,
        },
        { create: true },
      ),
    );
    return { kind: a.kind, asset: a.id, node: id, name: a.name, len };
  }
  // A picture or video made for a video edit's clip goes in its place once
  // it's made: here, while that edit isn't open (its editor follows its own).
  const intoBusy = useRef(new Set());
  useEffect(() => {
    if (!editable) return;
    for (const n of nodes) {
      const into = n.c.into;
      if (
        !into?.movie ||
        into.by !== user.id ||
        into.movie === movieOpen ||
        n.kind === 'asset' ||
        intoBusy.current.has(n.id)
      )
        continue;
      const failed = [
        'failed',
        'canceled',
        'cancelled',
        'nsfw',
        'unknown',
      ].includes(jobById.get(n.c.jobId)?.status);
      const a = !failed && outputOf(n);
      // Motion design's page plays as a scene.
      const page = n.kind === 'code' && isPageFile(a);
      if (!failed && !(a && (a.kind === 'image' || a.kind === 'video' || page)))
        continue;
      intoBusy.current.add(n.id);
      const movie = byId.get(into.movie);
      (async () => {
        if (!movie) return;
        if (failed)
          return toast(
            `${n.name} couldn’t be made, so “${movie.name}” keeps what it had.`,
            { bad: true },
          );
        const edit = await editNow(movie.id);
        const from = editFromNow(movie.id);
        const c = edit && clipOf(edit, into.clip);
        if (!c) return;
        const name =
          c.name || byId.get(c.node)?.name || assetById.get(c.asset)?.name;
        // A scene's length, as its page says.
        const len = page
          ? await fetch(a.url)
              .then((r) => r.text())
              .then(sceneDuration, () => c.dur)
          : a.duration_ms > 0
            ? a.duration_ms / 1000
            : undefined;
        const next = tidyLanes(
          replaceMedia(
            edit,
            c.id,
            page
              ? { kind: 'video', html: {}, asset: a.id, node: n.id, name, len }
              : { kind: a.kind, asset: a.id, node: n.id, name, len },
          ),
        );
        const made = from(next);
        keepTimeline(next, (timeline) =>
          record(() => save(movie.id, { timeline }, made)),
        );
        toast(
          `The new ${page ? 'motion design' : a.kind === 'video' ? 'video' : 'picture'} is in ${name ? `${name}, in ` : ''}“${movie.name}”.`,
          { quiet: true },
        );
      })().finally(() => save(n.id, { into: null }));
    }
  }, [nodes, jobs, assets, movieOpen, editable]);
  function fromSelection(kind) {
    const sources = sels
      .map((x) => byId.get(x))
      .filter((x) => x && canFeed(x, { id: '_', kind }));
    if (!sources.length)
      return toast('Select prompts, documents or images to generate from.', {
        quiet: true,
      });
    generateInto(kind, sources);
  }
  const runnable = nodes.filter(
    (n) =>
      GEN.includes(n.kind) &&
      info.get(n.id)?.status === 'idle' &&
      info.get(n.id)?.prompt &&
      !info.get(n.id)?.issue,
  );
  function runAll(anchor, list) {
    const todo = (
      list
        ? list.filter(
            (n) => info.get(n.id)?.status !== 'gen' && !info.get(n.id)?.issue,
          )
        : runnable
    ).filter((n) => true);
    if (!todo.length)
      return toast(
        list
          ? 'These nodes are already generating or need attention.'
          : 'Every generation node already has an output.',
        { quiet: true },
      );
    const total = todo.reduce(
      (t, n) => t + creditsFor(info.get(n.id)?.model, info.get(n.id)?.settings),
      0,
    );
    openMenu(
      anchor,
      [
        {
          h: list
            ? `Generate ${todo.length} selected ${todo.length === 1 ? 'node' : 'nodes'}`
            : `Generate ${todo.length} ${todo.length === 1 ? 'node' : 'nodes'} without an output`,
        },
        {
          v: 'go',
          label: `Run ${todo.length} ${todo.length === 1 ? 'generation' : 'generations'}`,
          sub: `About ${money(total)}`,
          icon: 'play',
          disabled: false,
        },
      ],
      () => todo.forEach((n) => run(n.id)),
    );
  }
  function setModel(id, modelId) {
    // As one undoable step.
    return record(() => switchModel(id, modelId));
  }
  /** Node `id`'s failed run tried again on `modelId`, the closest model its
      failure offers (RunFailure.jsx): the node moves to it as one step to
      undo, keeping the prompt, references and settings it takes, and runs
      at the price its Try with button showed, without a review again. */
  function retryOn(id, modelId) {
    const n = byId.get(id),
      i = info.get(id);
    if (!n || !i || i.status === 'gen' || inFlight.current.has(id)) return;
    const m = modelsFor(n.kind).find((x) => x.id === modelId);
    if (!m) return;
    const why = unavailable(m, capabilities);
    if (why) return toast(why, { bad: true });
    record(() => switchModel(id, m.id, i.settings));
    const c = contentOf(id) || n.c;
    if (c.model !== m.id) return;
    const plan = planFor(n.kind, c, inputsOf(id));
    const short = blocked();
    if (short) return toast(short, { bad: true });
    submit(id, n.kind, plan, c);
  }
  function switchModel(id, modelId, carry = {}) {
    const n = byId.get(id);
    if (!n || !guard()) return;
    // Image, video, audio, 3D and code nodes can switch medium by picking
    // another medium's model.
    const kind = SWITCH.includes(n.kind)
      ? SWITCH.find((k) => modelsFor(k).some((x) => x.id === modelId)) || n.kind
      : n.kind;
    const m = modelFor(kind, modelId);
    if (kind !== n.kind && info.get(id)?.status === 'gen')
      return toast('Wait for this run to finish before switching medium.', {
        bad: true,
      });
    // A node made from a reference that changes medium: its + makes that
    // medium next time.
    if (kind !== n.kind)
      rememberFrom(
        edges
          .filter((e) => e.to === id)
          .map((e) => byId.get(e.from))
          .find((x) => x?.kind === 'asset'),
        kind,
      );
    // Remember the model picked, and the one a node leaves for another.
    rememberModels([
      ...(kind !== n.kind ? [[n.kind, info.get(id)?.model]] : []),
      [kind, m],
    ]);
    // Keep settings the new model supports; take its defaults otherwise.
    if (kind === n.kind)
      return save(id, {
        model: m.id,
        ...settingsFor(m, { ...prefs[m.id], ...n.c, ...carry }),
      });
    // Earlier outputs stay in the gallery; an uploaded 3D model doesn't.
    save(id, {
      type: kind,
      model: m.id,
      ...settingsFor(m, { ...prefs[m.id], ...n.c }),
      ...(n.kind === '3d' ? { assetId: null } : {}),
      w: Math.max(n.c.w || NODE_W[kind], MIN_W[kind]),
      ...(new RegExp(`^${KLABEL[n.kind]} \\d+$`).test(n.name)
        ? { name: autoName(kind) }
        : {}),
    });
  }
  /** Whether node `n` can switch kind: a prompt that feeds nothing yet, or
      a generation node of its own (not a rig or animation, or a page or
      site part already made). */
  const switchable = (n) =>
    !!n &&
    (n.kind === 'text'
      ? !edges.some((e) => e.from === n.id)
      : SWITCH.includes(n.kind) &&
        !info.get(n.id)?.model?.post &&
        !(n.kind === 'code' && info.get(n.id)?.status === 'done'));
  /** Node `id` turned into a `kind` node ('text' for a prompt), from the
      switch above it or the kind Claude suggests for its words, as one step
      to undo. Its words come along, a Code node's `format` too; a prompt
      plans (Auto), and a generation node takes the model it had of that
      kind, else the one last used for it. Links that no longer fit go. */
  function switchKind(id, kind, { format } = {}) {
    const n = byId.get(id);
    if (!n || !guard() || !(kind === 'text' || SWITCH.includes(kind))) return;
    if (
      n.kind === kind &&
      (kind !== 'code' || !format || format === n.c.format)
    )
      return;
    if (info.get(id)?.status === 'gen')
      return toast('Wait for this run to finish before switching it.', {
        bad: true,
      });
    const words = (n.kind === 'text' ? n.c.text : n.c.prompt) || '';
    const named = new RegExp(`^${KLABEL[n.kind]}( \\d+)?$`).test(n.name);
    let fields;
    if (kind === 'text')
      fields = { type: 'note', text: words, medium: 'auto', w: NODE_W.text };
    else {
      const had = modelsFor(kind).find(
        (x) => x.id === n.c.model && !unavailable(x, capabilities),
      );
      const {
        type,
        name: _n,
        w: _w,
        z: _z,
        text: _t,
        prompt: _p,
        ...start
      } = had
        ? {
            type: kind,
            model: had.id,
            ...settingsFor(had, {
              ...prefs[had.id],
              ...n.c,
              ...(format ? { format } : {}),
            }),
          }
        : fresh(kind, format ? { format } : {}, words);
      fields = {
        ...start,
        type,
        prompt: words,
        w: Math.max(
          n.kind === 'text' ? NODE_W[kind] : n.c.w || NODE_W[kind],
          MIN_W[kind],
        ),
      };
    }
    const to = { ...n, kind, c: { ...n.c, ...fields } };
    record(() => {
      save(id, {
        ...fields,
        ...(named ? { name: autoName(kind) } : {}),
        ...(n.kind === '3d' ? { assetId: null } : {}),
      });
      for (const e of edges)
        if (
          (e.to === id && !canFeed(byId.get(e.from), to)) ||
          (e.from === id && !canFeed(to, byId.get(e.to)))
        )
          save(e.id, {}, { remove: true });
    });
    setSuggests((s) => (s[id] ? { ...s, [id]: null } : s));
    // Its words, ready to go on with.
    setFocusId(id);
  }
  // What Claude suggests each node becomes as its prompt is written
  // (server/kindSuggest.js): { kind, format, label, text } by node id. Asked
  // a moment after typing stops, once there are a few words, at most every
  // SUGGEST_GAP, and again only when the words changed enough; it shares
  // the helper allowance with planning, so it stays quiet when that's spent.
  const [suggests, setSuggests] = useState({});
  const suggesting = useRef({ timer: 0, last: 0, asked: new Map(), quiet: 0 });
  // The node picked alone, when it can switch kind: the toolbar's kinds
  // this server makes while it's new (no runs yet; a prompt, nothing it
  // feeds), the rest in its "…", and the kind Claude suggests for its
  // words while that's another.
  const switcher = useMemo(() => {
    const n = editable && sels.length === 1 ? byId.get(sels[0]) : null;
    if (!switchable(n)) return null;
    const i = info.get(n.id);
    if (i?.status === 'gen') return null;
    const isNew =
      n.kind === 'text' ||
      (i?.status === 'idle' && !jobsOf(n.c).length && !n.c.assetId);
    const s = suggests[n.id];
    const offer =
      s &&
      (s.kind !== n.kind ||
        (s.kind === 'code' && s.format && s.format !== n.c.format))
        ? s
        : null;
    if (!isNew && !offer) return null;
    return {
      id: n.id,
      kinds: isNew
        ? BAR.filter(
            (k) =>
              k === 'text' ||
              modelsFor(k).some((x) => !unavailable(x, capabilities)),
          )
        : null,
      offer,
    };
  }, [editable, sels, byId, info, edges, suggests, capabilities]);
  function suggestSoon(id, value) {
    const s = suggesting.current;
    clearTimeout(s.timer);
    const words =
      String(value || '')
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu) || [];
    // Fewer words than it takes to tell: whatever it said goes.
    if (words.length < SUGGEST_WORDS) {
      setSuggests((v) => (v[id] ? { ...v, [id]: null } : v));
      return;
    }
    s.timer = setTimeout(() => {
      const n = byId.get(id);
      if (
        !n ||
        !canPlan ||
        !editable ||
        Date.now() < s.quiet ||
        !accountApprovals(user).help
      )
        return;
      const was = s.asked.get(id);
      const seen = new Set(was || []);
      const changed =
        !was ||
        words.filter((w) => !seen.has(w)).length +
          Math.max(0, seen.size - new Set(words).size) >=
          2;
      if (!changed) return;
      const wait = s.last + SUGGEST_GAP - Date.now();
      if (wait > 0)
        return void (s.timer = setTimeout(() => suggestSoon(id, value), wait));
      s.last = Date.now();
      s.asked.set(id, words);
      const refs = {};
      for (const x of inputsOf(id)) {
        const k =
          x.kind === 'asset'
            ? assetById.get(x.c.assetId)?.kind
            : x.kind === 'draw'
              ? 'image'
              : x.kind;
        const key = {
          image: 'images',
          video: 'videos',
          doc: 'docs',
          text: 'docs',
          code: 'pages',
          '3d': 'models',
          audio: 'sounds',
        }[k];
        if (key) refs[key] = (refs[key] || 0) + 1;
      }
      api('suggestKind', {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        text: String(value).slice(0, 4000),
        kind: n.kind === 'text' ? 'prompt' : n.kind,
        format: n.kind === 'code' ? n.c.format || null : null,
        references: refs,
      }).then(
        (r) =>
          setSuggests((v) => ({
            ...v,
            [id]: r?.kind
              ? {
                  kind: r.kind === 'prompt' ? 'text' : r.kind,
                  format: r.format || null,
                  label: r.label || '',
                }
              : null,
          })),
        // The allowance spent, or Claude unreachable: quiet for a minute.
        () => (s.quiet = Date.now() + 60000),
      );
    }, SUGGEST_AFTER);
  }
  function optMenu(id, key, anchor) {
    const n = byId.get(id),
      i = info.get(id);
    if (!n || !i?.model) return;
    const m = i.model;
    // A sound effect takes any length, a loop and prompt influence: a panel.
    if (key === 'dur' && m.durRange)
      return openPanel(
        anchor,
        () => (
          <SoundPanel
            model={m}
            settings={i.settings}
            onChange={(f) => guard() && chooseSettings(id, f)}
          />
        ),
        { label: 'Sound effect', className: 'lv-snd-panel' },
      );
    // Every medium a node can switch to, each opening its models beside it.
    // Picking the medium itself takes the node's own model, else the one last
    // used for that medium, else its default.
    const grouped = key === 'model' && SWITCH.includes(n.kind);
    const pickFor = (k) =>
      k === n.kind
        ? m
        : modelsFor(k).find(
            (x) =>
              x.id === lastModels[k] &&
              !x.retired &&
              !unavailable(x, capabilities),
          ) || firstModel(k, capabilities);
    const items = grouped
      ? SWITCH.map((k) => ({
          v: pickFor(k).id,
          label: `${KLABEL[k]} generation`,
          sub: pickFor(k).name,
          icon: KICON[k],
          color: KCOL[k],
          on: k === n.kind,
          items:
            k === n.kind
              ? recommend(
                  n,
                  modelItems(modelsFor(k), m.id, capabilities),
                  'model',
                )
              : modelItems(modelsFor(k), m.id, capabilities),
        }))
      : key === 'model'
        ? recommend(
            n,
            modelItems(modelsFor(n.kind), m.id, capabilities),
            'model',
          )
        : [
            // A node fed an image can go back to following its shape.
            ...(key === 'ar' && i.images?.length
              ? [
                  {
                    v: AUTO_AR,
                    label: 'Match reference',
                    sub: i.autoAr || 'Reading its size…',
                    on: !n.c.arSet,
                  },
                ]
              : []),
            ...(key === 'voice'
              ? voiceOptions(m).map((x) => ({
                  v: x.v,
                  label: x.label,
                  sub: x.sub,
                  on: i.settings.voice === x.v,
                }))
              : []),
            ...(key === 'voice'
              ? []
              : recommend(
                  n,
                  settingItems(
                    n.kind,
                    m,
                    key,
                    (v) =>
                      i.settings[key] === v &&
                      (key !== 'ar' || !!n.c.arSet || !i.images?.length),
                    { alpha: false, st: i.settings },
                  ),
                  key,
                )),
          ];
    openMenu(
      anchor,
      [
        !grouped && {
          h: settingName(n.kind, key),
        },
        ...items,
      ].filter(Boolean),
      (v) =>
        v === undefined
          ? undefined
          : String(v).startsWith(`${undefined}:`)
            ? undefined
            : key === 'model'
              ? setModel(id, v)
              : guard() &&
                (v === AUTO_AR
                  ? record(() => save(id, { arSet: false }))
                  : key === 'format' && n.kind === 'code' && bestModelFor(v)
                    ? chooseFormat(id, v)
                    : key === 'voice'
                      ? record(() => pickVoice(id, v))
                      : // A draft is made at 480p: turning it on picks that.
                        chooseSettings(
                          id,
                          key === 'draft' && v === 'on'
                            ? { draft: v, res: DRAFT_RES }
                            : { [key]: v },
                        )),
    );
  }
  /** A code node's menu rows with the recommended ones said: for Three.js
      and SVG, the model and effort they're made best with (bestCodeFor). */
  function recommend(n, items, key) {
    return markRecommended(
      items,
      key,
      n.kind === 'code' && info.get(n.id)?.settings?.format,
    );
  }
  /** Three.js or SVG picked as what a code node makes: it moves to the model
      and effort that make it best (bestCodeFor), unless it's on that model
      or a more capable one already, as one step to undo. */
  function chooseFormat(id, format) {
    const n = byId.get(id),
      i = info.get(id),
      best = bestCodeFor(format),
      to = bestModelFor(format);
    if (!n || !to) return chooseSettings(id, { format });
    const keep = best.keeps.includes(i?.model?.id);
    const m = keep ? i.model : to;
    const effort = keep ? bestEffort(format, i.settings?.effort) : best.effort;
    record(() =>
      save(id, { model: m.id, ...settingsFor(m, { ...n.c, format, effort }) }),
    );
    if (!keep || effort !== i.settings?.effort)
      toast(
        `${FORMAT_LABEL[format]}s are made on ${m.name} at Extra high effort, which does them best. Change either on the node.`,
        { quiet: true },
      );
  }
  /** A voice picked for node `id`. One that reads only on other models moves
      the node to the first of them with it, remembered for that model, and says
      so. */
  function pickVoice(id, voice) {
    const m = info.get(id)?.model;
    const opt = voiceOptions(m, { all: true }).find((x) => x.v === voice);
    if (!opt?.model) return pickSettings(id, { voice });
    switchModel(id, opt.model, { voice });
    setPrefs((p) => {
      const next = { ...p, [opt.model]: { ...p[opt.model], voice } };
      writePrefs(next);
      return next;
    });
    toast(
      `${opt.label} reads on ${modelFor('audio', opt.model).name}, so the node moved there.`,
      { quiet: true },
    );
  }
  function mediumMenu(id, anchor) {
    const p = byId.get(id);
    if (!p) return;
    openMenu(
      anchor,
      [
        { h: 'Generate as' },
        {
          v: 'auto',
          label: 'Auto',
          sub: canPlan
            ? 'Claude Sonnet 5.6 plans the nodes'
            : 'Needs an Anthropic key',
          icon: 'spark',
          color: 'var(--accent)',
          disabled: !canPlan,
          on: mediumOf(p) === 'auto',
        },
        { sep: true },
        ...OUTPUTS.map((k) => ({
          v: k,
          label: KLABEL[k],
          sub:
            startModel(k, p.c.text).name + (k === 'code' ? ' · HTML page' : ''),
          icon: KICON[k],
          color: KCOL[k],
          on: mediumOf(p) === k,
        })),
      ],
      (v) => guard() && record(() => save(id, { medium: v })),
    );
  }
  const glbFor = useRef(null),
    glbInput = useRef(null),
    pageFor = useRef(null),
    pageInput = useRef(null),
    fileInput = useRef(null),
    fileAt = useRef(null);
  const uploadGlb = (id) => {
    if (!guard()) return;
    glbFor.current = id;
    glbInput.current.click();
  };
  const openUpload = (at) => {
    if (!guard()) return;
    fileAt.current = at || null;
    fileInput.current.click();
  };

  /* ---------- pointer ---------- */
  function onPointerDown(e) {
    if (e.button === 2 || e.target.closest('.lv-cv-empty')) return;
    // Off the drawing open here (not panning): it closes, and the press
    // does what it does anywhere.
    const open = drawState().active;
    if (
      open &&
      !(tool === 'hand' || space || e.button === 1) &&
      !e.target.closest(`[data-node="${open}"]`)
    )
      openDrawing(null);
    const t = e.target,
      nodeEl = t.closest('.node');
    const host = hostRef.current;
    const variant = nodeEl && t.closest('[data-variant]');
    variantSel.current = variant
      ? { node: nodeEl.dataset.node, asset: variant.dataset.variant }
      : null;
    if (tool === 'hand' || space || e.button === 1) {
      const v = viewRef.current;
      drag.current = {
        kind: 'pan',
        sx: e.clientX,
        sy: e.clientY,
        ox: v.tx,
        oy: v.ty,
      };
      host.setPointerCapture(e.pointerId);
      setDragging('panning');
      e.preventDefault();
      return;
    }
    if (tool === 'annotate') {
      placeAnnotation(e);
      e.preventDefault();
      return;
    }
    // An annotation's card picks it and moves it; its field and buttons
    // work as anywhere.
    const annEl = t.closest('[data-ann]');
    if (annEl) {
      const a = annById.get(annEl.dataset.ann);
      if (!a || a.draft || t.closest('textarea,button')) return;
      document.activeElement?.closest?.('.node') &&
        document.activeElement.blur();
      select([]);
      setAnnSel(a.id);
      if (editable)
        drag.current = {
          kind: 'ann',
          a,
          sx: e.clientX,
          sy: e.clientY,
          moved: false,
        };
      e.preventDefault();
      return;
    }
    // A section's icon picks it and opens its icon picker.
    const iconEl = !nodeEl && t.closest('[data-sicon]');
    if (iconEl) {
      const id = iconEl.closest('[data-section]')?.dataset.section;
      if (!secById.get(id)) return;
      document.activeElement?.closest?.('.node') &&
        document.activeElement.blur();
      select([]);
      setSecSel(id);
      pickSectionIcon(id);
      e.preventDefault();
      return;
    }
    // A section's title picks it and moves it with what it holds; its
    // handles resize it. Inside it, the canvas works as anywhere else.
    const secEl = !nodeEl && t.closest('[data-sgrip],[data-shd]');
    if (secEl) {
      const s = secById.get(secEl.closest('[data-section]')?.dataset.section);
      if (!s) return;
      document.activeElement?.closest?.('.node') &&
        document.activeElement.blur();
      select([]);
      setSecSel(s.id);
      if (!editable) return;
      const hd = secEl.dataset.shd;
      drag.current = hd
        ? { kind: 'secrz', s, hd, sx: e.clientX, sy: e.clientY, moved: false }
        : {
            kind: 'sec',
            s,
            held: insideSection(s),
            sx: e.clientX,
            sy: e.clientY,
            moved: false,
          };
      // The title takes the pointer once it moves, so a double-click on
      // it still lands there (and renames it).
      if (hd) host.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    setSecSel(null);
    if (nodeEl) {
      const n = byId.get(nodeEl.dataset.node);
      if (!n) return;
      if (t.closest('.port.out') && editable) {
        // Dragging from a selected node carries every selected input with it.
        const from =
          sels.includes(n.id) && sels.length > 1
            ? sels
                .map((x) => byId.get(x))
                .filter(
                  (x) =>
                    x &&
                    ['image', 'text'].some((kind) =>
                      canFeed(x, { id: '_', kind }),
                    ),
                )
            : [n];
        drag.current = {
          kind: 'link',
          from,
          lead: n,
          sx: e.clientX,
          sy: e.clientY,
          moved: false,
        };
        host.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      if (t.closest('[data-rz]') && editable) {
        // The right edge sets the width; a chat's or a drawing's bottom
        // edge its height, and its corner both.
        const edge = t.closest('[data-rz]').dataset.rz;
        // A table's corner sizes its columns with it, and its bottom edge
        // how tall its rows are together, from as tall as it's drawn.
        const table = n.kind === 'doc' && isTableDoc(n.c);
        const tall =
          (n.kind === 'draw' || table) && (edge === 'h' || edge === 'wh');
        const oh = table
          ? nodeEl.querySelector('.lv-tb-grid')?.offsetHeight || MIN_ROW
          : n.kind === 'draw'
            ? n.bh
            : n.c.h || 440;
        const cols = table && layoutOf(n.c, readTable(docText(n.c))).cols;
        drag.current = {
          kind: 'rz',
          n,
          sx: e.clientX,
          ow: n.w,
          sy: e.clientY,
          oh: tall ? oh : null,
          wide: edge !== 'h',
          moved: false,
          ...(table
            ? { table, cols, sum: cols.reduce((a, b) => a + b, 0) }
            : {}),
        };
        host.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      // A Website node's design system or data: dragged out, it's a node of
      // its own again (siteHosts.js `detached`); clicked, it's picked.
      const partEl =
        editable &&
        !e.shiftKey &&
        !t.closest(NOT_GRIP) &&
        t.closest('[data-site-part]');
      const part = partEl && byId.get(partEl.dataset.sitePart);
      if (part) {
        if (!sels.includes(n.id)) select([n.id]);
        const r = partEl.getBoundingClientRect();
        drag.current = {
          kind: 'part',
          part,
          host: n.id,
          sx: e.clientX,
          sy: e.clientY,
          fx: r.width ? (e.clientX - r.left) / r.width : 0.5,
          moved: false,
        };
        return;
      }
      if (e.shiftKey) {
        select(
          sels.includes(n.id)
            ? sels.filter((x) => x !== n.id)
            : [...sels, n.id],
        );
        return;
      }
      // A finger on a node that isn't picked moves the canvas, as on a
      // phone's map: a tap picks it, and once picked it moves.
      // Wherever it lands: on its text, a button, a preview (canvasTouch.js).
      if (e.pointerType === 'touch' && fingerPans(t, sels.includes(n.id))) {
        const v = viewRef.current;
        drag.current = {
          kind: 'pan',
          touch: true,
          tap: n.id,
          sx: e.clientX,
          sy: e.clientY,
          ox: v.tx,
          oy: v.ty,
          moved: false,
        };
        return;
      }
      const ids = sels.includes(n.id) ? sels : [n.id];
      if (!sels.includes(n.id)) select([n.id]);
      // A finger in a picked node's long document or chat scrolls it, and
      // the node stays where it is (its header still moves it).
      if (e.pointerType === 'touch' && scrollerOf(t, nodeEl, getComputedStyle))
        return;
      // A node moves, with the rest of the selection, from its header, or
      // from anywhere on it that isn't a control (its pictures included).
      // Off the header the drag waits for the pointer to travel, so a click
      // there still picks or opens what's under it. Either way the canvas
      // takes the pointer only once it moves, so a double-click on the name
      // still lands there (and renames it), as on a section's title.
      const grip = !!t.closest('[data-drag]');
      if (editable && !t.closest(NOT_GRIP)) {
        drag.current = {
          kind: 'node',
          sx: e.clientX,
          sy: e.clientY,
          orig: ids.map((id) => byId.get(id)).filter(Boolean),
          lead: n.id,
          moved: false,
          soft: !grip,
        };
        if (grip) e.preventDefault();
      }
      return;
    }
    const eg = t.closest('.eg');
    if (eg) {
      const ed = edges.find((x) => x.id === eg.dataset.edge),
        src = editable && ed && byId.get(ed.from);
      if (!src) {
        setSels([]);
        setSelEdge(eg.dataset.edge);
        return;
      }
      // Dragging off a link draws another from its source; a click selects it.
      document.activeElement?.closest?.('.node') &&
        document.activeElement.blur();
      drag.current = {
        kind: 'link',
        from: [src],
        lead: src,
        edge: ed.id,
        sx: e.clientX,
        sy: e.clientY,
        moved: false,
      };
      host.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    document.activeElement?.closest?.('.node') && document.activeElement.blur();
    // A finger on the canvas moves it (a tap lets go of what's picked);
    // two pinch it (usePinch).
    if (e.pointerType === 'touch') {
      const v = viewRef.current;
      drag.current = {
        kind: 'pan',
        touch: true,
        clear: true,
        sx: e.clientX,
        sy: e.clientY,
        ox: v.tx,
        oy: v.ty,
        moved: false,
      };
      host.setPointerCapture(e.pointerId);
      return;
    }
    const r = host.getBoundingClientRect();
    drag.current = {
      kind: 'marq',
      sx: e.clientX - r.left,
      sy: e.clientY - r.top,
      base: e.shiftKey ? sels : [],
      moved: false,
    };
    if (!e.shiftKey && (sels.length || selEdge)) {
      setSels([]);
      setSelEdge(null);
    }
    host.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    pointer.current = [e.clientX, e.clientY];
    const d = drag.current;
    if (!d) return;
    const v = viewRef.current;
    if (d.kind === 'pan') {
      if (
        d.touch &&
        !d.moved &&
        Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8
      ) {
        d.moved = true;
        setDragging('panning');
        hostRef.current.setPointerCapture(e.pointerId);
      }
      setView({
        ...v,
        tx: d.ox + e.clientX - d.sx,
        ty: d.oy + e.clientY - d.sy,
      });
    } else if (d.kind === 'node') {
      let dx = (e.clientX - d.sx) / v.k,
        dy = (e.clientY - d.sy) / v.k;
      if (!d.moved && Math.hypot(dx, dy) * v.k < 3) return;
      if (!d.moved) {
        setDragging('dragging');
        hostRef.current.setPointerCapture(e.pointerId);
        if (d.soft) getSelection()?.removeAllRanges();
      }
      d.moved = true;
      // Snap the node under the pointer to other nodes, then to the grid. ⌥ turns it off.
      const lead = d.orig.find((n) => n.id === d.lead) || d.orig[0];
      if (e.altKey) setGuides([]);
      else {
        const [sx, sy, lines] = snap(lead, lead.x + dx, lead.y + dy, d.orig);
        dx = sx - lead.x;
        dy = sy - lead.y;
        setGuides(lines);
      }
      d.dx = dx;
      d.dy = dy;
      stage(
        Object.fromEntries(
          d.orig.map((n) => [
            n.id,
            { x: Math.round(n.x + dx), y: Math.round(n.y + dy) },
          ]),
        ),
      );
    } else if (d.kind === 'part') {
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6)
        return;
      if (!d.moved) {
        setDragging('dragging');
        hostRef.current.setPointerCapture(e.pointerId);
        getSelection()?.removeAllRanges();
        d.z = maxZ() + 1;
      }
      d.moved = true;
      // Out of its Website node, as its own node held by its header where
      // the tile was held across.
      const [wx, wy] = toWorld(e.clientX, e.clientY);
      const grid = !e.altKey && look.snap ? snapGrid : Math.round;
      d.at = { x: grid(wx - d.fx * d.part.w), y: grid(wy - 18) };
      stage({ [d.part.id]: { detached: true, z: d.z, ...d.at } });
    } else if (d.kind === 'sec') {
      let dx = (e.clientX - d.sx) / v.k,
        dy = (e.clientY - d.sy) / v.k;
      if (!d.moved && Math.hypot(dx, dy) * v.k < 3) return;
      if (!d.moved) {
        setDragging('dragging');
        hostRef.current.setPointerCapture(e.pointerId);
      }
      d.moved = true;
      // On the grid unless ⌥; what it holds keeps its place inside it.
      if (!e.altKey && look.snap) {
        dx = snapGrid(d.s.x + dx) - d.s.x;
        dy = snapGrid(d.s.y + dy) - d.s.y;
      }
      d.dx = Math.round(dx);
      d.dy = Math.round(dy);
      const all = [d.s, ...d.held];
      stage(
        Object.fromEntries(
          all.map((n) => [
            n.id,
            { x: Math.round(n.x + d.dx), y: Math.round(n.y + d.dy) },
          ]),
        ),
      );
    } else if (d.kind === 'secrz') {
      d.moved = true;
      const s = d.s,
        dx = (e.clientX - d.sx) / v.k,
        dy = (e.clientY - d.sy) / v.k;
      const grid = !e.altKey && look.snap ? snapGrid : (x) => x;
      let x0 = s.x,
        y0 = s.y,
        x1 = s.x + s.w,
        y1 = s.y + s.h;
      if (d.hd.includes('w')) x0 = Math.min(grid(x0 + dx), x1 - SECTION_MIN_W);
      if (d.hd.includes('e')) x1 = Math.max(grid(x1 + dx), x0 + SECTION_MIN_W);
      if (d.hd.includes('n')) y0 = Math.min(grid(y0 + dy), y1 - SECTION_MIN_H);
      if (d.hd.includes('s')) y1 = Math.max(grid(y1 + dy), y0 + SECTION_MIN_H);
      d.box = {
        x: Math.round(x0),
        y: Math.round(y0),
        w: Math.round(x1 - x0),
        h: Math.round(y1 - y0),
      };
      stage({ [s.id]: d.box });
    } else if (d.kind === 'ann') {
      const dx = (e.clientX - d.sx) / v.k,
        dy = (e.clientY - d.sy) / v.k;
      if (!d.moved && Math.hypot(dx, dy) * v.k < 3) return;
      if (!d.moved) {
        setDragging('dragging');
        hostRef.current.setPointerCapture(e.pointerId);
      }
      d.moved = true;
      d.to = movedTo(d.a, d.a.at.x + dx, d.a.at.y + dy, d.a.node);
      stage({ [d.a.id]: d.to });
    } else if (d.kind === 'rz') {
      d.moved = true;
      const min = minWidth(d.n.kind, d.n.c);
      const max = maxWidth(d.n.kind, d.n.c);
      let w = d.wide ? clamp(d.ow + (e.clientX - d.sx) / v.k, min, max) : d.ow;
      if (d.wide && !e.altKey && look.snap)
        w = clamp(snapGrid(d.n.x + w) - d.n.x, min, max);
      d.w = Math.round(w);
      // A chat grows down too, and a drawing's board.
      if (d.oh != null) {
        const draw = d.n.kind === 'draw' || d.table;
        const [lo, hi] = d.table
          ? [MIN_ROW, 40000]
          : draw
            ? [DRAW_MIN_H, DRAW_MAX]
            : [280, 1400];
        let h = clamp(d.oh + (e.clientY - d.sy) / v.k, lo, hi);
        if (!draw && !e.altKey && look.snap)
          h = clamp(snapGrid(d.n.y + h) - d.n.y, lo, hi);
        d.h = Math.round(h);
      }
      const size = d.h != null ? { w: d.w, h: d.h } : { w: d.w };
      // A table's columns keep their shares of it.
      if (d.table && d.wide) size.cols = scaleCols(d.cols, d.w);
      d.size = size;
      stage({ [d.n.id]: size });
    } else if (d.kind === 'link') {
      // A press that barely moves is a click on the handle, not a drag.
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4)
        return;
      d.moved = true;
      const [x, y] = toWorld(e.clientX, e.clientY);
      setTemp({ from: d.from, x, y });
      const over = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('.cv-world .node');
      const to = over && byId.get(over.dataset.node);
      setDropOn(
        to && d.from.some((f) => canFeed(f, to) && !reaches(to.id, f.id))
          ? to.id
          : null,
      );
    } else if (d.kind === 'marq') {
      const r = hostRef.current.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (!d.moved && Math.hypot(x - d.sx, y - d.sy) < 4) return;
      d.moved = true;
      const x0 = Math.min(x, d.sx),
        y0 = Math.min(y, d.sy),
        w = Math.abs(x - d.sx),
        h = Math.abs(y - d.sy);
      setMarq({ x: x0, y: y0, w, h });
      const wx0 = (x0 - v.tx) / v.k,
        wy0 = (y0 - v.ty) / v.k,
        wx1 = (x0 + w - v.tx) / v.k,
        wy1 = (y0 + h - v.ty) / v.k;
      const hit = drawn
        .filter((n) => {
          const R = rectOf(n);
          return R.x < wx1 && R.x + R.w > wx0 && R.y < wy1 && R.y + R.h > wy0;
        })
        .map((n) => n.id);
      setSels([...new Set([...d.base, ...hit])]);
    }
  }
  function onPointerUp(e) {
    const d = drag.current;
    drag.current = null;
    setDragging('');
    if (!d) return;
    // A tap: what was under it is picked, or on the bare canvas, nothing.
    if (e && d.kind === 'pan' && d.touch && !d.moved) {
      if (d.tap) select([d.tap]);
      else if (d.clear && (sels.length || selEdge)) {
        setSels([]);
        setSelEdge(null);
      }
    }
    if (d.kind === 'node') setGuides([]);
    if (d.kind === 'node' && d.moved)
      record(
        () => {
          for (const n of d.orig)
            save(n.id, {
              x: Math.round(n.x + d.dx),
              y: Math.round(n.y + d.dy),
            });
        },
        null,
        d.orig.map((n) => [n.id, n.c]),
      );
    if (d.kind === 'ann' && d.moved)
      record(() => save(d.a.id, d.to), null, [[d.a.id, d.a.c]]);
    // A part let go over its Website node stays in it; anywhere else it's
    // out, picked, as one step to undo.
    if (d.kind === 'part' && d.moved) {
      const r = worldRef.current
        ?.querySelector(`[data-node="${d.host}"]`)
        ?.getBoundingClientRect();
      const back =
        !e ||
        !d.at ||
        (r &&
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom);
      if (back || !guard()) unstage(d.part.id);
      else {
        record(
          () => save(d.part.id, { detached: true, z: d.z, ...d.at }),
          null,
          [[d.part.id, d.part.c]],
        );
        setSels([d.part.id]);
      }
    }
    if (d.kind === 'rz' && d.moved)
      record(
        () =>
          save(
            d.n.id,
            d.size || (d.h != null ? { w: d.w, h: d.h } : { w: d.w }),
          ),
        null,
        [[d.n.id, d.n.c]],
      );
    // A section and what it holds, moved as one step.
    if (d.kind === 'sec' && d.moved) {
      const all = [d.s, ...d.held];
      record(
        () => {
          for (const n of all)
            save(n.id, {
              x: Math.round(n.x + d.dx),
              y: Math.round(n.y + d.dy),
            });
        },
        null,
        all.map((n) => [n.id, n.c]),
      );
    }
    if (d.kind === 'secrz' && d.box)
      record(() => save(d.s.id, d.box), null, [[d.s.id, d.s.c]]);
    if (d.kind === 'marq') setMarq(null);
    if (d.kind === 'link') {
      setTemp(null);
      setDropOn(null);
      if (!e) return;
      // Clicking the handle adds the default connected node beside it.
      if (!d.moved) {
        if (d.edge) {
          setSels([]);
          setSelEdge(d.edge);
          return;
        }
        // A 3D model has no one next step: what it can go through, to pick.
        if (d.from.length === 1 && isModelSource(d.lead))
          return void modelMenu(
            { x: e.clientX, y: e.clientY },
            d.lead,
            fileOfNode(d.lead),
          );
        const lead = visualKind(d.lead, info.get(d.lead.id));
        const medium = d.lead.kind === 'text' && mediumOf(d.lead);
        const last = d.lead.kind === 'asset' && fromRefs[lead];
        const kind =
          last && d.from.every((f) => canFeed(f, { id: '_', kind: last }))
            ? last
            : d.lead.kind === 'text'
              ? medium === 'auto'
                ? 'image'
                : medium
              : ['video', 'code', 'audio'].includes(lead)
                ? lead
                : d.lead.kind === 'doc' && d.lead.c.pageId
                  ? 'code'
                  : 'image';
        // A video, page or sound goes on as the same kind. Something new
        // from a reference starts on the model and settings last used for
        // its kind (an edit the prompt asks for keeps the source's:
        // editFields); a new version of a sound, on a sound effect model.
        addNode(kind, null, d.from, soundFrom(d.from, kind));
        return;
      }
      const over = document.elementFromPoint(e.clientX, e.clientY);
      const target = over?.closest('.cv-world .node');
      if (target) {
        const to = byId.get(target.dataset.node);
        if (to && !d.from.some((f) => f.id === to.id)) link(d.from, to);
      } else if (d.moved && over?.closest('.cv')) {
        const [wx, wy] = toWorld(e.clientX, e.clientY);
        const many = d.from.length > 1;
        const what = many
          ? 'these inputs'
          : 'this ' + (d.from[0].kind === 'text' ? 'prompt' : 'input');
        // A 3D model dragged out: what it can go through, where it's dropped.
        if (!many && isModelSource(d.from[0]))
          return void modelMenu(
            { x: e.clientX, y: e.clientY },
            d.from[0],
            fileOfNode(d.from[0]),
            {
              at: [wx, wy - EST_H['3d'] / 2],
              title: `Connect ${d.from[0].name} to a new node`,
            },
          );
        openMenu(
          { x: e.clientX, y: e.clientY },
          [
            {
              h: many
                ? `Connect ${d.from.length} inputs to a new node`
                : `Connect ${d.from[0].name} to a new node`,
            },
            ...OUTPUTS.filter((k) =>
              d.from.some((f) => canFeed(f, { id: '_', kind: k })),
            ).map((k) => ({
              v: k,
              label: KLABEL[k],
              sub: `${
                {
                  image: 'Generate a still',
                  video: 'Generate a clip',
                  '3d': 'Generate a model',
                  code: 'Build a page',
                  audio: 'Generate a sound',
                }[k]
              } from ${what}`,
              icon: KICON[k],
              color: KCOL[k],
            })),
            // …or made from it (makeFrom).
            ...(() => {
              const list = FROM_MENU.filter((x) => makesFrom(x.v, d.from));
              return list.length
                ? [
                    { sep: 1 },
                    { h: many ? 'Make from them' : 'Make from it' },
                    ...list.map((x) => ({
                      ...x,
                      v: 'from:' + x.v,
                      sub: FROM_SUBS[x.v],
                    })),
                  ]
                : [];
            })(),
          ],
          (v) => {
            if (String(v).startsWith('from:'))
              return makeFrom(v.slice(5), d.from, [wx, wy - 60]);
            if (d.from.length === 1) rememberFrom(d.from[0], v);
            addNode(v, [wx, wy - EST_H[v] / 2], d.from, soundFrom(d.from, v));
          },
        );
      }
    }
  }
  /** Copies the link to node (or section) `id`: its canvas, it picked and
      in view. */
  const copyLink = (id) =>
    navigator.clipboard
      .writeText(
        canvasUrl(location.origin, canvas.id, { screen: 'node', node: id }),
      )
      .then(
        () => toast('Link copied'),
        () => toast('The link couldn’t be copied.', { bad: true }),
      );
  function onContextMenu(e) {
    e.preventDefault();
    const nodeEl = e.target.closest('.node'),
      eg = e.target.closest('.eg');
    // A held finger's menu opens beside it (fingerAnchor), a click's at the pointer.
    const at = e.at || { x: e.clientX, y: e.clientY };
    const secEl = !nodeEl && e.target.closest('[data-sgrip],[data-shd]');
    const sec =
      secEl && secById.get(secEl.closest('[data-section]')?.dataset.section);
    if (sec) {
      select([]);
      setSecSel(sec.id);
      openMenu(
        at,
        [
          { h: sec.name },
          {
            v: 'rename',
            label: 'Rename',
            kbd: '↵',
            icon: 'type',
            disabled: !editable,
          },
          {
            v: 'icon',
            label: 'Change icon',
            icon: sec.c.icon || SECTION_ICON,
            disabled: !editable,
          },
          { v: 'pick', label: 'Select what’s inside', icon: 'pointer' },
          { v: 'zoom', label: 'Zoom to section', icon: 'fit' },
          {
            v: 'copy',
            label: 'Copy',
            sub: 'With what it holds',
            kbd: '⌘ C',
            icon: 'copy',
          },
          { v: 'link', label: 'Copy link', icon: 'link' },
          // To another page of the canvas, with what it holds (canvasPages.js).
          ...(editable
            ? [
                {
                  v: 'movepage',
                  label: 'Move to page',
                  icon: 'file',
                  items: moveSheetItems(),
                },
              ]
            : []),
          { sep: 1 },
          {
            v: 'del',
            label: 'Delete section',
            sub: 'What it holds stays',
            kbd: '⌫',
            icon: 'trash',
            danger: 1,
            disabled: !editable,
          },
        ],
        (v) => {
          if (v === 'rename') setSecRename(sec.id);
          if (v === 'icon') pickSectionIcon(sec.id);
          if (v === 'pick')
            select(
              insideSection(sec)
                .filter((x) => x.kind !== 'section')
                .map((x) => x.id),
            );
          if (v === 'zoom') fit(true, [sec]);
          if (v === 'copy') copySelection(null, false, { sec: sec.id });
          if (v === 'link') copyLink(sec.id);
          if (String(v).startsWith('page:'))
            moveToSheet([], v.slice(5), [sec.id]);
          if (v === 'del') removeSection(sec.id);
        },
      );
      return;
    }
    if (nodeEl) {
      const id = nodeEl.dataset.node;
      const ids = sels.includes(id) ? sels : [id];
      if (!sels.includes(id)) select([id]);
      const many = ids.length > 1,
        n = byId.get(id);
      openMenu(
        at,
        [
          {
            v: 'run',
            label: many ? `Generate ${ids.length} nodes` : 'Generate',
            kbd: '↵',
            icon: 'play-o',
            disabled:
              !editable || !ids.some((x) => GEN.includes(byId.get(x)?.kind)),
          },
          // Videos, pictures, sounds and words into a video edit (src/backend/video).
          ...(ids.some(
            (x) =>
              byId.get(x)?.kind === 'movie' ||
              itemsOf([byId.get(x)].filter(Boolean), (y) => info.get(y)).items
                .length,
          )
            ? [
                ids.length === 1 && n.kind === 'movie'
                  ? { v: 'video', label: 'Open video editor', icon: 'clapper' }
                  : {
                      v: 'video',
                      label: 'Add to video editor',
                      icon: 'clapper',
                      disabled: !editable,
                    },
              ]
            : []),
          {
            v: 'dup',
            label: 'Duplicate',
            kbd: '⌘ D',
            icon: 'dup',
            disabled: !editable,
          },
          // To paste on this canvas or another (canvasClipboard.js).
          { v: 'copynode', label: 'Copy', kbd: '⌘ C', icon: 'copy' },
          {
            v: 'copy',
            label: 'Copy prompt',
            icon: 'copy',
            disabled: many || !(n.c.text || info.get(id)?.prompt),
          },
          // A link that opens this canvas with the node picked, in view.
          { v: 'link', label: 'Copy link', icon: 'link', disabled: many },
          {
            v: 'rename',
            label: 'Rename',
            icon: 'type',
            disabled: many || !editable,
          },
          {
            v: 'front',
            label: 'Bring to front',
            icon: 'front',
            disabled: !editable,
          },
          // To another page of the canvas, as Figma's (canvasPages.js).
          ...(editable
            ? [
                {
                  v: 'movepage',
                  label: 'Move to page',
                  icon: 'file',
                  items: moveSheetItems(),
                },
              ]
            : []),
          // Who changed it when, and what it held (NodeHistory.jsx); a
          // Website node's, the page shown on it.
          ...(!many && stampFor(sites.pagesOf.has(id) ? pickOf(id) : id)
            ? [{ v: 'history', label: 'Version history', icon: 'history' }]
            : []),
          // Its result becomes the canvas's card on Home, as Figma's "Set as
          // thumbnail" does with a frame.
          ...(setThumbnail
            ? [
                canvas.thumb_node === id && !many
                  ? {
                      v: 'unthumb',
                      label: 'Restore default thumbnail',
                      icon: 'canvas',
                    }
                  : {
                      v: 'thumb',
                      label: 'Set as thumbnail',
                      icon: 'image',
                      disabled: many,
                    },
              ]
            : []),
          { v: 'zoom', label: 'Zoom to selection', kbd: '⇧ 2', icon: 'fit' },
          { sep: 1 },
          {
            v: 'del',
            label: many ? `Delete ${ids.length} nodes` : 'Delete',
            kbd: '⌫',
            icon: 'trash',
            danger: 1,
            disabled: !editable,
          },
        ],
        (v) => {
          if (v === 'run')
            ids.forEach((x) => GEN.includes(byId.get(x)?.kind) && run(x));
          if (v === 'dup') duplicate(ids);
          if (v === 'copynode') copySelection(null, false, { sels: ids });
          if (v === 'video') toVideo(ids, at);
          if (v === 'copy')
            navigator.clipboard
              .writeText(n.c.text || info.get(id).prompt)
              .then(() => toast('Copied to clipboard'));
          if (v === 'link') copyLink(id);
          if (v === 'rename') setRenaming(id);
          if (v === 'history')
            openHistory(sites.pagesOf.has(id) ? pickOf(id) : id);
          if (v === 'front') {
            let z = maxZ();
            record(() => ids.forEach((x) => save(x, { z: ++z })));
          }
          if (v === 'thumb') setThumbnail(id);
          if (v === 'unthumb') setThumbnail(null);
          if (String(v).startsWith('page:')) moveToSheet(ids, v.slice(5));
          if (v === 'zoom')
            fit(
              true,
              ids.map((x) => byId.get(x)),
            );
          if (v === 'del') remove(ids);
        },
      );
      return;
    }
    if (eg) {
      setSels([]);
      setSelEdge(eg.dataset.edge);
      openMenu(
        at,
        [
          {
            v: 'del',
            label: 'Delete link',
            kbd: '⌫',
            icon: 'trash',
            danger: 1,
            disabled: !editable,
          },
        ],
        () => {
          const ed = edges.find((x) => x.id === eg.dataset.edge);
          if (ed && guard()) record(() => save(ed.id, {}, { remove: true }));
          setSelEdge(null);
        },
      );
      return;
    }
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    openMenu(
      at,
      [
        { h: 'Canvas' },
        // What was copied last, on this canvas or another, first as in
        // Figma.
        ...(lastClip()
          ? [
              {
                v: 'paste',
                label: 'Paste here',
                kbd: '⌘ V',
                icon: 'paste',
                disabled: !editable,
              },
              { sep: 1 },
            ]
          : []),
        ...ADD.map((k, i) => ({
          v: k,
          label: 'Add ' + addLabel(k),
          kbd: String(i + 1),
          icon: KICON[k],
          color: KCOL[k],
          disabled: !editable,
        })),
        {
          v: 'up',
          label: 'Upload files',
          sub: `Images, video, GLB, PDF and text, up to ${sizeOf(FILE_MAX)} each`,
          icon: 'upload',
          disabled: !editable,
        },
        {
          v: 'mddoc',
          label: 'Add Markdown',
          sub: 'Headings, lists and links as you write',
          icon: 'hash',
          disabled: !editable,
        },
        {
          v: 'txtdoc',
          label: 'Add plain text',
          sub: 'Just words, no formatting',
          icon: 'pilcrow',
          disabled: !editable,
        },
        {
          v: 'system',
          label: 'Add design system…',
          sub: 'Colours, type and components pages share',
          icon: 'palette',
          disabled: !editable || !createCode,
        },
        {
          v: 'data',
          label: 'Add site data…',
          sub: 'The content pages show, edited as a CMS',
          icon: 'database',
          disabled: !editable || !createCode,
        },
        {
          v: 'deck',
          label: 'Add slides…',
          sub: 'Edit, present and export',
          kbd: '⇧ P',
          icon: 'slides',
          disabled: !editable || !createCode,
        },
        {
          v: 'kanban',
          label: 'Add Kanban board…',
          sub: 'Columns of cards to drag as work moves',
          kbd: '⇧ K',
          icon: 'kanban',
          disabled: !editable || !createCode,
        },
        {
          v: 'calc',
          label: 'Add calculator',
          sub: 'Sums in words, answered as you type',
          kbd: '⇧ M',
          icon: 'calculator',
          disabled: !editable,
        },
        {
          v: 'table',
          label: 'Add table',
          sub: 'Rows and columns, sized as you like',
          kbd: '⇧ G',
          icon: 'table',
          disabled: !editable,
        },
        {
          v: 'drawing',
          label: 'Add drawing',
          sub: 'A board to sketch on',
          kbd: '⇧ D',
          icon: 'scribble',
          disabled: !editable,
        },
        {
          v: 'drivenode',
          label: 'Add Drive',
          sub: 'Files of any kind, in folders',
          icon: 'drive',
          disabled: !editable,
        },
        {
          v: 'reccam',
          label: 'Add camera recording',
          sub: 'Record yourself',
          icon: 'webcam',
          disabled: !editable,
        },
        {
          v: 'recscreen',
          label: 'Add screen recording',
          sub: 'Record your screen into a video',
          icon: 'monitor',
          disabled: !editable,
        },
        {
          v: 'recmic',
          label: 'Add voice recording',
          sub: 'Record your microphone into sound',
          icon: 'mic',
          disabled: !editable,
        },
        { sep: 1 },
        { v: 'all', label: 'Select all', kbd: '⌘ A' },
        { v: 'fit', label: 'Zoom to fit', kbd: '⇧ 1', icon: 'fit' },
      ],
      (v) => {
        if (NODE_W[v]) addNode(v, [wx - NODE_W[v] / 2, wy - 40]);
        if (v === 'up') openUpload([wx, wy]);
        if (v === 'mddoc' || v === 'txtdoc')
          addBlankDoc(v === 'mddoc', [wx - NODE_W.doc / 2, wy - 40]);
        if (v === 'system')
          openMenu(at, [{ h: 'Design system' }, ...SYSTEM_WAYS], (k) =>
            addSystem(k, [wx - NODE_W.code / 2, wy - 40]),
          );
        if (v === 'data')
          openMenu(at, [{ h: 'Site data' }, ...DATA_WAYS], (k) =>
            addData(k, [wx - NODE_W.code / 2, wy - 40]),
          );
        if (v === 'deck')
          openMenu(at, [{ h: 'Slides' }, ...DECK_WAYS], (k) =>
            addDeck(k, [wx - DECK_W / 2, wy - 40]),
          );
        if (v === 'kanban')
          openMenu(
            at,
            [
              { h: 'Kanban board' },
              {
                v: 'blank',
                label: 'Start an empty board',
                sub: 'To do, In progress and Done, free',
                icon: 'kanban',
              },
              {
                v: 'ai',
                label: 'Make one with AI',
                sub: 'From a prompt or wired documents; you confirm the cost',
                icon: 'wand',
              },
            ],
            (k) => {
              const spot = [wx - BOARD_W / 2, wy - 40];
              if (k === 'blank') addBoard(spot);
              if (k === 'ai')
                addNode('code', spot, [], {
                  format: 'kanban',
                  name: 'Board',
                  w: BOARD_W,
                });
            },
          );
        if (v === 'calc') addCalc([wx - CALC_W / 2, wy - 40]);
        if (v === 'table') addTable([wx - 270, wy - 40]);
        if (v === 'drivenode') addDrive([wx - NODE_W.drive / 2, wy - 40]);
        if (v === 'recscreen' || v === 'recmic')
          addRecording(v === 'recscreen' ? 'screen' : 'mic', [
            wx - NODE_W.asset / 2,
            wy - 40,
          ]);
        if (v === 'reccam')
          addRecording('camera', [wx - NODE_W.asset / 2, wy - 40], null);
        if (v === 'drawing') addDrawing([wx - NODE_W.draw / 2, wy - 40]);
        if (v === 'paste' && lastClip()) pasteClip(lastClip(), [wx, wy]);
        if (v === 'all') select(drawn.map((n) => n.id));
        if (v === 'fit') fit(true);
      },
    );
  }
  function onDoubleClick(e) {
    const annEl = e.target.closest('[data-ann]');
    if (annEl) {
      if (editable) setAnnEdit(annEl.dataset.ann);
      return;
    }
    // A section's title renames it (its icon opens the icon picker).
    const sec = e.target.closest(
      '[data-sicon],[data-sgrip],[data-shd],.cv-section-in',
    );
    if (sec) {
      if (editable && sec.matches('[data-sgrip]'))
        setSecRename(sec.closest('[data-section]').dataset.section);
      return;
    }
    if (e.target.closest('[data-nname]')) {
      editable && setRenaming(e.target.closest('.node').dataset.node);
      return;
    }
    // A drawing's board opens it for drawing.
    const board = e.target.closest('[data-draw-board]');
    if (board && editable) {
      if (drawState().active !== board.dataset.drawBoard)
        enterDrawing(board.dataset.drawBoard);
      return;
    }
    if (e.target.closest('.node,.eg') || !editable) return;
    // Double-clicking empty canvas drops a prompt there, ready to type in;
    // the right-click menu and keys 1–6 add the other kinds. Near an edge it
    // moves in just enough to show whole, so the canvas never pans away.
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    const v = viewRef.current,
      host = hostRef.current,
      w = NODE_W.text,
      h = EST_H.text;
    addNode('text', [
      clamp(
        wx - w / 2,
        (padL + 36 - v.tx) / v.k,
        (host.clientWidth - padR - 36 - v.tx) / v.k - w,
      ),
      clamp(
        wy - 40,
        (64 - v.ty) / v.k,
        (host.clientHeight - 104 - v.ty) / v.k - h,
      ),
    ]);
  }

  const person = (id) => ({
    name: nameOf?.(id) || 'Someone',
    photo: null,
    color: 'var(--ok)',
  });

  /* ---------- who made each node, and its versions ---------- */
  // (nodeHistory.js, NodeHistory.jsx) A node's inspector says who made it and
  // changed it, you or an agent, with its Version history.
  // Each node's stamp, the same object while nothing in it changes, so
  // nodes don't draw again for it.
  const stampCache = useRef(new Map());
  const stampFor = (id) => {
    const r = rows.get(id);
    if (!r || !('created_by' in r)) return null;
    const a = r.created_by && person(r.created_by),
      b = r.edited_by && person(r.edited_by);
    const key = [
      r.created_by,
      r.created_by_agent,
      r.created_at,
      r.edited_by,
      r.edited_by_agent,
      r.edited_at,
      a?.name,
      a?.photo,
      b?.name,
      b?.photo,
    ].join('|');
    const had = stampCache.current.get(id);
    if (had?.key === key) return had.value;
    const value = { stamp: stampOf(r, person) };
    stampCache.current.set(id, { key, value });
    return value;
  };
  const nodeVersions = useFresh(
    async (id) =>
      unwrap(
        await db
          .from('canvas_item_versions')
          .select('*')
          .eq('item_id', id)
          .order('seq', { ascending: false })
          .limit(100),
      ),
    [],
  );
  /** Opens node `id`'s Version history in the right panel. */
  const openHistory = (id) => {
    if (!byId.has(id)) return;
    if (!(sels.length === 1 && shownIn(sites.hostOf, id) === sels[0]))
      select([id]);
    setHist(id);
    setViewingVer(null);
    setPanels((p) => (narrow ? { ...p, sheet: false } : { ...p, right: true }));
  };
  /** Brings version `v` back, as a new version (an undoable step). */
  const restoreVersion = async (v) => {
    const now = contentOf(v.item_id);
    if (!now || !guard()) return;
    const saving = record(() => save(v.item_id, restoreFields(now, v)));
    // Undo takes the node back to what it held, the marker aside.
    for (const c of history.current.undo.at(-1)?.changes || [])
      if (c.after) delete c.after._restore;
    const ok = await saving;
    setViewingVer(null);
    if (ok) toast(`Restored the version from ${versionWhen(v.saved_at)}`);
  };
  /* ---------- History (the left panel's tab, CanvasHistory.jsx) ---------- */
  /** What History shows for item `id`, on any page: a node's chip, a
      section's or a page's name; null once it's gone. */
  const historyItem = (id) => {
    const n = byId.get(id) || elsewhere.get(id);
    if (n) return { n, i: info.get(id) };
    const c = contentOf(id);
    if (!c || c._gone) return null;
    if (c.type === 'section')
      return { icon: 'frame', label: c.name || 'Section' };
    if (isSheet(c)) return { icon: 'file', label: c.name || 'Page' };
    return null;
  };
  /** Picks a canvas tool. */
  const chooseTool = (t) => {
    if (t === 'annotate' && !guard()) return;
    setTool(t);
  };

  /* ---------- annotations ---------- */
  // Each card where it stands now: beside its node (a collaborator's drag
  // shows as it happens), the one being written too.
  const annList = (() => {
    const all = annDraft
      ? [
          ...annotations,
          {
            id: annDraft.id,
            c: {
              type: 'annotation',
              text: '',
              category: annDraft.category,
              ...annDraft.place,
            },
            draft: true,
          },
        ]
      : annotations;
    return all.map((a) => {
      const n = a.c.node && byId.get(a.c.node);
      const node = n ? { ...rectOf(n), id: n.id } : null;
      return {
        ...a,
        node,
        name: n?.name || null,
        at: cardAt(a.c, node),
      };
    });
  })();
  const annById = new Map(annList.map((a) => [a.id, a]));
  const pickedAnn = (annSel && annById.get(annSel)) || null;
  /** Starts a note where the Annotate tool pressed: about the node there,
      or on its own. */
  const placeAnnotation = (e) => {
    setTool('move');
    if (!guard()) return;
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    select([]);
    setShowAnn(true);
    setAnnDraft({ id: uid(), place: placeFor(wx, wy, null), category: null });
  };
  /** A note written: a new one is saved if it says something; an edited
      one keeps what it says now. */
  const doneAnnotation = (id, text) => {
    const draft = annDraftRef.current;
    if (draft?.id === id) {
      setAnnDraft(null);
      if (!text.trim()) return;
      record(() =>
        save(
          id,
          {
            type: 'annotation',
            text: text.trim(),
            category: draft.category,
            ...draft.place,
          },
          { create: true },
        ),
      );
      setAnnSel(id);
      return;
    }
    setAnnEdit((x) => (x === id ? null : x));
    const a = annotations.find((x) => x.id === id);
    if (a && text.trim() !== (a.c.text || '') && guard())
      record(() => save(id, { text: text.trim() }));
  };
  const setAnnCategory = (id, category) => {
    const draft = annDraftRef.current;
    if (draft?.id === id) return setAnnDraft({ ...draft, category });
    if (guard()) record(() => save(id, { category }));
  };
  const pickAnnCategory = (id, anchor) =>
    openMenu(
      anchor,
      [null, ...Object.keys(CATEGORIES)].map((c) => ({
        v: c || 'note',
        label: c ? CATEGORIES[c].label : 'Note',
        color: c ? CATEGORIES[c].color : 'var(--fg-4)',
        icon: 'dot',
        on: (annById.get(id)?.c.category || null) === c,
      })),
      (v) => setAnnCategory(id, v === 'note' ? null : v),
    );
  /** Annotation `id` about nothing: it stays where its card is. */
  const detachAnnotation = (id) => {
    const a = annById.get(id);
    if (a && guard())
      record(() =>
        save(id, {
          node: null,
          dx: null,
          dy: null,
          x: Math.round(a.at.x),
          y: Math.round(a.at.y),
        }),
      );
  };
  const removeAnnotation = (id) => {
    if (!guard()) return;
    record(() => save(id, {}, { remove: true }));
    setAnnSel(null);
  };
  /** Picks annotation `id` and brings it into view. */
  const showAnnotation = (id) => {
    const a = annById.get(id);
    if (!a) return;
    select([]);
    setShowAnn(true);
    setAnnSel(id);
    centerOn({ x: a.at.x, y: a.at.y, w: 240, h: 80 });
  };

  /* ---------- keys ---------- */
  const keys = useRef();
  keys.current = (e) => {
    // (A recording node's recorder has its own keys, but not while it's
    // stepped aside for this tab to be recorded: video/RecDialogs.jsx.)
    if (
      document.querySelector(
        '.scrim.on, .menu.on, .lv-pop, .lv-cv, .ve-rec-scrim:not([hidden] *)',
      )
    )
      return;
    // A drawing open here takes its tools' keys (tldraw's), and keeps the
    // canvas's letters, ⇧ ones too, from adding nodes or switching tools
    // meanwhile (⇧ digits still zoom).
    if (drawState().active && !e.target.closest?.('.lv-chat, .lv-dock-grip')) {
      if (
        drawKey(e, {
          onHand: (on) => setTool(on ? 'hand' : 'move'),
          onDone: () => openDrawing(null),
        })
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (
        !(e.metaKey || e.ctrlKey) &&
        e.code !== 'Space' &&
        (/^Key/.test(e.code) || (!e.shiftKey && /^Digit/.test(e.code))) &&
        !e.target.closest?.('input,textarea,select,[contenteditable]')
      )
        return;
    }
    // Keys pressed in the chat (its buttons, its plan) stay in the chat.
    if (e.target.closest?.('.lv-chat, .lv-dock-grip')) return;
    // A table's picked row or column takes Delete, Enter and Escape
    // (tableView.jsx).
    if (
      document.querySelector('.lv-tb[data-picking]') &&
      /^(Backspace|Delete|Enter|Escape)$/.test(e.key)
    )
      return;
    const typing = e.target.closest?.(
      'input,textarea,select,[contenteditable]',
    );
    if (typing) return;
    // Enter or Space on one of History's links opens it (CanvasHistory.jsx).
    if (
      (e.key === 'Enter' || e.code === 'Space') &&
      e.target.closest?.('.lv-hist button, .lv-hist [role=button]')
    )
      return;
    const k = e.key.toLowerCase(),
      mod = e.metaKey || e.ctrlKey;
    let done = true;
    if (mod && k === 'z') travel(!e.shiftKey);
    else if (mod && k === 'y') travel(false);
    else if (mod && k === 'd') duplicate();
    else if (mod && k === 'a') select(drawn.map((n) => n.id));
    else if (mod && (k === '=' || k === '+')) zoomCenter(1.25);
    else if (mod && k === '-') zoomCenter(0.8);
    else if (mod && k === 'u') openUpload();
    else if (mod && k === '\\')
      setPanels((p) => ({ ...p, left: !lo, right: !lo }));
    else if (mod) done = false;
    else if (e.code === 'Space') setSpace(true);
    else if (e.code === 'Digit1' && e.shiftKey) fit(true);
    else if (e.code === 'Digit2' && e.shiftKey)
      sels.length && fit(true, sels.map((x) => byId.get(x)).filter(Boolean));
    else if (e.code === 'Digit0' && e.shiftKey)
      zoomCenter(1 / viewRef.current.k);
    else if (/^Digit[1-6]$/.test(e.code)) addNode(ADD[+e.code.slice(5) - 1]);
    else if (k === 'v') setTool('move');
    else if (k === 'h' && !e.shiftKey) setTool('hand');
    else if (k === 't' && e.shiftKey)
      chooseTool(tool === 'annotate' ? 'move' : 'annotate');
    else if (k === 'n' && e.shiftKey) {
      setShowAnn(!showAnn);
      if (showAnn) setAnnSel(null);
    } else if (k === 't') addNode('text');
    else if (k === 'i') addNode('image');
    else if (k === 's' && e.shiftKey) addSection();
    else if (k === 'k' && e.shiftKey) editable && addBoard();
    else if (k === 'p' && e.shiftKey) editable && addDeck('templates');
    else if (k === 'm' && e.shiftKey) editable && addCalc();
    else if (k === 'g' && e.shiftKey) editable && addTable();
    else if (k === 'd' && e.shiftKey) editable && addDrawing();
    else if (k === 'f') fit(true);
    else if (k === 'backspace' || k === 'delete') removeSelection();
    else if (k === 'enter' && annSel && !sels.length) {
      if (editable) setAnnEdit(annSel);
    } else if (k === 'enter' && secSel && !sels.length) {
      if (editable) setSecRename(secSel);
    } else if (k === 'enter') {
      const one = sels.length === 1 && byId.get(sels[0]);
      // A node under review runs from the review's buttons instead.
      const gens = sels
        .map((x) => byId.get(x))
        .filter((n) => n && GEN.includes(n.kind) && !info.get(n.id)?.review);
      // A selected prompt generates straight away, like its Generate button.
      if (one?.kind === 'text') quick(one.id);
      // A calculator takes the typing, after its last line; a table in its
      // first cell.
      else if (one?.kind === 'doc' && (isCalcDoc(one.c) || isTableDoc(one.c)))
        setFocusId(one.id);
      // A chat takes the typing, in its box.
      else if (one?.kind === 'chat') setFocusId(one.id);
      else if (gens.length === 1) run(gens[0].id);
      // Several paid generations at once always get a confirmation.
      else if (gens.length > 1) {
        const r = hostRef.current.getBoundingClientRect();
        runAll(
          { x: r.left + r.width / 2 - 110, y: r.top + r.height / 2 },
          gens,
        );
      }
    } else if (k.startsWith('arrow') && sels.length && editable) {
      const s = e.shiftKey ? 10 : 1;
      const dx = { arrowleft: -s, arrowright: s }[k] || 0,
        dy = { arrowup: -s, arrowdown: s }[k] || 0;
      const moved = {};
      for (const id of sels) {
        const n = byId.get(id);
        if (n) moved[id] = { x: n.x + dx, y: n.y + dy };
      }
      // Where each node was when the burst of nudges began, for undo.
      for (const id in moved)
        if (!nudges.current.has(id)) nudgedFrom.current.set(id, contentOf(id));
      stage(moved);
      // Every nudged node is saved, even when the selection changes before the pause.
      for (const id in moved) nudges.current.set(id, moved[id]);
      clearTimeout(nudge.current);
      nudge.current = setTimeout(flushNudges, 300);
    } else if (k === 'escape') {
      if (viewingVer) setViewingVer(null);
      else if (hist) setHist(null);
      else {
        select([]);
        setTool('move');
      }
    } else done = false;
    if (done) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  function flushNudges() {
    const all = [...nudges.current];
    const from = [...nudgedFrom.current];
    nudges.current.clear();
    nudgedFrom.current.clear();
    record(
      () => {
        for (const [id, pos] of all) save(id, pos);
      },
      null,
      from,
    );
  }
  const flushRef = useRef(flushNudges);
  flushRef.current = flushNudges;
  useEffect(
    () => () => {
      clearTimeout(nudge.current);
      flushRef.current();
    },
    [],
  );
  // Pasting files, SVG markup or a link does what dropping a file does, at
  // the pointer while it's over the canvas, or in the middle. Text pasted
  // into a field stays there.
  const pointer = useRef(null);
  const pasteFiles = useRef();
  pasteFiles.current = (files) => {
    const p = pointer.current;
    if (!p) return addFiles(files);
    const [wx, wy] = toWorld(p[0], p[1]);
    addFiles(files, [wx - 140, wy - 60]);
  };
  /** A pasted link brings what it points to, where a pasted file would
      land: the file itself, or a copy of the web page. It shows there at once
      while it comes. `inView`: in the middle of the view, not at the
      pointer. Says why when it couldn't. */
  const pasteLink = useRef();
  // `spot`: where its node's corner goes (an agent's row), if free; `more`:
  // what else the node keeps (an agent's note and name).
  pasteLink.current = async (href, { inView = false, at: spot, more } = {}) => {
    if (!guard()) return 'This canvas can’t be changed.';
    // A video's link (YouTube, Vimeo, Dropbox, Drive, a video file) brings
    // the video itself in (videoImports.js).
    const v = videoImport && importVideo ? videoLink(href) : null;
    if (v) return void pasteVideo(v, { inView, spot, more });
    const p = !inView && pointer.current;
    const at = p && toWorld(p[0], p[1]);
    const host = new URL(href).hostname;
    const w = NODE_W.code,
      h = WEB_H;
    const [x, y] = spot
      ? findSpot(taken(), spot[0], spot[1], w, h, undefined, GRID)
      : at
        ? findSpot(taken(), at[0] - 140, at[1] - 60, w, h, undefined, GRID)
        : findSpot(
            taken(),
            center()[0] - w / 2,
            center()[1] - h / 2,
            w,
            h,
            undefined,
            GRID,
          );
    const held = {
      id: uid(),
      x: snapGrid(x),
      y: snapGrid(y),
      w,
      name: host,
      size: 0,
      kind: 'doc',
      link: true,
      status: `Copying ${host}`,
    };
    setArrivals((list) => [...list, held]);
    const leave = () =>
      setArrivals((list) => list.filter((f) => f.id !== held.id));
    let got;
    try {
      got = await fileFromLink(href, {
        workspaceId: canvas.workspace_id,
        canvasId: canvas.id,
        api,
        htmlText,
      });
    } catch (e) {
      leave();
      const why = e.message || 'That link couldn’t be added.';
      toast(why, { bad: true });
      return why;
    }
    leave();
    const placed = [held.x, held.y];
    if (!got.web) addFiles([got.file], placed, { more });
    else addWeb(got.web, placed, more);
  };
  // Fil library items waiting for this canvas (libraryAdds.js; picked in
  // Library › Fil library), once its nodes have loaded: each lands in the
  // middle of the view as a pasted link would, a page live (or as a Clone
  // for a template), an icon as an SVG file.
  const libraryAdding = useRef(false);
  useEffect(() => {
    if (!loaded || !editable) return undefined;
    const go = async () => {
      if (libraryAdding.current) return;
      libraryAdding.current = true;
      try {
        // After the canvas has framed its nodes as it opens (else that
        // framing moves the view off what was just added).
        for (let t = 0; !fitted.current && t < 15; t++)
          await new Promise((r) => setTimeout(r, 100));
        for (const a of takeCanvasAdds()) {
          const had = new Set(latest.current.map((n) => n.id));
          if (a.svg)
            await addFiles(
              [
                new File([a.svg], a.name || 'icon.svg', {
                  type: 'image/svg+xml',
                }),
              ],
              undefined,
              { shown: true },
            );
          else if (a.link) {
            const why = await pasteLink.current(a.link, {
              inView: true,
              more: a.name ? { name: a.name } : null,
            });
            if (why) toast(why, { bad: true });
          }
          // Brought into view where it landed (a full view's middle sends
          // it to the nearest free spot, which can be off the screen).
          await new Promise((r) => setTimeout(r, 250));
          const made = latest.current.find((n) => !had.has(n.id));
          if (made)
            centerOn({
              x: made.x,
              y: made.y,
              w: made.w || NODE_W.code,
              h: made.h || EST_H.doc,
            });
        }
      } finally {
        libraryAdding.current = false;
      }
    };
    go();
    return onCanvasAdds(go);
  }, [loaded, editable, canvas.id]);
  /** A node for a video coming in (videoImports.js), its `imp` as given:
      at `spot` (an agent's row) if free, else at the pointer, or in the
      middle of the view (`inView`). Resolves to its id once it's saved. */
  async function placeImport(
    imp,
    { inView = false, spot, at: near, more, name } = {},
  ) {
    const p = !inView && !near && pointer.current;
    const at = near || (p && toWorld(p[0], p[1]));
    const w = NODE_W.asset,
      h = EST_H.asset;
    const [x, y] = spot
      ? findSpot(taken(), spot[0], spot[1], w, h, undefined, GRID)
      : at
        ? findSpot(taken(), at[0] - 140, at[1] - 60, w, h, undefined, GRID)
        : findSpot(
            taken(),
            center()[0] - w / 2,
            center()[1] - h / 2,
            w,
            h,
            undefined,
            GRID,
          );
    const id = uid();
    await record(() =>
      save(
        id,
        {
          type: 'asset',
          name: String(
            name || imp.title || `${FROM_LABEL[imp.from] || ''} video`,
          )
            .trim()
            .slice(0, 60),
          ...more,
          x: snapGrid(x),
          y: snapGrid(y),
          w,
          z: maxZ() + 1,
          imp: { ...imp, at: new Date().toISOString() },
        },
        { create: true },
      ),
    );
    select([id]);
    return id;
  }
  /** Video link `v` pasted (videoLinks.js): its node, then the video
      itself, through the server or waiting for its file. */
  async function pasteVideo(v, { inView, spot, more } = {}) {
    const id = await placeImport(
      {
        url: v.url,
        from: v.from,
        ...(v.id ? { id: v.id } : {}),
        thumb: thumbOf(v),
        status: BY_FILE.includes(v.from) ? 'file' : 'queued',
        via: 'server',
      },
      { inView, spot, more },
    );
    // One that waits for its file shows its title and still meanwhile.
    if (BY_FILE.includes(v.from))
      videoImport('look', { url: v.url })
        .then((l) => {
          const c = byIdRef.current.get(id)?.c;
          if (!c?.imp || !(l?.title || l?.thumb)) return;
          save(
            id,
            {
              ...(l.title ? { name: l.title.slice(0, 60) } : {}),
              imp: {
                ...c.imp,
                title: l.title || c.imp.title || '',
                by: l.by || '',
                thumb: l.thumb || c.imp.thumb || null,
              },
            },
            { quiet: true },
          );
        })
        .catch(() => {});
    imports.begin(id);
  }
  /** Pasted text, where a pasted file would land: Markdown (or rich text
      with headings and lists) as a Markdown document, plain text as a
      Prompt, or a text document when it's too long for one. */
  const pasteWords = useRef();
  // A table where the pointer is, holding pasted `cells`.
  const pasteTable = useRef();
  pasteTable.current = (cells) => {
    const p = pointer.current;
    const at = p && toWorld(p[0], p[1]);
    addTable(at ? [at[0] - 60, at[1] - 40] : undefined, cells);
  };
  pasteWords.current = (got) => {
    if (!guard()) return;
    const p = pointer.current;
    const at = p && toWorld(p[0], p[1]);
    if (got.text == null) {
      const markdown = got.markdown != null;
      return addFiles(
        [
          new File([markdown ? got.markdown : got.doc], got.name, {
            type: markdown ? 'text/markdown' : 'text/plain',
          }),
        ],
        at ? [at[0] - 140, at[1] - 60] : undefined,
      );
    }
    const w = NODE_W.text,
      h = EST_H.text;
    const [cx, cy] = at || center();
    const [x, y] = freeSpot(cx - w / 2, cy - (at ? 60 : h / 2), w, h);
    const id = uid();
    record(() =>
      save(
        id,
        fresh('text', { x: snapGrid(x), y: snapGrid(y), text: got.text }),
        { create: true },
      ),
    );
    select([id]);
  };
  /** Layers copied from Figma, pasted on the canvas: a website page of
      them where the pointer is (open it in Design to edit them), the
      pictures the copy carries in the library and its fonts linked from
      Google Fonts where it has them. */
  const pasteFigma = useRef();
  pasteFigma.current = async (html) => {
    if (!guard() || !createCode) return;
    const p = pointer.current;
    const at = p && toWorld(p[0], p[1]);
    let out;
    try {
      const read = await readFigmaClipboard(html);
      out = read && figmaPage(read.message);
    } catch {
      out = null;
    }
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
    const name = (out.name || 'From Figma').slice(0, 60);
    try {
      let body = out.html;
      const urls = [
        ...new Set(
          [...body.matchAll(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g)].map(
            (m) => m[0],
          ),
        ),
      ].slice(0, MAX_PICTURES);
      if (urls.length) {
        const got = await importPictures(urls);
        urls.forEach((u, i) => {
          if (got[i]?.id) body = body.split(u).join(`facet:asset/${got[i].id}`);
        });
      }
      const links = (
        await Promise.all(
          out.fonts.slice(0, 6).map(async (f) => {
            for (const href of [fontHref(f), fontHref(f, true)])
              if (
                await fetch(href, { credentials: 'omit' }).then(
                  (r) => r.ok,
                  () => false,
                )
              )
                return href;
            return null;
          }),
        )
      ).filter(Boolean);
      const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const text = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(name)}</title>\n${links.map((h) => `<link rel="stylesheet" href="${h.replace(/&/g, '&amp;')}">\n`).join('')}<style>\n  body { margin: 0;${out.background ? ` background: ${out.background};` : ''} }\n  body > * { margin-left: auto; margin-right: auto; }\n</style>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
      const made = await createCode({
        kind: 'page',
        reason: 'import',
        name,
        text,
        note: 'Pasted from Figma',
      });
      const w = NODE_W.code,
        h = EST_H.code;
      const spot = at ? freeSpot(at[0] - w / 2, at[1] - 60, w, h) : undefined;
      record(() =>
        placeNode('code', spot, [], {
          format: 'website',
          name,
          prompt: '',
          note: 'Pasted from Figma',
          jobs: [made.job.id],
          jobId: made.job.id,
        }),
      );
      const left = out.spots
        ? ` ${out.spots === 1 ? 'One picture wasn’t' : `${out.spots} pictures weren’t`} in the copy: ${out.spots === 1 ? 'it’s a spot' : 'they’re spots'} to replace or generate in Design.`
        : '';
      toast(
        `Added ${name} from Figma as a page, ${out.layers === 1 ? 'a layer' : `${out.layers} layers`} to edit in Design.${left}`,
      );
    } catch (e) {
      toast(e.message || 'That Figma copy couldn’t be added.', { bad: true });
    }
  };
  // ⌘C, ⌘X and ⌘V on what's picked (copySelection, pasteClip), read
  // fresh by the listeners below.
  const clipboard = useRef();
  clipboard.current = { copy: copySelection, paste: pasteClip };
  useEffect(() => {
    if (!active) return;
    // Words picked on the page (a document's), a field, the chat or an open
    // drawing copy as they would anywhere.
    const own = (e) =>
      !e.target.closest?.('input,textarea,select,[contenteditable],.lv-chat') &&
      !document.querySelector('.scrim.on') &&
      !drawState().active &&
      !String(window.getSelection?.() || '').trim();
    const copy = (e) => own(e) && clipboard.current.copy(e);
    const cut = (e) => own(e) && clipboard.current.copy(e, true);
    document.addEventListener('copy', copy);
    document.addEventListener('cut', cut);
    return () => {
      document.removeEventListener('copy', copy);
      document.removeEventListener('cut', cut);
    };
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const paste = (e) => {
      if (
        e.target.closest?.(
          'input,textarea,select,[contenteditable],.lv-chat',
        ) ||
        document.querySelector('.scrim.on')
      )
        return;
      // Nodes, sections and notes copied on a canvas, this one or another.
      const clip =
        !drawState().active && readClip(e.clipboardData?.getData('text/html'));
      if (clip) {
        e.preventDefault();
        return clipboard.current.paste(clip);
      }
      const files = [...(e.clipboardData?.files || [])];
      // Layers copied from Figma: a page of them (design/figmaPaste.js).
      const html = e.clipboardData?.getData('text/html');
      if (!files.length && isFigmaHtml(html)) {
        e.preventDefault();
        return pasteFigma.current(html);
      }
      // A Lottie animation's JSON, copied from an editor or LottieFiles,
      // is pasted as its file (lottieFile.js).
      const lottie =
        !files.length && lottiePaste(e.clipboardData?.getData('text/plain'));
      if (lottie) files.push(lottie.file);
      // SVG markup, as design tools copy it, is pasted as an SVG file.
      const svg =
        !files.length && svgMarkup(e.clipboardData?.getData('text/plain'));
      if (svg)
        files.push(
          new File([svg], 'Pasted SVG.svg', { type: 'image/svg+xml' }),
        );
      // A web address brings what it points to.
      const link =
        !files.length && linkOf(e.clipboardData?.getData('text/plain'));
      if (link) {
        e.preventDefault();
        return pasteLink.current(link);
      }
      // Cells copied from a spreadsheet, or a Markdown table alone: a table
      // (tableView.jsx).
      const cells =
        !files.length && pastedGrid(e.clipboardData?.getData('text/plain'));
      if (cells) {
        e.preventDefault();
        return pasteTable.current(cells);
      }
      // Text: Markdown, or rich text with structure, as a Markdown
      // document; plain text as a Prompt.
      const words =
        !files.length &&
        pastedText(
          e.clipboardData?.getData('text/html'),
          e.clipboardData?.getData('text/plain'),
          (html) => new DOMParser().parseFromString(html, 'text/html'),
        );
      if (words) {
        e.preventDefault();
        return pasteWords.current(words);
      }
      if (!files.length) return;
      e.preventDefault();
      pasteFiles.current(files);
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const down = (e) => keys.current(e);
    const up = (e) => e.code === 'Space' && setSpace(false);
    document.addEventListener('keydown', down, true);
    document.addEventListener('keyup', up);
    return () => {
      document.removeEventListener('keydown', down, true);
      document.removeEventListener('keyup', up);
    };
  }, [active]);

  /** Saves settings someone picked on a node: they're remembered for new
      nodes of that model, and a picked ratio stops following the reference. */
  function chooseSettings(id, fields) {
    // As one undoable step.
    return record(() => pickSettings(id, fields));
  }
  function pickSettings(id, fields) {
    const model = info.get(id)?.model;
    const picked = Object.fromEntries(
      Object.entries(fields).filter(
        ([k, v]) => PREF_KEYS.includes(k) && v != null,
      ),
    );
    if (model && Object.keys(picked).length)
      setPrefs((p) => {
        const next = { ...p, [model.id]: { ...p[model.id], ...picked } };
        writePrefs(next);
        return next;
      });
    return save(id, 'ar' in fields ? { ...fields, arSet: true } : fields);
  }

  /* ---------- node actions (stable for memoised nodes) ---------- */
  const actions = useRef();
  /** The canvas as a chat's proposal organizes it (server/chat.js
      arrangeOfReply, canvasArrange.js): each group's nodes laid out where
      they were, framed as a section when it has a title (a section of
      that name is reused; one holding nothing else they leave goes), and
      what else would be in the way moved down below, as one undo step.
      `apply` false: only whether they're laid out so already. Null when
      none of its nodes are here. */
  function arrangeOf(a, apply = false) {
    const seen = new Set(),
      groups = [];
    for (const g of a?.groups || []) {
      const ids = [];
      for (const id of g.ids || []) {
        // A page in a Website node moves with the node.
        const n = byId.get(shownIn(sites.hostOf, id));
        if (n && !seen.has(n.id)) {
          seen.add(n.id);
          ids.push(n.id);
        }
      }
      if (ids.length) groups.push({ ...g, ids });
    }
    if (!groups.length) return null;
    const rects = new Map();
    for (const id of seen) {
      const r = rectOf(byId.get(id));
      // Measured where it's drawn, else as it was last drawn.
      const el = worldRef.current?.querySelector(`[data-node="${id}"]`);
      rects.set(id, { ...r, h: el?.offsetHeight || heights[id] || r.h });
    }
    const holds = new Map(
      sections.map((s) => [
        s.id,
        insideSection(s)
          .filter((o) => o.kind !== 'section')
          .map((o) => o.id),
      ]),
    );
    const named = (s) => s.name.trim().toLowerCase();
    // A group's section: one of its name there already, the one holding
    // most of its nodes.
    const used = new Map();
    groups.forEach((g, i) => {
      const t = String(g.title || '')
        .trim()
        .toLowerCase();
      if (!t) return;
      const mine = (s) =>
        holds.get(s.id).filter((id) => g.ids.includes(id)).length;
      const taken = new Set([...used.values()].map((s) => s.id));
      const best = sections
        .filter((s) => named(s) === t && !taken.has(s.id))
        .sort((p, q) => mine(q) - mine(p))[0];
      if (best) used.set(i, best);
    });
    const reused = new Set([...used.values()].map((s) => s.id));
    const emptied = sections.filter(
      (s) =>
        !reused.has(s.id) &&
        holds.get(s.id).length &&
        holds.get(s.id).every((id) => seen.has(id)),
    );
    const around = [
      ...rects.values(),
      ...emptied,
      ...[...used.values()].filter((s) =>
        holds.get(s.id).some((id) => seen.has(id)),
      ),
    ];
    const L = arrangeCanvas({
      groups,
      rects,
      edges: drawnEdges,
      origin: {
        x: Math.min(...around.map((r) => r.x)),
        y: Math.min(...around.map((r) => r.y)),
      },
    });
    const near = (p, q) =>
      Math.abs(p.x - q.x) < GRID && Math.abs(p.y - q.y) < GRID;
    const done =
      [...L.at].every(([id, p]) => near(rects.get(id), p)) &&
      L.frames.every((f) =>
        sections.some((s) => named(s) === f.title.toLowerCase() && near(s, f)),
      );
    if (!apply) return done;
    if (!guard()) return false;
    // What else is in the way: a section with what it holds, or a node.
    const box = L.box,
      M = SECTION_PAD;
    const hits = (r) =>
      r.x < box.x + box.w + M &&
      r.x + r.w > box.x - M &&
      r.y < box.y + box.h + M &&
      r.y + r.h > box.y - M - GRID;
    const gone = new Set([...reused, ...emptied.map((s) => s.id)]);
    const moving = new Map();
    for (const s of sections)
      if (!gone.has(s.id) && hits(s)) {
        moving.set(s.id, s);
        for (const o of insideSection(s))
          if (!seen.has(o.id) && !gone.has(o.id))
            moving.set(o.id, o.kind === 'section' ? o : rectOf(o));
      }
    for (const n of drawn)
      if (!seen.has(n.id) && !moving.has(n.id) && hits(rectOf(n)))
        moving.set(n.id, rectOf(n));
    const dy = moving.size
      ? Math.max(
          0,
          snapGrid(
            box.y +
              box.h +
              SECTION_HEAD * 4 -
              Math.min(...[...moving.values()].map((r) => r.y)),
          ),
        )
      : 0;
    record(() => {
      for (const [id, p] of L.at) {
        const r = rects.get(id);
        if (r.x !== p.x || r.y !== p.y) save(id, { x: p.x, y: p.y });
      }
      for (const f of L.frames) {
        const s = used.get(f.group),
          at = { x: f.x, y: f.y, w: f.w, h: f.h };
        if (s) save(s.id, at);
        else
          save(
            uid(),
            { type: 'section', name: f.title, ...at },
            { create: true },
          );
      }
      for (const s of emptied) save(s.id, {}, { remove: true });
      if (dy) for (const [id, r] of moving) save(id, { y: r.y + dy });
    });
    const kept = history.current.undo.at(-1);
    if (!narrow)
      fit(true, [
        // Room above for the sections' titles.
        ...L.frames.map((f) => ({ ...f, kind: 'section' })),
        ...[...L.at].map(([id, p]) => ({
          ...p,
          w: rects.get(id).w,
          h: rects.get(id).h,
        })),
      ]);
    const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
    toast(
      `Organized ${many(seen.size, 'node')}${L.frames.length ? ` in ${many(L.frames.length, 'section')}` : ''}`,
      {
        action: {
          label: 'Undo',
          run: () =>
            history.current.undo.at(-1) === kept
              ? travel(true)
              : toast('It changed since: undo it on the canvas with ⌘Z.', {
                  quiet: true,
                }),
        },
      },
    );
    return true;
  }
  // ⌘K's commands for this canvas. Gone with the canvas.
  if (commands)
    commands.current = {
      chatAnchor(pinned) {
        // A sibling removes the implicit single-node target. Keep its identity
        // while writing, but always check the user's actual selection.
        const open = fullRef.current?.node || '';
        const ids = open ? [open] : sels;
        const node = open || (ids.length ? chatNode : pinned?.node ?? chatNode);
        const c = node && contentOf(node);
        return { node: node || '', asset: c?.assetId || '', page: pageRef.current.sheet.id || '', open, ids };
      },
      colorTarget() {
        return !fullRef.current && chatAsset ? chatNode : null;
      },
      async markImage() {
        if (full || !editable || !guard()) return {};
        const node = chatTarget;
        const hash = location.hash;
        let file = node?.c?.assetId && (await assetOf(node.c.assetId));
        if (file?.url && isSvgAsset(file) && !file.url.startsWith('data:')) {
          const svg = await readSvg(file.url);
          if (!svg) return {};
          file = { ...file, url: svgDataUrl(svg) };
        }
        if (
          !file?.url ||
          file.kind !== 'image' ||
          location.hash !== hash ||
          fullRef.current ||
          contentOf(node.id)?.assetId !== file.id
        ) return {};
        openEditor(node.id, file, 'inpaint');
        return { id: file.id };
      },
      async saveCanvasColor(asset, page, text) {
        if (!guard() || !saveDesign || contentOf(page)?.assetId !== asset.id)
          throw Error('Reopen the SVG.');
        const { out, cur } = await saveOnNode({
          asset,
          page,
          node: page,
          text,
          guard: true,
          note: 'Subscription · color edit',
        });
        if (!out?.asset || cur?.id !== page) throw Error('Version changed.');
        return out.asset.id;
      },
      // Video edits', and the open video editor's, read when ⌘K opens.
      extra: () => [
        ...(designCommands.current?.list || []),
        ...(movieNode ? videoCommands.current?.list || [] : videoCommandList()),
      ],
      run: (key) =>
        key.startsWith('dz:')
          ? designCommands.current?.run(key)
          : key.startsWith('ve:')
            ? videoCommands.current?.run(key)
            : runVideoCommand(key),
    };
  useEffect(
    () => () => {
      if (commands) commands.current = null;
    },
    [commands],
  );
  actions.current = {
    text: editText,
    // A Markdown document edited in place (DocEditor.jsx), from a
    // double-click where it was clicked or from its Edit, until it's done.
    editDoc: (id, at) => {
      if (!guard() || !byId.get(id)) return;
      // A long one (longDocs.js) is edited whole, full screen: its node
      // holds only its opening.
      const n = byId.get(id);
      if (isLongDoc(n.c))
        return setDocFull({
          id,
          plain: !/^(MD|MARK|MDX)$/.test(docExt(n.c)),
          edit: editable && isEditableDoc(n.c),
        });
      if (!sels.includes(id)) select([id]);
      if (!at) centerOn(rectOf(byId.get(id)));
      setDocEditing({ id, ...at });
    },
    editDocDone: (id) => setDocEditing((cur) => (cur?.id === id ? null : cur)),
    // A task in a document ticked where it's read (markdown.jsx onTask),
    // its `n`th: saved as its text is, one step to undo.
    docTask: (id, n, on) => {
      const c = contentOf(id);
      if (!guard() || !c || !isEditableDoc(c) || !docWholeReady(c)) return;
      const text = docText(c);
      const next = toggleTask(text, n, on);
      if (next !== text)
        editText(id, 'text', next, {
          text,
          version: rowsRef.current.get(id)?.version,
        });
    },
    // A Markdown (or `plain` text) document full screen, on Edit for an
    // editor with the caret `at` where it was double-clicked, its inspector
    // beside it.
    fullDoc: (id, plain, at) =>
      byId.has(id) &&
      setDocFull({
        id,
        plain: !!plain,
        edit: editable && isEditableDoc(byId.get(id).c),
        at,
      }),
    docAsk: askDoc,
    askChat,
    previewText: (id, field, value) => {
      const n = byId.get(id);
      if (
        n &&
        field === (n.kind === 'text' ? 'text' : 'prompt') &&
        switchable(n)
      )
        suggestSoon(id, value);
    },
    patch: (id, fields) => guard() && chooseSettings(id, fields),
    // A table's change (tableView.jsx): `change(t, L)` → { t, L } made to
    // its latest table and layout (table.js), saved as one step, the node
    // as wide as its columns. A burst of typing in one cell (`key`) is one
    // step; `from` is the node before a drag staged it.
    tableEdit: (id, change, key = null, from = null) => {
      const c = contentOf(id);
      if (!guard() || !c || !isTableDoc(c)) return null;
      // The change made to table content `c`: its text before and after,
      // and its layout's fields.
      const made = (c) => {
        const was = docText(c);
        const t0 = readTable(was);
        const next = change(t0, layoutOf(c, t0));
        if (!next) return null;
        return {
          was,
          text: writeTable(next.t),
          fields: {
            ...layoutFields(next.L),
            w: Math.max(
              tableMinWidth({ cols: next.L.cols }),
              next.L.cols.reduce((a, b) => a + b, 0),
            ),
          },
        };
      };
      const steps = from ? [[id, from]] : undefined;
      // A long one (longDocs.js), saved as a new version of its file: one
      // change after another, each made to the table as the one before
      // left it (or as it was saved elsewhere, once that's read).
      const long = (first) => {
        const after = (longEdits.current.get(id) || Promise.resolve()).then(
          async () => {
            let now = contentOf(id);
            if (!now || !isTableDoc(now)) return;
            if (!docWholeReady(now))
              await loadDocText(now, filesRef.current?.get(now.textId));
            now = contentOf(id);
            const r = (first && now === c ? first : null) || made(now);
            if (!r) return;
            if (bytesOf(r.text) > DOC_BYTES)
              return toast(`Fil edits tables up to ${sizeWords(DOC_BYTES)}.`, {
                bad: true,
              });
            const file =
              r.text === r.was && isLongDoc(now)
                ? {}
                : isLongText(r.text)
                  ? await docFileFields(now, r.text)
                  : docFields(r.text, null, now);
            record(() => save(id, { ...file, ...r.fields }), key, steps);
          },
        );
        longEdits.current.set(
          id,
          after.catch((e) => toast(e.message, { bad: true })),
        );
        return null;
      };
      if (isLongDoc(c) || !docWholeReady(c)) return long();
      const m = made(c);
      if (!m) return null;
      const { was, text, fields } = m;
      // Saved after another change to it: made again to that one.
      const rebase = (fresh) => {
        if (!fresh || !isTableDoc(fresh) || isLongDoc(fresh)) return null;
        const r = made(fresh);
        if (!r || isLongText(r.text)) return null;
        return r.text === r.was
          ? r.fields
          : { ...docFields(r.text, null, fresh), ...r.fields };
      };
      if (text === was)
        return record(() => save(id, fields, { rebase }), key, steps);
      if (!isLongText(text))
        return record(
          () =>
            save(id, { ...docFields(text, null, c), ...fields }, { rebase }),
          key,
          steps,
        );
      // Long now: saved as its file first.
      return long(m);
    },
    // A table, calculator or document's Generate: Claude writes it
    // from what's wired into it (fillNode).
    fill: (id) => fillNode(id),
    // A table's sizes as a border's dragged, shown before they're saved.
    tableStage: (id, fields) => {
      stage({ [id]: fields });
    },
    // Choose which variant this node shows and feeds downstream.
    pick: (id, assetId) => guard() && record(() => save(id, { pick: assetId })),
    // A 3D agent's run on a node's tile (model3d/agentRuns.js).
    agentOpen: (id) => openAgentNode(id),
    agentStop: (id) => stopAgentRun(id),
    agentCarry: (id) => carryAgentRun(id),
    agentWho: () => ({ me: user?.id, nameOf }),
    agentStep: (id, asset) => agentStepNode(id, asset),
    // Its thread: the chat of its own, beside the canvas.
    agentThread: (id) => {
      const chat = (contentOf(id) || byId.get(id)?.c)?.agentChat;
      if (chat) chatBridge.current.collapse(chat);
    },
    rig: (id, asset) => postNode(id, asset, 'rig'),
    animate: (id, asset) => postNode(id, asset, 'animate'),
    tool: (id, asset, post) => toolNode(id, asset, post),
    toolMenu,
    clipMenu,
    motionMenu,
    actionMenu,
    upscale,
    'upscale-faithful': (id, asset) => upscale(id, asset, 'upscale-faithful'),
    cutout,
    splitGear,
    edit: openEditor,
    // The video editor: what nodes show added to an edit, or one opened.
    toVideo,
    openVideo: (id) => byId.has(id) && setMovieOpen(id),
    // A video edit played full screen, as a file's full view (View).
    viewVideo: (id) => {
      if (!byId.has(id)) return;
      setMovieView(id);
      setMovieOpen(id);
    },
    // A drawing opened for drawing here, or closed.
    draw: (id, on) => enterDrawing(id, on),
    exportVideo: queueExport,
    skill: turnIntoSkill,
    templateMenu,
    // A site's look, picked again before its first run (its Look chip).
    taste: (id) =>
      byId.has(id) &&
      setTastePick({
        id,
        session: uid(),
        run: true,
        draft: draftFor(id, { picture: true }),
      }),
    // "/" and "@" in a prompt: what they list, and picking one.
    mentions: mentionsFor,
    mention,
    // A new image node fed by reference `id`: variations of it, or new takes
    // inspired by it. It waits for Generate, which shows the cost.
    derive: (id, mode) =>
      addNode('image', null, [byId.get(id)], {
        ...(mode === 'inspire'
          ? { prompt: INSPIRE_PROMPT }
          : { prompt: VARY_PROMPT, n: 4 }),
      }),
    // An HTML or PDF document's original file, so the node can show it.
    attachPage: (id) => {
      if (!guard()) return;
      pageFor.current = id;
      pageInput.current.accept =
        docExt(byId.get(id)?.c || {}) === 'PDF'
          ? '.pdf,application/pdf'
          : '.html,.htm,text/html';
      pageInput.current.click();
    },
    remove,
    run,
    // A failed run on the closest model instead (RunFailure.jsx).
    fallback: (id, modelId) => guard() && retryOn(id, modelId),
    // A site part edited as its steering prompt asks.
    steer: (id, typed) => guard() && steerNode(id, typed),
    makeFinal: (id, asset, job) => guard() && makeFinal(id, asset, job),
    review: chooseReview,
    quick,
    setModel,
    optMenu,
    mediumMenu,
    uploadGlb,
    // Stop waiting for the images a page is fed; it then waits for Generate.
    unwait: (id) => guard() && save(id, { waitFor: null, waitBy: null }),
    // A page's pictures: make new ones, pick one, or stop waiting for them.
    fillPage,
    pickImage: (id, index, anchor) =>
      guard() &&
      setLibPick({ id, index, rect: anchor.getBoundingClientRect(), anchor }),
    unfill: (id) =>
      guard() && save(id, { fills: null, fillBy: null, fillPage: null }),
    // A recording node's recorder (video/recNode.js), and a screen take's
    // settings and Make video.
    recordNode: (id) =>
      guard() && recOf(byId.get(id)?.c) && setRecOpen({ id, step: 'record' }),
    // A video coming in (videoImports.js, ImportDrop.jsx): tried again,
    // stopped, or its file uploaded instead.
    importAgain: (id) => guard() && imports.again(id),
    // A video read (VideoReading.jsx): its price, then started with it (the
    // button with the price was the confirmation).
    readQuote: (id) =>
      videoRead
        ? videoRead('quote', { node: id })
        : Promise.reject(new Error('Reading isn’t available here.')),
    readStart: (id, quote) => {
      if (!guard() || !videoRead)
        return Promise.reject(new Error('Editor access is required.'));
      return videoRead('start', { node: id, quote });
    },
    // Clips (ClipsNode.jsx): priced, started into a Clips node (the button
    // with the price was the confirmation), read, played from the video,
    // kept as video edits, opened and exported.
    clipsQuote: (video, opts) =>
      videoClips
        ? videoClips('quote', { node: video, ...opts })
        : Promise.reject(new Error('Clips aren’t available here.')),
    clipsStart: (video, opts) => startClips(video, opts),
    clipsLoad: (id) =>
      videoClips
        ? videoClips('load', { item: id })
        : Promise.reject(new Error('Clips aren’t available here.')),
    clipsSource: (id) => clipsSource(id),
    clipsKeep: (id, clip, size) => keepClip(id, clip, size),
    reframe: (video, opts) => reframeVideo(video, opts),
    translateQuote: (video, lang, voice) =>
      videoTranslate
        ? videoTranslate('quote', { node: video, lang, voice: !!voice })
        : Promise.reject(new Error('Translate isn’t available here.')),
    translate: (video, opts) => translateVideo(video, opts),
    clipsOpen: (id, clipId) => openKept(id, clipId),
    clipsExport: (id, list, size) => exportClips(id, list, size),
    clipsLook: (id, look) => guard() && save(id, { look }),
    importStop: (id) => guard() && imports.stop(id),
    importUpload: (id, file) => {
      if (!guard()) return;
      if (file.size > IMPORT_MAX)
        return toast(
          `${file.name} is ${sizeOf(file.size)}: a video brought in can be up to ${sizeOf(IMPORT_MAX)}.`,
          { bad: true },
        );
      imports.upload(id, file);
    },
    recLook: (id) =>
      guard() &&
      recOf(byId.get(id)?.c) === 'screen' &&
      setRecOpen({ id, step: 'look' }),
    // A camera take's eye contact, light and colour: its full view on Edit.
    recEyes: (id) => {
      const n = byId.get(id);
      const a = n && fileShown(n);
      if (a?.kind === 'video') openEditor(id, a, 'look');
    },
    // A camera recording's takes (video/camTakes.js): one picked as its
    // section's best (any other picked there let go), and a video made of
    // them.
    takeBest: (id) => {
      const n = byId.get(id);
      if (!guard() || recOf(n?.c) !== 'camera' || !n.c.assetId) return;
      const items = nodes.map((x) => ({ id: x.id, c: x.c }));
      const key = partKey(n.c.rec);
      const { best, ...rest } = n.c.rec;
      record(() => {
        for (const x of takesIn(items, recordingOf(items, id))) {
          if (x.id === id || !x.c.rec.best || partKey(x.c.rec) !== key)
            continue;
          const { best: _, ...was } = x.c.rec;
          save(x.id, { rec: was });
        }
        save(id, { rec: best ? rest : { ...rest, best: true } });
      });
    },
    takesVideo: (id) => takesVideo(id),
    // A recording's clean voice (video/CleanUp.jsx, server/cleanVoice.js):
    // priced, started (its button with the price was the confirmation), the
    // clean take or the take as it was, used by the node, and whether each
    // new take is cleaned (on the node: every window shows the same).
    cleanQuote: (id, opts) =>
      cleanVoice
        ? cleanVoice('quote', { nodeId: id, opts })
        : Promise.reject(new Error('Clean up isn’t available here.')),
    cleanStart: (id, opts, quote) => {
      if (!guard() || !cleanVoice)
        return Promise.reject(new Error('Clean up isn’t available here.'));
      return cleanVoice('start', { nodeId: id, opts, quote });
    },
    cleanUse: (id, which) => {
      const n = byId.get(id);
      const next = n && showClean(n.c, which);
      if (!guard() || !next) return;
      record(() => save(id, { assetId: next.assetId, rec: next.rec }));
    },
    // What Studio Sound lost put back from the recording, or left out.
    cleanBack: (id, on) => {
      const n = byId.get(id);
      if (!guard() || !n?.c.rec?.clean?.back) return;
      record(() =>
        save(id, {
          rec: {
            ...n.c.rec,
            clean: { ...n.c.rec.clean, noBack: on ? undefined : true },
          },
        }),
      );
    },
    // Its video with its look, or the take as shot.
    lookUse: (id, which) => {
      const n = byId.get(id);
      const next = n && showLook(n.c, which);
      if (!guard() || !next) return;
      record(() => save(id, { assetId: next.assetId }));
    },
    cleanAuto: (id, v) => {
      const n = byId.get(id);
      if (!guard() || !recOf(n?.c)) return;
      record(() =>
        save(id, { rec: withAuto(n.c.rec, v === true ? undefined : v) }),
      );
    },
    // An image of the user's own in place of `label`, one a review would
    // make: `done` gets the library image picked or uploaded.
    ownImage: (anchor, label, done) =>
      guard() &&
      setOwnPick({
        rect: anchor.getBoundingClientRect(),
        anchor,
        label,
        done,
      }),
    varyMenu: (id, anchor) =>
      guard() &&
      setVaryPop({ id, rect: anchor.getBoundingClientRect(), anchor }),
    // The full-size view, stepping through every file on the canvas.
    full: (asset, items, route) => setFull({ asset, items: null, route }),
    // The same, from node `id`'s tile: of two nodes showing one file, its.
    fullOn: (id, asset, items, route) =>
      setFull({ asset, items: null, route, node: id }),
    // A React app's page (its path), picked on its node.
    pickPage: (id, path) =>
      setPageSel((p) => (p[id] === path ? p : { ...p, [id]: path })),
    // A page of Website node `host` picked: its tile, prompt and inspector.
    pickSite: (host, page) =>
      setSitePick((p) => (p[host] === page ? p : { ...p, [host]: page })),
    // A Website node's page, from its tile's menu: opened in Design, copied,
    // made the home page or deleted, as Pages does.
    sitePage: (what, id, asset) => {
      if (what === 'design')
        return (
          asset && guard() && setFull({ asset, designing: true, node: id })
        );
      const run =
        what === 'duplicate'
          ? duplicatePage(id)
          : what === 'home'
            ? setHomePage(id)
            : what === 'delete'
              ? deletePage(id)
              : null;
      run?.catch((e) =>
        toast(e?.message || 'That page couldn’t be changed.', { bad: true }),
      );
    },
    // A Website node's design system or data (siteHosts.js): out of it, its
    // own node beside it (its tile's menu; a drag puts it where it's let
    // go), or back in it (the button on its own node), as a step to undo.
    sitePart: (what, id) => {
      const n = byId.get(id);
      if (!n || !guard()) return;
      if (what === 'detach') {
        const host = byId.get(sitesRef.current.hostOf.get(id));
        if (!host) return;
        const [x, y] = freeSpot(
          host.x + host.w + GRID * 2,
          host.y,
          n.w,
          PART_H,
        );
        record(() => save(id, { detached: true, x, y, z: maxZ() + 1 }));
        setSels([id]);
      } else if (what === 'attach') {
        const host = sitesRef.current.detachedOf.get(id);
        if (!host) return;
        record(() => save(id, { detached: false }));
        setSitePick((p) => ({ ...p, [host]: id }));
        setSels([host]);
      }
    },
    // Site data typed into on its node.
    saveData: (asset, text, note, page) =>
      saveDataEdit(asset, text, note, page),
    // A Three.js scene's Edit in 3D: its page in the Design tab, which
    // takes its scene to the 3D editor once it has drawn.
    canOpen3d: () => editable && !!model3d,
    open3d: (id, asset) =>
      guard() &&
      byId.has(id) &&
      setFull({ asset, designing: true, node: id, panel: 'open3d' }),
    // HTML slides' Make Slides (a retired format): a Slides node wired from
    // them, made from their page when its Generate is pressed.
    makeSlides: (id) => {
      const n = byId.get(id);
      if (n)
        addNode('code', null, [n], {
          format: 'deck',
          name: 'Slides',
          w: DECK_W,
          prompt: `Slides from “${n.name}”: the same talk, slide by slide, keeping its words, numbers and pictures.`,
        });
    },
    // A site or app as a zip (a React app as a Vite project).
    download: (asset, _anchor, page = null) =>
      downloadSite(asset, page).catch((e) =>
        toast(e?.message || 'That couldn’t be downloaded. Try again.', {
          bad: true,
        }),
      ),
    // A page's link to another page of its site: that page, full size.
    page: (href, from) => {
      const a = sitePage(href, from);
      if (a) setFull({ asset: a, items: null });
      return !!a;
    },
    // The full view on its Design tab, for a page or SVG of node `id`.
    design: (id, asset, route) =>
      guard() &&
      byId.has(id) &&
      setFull({ asset, designing: true, node: id, route }),
    // Node `id`'s page or app (Edit with agent): the Design tab on its
    // Agent tab, ready to type into, or with `text` typed in (not sent:
    // its cost is asked first).
    agentEdit: (id, asset, route, text) =>
      guard() &&
      byId.has(id) &&
      setFull({
        asset,
        designing: true,
        node: id,
        route,
        panel: text ? { id: 'agent', text } : 'agent',
      }),
    canvasId: () => canvas.id,
    // A design system's component, on its own in the Design tab.
    component: (id, asset, key) =>
      guard() &&
      byId.has(id) &&
      setFull({ asset, designing: true, node: id, focus: key }),
    trashVariant: (id, assetId) => {
      const n = byId.get(id);
      const a = n && galleryOf(n).find((x) => x.id === assetId);
      if (a) trashVariant(n, a);
    },
    // Node `id` centred and whole in view, as Shift+2 fits a selection.
    reveal: (id) => {
      const n = byId.get(id);
      if (n) fit(true, [n]);
    },
    height: (id, h) => setHeights((p) => (p[id] === h ? p : { ...p, [id]: h })),
    // Node `id` renamed `name`; a site page's links follow (telling
    // `onDone` the files changed), unless one of the site's files has
    // changes not saved yet in the Design tab (`unsaved`, by node).
    // (Pages: it returns a promise of the files changed, { keys }, once the
    // site's links have followed.)
    rename: (id, name, { unsaved, onDone } = {}) => {
      setRenaming(null);
      const n = byId.get(id);
      const next = String(name ?? '')
        .trim()
        .slice(0, 60);
      if (!next || !n || next === n.name) return Promise.resolve(null);
      const done = (r) => {
        if (r?.keys?.length) onDone?.(r);
        return r || null;
      };
      // A page of a site: its address follows its name (unless it has a
      // path of its own), and so do the site's links to it, their words
      // too where they said its name.
      const sys = systemNodeFor(id);
      const site = sys ? pagesFedBy(sys.id) : [];
      if (site.some((p) => p.id === id)) {
        const from = siteSlugOf(id);
        const to = siteSlugOf(id, next);
        if (to === '' && from !== '')
          return (
            toast(
              'The site’s home page is index.html: name this page something else.',
              { bad: true },
            ),
            Promise.resolve(null)
          );
        const taken =
          to !== from &&
          site.find((p) => p.id !== id && siteSlugOf(p.id) === to);
        if (taken)
          return (
            toast(
              `${byId.get(taken.id)?.name || 'Another page'} is at ${to || 'index'}.html already: name this page something else.`,
              { bad: true },
            ),
            Promise.resolve(null)
          );
        // Its links change in every file of the site: one with changes of its
        // own would put the old ones back when it's saved.
        const waiting = [sys.id, ...site.map((p) => p.id)].filter((x) =>
          unsaved?.has(x),
        );
        if (waiting.length)
          return (
            toast(
              `Save ${waiting.map((x) => byId.get(x)?.name || 'a page').join(', ')} first: the site’s links to this page change with its name.`,
              { bad: true },
            ),
            Promise.resolve(null)
          );
        record(() => save(id, { name: next }));
        // (Pages: its <title>, when it was its name, follows it too.)
        const retitle = { id, from: n.name, to: next };
        return relinkSite(
          sys.id,
          id,
          { from, to, fromName: n.name, toName: next },
          { retitle },
        )
          .then((r) => {
            if (r && to !== from)
              toast(
                `${next} is at ${to || 'index'}.html now${r.updated ? `, and ${r.updated === 1 ? '1 page links' : `${r.updated} pages link`} to it there` : ''}.`,
                { quiet: true },
              );
            return done(r);
          })
          .catch((e) => (console.warn('Links to a renamed page', e), null));
      }
      record(() => save(id, { name: next }));
      // A page of the Design tab's Pages: its <title>, when it was its name.
      if (
        onDone &&
        !unsaved?.has(id) &&
        n.kind === 'code' &&
        !['system', 'data'].includes(n.c.format)
      )
        return editPageFile(
          id,
          (t) => renameTitle(t, n.name, next),
          `Title ${next}`,
        )
          .then((k) => done(k ? { keys: [k] } : null))
          .catch((e) => (console.warn('A renamed page’s title', e), null));
      return Promise.resolve(null);
    },
    openAsset,
    history: (id) => openHistory(id),
    switchKind: (id, kind, extra) => switchKind(id, kind, extra),
    moreKinds: (id, anchor) =>
      byId.has(id) && morePresets(anchor, byId.get(id)),
    dismissKind: (id) => setSuggests((s) => ({ ...s, [id]: null })),
  };
  const act = useFresh((type, ...args) => actions.current[type](...args), []);
  // What the chat does on the canvas (ChatPanel.jsx), fresh each render
  // behind one stable object so the chat redraws only when what it shows
  // changes, not with every pan.
  const chatBridge = useRef({});
  // The nodes a chat's answer names, in its node here as in the chat
  // (ChatPanel.jsx NodeLink): each with its picture, bringing it into view.
  const nodeLink = useFresh(
    (href, label, key) => {
      const to = /^node:([0-9a-f-]{36})$/i.exec(href)?.[1];
      if (!to) return null;
      return (
        <NodeLink
          key={key}
          n={byId.get(to) || elsewhere.get(to)}
          i={info.get(to)}
          label={label}
          onOpen={(id) => chatBridge.current.focus(id)}
        />
      );
    },
    [byId, info, elsewhere],
  );
  // What a link to Fil in a calculator opens (calcView.jsx CalcLinks): a
  // node of this canvas, on any of its pages, or a canvas, by its name.
  const calcLink = useFresh(
    (hash) => {
      const route = canvasRoute(hash);
      if (!route.id || route.chat != null) return null;
      const here = route.id === canvas.id;
      if (route.open?.node) {
        const n = here
          ? byId.get(route.open.node) || elsewhere.get(route.open.node)
          : null;
        return n
          ? {
              name: n.name,
              icon: NICON[n.kind] || 'canvas',
              color: NCOL[n.kind],
            }
          : null;
      }
      const c = here
        ? canvas
        : (canvases || []).find((x) => x.id === route.id && !x.deleted_at);
      return c ? { name: c.name || 'Untitled', icon: 'canvas' } : null;
    },
    [byId, elsewhere, canvas, canvases],
  );
  // The node the chat wants in view once it arrives (chatBridge.focus).
  const chatFocus = useRef(null);
  const [chatFocusAt, setChatFocusAt] = useState(0);
  useEffect(() => {
    // One node, or several (what a reply's canvas actions added) once
    // they're all there.
    const want = [chatFocus.current || []].flat();
    const list = want.map((id) => byId.get(id));
    if (!want.length || !loaded) return;
    if (list.some((n) => !n)) {
      // All on another page: that page first (canvasPages.js); not while
      // the video editor, a file or a document is open over this page,
      // which going there would take you out of. The chat links to it.
      const there = sheetOfId(want[0]);
      if (
        there !== undefined &&
        there !== sheet.id &&
        want.every((id) => sheetOfId(id) === there)
      ) {
        if (movieOpen || full || docFull) chatFocus.current = null;
        else goToSheet(there, { held: true });
      }
      return;
    }
    chatFocus.current = null;
    select(want);
    // The chat covers a narrow canvas: nothing to bring into view.
    if (!narrow) fit(true, list);
    // select and fit are recreated every render; these say when to act.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatFocusAt, byId, loaded]);
  chatBridge.current = {
    rowsFor: chatRows,
    apply: applyChat,
    // A reply's proposal to organize the canvas, confirmed in the chat
    // (canvasArrange.js): whether it's laid out so already, and doing it.
    arranged: (a) => arrangeOf(a) === true,
    arrange: (a) => arrangeOf(a, true),
    // A reply's canvas actions (server/chatActions.js), confirmed in the
    // chat (ChatActions.jsx): whether each is done, and doing them.
    actDone: chatActDone,
    act: applyChatActions,
    actNode: (message, ref) => actRef(message, ref),
    show: showOnCanvas,
    // A reply's video edit, confirmed in the chat (ops.js): applied, and
    // the video edit it made or changed, opened or not.
    video: (v, message) => applyChatVideo(v, message),
    // A video edit made just now isn't in byId yet: the editor opens
    // once it arrives.
    openVideo: (id) =>
      id && (byId.get(id)?.kind ?? 'movie') === 'movie' && setMovieOpen(id),
    // The video edit a reply's proposal went into, once confirmed.
    videoFor: (message) =>
      nodes.find((n) => n.kind === 'movie' && n.c.fromChat?.includes(message))
        ?.id || null,
    // A reply's capture of the screen (CaptureCard.jsx): kept on the
    // canvas, the largest a take may be, and the node it made.
    capture: {
      keep: keepCapture,
      max: FILE_MAX,
      of: (message) => nodes.find((n) => n.c.captured === message)?.id || null,
    },
    recent: recentUploads,
    blocked,
    capabilities,
    uploadOne: (file) =>
      new Promise((done) =>
        dropFiles(
          [file],
          (added) => done(added?.[0] || null),
          () => done(null),
        ),
      ),
    uploadMany: (files) =>
      new Promise((done) =>
        dropFiles(
          files,
          (added) => done(added || []),
          () => done([]),
        ),
      ),
    // A node on another page of the canvas, as a chat's link names it, and
    // the page shown, where a message's Prompt node goes (canvasPages.js).
    anywhere: (id) => elsewhere.get(id) || null,
    page: sheet.home ? null : sheet.id,
    // A node the chat put on the canvas (its message, its answer): selected
    // and brought into view as soon as it's there.
    focus: (id) => {
      chatFocus.current = id;
      setChatFocusAt(Date.now());
    },
    // A node the chat names: in the big chat, shown large over the canvas;
    // in the panel, selected and brought into view.
    open: (id) => {
      const n = byId.get(id);
      if (!n) return;
      select([id]);
      if (docked) return setPreview(id);
      fit(true, [n]);
      if (narrow) setPanels((p) => ({ ...p, left: false }));
    },
    expand: (id) => {
      location.hash = canvasHash(canvas.id, id || '');
    },
    collapse: (id) => {
      if (id) setChatId(id);
      setLtab('chat');
      setPanels((p) => ({ ...p, left: true }));
      location.hash = canvasHash(canvas.id);
    },
  };
  const myRole = members.find((m) => m.user_id === user.id)?.role || null;
  useEffect(() => {
    if (focusId) {
      const t = setTimeout(() => setFocusId(null), 300);
      return () => clearTimeout(t);
    }
  }, [focusId]);
  // A new canvas opens with its prompt selected and focused, ready to type in.
  useEffect(() => {
    // Once the canvas is on screen and measured, to bring it into view. It
    // opens hidden, so its width is read here when the observer hasn't yet.
    if (!focusNode || !loaded || !active) return;
    const w = paneRef.current?.clientWidth;
    if (!w) return;
    if (w !== W) return setW(w);
    // A node on another page of the canvas: that page first (canvasPages.js).
    const there = sheetOfId(focusNode);
    if (there !== undefined && there !== sheet.id)
      return void goToSheet(there, { held: true });
    focusNodeDone();
    const n = byId.get(focusNode);
    if (!n) return;
    select([focusNode]);
    setFocusId(focusNode);
    // In view and whole, whether it's a new canvas's prompt or a file
    // opened from the library, instead of the whole canvas fitting.
    fitted.current = { w: W, t: 0, held: true };
    fit(true, [n]);
    // select is recreated every render; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNode, loaded, byId, active, W]);
  // A site opened from somewhere else: its home page in the Design tab, the
  // canvas behind it on that page for when the Design tab is closed. A page
  // with no file yet stays on the canvas.
  useEffect(() => {
    if (!designNode || !loaded || !active) return;
    designNodeDone();
    const n = byId.get(designNode);
    const out = n && outputOf(n);
    if (!out) return;
    setFullFrom('sites');
    if (editable && designable(out)) setFull({ asset: out, designing: true });
    else setFull({ asset: out, items: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designNode, loaded, byId, active]);
  // A picture opened from a library tile on an edit tool: its node's full
  // view on Edit, on that tool (Layers keeps its layers on the node).
  useEffect(() => {
    if (!editFile || !loaded || !active) return;
    editFileDone();
    const a = assetById.get(editFile.id);
    if (a?.kind === 'image' && editable && nodeOf(a))
      openEditor(nodeOf(a).id, a, editFile.tool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editFile, loaded, byId, active]);

  /* ---------- the address ---------- */
  // The screen over the canvas and the address follow each other
  // (#canvas/<id>/video/<node>, canvasLinks.js): a link opens its screen,
  // and Back and Forward close and open it again; opening one here is a
  // step Back closes, and moving on in it (another file, another tab)
  // changes the address in place.
  const placeKey = (o) =>
    o ? `${o.screen}/${o.node}${o.file ? '/' + o.file : ''}` : '';
  const isScreen = (key) => !!key;
  /** Node `n`'s files, as the full view steps through them, and the one
      it shows (its picked run's, else its own file). */
  const filesOfNode = (n) =>
    canvasFiles.filter((a) => fileNode.get(a.id) === n.id);
  const fileShown = (n) =>
    (OUTPUTS.includes(n.kind) && outputOf(n)) ||
    filesOfNode(n)[0] ||
    (fileOn(n.c) && assetById.get(fileOn(n.c))) ||
    null;
  /** The screen shown over the canvas as a link names it: null for none,
      undefined for one without a link (a version just saved and not on
      the canvas yet). */
  function screenShown() {
    if (docFull)
      return byId.has(docFull.id)
        ? { screen: 'doc', node: docFull.id }
        : undefined;
    if (full) {
      const at = fullAt?.of === full ? fullAt : null;
      const a = at?.asset || full.asset;
      const mode =
        at?.mode ||
        (full.designing ? 'design' : full.editing ? 'edit' : 'view');
      if (!a) return undefined;
      const node =
        (full.node &&
          isOnNode(contentOf(full.node), a, { jobOf, madeFrom }) &&
          full.node) ||
        fileNode.get(a.id) ||
        nodeOf(a)?.id;
      if (!node || !byId.has(node)) return undefined;
      if (mode === 'design') return { screen: 'design', node };
      // One of its node's files other than the one it shows, by its id.
      const out = fileShown(byId.get(node));
      const other = out && out.id !== a.id && isId(a.id);
      // A 3D model's editor is its Edit too.
      return {
        screen: mode === 'edit' || mode === 'model' ? 'edit' : 'view',
        node,
        ...(other ? { file: a.id } : {}),
      };
    }
    // A video edit's View is its node's view; Edit, the video editor.
    if (movieOpen)
      return {
        screen: movieView === movieOpen ? 'view' : 'video',
        node: movieOpen,
      };
    return null;
  }
  // Each screen closes as its ✕ closes it (saving what's typed, asking
  // about unsaved Design changes) when the address leaves it.
  const [closeAsk, setCloseAsk] = useState(0);
  /** Opens the screen link `o` names (null: none): whether it could;
      'canvas' when it's the canvas itself, a node brought into view. */
  function openScreen(o) {
    // A page of the canvas: open on it already (canvasPages.js).
    if (o?.screen === 'node' && isSheet(contentOf(o.node))) return 'canvas';
    // A node, or for the canvas itself a section too.
    const sec = o?.screen === 'node' && secById.get(o.node);
    const n = o && (byId.get(o.node) || sec);
    if (o && !n) return false;
    if (!o || o.screen === 'node') {
      if (isScreen(shownKey)) {
        closing.current = shownKey;
        setCloseAsk((k) => k + 1);
      }
      if (!o) return true;
      if (sec) {
        select([]);
        setSecSel(sec.id);
      } else {
        select([n.id]);
        setFocusId(n.id);
      }
      fitted.current = { w: W, t: 0, held: true };
      fit(true, [n]);
      return 'canvas';
    }
    if (
      o.screen === 'video' ||
      (o.screen === 'view' && n.kind === 'movie' && !o.file)
    ) {
      if (n.kind !== 'movie') return false;
      setFull(null);
      setDocFull(null);
      setMovieView(o.screen === 'view' ? n.id : null);
      setMovieOpen(n.id);
      return true;
    }
    if (o.screen === 'doc') {
      const i = info.get(n.id);
      if (n.kind !== 'doc' || n.c.url || i?.page || i?.pdf) return false;
      setFull(null);
      setMovieOpen(null);
      setDocFull({
        id: n.id,
        plain: !/^(MD|MARK|MDX)$/.test(docExt(n.c)),
        edit: editable,
      });
      return true;
    }
    const a = linkFile(o, n);
    if (!a) return false;
    setMovieOpen(null);
    setDocFull(null);
    if (o.screen === 'design' && editable && designable(a))
      setFull({ asset: a, designing: true, node: n.id });
    else if (
      o.screen === 'edit' &&
      editable &&
      (a.kind === 'image' || a.kind === 'video' || (a.kind === '3d' && model3d))
    )
      setFull({ asset: a, editing: true, node: n.id });
    else setFull({ asset: a, items: null, node: n.id });
    return true;
  }
  /** The file link `o` opens full screen, of its node `n`: the one named,
      else what the node shows. */
  const linkFile = (o, n) =>
    (o.file && filesOfNode(n).find((f) => f.id === o.file)) || fileShown(n);
  // The screen as the address last had it (placeKey), or undefined until
  // the canvas has opened on it.
  const linkPlaced = useRef(undefined);
  // A screen asked to close by the address, until it has; and the one the
  // address opens next, once it has.
  const closing = useRef(null),
    nextScreen = useRef(null),
    opening = useRef(null);
  const linkKey = placeKey(open);
  const shown = screenShown();
  const shownKey = shown === undefined ? undefined : placeKey(shown);
  /** Opens the screen link `o` names, or says it's gone and shows the
      canvas's own address. */
  function applyLink(o) {
    const ok = openScreen(o);
    if (ok === true) return void (opening.current = { from: shownKey });
    // Gone from the canvas, or the canvas itself: its address then.
    if (!ok)
      toast(
        `That ${o.screen === 'video' ? 'video edit' : o.screen === 'doc' ? 'document' : 'node'} isn’t on this canvas any more.`,
        { quiet: true },
      );
    linkPlaced.current = '';
    setAddress(canvasHash(canvas.id));
  }
  // Edit, Design and a document open on Edit once it's known this can be
  // edited, so their links wait for that, a few seconds at most.
  const [roleWait, setRoleWait] = useState(true);
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => setRoleWait(false), 3000);
    return () => clearTimeout(t);
  }, [loaded]);
  const waitsForRole =
    ['edit', 'design', 'doc'].includes(open?.screen) && !roleKnown && roleWait;
  // An SVG opens in Design from its markup, which comes a moment after the
  // canvas's files (Workspace's showSvgs), so its Design link waits for
  // it, a few seconds at most (then it opens on View).
  const designFile =
    open?.screen === 'design' && editable && byId.has(open.node)
      ? linkFile(open, byId.get(open.node))
      : null;
  const svgDue = isSvgAsset(designFile) && !designFile.url;
  const [svgGaveUp, setSvgGaveUp] = useState(null);
  useEffect(() => {
    if (!svgDue) return;
    const t = setTimeout(() => setSvgGaveUp(linkKey), 8000);
    return () => clearTimeout(t);
  }, [svgDue, linkKey]);
  const waitsForSvg = svgDue && svgGaveUp !== linkKey;
  useEffect(() => {
    if (!active || !loaded || !W || linkKey === linkPlaced.current) return;
    // Edit, Design and a document once it's known this can be edited; an
    // SVG's Design once its markup has come.
    if (waitsForRole || waitsForSvg) return;
    // On another page of the canvas: that page first (canvasPages.js), a
    // page's own link opening it as it was left.
    const there = open ? sheetOfId(open.node) : undefined;
    if (there !== undefined && there !== sheet.id)
      return void goToSheet(there, { held: !isSheet(contentOf(open.node)) });
    linkPlaced.current = linkKey;
    nextScreen.current = null;
    // A video edit's View and Edit are one screen, and so are View's files:
    // it stays open (which someone followed moves through).
    if (
      movieOpen &&
      movieOpen === open?.node &&
      !open.file &&
      (open.screen === 'view' || open.screen === 'video')
    )
      return setMovieView(open.screen === 'view' ? movieOpen : null);
    if (
      full &&
      (shown?.screen === 'view' || shown?.screen === 'edit') &&
      open?.screen === shown.screen &&
      byId.get(open.node)?.kind !== 'movie'
    )
      return applyLink(open);
    // Another screen shown (Back or Forward from one to another): it
    // closes as its ✕ closes it first, saving what's typed.
    if (isScreen(shownKey) && open && open.screen !== 'node') {
      closing.current = shownKey;
      nextScreen.current = open;
      setCloseAsk((k) => k + 1);
      return;
    }
    applyLink(open);
    // applyLink is recreated every render; only these changes matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkKey, active, loaded, W, waitsForRole, waitsForSvg, sheet.id]);
  useEffect(() => {
    // Waiting for the screen the address left to close (it stays when
    // asked to keep unsaved changes, until it moves on).
    if (closing.current && shownKey !== closing.current) closing.current = null;
    if (opening.current) {
      if (shownKey === opening.current.from) return;
      opening.current = null;
    }
    if (!active || !loaded || linkPlaced.current === undefined) return;
    if (shownKey === undefined || shownKey === linkPlaced.current) return;
    if (closing.current || (nextScreen.current && !isScreen(shownKey))) return;
    // The address has gone elsewhere (the Sites page, from Design's menu).
    if (canvasRoute(location.hash).id !== canvas.id) return;
    const was = linkPlaced.current;
    linkPlaced.current = shownKey;
    // Opened over the canvas: a step Back closes.
    if (isScreen(shownKey))
      return setAddress(screenHash(canvas.id, shown), { push: !isScreen(was) });
    // Back on the canvas's own address (the big chat's while it's docked).
    const here = shown ? screenHash(canvas.id, shown) : null;
    if (!isScreen(was))
      return setAddress(
        here || canvasHash(canvas.id, docked ? chatUnder.current : undefined),
      );
    // A screen closed: back to what it was opened over (the big chat).
    // (window.history: `history` here is the canvas's undo.)
    const from = window.history.state?.filFrom;
    const under = from && canvasRoute(from);
    leaveFor(
      here ||
        (under?.id === canvas.id && !under.open ? from : canvasHash(canvas.id)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey, active, loaded]);
  // The screen the address went on to, once the one before has closed.
  useEffect(() => {
    if (!nextScreen.current) return;
    if (shownKey !== undefined && !isScreen(shownKey)) {
      const o = nextScreen.current;
      nextScreen.current = null;
      applyLink(o);
    } else if (shownKey !== closing.current) nextScreen.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey]);
  // The tab's title: the canvas's name, and the screen over it.
  useEffect(() => {
    if (!active) return;
    const n = shown && byId.get(shown.node);
    document.title = tabTitle(n?.name, canvas.name);
  }, [active, shown?.node, shown?.screen, byId, canvas.name]);

  function onDragOver(e) {
    const types = e.dataTransfer.types;
    if (
      !editable ||
      !(types.includes('Files') || types.includes('text/x-asset'))
    )
      return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setFileDrop(true);
    const drive = driveAt(e.target)?.id || null;
    if (drive !== driveOver) setDriveOver(drive);
  }
  function onDrop(e) {
    setFileDrop(false);
    setDriveOver(null);
    if (!editable) return;
    // Taken by what it was dropped on.
    if (e.defaultPrevented) return;
    e.preventDefault();
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    const id = e.dataTransfer.getData('text/x-asset');
    // Onto a Drive: everything dropped goes in it, folders as folders.
    const drive = driveAt(e.target);
    if (drive) {
      if (id) return assetIntoDrive(drive.id, assetById.get(id));
      return dropIntoDrive(drive.id, dropEntries(e.dataTransfer));
    }
    if (id) {
      const a = assetById.get(id);
      if (a) addAsset(a, [wx - 140, wy - 60]);
      return;
    }
    // A folder is read from its entry, which lasts only while the drop does.
    const dropped = dropEntries(e.dataTransfer);
    const folders = dropped
      .filter((d) => d.entry?.isDirectory)
      .map((d) => d.entry);
    const files = folders.length
      ? dropped
          .filter((d) => !d.entry?.isDirectory && d.file)
          .map((d) => d.file)
      : [...e.dataTransfer.files];
    if (files.length) addFiles(files, [wx - 140, wy - 60]);
    if (folders.length) addFolders(folders, [wx - NODE_W.code / 2, wy - 60]);
  }

  /** The chat beside the canvas, open with `text` in its box and nodes
      `mentions` mentioned, for you to send. */
  function askChat(text, mentions = []) {
    setChatDraft({ id: uid(), text, mentions });
    setLtab('chat');
    if (!docked) setPanels((p) => ({ ...p, left: true }));
  }

  /* ---------- render ---------- */
  const edited = useMemo(() => {
    let t = canvas.created_at;
    for (const r of rows.values()) if (r.updated_at > t) t = r.updated_at;
    return t;
  }, [rows, canvas.created_at]);
  const selNodes = sels.map((id) => byId.get(id)).filter(Boolean);
  /** Website node `h` as Node and the inspector show it (siteHosts.js):
      its pages, home first, and its parts (its design system, its data),
      each its node, state and file; the page or part picked; the site's
      name (its design system's, else the node's). Null for any other
      node. */
  const websiteOf = (h) => {
    const ids = h && sites.pagesOf.get(h.id);
    if (!ids) return null;
    const sys = systemNodeFor(h.id);
    const of = (list) =>
      list
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((p) => ({
          id: p.id,
          name: p.name,
          node: p,
          info: info.get(p.id),
          asset: outputOf(p),
        }));
    const sysName = sys
      ? (byId.get(sys.id)?.name || '')
          .replace(/\s+(design\s+)?system$/i, '')
          .trim()
      : '';
    return {
      frame: h,
      pages: of(ids),
      parts: of(sites.partsOf.get(h.id) || []),
      pick: pickOf(h.id),
      name: sysName || h.name,
    };
  };
  // What the inspector shows: a Website node's picked page.
  const inspected = [
    ...new Set(
      selNodes.map((n) =>
        sites.pagesOf.has(n.id) ? byId.get(pickOf(n.id)) || n : n,
      ),
    ),
  ];
  const inspectedSite = selNodes.length === 1 ? websiteOf(selNodes[0]) : null;
  // The Version history follows the node picked, as Figma's panel does, and
  // closes when there's no one node.
  const inspectedOne = inspected.length === 1 ? inspected[0].id : null;
  useEffect(() => {
    if (!hist || inspectedOne === hist) return;
    setViewingVer(null);
    setHist(inspectedOne);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectedOne]);

  const S = viewRef.current;
  const g = 24 * view.k;
  const host = hostRef.current;
  // Big canvases draw only the nodes and links near the view
  // (canvasCull.js), in steps as it moves; while it glides, those where it
  // was too, and what's between.
  const cullAt = drawn.length >= CULL_FROM ? cullStep(view, W, H) : '';
  const cullWas = useRef(null);
  const cullBox = useMemo(() => {
    if (!cullAt) return null;
    const a = cullArea(cullAt);
    return anim ? spanOf(cullWas.current, a) : a;
  }, [cullAt, anim]);
  useEffect(() => {
    if (!anim) cullWas.current = cullBox;
  }, [cullBox, anim]);
  // Always drawn: what's picked, renamed, edited or brought into focus,
  // and one being typed in or playing.
  const keepDrawn = [
    ...sels,
    dropOn,
    renaming,
    docEditing?.id,
    switcher?.id,
    drawNode?.id,
    focusId && shownIn(sites.hostOf, focusId),
  ]
    .filter(Boolean)
    .join(' ');
  const shownNodes = useMemo(() => {
    if (!cullBox) return drawn;
    const keep = new Set(keepDrawn.split(' '));
    const busy = [
      document.activeElement,
      ...(worldRef.current?.querySelectorAll('video, audio') || []),
    ];
    for (const el of busy) {
      const id =
        (el === document.activeElement || el?.paused === false) &&
        el?.closest?.('[data-node]')?.dataset.node;
      if (id) keep.add(id);
    }
    return drawn.filter(
      (n) => keep.has(n.id) || nearArea(cullBox, n.x, n.y, n.w, heights[n.id]),
    );
  }, [drawn, cullBox, heights, keepDrawn]);
  // A drawing being drawn keeps its ring's width on screen (draw.css):
  // the zoom on it alone, as on sections.
  useLayoutEffect(() => {
    if (drawNode)
      worldRef.current
        ?.querySelector(`[data-node="${drawNode.id}"]`)
        ?.style.setProperty('--cvk', view.k);
  }, [drawNode, view.k]);
  const shownEdges = useMemo(() => {
    if (!cullBox) return drawnEdges;
    return drawnEdges.filter((ed) => {
      const a = byId.get(ed.from),
        b = byId.get(ed.to);
      return a && b && linkNear(cullBox, a.x + a.w, midY(a), b.x, midY(b));
    });
    // (midY reads heights.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawnEdges, cullBox, byId, heights]);
  // The minimap: the nodes and sections as they're laid out, in a box of
  // their own that only changes with them, fitted with the view into the
  // minimap by one transform. Heights as last measured: nothing is read
  // from the page, since this runs on every frame of a pan.
  const miniBoard = useMemo(() => {
    if (!mini) return null;
    const rects = drawn.map((n) => ({
      n,
      r: { x: n.x, y: n.y, w: n.w, h: heights[n.id] || EST_H[n.kind] },
    }));
    const all = [...rects.map((o) => o.r), ...sections];
    if (!all.length) return { rects, all, s: 1, ox: 0, oy: 0 };
    const x0 = Math.min(...all.map((r) => r.x)) - 40,
      y0 = Math.min(...all.map((r) => r.y)) - 40,
      x1 = Math.max(...all.map((r) => r.x + r.w)) + 40,
      y1 = Math.max(...all.map((r) => r.y + r.h)) + 40;
    const s = Math.min(200 / (x1 - x0), 120 / (y1 - y0));
    return {
      rects,
      all,
      s,
      ox: (200 - (x1 - x0) * s) / 2 - x0 * s,
      oy: (120 - (y1 - y0) * s) / 2 - y0 * s,
      x0,
      y0,
      x1,
      y1,
    };
  }, [mini, drawn, sections, heights]);
  const miniData = (() => {
    if (!miniBoard || !host) return null;
    const Wd = W || host.clientWidth,
      Hd = H || host.clientHeight;
    const vx = (padL - S.tx) / S.k,
      vy = -S.ty / S.k,
      vw = (Wd - padL - padR) / S.k,
      vh = Hd / S.k;
    const b = miniBoard;
    const x0 = Math.min(vx - 40, b.x0 ?? vx - 40),
      y0 = Math.min(vy - 40, b.y0 ?? vy - 40),
      x1 = Math.max(vx + vw + 40, b.x1 ?? vx + vw + 40),
      y1 = Math.max(vy + vh + 40, b.y1 ?? vy + vh + 40);
    const s = Math.min(200 / (x1 - x0), 120 / (y1 - y0)),
      ox = (200 - (x1 - x0) * s) / 2 - x0 * s,
      oy = (120 - (y1 - y0) * s) / 2 - y0 * s;
    // From the board's own box to this one.
    const f = s / b.s;
    return {
      s,
      ox,
      oy,
      vx,
      vy,
      vw,
      vh,
      board: `translate(${(ox - b.ox * f).toFixed(2)} ${(oy - b.oy * f).toFixed(2)}) scale(${f.toFixed(4)})`,
    };
  })();
  const miniGo = (e) => {
    if (!miniData) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wx =
        (((e.clientX - r.left) / r.width) * 200 - miniData.ox) / miniData.s,
      wy = (((e.clientY - r.top) / r.height) * 120 - miniData.oy) / miniData.s;
    setView({
      k: S.k,
      tx: padL + (host.clientWidth - padL - padR) / 2 - wx * S.k,
      ty: host.clientHeight / 2 - wy * S.k,
    });
  };
  const fileMenu = (anchor) =>
    openMenu(
      anchor,
      [
        { h: 'Canvas' },
        { v: 'new', label: 'New canvas', icon: 'plus', disabled: !editable },
        {
          v: 'dup',
          label: 'Duplicate canvas',
          icon: 'dup',
          disabled: !editable || !duplicateCanvas,
        },
        // A page of its own on this canvas, as Figma's (canvasPages.js).
        { v: 'page', label: 'New page', icon: 'file', disabled: !editable },
        ...(deleteCanvas
          ? [
              { sep: 1 },
              {
                v: 'delete',
                label: 'Delete canvas…',
                icon: 'trash',
                danger: 1,
              },
            ]
          : []),
        { sep: 1 },
        ...canvases.map((c) => ({
          v: 'go:' + c.id,
          label: c.name,
          on: c.id === canvas.id,
        })),
      ],
      (v) => {
        if (v === 'new') newCanvas();
        if (v === 'page') addSheet();
        if (v === 'dup') duplicateCanvas(canvas);
        if (v === 'delete') deleteCanvas();
        if (v.startsWith('go:')) openCanvas(v.slice(3));
      },
    );
  const zoomMenu = (anchor) =>
    openMenu(
      anchor,
      [
        { v: 'in', label: 'Zoom in', kbd: '⌘ +' },
        { v: 'out', label: 'Zoom out', kbd: '⌘ −' },
        { v: 'fit', label: 'Zoom to fit', kbd: '⇧ 1' },
        {
          v: 'sel',
          label: 'Zoom to selection',
          kbd: '⇧ 2',
          disabled: !sels.length,
        },
        { sep: 1 },
        ...[0.5, 1, 2].map((z) => ({
          v: z,
          label: z * 100 + '%',
          kbd: z === 1 ? '⇧ 0' : undefined,
          on: Math.abs(view.k - z) < 0.01,
        })),
      ],
      (v) => {
        if (v === 'in') zoomCenter(1.25);
        else if (v === 'out') zoomCenter(0.8);
        else if (v === 'fit') fit(true);
        else if (v === 'sel') fit(true, selNodes);
        else zoomCenter(v / viewRef.current.k);
      },
    );

  // The canvas's nodes as they are, for chats' cards of links to them.
  const chatNodesNow = useRef(byId);
  chatNodesNow.current = byId;

  /* ---------- what recordings' clean voices lost (video/lostWords.js) ---------- */
  // Kept on each recording with that clean sound, not an undo step, and heard
  // wherever its file plays here (video/backOver.js).
  function lostOnNodes(raw, clean, got) {
    let said = false;
    for (const n of nodes) {
      const pair = n.kind === 'asset' ? cleanPair(n.c) : null;
      if (!pair || pair.raw !== raw || pair.clean !== clean) continue;
      const next = withNodeLost(contentOf(n.id) || n.c, clean, got);
      if (!next) continue;
      save(n.id, { rec: next.rec });
      said = true;
    }
    return said;
  }
  const lostTimeline = (id) => contentOf(id)?.timeline;
  const lostList = !editable
    ? []
    : nodesToCheck(
        nodes,
        (id) =>
          edges
            .filter((e) => e.from === id && byId.get(e.to)?.kind === 'movie')
            .map((e) => e.to),
        lostTimeline,
      );
  useLostNodes(lostList, {
    timeline: lostTimeline,
    track: async (nodeId, file) =>
      (await captions('load', { nodeId, file })).track,
    url: (id) => assetById.get(id)?.url || null,
    asset: (id) => assetById.get(id) || null,
    // (An open editor checks its own, and nothing's read over what's playing.)
    hold: () =>
      !!movieOpen ||
      !captions ||
      document.hidden ||
      [...document.querySelectorAll('audio, video')].some(
        (m) => !m.paused && !m.muted,
      ),
    land: (item, got) => {
      if (lostOnNodes(item.raw, item.clean, got) && got.back.length)
        toast(
          `Clean voice took out ${got.back.map(lostSaid).join(', ')} in ${item.name || 'a recording'}. ${got.back.length === 1 ? 'It plays' : 'They play'} from your recording.`,
          { quiet: true },
        );
    },
  });
  useEffect(() => {
    noteBacks(
      nodes.flatMap((n) => {
        const b = n.kind === 'asset' ? backOfNode(n.c) : null;
        return b ? [b] : [];
      }),
      (id) => filesRef.current?.get(id)?.url || null,
    );
  }, [nodes]);
  useEffect(() => () => noteBacks([]), []);

  /* ---------- recordings' clean voice ---------- */
  // A clean up names its run on its node while it's on its way, and the
  // server puts the clean sound on the node when it's done. One that
  // failed, or was done while its node couldn't be saved, is looked at
  // here every few seconds (server/cleanVoice.js status) and finished.
  const cleaning =
    editable && cleanVoice
      ? nodes
          .filter((n) => n.kind === 'asset' && recOf(n.c) && n.c.rec?.job)
          .map((n) => `${n.id}:${n.c.rec.job}`)
      : [];
  const cleaningKey = cleaning.join(',');
  useEffect(() => {
    if (!cleaningKey) return;
    let off = false;
    const look = async () => {
      for (const pair of cleaningKey.split(',')) {
        const [id, job] = pair.split(':');
        const s = await cleanVoice('status', { nodeId: id, job }).catch(
          () => null,
        );
        const n = byIdRef.current.get(id);
        if (off || !s || !n || n.c.rec?.job !== job) continue;
        if (s.status === 'failed') {
          save(id, {
            rec: {
              ...n.c.rec,
              job: undefined,
              err: s.error || 'It couldn’t be cleaned up.',
            },
          });
          toast(
            `${n.name} couldn’t be cleaned up: ${s.error || 'try again'}.`,
            { bad: true },
          );
        } else if (s.status === 'completed') {
          const done = landClean(n.c, {
            file: s.from,
            id: s.asset,
            opts: s.opts,
            job,
          });
          save(
            id,
            done
              ? { assetId: done.assetId, rec: done.rec }
              : { rec: { ...n.c.rec, job: undefined } },
          );
        }
      }
    };
    const t = setInterval(look, 5000);
    return () => {
      off = true;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleaningKey]);

  // A file kept without a place on the canvas: a recording's, its node saying
  // what it's become.
  const uploadTake = (file, onProgress) =>
    new Promise((done) =>
      dropFiles(
        [file],
        (added) => done(added?.[0] || null),
        () => done(null),
        { quiet: true, onProgress },
      ),
    );

  /* ---------- Drives ---------- */
  // Files on their way into each Drive (DriveNode.jsx), by its id:
  // [{ path, sent, total }].
  const [driveUps, setDriveUps] = useState({});
  // The Drive files are dragged over, by its id.
  const [driveOver, setDriveOver] = useState(null);
  // Folders being zipped to download (driveZip.js), by Drive and path
  // ("<id>\n<path>"): how far each is, and what stops it.
  const [driveZips, setDriveZips] = useState({});
  const driveZipStops = useRef({});
  // The Drive a file picker is choosing for.
  const drivePick = useRef(null);
  const driveFilesIn = useRef(null);
  const driveFolderIn = useRef(null);
  // The + menu's Import › From a folder.
  const importFolderIn = useRef(null);
  // Entries just saved, by Drive, put in together a moment later: a
  // folder's files finish one after another.
  const driveDone = useRef({});
  /** The Drive node an element is in, or null. */
  const driveAt = (target) => {
    const id = target?.closest?.('[data-node]')?.dataset.node;
    const n = id && byId.get(id);
    return n?.kind === 'drive' ? n : null;
  };
  /** Files `items` ([{ file, path }], drive.js drivePaths) uploaded into
      Drive `id`: listed as they go up, each put in once it's stored (a
      name already there gets a number). As many as its list holds; the rest
      are said. */
  async function addToDrive(id, items) {
    // One made a moment ago (postDriveFiles) isn't drawn yet.
    const made = contentOf(id);
    const n =
      byId.get(id) ||
      (isDrive(made) ? { kind: 'drive', name: made.name, c: made } : null);
    // What it added ({ id, path, size }), for the chat's ZIP (applyChatActions).
    const added = [];
    if (!guard() || n?.kind !== 'drive' || !items.length) return added;
    if (!uploadDrive)
      return (toast('Files can’t be added here.', { bad: true }), added);
    const c = contentOf(id) || n.c;
    const going = driveUps[id] || [];
    const taken = new Set([
      ...driveFiles(c).map((f) => f.path),
      ...going.map((u) => u.path),
    ]);
    const list = items.map((x) => {
      const path = freePath(taken, x.path);
      taken.add(path);
      return { ...x, path };
    });
    // A Drive's list is kept in its node, which holds so much.
    const ahead = [
      ...driveFiles(c),
      ...going.map((u) => ({
        id: '00000000-0000-0000-0000-000000000000',
        path: u.path,
        size: 1e10,
      })),
    ];
    const fits = roomFor(
      ahead,
      list.map((x) => x.path),
    );
    if (fits < list.length) {
      toast(
        fits
          ? `Only ${fits} of these ${list.length} files fit in ${n.name}. Zip the folder, or drop the rest into another Drive.`
          : `${n.name} is full. Zip the folder, or add another Drive.`,
        { bad: true },
      );
      list.length = fits;
      if (!fits) return added;
    }
    setDriveUps((u) => ({
      ...u,
      [id]: [
        ...(u[id] || []),
        ...list.map((x) => ({ path: x.path, sent: 0, total: x.file.size })),
      ],
    }));
    const settle = (path) =>
      setDriveUps((u) => ({
        ...u,
        [id]: (u[id] || []).filter((x) => x.path !== path),
      }));
    const flush = () => {
      const done = driveDone.current[id];
      delete driveDone.current[id];
      const now = contentOf(id);
      // Deleted meanwhile: the files stay in the library.
      if (!done?.list.length || !now) return;
      save(id, { files: [...driveFiles(now), ...done.list] });
    };
    try {
      const { failed } = await uploadDrive(list, {
        onProgress: ({ path, sent, total }) =>
          setDriveUps((u) => ({
            ...u,
            [id]: (u[id] || []).map((x) =>
              x.path === path
                ? { ...x, sent: sent ?? x.sent, total: total ?? x.total }
                : x,
            ),
          })),
        onDone: ({ asset, path }) => {
          const d = (driveDone.current[id] ||= { list: [], t: 0 });
          d.list.push({ id: asset.id, path, size: asset.size_bytes });
          added.push({ id: asset.id, path, size: asset.size_bytes });
          clearTimeout(d.t);
          d.t = setTimeout(flush, 250);
          settle(path);
        },
      });
      for (const f of failed) settle(f.path);
      if (failed.length)
        toast(
          failed.length === 1
            ? `${driveName(failed[0].path)}: ${failed[0].error}`
            : `${failed.length} files weren’t added. ${failed[0].error}`,
          { bad: true },
        );
    } catch (e) {
      for (const x of list) settle(x.path);
      fail(e);
    }
    return added;
  }
  /** What was dropped on Drive `id` (folderHost.js dropEntries): files at
      their names, folders read with what's in them (never what a project
      installs or hides: readFolder), at their paths. */
  async function dropIntoDrive(id, dropped) {
    const items = [];
    for (const d of dropped) {
      if (d.entry?.isDirectory) {
        const read = await readFolder(d.entry).catch(() => null);
        if (!read) {
          toast(`${d.entry.name} couldn’t be read.`, { bad: true });
          continue;
        }
        if (read.partial)
          toast(
            `${d.entry.name} has more files than can be read at once: its first ${read.files.length.toLocaleString()} are added.`,
          );
        items.push(
          ...read.files.map((f) => ({
            file: f.file,
            path: `${d.entry.name}/${f.path}`,
          })),
        );
      } else if (d.file) items.push({ file: d.file, path: d.file.name });
    }
    return addToDrive(id, drivePaths(items));
  }
  /** Library file `a` dragged onto Drive `id`: a Drive file goes in as it
      is; anything else is copied in as a file of its own. */
  async function assetIntoDrive(id, a) {
    const c = contentOf(id);
    if (!a || !c || !guard()) return;
    if (a.kind === 'file') {
      if (driveFiles(c).some((f) => f.id === a.id))
        return toast(
          `${a.name} is in ${byId.get(id)?.name || 'this Drive'} already.`,
          { quiet: true },
        );
      return save(id, {
        files: [
          ...driveFiles(c),
          {
            id: a.id,
            path: freePath(new Set(driveFiles(c).map((f) => f.path)), a.name),
            size: a.size_bytes,
          },
        ],
      });
    }
    try {
      const r = await fetch(a.url);
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      await addToDrive(id, [
        { file: new File([blob], a.name, { type: blob.type }), path: a.name },
      ]);
    } catch {
      toast(`${a.name} couldn’t be copied into the Drive.`, { bad: true });
    }
  }
  /** Drive file `f` saved to this computer. */
  async function driveDownload(f) {
    try {
      const url = (await driveSign([f.id])).get(f.id);
      if (!url)
        throw new Error(
          'That file can’t be downloaded: it was deleted, or it’s in the Trash.',
        );
      startDownload(url);
    } catch (e) {
      toast(e.message, { bad: true });
    }
  }
  /** Folder `path` in Drive `id` saved as one ZIP under its name, made
      here (driveZip.js), each file fetched from its own link. */
  async function driveZipFolder(id, path) {
    const key = id + '\n' + path;
    if (driveZipStops.current[key]) return;
    const all = driveFiles(contentOf(id) || byId.get(id)?.c).filter((f) =>
      f.path.startsWith(path + '/'),
    );
    const list = all.filter((f) => !assetById.get(f.id)?.archived);
    const name = driveName(path) || 'Folder';
    if (!list.length)
      return toast(
        `Nothing in ${name} can be downloaded: its files are in the Trash.`,
        { quiet: true },
      );
    const stop = new AbortController();
    driveZipStops.current[key] = stop;
    setDriveZips((z) => ({
      ...z,
      [key]: { got: 0, total: 0, done: 0, count: list.length },
    }));
    // Told as each piece arrives; shown a few times a second.
    let shown = 0;
    const onProgress = (p) => {
      const t = performance.now();
      if (t - shown < 200 && p.done < p.count) return;
      shown = t;
      setDriveZips((z) => (z[key] ? { ...z, [key]: p } : z));
    };
    try {
      const links = await driveSign(list.map((f) => f.id));
      const { blob, zipped, skipped } = await zipFolder(list, path, {
        links,
        signal: stop.signal,
        dateOf: (f) => assetById.get(f.id)?.created_at,
        onProgress,
      });
      if (!zipped)
        throw new Error(
          `Nothing in ${name} can be downloaded: its files were deleted, or they’re in the Trash.`,
        );
      saveBlob(blob, `${name}.zip`);
      const out = skipped.length + all.length - list.length;
      if (out)
        toast(
          `${name}.zip leaves out ${out === 1 ? '1 file' : `${out} files`} that can’t be downloaded: deleted, or in the Trash.`,
          { quiet: true },
        );
    } catch (e) {
      if (!stop.signal.aborted)
        toast(
          e.message || 'That folder couldn’t be downloaded. Try again shortly.',
          { bad: true },
        );
    } finally {
      delete driveZipStops.current[key];
      setDriveZips(({ [key]: _, ...rest }) => rest);
    }
  }
  /** Drive files `list` (entries) moved to the Trash and out of Drive `id`:
      their links stop working. Undo brings them back. */
  async function driveTrash(id, list) {
    const c = contentOf(id);
    if (!c || !guard() || !list.length) return;
    const gone = new Set(list.map((f) => f.id));
    const rows = list.map((f) => assetById.get(f.id)).filter(Boolean);
    if (rows.length && !(await trashAsset(rows, true))) return;
    const before = contentOf(id) || c;
    const left = driveFiles(before).filter((f) => !gone.has(f.id));
    save(id, { files: left });
    toast(
      list.length === 1
        ? `Moved ${driveName(list[0].path)} to the Trash.`
        : `Moved ${list.length} files to the Trash.`,
      {
        action: {
          label: 'Undo',
          run: async () => {
            if (rows.length && !(await trashAsset(rows, false))) return;
            const now = contentOf(id);
            if (now)
              save(id, {
                files: [
                  ...driveFiles(now).filter((f) => !gone.has(f.id)),
                  ...list,
                ],
              });
          },
        },
      },
    );
  }
  const driveCx = {
    editable,
    assetOf: (fid) => assetById.get(fid),
    uploads: driveUps,
    over: driveOver,
    pick: (id, folder = false) => {
      if (!guard()) return;
      drivePick.current = id;
      (folder ? driveFolderIn : driveFilesIn).current?.click();
    },
    download: driveDownload,
    zips: driveZips,
    zip: driveZipFolder,
    stopZip: (id, path) => driveZipStops.current[id + '\n' + path]?.abort(),
    restore: (a) => a && trashAsset(a, false),
    more: (id, f, anchor) => {
      openMenu(
        anchor,
        [
          { v: 'down', label: 'Download', icon: 'download' },
          { sep: 1 },
          { v: 'trash', label: 'Move to Trash', icon: 'trash' },
        ],
        (k) => {
          if (k === 'down') driveDownload(f);
          if (k === 'trash') driveTrash(id, [f]);
        },
      );
    },
    folderMore: (id, path, anchor) => {
      const c = contentOf(id) || byId.get(id)?.c;
      const list = driveFiles(c).filter((f) => f.path.startsWith(path + '/'));
      const zipping = !!driveZipStops.current[id + '\n' + path];
      openMenu(
        anchor,
        [
          zipping
            ? { v: 'stop', label: 'Stop downloading', icon: 'x' }
            : {
                v: 'zip',
                label: 'Download folder',
                sub: `A ZIP of its ${list.length === 1 ? 'file' : `${list.length} files`}, its folders kept`,
                icon: 'download',
              },
          { sep: 1 },
          {
            v: 'trash',
            label: 'Move to Trash',
            sub: list.length === 1 ? 'Its file' : `Its ${list.length} files`,
            icon: 'trash',
          },
        ],
        (k) => {
          if (k === 'zip') driveZipFolder(id, path);
          if (k === 'stop') driveZipStops.current[id + '\n' + path]?.abort();
          if (k === 'trash') driveTrash(id, list);
        },
      );
    },
  };

  return (
    // Documents show the canvas's library pictures.
    <MarkdownPics.Provider value={canvas.workspace_id}>
      <DriveNodes.Provider value={driveCx}>
        <section
          ref={paneRef}
          className={
            'pane cvpane' +
            (active ? ' on' : '') +
            (narrow ? ' narrow' : '') +
            (tight ? ' cv-tight' : '') +
            (docked ? ' lv-docked' : '') +
            (lo ? ' l-open' : '') +
            (ro ? ' r-open' : '') +
            (W - padL - padR < 900 ? ' mini-sm' : '') +
            // The minimap open (a class, not a :has() rule: one made the pane
            // restyle much of an open editor on every change in it).
            (mini ? ' mini-open' : '') +
            // A drawing open here: its tools take the canvas's foot, and the
            // minimap steps aside where they'd meet.
            (drawNode
              ? ' lv-drawing-on' + (W - padL - padR < 1240 ? ' dw-tight' : '')
              : '')
          }
          data-pane="canvas"
          style={{ '--cvl': padL + 'px', '--cvr': padR + 'px' }}
        >
          <div
            ref={hostRef}
            className={
              'cv lv-board' +
              (space ? ' spacepan' : '') +
              (dragging ? ' ' + dragging : '') +
              (fileDrop ? ' dropping' : '')
            }
            id="cv"
            data-live-root=""
            data-tool={tool}
            data-bg={look.bg}
            data-tint={look.color || undefined}
            style={{
              backgroundSize: `${g}px ${g}px`,
              backgroundPosition: `${view.tx}px ${view.ty}px`,
              '--cv-tint': look.color ? TINTS[look.color] : undefined,
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => onPointerUp(null)}
            onPointerLeave={() => {
              pointer.current = null;
            }}
            onContextMenu={onContextMenu}
            onDoubleClick={onDoubleClick}
            onDragOver={onDragOver}
            onDragLeave={(e) => {
              // Moving between what's on the canvas isn't leaving it.
              if (e.currentTarget.contains(e.relatedTarget)) return;
              setFileDrop(false);
              setDriveOver(null);
            }}
            onDrop={onDrop}
          >
            <CanvasZoom.Provider value={Math.ceil(view.k * 4) / 4}>
              <DrawContext.Provider value={drawCtx}>
                <div
                  ref={worldRef}
                  className={
                    'cv-world' +
                    (anim ? ' cv-anim' : '') +
                    (anim === 'slow' ? ' cv-slow' : '') +
                    // Zoomed out to half or less: nodes at rest don't scroll
                    // inside (workspace.css).
                    (view.k <= FAR_K ? ' cv-far' : '')
                  }
                  id="cvWorld"
                  style={{
                    transform: `translate(${view.tx}px,${view.ty}px) scale(${view.k})`,
                    // Zoomed in, outputs' labels and buttons keep their size.
                    '--cvz': Math.max(1, view.k),
                  }}
                >
                  {/* Sections' titles and handles keep their size at any zoom:
                --cvk is set where it's read, since a change to a variable
                every node inherits styles every node again. */}
                  {sections.length > 0 && (
                    <div className="cv-sections" style={{ '--cvk': view.k }}>
                      {sections.map((sec) => {
                        const on = secSel === sec.id;
                        const logo = sectionLogo(sec),
                          icon =
                            !logo && isSectionIcon(sec.c.icon)
                              ? sec.c.icon
                              : null;
                        return (
                          <div
                            key={sec.id}
                            className={'cv-section' + (on ? ' sel' : '')}
                            data-section={sec.id}
                            style={{
                              left: sec.x,
                              top: sec.y,
                              width: sec.w,
                              height: sec.h,
                              // Its title stops at its width, at any zoom.
                              '--sw': sec.w,
                            }}
                          >
                            {/* Its title, above it: its icon (a preset, or a
                          picture such as a logo) and its name. */}
                            <div className="cv-section-head" data-sgrip="">
                              <span
                                className={
                                  'cv-section-ic' +
                                  (logo ? ' pic' : icon ? ' on' : '') +
                                  (secIcon?.id === sec.id ? ' open' : '')
                                }
                                data-sicon=""
                                data-tip={editable ? 'Change icon' : undefined}
                              >
                                {logo ? (
                                  <img src={logo} alt="" draggable="false" />
                                ) : (
                                  <Icon name={icon || SECTION_ICON} />
                                )}
                              </span>
                              {secRename === sec.id ? (
                                <input
                                  className="input cv-section-in"
                                  autoFocus
                                  defaultValue={sec.name}
                                  maxLength={80}
                                  aria-label="Section name"
                                  onFocus={(e) => e.currentTarget.select()}
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onBlur={(e) =>
                                    renameSection(
                                      sec.id,
                                      e.currentTarget.dataset.cancel
                                        ? null
                                        : e.currentTarget.value,
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter')
                                      e.currentTarget.blur();
                                    if (e.key === 'Escape') {
                                      e.currentTarget.dataset.cancel = '1';
                                      e.currentTarget.blur();
                                    }
                                  }}
                                />
                              ) : (
                                <span className="cv-section-title">
                                  {sec.name}
                                </span>
                              )}
                            </div>
                            {on &&
                              editable &&
                              SECTION_HANDLES.map((h) => (
                                <span
                                  key={h}
                                  className={'cv-section-hd ' + h}
                                  data-shd={h}
                                />
                              ))}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <svg
                    className="cv-edges"
                    width="1"
                    height="1"
                    aria-hidden="true"
                  >
                    <g>
                      {shownEdges.map((ed) => {
                        const a = byId.get(ed.from),
                          b = byId.get(ed.to);
                        const d = linkPath(
                          [a.x + a.w, midY(a)],
                          [b.x, midY(b)],
                          look.links,
                        );
                        return (
                          <g
                            key={ed.id}
                            className={'eg' + (selEdge === ed.id ? ' sel' : '')}
                            data-edge={ed.id}
                          >
                            <path className="edge-hit" d={d} />
                            <path
                              className={
                                'edge' +
                                (info.get(b.id)?.status === 'gen'
                                  ? ' live'
                                  : '')
                              }
                              d={d}
                              style={{
                                stroke:
                                  selEdge === ed.id
                                    ? 'var(--fg)'
                                    : NCOL[visualKind(a, info.get(a.id))],
                              }}
                            />
                            {/* A ripple at the node it feeds as it lands; none on a
                          quiet link. */}
                          </g>
                        );
                      })}
                    </g>
                    {temp?.from.map((f) => (
                      <path
                        key={f.id}
                        className="edge temp"
                        d={linkPath(
                          [f.x + f.w, midY(f)],
                          [temp.x, temp.y],
                          look.links,
                        )}
                        style={{ stroke: NCOL[visualKind(f, info.get(f.id))] }}
                      />
                    ))}
                    <g className="cvGuides">
                      {guides.map((l, i) => (
                        <line key={i} {...l} />
                      ))}
                    </g>
                  </svg>
                  <MarkdownLinks.Provider value={nodeLink}>
                    <CalcLinks.Provider value={calcLink}>
                      <PlanBridge.Provider value={planBridge}>
                        {shownNodes.map((h) => {
                          // A Website node: its frame, the page picked in it as its body.
                          const site = websiteOf(h);
                          const shown = site ? byId.get(site.pick) || h : h;
                          // A version picked in its history shows in its place, where
                          // it is now.
                          const ver =
                            viewingVer?.item_id === shown.id
                              ? viewingVer
                              : null;
                          const n = ver
                            ? {
                                ...shown,
                                c: {
                                  ...ver.content,
                                  x: shown.c.x,
                                  y: shown.c.y,
                                  w: shown.c.w,
                                  h: shown.c.h,
                                  z: shown.c.z,
                                },
                                name: ver.content.name || shown.name,
                              }
                            : shown;
                          return (
                            <Node
                              key={h.id}
                              n={n}
                              viewing={ver}
                              site={site}
                              // A design system or data dragged out of its Website node:
                              // the node it goes back into.
                              attach={
                                editable
                                  ? sites.detachedOf.get(h.id) || null
                                  : null
                              }
                              info={
                                n.kind === 'movie' && renderProgress[n.id]
                                  ? {
                                      ...info.get(n.id),
                                      progress: renderProgress[n.id],
                                    }
                                  : info.get(n.id)
                              }
                              page={pageSel[n.id]}
                              sel={sels.includes(h.id) || dropOn === h.id}
                              single={sels.length === 1 && sels[0] === h.id}
                              editable={editable}
                              act={act}
                              focus={
                                !!focusId &&
                                shownIn(sites.hostOf, focusId) === h.id
                              }
                              renaming={renaming === n.id}
                              editing={
                                docEditing?.id === n.id ? docEditing : null
                              }
                              switcher={
                                switcher?.id === n.id && !ver && !site
                                  ? switcher
                                  : null
                              }
                            />
                          );
                        })}
                      </PlanBridge.Provider>
                    </CalcLinks.Provider>
                  </MarkdownLinks.Provider>
                  {/* Files being uploaded, each where its node will be. */}
                  {arriving.map((f) => (
                    <ArrivingNode key={f.id} file={f} />
                  ))}
                  {showAnn && annList.length > 0 && (
                    <AnnotationLayer
                      list={annList}
                      picked={pickedAnn?.id}
                      editing={annEdit}
                      editable={editable}
                      k={view.k}
                      done={doneAnnotation}
                      pickCategory={pickAnnCategory}
                    />
                  )}
                </div>
              </DrawContext.Provider>
            </CanvasZoom.Provider>
            {marq && (
              <div
                className="cv-marq"
                style={{
                  left: marq.x,
                  top: marq.y,
                  width: marq.w,
                  height: marq.h,
                }}
              />
            )}
            {!loaded && (
              <CanvasOpening
                id={canvas.id}
                name={canvas.name}
                least={0.5}
                style={{ '--cvl': padL + 'px', '--cvr': padR + 'px' }}
              />
            )}
            {loaded && !nodes.length && !arriving.length && (
              <div
                className="lv-cv-empty lv-cv-hint"
                style={{ '--cvl': padL + 'px', '--cvr': padR + 'px' }}
              >
                <h2>An empty canvas.</h2>
                <p>
                  Write a prompt and generate, start from a template, or drop in
                  images, video, PDFs and text files as references.
                </p>
                {editable && (
                  <div className="lv-row">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => addNode('text')}
                    >
                      <Icon name="type" />
                      Prompt
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => addNode('image')}
                    >
                      <Icon name="image" style={{ color: 'var(--c1)' }} />
                      Image
                    </button>
                    <button
                      type="button"
                      className="btn"
                      aria-haspopup="menu"
                      onClick={(e) => templatesMenu(e.currentTarget)}
                    >
                      <Icon name="grid" />
                      Templates
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <aside
            className={
              'cvp cv-left' +
              (docked ? ' lv-dock' : ltab === 'chat' ? ' lv-chat-tab' : '')
            }
            aria-label={docked ? 'Chat' : 'Layers, assets and chat'}
          >
            {docked ? (
              <ChatPanel
                layout="docked"
                canvas={canvas}
                workspaceId={workspaceId}
                user={user}
                nameOf={nameOf}
                role={myRole}
                editable={editable}
                capabilities={capabilities}
                nodes={nodes}
                byId={byId}
                edges={edges}
                info={info}
                jobById={jobById}
                sels={sels}
                assets={assets}
                chatId={chatId}
                draft={chatDraft}
                setChatId={setChatId}
                bridge={chatBridge}
                act={act}
              />
            ) : (
              <>
                <div className="cvp-h">
                  <button
                    type="button"
                    className="cvp-file"
                    onClick={(e) => fileMenu(e.currentTarget)}
                  >
                    <span
                      className="board-sw"
                      style={boardStyle(
                        canvas,
                        'linear-gradient(135deg,var(--c1),var(--c2))',
                      )}
                    />
                    <span className="cvp-name">{canvas.name}</span>
                    <Icon name="chev-d" className="i cvp-chev" />
                  </button>
                  {/* The page shown, always, as Figma's (but under Layers,
                  which lists them). */}
                  {ltab !== 'layers' && (
                    <button
                      type="button"
                      className="lv-cpage-pick"
                      aria-label={`Page: ${sheet.name}`}
                      onClick={(e) => sheetsMenu(e.currentTarget)}
                    >
                      <span>{sheet.name}</span>
                      <Icon name="chev-d" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    data-tip="Hide layers"
                    data-key="⌘ \"
                    aria-label="Hide layers"
                    onClick={() => togglePanel('left')}
                  >
                    <Icon name="panel-l" />
                  </button>
                </div>
                <div className="cvp-meta">
                  {saving ? (
                    <span className="spin" style={{ width: 10, height: 10 }} />
                  ) : (
                    <span className="dot ok" style={{ width: 6, height: 6 }} />
                  )}
                  {saving ? 'Saving' : 'Saved'} · edited{' '}
                  {ago(edited) === 'now' ? 'just now' : ago(edited) + ' ago'} ·{' '}
                  {drawn.length} nodes
                </div>
                <div
                  className="cvp-tabs"
                  role="tablist"
                  aria-label="Left panel"
                >
                  {['chat', 'layers', 'assets', 'history'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={ltab === t}
                      onClick={() => setLtab(t)}
                    >
                      {t[0].toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
                <div
                  className={'cvp-b' + (ltab === 'chat' ? ' lv-chat-b' : '')}
                >
                  {ltab === 'chat' ? (
                    <ChatPanel
                      layout="panel"
                      canvas={canvas}
                      workspaceId={workspaceId}
                      user={user}
                      nameOf={nameOf}
                      role={myRole}
                      editable={editable}
                      capabilities={capabilities}
                      nodes={nodes}
                      byId={byId}
                      edges={edges}
                      info={info}
                      jobById={jobById}
                      sels={sels}
                      assets={assets}
                      chatId={chatId}
                      draft={chatDraft}
                      setChatId={setChatId}
                      bridge={chatBridge}
                      act={act}
                    />
                  ) : ltab === 'history' ? (
                    <CanvasHistory
                      canvasId={canvas.id}
                      rows={rows}
                      contentOf={contentOf}
                      person={person}
                      itemOf={historyItem}
                      onItem={(id) => {
                        showItem(id);
                        if (narrow) setPanels((p) => ({ ...p, left: false }));
                      }}
                      onNote={(id) => {
                        const c = contentOf(id);
                        if (c?.node) showItem(c.node);
                        if (narrow) setPanels((p) => ({ ...p, left: false }));
                      }}
                    />
                  ) : ltab === 'layers' ? (
                    <>
                      <CanvasPages
                        pages={sheets}
                        current={sheet.id}
                        editable={editable}
                        renaming={sheetRename}
                        onGo={(id) => {
                          goToSheet(id);
                          if (narrow) setPanels((p) => ({ ...p, left: false }));
                        }}
                        onAdd={() => addSheet()}
                        onRenameStart={setSheetRename}
                        onRename={renameSheet}
                        onRenamed={() => setSheetRename(null)}
                        onMenu={sheetMenu}
                        onMove={reorderSheet}
                      />
                      <Layers
                        nodes={nodes}
                        edges={edges}
                        info={info}
                        sels={sels}
                        select={(id, add) => {
                          if (add)
                            select(
                              sels.includes(id)
                                ? sels.filter((x) => x !== id)
                                : [...sels, id],
                            );
                          else {
                            select([id]);
                            centerOn(rectOf(byId.get(id)));
                            if (narrow)
                              setPanels((p) => ({ ...p, left: false }));
                          }
                        }}
                        hover={(id) =>
                          worldRef.current
                            ?.querySelectorAll('.node.hl')
                            .forEach((x) => x.classList.remove('hl')) ||
                          (id &&
                            worldRef.current
                              ?.querySelector(`[data-node="${id}"]`)
                              ?.classList.add('hl'))
                        }
                      />
                    </>
                  ) : (
                    <>
                      {editable && (
                        <button
                          type="button"
                          className="as-up"
                          onClick={() => openUpload()}
                        >
                          <Icon name="upload" />
                          <span>
                            <b>Upload files · .pen</b>
                            <small>
                              Images, video, GLB · PDF and text, up to{' '}
                              {sizeOf(FILE_MAX)} each
                            </small>
                          </span>
                        </button>
                      )}
                      {(() => {
                        const live = assets.filter((a) => !a.archived);
                        // Kinds there are files of, in the canvas's order; one
                        // that's gone shows every kind again.
                        const kinds = Object.keys(MEDIA_PLURAL).filter((k) =>
                          live.some((a) => a.kind === k),
                        );
                        const kind = kinds.includes(assetKind)
                          ? assetKind
                          : null;
                        const shown = kind
                          ? live.filter((a) => a.kind === kind)
                          : live;
                        return (
                          <>
                            <div className="ly-sec">
                              {kind ? MEDIA_PLURAL[kind] : 'Library'}
                              <span>{shown.length}</span>
                            </div>
                            {kinds.length > 1 && (
                              <div
                                className="seg as-kinds"
                                role="group"
                                aria-label="Show"
                              >
                                <button
                                  type="button"
                                  aria-pressed={!kind}
                                  onClick={() => setAssetKind(null)}
                                >
                                  All
                                </button>
                                {kinds.map((k) => (
                                  <button
                                    key={k}
                                    type="button"
                                    aria-pressed={kind === k}
                                    aria-label={MEDIA_PLURAL[k]}
                                    data-tip={MEDIA_PLURAL[k]}
                                    onClick={() =>
                                      setAssetKind(kind === k ? null : k)
                                    }
                                  >
                                    <Icon
                                      name={KICON[k]}
                                      style={{ color: KCOL[k] }}
                                    />
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="as-grid">
                              {shown.slice(0, 48).map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  draggable={editable}
                                  aria-label={`${KLABEL[a.kind] || 'File'}: ${a.name}`}
                                  data-tip={a.name}
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData(
                                      'text/x-asset',
                                      a.id,
                                    );
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                  onClick={() => addAsset(a)}
                                >
                                  <AssetThumb asset={a} root=".cvp-b" />
                                </button>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                      <p className="as-note">
                        {assets.length
                          ? 'Click or drag a file onto the canvas, then wire it into an image or video node as a reference.'
                          : 'Your library is empty. Upload images, video or GLB models, or generate on the canvas.'}
                      </p>
                    </>
                  )}
                </div>
              </>
            )}
          </aside>
          {docked && !narrow && (
            <div
              className="lv-dock-grip"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize the chat"
              aria-valuenow={dockW}
              aria-valuemin={DOCK_MIN}
              aria-valuemax={dockMax}
              tabIndex={0}
              data-tip="Drag to resize · double-click to reset"
              onPointerDown={dragDock}
              onDoubleClick={() => sizeDock(null)}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 80 : 24;
                if (e.key === 'ArrowLeft') sizeDock(dockW - step);
                else if (e.key === 'ArrowRight') sizeDock(dockW + step);
                else if (e.key === 'Home') sizeDock(null);
                else return;
                e.preventDefault();
              }}
            />
          )}

          {docked && preview && byId.get(preview) && (
            <ChatPreview
              n={byId.get(preview)}
              i={info.get(preview)}
              gallery={
                byId.get(preview).kind === 'asset'
                  ? [info.get(preview)?.asset].filter(Boolean)
                  : galleryOf(byId.get(preview))
              }
              out={
                byId.get(preview).kind === 'asset'
                  ? info.get(preview)?.asset
                  : outputOf(byId.get(preview))
              }
              editable={editable}
              onClose={() => setPreview(null)}
              onCanvas={() => {
                const n = byId.get(preview);
                setPreview(null);
                select([n.id]);
                fit(true, [n]);
              }}
              onEdit={(a) =>
                setFull({ asset: a, editing: true, node: preview })
              }
              onFull={(a) => setFull({ asset: a, node: preview })}
              // Each adds its node, waiting for Generate, as the full view's do.
              onUpscale={(a) => {
                const id = preview;
                setPreview(null);
                upscale(id, a);
              }}
              onCutout={(a) => {
                const id = preview;
                setPreview(null);
                cutout(id, a);
              }}
              onPick={(a) => act('pick', preview, a.id)}
              onSaveText={(text) =>
                guard() && record(() => save(preview, { text }))
              }
            />
          )}
          <MarkdownLinks.Provider value={nodeLink}>
            <CalcLinks.Provider value={calcLink}>
              <PlanBridge.Provider value={planBridge}>
                <aside
                  className="cvp cv-right lv-fit"
                  data-follow-scroll
                  aria-label={hist ? 'Version history' : 'Properties'}
                >
                  <div className="cvp-b" id="cvProps">
                    {hist && byId.get(hist) ? (
                      <NodeHistory
                        node={byId.get(hist)}
                        version={byId.get(hist).version}
                        load={nodeVersions}
                        person={person}
                        viewing={viewingVer}
                        onView={setViewingVer}
                        onRestore={restoreVersion}
                        onClose={() => {
                          setViewingVer(null);
                          setHist(null);
                        }}
                        editable={editable}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          className="icon-btn lv-properties-toggle"
                          data-tip="Hide properties"
                          aria-label="Hide properties"
                          onClick={() => togglePanel('right')}
                        >
                          <Icon name="panel-r" />
                        </button>
                        {/* A drawing's marks for its section: its picture, counts and
              downloads (draw/DrawBoard.jsx DrawFacts). */}
                        <DrawContext.Provider value={drawCtx}>
                          <Props
                            stampFor={stampFor}
                            nodes={nodes}
                            edges={edges}
                            annotation={
                              pickedAnn &&
                              !pickedAnn.draft && (
                                <AnnotationProps
                                  a={pickedAnn}
                                  nodeName={pickedAnn.name}
                                  editable={editable}
                                  setCategory={setAnnCategory}
                                  setText={(id, text) =>
                                    doneAnnotation(id, text)
                                  }
                                  detach={detachAnnotation}
                                  remove={removeAnnotation}
                                />
                              )
                            }
                            annotations={
                              <AnnotationList
                                list={annList.filter((a) => !a.draft)}
                                shown={showAnn}
                                setShown={(v) => {
                                  setShowAnn(v);
                                  if (!v) setAnnSel(null);
                                }}
                                open={showAnnotation}
                              />
                            }
                            cost={
                              <CostSec
                                canvasId={canvas.id}
                                jobs={jobs}
                                nodes={nodes}
                                outputs={outputs}
                              />
                            }
                            selNodes={inspected}
                            site={inspectedSite}
                            selEdge={
                              selEdge && edges.find((x) => x.id === selEdge)
                            }
                            byId={byId}
                            info={info}
                            runOf={runOf}
                            costOf={costOf}
                            pages={pageSel}
                            inputsOf={inputsOf}
                            editable={editable}
                            capabilities={capabilities}
                            look={look}
                            setLook={saveSettings}
                            act={act}
                            run={run}
                            runAll={runAll}
                            select={(id) => {
                              select([id]);
                              centerOn(rectOf(byId.get(id)));
                            }}
                            duplicate={() => duplicate()}
                            remove={removeSelection}
                            align={align}
                            fromSelection={fromSelection}
                          />
                        </DrawContext.Provider>
                      </>
                    )}
                  </div>
                </aside>
              </PlanBridge.Provider>
            </CalcLinks.Provider>
          </MarkdownLinks.Provider>

          <div className="cv-chip">
            <button
              type="button"
              className="icon-btn"
              data-tip="Show layers"
              data-key="⌘ \"
              aria-label="Show layers"
              onClick={() => togglePanel('left')}
            >
              <Icon name="panel-l" />
            </button>
            <button
              type="button"
              className="cn"
              onClick={() => togglePanel('left')}
            >
              <span
                className="board-sw"
                style={boardStyle(
                  canvas,
                  'linear-gradient(135deg,var(--c1),var(--c2))',
                )}
              />
              <span>{canvas.name}</span>
            </button>
            {/* The page shown, always, so pages are a click away. */}
            <button
              type="button"
              className="lv-cpage-pick"
              aria-label={`Page: ${sheet.name}`}
              onClick={(e) => sheetsMenu(e.currentTarget)}
            >
              <span>{sheet.name}</span>
              <Icon name="chev-d" />
            </button>
            <button
              type="button"
              className="icon-btn"
              data-tip="Chat"
              aria-label="Open the chat"
              onClick={() => {
                setLtab('chat');
                setPanels((p) => ({ ...p, left: true }));
              }}
            >
              <Icon name="comment" />
            </button>
          </div>
          <div className="cv-chip cv-chip-r">
            <button
              type="button"
              className="icon-btn"
              data-tip="Show properties"
              aria-label="Show properties"
              onClick={() => togglePanel('right')}
            >
              <Icon name="panel-r" />
            </button>
          </div>
          {drawNode && (
            <DrawDock
              hand={tool === 'hand'}
              onHand={(on) => setTool(on ? 'hand' : 'move')}
              steps={marks.steps(drawNode.c.board)}
              onDone={() => openDrawing(null)}
              narrow={narrow}
            />
          )}
          <div
            className="cv-bar"
            role="toolbar"
            aria-label="Canvas tools"
            style={drawNode ? { display: 'none' } : undefined}
          >
            {[
              ['move', 'pointer', 'Move', 'V'],
              ['hand', 'hand', 'Hand', 'H'],
              ['annotate', 'annotate', 'Annotate', '⇧T'],
            ].map(([t, i, l, k]) => (
              <button
                key={t}
                type="button"
                className={BAR_WIDE.has(t) ? 'lv-bar-wide' : undefined}
                aria-pressed={tool === t}
                data-tip={l}
                data-key={k}
                aria-label={l + ' tool'}
                onClick={() => chooseTool(t)}
              >
                <Icon name={i} />
              </button>
            ))}
            <span className="cv-sep" />
            <button
              type="button"
              data-tip="Undo"
              data-key="⌘ Z"
              aria-label="Undo"
              disabled={!editable || !steps.undo}
              onClick={() => travel(true)}
            >
              <Icon name="undo" />
            </button>
            <button
              type="button"
              data-tip="Redo"
              data-key="⇧ ⌘ Z"
              aria-label="Redo"
              disabled={!editable || !steps.redo}
              onClick={() => travel(false)}
            >
              <Icon name="redo" />
            </button>
            <span className="cv-sep" />
            {BAR.map((k) => (
              <button
                key={k}
                type="button"
                className={BAR_WIDE.has(k) ? 'lv-bar-wide' : undefined}
                data-tip={KLABEL[k]}
                data-key={String(ADD.indexOf(k) + 1)}
                aria-label={`Add ${addLabel(k)} node`}
                onClick={() => addNode(k)}
                disabled={!editable}
              >
                <Icon
                  name={KICON[k]}
                  style={k !== 'text' ? { color: KCOL[k] } : undefined}
                />
              </button>
            ))}
            <button
              type="button"
              data-tip="More nodes"
              aria-label="More nodes"
              aria-haspopup="menu"
              disabled={!editable}
              onClick={(e) => morePresets(e.currentTarget)}
            >
              <Icon name="plus" />
            </button>
            <button
              type="button"
              className="lv-bar-tpl"
              data-tip="Templates"
              aria-label="Templates"
              aria-haspopup="menu"
              disabled={!editable}
              onClick={(e) => templatesMenu(e.currentTarget)}
            >
              <Icon name="grid" />
            </button>
            <span className="cv-sep" />
            <button
              type="button"
              className="lv-bar-wide"
              data-tip="Section"
              data-key="⇧ S"
              aria-label="Add section"
              disabled={!editable}
              onClick={() => addSection()}
            >
              <Icon name="frame" />
            </button>
            <button
              type="button"
              data-tip="Upload media, PDF or text"
              data-key="⌘ U"
              aria-label="Upload files"
              disabled={!editable}
              onClick={() => openUpload()}
            >
              <Icon name="img-plus" />
            </button>
            <span className="cv-sep zx" />
            <button
              type="button"
              className="zx cv-zl"
              aria-label="Zoom options"
              onClick={(e) => zoomMenu(e.currentTarget)}
            >
              {Math.round(view.k * 100)}%
            </button>
          </div>
          <div className={'cv-mini' + (mini ? ' open' : '')} id="cvMini">
            <svg
              id="cvMiniSvg"
              viewBox="0 0 200 120"
              preserveAspectRatio="none"
              role="img"
              aria-label="Minimap"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                miniGo(e);
              }}
              onPointerMove={(e) => e.buttons && miniGo(e)}
            >
              {miniData && (
                <>
                  <g transform={miniData.board}>
                    {sections.map((sec) => (
                      <rect
                        key={sec.id}
                        className={
                          'mini-sec' + (secSel === sec.id ? ' sel' : '')
                        }
                        x={(sec.x * miniBoard.s + miniBoard.ox).toFixed(1)}
                        y={(sec.y * miniBoard.s + miniBoard.oy).toFixed(1)}
                        width={Math.max(2, sec.w * miniBoard.s).toFixed(1)}
                        height={Math.max(2, sec.h * miniBoard.s).toFixed(1)}
                        rx="2"
                      />
                    ))}
                    {miniBoard.rects.map(({ n, r }) => (
                      <rect
                        key={n.id}
                        x={(r.x * miniBoard.s + miniBoard.ox).toFixed(1)}
                        y={(r.y * miniBoard.s + miniBoard.oy).toFixed(1)}
                        width={Math.max(2, r.w * miniBoard.s).toFixed(1)}
                        height={Math.max(2, r.h * miniBoard.s).toFixed(1)}
                        rx="1.5"
                        style={{
                          fill: NCOL[visualKind(n, info.get(n.id))],
                        }}
                        opacity={sels.includes(n.id) ? 0.95 : 0.45}
                      />
                    ))}
                  </g>
                  <rect
                    className="mini-vp"
                    x={(miniData.vx * miniData.s + miniData.ox).toFixed(1)}
                    y={(miniData.vy * miniData.s + miniData.oy).toFixed(1)}
                    width={(miniData.vw * miniData.s).toFixed(1)}
                    height={(miniData.vh * miniData.s).toFixed(1)}
                    rx="3"
                  />
                </>
              )}
            </svg>
            <div className="cv-zoom">
              <button
                type="button"
                aria-label="Show minimap"
                aria-pressed={mini}
                data-tip="Minimap"
                onClick={toggleMini}
              >
                <Icon name="map" />
              </button>
              <span
                className="cv-sep"
                style={{ height: 16, margin: '0 2px' }}
              />
              <button
                type="button"
                aria-label="Zoom out"
                data-tip="Zoom out"
                data-key="⌘ −"
                onClick={() => zoomCenter(0.8)}
              >
                <Icon name="minus" />
              </button>
              <button
                type="button"
                id="cvZoom"
                className="cv-zl"
                aria-label="Zoom options"
                onClick={(e) => zoomMenu(e.currentTarget)}
              >
                {Math.round(view.k * 100)}%
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                data-tip="Zoom in"
                data-key="⌘ +"
                onClick={() => zoomCenter(1.25)}
              >
                <Icon name="plus" />
              </button>
              <button
                type="button"
                aria-label="Zoom to fit"
                data-tip="Zoom to fit"
                data-key="⇧ 1"
                onClick={() => fit(true)}
              >
                <Icon name="fit" />
              </button>
            </div>
          </div>
          {varyPop &&
            byId.get(varyPop.id) &&
            info.get(varyPop.id)?.model?.n && (
              <VaryPopover
                node={byId.get(varyPop.id)}
                model={info.get(varyPop.id).model}
                settings={info.get(varyPop.id).settings}
                rect={varyPop.rect}
                anchor={varyPop.anchor}
                act={act}
                canPlan={!!capabilities?.providers?.anthropic}
                busy={info.get(varyPop.id).status === 'gen'}
                onClose={() => setVaryPop(null)}
              />
            )}
          {libPick && byId.get(libPick.id) && (
            <LibraryPicker
              key={libPick.id + ':' + libPick.index}
              page={outputOf(byId.get(libPick.id))}
              index={libPick.index}
              rect={libPick.rect}
              anchor={libPick.anchor}
              assets={assets}
              onPick={(src) => {
                const { id, index } = libPick;
                setLibPick(null);
                pickPageImage(id, index, src);
              }}
              onClose={() => setLibPick(null)}
            />
          )}
          {secIcon &&
            secById.get(secIcon.id) &&
            (() => {
              const sec = secById.get(secIcon.id);
              return (
                <SectionIconPicker
                  key={sec.id}
                  name={sec.name}
                  icon={isSectionIcon(sec.c.icon) ? sec.c.icon : null}
                  logo={sectionLogo(sec)}
                  rect={secIcon.rect}
                  anchor={secIcon.anchor}
                  onIcon={(icon) => setSectionIcon(sec.id, { icon })}
                  onClear={() => setSectionIcon(sec.id, {})}
                  onPicture={() => {
                    const { rect, anchor } = secIcon;
                    setSecIcon(null);
                    setOwnPick({
                      rect,
                      anchor,
                      label: sec.name,
                      done: (a) => {
                        // A picture uploaded just now shows from the file itself
                        // until the library's signed links come.
                        if (/^blob:/.test(a.thumb || ''))
                          keepPreview(a.id, a.thumb);
                        setSectionIcon(sec.id, { logo: a.id });
                      },
                    });
                  }}
                  onClose={() => setSecIcon(null)}
                />
              );
            })()}
          {ownPick && (
            <LibraryPicker
              label={ownPick.label}
              rect={ownPick.rect}
              anchor={ownPick.anchor}
              kind={ownPick.kind}
              kinds={ownPick.kinds}
              align={ownPick.align}
              assets={assets}
              onUpload={(file) =>
                new Promise((done) =>
                  dropFiles(
                    [file],
                    (added) => done(added[0] || null),
                    () => done(null),
                  ),
                )
              }
              onPick={(src, a) => {
                setOwnPick(null);
                if (a) ownPick.done(a);
              }}
              onClose={() => setOwnPick(null)}
            />
          )}
          {planPop && byId.get(planPop.id) && (
            <PlanPopover
              key={planPop.id + planPop.text}
              plan={planPop.plan}
              rowsFor={(refs) => planRows(planPop, refs)}
              recent={recentUploads}
              onUpload={(file) =>
                new Promise((done) =>
                  dropFiles(
                    [file],
                    (added) => done(added[0] || null),
                    () => done(null),
                  ),
                )
              }
              rect={planPop.rect}
              anchor={planPop.anchor}
              capabilities={capabilities}
              // A model or shape picked for a planned node, kept with the plan.
              onEdit={(k, j, patch) =>
                setPlanPop((p) => {
                  if (!p) return p;
                  const plan = planWith(p.plan, k, j, patch);
                  const last = planned.current.get(p.id);
                  if (last?.plan === p.plan) last.plan = plan;
                  return { ...p, plan };
                })
              }
              blockedBy={blocked}
              onConfirm={(choice, keep, go, refs) =>
                applyPlan(planPop, choice, keep, go, refs)
              }
              onClose={() => setPlanPop(null)}
            />
          )}
          {movieNode && videoHost && !editorReady && (
            // A long edit's clips on their way (never an empty editor that
            // would be saved over them).
            <div
              className="scrim on lv-editor lv-ed-wait"
              role="dialog"
              aria-label="Video editor"
            >
              {clipsFailed.current.get(clipsFileOf(movieNode.c.timeline))?.n >=
              CLIP_TRIES ? (
                <div className="lv-ed-wait-b">
                  <p>This video edit’s clips couldn’t be read.</p>
                  <div className="lv-ed-wait-acts">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setMovieOpen(null)}
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        clipsFailed.current.delete(
                          clipsFileOf(movieNode.c.timeline),
                        );
                        setClipsTick((t) => t + 1);
                      }}
                    >
                      Try again
                    </button>
                  </div>
                </div>
              ) : (
                <span className="dz-spin">Opening the video editor…</span>
              )}
            </div>
          )}
          {movieNode && videoHost && editorReady && (
            // The editor failing to draw closes to the canvas, never the studio.
            <Boundary
              key={movieNode.id}
              name="the video editor"
              fallback={(error) => (
                <div
                  className="scrim on lv-editor"
                  role="dialog"
                  aria-label="Video editor"
                >
                  <PartTrouble
                    what="The video editor"
                    error={error}
                    onClose={() => setMovieOpen(null)}
                  />
                </div>
              )}
            >
              <Suspense
                fallback={
                  <div
                    className="scrim on lv-editor"
                    role="dialog"
                    aria-label="Video editor"
                  >
                    <span className="dz-spin">Opening the video editor…</span>
                  </div>
                }
              >
                <VideoEditor
                  key={movieNode.id}
                  name={movieNode.name}
                  initial={movieEdit}
                  remote={contentOf(movieNode.id)?.timeline}
                  // (Not while what shows is a save still on its way.)
                  remoteVersion={
                    staged.current[movieNode.id]?.timeline
                      ? null
                      : (rowsRef.current.get(movieNode.id)?.version ?? null)
                  }
                  commands={videoCommands}
                  host={videoHost}
                  ask={
                    movieAsk === movieNode.id
                      ? 'captions'
                      : movieAsk?.id === movieNode.id
                        ? movieAsk
                        : null
                  }
                  onAsked={() => setMovieAsk(null)}
                  closeAsk={closeAsk}
                  onClose={() => setMovieOpen(null)}
                  view={movieView === movieNode.id}
                  onView={(on) => setMovieView(on ? movieNode.id : null)}
                />
              </Suspense>
            </Boundary>
          )}
          {[...behind, ...(full ? [full] : [])].map((full) => (
            <SiteSync.Provider
              key={full.host || viewKey.current}
              value={siteSync}
            >
              <PlanBridge.Provider
                value={
                  full.node && planBridge?.save
                    ? {
                        ...planBridge,
                        save: (a, t, note, o) =>
                          planBridge.save(a, t, note, {
                            node: full.node,
                            ...o,
                          }),
                      }
                    : planBridge
                }
              >
                <DesignExit.Provider value={exit}>
                  <FullView
                    // Opening another file to design (a page's design system) starts
                    // the view afresh on it.
                    key={full.designing ? 'design:' + full.asset.id : 'view'}
                    asset={full.asset}
                    colorHistory={colorHistory}
                    colorNode={full.node}
                    colorCanvas={canvas.id}
                    items={full.items || canvasFiles}
                    groupOf={full.items ? undefined : (a) => fileNode.get(a.id)}
                    // A page's link to another page of its site opens it.
                    findPage={(href, from) => sitePage(href, from, full.node)}
                    editing={full.editing}
                    tool={full.tool}
                    designing={full.designing}
                    panel={full.panel}
                    focus={full.focus}
                    route={full.route}
                    behind={!!full.behind}
                    // Where it is, for its address; closed as by its ✕ when the
                    // address leaves it.
                    onPlace={(p) => setFullAt({ of: full, ...p })}
                    closeAsk={closeAsk}
                    // An edit's result shows what was asked for beside it.
                    asked={(a) => {
                      const n = nodeOf(a);
                      return n && (n.c.edit || n.c.editOf)
                        ? {
                            prompt: a.prompt || n.c.prompt,
                            marked: info.get(n.id)?.marked,
                          }
                        : null;
                    }}
                    // The note an agent or a person left on its node.
                    noteOf={(a) => nodeOf(a)?.c.note}
                    // Edits run as new nodes, so the Edit tab is there only where the
                    // canvas can be edited.
                    edit={
                      editable
                        ? editSetup({
                            capabilities,
                            blocked,
                            onSubmit: runEdit,
                            pastEdits,
                            addsPictures: true,
                            picturesFrom: layerHost,
                            readText: (a) =>
                              api('pictureText', {
                                workspaceId: canvas.workspace_id,
                                canvasId: canvas.id,
                                assetId: a.id,
                              }),
                            follow: followEdit,
                            onFiles: keepEditFiles,
                            // A video's eye contact by NVIDIA, where it's offered.
                            eyes: eyesHost,
                            // Its Clips and video editor, from a video's rail.
                            video:
                              full.asset.kind === 'video'
                                ? videoActs(full.asset)
                                : null,
                            layers: layerHost,
                            fileMax: FILE_MAX,
                            imports: importTrims,
                            toast,
                            // An SVG's Code node: the model and settings it ran on.
                            madeWith: (a) => {
                              const n = nodeOf(a);
                              const i = n?.kind === 'code' && info.get(n.id);
                              return i?.model
                                ? { model: i.model, settings: i.settings }
                                : null;
                            },
                          })
                        : null
                    }
                    // A 3D model's editor (model3d/ModelEditor.jsx): each save a
                    // version on the node that made the model, as Design's are.
                    model3d={
                      editable && model3d
                        ? {
                            ...model3d,
                            save: async ({
                              asset,
                              nodeId,
                              made,
                              ...change
                            }) => {
                              if (!guard()) return null;
                              const { out } = await saveOnNode({
                                asset,
                                saver: model3d.save,
                                node: nodeId,
                                page: nodeId,
                                more: made?.length
                                  ? (c) => ({
                                      agentMade: withMade(c?.agentMade, made),
                                    })
                                  : null,
                                ...change,
                              });
                              return out;
                            },
                            history: fileHistory,
                            assetOf,
                            library: assets,
                            // The files on this canvas (its sound effects and music
                            // first, for Play a sound).
                            canvas: canvasFiles,
                            tripo: !!(
                              capabilities?.generation &&
                              capabilities?.providers?.tripo
                            ),
                            meshy: !!(
                              capabilities?.generation &&
                              capabilities?.providers?.meshy
                            ),
                            // Nano Banana, for a repaint.
                            google: !!(
                              capabilities?.generation &&
                              capabilities?.providers?.google
                            ),
                            whyNot: (credits) => blocked() || null,
                            agent: model3dAgentFor(full.asset, full.node, {
                              key: full.host || viewKey.current,
                              behind: !!full.behind,
                              fixed: !!full.fixed,
                            }),
                            // The React apps on this canvas, and one given the scene's
                            // code (Export › Code › Add to a React app): its modules,
                            // and the packages they import (three); its model a file
                            // kept in the library (no node), which the app shows by
                            // its address. Each app's node keeps where its scenes are
                            // (`scenes`, by the scene's node and part), so adding one
                            // again updates it there.
                            sceneKey:
                              (full.fixed && full.node) ||
                              nodeOfPage(full.asset, full.node)?.id ||
                              full.asset.id,
                            sites: nodes
                              .filter(
                                (n) =>
                                  n.kind === 'code' &&
                                  n.c?.format === 'react' &&
                                  outputOf({ c: contentOf(n.id) || n.c }),
                              )
                              .map((n) => ({
                                id: n.id,
                                name: n.name || 'React app',
                                scenes: (contentOf(n.id) || n.c).scenes || {},
                              })),
                            // A web page a part shows (Part › Web page): what its link
                            // brings, as a pasted link does (links.js).
                            webPage: async (href) => {
                              const got = await fileFromLink(href, {
                                workspaceId: canvas.workspace_id,
                                canvasId: canvas.id,
                                api,
                                htmlText,
                              });
                              if (!got.web)
                                throw new Error(
                                  'That link is a file, not a page.',
                                );
                              // Read by the browser, which can't see whether its site
                              // lets other sites frame it: the server can.
                              if (got.web.framed == null)
                                try {
                                  const seen = await api('fetchLink', {
                                    url: got.web.url,
                                    workspaceId: canvas.workspace_id,
                                    canvasId: canvas.id,
                                  });
                                  if (typeof seen?.frameable === 'boolean')
                                    return {
                                      ...got.web,
                                      framed: seen.frameable,
                                    };
                                } catch {
                                  // Not known: it's tried live.
                                }
                              return got.web;
                            },
                            // (`raw`: kept as its bytes, a photographed sky's HDR.)
                            keepFile: (file, { raw = false } = {}) =>
                              guard()
                                ? new Promise((done) =>
                                    dropFiles(
                                      [file],
                                      (added) => done(added?.[0] || null),
                                      () => done(null),
                                      { quiet: true, raw },
                                    ),
                                  )
                                : Promise.resolve(null),
                            addToSite: async (
                              id,
                              { files, packages = {}, note, scene = null },
                            ) => {
                              const n = byId.get(id);
                              const asset =
                                n && outputOf({ c: contentOf(n.id) || n.c });
                              if (!asset) return null;
                              let text = await pageText(asset);
                              for (const [path, code] of Object.entries(files))
                                text = withModule(text, path, code);
                              text = withRuntime(withPackages(text, packages));
                              const out = await planAct.current.save(
                                asset,
                                text,
                                note,
                              );
                              if (!out) return null;
                              keepText(out.id, text);
                              if (scene)
                                save(n.id, {
                                  scenes: {
                                    ...((contentOf(n.id) || n.c).scenes || {}),
                                    [scene.key]: scene.record,
                                  },
                                });
                              return { id: n.id, name: n.name || 'React app' };
                            },
                            gear: gearFor(full.asset, full.node),
                            // A still or video rendered in the editor (model3d/render.js),
                            // a file node beside the model's, with a note of how.
                            addRender: (file, { note } = {}) => {
                              if (!guard()) return;
                              const n = byId.get(
                                nodeOfPage(full.asset, full.node)?.id,
                              );
                              receive(
                                [file],
                                n ? [n.x + n.w + 72, n.y] : undefined,
                                undefined,
                                { more: note ? { note } : null },
                              );
                            },
                            // One to cut (Save to › Video edit): its file node, and a
                            // video edit of it beside that, wired from it, cut at its
                            // scene timeline's camera cuts (canvasVideo.js renderEdit).
                            addRenderEdit: (
                              file,
                              {
                                note,
                                seconds,
                                fps,
                                ratio,
                                width,
                                height,
                                shots,
                              } = {},
                            ) => {
                              if (!guard()) return;
                              const n = byId.get(
                                nodeOfPage(full.asset, full.node)?.id,
                              );
                              receive(
                                [file],
                                n ? [n.x + n.w + 72, n.y] : undefined,
                                undefined,
                                {
                                  more: note ? { note } : null,
                                  then: ([node], [a]) => {
                                    if (!node || !a) return;
                                    const item = {
                                      kind: 'video',
                                      asset: a.id,
                                      node: node.id,
                                      name: a.name,
                                      len: seconds,
                                      w: width,
                                      h: height,
                                    };
                                    placeMovie([item], [node], {
                                      edit: renderEdit(item, {
                                        ratio,
                                        fps,
                                        shots,
                                      }),
                                    });
                                  },
                                },
                              );
                            },
                            fileMax: FILE_MAX,
                          }
                        : null
                    }
                    // Design saves each version on the node that made the file (a
                    // file node shows the new file instead).
                    design={
                      editable && saveDesign
                        ? {
                            commands: designCommands,
                            library: assets,
                            // The files on this canvas, for the Design tab's Assets.
                            canvas: canvasFiles,
                            // Open in 3D editor (model3d/pageScene.js): the scene a
                            // page draws, as a model of its own beside the page's
                            // node with a note of what came over, opened in the 3D
                            // editor; the new file, or null.
                            open3d: model3d
                              ? (file, { note, asset }) =>
                                  new Promise((done) => {
                                    if (!guard()) return done(null);
                                    const n = nodeOf(asset);
                                    receive(
                                      [file],
                                      n ? [n.x + n.w + 72, n.y] : undefined,
                                      undefined,
                                      {
                                        more: note ? { note } : null,
                                        then: async (placed, [a]) => {
                                          // (Opened as signed, so the editor can load it.)
                                          const shown =
                                            a &&
                                            ((await Promise.resolve(
                                              assetOf?.(a.id),
                                            ).catch(() => null)) ||
                                              a);
                                          if (shown)
                                            setFull({
                                              asset: shown,
                                              editing: true,
                                            });
                                          done(shown || null);
                                        },
                                      },
                                    );
                                  })
                              : null,
                            // The canvas's motion scenes, for the Design tab's Insert ›
                            // From Fil (design/media.js).
                            scenes: () => {
                              const out = [];
                              for (const n of nodes) {
                                const a =
                                  n.kind === 'code' && n.c?.format === 'motion'
                                    ? outputOf(n)
                                    : null;
                                if (a && !a.archived)
                                  out.push({
                                    kind: 'motion',
                                    key: n.id,
                                    name:
                                      n.c.name ||
                                      byId.get(n.id)?.name ||
                                      a.name ||
                                      'Motion',
                                    asset: a,
                                    thumb: a.thumb || null,
                                  });
                              }
                              return out;
                            },
                            // Markdown or text a Code node wrote, rewritten or added to
                            // by Claude from the full view's inspector (server/docEdit.js).
                            askText: (asset, text, mode, instruction) =>
                              api('docEdit', {
                                workspaceId: canvas.workspace_id,
                                canvasId: canvas.id,
                                name: String(
                                  nodeOf(asset)?.name || asset.name || '',
                                ).slice(0, 200),
                                text,
                                mode,
                                instruction,
                              }),
                            stamp: siteStamp,
                            // (`auto`: saved on its own as changes settle, said quietly.)
                            onSave: async ({
                              asset,
                              auto,
                              page,
                              branch,
                              ...change
                            }) => {
                              if (!guard()) return null;
                              // On a branch: a version of its own, the page's node left as it is.
                              if (branch)
                                return saveDesign({ asset, ...change });
                              const { out, cur } = await saveOnNode({
                                asset,
                                page: contentOf(page) ? page : full.node,
                                ...change,
                              });
                              if (cur && out?.asset) {
                                // A design system: what its pages read now, until the
                                // canvas has the new version.
                                if (asset.mime_type === SYSTEM_MIME) {
                                  if (typeof change.text === 'string')
                                    freshSystems.current.set(cur.id, {
                                      asset: out.asset,
                                      text: change.text,
                                      prev: asset.id,
                                    });
                                  else freshSystems.current.delete(cur.id);
                                }
                              }
                              if (!auto && !out?.moved)
                                toast(
                                  change.restore
                                    ? `Restored a version of ${cur?.name || asset.name}`
                                    : `Saved a new version of ${cur?.name || asset.name}`,
                                  { quiet: true },
                                );
                              return out;
                            },
                            history: fileHistory,
                            formFiles: false,
                            // A page's branches (design/branches.js), on its node: read,
                            // kept, and the version the page itself is at.
                            branches: {
                              list: (node) => contentOf(node)?.branches || [],
                              keep: (node, list) =>
                                guard() ? save(node, { branches: list }) : null,
                              main: (node) => {
                                const n = byId.get(node);
                                const c = contentOf(node);
                                return n?.kind === 'asset'
                                  ? assetById.get(c?.assetId) || null
                                  : c
                                    ? outputOf({ c })
                                    : null;
                              },
                            },
                            // The agent (DesignAgent.jsx): a page revision run on the
                            // page's node, on any code model: find-and-replace edits,
                            // or the page written whole on OpenAI's (server/code.js).
                            // Its menu lists the code models a Code node's does, those
                            // this server can't run marked (`off`).
                            agent: (() => {
                              const models = makersFor('code');
                              const off = (m) => unavailable(m, capabilities);
                              if (models.every(off)) return null;
                              // The images wired into a page's node (its references,
                              // the pictures made for it): the agent knows them by
                              // their addresses, as the run that made the page did,
                              // so it can put them in.
                              const picturesOf = (asset) => {
                                const n = asset && liveNodeOf(asset);
                                if (!n) return [];
                                return sortInputs(
                                  'code',
                                  withAttached(inputsOf(n.id)),
                                ).images.filter((a) => a.id !== asset.id);
                              };
                              // What one message sends besides the page: the pictures
                              // attached to it (`attached`, ids; one since taken out
                              // of the library left out) and those wired in, each by
                              // its address (`references`, as many as a run takes
                              // beside its page); and of them the images it looks at
                              // (`look`): those attached, then the wired ones the
                              // planner said it has to see (`seen`), as many as
                              // `model` reads. The rest aren't sent as pictures: an
                              // edit seldom needs them, and each costs a run as much
                              // as a page of text.
                              const sentOf = (
                                asset,
                                model,
                                attached = [],
                                seen = [],
                              ) => {
                                const mine = attached.filter((id) => {
                                  const a = assetById.get(id);
                                  return (
                                    !a || (!a.archived && a.kind === 'image')
                                  );
                                });
                                const references = [
                                  ...new Set([
                                    ...mine,
                                    ...picturesOf(asset).map((a) => a.id),
                                  ]),
                                ]
                                  .filter((id) => id !== asset.id)
                                  .slice(0, 15);
                                const look = [...new Set([...mine, ...seen])]
                                  .filter((id) => references.includes(id))
                                  .slice(0, model.images ?? 0);
                                return { references, look };
                              };
                              // What an edit of a site's page reads besides the page:
                              // the site's design system and data, each its newest
                              // file (one just saved here too, until the canvas has
                              // it), as references the server reads as compact text
                              // (composeSystem, composeData), and its pages by name and
                              // address (`site`), so what it adds is built from the
                              // site's tokens and components, shows its data and links
                              // to its pages. With `bytes`, about how much they add.
                              const siteOf = (node) => {
                                const none = { refs: [], site: '', bytes: 0 };
                                if (
                                  !node ||
                                  node.kind !== 'code' ||
                                  node.c?.format !== 'site'
                                )
                                  return none;
                                const sn = systemNodeFor(node.id);
                                let sys = sn ? outputOf({ c: sn.c }) : null;
                                const fresh =
                                  sn && freshSystems.current.get(sn.id);
                                if (fresh && (!sys || sys.id === fresh.prev))
                                  sys = fresh.asset;
                                const datas = dataFeeding(node.id).map(
                                  ({ node: dn, asset: a }) => {
                                    const f = freshData.current.get(dn.id);
                                    return f &&
                                      a.id !== f.asset.id &&
                                      f.was === a.id
                                      ? f.asset
                                      : a;
                                  },
                                );
                                const pages = sn
                                  ? siteList(sn.id, node.id)
                                  : [];
                                const site =
                                  pages.length > 1
                                    ? pages
                                        .map((p) => {
                                          const slug = siteSlug(pages, p);
                                          const detail =
                                            p.c?.detail ||
                                            byId.get(p.id)?.c?.detail;
                                          return `- ${p.name || 'Page'}: ${detail ? `${detail}/<slug>, a page for each entry of ${detail}` : `${slug || 'index'}.html`}${p.id === node.id ? ' (this page)' : ''}`;
                                        })
                                        .join('\n')
                                        .slice(0, 2000)
                                    : '';
                                const capped = (a) =>
                                  Math.min(a?.size_bytes || 0, 60000);
                                return {
                                  refs: [
                                    ...(sys ? [sys.id] : []),
                                    ...datas.map((a) => a.id),
                                  ].filter((id) => id !== node.id),
                                  site,
                                  bytes:
                                    capped(sys) +
                                    datas.reduce((n, a) => n + capped(a), 0) +
                                    site.length,
                                };
                              };
                              return {
                                models,
                                off,
                                // Its price, { min, max }: the least it's likely to
                                // cost and the most it holds (creditRange), with the
                                // images it's sent (`refs`).
                                rangeOf: (
                                  model,
                                  { effort, chars, pageBytes, refs = 0 },
                                ) =>
                                  creditRange(model, {
                                    ...settingsFor(model, {
                                      effort,
                                      format: 'website',
                                    }),
                                    chars,
                                    pageBytes,
                                    refs: Math.min(refs, model.images ?? 0),
                                  }),
                                costOf: (
                                  model,
                                  { effort, chars, pageBytes, refs = 0 },
                                ) =>
                                  creditsFor(model, {
                                    ...settingsFor(model, {
                                      effort,
                                      format: 'website',
                                    }),
                                    chars,
                                    pageBytes,
                                    refs: Math.min(refs, model.images ?? 0),
                                  }),
                                // The images attached to page `asset`, as the
                                // planner reads them ({ id, name, about }; it's sent
                                // the names and abouts): first those attached to the
                                // message itself (`sent`: { id, name }). Its plan's
                                // `look` picks from them by index.
                                attachedOf: (asset, sent = []) =>
                                  [
                                    ...sent.map((p) => ({
                                      id: p.id,
                                      name: (p.name || '').slice(0, 80),
                                      about: 'attached to what they write now',
                                    })),
                                    ...picturesOf(asset)
                                      .filter(
                                        (a) => !sent.some((p) => p.id === a.id),
                                      )
                                      .map((a) => ({
                                        id: a.id,
                                        name: (a.name || '').slice(0, 80),
                                        about: promptShows(a.prompt)
                                          .replace(/\s+/g, ' ')
                                          .slice(0, 300),
                                      })),
                                  ].slice(0, 16),
                                // About how much the site's parts add to an edit of
                                // page `asset` (siteOf), for the price shown.
                                siteBytesOf: (asset) =>
                                  siteOf(asset && liveNodeOf(asset)).bytes,
                                // A picture attached to one message (the box's +, a
                                // drop or a paste): into the library as the image
                                // picker's go, quietly, the box showing it. Its asset,
                                // or null.
                                upload: (file) =>
                                  uploadPicture(file, { quiet: true }),
                                // Those images to show with what's sent ({ id, name,
                                // thumb }), and one again by its id.
                                picturesFor: (asset) =>
                                  picturesOf(asset).map((a) => ({
                                    id: a.id,
                                    name: a.name || '',
                                    thumb: a.thumb || a.url || null,
                                  })),
                                pictureOf: (id) => {
                                  const a = assetById.get(id);
                                  return a && !a.archived
                                    ? {
                                        id,
                                        name: a.name || '',
                                        thumb: a.thumb || a.url || null,
                                      }
                                    : null;
                                },
                                whyNot: (model, cost) =>
                                  unavailable(model, capabilities) || blocked(),
                                // Starts the run (after its cost is confirmed) and puts
                                // it on the page's node, so the canvas shows it too.
                                // `brief`: the plan it follows, or the direction it
                                // takes; `candidate`: one of the directions compared
                                // (variations), kept off the node until it's picked.
                                run: async ({
                                  asset,
                                  opened,
                                  page,
                                  prompt,
                                  model,
                                  effort,
                                  focus,
                                  part,
                                  history,
                                  making,
                                  brief,
                                  reads,
                                  candidate = false,
                                  noun = 'page',
                                  approve,
                                  attached = [],
                                  look = [],
                                }) => {
                                  if (!guard()) return null;
                                  // Read fresh: a save just before this added the file.
                                  const cur =
                                    nodeOfPage(asset, page) ||
                                    (opened && liveNodeOf(opened));
                                  if (!cur)
                                    throw new Error(
                                      'This page isn’t on the canvas any more.',
                                    );
                                  const n = cur;
                                  const id = uid();
                                  const settings = settingsFor(model, {
                                    effort,
                                    format: cur.c.format || 'website',
                                  });
                                  // The version of the page its conversation with
                                  // Claude began from, while Claude still has it
                                  // (design/agentBase.js): the run sends what changed
                                  // since, not the page again.
                                  const base = candidate
                                    ? null
                                    : baseFor(cur.id, {
                                        model: model.id,
                                        effort: settings.effort,
                                        jobOf: (j) => jobById.get(j),
                                      });
                                  await generate({
                                    id,
                                    medium: 'code',
                                    model: model.id,
                                    prompt,
                                    ...settings,
                                    ...(base ? { base } : {}),
                                    ...(() => {
                                      // The page, its site's parts, then the pictures,
                                      // 16 at most; the images it looks at among them.
                                      const parts = siteOf(cur);
                                      const sent = sentOf(
                                        asset,
                                        model,
                                        attached,
                                        look,
                                      );
                                      const references = [
                                        ...new Set([
                                          asset.id,
                                          ...parts.refs,
                                          ...sent.references,
                                        ]),
                                      ].slice(0, 16);
                                      return {
                                        references,
                                        look: sent.look.filter((x) =>
                                          references.includes(x),
                                        ),
                                        ...(parts.site
                                          ? { site: parts.site }
                                          : {}),
                                      };
                                    })(),
                                    source: asset.id,
                                    ask: {
                                      title: `Agent edit on ${cur.c.name || asset.name}`,
                                      detail: `${model.name} changes this ${noun}’s code where it needs to and saves the result as a new version you can undo or restore.`,
                                      confirm: `Edit ${noun}`,
                                      // (The agent's thread asks, not a dialog.)
                                      ...(approve ? { approve } : {}),
                                    },
                                    ...(focus ? { focus } : {}),
                                    // On a page too long to send whole, where the
                                    // part it's about is (server/pageExcerpt.js).
                                    ...(part ? { part } : {}),
                                    ...(making ? { making } : {}),
                                    ...(brief ? { brief } : {}),
                                    // The skills and links its planner read for it
                                    // (server/agentMedia.js).
                                    ...(reads?.length ? { reads } : {}),
                                    ...(history?.length ? { history } : {}),
                                  });
                                  // A direction waits off the node to be compared.
                                  if (candidate) return id;
                                  // Started: the next message goes on from here.
                                  keepBase(cur.id, {
                                    model: model.id,
                                    effort: settings.effort,
                                    base,
                                    job: id,
                                    page: asset.id,
                                  });
                                  // A file node, web page or HTML document takes
                                  // the edit as its file once it's made.
                                  await save(
                                    n.id,
                                    cur.kind === 'asset' || cur.kind === 'doc'
                                      ? { agentJob: id }
                                      : {
                                          // In the gallery in the edited page's place,
                                          // once it's made.
                                          ...withRun(cur.c, id, jobOf(asset)),
                                          runs: (cur.c.runs || 0) + 1,
                                        },
                                  );
                                  return id;
                                },
                                // A run's state and, once saved, its page; `job` is
                                // its row (when it started, what it holds and, once
                                // settled, what it cost).
                                status: (jobId) => {
                                  const j = jobById.get(jobId);
                                  const out = assets.find(
                                    (a) =>
                                      a.storage_path.split('/')[1] === jobId &&
                                      a.storage_path.endsWith('/output-0'),
                                  );
                                  return {
                                    status: j?.status || 'submitting',
                                    error: j?.error || '',
                                    asset: out || null,
                                    job: j || null,
                                  };
                                },
                                cancel: (jobId) => api('cancel', { id: jobId }),
                                // A direction compared (run with `candidate`), made the
                                // node's newest run, as an edit's is once it's
                                // started: the canvas takes it in step with its site
                                // (finishSite) and it lands as one.
                                pick: async (asset, jobId, page) => {
                                  const cur = nodeOfPage(asset, page);
                                  if (!cur)
                                    throw new Error(
                                      'This page isn’t on the canvas any more.',
                                    );
                                  await save(
                                    cur.id,
                                    cur.kind === 'asset' || cur.kind === 'doc'
                                      ? { agentJob: jobId }
                                      : {
                                          ...withRun(
                                            cur.c,
                                            jobId,
                                            jobOf(asset),
                                          ),
                                          runs: (cur.c.runs || 0) + 1,
                                        },
                                  );
                                },
                                // What run `jobId`'s page is once the canvas has
                                // taken it in step with its site's parts (finishSite):
                                // { asset, text }, or null when it isn't a site's (or
                                // didn't finish here in time). An edit lands as that.
                                settled: async (jobId) => {
                                  const n = [...rowsRef.current.keys()]
                                    .map(contentOf)
                                    .find(
                                      (c) =>
                                        c &&
                                        kindOf(c) === 'code' &&
                                        jobsOf(c).includes(jobId),
                                    );
                                  if (
                                    !n ||
                                    !['site', 'react'].includes(n.format)
                                  )
                                    return null;
                                  // (It starts once the canvas has the run's file.)
                                  for (
                                    let i = 0;
                                    i < 20 && !siteSettling.current.has(jobId);
                                    i++
                                  )
                                    await new Promise((r) =>
                                      setTimeout(r, 150),
                                    );
                                  const done = siteSettling.current.get(jobId);
                                  return done
                                    ? Promise.race([
                                        done,
                                        new Promise((r) =>
                                          setTimeout(() => r(null), 30000),
                                        ),
                                      ])
                                    : null;
                                },
                                // What a message needs, read by Claude Sonnet 5.6
                                // before it's priced (free; the helper allowance;
                                // server/agentMedia.js): an answer to a question, or
                                // the pictures and videos a change makes. `thread` is
                                // the conversation so far, `outline` the page's words.
                                plan: ({
                                  prompt,
                                  focus,
                                  history,
                                  title,
                                  pictures,
                                  attached,
                                  look,
                                  thread,
                                  outline,
                                  answer,
                                  pages,
                                  home,
                                  here,
                                  newPage,
                                  parts,
                                  work,
                                }) =>
                                  api('agentMedia', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt,
                                    ...(focus ? { focus } : {}),
                                    history: history || [],
                                    title: String(title || '').slice(0, 200),
                                    pictures,
                                    ...(attached?.length
                                      ? {
                                          attached: attached.map(
                                            ({ name, about }) => ({
                                              name,
                                              about,
                                            }),
                                          ),
                                        }
                                      : {}),
                                    ...(look
                                      ? { look: String(look).slice(0, 400) }
                                      : {}),
                                    ...(thread?.length ? { thread } : {}),
                                    ...(outline
                                      ? {
                                          outline: String(outline).slice(
                                            0,
                                            8000,
                                          ),
                                        }
                                      : {}),
                                    ...(answer === false
                                      ? { answer: false }
                                      : {}),
                                    // Whether it can make a new page of the site (or
                                    // delete one), and the names of those it has: the
                                    // home page's and this one's too.
                                    ...(newPage
                                      ? {
                                          newPage: true,
                                          pages: (pages || [])
                                            .slice(0, 60)
                                            .map((n) => String(n).slice(0, 60)),
                                          ...(home
                                            ? {
                                                home: String(home).slice(0, 60),
                                              }
                                            : {}),
                                          ...(here
                                            ? {
                                                here: String(here).slice(0, 60),
                                              }
                                            : {}),
                                        }
                                      : {}),
                                    // A page too long to send whole: its parts, for
                                    // the plan to say which one a change is about.
                                    ...(parts?.length
                                      ? {
                                          parts: parts
                                            .slice(0, 40)
                                            .map((n) =>
                                              String(n).slice(0, 200),
                                            ),
                                        }
                                      : {}),
                                    // It may hand the message to Claude working with
                                    // Fil's tools (server/designChat.js).
                                    ...(work ? { work: true } : {}),
                                  }),
                                // Claude working on a message with Fil's tools
                                // (server/designChat.js, design/designWork.js): the
                                // canvas's chat, in a chat of the page's node's own
                                // (`agentChat`), as the 3D and Slides editors' agents ask
                                // it.
                                work:
                                  editable &&
                                  capabilities?.providers?.anthropic !== false
                                    ? (asset, page) => {
                                        const n =
                                          (page &&
                                            byId.get(page)?.kind === 'code' &&
                                            byId.get(page)) ||
                                          (asset &&
                                            (nodeOfPage(asset, page) ||
                                              liveNodeOf(asset)));
                                        return n
                                          ? model3dAgentFor(asset, n.id, {
                                              fixed: true,
                                            })
                                          : null;
                                      }
                                    : null,
                                // A change written as a plan first (plan mode), the
                                // directions compared for one (variations) and a look
                                // at what an edit made, each read by Claude Sonnet 5.6
                                // (server/agentPlan.js).
                                writePlan: ({
                                  prompt,
                                  focus,
                                  title,
                                  look,
                                  outline,
                                  thread,
                                  making,
                                  reads,
                                }) =>
                                  api('agentPlan', {
                                    op: 'plan',
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt,
                                    ...(focus ? { focus } : {}),
                                    title: String(title || '').slice(0, 200),
                                    ...(look
                                      ? { look: String(look).slice(0, 400) }
                                      : {}),
                                    ...(outline
                                      ? {
                                          outline: String(outline).slice(
                                            0,
                                            8000,
                                          ),
                                        }
                                      : {}),
                                    ...(thread?.length ? { thread } : {}),
                                    ...(making ? { making } : {}),
                                    ...(reads?.length ? { reads } : {}),
                                  }),
                                directions: ({
                                  n,
                                  prompt,
                                  focus,
                                  title,
                                  look,
                                  outline,
                                  thread,
                                  reads,
                                }) =>
                                  api('agentPlan', {
                                    op: 'directions',
                                    n,
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt,
                                    ...(focus ? { focus } : {}),
                                    title: String(title || '').slice(0, 200),
                                    ...(look
                                      ? { look: String(look).slice(0, 400) }
                                      : {}),
                                    ...(outline
                                      ? {
                                          outline: String(outline).slice(
                                            0,
                                            8000,
                                          ),
                                        }
                                      : {}),
                                    ...(thread?.length ? { thread } : {}),
                                    ...(reads?.length ? { reads } : {}),
                                  }).then((r) => r.directions),
                                review: ({ title, outline, names, shots }) =>
                                  api('agentLook', {
                                    op: 'review',
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt: 'Review this page',
                                    title,
                                    outline,
                                    names,
                                    shots,
                                  }),
                                look: ({ prompt, focus, brief, did, shots }) =>
                                  api('agentLook', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt,
                                    ...(focus ? { focus } : {}),
                                    ...(brief ? { brief } : {}),
                                    ...(did ? { did } : {}),
                                    shots,
                                  }),
                                // A file node shows the edited page instead.
                                adopt: async (from, to, page) => {
                                  const n = nodeOfPage(from, page);
                                  if (n?.kind === 'asset')
                                    await save(n.id, { assetId: to.id });
                                },
                              };
                            })(),
                            // The site a page is part of, as files: every page its
                            // design system feeds, their pictures, its data and the
                            // system itself (siteZip).
                            site: createCode
                              ? {
                                  download: downloadSite,
                                  // The site's pages (those its design system feeds),
                                  // each with its address, for a link to one.
                                  pagesOf: (asset, on) => {
                                    const node = nodeOfPage(asset, on);
                                    if (!node) return [];
                                    const sys = systemNodeFor(node.id);
                                    const list = sys
                                      ? pagesFedBy(sys.id)
                                      : [{ id: node.id, c: node.c }];
                                    return list.map((p) => {
                                      const slug = siteSlugOf(p.id);
                                      return {
                                        key: p.id,
                                        name:
                                          byId.get(p.id)?.name ||
                                          p.c?.name ||
                                          'Page',
                                        href: `${slug || 'index'}.html`,
                                        slug,
                                        home: slug === '',
                                        here: p.id === node.id,
                                        inSite: !!sys,
                                        path: contentOf(p.id)?.path || null,
                                        // A collection's detail page has a page per entry instead.
                                        ...(byId.get(p.id)?.c.detail
                                          ? { detail: byId.get(p.id).c.detail }
                                          : {}),
                                      };
                                    });
                                  },
                                }
                              : null,
                            // A new picture for one of a page's images (the Design
                            // tab's Image section): an image run, beside the page on
                            // the canvas, its result put in the image's place.
                            images: (() => {
                              const models = makersFor('image').filter(
                                (m) => !unavailable(m, capabilities),
                              );
                              if (!models.length) return null;
                              return {
                                models,
                                // The most it costs, as the server quotes it ({w, h, ref,
                                // fromPicture, prompt, clear}; regen.js).
                                costOf: (model, o) => regenCost(model, o),
                                whyNot: (model, cost) =>
                                  unavailable(model, capabilities) || blocked(),
                                run: async ({
                                  asset,
                                  prompt,
                                  model,
                                  ref,
                                  fromPicture,
                                  clear,
                                  w,
                                  h,
                                  res = null,
                                  name = 'New picture',
                                  approve,
                                  page: on = null,
                                }) => {
                                  if (!guard()) return null;
                                  const page = nodeOfPage(asset, on);
                                  const id = uid();
                                  const references = regenRefs(
                                    model,
                                    ref,
                                    fromPicture,
                                  );
                                  const keep = !!clear && drawsClear(model);
                                  const settings = regenSettings(
                                    model,
                                    w,
                                    h,
                                    keep,
                                    res,
                                  );
                                  await generate({
                                    id,
                                    medium: 'image',
                                    model: model.id,
                                    prompt: regenPrompt(
                                      prompt,
                                      references.length > 0,
                                      keep,
                                    ),
                                    ...settings,
                                    references,
                                    // The price on Regenerate's button is its
                                    // confirmation: it asks again only when the quote
                                    // comes back higher. The agent asks in its thread
                                    // (`approve`), for everything a request makes.
                                    ...(approve
                                      ? {}
                                      : {
                                          maxCents: regenCost(model, {
                                            w,
                                            h,
                                            ref,
                                            fromPicture,
                                            prompt,
                                            clear: keep,
                                            res,
                                          }),
                                        }),
                                    ask: {
                                      title: 'A new picture',
                                      detail: `${model.name} makes a new picture for ${page?.c.name || 'this page'}${references.length ? ', starting from the one there now' : ''}. It goes in its place when it’s done, and shows on the canvas beside the page.`,
                                      confirm: 'Make picture',
                                      ...(approve ? { approve } : {}),
                                    },
                                    onStart: () =>
                                      record(() => {
                                        const anchor =
                                          page && byId.get(page.id);
                                        const at = anchor
                                          ? freeSpot(
                                              bbox([anchor]).r + 72,
                                              bbox([anchor]).y,
                                              NODE_W.image,
                                              EST_H.image,
                                              'right',
                                            )
                                          : undefined;
                                        // The node keeps what the run was: its model,
                                        // ratio and size, one picture.
                                        placeNode(
                                          'image',
                                          at,
                                          [],
                                          {
                                            name,
                                            prompt,
                                            model: model.id,
                                            ...settings,
                                            arSet: true,
                                            jobId: id,
                                            jobs: [id],
                                            runs: 1,
                                          },
                                          { quiet: true },
                                        );
                                      }),
                                  });
                                  return id;
                                },
                                // Fil's image tools on one of a page's pictures (Edit,
                                // in its Image section): the setup for the full view
                                // that opens over the page, `onFile` hearing what Crop
                                // or Effects kept; and those that just run.
                                // A picture of a page, on the canvas beside it.
                                keepOnCanvas: (pageAsset, file, on = null) =>
                                  keepPictureFile(
                                    pageAsset,
                                    [file],
                                    null,
                                    () => {},
                                    on,
                                  ),
                                editFor: ({ page, onFile, on = null }) =>
                                  editSetup({
                                    capabilities,
                                    blocked,
                                    onSubmit: (go) =>
                                      runPictureEdit(page, go, on),
                                    follow: followPictureEdit,
                                    onFiles: (files, asset) =>
                                      keepPictureFile(
                                        page,
                                        files,
                                        asset,
                                        onFile,
                                        on,
                                      ),
                                    fileMax: FILE_MAX,
                                    toast,
                                    one: true,
                                  }),
                                tools: {
                                  of: pictureTool,
                                  cost: pictureToolCost,
                                  run: runPictureTool,
                                },
                                // A library file, signed so it can be shown.
                                fileOf: (id) =>
                                  Promise.resolve(assetOf?.(id)).catch(
                                    () => null,
                                  ),
                                // An agent's picture saved at the size its spot needs
                                // (small, medium or large; server/webSize.js) before
                                // it goes in.
                                webSize: (asset, size) =>
                                  api('webSize', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    assetId: asset.id,
                                    size: ['small', 'medium', 'large'].includes(
                                      size,
                                    )
                                      ? size
                                      : 'large',
                                  }),
                                // A run's state and, once made, its picture.
                                status: (jobId) => {
                                  const j = jobById.get(jobId);
                                  const out =
                                    assets.find(
                                      (a) =>
                                        a.storage_path ===
                                          `${workspaceId}/${jobId}/output-0` &&
                                        a.kind === 'image',
                                    ) ||
                                    assets.find(
                                      (a) =>
                                        a.storage_path.split('/')[1] ===
                                          jobId && a.kind === 'image',
                                    );
                                  return {
                                    status: j?.status || 'submitting',
                                    error: j?.error || '',
                                    asset: out || null,
                                  };
                                },
                                // Prompts for a new picture in place of the one
                                // `prompt` describes, each another subject, written by
                                // Claude Sonnet 5.6 from it, the picture there now and
                                // the words `around` it (free; the helper allowance),
                                // none of `previous`.
                                ideas: async ({
                                  prompt,
                                  ref,
                                  clear = false,
                                  previous = [],
                                  around = '',
                                }) => {
                                  const out = await api('imageIdeas', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    prompt: prompt.trim().slice(0, 4000),
                                    references: ref ? [ref] : [],
                                    // A cutout's ideas are subjects with no backdrop.
                                    transparent: !!clear,
                                    context: around.slice(0, 1000),
                                    count: 3,
                                    previous: previous
                                      .slice(-12)
                                      .map((d) => d.slice(0, 400)),
                                  });
                                  return out.ideas || [];
                                },
                                // Quick words (server/quickWords.js; free, the helper
                                // allowance): a text rewritten, a picture's alt text.
                                words: ({
                                  way,
                                  html,
                                  text,
                                  tag,
                                  around = '',
                                }) =>
                                  api('quickWords', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    way,
                                    html,
                                    text,
                                    tag,
                                    around: around.slice(0, 1000),
                                  }),
                                altText: ({ ref, around = '' }) =>
                                  api('quickWords', {
                                    workspaceId,
                                    canvasId: canvas.id,
                                    way: 'alt',
                                    assetId: ref,
                                    around: around.slice(0, 1000),
                                  }),
                              };
                            })(),
                            // A video the agent makes for a page (DesignEditor.jsx):
                            // a video run, beside the page on the canvas, its result
                            // put where the agent marked.
                            videos: (() => {
                              const models = makersFor('video').filter(
                                (m) => !unavailable(m, capabilities),
                              );
                              if (!models.length) return null;
                              return {
                                models,
                                costOf: (model, o) => videoCost(model, o),
                                whyNot: (model, cost) =>
                                  unavailable(model, capabilities) || blocked(),
                                run: async ({
                                  asset,
                                  prompt,
                                  model,
                                  w,
                                  h,
                                  name = 'New video',
                                  approve,
                                }) => {
                                  if (!guard()) return null;
                                  const page = liveNodeOf(asset);
                                  const id = uid();
                                  const settings = videoSettings(model, w, h);
                                  await generate({
                                    id,
                                    medium: 'video',
                                    model: model.id,
                                    prompt,
                                    ...settings,
                                    references: [],
                                    ...(approve
                                      ? {}
                                      : {
                                          maxCents: videoCost(model, {
                                            w,
                                            h,
                                            prompt,
                                          }),
                                        }),
                                    ask: {
                                      title: 'A new video',
                                      detail: `${model.name} makes a video for ${page?.c.name || 'this page'}. It goes in the page when it’s done, and shows on the canvas beside it.`,
                                      confirm: 'Make video',
                                      ...(approve ? { approve } : {}),
                                    },
                                    onStart: () =>
                                      record(() => {
                                        const anchor =
                                          page && byId.get(page.id);
                                        const at = anchor
                                          ? freeSpot(
                                              bbox([anchor]).r + 72,
                                              bbox([anchor]).y,
                                              NODE_W.video,
                                              EST_H.video,
                                              'right',
                                            )
                                          : undefined;
                                        placeNode(
                                          'video',
                                          at,
                                          [],
                                          {
                                            name,
                                            prompt,
                                            model: model.id,
                                            ...settings,
                                            arSet: true,
                                            jobId: id,
                                            jobs: [id],
                                            runs: 1,
                                          },
                                          { quiet: true },
                                        );
                                      }),
                                  });
                                  return id;
                                },
                                // A run's state and, once made, its video.
                                status: (jobId) => {
                                  const j = jobById.get(jobId);
                                  const out = assets.find(
                                    (a) =>
                                      a.storage_path.split('/')[1] === jobId &&
                                      a.kind === 'video',
                                  );
                                  return {
                                    status: j?.status || 'submitting',
                                    error: j?.error || '',
                                    asset: out || null,
                                  };
                                },
                              };
                            })(),
                            // Site data (siteData.js, DataEditor.jsx): what a page
                            // shows, and filling it in again on every page a data
                            // file feeds once it's saved.
                            // `where`: the canvas a list kept in step with a sheet
                            // is synced on (DataLink.jsx).
                            data: createCode
                              ? {
                                  of: dataOfPage,
                                  updatePages: updateDataPages,
                                  upload: uploadPicture,
                                  uploadMedia,
                                  pictures: importPictures,
                                  where: { workspaceId, canvasId: canvas.id },
                                }
                              : null,
                            // Design systems (designSystem.js, DesignAssets.jsx): the
                            // one a page uses (the system node its tokens name, else
                            // the one feeding it), making one, saving its versions and
                            // opening it.
                            system: createCode
                              ? {
                                  of: async (asset, hint, on) => {
                                    if (asset.mime_type === SYSTEM_MIME)
                                      return { self: true };
                                    const page = nodeOfPage(asset, on);
                                    const named = hint && contentOf(hint);
                                    // The one linked to it first: a site pasted whole
                                    // still names its original's in the file they share.
                                    const sn =
                                      (page && systemNodeFor(page.id, hint)) ||
                                      (named &&
                                      kindOf(named) === 'code' &&
                                      named.format === 'system'
                                        ? { id: hint, c: named }
                                        : null);
                                    if (!sn) return null;
                                    let out = outputOf({ c: sn.c });
                                    // A version just saved here, until it's read back.
                                    // (Until the canvas shows a version other than the
                                    // one it replaced.)
                                    const fresh = freshSystems.current.get(
                                      sn.id,
                                    );
                                    if (
                                      fresh &&
                                      (!out ||
                                        out.id === fresh.asset.id ||
                                        out.id === fresh.prev)
                                    )
                                      return {
                                        node: sn.id,
                                        asset: fresh.asset,
                                        text: fresh.text,
                                        name: systemName(fresh.text),
                                      };
                                    if (fresh)
                                      freshSystems.current.delete(sn.id);
                                    if (!out) {
                                      // Running (or just started), never run, or
                                      // its run didn't finish.
                                      const c = contentOf(sn.id) || sn.c;
                                      const job =
                                        c.jobId && jobById.get(c.jobId);
                                      const name = c.name || 'Design system';
                                      if (
                                        c.jobId &&
                                        (!job || ACTIVE.includes(job.status))
                                      )
                                        return {
                                          node: sn.id,
                                          name,
                                          pending: true,
                                        };
                                      return {
                                        node: sn.id,
                                        name,
                                        missing: c.jobId ? 'failed' : 'unrun',
                                      };
                                    }
                                    const text = await pageText(out);
                                    return {
                                      node: sn.id,
                                      asset: out,
                                      text,
                                      name: systemName(text),
                                    };
                                  },
                                  // A system for the page `asset`: read from it
                                  // (free), imported (free), or made with AI (paid,
                                  // confirmed first). It feeds the page.
                                  create: async ({
                                    asset,
                                    mode,
                                    sys,
                                    unsaved,
                                  }) => {
                                    const page = liveNodeOf(asset);
                                    if (mode !== 'ai')
                                      return importSystem(sys, {
                                        link: { asset },
                                        reason:
                                          mode === 'import'
                                            ? 'import'
                                            : 'extract',
                                        note:
                                          mode === 'import'
                                            ? sys.note
                                            : `Made from ${page?.c.name || asset.name}`,
                                      });
                                    if (!guard() || !page) return null;
                                    const model =
                                      makersFor('code').find(
                                        (m) =>
                                          m.id === 'claude-sonnet-5-6' &&
                                          !unavailable(m, capabilities),
                                      ) ||
                                      makersFor('code').find(
                                        (m) => !unavailable(m, capabilities),
                                      );
                                    if (!model)
                                      throw new Error(
                                        'No model can make a design system here yet.',
                                      );
                                    const name = `${page.c.name || asset.name} system`;
                                    // Its node goes on the canvas once the cost is
                                    // confirmed, not before.
                                    let id = null;
                                    const jobId = uid();
                                    try {
                                      await generate({
                                        onStart: () =>
                                          record(() => {
                                            const placed = placeNode(
                                              'code',
                                              systemSpot(page),
                                              [],
                                              {
                                                format: 'system',
                                                name,
                                                prompt:
                                                  'Make the design system this page is built from: its colours, type, spacing, radii and shadows as tokens, and its repeated parts as components.',
                                                jobId,
                                                jobs: [jobId],
                                                runs: 1,
                                              },
                                              { quiet: true },
                                            );
                                            id = placed?.id || null;
                                            if (id)
                                              save(
                                                uid(),
                                                {
                                                  type: 'edge',
                                                  from: id,
                                                  to: page.id,
                                                },
                                                { create: true },
                                              );
                                          }),
                                        id: jobId,
                                        medium: 'code',
                                        model: model.id,
                                        prompt:
                                          'Make the design system this page is built from: its colours, type, spacing, radii and shadows as tokens, and its repeated parts as components.',
                                        ...settingsFor(model, {
                                          format: 'system',
                                          effort: 'medium',
                                        }),
                                        references: [asset.id],
                                        ask: {
                                          title: `Make a design system from ${page.c.name || asset.name}`,
                                          detail: `${model.name} reads this page${unsaved ? ' as last saved (not your unsaved changes)' : ''} and writes its design system: tokens and components, laid out as a style guide. It shows on the canvas while it’s made.`,
                                          confirm: 'Make it',
                                        },
                                      });
                                    } catch (e) {
                                      // It didn't start: its node and link go too.
                                      if (id) removeWithLinks(id);
                                      throw e;
                                    }
                                    return id;
                                  },
                                  save: async (sysAsset, text, note, node) => {
                                    const out = await saveDesign({
                                      asset: sysAsset,
                                      text,
                                      ...(note ? { note } : {}),
                                    });
                                    // Read after: a node made a moment ago is only
                                    // in the rows once they've been drawn.
                                    const n = nodeOfPage(sysAsset, node);
                                    if (n && out?.job)
                                      await save(
                                        n.id,
                                        n.kind === 'asset'
                                          ? { assetId: out.asset.id }
                                          : versionOf(n, out.job, sysAsset),
                                      );
                                    if (n && out?.asset)
                                      freshSystems.current.set(n.id, {
                                        asset: out.asset,
                                        text,
                                        prev: sysAsset.id,
                                      });
                                    return out;
                                  },
                                  // Every page the system feeds, brought up to its
                                  // tokens and components (components.js syncPage),
                                  // each as a new version; pages open with unsaved
                                  // changes (`skip`, by node) are left alone.
                                  updatePages: updateSystemPages,
                                  open: (sysAsset) =>
                                    setFull({
                                      asset: sysAsset,
                                      designing: true,
                                    }),
                                  // Libraries (design/libraries.js): the workspace's
                                  // other systems, one's file, and which a site's
                                  // system uses (kept on its node).
                                  libraries: async (node) => ({
                                    list: await librariesFor(node),
                                    using:
                                      (node && contentOf(node)?.libraries) ||
                                      [],
                                  }),
                                  library: systemLibraryOf,
                                  use: async (node, list) => {
                                    if (!node || !contentOf(node) || !guard())
                                      return false;
                                    await save(node, { libraries: list });
                                    return true;
                                  },
                                }
                              : null,
                            // The canvas's pages and design systems, for the Design
                            // tab's Pages (DesignStudio.jsx), and new ones made there.
                            pages: createCode
                              ? {
                                  list: designPages(),
                                  keyOf: (a) =>
                                    nodeOfPage(a, full.node)?.id || null,
                                  create: createPage,
                                  // A website's page, as a pasted link brings it in.
                                  importLink: async (href) => {
                                    const got = await fileFromLink(href, {
                                      workspaceId: canvas.workspace_id,
                                      canvasId: canvas.id,
                                      api,
                                      htmlText,
                                    });
                                    if (!got.web)
                                      throw new Error(
                                        'That link is a file, not a page: drop it on the canvas instead.',
                                      );
                                    return got.web;
                                  },
                                  // Its node renamed (a site page's address follows).
                                  rename: (key, name, opts) =>
                                    act('rename', key, name, opts),
                                  // (Pages, Page settings:) a page's address, the
                                  // home page, a copy, deleting one and the links
                                  // that lead to it.
                                  setPath: setPagePath,
                                  setHome: setHomePage,
                                  duplicate: duplicatePage,
                                  remove: deletePage,
                                  linksTo: pageLinkCount,
                                  // A version restored with its whole site (its
                                  // system, data and pages as they were then), and
                                  // the site as it was then, to look at.
                                  restoreSite,
                                  momentOf: siteMomentView,
                                  // A change across the site, by its design system.
                                  fixSite: (key, changes, opts) =>
                                    fixSiteFiles(
                                      systemNodeFor(key)?.id || null,
                                      changes,
                                      opts,
                                    ),
                                }
                              : null,
                          }
                        : null
                    }
                    // Upscale and Remove background add their node, as the output's
                    // own buttons do, and close the view to show it.
                    tools={{
                      starred: (a) => stars.includes(a.id),
                      ...(favorite ? { star: favorite } : {}),
                      ...(editable
                        ? {
                            upscale: (el, a) => {
                              const n = nodeOf(a);
                              if (!n) return;
                              openMenu(
                                el,
                                UPSCALES.map((u) => ({
                                  v: u.v,
                                  label: u.label,
                                  icon: 'upscale',
                                  sub: upscaleSays(u),
                                })),
                                (v) => {
                                  setFull(null);
                                  upscale(n.id, a, v);
                                },
                              );
                            },
                            cutout: (_, a) => {
                              const n = nodeOf(a);
                              if (!n) return;
                              setFull(null);
                              cutout(n.id, a);
                            },
                          }
                        : {}),
                    }}
                    onClose={() => {
                      setFull(null);
                      setFullFrom(null);
                      exited();
                    }}
                  />
                </DesignExit.Provider>
              </PlanBridge.Provider>
            </SiteSync.Provider>
          ))}
          {docShown && docReady && isCalcDoc(docShown.c) && (
            // A calculator full screen: its sheet, large, saved on its node as
            // it is on the canvas (all of a long one's).
            <CalcLinks.Provider value={calcLink}>
              <CalcFull
                key={docFull.id}
                node={docShown}
                text={docText(docShown.c)}
                editable={editable && isEditableDoc(docShown.c)}
                closeAsk={closeAsk}
                save={(text, base) => editText(docShown.id, 'text', text, base)}
                onPreview={(text) =>
                  act('previewText', docShown.id, 'text', text)
                }
                onClose={() => setDocFull(null)}
              />
            </CalcLinks.Provider>
          )}
          {docAsset && !isCalcDoc(docShown.c) && (
            // A document full screen: edited as a Code node's Markdown is, saved
            // on its node as it would be there.
            <MarkdownTasks.Provider
              value={
                editable && isEditableDoc(docShown.c)
                  ? (n, on) => act('docTask', docShown.id, n, on)
                  : null
              }
            >
              <FullView
                key={docFull.id}
                asset={docAsset}
                writing={
                  docFull.edit &&
                  isEditableDoc(docShown.c) &&
                  (docFull.at || true)
                }
                closeAsk={closeAsk}
                onClose={() => setDocFull(null)}
                noteOf={() => docShown.c.note}
                // One too long to edit in Fil reads in full, and downloads.
                write={
                  editable && isEditableDoc(docShown.c)
                    ? (a, text, note, base) => writeDoc(a, text, base)
                    : undefined
                }
                askText={
                  editable && isEditableDoc(docShown.c)
                    ? (a, text, mode, instruction) =>
                        docEditCall(a.doc.node, text, mode, instruction)
                    : undefined
                }
                // Its pictures replaced from the library or a file.
                pictures={
                  editable
                    ? (p) => (
                        <LibraryPicker
                          {...p}
                          withPresets
                          assets={assets}
                          onUpload={(file) =>
                            new Promise((done) =>
                              dropFiles(
                                [file],
                                (added) => done(added[0] || null),
                                () => done(null),
                              ),
                            )
                          }
                        />
                      )
                    : undefined
                }
              />
            </MarkdownTasks.Provider>
          )}
          <input
            id="lv-pick-system"
            type="file"
            hidden
            accept=".zip,.json,.css,application/zip,application/json,text/css"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const sys = await readSystemFile(
                  f.name,
                  /\.zip$/i.test(f.name)
                    ? new Uint8Array(await f.arrayBuffer())
                    : await f.text(),
                );
                if (!sys.tokens.length && !sys.components.length)
                  throw new Error(
                    'That file has no design tokens or components in it.',
                  );
                importSystem(sys, {
                  at: pickSystem.current,
                  note: `Imported from ${f.name}`,
                });
              } catch (err) {
                toast(err.message, { bad: true });
              }
            }}
          />
          {/* Files and folders picked for a Drive (DriveNode.jsx). */}
          <input
            ref={driveFilesIn}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              const files = [...e.target.files];
              e.target.value = '';
              if (files.length && drivePick.current)
                addToDrive(
                  drivePick.current,
                  drivePaths(files.map((file) => ({ file, path: file.name }))),
                );
            }}
          />
          {/* A folder picked from the + menu's Import, as one dropped. */}
          <input
            ref={importFolderIn}
            type="file"
            multiple
            hidden
            webkitdirectory=""
            onChange={(e) => {
              // (Copied: the input's list empties as its value does.)
              const files = [...e.target.files];
              e.target.value = '';
              if (files.length) addFolder(folderOfFiles(files));
            }}
          />
          <input
            ref={driveFolderIn}
            type="file"
            multiple
            hidden
            webkitdirectory=""
            onChange={(e) => {
              const files = [...e.target.files].filter(
                (f) => !leftOut(f.webkitRelativePath || f.name),
              );
              e.target.value = '';
              if (files.length && drivePick.current)
                addToDrive(
                  drivePick.current,
                  drivePaths(
                    files.map((file) => ({
                      file,
                      path: file.webkitRelativePath || file.name,
                    })),
                  ),
                );
            }}
          />
          <input
            id="lv-pick-data"
            type="file"
            hidden
            accept=".json,.csv,.sql,application/json,text/csv,application/sql"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              if (!(await dataFile(f, pickData.current)))
                toast('That file can’t be read as data: JSON, CSV or SQL.', {
                  bad: true,
                });
            }}
          />
          <input
            data-fil-upload="canvas"
            ref={fileInput}
            type="file"
            multiple
            hidden
            accept={`image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,${AUDIO_ACCEPT},.glb,.lottie,.riv,.pen,.pdf,.txt,.md,.markdown,.csv,.tsv,.json,.html,.htm,.xml,.yaml,.yml`}
            onChange={(e) => {
              const files = [...e.target.files];
              e.target.value = '';
              if (files.length) {
                const addition = addFiles(files, fileAt.current);
                if (e.nativeEvent.detail?.filOpen)
                  e.nativeEvent.detail.ready = addition;
              }
            }}
          />
          <input
            ref={pageInput}
            type="file"
            hidden
            accept=".html,.htm,text/html"
            onChange={(e) => {
              const file = e.target.files[0];
              const id = pageFor.current;
              e.target.value = '';
              if (!file || !id) return;
              const why = tooBig(file, undefined);
              if (why) return toast(why, { bad: true });
              const pdf = isPdf(file);
              if (pdf !== (docExt(byId.get(id)?.c || {}) === 'PDF'))
                return toast(pdf ? 'Choose an HTML file.' : 'Choose a PDF.', {
                  bad: true,
                });
              dropFiles(
                [file],
                (added) =>
                  added[0] &&
                  save(
                    id,
                    pdf ? { pdfId: added[0].id } : { pageId: added[0].id },
                  ),
              );
            }}
          />
          <input
            ref={glbInput}
            type="file"
            hidden
            accept=".glb"
            onChange={(e) => {
              const file = e.target.files[0];
              const id = glbFor.current;
              e.target.value = '';
              if (!file || !id) return;
              if (!/\.glb$/i.test(file.name))
                return toast('Choose a GLB file.', { bad: true });
              // An uploaded model replaces the generated one on this node.
              dropFiles(
                [file],
                (added) =>
                  added[0] &&
                  save(id, {
                    assetId: added[0].id,
                    jobId: null,
                    prev: byId.get(id)?.c.jobId || null,
                  }),
              );
            }}
          />
          {deckGallery && editable && (
            <Suspense fallback={null}>
              <TemplateGallery
                onClose={() => setDeckGallery(null)}
                onUse={(pick) => {
                  const { at, swap } = deckGallery;
                  setDeckGallery(null);
                  const make = (spot) =>
                    addPlan(
                      'deck',
                      spot,
                      pick.theme
                        ? { theme: pick.theme, sample: false }
                        : { template: pick.template },
                    );
                  // Opened from a new node's "…": in that node's place.
                  const n = swap && byId.get(swap);
                  if (n) inPlace(n, make);
                  else make(at);
                }}
              />
            </Suspense>
          )}
          {tastePick && editable && byId.get(tastePick.id) && (
            <Suspense fallback={null}>
              <TastePicker
                key={tastePick.session}
                prompt={info.get(tastePick.id)?.prompt || ''}
                name={byId.get(tastePick.id).name}
                price={(() => {
                  const i = info.get(tastePick.id);
                  return i?.model
                    ? `Up to ${fmtCost(creditRange(i.model, i.settings).max)}`
                    : '';
                })()}
                initial={tasteIds(contentOf(tastePick.id)?.taste)}
                draft={tastePick.draft}
                onDone={(picks) => tasteDone(tastePick, picks)}
                onClose={() => tasteDone(tastePick, null)}
              />
            </Suspense>
          )}
          {recOpen && editable && recOf(byId.get(recOpen.id)?.c) && (
            <Suspense fallback={null}>
              <RecDialogs
                key={recOpen.id}
                n={byId.get(recOpen.id)}
                step={recOpen.step}
                onStep={(step) => setRecOpen((o) => (o ? { ...o, step } : o))}
                onClose={() => setRecOpen(null)}
                max={FILE_MAX}
                url={(id) => assetById.get(id)?.url || null}
                link={assetOf}
                pictures={assets
                  .filter((a) => a.kind === 'image' && !a.archived && !a.prompt)
                  .map((a) => ({
                    id: a.id,
                    name: a.name,
                    thumb: a.thumb || a.url,
                  }))}
                upload={uploadTake}
                save={(patch, said) => {
                  let saved;
                  record(() => {
                    saved = save(recOpen.id, patch);
                  });
                  if (said) toast(said, { quiet: true });
                  return saved;
                }}
                toast={toast}
                source={null}
                clean={
                  cleanVoice &&
                  capabilities?.generation &&
                  capabilities?.providers?.cleanvoice
                    ? {
                        // Started once the take's in, when it costs about what
                        // the recorder said (`most`), else left to the node.
                        run: async (id, opts, most) => {
                          const q = await cleanVoice('quote', {
                            nodeId: id,
                            opts,
                          });
                          if (most != null && q.credits > most)
                            throw new Error(
                              `Cleaning it up costs ${money(q.credits)}: start it from the node’s Clean up.`,
                            );
                          return cleanVoice('start', {
                            nodeId: id,
                            opts,
                            quote: q.token,
                          });
                        },
                      }
                    : null
                }
              />
            </Suspense>
          )}
        </section>
      </DriveNodes.Provider>
    </MarkdownPics.Provider>
  );
}
