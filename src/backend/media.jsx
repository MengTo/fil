import ImageZoom from './ImageZoom.jsx';
import { showUrl } from './svg.js';
import {
  Fragment,
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FROM_LABEL, IMPORT_MODEL } from './videoLinks.js';
import { READ_MODEL } from './videoRead.js';
import { CLIPS_MODEL } from './videoClips.js';
import { TRANSLATE_MODEL } from './videoTranslate.js';
import { revisesFile } from './nodeRuns.js';
import { createPortal } from 'react-dom';
import { Icon, KCOL, KICON, KLABEL, toastNow, useUI } from './ui.jsx';
import { PICTURE_MOST, drivePicture, fileKind } from './drive.js';
import { isLottieAsset } from './lottieFile.js';
import { LottieView } from './LottieView.jsx';
import { isRiveAsset } from './riveFile.js';
import { RiveView } from './RiveView.jsx';
import { downloadDrive, driveBlob, driveReadLink } from './driveApi.js';
import { typeOf } from './folderImport.js';
import { bytes as sizeText } from '../data/fileSizes.js';
import { money } from '../data/money.js';
import { aKey, needsKey } from '../data/providerKeys.js';
import { sharpStep } from './imageSteps.js';
import { MAKE_MEDIA, feedHint, feedOf } from './makeFrom.js';
import { LOGO } from '../data/icons.js';
import { attachField } from './genField.js';
import { corsFor } from './pageSound.js';
import { useBackOver } from './video/backOver.js';
import { LivePage, PAGE_W } from './livePage.jsx';
import { useLive, useLiveHeld } from './liveBudget.js';
import { clipLabel, clipCat, clipIcon } from './clipWords.js';
import {
  usePageLinks,
  downloadPage,
  assetLinks,
  pageAssetIds,
} from './pageAssets.js';
import { guardLinks, usePreviewLinks } from './previewLinks.js';
import { withMotion } from './motion.js';
import { withInteractions } from './interactions.js';
import { isDataAsset } from './siteData.js';
import { failureWords } from '../../server/runFailures.js';
import { isReactText, appPages, routePath, withReactData } from './reactApp.js';
import { syncData } from './design/dataBind.js';
import { withPatcher } from './livePatch.js';
import { keepText, pageText } from './pageText.js';
import DocEditor, { docPic } from './DocEditor.jsx';
import {
  DOC_SCROLLERS,
  spotIn,
  goToSpot,
  pointOf,
  spotsOfDocs,
} from './docSpot.js';
import TextInspector from './TextInspector.jsx';
import { FILE_BYTES } from './docEdit.js';
import { DOC_BYTES } from './longDocs.js';
import { pageClass, readPage, savePage } from './textBlocks.js';
import { useInStep, SiteSync } from './siteLive.js';
export { pageText };
import { DataPreview } from './dataView.jsx';
import { PlanView, PlanBridge } from './planView.jsx';
import { CustomNodeView } from './CustomNode.jsx';
import { isCustomAsset } from './customNode.js';
import { isPlanAsset, planKind, KANBAN_MIME } from './plans.js';
import { DECK_MIME } from './decks.js';
import { DeckView } from './deck/DeckView.jsx';
import { PostView } from './postView.jsx';
import { isPostAsset } from './posts.js';
import { supabase as db, signLink } from './supabase.js';
import { FORMATS, downloadName } from './downloadName.js';
import { askedOf } from './editPrompt.js';
import { Markdown } from './markdown.jsx';
import { openPdf, drawPage } from './docs.js';
import { useLastModels, saveLastModels } from './lastModels.js';
import { modelFacts, noteBesides } from './modelFacts.js';
import { EDIT_TOOLS, UPSCALES, upscaleOf, upscaleSays } from './imageTools.js';
import { loadModelViewer } from '../modelViewer.js';
import {
  modelsFor,
  modelFor,
  defaultModel,
  settingsFor,
  modelLabel,
  RES_LABEL,
  canUpscale,
  imageTool,
  isCutoutModel,
  brandOf,
  BRAND_NAMES,
  creditsFor,
  creditRange,
  MOTIONS,
  MAX_MOTIONS,
  parseChain,
  rigTaskOf,
  BIG_MODEL,
  nearestRatio,
  shortModel,
  isSvgAsset,
  isMarkdownAsset,
  isArticleAsset,
  isTextAsset,
  isProseAsset,
  bestCodeFor,
} from '../../server/models.js';

/* Generation models come from the shared registry in server/models.js, so the
   pickers here only offer what the server will accept. */
export {
  modelsFor,
  modelFor,
  settingsFor,
  modelLabel,
  creditsFor,
  creditRange,
  MOTIONS,
  MAX_MOTIONS,
  parseChain,
  rigTaskOf,
  nearestRatio,
  imageTool,
};
/** The background removers, the default (Ideogram) first. */
export const cutoutModels = () => modelsFor('image').filter((m) => m.cutout);
export const KN = { image: 1, video: 2, '3d': 3, code: 4, audio: 5 };
/** "2k" reads as 2K, "720p" stays 720p, "detailed" reads as Detailed. */
export const fmtRes = (v = '') =>
  RES_LABEL[v] || (/k$/i.test(v) ? v.toUpperCase() : v);
export const arCss = (ar) => (ar || '4:3').replace(':', ' / ');
/** Preview shape for a kind: models are square, pages are a desktop screen. */
export const ratioOf = (kind, ar) =>
  kind === '3d'
    ? '1 / 1'
    : kind === 'code'
      ? '16 / 10'
      : kind === 'audio'
        ? '5 / 2'
        : arCss(ar);
/** Why a model can't run here, or '' when it can: its provider's key isn't
    saved yet. */
export function unavailable(model, caps) {
  const p = model?.provider || 'higgsfield';
  return caps?.generation && caps.providers && !caps.providers[p]
    ? needsKey(p, model.name)
    : '';
}
/** The same in a menu's few words: "Needs a Kling key", or ''. */
export const lacksKey = (model, caps) =>
  unavailable(model, caps)
    ? `Needs ${aKey(model?.provider || 'higgsfield')}`
    : '';
/** A medium's default model, or the first generator this server can run
    when it can't run that one (never the upscaler or background remover). */
export const firstModel = (medium, caps) => {
  const list = modelsFor(medium).filter(
    (m) => !imageTool(m) && !m.post && !m.retired,
  );
  const start = defaultModel(medium);
  return [start, ...list].find((m) => !unavailable(m, caps)) || start;
};
/** Generators to offer where a prompt makes something new (not the upscaler,
    background remover or rigger, which work on an existing file, nor a
    retired model). */
export const makersFor = (medium) =>
  modelsFor(medium).filter((m) => !imageTool(m) && !m.post && !m.retired);

// Natural image sizes by asset, measured once per session.
const sizes = new Map();
/** Width and height from a PNG, JPEG or WebP header, or null. */
export function headerSize(buf) {
  const b = new Uint8Array(buf),
    v = new DataView(buf);
  const tag = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 24 && b[0] === 0x89 && tag(1, 3) === 'PNG')
    return [v.getUint32(16), v.getUint32(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    // JPEG: walk the markers to a start-of-frame segment.
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m))
        return [v.getUint16(i + 7), v.getUint16(i + 5)];
      i += 2 + v.getUint16(i + 2);
    }
    return null;
  }
  if (b.length > 30 && tag(0, 4) === 'RIFF' && tag(8, 4) === 'WEBP') {
    const k = tag(12, 4);
    if (k === 'VP8X')
      return [
        1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
        1 + (b[27] | (b[28] << 8) | (b[29] << 16)),
      ];
    if (k === 'VP8 ')
      return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    if (k === 'VP8L') {
      const x = v.getUint32(21, true);
      return [1 + (x & 0x3fff), 1 + ((x >> 14) & 0x3fff)];
    }
  }
  return null;
}
// Reads only the first 64 KB of an original to find its size; a full load is
// the fallback when the header doesn't say (or the range isn't served).
async function measure(asset) {
  if (asset.kind === 'video')
    return new Promise((done) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      v.onloadedmetadata = () => done([v.videoWidth, v.videoHeight]);
      v.onerror = () => done(null);
      v.src = asset.url;
    });
  try {
    const r = await fetch(asset.url, { headers: { Range: 'bytes=0-65535' } });
    const s = r.ok && headerSize(await r.arrayBuffer());
    if (s) return s;
  } catch {
    /* fall back to loading the image */
  }
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done([img.naturalWidth, img.naturalHeight]);
    img.onerror = () => done(null);
    img.src = asset.url;
  });
}
/** An image or video original's [width, height] if already measured. */
export const knownSize = (asset) => (asset && sizes.get(asset.id)) || null;
/** Measures an original's size once a session (see measure). */
export async function measureSize(asset) {
  if (!sizes.has(asset.id)) {
    const s = await measure(asset);
    if (s) {
      sizes.set(asset.id, s);
      keepShape(asset.id, s[0] / s[1]);
    }
  }
  return sizes.get(asset.id) || null;
}

/* Each file's shape (width / height), so the library lays its tiles out at
   their own sizes before their pictures arrive. A file's shape never
   changes, so it's remembered in this browser across visits. */
const SHAPES = 'facet.shapes';
const shapes = (() => {
  try {
    return new Map(Object.entries(JSON.parse(localStorage.getItem(SHAPES))));
  } catch {
    return new Map();
  }
})();
// Pictures that couldn't be read show square this session.
const unread = new Set();
let saving = null;
function keepShape(id, shape) {
  if (!(shape > 0) || shapes.get(id) === shape) return;
  shapes.delete(id);
  shapes.set(id, shape);
  clearTimeout(saving);
  saving = setTimeout(() => {
    try {
      const newest = [...shapes]
        .slice(-5000)
        .map(([k, v]) => [k, Math.round(v * 1e4) / 1e4]);
      localStorage.setItem(SHAPES, JSON.stringify(Object.fromEntries(newest)));
    } catch {
      // Without storage, shapes are learned again next visit.
    }
  }, 400);
}
/** A file's shape (width / height) for its tile: fixed for models, pages
    and audio, and once learned for pictures and video; null until then. */
export function shapeOf(asset) {
  if (asset.kind === '3d') return 1;
  // A calendar's month and a task list are square, a Kanban board's
  // columns wider; a post a phone's screenful (its canvas tile is as tall
  // as the post).
  // Slides are 16:9.
  if (isPlanAsset(asset))
    return asset.mime_type === KANBAN_MIME
      ? 4 / 3
      : asset.mime_type === DECK_MIME
        ? 16 / 9
        : 1;
  if (isPostAsset(asset)) return 4 / 5;
  if (asset.kind === 'code' || asset.kind === 'site') return 16 / 10;
  // A Drive's file with a picture holds its place before the picture's made.
  if (drivePicture(asset)) return 16 / 10;
  // A Lottie or Rive animation: its own shape once read, square until then.
  if (isLottieAsset(asset) || isRiveAsset(asset))
    return shapes.get(asset.id) || 1;
  if (asset.kind === 'audio' || asset.kind === 'file') return 5 / 2;
  const s = sizes.get(asset.id);
  if (s) return s[0] / s[1];
  return shapes.get(asset.id) || (unread.has(asset.id) ? 1 : null);
}
/** Learns a picture's shape by loading the picture its tile shows (a
    thumbnail keeps the original's shape), so the tile then shows it at
    once; a video's from its metadata. */
export function learnShape(asset) {
  const known = shapeOf(asset);
  if (known) return Promise.resolve(known);
  const read = (w, h) => {
    if (w > 0 && h > 0) keepShape(asset.id, w / h);
    else unread.add(asset.id);
  };
  if (asset.kind === 'video')
    return measure(asset).then((s) => read(...(s || [])));
  return new Promise((done) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => done(read(img.naturalWidth, img.naturalHeight));
    img.onerror = () => done(read());
    img.src = previews.get(asset.id) || asset.thumb || asset.url;
  });
}
/** How many of `list`, from its start, have known shapes, learning the
    first `upTo` in order, `lanes` at a time. */
export function useShapes(list, upTo, lanes = 6) {
  const [, tick] = useState(0);
  const want = list.slice(0, upTo).filter((a) => !shapeOf(a));
  const key = want.map((a) => a.id).join(',');
  useEffect(() => {
    if (!key) return;
    let on = true,
      i = 0,
      frame = 0;
    // One render a frame, however many shapes arrive in it.
    const rerender = () =>
      (frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (on) tick((t) => t + 1);
      }));
    const next = () => {
      if (!on || i >= want.length) return;
      learnShape(want[i++]).then(() => {
        rerender();
        next();
      });
    };
    for (let k = 0; k < lanes; k++) next();
    return () => {
      on = false;
      cancelAnimationFrame(frame);
    };
    // `want` is read through `key`, which names the files it holds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  let ready = 0;
  while (ready < list.length && shapeOf(list[ready])) ready++;
  return ready;
}
/** [width, height] of an image or video original once known, else null. */
export function useImageSize(asset) {
  const key =
    ['image', 'video'].includes(asset?.kind) && asset.url ? asset.id : null;
  const [size, setSize] = useState(() => (key && sizes.get(key)) || null);
  useEffect(() => {
    if (!key) return setSize(null);
    if (sizes.has(key)) return setSize(sizes.get(key));
    let on = true;
    measure(asset).then((s) => {
      if (!s) return;
      sizes.set(key, s);
      keepShape(key, s[0] / s[1]);
      if (on) setSize(s);
    });
    return () => {
      on = false;
    };
    // The asset object changes identity on refresh; its id and link don't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, asset?.url]);
  return size;
}
/** The file's format as an extension, like PNG or GLB. */
export const formatOf = (a) =>
  FORMATS[a?.mime_type] ||
  // A Lottie animation, as a Lottie JSON or a dotLottie (lottieFile.js), or
  // a Rive one (riveFile.js).
  (isLottieAsset(a) ? 'LOTTIE' : isRiveAsset(a) ? 'RIVE' : '') ||
  (a?.name?.includes('.')
    ? a.name.split('.').pop().slice(0, 5).toUpperCase()
    : '');
/** Format, original resolution and size of an output: "PNG · 4096 × 3072 ·
    17.0 MB". With `model` (a GLB's useGlbInfo), its triangles and maps too:
    "GLB · 9,838 triangles · 3 maps · 470 KB", the maps' slots on hover. */
export function FileFacts({ asset, model }) {
  const size = useImageSize(asset);
  if (!asset) return null;
  return (
    [
      formatOf(asset),
      size && `${size[0]} × ${size[1]}`,
      model?.triangles > 0 &&
        `${model.triangles.toLocaleString('en-US')} triangles`,
      model && (
        <span data-tip={model.slots.join(' · ') || 'No texture maps'}>
          {model.maps} {model.maps === 1 ? 'map' : 'maps'}
        </span>
      ),
      asset.size_bytes != null && mb(asset.size_bytes),
    ]
      .filter(Boolean)
      // A narrow bar wraps between facts, never inside one.
      .map((part, i) => (
        <Fragment key={i}>
          {i > 0 && ' · '}
          <span className="lv-fact">{part}</span>
        </Fragment>
      ))
  );
}
// Official marks, each with its own viewBox. OpenAI and Claude come from the
// prototype's set and ByteDance, MiniMax, Kimi (Moonshot AI's models) and
// Meta and Alibaba Cloud from Simple Icons (CC0); Ideogram, Magnific,
// SpaceXAI and Higgsfield are the glyphs their own sites serve. Tripo only publishes its mark as a 60px WebP,
// so that one is traced to paths. Brands without a mark show their initial:
// Black Forest Labs isn't in Simple Icons, so FLUX shows a B, and
// Microsoft's marks left Simple Icons in v13, so MAI-Image shows an M.
const G24 = '0 0 24 24';
const MARKS = {
  openai: { vb: G24, d: [LOGO.openai] },
  anthropic: { vb: G24, d: [LOGO.claude] },
  google: { vb: G24, d: [LOGO.google] },
  minimax: {
    vb: G24,
    d: [
      'M11.43 3.92a.86.86 0 1 0-1.718 0v14.236a1.999 1.999 0 0 1-3.997 0V9.022a.86.86 0 1 0-1.718 0v3.87a1.999 1.999 0 0 1-3.997 0V11.49a.57.57 0 0 1 1.139 0v1.404a.86.86 0 0 0 1.719 0V9.022a1.999 1.999 0 0 1 3.997 0v9.134a.86.86 0 0 0 1.719 0V3.92a1.998 1.998 0 1 1 3.996 0v11.788a.57.57 0 1 1-1.139 0zm10.572 3.105a2 2 0 0 0-1.999 1.997v7.63a.86.86 0 0 1-1.718 0V3.923a1.999 1.999 0 0 0-3.997 0v16.16a.86.86 0 0 1-1.719 0V18.08a.57.57 0 1 0-1.138 0v2a1.998 1.998 0 0 0 3.996 0V3.92a.86.86 0 0 1 1.719 0v12.73a1.999 1.999 0 0 0 3.996 0V9.023a.86.86 0 1 1 1.72 0v6.686a.57.57 0 0 0 1.138 0V9.022a2 2 0 0 0-1.998-1.997',
    ],
  },
  moonshot: {
    vb: G24,
    d: [
      'M21.765.351C22.998.351 24 1.353 24 2.586S22.998 4.82 21.765 4.82h-1.974c-.15 0-.26-.12-.26-.26V2.586A2.237 2.237 0 0 1 21.765.35M9.41 13.388l8.447-8.377c.16-.16.07-.471-.14-.471h-4.55s-.1.02-.14.06l-9.099 9.029c-.14.14-.35.02-.35-.21V4.81c0-.15-.1-.27-.221-.27H.22c-.12 0-.22.12-.22.27v18.57c0 .15.1.27.22.27h3.137c.12 0 .22-.12.22-.27v-3.79c0-.08.03-.16.08-.21l2.826-2.796c.07-.07.16-.08.241-.03l7.546 5.551a8.9 8.9 0 0 0 4.018 1.493c.12.01.23-.11.23-.27V19.76c0-.14-.08-.25-.19-.26a5.8 5.8 0 0 1-2.355-.942l-6.533-4.73c-.14-.09-.15-.32-.03-.441',
    ],
  },
  bytedance: {
    vb: G24,
    d: [
      'M19.8772 1.4685L24 2.5326v18.9426l-4.1228 1.0563V1.4685zm-13.3481 9.428l4.115 1.0641v8.9786l-4.115 1.0642v-11.107zM0 2.572l4.115 1.0642v16.7354L0 21.428V2.572zm17.4553 5.6205v11.107l-4.1228-1.0642V9.2568l4.1228-1.0642z',
    ],
  },
  // Simple Icons' Alibaba Cloud, for Wan, Qwen and HappyHorse.
  alibaba: {
    vb: G24,
    d: [
      'M3.996 4.517h5.291L8.01 6.324 4.153 7.506a1.668 1.668 0 0 0-1.165 1.601v5.786a1.668 1.668 0 0 0 1.165 1.6l3.857 1.183 1.277 1.807H3.996A3.996 3.996 0 0 1 0 15.487V8.513a3.996 3.996 0 0 1 3.996-3.996m16.008 0h-5.291l1.277 1.807 3.857 1.182c.715.227 1.17.889 1.165 1.601v5.786a1.668 1.668 0 0 1-1.165 1.6l-3.857 1.183-1.277 1.807h5.291A3.996 3.996 0 0 0 24 15.487V8.513a3.996 3.996 0 0 0-3.996-3.996m-4.007 8.345H8.002v-1.804h7.995Z',
    ],
  },
  // Simple Icons 16.34.0, "meta".
  meta: {
    vb: G24,
    d: [
      'M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z',
    ],
  },
  // Simple Icons 16.34.0, "elevenlabs".
  elevenlabs: { vb: G24, d: ['M4.6035 0v24h4.9317V0zm9.8613 0v24h4.9317V0z'] },
  // Simple Icons 16.34.0, "nvidia".
  nvidia: {
    vb: G24,
    d: [
      'M8.948 8.798v-1.43a6.7 6.7 0 0 1 .424-.018c3.922-.124 6.493 3.374 6.493 3.374s-2.774 3.851-5.75 3.851c-.398 0-.787-.062-1.158-.185v-4.346c1.528.185 1.837.857 2.747 2.385l2.04-1.714s-1.492-1.952-4-1.952a6.016 6.016 0 0 0-.796.035m0-4.735v2.138l.424-.027c5.45-.185 9.01 4.47 9.01 4.47s-4.08 4.964-8.33 4.964c-.37 0-.733-.035-1.095-.097v1.325c.3.035.61.062.91.062 3.957 0 6.82-2.023 9.593-4.408.459.371 2.34 1.263 2.73 1.652-2.633 2.208-8.772 3.984-12.253 3.984-.335 0-.653-.018-.971-.053v1.864H24V4.063zm0 10.326v1.131c-3.657-.654-4.673-4.46-4.673-4.46s1.758-1.944 4.673-2.262v1.237H8.94c-1.528-.186-2.73 1.245-2.73 1.245s.68 2.412 2.739 3.11M2.456 10.9s2.164-3.197 6.5-3.533V6.201C4.153 6.59 0 10.653 0 10.653s2.35 6.802 8.948 7.42v-1.237c-4.84-.6-6.492-5.936-6.492-5.936z',
    ],
  },
  // Simple Icons 16.34.0, "openrouter".
  openrouter: {
    vb: G24,
    d: [
      'M16.778 1.844v1.919q-.569-.026-1.138-.032-.708-.008-1.415.037c-1.93.126-4.023.728-6.149 2.237-2.911 2.066-2.731 1.95-4.14 2.75-.396.223-1.342.574-2.185.798-.841.225-1.753.333-1.751.333v4.229s.768.108 1.61.333c.842.224 1.789.575 2.185.799 1.41.798 1.228.683 4.14 2.75 2.126 1.509 4.22 2.11 6.148 2.236.88.058 1.716.041 2.555.005v1.918l7.222-4.168-7.222-4.17v2.176c-.86.038-1.611.065-2.278.021-1.364-.09-2.417-.357-3.979-1.465-2.244-1.593-2.866-2.027-3.68-2.508.889-.518 1.449-.906 3.822-2.59 1.56-1.109 2.614-1.377 3.978-1.466.667-.044 1.418-.017 2.278.02v2.176L24 6.014Z',
    ],
  },
  // ideogram.ai/favicon.svg, cropped to the glyph.
  ideogram: {
    vb: '6 6 36 36',
    d: [
      'M23.5083 16.4286C23.5083 14.362 20.2796 13.2495 19.3617 12.8086C18.7649 12.5225 17.9042 12.2247 17.6194 11.6032C17.3709 11.0604 17.7809 10.2529 18.423 10.1107C20.2714 9.70288 20.4637 13.0045 22.2168 12.8158C24.3183 12.5896 23.1265 9.97116 22.1298 9.21193C20.9371 8.30426 19.0044 8.83635 17.9333 9.64297C16.805 10.4925 16.4957 11.9162 15.3502 12.7335C14.5775 13.2844 13.4864 13.4615 12.5722 13.7485C10.7538 14.3191 8.93983 15.3126 7.96575 16.8739C6.7985 18.7438 7.14405 21.4615 9.10218 22.7939C10.3275 23.6274 12.0752 23.6864 13.51 23.3198C14.5349 23.0578 15.4319 22.4631 15.6931 21.4803C15.9788 20.4081 14.953 18.2484 11.0186 20.705C8.29861 22.4032 7.88776 18.2001 8.63056 17.3434C9.92751 15.8482 11.7133 19.3788 14.2528 18.1599C16.0948 17.2755 11.6036 13.0438 17.9305 13.4024C20.2814 13.5357 18.784 14.7742 18.5037 15.0908C17.6902 16.0101 16.9918 17.0564 16.6009 18.1876C16.3824 18.819 16.1257 19.7705 16.6109 20.3598C17.7256 21.7128 20.4818 18.9406 20.9398 19.6381C21.2545 20.1183 19.1894 21.6243 18.5418 22.083C17.8997 22.5382 17.4553 23.5147 18.6416 23.868C18.7305 23.8948 18.7305 24.0101 18.6416 24.037C17.4553 24.3902 17.8997 25.3676 18.5418 25.8219C19.1894 26.2807 21.2545 27.7875 20.9398 28.2668C20.4827 28.9652 17.7256 26.1921 16.6109 27.5451C16.1257 28.1345 16.3824 29.086 16.6009 29.7173C16.9918 30.8485 17.6902 31.8948 18.5037 32.8141C18.784 33.1307 20.2814 34.3692 17.9305 34.5025C11.6036 34.8611 16.0958 30.6294 14.2528 29.745C11.7133 28.5261 9.92751 32.0567 8.63056 30.5615C7.88776 29.7048 8.29861 25.5018 11.0186 27.2C14.9539 29.6556 15.9788 27.4969 15.6931 26.4246C15.4319 25.4427 14.534 24.8481 13.51 24.5851C12.0761 24.2176 10.3275 24.2766 9.10218 25.111C7.14405 26.4434 6.7985 29.1611 7.96575 31.031C8.93983 32.5915 10.7538 33.5859 12.5722 34.1564C13.4864 34.4435 14.5775 34.6205 15.3502 35.1714C16.4966 35.9887 16.8059 37.4124 17.9333 38.262C19.0035 39.0677 20.9371 39.6007 22.1298 38.693C23.1265 37.9338 24.3183 35.3154 22.2168 35.0891C20.4628 34.9004 20.2714 38.202 18.423 37.7943C17.7809 37.653 17.3709 36.8446 17.6194 36.3017C17.9042 35.6793 18.7658 35.3824 19.3617 35.0963C20.2796 34.6554 23.5093 33.5438 23.5083 31.4763C23.5083 28.8221 17.828 33.3346 17.828 30.236C17.828 25.6833 22.8617 32.4144 22.8617 26.3102C22.8617 25.212 22.5542 24.4278 21.0849 24.0388C20.9897 24.0137 20.9897 23.8921 21.0849 23.8671C22.5542 23.4781 22.8617 22.6938 22.8617 21.5956C22.8617 15.4914 17.828 22.2225 17.828 17.6698C17.828 14.5703 23.5083 19.0837 23.5083 16.4295V16.4286Z',
      'M38.8976 25.11C37.6723 24.2766 35.9246 24.2176 34.4898 24.5842C33.465 24.8462 32.568 25.4409 32.3068 26.4237C32.0211 27.4959 33.0468 29.6556 36.9812 27.199C39.7012 25.5008 40.1121 29.7038 39.3693 30.5605C38.0723 32.0557 36.2865 28.5252 33.747 29.7441C31.905 30.6285 36.3962 34.8601 30.0693 34.5015C27.7184 34.3683 29.2158 33.1298 29.4961 32.8132C30.3096 31.8939 31.008 30.8476 31.3989 29.7164C31.6175 29.085 31.8741 28.1335 31.3889 27.5442C30.2743 26.1912 27.518 28.9634 27.06 28.2659C26.7453 27.7857 28.8104 26.2797 29.458 25.821C30.1001 25.3658 30.5445 24.3893 29.3582 24.036C29.2694 24.0092 29.2694 23.8938 29.3582 23.867C30.5445 23.5138 30.1001 22.5364 29.458 22.0821C28.8104 21.6233 26.7453 20.1165 27.06 19.6372C27.5171 18.9387 30.2743 21.7118 31.3889 20.3588C31.8741 19.7695 31.6175 18.818 31.3989 18.1867C31.008 17.0554 30.3096 16.0092 29.4961 15.0899C29.2158 14.7733 27.7184 13.5347 30.0693 13.4015C36.3962 13.0429 31.9041 17.2745 33.747 18.159C36.2865 19.3778 38.0723 15.8473 39.3693 17.3425C40.1121 18.1992 39.7012 22.4022 36.9812 20.704C33.0459 18.2484 32.0211 20.4071 32.3068 21.4793C32.568 22.4612 33.4659 23.0559 34.4898 23.3188C35.9237 23.6864 37.6723 23.6274 38.8976 22.793C40.8558 21.4606 41.2013 18.7429 40.0341 16.873C39.06 15.3125 37.2461 14.3181 35.4276 13.7476C34.5134 13.4605 33.4223 13.2835 32.6496 12.7326C31.5032 11.9152 31.1939 10.4916 30.0666 9.64203C28.9964 8.8363 27.0627 8.30332 25.8701 9.21099C24.8733 9.97022 23.6816 12.5886 25.783 12.8149C27.5371 13.0035 27.7284 9.70194 29.5768 10.1097C30.2189 10.251 30.6289 11.0594 30.3804 11.6022C30.0956 12.2246 29.234 12.5215 28.6381 12.8077C27.7203 13.2486 24.4906 14.3601 24.4915 16.4277C24.4915 19.0818 30.1718 14.5694 30.1718 17.668C30.1718 22.2207 25.1381 15.4896 25.1381 21.5938C25.1381 22.692 25.4456 23.4762 26.9149 23.8652C27.0101 23.8903 27.0101 24.0119 26.9149 24.0369C25.4456 24.4259 25.1381 25.2102 25.1381 26.3083C25.1381 32.4126 30.1718 25.6815 30.1718 30.2341C30.1718 33.3336 24.4915 28.8203 24.4915 31.4745C24.4915 33.5411 27.7203 34.6536 28.6381 35.0944C29.2349 35.3806 30.0956 35.6784 30.3804 36.2999C30.6289 36.8427 30.2189 37.6502 29.5768 37.7924C27.7284 38.2002 27.5361 34.8986 25.783 35.0873C23.6816 35.3135 24.8733 37.9319 25.8701 38.6912C27.0627 39.5988 28.9964 39.0667 30.0666 38.2601C31.1948 37.4106 31.5041 35.9869 32.6496 35.1696C33.4223 34.6187 34.5134 34.4416 35.4276 34.1546C37.2461 33.584 39.06 32.5905 40.0341 31.0291C41.2013 29.1592 40.8558 26.4416 38.8976 25.1091V25.11Z',
    ],
  },
  magnific: {
    vb: '0 0 44 44',
    d: [
      'M26.4 6.844 22 17.634l-4.398-10.79h-8.8L0 38.134h11l11-14.028 11 14.026h11L35.2 6.844z',
    ],
  },
  // x.ai's symbol; its group offset is folded into the viewBox.
  xai: {
    vb: '674.5 388.5 759 290.2',
    d: [
      'M1433.19 388.934C1345.69 396.068 1001.73 438.71 763.235 678.467H674.732L684.62 668.612C734.53 620.395 955.373 416.045 1433.19 388.668V388.934Z',
      'M1133.66 678.467H1064.29L927.618 578.979C940.213 571.058 952.888 563.515 965.603 556.33L1133.66 678.467Z',
      'M1022.8 678.468H953.463L932.43 663.169H814.998C823.265 655.828 831.635 648.702 840.092 641.784H902.996L870.444 618.106C882.079 609.448 893.843 601.155 905.701 593.211L1022.8 678.468Z',
      'M770.433 495.02L823.901 533.876C810.594 541.712 798.139 549.468 786.514 557.055L701.158 494.986L770.433 495.02Z',
    ],
  },
  // tripo3d.ai's mark: a white V and a yellow T. The V takes the text colour
  // (`c` holds a fixed fill for the paths that have one).
  tripo: {
    vb: '0 0 29 26',
    d: [
      'M1.63 1.36l-0.69 0.82q-0.2 0.23-0.31 0.51l-0.36 0.86q-0.12 0.28-0.13 0.58l-0.03 0.9q-0.01 0.3 0.05 0.59l0.15 0.69q0.06 0.3 0.21 0.55l9.44 16.14q0.15 0.26 0.35 0.49l1 1.18q0.2 0.23 0.46 0.38l0.55 0.33q0.26 0.15 0.55 0.24l0.59 0.17q0.29 0.08 0.59 0.06l1.78-0.15q0.3-0.02 0.57-0.15l0.54-0.27q0.27-0.13 0.5-0.32l0.49-0.41q0.22-0.2 0.39-0.44l0.4-0.58q0.17-0.25 0.32-0.51l8.75-15.12q0.15-0.26-0.15-0.28l-3.37-0.15q-0.3-0.02-0.59 0.07l-0.54 0.17q-0.29 0.09-0.44 0.35l-6.66 11.22q-0.16 0.25-0.41 0.41l-0.49 0.3q-0.26 0.15-0.56 0.14l-0.35-0.02q-0.3-0.02-0.57-0.16l-0.02-0.01q-0.26-0.14-0.45-0.38l-0.22-0.29q-0.18-0.24-0.33-0.5l-9.69-16.56q-0.15-0.25-0.33-0.49l-0.24-0.31q-0.14-0.18-0.37-0.2q-0.23-0.02-0.38 0.15z',
      'M5.6 0.27q-0.09 0.13-0.06 0.28l0.02 0.13q0.06 0.28 0.21 0.52l1.66 2.78q0.16 0.26 0.44 0.34l0.17 0.04q0.29 0.08 0.59 0.1l6.07 0.21q0.25 0.01 0.22 0.26q-0.02 0.25-0.15 0.47l-1.97 3.36q-0.15 0.26-0.26 0.54l-0.27 0.67q-0.11 0.28-0.08 0.58l0.01 0.13q0.02 0.3 0.15 0.57l0.43 0.94q0.13 0.27 0.32 0.5l0.35 0.43q0.19 0.23 0.45 0.37l0.22 0.13q0.27 0.14 0.56 0.1l0.1-0.02q0.3-0.04 0.5-0.26l0.15-0.16q0.21-0.22 0.37-0.48l4.84-7.96q0.16-0.25 0.46-0.26l7.6-0.08q0.3-0.01 0.29-0.31l-0.02-0.58q-0.01-0.3-0.18-0.55l-0.72-1.01q-0.17-0.24-0.41-0.43l-0.89-0.73q-0.23-0.19-0.51-0.29l-1.13-0.38q-0.29-0.1-0.59-0.1l-18.7 0.02q-0.15 0-0.24 0.13z',
    ],
    c: [undefined, '#F2D202'],
  },
  higgsfield: {
    vb: '0 0 20 20',
    d: [
      'M18.3498 9.83713L18.3339 9.65759C18.1831 7.93447 17.0963 4.69261 14.0816 4.69261C11.8445 4.69261 10.1545 6.97097 8.66311 8.97967C7.47302 10.5883 6.4419 11.9683 5.3073 11.9683C5.00574 11.9357 4.61708 11.7805 4.3792 11.4294C4.16497 11.1108 4.10948 10.7026 4.22046 10.2126C4.39489 9.43684 5.39463 8.7182 6.44963 7.95063C7.02864 7.54238 7.6238 7.10955 8.03634 6.69311C9.22643 5.5091 9.82932 4.65164 9.82932 3.2717C9.82932 1.89176 9.09157 1.20565 8.47276 0.911636C7.23514 0.323844 5.41851 0.666781 4.26026 1.69583C4.08583 1.85922 3.91117 2.01418 3.75243 2.16119C2.58622 3.23097 1.80094 3.95781 0 3.40232V5.63972C2.38791 6.72588 4.39512 4.65164 5.15675 3.69633C5.74372 3.06758 6.36253 2.70006 6.82283 2.70006H6.84671C7.05298 2.70825 7.22741 2.78995 7.35454 2.93696C7.56081 3.18204 7.64018 3.46786 7.60038 3.78622C7.51305 4.45594 6.83875 5.23967 5.60113 6.09713C4.14928 7.10159 1.7218 8.78374 1.53122 10.8987C1.3884 12.4177 2.15003 13.9365 3.34012 14.5243C6.11669 15.8798 7.80665 13.5444 9.5994 11.0783C10.9719 9.1756 12.273 7.37103 14.0818 7.37103C15.7081 7.37103 16.311 8.75916 16.311 9.63301V9.80459L16.1523 9.83713C12.2095 10.5558 10.0595 14.3611 10.0595 16.1167C10.0595 17.8724 11.5034 19.375 13.2804 19.375C15.359 19.375 17.9293 17.5458 18.3419 12.4013L18.3578 12.2136H20V9.83737H18.3498V9.83713ZM16.1998 12.4746C15.8826 15.5531 14.3513 16.9904 13.4232 16.9904C13.0027 16.9904 12.4158 16.631 12.4158 15.9615C12.4158 15.2104 13.5026 12.932 15.946 12.2543L16.2316 12.1808L16.1998 12.4748V12.4746Z',
    ],
  },
};
function Mark({ brand }) {
  const m = MARKS[brand];
  if (!m) return <span className="lv-mono">{BRAND_NAMES[brand][0]}</span>;
  return (
    <svg viewBox={m.vb} fill="currentColor" aria-hidden="true">
      {m.d.map((d, i) => (
        <path key={d} d={d} fill={m.c?.[i]} />
      ))}
    </svg>
  );
}
/** The logo of whoever makes a model (or its initial), for pickers. */
export function MakerMark({ endpoint }) {
  const brand = brandOf(endpoint);
  if (!brand) return <Icon name="spark" />;
  return <Mark brand={brand} />;
}
// Providers whose logo goes by another name here.
const PROVIDER_BRAND = { byteplus: 'bytedance' };
/** The logo of the provider a key is for (or its initial), in Settings. */
export function ProviderMark({ id, name }) {
  const brand = PROVIDER_BRAND[id] || id;
  return MARKS[brand] ? (
    <Mark brand={brand} />
  ) : (
    <span className="lv-mono">{name[0].toUpperCase()}</span>
  );
}
/** Menu items for a model dropdown: logo, name, maker and top resolution. */
export function modelItems(list, current, caps) {
  // The layer splitter runs only from the image editor's Layers; a retired
  // model shows only where it's already picked.
  return list
    .filter((x) => !x.layers && (!x.retired || x.id === current))
    .map((x) => ({
      v: x.id,
      label: x.name,
      icon: <MakerMark endpoint={x.endpoint} />,
      sub:
        lacksKey(x, caps) ||
        x.by + (x.images && !imageTool(x) ? ' · takes references' : ''),
      kbd: x.res ? fmtRes(x.res[x.res.length - 1]) : undefined,
      on: x.id === current,
    }));
}

/** Menu rows (`key` the model or a setting) with the one recommended for
    code `format` said: Three.js and SVG are made best on Claude Opus 5.6 at
    Extra high effort (bestCodeFor). */
export function markRecommended(items, key, format) {
  const best = bestCodeFor(format);
  const pick = best && { model: best.model, effort: best.effort }[key];
  if (!pick) return items;
  const why = `Recommended for ${format === 'svg' ? 'SVG' : 'Three.js'}`;
  return items.map((x) =>
    x.v === pick ? { ...x, sub: x.sub ? `${why} · ${x.sub}` : why } : x,
  );
}

/** Turn to Image, Video, 3D or Code, as a menu's rows (ui.jsx openMenu),
    picking a medium. */
export const makeItems = (asset, live) =>
  MAKE_MEDIA.map((m) => {
    const on = !!feedOf(asset, m);
    return {
      v: m,
      label: `Turn to ${KLABEL[m]}`,
      icon: KICON[m],
      color: on ? KCOL[m] : undefined,
      sub: on ? feedHint(asset, m, live) : 'Not from a page',
      disabled: !on,
    };
  });

/** On hover, the logo and model that made an output: its short name, and
    the full one on hovering that. */
export function MadeBy({ asset }) {
  const brand = brandOf(asset?.model);
  if (!brand) return null;
  const full = modelLabel(asset.model),
    short = shortModel(full);
  return (
    <span
      className="lv-made"
      aria-hidden="true"
      data-tip={short !== full ? full : undefined}
    >
      <Mark brand={brand} />
      <span className="t">{short}</span>
    </span>
  );
}

/** Upscale and Remove background for a finished image outside the canvas
    (the Image view and the library). Each asks first, naming what it does
    and what it costs, from a menu at the button; then it runs as its own
    job on that image, filed in `projectId` or the image's project, and
    `show` brings its run into view (the Image feed, where it appears). */
export function useImageTools({ capabilities, generate, task, toast, show }) {
  const { openMenu } = useUI();
  function run(asset, id, fallback, started, projectId) {
    const tool = modelFor('image', id);
    const off = unavailable(tool, capabilities) || '';
    if (!capabilities?.generation || off)
      return toast(off || 'Generation is unavailable.', { bad: true });
    // Its tile is in the feed as soon as it's asked for.
    show?.();
    task(async () => {
      await generate({
        id: crypto.randomUUID(),
        medium: 'image',
        maxCents: creditsFor(tool, {
          eurUsd: capabilities?.eurUsd,
          size: knownSize(asset),
        }),
        model: tool.id,
        prompt: (asset.prompt || asset.name || fallback).slice(0, 1000),
        projectId: projectId || asset.project_id || null,
        references: [asset.id],
      });
      toast(started, { quiet: true });
    });
  }
  /** Doubles an image with Magnific, once confirmed: the menu names each way
      to (`only` the one already picked), the size it'll be and what it
      costs. */
  const upscaleMenu = (anchor, asset, projectId, only) => {
    const size = knownSize(asset);
    openMenu(
      anchor,
      [
        { h: 'Upscale this image?' },
        ...UPSCALES.filter((u) => !only || u.v === only).map((u) => {
          const tool = modelFor('image', u.model);
          return {
            v: u.v,
            label: u.label,
            icon: <MakerMark endpoint={tool.endpoint} />,
            sub: lacksKey(tool, capabilities) || upscaleSays(u, size),
            kbd: fmtCost(
              creditsFor(tool, { eurUsd: capabilities?.eurUsd, size }),
            ),
          };
        }),
      ],
      (v) =>
        run(
          asset,
          upscaleOf(v).model,
          upscaleOf(v).label,
          'Upscaling with Magnific.',
          projectId,
        ),
    );
  };
  /** The background removers, with what each costs; Ideogram, the default,
      leads. Picking one starts it. */
  const cutoutMenu = (anchor, asset, projectId) =>
    openMenu(
      anchor,
      [
        { h: 'Remove the background?' },
        ...cutoutModels().map((m) => {
          const n = creditsFor(m, { eurUsd: capabilities?.eurUsd });
          return {
            v: m.id,
            label: m.name,
            icon: <MakerMark endpoint={m.endpoint} />,
            sub: lacksKey(m, capabilities) || m.by,
            kbd: fmtCost(n),
          };
        }),
      ],
      (id) =>
        run(
          asset,
          id,
          'Remove background',
          'Removing the background.',
          projectId,
        ),
    );
  return { upscaleMenu, cutoutMenu };
}

/** Whether a background remover made this image. */
export const isCutout = (asset) => isCutoutModel(asset?.model);
/** Whether an image can have its background removed: any image but a
    cutout. */
export const canCutout = (asset) => asset?.kind === 'image' && !isCutout(asset);
/** The edit tools offered for image `asset`, as menu items: an SVG made
    in code has Inpaint alone, edited in code. Then, when asked for
    (`cutout`, `upscale`), Remove background and the two Upscale ×2s, which
    run on the image (Upscale while Magnific can double it: `size` is the
    image's when known). `tools` false leaves out the edit tools. */
export function editToolItems(
  asset,
  { cutout, upscale, size, tools = true } = {},
) {
  const svg = isSvgAsset(asset);
  const items = tools
    ? EDIT_TOOLS.filter(([id]) => id === 'inpaint' || !svg).map(
        ([v, , label, icon, sub]) => ({ v, label, icon, sub }),
      )
    : [];
  const runs = [];
  if (cutout && !svg && canCutout(asset))
    runs.push({
      v: 'cutout',
      label: 'Remove background',
      icon: 'cutout',
      sub: 'Cut the subject out onto transparency',
    });
  if (
    upscale &&
    !svg &&
    asset?.kind === 'image' &&
    (!size || canUpscale(...size))
  )
    for (const u of UPSCALES)
      runs.push({
        v: u.v,
        label: u.label,
        icon: 'upscale',
        sub: upscaleSays(u, size),
      });
  return items.length && runs.length
    ? [...items, { sep: true }, ...runs]
    : [...items, ...runs];
}
/** Hover button that opens an image's edit tools (Inpaint, Outpaint, Crop,
    Camera angle, Layers and Grid), then Remove background and Upscale when
    asked for (`cutout`, `upscale`): `onPick` gets the id picked, and the
    button, to anchor what it opens. The image's size is measured on the
    tile's first hover, as Upscale needs it, so tiles don't download every
    full-size image up front. */
export function EditToolsButton({
  asset,
  onPick,
  cutout = false,
  upscale = false,
  tools = true,
}) {
  const { openMenu } = useUI();
  const ref = useRef(null);
  const [want, setWant] = useState(() => sizes.has(asset?.id));
  useEffect(() => {
    const tile = ref.current?.parentElement;
    if (!tile || want || !upscale) return;
    const go = () => setWant(true);
    tile.addEventListener('pointerenter', go, { once: true });
    return () => tile.removeEventListener('pointerenter', go);
  }, [want, upscale]);
  const size = useImageSize(upscale && want ? asset : null);
  if (asset?.kind !== 'image' || isSvgAsset(asset)) return null;
  const items = editToolItems(asset, { cutout, upscale, size, tools });
  if (!items.length) return null;
  return (
    <button
      ref={ref}
      type="button"
      className="icon-btn lv-full lv-edtools"
      aria-label="Edit"
      aria-haspopup="menu"
      data-tip="Edit"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        const el = e.currentTarget;
        openMenu(
          el,
          [
            { h: 'Edit' },
            ...editToolItems(asset, {
              cutout,
              upscale,
              size: sizes.get(asset.id) || size,
              tools,
            }),
          ],
          (v) => onPick(v, el),
        );
      }}
    >
      <Icon name="brush" />
    </button>
  );
}
/** A file tile's hover buttons, as on the canvas: along its top, Open in
    canvas when it's on one (`onCanvas`), Edit's tools for an editor's image (`onTool`, given
    the tool picked and its button: Inpaint to Grid, Remove background and
    Upscale), then the full-size view; and at its foot, its star (`onStar`,
    lit while `starred`, and shown then without a hover) and Turn to…
    (`onMake`, given the button to anchor its menu of Image, Video, 3D and
    Code). They sit beside the tile in its wrapper (.lv-mtile), since a tile
    is itself a button. */
export function TileTools({
  asset,
  editable,
  onTool,
  onFull,
  onCanvas,
  onMake,
  starred,
  onStar,
}) {
  return (
    <>
      {onStar && (
        <button
          type="button"
          className="icon-btn lv-full lv-starbtn"
          aria-label="Star"
          aria-pressed={!!starred}
          data-tip={starred ? 'Starred' : 'Star'}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onStar();
          }}
        >
          <Icon name="star" />
        </button>
      )}
      {onMake && (
        <button
          type="button"
          className="icon-btn lv-full lv-make"
          aria-label="Turn to…"
          aria-haspopup="menu"
          data-tip="Turn to…"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onMake(e);
          }}
        >
          <Icon name="wand" />
        </button>
      )}
      {onCanvas && (
        <button
          type="button"
          className="icon-btn lv-full lv-oncanvas"
          aria-label="Open in canvas"
          data-tip="Open in canvas"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onCanvas();
          }}
        >
          <Icon name="canvas" />
        </button>
      )}
      {editable && onTool && (
        <EditToolsButton asset={asset} cutout upscale onPick={onTool} />
      )}
      <FullButton onClick={onFull} />
    </>
  );
}
export const PLACEHOLDER = {
  image:
    'Describe an image. Try “a ceramic vase on travertine, soft window light”',
  video: 'Describe the shot and what moves in it',
  '3d': 'Describe one object, like “a brass desk lamp with a fabric shade”',
  code: 'Describe a page, like “a launch page for a ceramics studio with a booking form”',
  audio:
    'Type the words to read aloud, or describe a sound or a song for those models',
};

/** Whether a model made file `asset`: not an upload, nor a version made in
    the studio (a page added or designed there, edit/…), which names none. */
export const madeByModel = (asset) =>
  !!asset?.model && !/^edit\//.test(asset.model);

export function modelName(asset) {
  if (asset?.model && !madeByModel(asset)) return 'Made in Fil';
  // A video brought in from a link says where from (videoLinks.js).
  const from = asset?.source?.from;
  return asset?.model
    ? modelLabel(asset.model)
    : from && from !== 'file'
      ? FROM_LABEL[from] || 'Imported'
      : 'Uploaded';
}

/** Model, aspect ratio, resolution and duration for a medium, remembered per browser. */
export function useGenSettings(medium) {
  const key = 'fx.gen.' + medium;
  const [raw, setRaw] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  });
  // The composer starts on the model last used for its medium, here or on a
  // canvas (src/backend/lastModels.js), or on the one that took its place
  // when that one is retired.
  const last = useLastModels()[medium];
  const asked = modelFor(medium, last || raw.model);
  const model = asked?.retired ? modelFor(medium, asked.retired) : asked;
  const value = model
    ? { model: model.id, ...settingsFor(model, raw) }
    : { model: null };
  const set = (patch) => {
    const next = { ...value, ...patch };
    // A new model keeps settings it supports and takes its defaults otherwise.
    if (patch.model) {
      const m = modelFor(medium, patch.model);
      Object.assign(next, settingsFor(m, next));
      if (!imageTool(m) && !m.post) saveLastModels({ [medium]: m.id });
    }
    setRaw(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage can be unavailable */
    }
  };
  return [value, set, model];
}

// Generated files are stored at <workspace>/<job id>/output-<n>.
// The run a library file came from; none for a file without a library path.
export const jobOf = (asset) => asset.storage_path?.split('/')[1] ?? null;

export const ACTIVE = ['submitting', 'queued', 'in_progress', 'saving'];
export function jobLabel(job) {
  return (
    {
      submitting: 'Submitting',
      queued: 'Queued',
      in_progress: 'Generating',
      saving: 'Saving',
      failed: 'Failed',
      nsfw: 'Blocked by the provider',
      canceled: 'Canceled',
      unknown: 'Unconfirmed',
    }[job?.status] || 'Waiting'
  );
}

export function mb(bytes) {
  return bytes >= 1048576
    ? (bytes / 1048576).toFixed(1) + ' MB'
    : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

// Larger images come from storage's image transformation as WebP, a
// fraction of a multi-megabyte original: 'full' is up to 2500 px (it never
// enlarges) for the full view and close zoom, 1280 is the step between that
// and the 640 px thumbnail. Workspace registers the signer; until a version
// is ready, and if signing fails, the smaller image stands in. Download
// keeps the original.
let signView = null;
const views = new Map();
export function setViewSigner(fn) {
  signView = fn;
}
/** A signed, decoded URL for an image at `size`, or null. */
export function viewUrl(asset, size = 'full') {
  // An SVG is sharp at any size, shown from its markup.
  if (isSvgAsset(asset)) return Promise.resolve(asset.url || null);
  if (asset?.kind !== 'image' || !asset.storage_path || !signView)
    return Promise.resolve(null);
  const key = `${asset.storage_path}@${size}`;
  const hit = views.get(key);
  // Signatures last ten minutes; renew a little before that.
  if (hit && Date.now() - hit.at < 480000) return hit.ready;
  const ready = signView(asset.storage_path, size)
    .then((url) => url && loadedUrl(url))
    .catch(() => {
      views.delete(key);
      return null;
    });
  views.set(key, { at: Date.now(), ready });
  return ready;
}
/** `url` once its picture has loaded, so it's swapped in whole. (decode()
    can wait indefinitely in a background tab, so wait for the load event,
    within a minute.) */
function loadedUrl(url) {
  return new Promise((ok, fail) => {
    const img = new Image();
    const timer = setTimeout(fail, 60000);
    img.onload = () => ok(clearTimeout(timer));
    img.onerror = () => fail(clearTimeout(timer));
    img.src = url;
  }).then(() => url);
}
function useViewUrl(asset, on) {
  const [view, setView] = useState(null);
  const path = on ? asset?.storage_path : null;
  useEffect(() => {
    setView(null);
    if (!path) return;
    let live = true;
    viewUrl(asset).then((url) => live && setView(url));
    return () => {
      live = false;
    };
    // The asset object changes on every refresh; its file doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return view;
}

/** The canvas zoom, in quarter steps, so tiles can ask for sharper images. */
export const CanvasZoom = createContext(null);
/** A sharper version of a thumbnail once the thumbnail is too small for
    where it's drawn: on the canvas at the zoom it's seen at, elsewhere at
    its drawn size (a big preview), with headroom (imageSteps.js). Only
    images in view load it, and an image never steps back down. */
function useSharp(asset, ref, on) {
  const zoom = useContext(CanvasZoom);
  const path = on && asset?.thumb ? asset.storage_path : null;
  const [best, setBest] = useState(null);
  const have = best?.path === path ? best.w : 640;
  useEffect(() => {
    const el = ref.current;
    if (!path || !el) return;
    let live = true,
      io = null;
    // Measured once the thumbnail is drawn (a tile has no size before).
    const check = () => {
      // The drawn width of an image covering its tile, in device pixels.
      const ratio = el.naturalHeight ? el.naturalWidth / el.naturalHeight : 1;
      const drawn = Math.max(el.offsetWidth, el.offsetHeight * ratio);
      const step =
        live && sharpStep(drawn, zoom, window.devicePixelRatio, have);
      if (!step) return;
      const { size, w } = step;
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        viewUrl(asset, size).then(
          (url) => live && url && setBest({ path, w, url }),
        );
      });
      io.observe(el);
    };
    if (el.complete && el.naturalWidth) check();
    else el.addEventListener('load', check, { once: true });
    return () => {
      live = false;
      io?.disconnect();
      el.removeEventListener('load', check);
    };
    // The asset object changes on every refresh; its file doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, zoom, have]);
  return best?.path === path ? best.url : null;
}
// Images uploaded from this browser show from the local file for the rest of
// the session, so a pasted or dropped picture's node appears at once rather
// than loading it back.
const previews = new Map();
export const keepPreview = (id, url) => previews.set(id, url);
export const previewOf = (id) => previews.get(id);

/* A PDF: its cover (its first page, kept beside it) on tiles, and in the
   full view every page, each drawn by pdf.js as it nears the screen. */
function PdfFile({ asset, full }) {
  const src = previews.get(asset.id) || asset.thumb;
  if (full && asset.url) return <PdfPages asset={asset} />;
  return src ? (
    <img
      className="lv-pdf-cover"
      src={src}
      alt={asset.name}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  ) : (
    <span className="lv-ph">
      <Icon name="book" />
    </span>
  );
}
function PdfPages({ asset }) {
  const [pdf, setPdf] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true,
      open = null;
    fetch(asset.url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error())))
      .then(openPdf)
      .then(
        (p) => {
          open = p;
          if (on) setPdf(p);
          else p.close();
        },
        () => on && setFailed(true),
      );
    return () => {
      on = false;
      open?.close();
    };
    // The asset object changes on every refresh; its file doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.storage_path]);
  if (failed)
    return (
      <span className="lv-ph">
        <Icon name="warn" />
        This PDF couldn’t be opened.
      </span>
    );
  if (!pdf)
    return (
      <span className="lv-ph">
        <span className="spin" />
      </span>
    );
  return (
    <div className="lv-pdf" aria-label={asset.name}>
      {Array.from({ length: pdf.doc.numPages }, (_, i) => (
        <PdfPage key={i} doc={pdf.doc} n={i + 1} />
      ))}
    </div>
  );
}
/** Page `n` of pdf.js document `doc`, as wide as its column, drawn once
    it's near the screen and again if the column widens a lot. */
function PdfPage({ doc, n }) {
  const ref = useRef(null);
  const [ratio, setRatio] = useState(null);
  useEffect(() => {
    const canvas = ref.current;
    let on = true,
      drawn = 0,
      busy = false;
    const draw = async () => {
      const width = Math.min(
        2400,
        Math.round(canvas.clientWidth * (window.devicePixelRatio || 1)),
      );
      if (busy || !width || width <= drawn * 1.2) return;
      busy = true;
      try {
        const page = await doc.getPage(n);
        if (on) await drawPage(page, canvas, width);
        drawn = width;
      } catch {
        // A page pdf.js can't draw stays blank.
      }
      busy = false;
    };
    doc.getPage(n).then(
      (page) => {
        const v = page.getViewport({ scale: 1 });
        if (on) setRatio(v.width / v.height);
      },
      () => {},
    );
    const io = new IntersectionObserver(
      (e) => e.some((x) => x.isIntersecting) && draw(),
      { rootMargin: '600px 0px' },
    );
    io.observe(canvas);
    const ro = new ResizeObserver(() => drawn && draw());
    ro.observe(canvas);
    return () => {
      on = false;
      io.disconnect();
      ro.disconnect();
    };
  }, [doc, n]);
  return (
    <canvas
      ref={ref}
      className="lv-pdf-page"
      style={{ aspectRatio: ratio || 8.5 / 11 }}
      aria-label={`Page ${n}`}
    />
  );
}

function Img({ asset, full }) {
  const ref = useRef(null);
  const view = useViewUrl(asset, full);
  const vector = isSvgAsset(asset) && asset.url;
  const sharp = useSharp(asset, ref, !full && !vector);
  const local = previews.get(asset.id);
  // Until its first picture arrives, its tile pulses (see .tile in
  // workspace.css); one already cached counts at once.
  const [loaded, setLoaded] = useState(false);
  const drawn = useRef(null);
  useLayoutEffect(() => {
    if (!ref.current?.complete || !ref.current.naturalWidth) return;
    setLoaded(true);
    drawn.current = ref.current.getAttribute('src');
  }, []);
  const src =
    vector || local || (full ? view : sharp) || asset.thumb || asset.url;
  // A sharper version takes over without a blank frame between: a new
  // picture is drawn only once it's decoded, so the one drawn before stays
  // behind it, as its background, until then. (Not a cutout's: its
  // transparency shows the checkerboard.)
  useLayoutEffect(() => {
    const el = ref.current;
    const was = drawn.current;
    if (!el || !was || was === src || isCutout(asset)) return;
    const { objectFit: fit, objectPosition } = getComputedStyle(el);
    Object.assign(el.style, {
      backgroundImage: `url("${was}")`,
      backgroundSize:
        fit === 'fill'
          ? '100% 100%'
          : fit === 'none'
            ? 'auto'
            : fit === 'scale-down'
              ? 'contain'
              : fit,
      backgroundPosition: objectPosition,
      backgroundRepeat: 'no-repeat',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);
  const settle = (e) => {
    setLoaded(true);
    const el = e.currentTarget;
    const now = el.getAttribute('src');
    drawn.current = now;
    if (!el.style.backgroundImage) return;
    // Once it's decoded (within two seconds: decode() can wait in a
    // background tab) and a frame has drawn it.
    Promise.race([
      el.decode().catch(() => {}),
      new Promise((ok) => setTimeout(ok, 2000)),
    ]).then(() =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (el.getAttribute('src') === now)
            el.style.removeProperty('background-image');
        }),
      ),
    );
  };
  return (
    <img
      ref={ref}
      // A cutout shows its transparency over a checkerboard.
      className={isCutout(asset) ? 'lv-alpha' : undefined}
      src={src}
      alt={asset.prompt || asset.name}
      loading="lazy"
      decoding="async"
      draggable="false"
      data-loading={loaded ? undefined : ''}
      onLoad={settle}
      onError={() => setLoaded(true)}
    />
  );
}

/** Media inside a .tile, .node-out tile or inspector preview. Images show
    their small version unless `full` is set (the full-size viewer). */
/* Audio: the file's waveform once it's decoded, else bars drawn from its
   ID (the same file always looks the same), a play button, the time and
   click-to-seek. */
const BARS = 48;
// Waveforms are decoded from the file once it's on screen, two at a time,
// and kept for the session and in this browser (a per-viewer convenience:
// without storage they're decoded again).
const PEAKS_KEY = 'fil.peaks.';
const PEAKS_MAX = 30 * 1024 * 1024;
const peaksMemo = new Map();
const peaksQueue = [];
let peaksBusy = 0;
function storedPeaks(id) {
  if (peaksMemo.has(id)) return peaksMemo.get(id);
  try {
    const p = localStorage
      .getItem(PEAKS_KEY + id)
      ?.split(',')
      .map(Number);
    if (p?.length === BARS && p.every((v) => v >= 0 && v <= 1)) {
      peaksMemo.set(id, p);
      return p;
    }
  } catch {
    /* decoded again */
  }
  return null;
}
/** The loudest sample in each of BARS slices, scaled to the loudest. */
async function decodePeaks(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('unreadable');
  const data = await r.arrayBuffer();
  if (data.byteLength > PEAKS_MAX) throw new Error('too large');
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const sound = await new Ctx(1, 1, 44100).decodeAudioData(data);
  const chans = Array.from({ length: sound.numberOfChannels }, (_, i) =>
    sound.getChannelData(i),
  );
  const per = Math.max(1, Math.floor(sound.length / BARS));
  const step = Math.max(1, Math.floor(per / 2000));
  const out = [];
  for (let b = 0; b < BARS; b++) {
    let top = 0;
    const end = Math.min(sound.length, (b + 1) * per);
    for (const d of chans)
      for (let i = b * per; i < end; i += step) {
        const v = d[i] < 0 ? -d[i] : d[i];
        if (v > top) top = v;
      }
    out.push(top);
  }
  const loudest = Math.max(...out) || 1;
  return out.map((v) => Math.round((0.08 + (0.92 * v) / loudest) * 100) / 100);
}
function nextPeaks() {
  while (peaksBusy < 2 && peaksQueue.length) {
    const { asset, done } = peaksQueue.shift();
    peaksBusy++;
    decodePeaks(asset.url)
      .then((p) => {
        peaksMemo.set(asset.id, p);
        try {
          localStorage.setItem(PEAKS_KEY + asset.id, p.join(','));
        } catch {
          /* kept for the session */
        }
        done(p);
      })
      .catch(() => {
        peaksMemo.set(asset.id, null);
        done(null);
      })
      .finally(() => {
        peaksBusy--;
        nextPeaks();
      });
  }
}
/** A sound's waveform (BARS heights from 0 to 1), decoded once `ref`'s
    element comes on screen; null until then, or when it can't be decoded. */
export function useWaveform(asset, ref) {
  const id = asset?.id;
  const [peaks, setPeaks] = useState(() => (id ? storedPeaks(id) : null));
  useEffect(() => {
    const known = id ? storedPeaks(id) : null;
    setPeaks(known);
    const el = ref.current;
    if (!id || !asset.url || known || peaksMemo.has(id) || !el) return;
    if (typeof IntersectionObserver === 'undefined') return;
    let live = true;
    const io = new IntersectionObserver(
      (seen) => {
        if (!seen.some((e) => e.isIntersecting)) return;
        io.disconnect();
        peaksQueue.push({ asset, done: (p) => live && setPeaks(p) });
        nextPeaks();
      },
      { rootMargin: '240px' },
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
    };
    // The file, not each new signed link to it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return peaks;
}
function barsOf(id = '') {
  let h = 2166136261;
  const out = [];
  for (let i = 0; i < BARS; i++) {
    h = Math.imul(h ^ (id.charCodeAt(i % (id.length || 1)) + i), 16777619);
    const wave = 0.5 + 0.5 * Math.sin(i / 3.1) * Math.cos(i / 7.3);
    out.push(0.18 + 0.82 * (0.55 * wave + (0.45 * ((h >>> 8) % 1000)) / 1000));
  }
  return out;
}
const clockOf = (s) =>
  Number.isFinite(s)
    ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
    : '0:00';
/** "0.4 / 1.25 s" for a short sound, "0:12 / 1:30" for a longer one. */
const timesOf = (t, d) =>
  Number.isFinite(d) && d < 10
    ? `${(t || 0).toFixed(1)} / ${+d.toFixed(2)} s`
    : `${clockOf(t)} / ${clockOf(d)}`;
function Bars({ id, peaks, done = 0 }) {
  const bars = useMemo(() => peaks || barsOf(id), [id, peaks]);
  return (
    <span className={'lv-bars' + (peaks ? ' lv-peaks' : '')} aria-hidden="true">
      {bars.map((h, i) => (
        <i
          key={i}
          style={{ height: Math.round(h * 100) + '%' }}
          className={i / BARS < done ? 'on' : undefined}
        />
      ))}
    </span>
  );
}
/** A still audio tile, for places that open the player elsewhere. */
/** A Drive's file (drive.js) on a tile: its picture (pageThumbs.js), or
    its kind, as a word and an icon, and its size. Never opened here: it's
    for downloading. */
export function DriveFileCard({ asset }) {
  const kind = fileKind(asset.name);
  const [broken, setBroken] = useState(null);
  if (asset.thumb && asset.thumb !== broken)
    return (
      <img
        className={
          'lv-file-pic' + (drivePicture(asset) === 'pdf' ? ' lv-file-top' : '')
        }
        src={asset.thumb}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={() => setBroken(asset.thumb)}
      />
    );
  return (
    <span className="lv-file-c">
      <span className="lv-file-ic">
        <Icon name={kind.icon} />
      </span>
      <span className="lv-file-t">
        <b className="lv-ellipsis">{asset.name}</b>
        <small>
          {kind.label} · {sizeText(asset.size_bytes)}
        </small>
      </span>
    </span>
  );
}
// Drive files read whole to open them, so going back to one doesn't read it
// again: id → its copy's address, soon. The oldest goes past this many.
const driveCopies = new Map();
const DRIVE_COPIES = 8;
/** Drive file `asset` read and counted once, as a copy here under its real
    type: its address. */
function driveCopy(asset) {
  let copy = driveCopies.get(asset.id);
  if (!copy) {
    // (Someone else's SVG or page: showUrl never makes it a page of Fil's.)
    copy = driveBlob(asset).then(showUrl);
    copy.catch(() => driveCopies.delete(asset.id));
  }
  driveCopies.delete(asset.id);
  driveCopies.set(asset.id, copy);
  for (const [id, old] of driveCopies) {
    if (driveCopies.size <= DRIVE_COPIES) break;
    driveCopies.delete(id);
    old.then(URL.revokeObjectURL, () => {});
  }
  return copy;
}
/** A Drive's file full size, as what it is (drivePicture). None of it goes
    through its /f/ link, where every read is a download (driveApi.js): a
    video plays from a link of its own, telling what it read; the rest are
    read once, whole, under their real type. Stored as bytes, a browser can
    refuse a video by its link (Safari): one small enough is read whole too. */
function DriveView({ asset }) {
  const what = drivePicture(asset);
  // Its address, and whether that's a copy here.
  const [got, setGot] = useState(null);
  const [failed, setFailed] = useState(false);
  const readWhole = () =>
    driveCopy(asset).then(
      (url) => setGot({ url, copy: true }),
      () => setFailed(true),
    );
  useEffect(() => {
    if (what !== 'video') {
      // Not one only stepped past.
      const t = setTimeout(readWhole, 150);
      return () => clearTimeout(t);
    }
    let on = true;
    driveReadLink(asset).then(
      (url) => on && setGot({ url }),
      () => on && setFailed(true),
    );
    return () => {
      on = false;
    };
    // Shown under its id (Lightbox), and its file doesn't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shown = useMemo(
    () =>
      got && {
        ...asset,
        kind: what === 'page' ? 'code' : what,
        mime_type: typeOf(asset.name || ''),
        url: got.url,
        // Read here, it has no other sizes or versions to ask for.
        storage_path: null,
        thumb: what === 'page' ? asset.thumb : null,
        seen: what === 'video' && !got.copy ? asset.url : undefined,
      },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [got, what, asset.id],
  );
  if (failed)
    return (
      <span className="lv-ph lv-file-nope">
        <Icon name="warn" />
        This file can’t be shown here. Download it to open it.
      </span>
    );
  if (!shown) return <PageWait thumb={asset.thumb} />;
  if (what === 'video')
    return (
      <FullVideo
        asset={shown}
        onError={() =>
          got.copy || asset.size_bytes > PICTURE_MOST
            ? setFailed(true)
            : readWhole()
        }
      />
    );
  if (what === 'pdf') return <PdfPages asset={shown} />;
  if (what === 'page') return <PagePreview asset={shown} interactive full />;
  return <Img asset={shown} full />;
}
export function AudioCard({ asset }) {
  const box = useRef(null);
  const peaks = useWaveform(asset, box);
  return (
    <span className="lv-audio-c">
      <span ref={box} className="lv-audio lv-audio-still">
        <span className="lv-audio-ic">
          <Icon name="music" />
        </span>
        <Bars id={asset.id} peaks={peaks} />
      </span>
    </span>
  );
}
export function AudioPlayer({ asset }) {
  const ref = useRef(null),
    box = useRef(null);
  const peaks = useWaveform(asset, box);
  // What Studio Sound lost of a recording, heard from the recording.
  useBackOver(ref, asset);
  // A library length shows before the file's own is read.
  const [st, setSt] = useState({
    on: false,
    t: 0,
    d: asset.duration_ms ? asset.duration_ms / 1000 : NaN,
  });
  const stop = (e) => e.stopPropagation();
  const seek = (e) => {
    e.stopPropagation();
    const a = ref.current,
      r = e.currentTarget.getBoundingClientRect();
    if (!a || !Number.isFinite(a.duration)) return;
    a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
  };
  // Its box sizes the tile's layout (container queries in workspace.css):
  // a small tile, two takes side by side, keeps to one row.
  return (
    <span className="lv-audio-c">
      <span
        ref={box}
        className="lv-audio"
        onPointerDown={stop}
        onDoubleClick={stop}
      >
        <audio
          ref={ref}
          src={asset.url}
          crossOrigin={corsFor(asset.url)}
          preload="metadata"
          // Read the element now: React clears currentTarget once the event
          // is handled, before an updater runs.
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            setSt((s) => ({ ...s, d }));
          }}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setSt((s) => ({ ...s, t }));
          }}
          onPlay={() => setSt((s) => ({ ...s, on: true }))}
          onPause={() => setSt((s) => ({ ...s, on: false }))}
          onEnded={() => setSt((s) => ({ ...s, on: false, t: 0 }))}
        />
        <button
          type="button"
          className="lv-audio-play"
          aria-label={st.on ? 'Pause' : 'Play'}
          onClick={(e) => {
            e.stopPropagation();
            const a = ref.current;
            if (a) a.paused ? a.play().catch(() => {}) : a.pause();
          }}
        >
          <Icon name={st.on ? 'pause' : 'play'} />
        </button>
        <span className="lv-audio-wave" role="presentation" onClick={seek}>
          <Bars id={asset.id} peaks={peaks} done={st.d ? st.t / st.d : 0} />
        </span>
        <span className="lv-audio-t mono">{timesOf(st.t, st.d)}</span>
      </span>
    </span>
  );
}
/** Voices a voice model offers: its own names, or ElevenLabs' picked
    voices by ID, each with what it sounds like. A voice that sounds like
    itself only on other models (`models`) says where it reads, and `model`
    is the one a node moves to when it's picked. */
export function voiceOptions(model) {
  if (model?.voices)
    return model.voices.map((v) => ({
      v,
      label: v,
    }));
  if (model?.voiceList)
    return model.voiceList.map((x) => {
      const to =
        x.models && !x.models.includes(model.id)
          ? modelFor('audio', x.models[0])
          : null;
      return {
        v: x.id,
        label: x.name,
        sub: to
          ? `${x.about} · reads on ${to.name.replace(/^ElevenLabs /, '')}`
          : x.about,
        ...(to && { model: to.id }),
      };
    });
  return [];
}
export function voiceLabel(model, voice) {
  return (
    voiceOptions(model, { all: true }).find((x) => x.v === voice)?.label ||
    (voice ? 'Voice' : '')
  );
}

export function Media({
  asset,
  controls = false,
  interactive = false,
  full = false,
  clip,
  play = false,
  onPage,
  route,
  onFix,
  // Site data typed into on a canvas tile (DataPreview's `edit`).
  onData,
  // A page fed by site data on the canvas: shown in step with it (`plain`,
  // plainOf; null until it's read), taking changes in place.
  inStep,
  // Site data as it's being typed in on its tile (siteLive.js), shown here.
  liveData,
  // A page thumbnail in a box taller than the page's 16:10 (PagePreview).
  fill,
  // Only a picture: inside a button of its own (site data's DataPreview),
  // or a page's picture in place of the page (the Code view's feed; one
  // without its picture yet still runs).
  still,
  // A Custom node's tile: its node's id, and whether its page takes the
  // pointer (once the node is selected). (A calendar's, task list's or
  // post's tile saves on that node too: a pasted copy's own.)
  customNode,
  zoomable = false,
  active = false,
}) {
  if (!asset) return null;
  // A Lottie animation plays (LottieView.jsx): round and round on a tile,
  // with its controls full size.
  if (isLottieAsset(asset))
    return (
      <LottieView
        asset={asset}
        full={full}
        onShape={(r) => keepShape(asset.id, r)}
      />
    );
  // A Rive animation plays too (RiveView.jsx), taking the pointer full size.
  if (isRiveAsset(asset))
    return (
      <RiveView
        asset={asset}
        full={full}
        onShape={(r) => keepShape(asset.id, r)}
      />
    );
  // A Drive's file: a card, its link never loaded to show it; full size,
  // what it is.
  if (asset.kind === 'file')
    return controls && drivePicture(asset) ? (
      <DriveView asset={asset} />
    ) : (
      <DriveFileCard asset={asset} />
    );
  // An image shows its thumbnail until its own link arrives (an SVG's
  // markup comes after the rest).
  if (!asset.url && !(asset.kind === 'image' && asset.thumb))
    return (
      <span className="lv-ph">
        <Icon
          name={
            asset.kind === '3d'
              ? 'cube'
              : asset.kind === 'code'
                ? 'terminal'
                : asset.kind === 'video'
                  ? 'film'
                  : asset.kind === 'audio'
                    ? 'music'
                    : asset.kind === 'pdf'
                      ? 'book'
                      : 'image'
          }
        />
      </span>
    );
  if (asset.kind === 'code')
    return isCustomAsset(asset) ? (
      // A Custom node: its page running, talking to the canvas.
      <CustomNodeView
        asset={asset}
        node={customNode}
        active={active}
        interactive={interactive}
        still={still}
      />
    ) : isMarkdownAsset(asset) || isArticleAsset(asset) ? (
      <MarkdownFile asset={asset} />
    ) : isTextAsset(asset) ? (
      <TextFile asset={asset} />
    ) : isDataAsset(asset) ? (
      <DataPreview
        asset={asset}
        pageText={pageText}
        interactive={interactive}
        edit={onData}
        still={still}
        shown={liveData}
      />
    ) : asset.mime_type === DECK_MIME ? (
      // Slides: a slide at a time on a tile, the editor in the full view.
      <DeckView asset={asset} interactive={interactive} still={still} />
    ) : isPlanAsset(asset) ? (
      // A calendar or task list: its month or its list, ticked on a tile.
      <PlanView
        asset={asset}
        kind={planKind(asset.mime_type)}
        interactive={interactive}
        still={still}
        node={customNode}
      />
    ) : isPostAsset(asset) ? (
      // A social post, as X, Threads or LinkedIn show it.
      <PostView
        asset={asset}
        interactive={interactive}
        still={still}
        node={customNode}
      />
    ) : still && asset.thumb && !interactive ? (
      // Its picture alone (pageThumbs.js), never the page running.
      <div className="lv-page">
        <img
          className="lv-page-still"
          src={asset.thumb}
          alt=""
          decoding="async"
          draggable="false"
        />
      </div>
    ) : (
      <PagePreview
        asset={asset}
        interactive={interactive}
        full={full}
        onPage={onPage}
        route={route}
        onFix={onFix}
        fill={fill}
        inStep={inStep}
      />
    );
  if (asset.kind === 'pdf') return <PdfFile asset={asset} full={full} />;
  if (asset.kind === 'audio')
    return controls || play ? (
      <AudioPlayer asset={asset} />
    ) : (
      <AudioCard asset={asset} />
    );
  if (asset.kind === 'video')
    return controls ? <FullVideo asset={asset} /> : <VideoTile asset={asset} />;
  if (asset.kind === '3d')
    return (
      <ModelTile
        asset={asset}
        interactive={interactive}
        full={full}
        clip={clip}
      />
    );
  const image = <Img asset={asset} full={full} />;
  return zoomable && asset.kind === 'image' ? (
    <ImageZoom>{image}</ImageZoom>
  ) : (
    image
  );
}

/** A video with its controls. A large video's full view plays its lighter
    copy (videoCopies.js), a download the file itself. */
function FullVideo({ asset, onError }) {
  const ref = useRef(null);
  useBackOver(ref, asset);
  return (
    <video
      ref={ref}
      src={asset.view || asset.url}
      crossOrigin={corsFor(asset.view || asset.url)}
      onError={onError}
      controls
      playsInline
      preload="metadata"
      draggable="false"
    />
  );
}

/** A video in a tile: muted, playing on a loop while it's hovered. Only a
    few are ready to play at once (liveBudget.js); the rest show their
    poster (pageThumbs.js) and become a video when hovered. A large one
    plays its small copy (videoCopies.js). */
function VideoTile({ asset }) {
  const [live, liveRef] = useLive('video', true, !!asset.thumb);
  const [hover, setHover] = useState(false);
  const el = useRef(null);
  const ref = useCallback(
    (n) => {
      el.current = n;
      liveRef(n);
    },
    [liveRef],
  );
  // Hovered anywhere in its tile, buttons on it too; heard on the tile, as
  // the poster gives way to the video under the pointer.
  useEffect(() => {
    const box = el.current?.parentElement;
    if (!box) return;
    const on = () => setHover(true),
      off = () => setHover(false);
    box.addEventListener('mouseenter', on);
    box.addEventListener('mouseleave', off);
    if (box.matches(':hover')) on();
    return () => {
      box.removeEventListener('mouseenter', on);
      box.removeEventListener('mouseleave', off);
    };
  }, []);
  const playing = hover || live;
  useEffect(() => {
    const v = el.current;
    if (!(v instanceof HTMLVideoElement)) return;
    if (hover) v.play().catch(() => {});
    else if (!v.paused || v.currentTime) {
      v.pause();
      v.currentTime = 0;
    }
  }, [hover, playing]);
  // Its shape, so a tile that takes the video's (a reference node's) keeps
  // it while the video isn't there; learned once for one without a poster.
  const [shape, setShape] = useState(() => shapeOf(asset));
  const poster = asset.thumb || undefined;
  useEffect(() => {
    if (shape || poster) return;
    let on = true;
    learnShape(asset).then(() => on && setShape(shapeOf(asset) || 16 / 9));
    return () => {
      on = false;
    };
    // Once per file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id, shape, poster]);
  if (!playing)
    return poster ? (
      <img
        ref={ref}
        className="lv-vposter"
        src={poster}
        alt=""
        decoding="async"
        draggable="false"
        style={{ aspectRatio: shape || undefined }}
      />
    ) : (
      <span
        ref={ref}
        className="lv-vwait"
        style={{ aspectRatio: shape || 16 / 9 }}
      >
        <Icon name="film" />
      </span>
    );
  return (
    <video
      ref={ref}
      src={asset.small || asset.url}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      draggable="false"
    />
  );
}

/** A 3D model in a tile, turning. Tiles show a model live up to 3 MB: its
    view version (always under that), or a small file itself. Larger files
    show their thumbnail and load in the full view. Only a few turn at once
    (liveBudget.js); the rest show their thumbnail. */
function ModelTile({ asset, interactive, full, clip }) {
  const big = !full && !asset.view && asset.size_bytes > BIG_MODEL;
  // Ready by the time it turns (modelViewer.js).
  useEffect(() => {
    loadModelViewer();
  }, []);
  const [live, ref] = useLive(
    'model',
    !big && !full && !interactive,
    !!asset.thumb,
  );
  return big || !live ? (
    <ModelThumb asset={asset} waiting={!big} boxRef={ref} />
  ) : (
    <ModelView
      asset={asset}
      interactive={interactive}
      clip={clip}
      boxRef={ref}
    />
  );
}

// The files a page made from a dropped folder has beside it, by folder
// (site_folder_size), read once a session until more are added.
const hostedSizes = new Map(),
  hostedHeard = new Set();
const folderOf = (s) =>
  /\/s\/[0-9a-f-]{36}\/([0-9a-f-]{36})\//i.exec(String(s || ''))?.[1] || null;
/** Says the hosted folder at `base` (its address) holds more files now. */
export function hostedChanged(base) {
  const id = folderOf(base);
  if (id) hostedSizes.delete(id);
  for (const f of hostedHeard) f();
}
/** The files a page's hosted folder holds, as { files, bytes }, once its
    file is read; null for a page with none. */
export function useHostedFiles(asset) {
  const [size, setSize] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const heard = () => setTick((t) => t + 1);
    hostedHeard.add(heard);
    return () => hostedHeard.delete(heard);
  }, []);
  const id = asset?.id,
    url = asset?.url;
  useEffect(() => {
    setSize(null);
    if (!id || !url) return;
    let on = true;
    pageText({ id, url })
      .then((t) => {
        const folder = folderOf(/<base\b[^>]*\bhref="([^"]+)"/i.exec(t)?.[1]);
        if (!folder) return null;
        if (!hostedSizes.has(folder))
          hostedSizes.set(
            folder,
            db
              .rpc('site_folder_size', { f: folder })
              .then(({ data, error }) => {
                if (error) hostedSizes.delete(folder);
                return error ? null : data;
              }),
          );
        return hostedSizes.get(folder);
      })
      .then(
        (x) => on && setSize(x?.files ? x : null),
        () => {},
      );
    return () => {
      on = false;
    };
  }, [id, url, tick]);
  return size;
}
/** The pages a React app lists (reactApp.js appPages), once its file is
    read; null for any other file, or an app without a list. */
export function useAppPages(asset) {
  const [pages, setPages] = useState(null);
  const id = asset?.id,
    url = asset?.url;
  useEffect(() => {
    setPages(null);
    if (!id || !url) return;
    let on = true;
    pageText({ id, url }).then(
      (t) => on && setPages(isReactText(t) ? appPages(t) : null),
      () => {},
    );
    return () => {
      on = false;
    };
  }, [id, url]);
  return pages;
}
/** A Markdown file a Code node wrote (a skill's SKILL.md, or an article
    with its pictures), rendered, a skill's front matter framed at the top.
    It scrolls up and down only. */
/** How a Markdown file draws its links of its own (markdown.jsx `link`):
    on a canvas, the nodes a chat's answer names, as the chat shows them
    (ChatPanel.jsx NodeLink). */
export const MarkdownLinks = createContext(null);
/** Ticking a task in a document shown full screen (markdown.jsx onTask):
    saved on its node, where one can be (WorkspaceCanvas.jsx docTask). */
export const MarkdownTasks = createContext(null);
function MarkdownFile({ asset }) {
  const text = useFileText(asset);
  const link = useContext(MarkdownLinks);
  const onTask = useContext(MarkdownTasks);
  const [pics, setPics] = useState(null);
  // An article's pictures are library images it shows by address, signed
  // for showing here as a page's are (pageAssets.js).
  const article = isArticleAsset(asset);
  const { workspace_id: ws } = asset;
  useEffect(() => {
    const ids = article && text ? pageAssetIds(text) : [];
    if (!ids.length) return setPics(null);
    let on = true;
    assetLinks(ws, ids).then(
      (m) =>
        on &&
        setPics(new Map([...m].map(([id, url]) => [`facet:asset/${id}`, url]))),
      () => {},
    );
    return () => {
      on = false;
    };
  }, [article, text, ws]);
  return (
    <div className={'lv-md-file' + (article ? ' lv-article' : '')}>
      {text == null ? (
        <span className="lv-ph">
          <span className="spin" />
        </span>
      ) : (
        <Markdown
          text={text}
          pics={pics}
          link={link}
          web
          onTask={asset.doc ? onTask : null}
        />
      )}
    </div>
  );
}
/** A file's text, read once it's shown; '' when it can't be read. */
function useFileText({ id, url }) {
  const [text, setText] = useState(null);
  useEffect(() => {
    let on = true;
    pageText({ id, url }).then(
      (t) => on && setText(t),
      () => on && setText(''),
    );
    return () => {
      on = false;
    };
  }, [id, url]);
  return text;
}
/** Plain text a Code node wrote, as it reads. */
function TextFile({ asset }) {
  const text = useFileText(asset);
  return (
    <div className="lv-md-file lv-text-file">
      {text == null ? (
        <span className="lv-ph">
          <span className="spin" />
        </span>
      ) : (
        <p className="lv-plain">{text}</p>
      )}
    </div>
  );
}
/** A generated page in a sandboxed frame: scripts run, but with an opaque origin
    it can't reach the studio's session, storage or API. Thumbnails render a
    desktop-width page scaled to fit and ignore the pointer. Its links never
    take the frame away from the page (previewLinks.js): another page of the
    site opens with `onPage(href)`, another site in a new tab. A thumbnail
    that `fill`s a box taller than 16:10 shows more of the page down to its
    bottom, rather than a white band. A thumbnail `inStep` with its site's
    data (plainOf; null until it's read) shows it filled in, and takes its
    changes in place (livePatch.js). Only a few thumbnails run at once
    (liveBudget.js): the rest show the page's picture (pageThumbs.js), and
    don't read the page until they run. In a `full` view it waits behind
    its picture, blurred, until its frame has loaded (PageWait). */
export function PagePreview({
  asset,
  interactive = false,
  full = false,
  onPage,
  route,
  onFix,
  fill = false,
  inStep,
}) {
  const [text, setHtml] = useState(null);
  // Its picture shows until its frame has loaded. A React app's other pages
  // aren't in it.
  const still = !interactive && !route ? asset.thumb : null;
  const [live, liveRef] = useLive('page', !interactive, !!still);
  // Held still while a page is made into a video (liveBudget.js holdLive).
  const { held, picture } = useLiveHeld(interactive && full);
  const [painted, setPainted] = useState(false);
  // A full view's frame shows after a while even if something in its page
  // never finishes loading.
  const waiting = interactive && full && !painted;
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setPainted(true), PAGE_WAIT_MAX);
    return () => clearTimeout(t);
  }, [waiting]);
  const patching = inStep !== undefined && !interactive;
  const stepped = useMemo(
    () => (text && inStep ? withPlain(text, inStep) : text),
    [text, inStep],
  );
  const frame = useRef(null);
  const { toast } = useUI();
  // A React app's pages: a link to a place the page doesn't have (#about)
  // that one of them is (#/about) opens it.
  const pages = useAppPages(interactive ? asset : null);
  const missing = useCallback(
    (href) => {
      const at =
        href.startsWith('#') && !/^#[/!]/.test(href)
          ? routePath(href.slice(1))
          : null;
      if (at && at !== '/' && pages?.some((p) => routePath(p.path) === at))
        return frame.current?.contentWindow?.postMessage(
          { filPreview: 'go', hash: '#' + at },
          '*',
        );
      toast(
        href.startsWith('#')
          ? `“${href}” doesn’t lead anywhere: this page has no ${href}.`
          : `“${href}” isn’t a page of this site yet.`,
        {
          quiet: true,
          ...(onFix && href.startsWith('#')
            ? { action: { label: 'Fix in Design', run: onFix } }
            : {}),
        },
      );
    },
    [toast, pages, onFix],
  );
  usePreviewLinks(frame, { onPage, onMissing: missing });
  // The images it shows by address, as signed links (see pageAssets.js).
  const { html: linked, ready } = usePageLinks(stepped, asset.workspace_id);
  // A React app's page (`route`, #/about): its hash set before it runs.
  const html = useMemo(
    () =>
      route && linked
        ? linked.replace(
            /<head\b[^>]*>/i,
            (m) =>
              `${m}<script>location.hash=${JSON.stringify(route).replace(/</g, '\\u003c')}</script>`,
          )
        : linked,
    [linked, route],
  );
  // In step with its data: the page its frame loaded, the text that was
  // read from, and what the frame shows now (changes filled in since).
  const [doc, setDoc] = useState(null);
  const [loads, setLoads] = useState(0);
  const thumb = useRef(null);
  const base = useRef(null);
  const showing = useRef(null);
  const loaded = useRef(false);
  // A React app runs again from the start for each change, so not more
  // than every APP_GAP while its data is typed in.
  const lastLoad = useRef(0);
  const again = useRef(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => () => clearTimeout(again.current), []);
  // Back to its picture: the page loads again from the start next time.
  useEffect(() => {
    if (live) return;
    base.current = showing.current = null;
    loaded.current = false;
    setDoc(null);
    setPainted(false);
  }, [live]);
  useEffect(() => {
    if (!live || !patching || !html || !ready || html === showing.current)
      return;
    const w = thumb.current?.contentWindow;
    // Only what's bound to data changed since it loaded (its data, or a
    // new version that took the same data in): filled in where it is.
    const same =
      base.current != null &&
      (text === base.current ||
        (!!inStep && withPlain(base.current, inStep) === stepped));
    if (same && loaded.current && w && !isReactText(text))
      w.postMessage({ filPatch: html }, '*');
    else {
      const wait =
        isReactText(text) && doc != null
          ? lastLoad.current + APP_GAP - Date.now()
          : 0;
      clearTimeout(again.current);
      if (wait > 0)
        return void (again.current = setTimeout(
          () => setRetry((n) => n + 1),
          wait,
        ));
      loaded.current = false;
      lastLoad.current = Date.now();
      setDoc(withPatcher(withInteractions(html, { still: true })));
    }
    base.current = text;
    showing.current = html;
    // On each new page as it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, patching, html, ready, retry]);
  // A change it couldn't take in place: the page loaded again.
  useEffect(() => {
    if (!patching) return;
    const heard = (e) => {
      if (
        e.source !== thumb.current?.contentWindow ||
        e.data?.filPatched !== false
      )
        return;
      loaded.current = false;
      setDoc(withPatcher(showing.current));
      setLoads((n) => n + 1);
    };
    addEventListener('message', heard);
    return () => removeEventListener('message', heard);
  }, [patching]);
  // The View tab plays its motion (motion.js) and its interactions
  // (interactions.js); tiles on the canvas stay still, overlays closed.
  const guarded = useMemo(
    () =>
      interactive && html ? guardLinks(withInteractions(withMotion(html))) : '',
    [interactive, full, html],
  );
  const [scale, setScale] = useState(0);
  const [tall, setTall] = useState(0);
  const box = useRef(null);
  const boxRef = useCallback(
    (el) => {
      box.current = el;
      liveRef(el);
    },
    [liveRef],
  );
  const { id, url } = asset;
  useEffect(() => {
    if (!live) return;
    let on = true;
    pageText({ id, url }).then(
      (t) => on && setHtml(t),
      () => on && setHtml(''),
    );
    return () => {
      on = false;
    };
  }, [id, url, live]);
  useLayoutEffect(() => {
    if (interactive) return;
    const el = box.current;
    const fit = () => {
      setScale(el.clientWidth / PAGE_W);
      if (fill && el.clientWidth)
        setTall((el.clientHeight * PAGE_W) / el.clientWidth);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [interactive, fill]);
  return (
    <div className={'lv-page' + (interactive ? ' live' : '')} ref={boxRef}>
      {still && (
        <img
          className={'lv-page-still' + (painted ? ' off' : '')}
          src={still}
          alt=""
          decoding="async"
          draggable="false"
        />
      )}
      {interactive && full && (
        <PageWait thumb={asset.thumb} off={painted || html === ''} />
      )}
      {interactive && full && held && (
        <PageHeld thumb={asset.thumb} picture={picture} />
      )}
      {!live ? (
        !still && (
          <span className="lv-ph">
            <Icon name="terminal" />
          </span>
        )
      ) : html == null || !ready ? (
        !still &&
        !(interactive && full) && (
          <span className="lv-ph">
            <span className="spin" />
          </span>
        )
      ) : !html ? (
        <span className="lv-ph">
          <Icon name="warn" />
        </span>
      ) : interactive ? (
        <iframe
          ref={frame}
          title={asset.name}
          sandbox="allow-scripts allow-forms allow-popups allow-modals"
          referrerPolicy="no-referrer"
          srcDoc={guarded}
          onLoad={() => setPainted(true)}
          // (Not drawn, so it runs nothing, but kept as it is.)
          style={held ? { display: 'none' } : undefined}
        />
      ) : (
        scale > 0 &&
        (!patching || doc != null) && (
          <iframe
            key={loads}
            ref={thumb}
            title={asset.name}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            tabIndex={-1}
            srcDoc={patching ? doc : withInteractions(html, { still: true })}
            onLoad={() => {
              loaded.current = true;
              setPainted(true);
            }}
            style={{
              width: PAGE_W,
              height: Math.max(PAGE_W * 0.625, tall),
              transform: `scale(${scale})`,
            }}
          />
        )
      )}
    </div>
  );
}
const APP_GAP = 700;
const PAGE_WAIT_MAX = 6000;
/** A page in a full view while it loads: its picture, large and blurred,
    with a spinner over it, fading away once the page shows (`off`). Without
    a picture, the page's dark ground. `note` says why it stopped. */
export function PageWait({ thumb, off = false, note }) {
  return (
    <div
      className={'lv-page-wait' + (off ? ' off' : '')}
      aria-busy={!off && !note ? true : undefined}
    >
      {thumb && <img src={thumb} alt="" decoding="async" draggable="false" />}
      {note ? (
        <span className="lv-page-wait-note">{note}</span>
      ) : (
        <span className="lv-page-wait-spin" />
      )}
    </div>
  );
}
/** A full view's page held still while it's made into a video
    (liveBudget.js holdLive), so the export has the graphics card to itself:
    the frames being recorded, as they're drawn (`picture`, an
    ImageBitmap), else the page's picture. */
function PageHeld({ thumb, picture }) {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current;
    if (!c || !picture) return;
    try {
      if (c.width !== picture.width || c.height !== picture.height) {
        c.width = picture.width;
        c.height = picture.height;
      }
      c.getContext('2d').drawImage(picture, 0, 0);
    } catch {
      // (Let go already: a newer one is on its way.)
    }
  }, [picture]);
  return (
    <div className="lv-page-held">
      {picture ? (
        <canvas ref={cv} />
      ) : (
        thumb && <img src={thumb} alt="" decoding="async" draggable="false" />
      )}
    </div>
  );
}
/** Page `text` with site data `plain` filled in: a React app's data block,
    or what a page binds. */
const withPlain = (text, plain) =>
  isReactText(text) ? withReactData(text, plain) : syncData(text, plain);

// Files up to this size are fetched and saved by the page; larger ones follow
// their link (followDownload), so the browser shows the download's progress.
const SAVE_MAX = 25 * 1024 * 1024;
/** Download link for an asset, which storage serves as an attachment named
    by downloadName. */
export function downloadHref(asset) {
  if (!asset?.url) return undefined;
  if (/^(blob|data):/.test(asset.url)) return asset.url;
  return (
    asset.url +
    (asset.url.includes('?') ? '&' : '?') +
    'download=' +
    encodeURIComponent(downloadName(asset))
  );
}
/** Saves `asset` under downloadName from a same-origin copy, so the name
    holds in every browser and no tab opens. A link that has expired since
    the last refresh is signed again. */
async function saveFile(asset) {
  let r = await fetch(asset.url).catch(() => null);
  if (!r?.ok && asset.storage_path && db) {
    const url = await signLink(asset.storage_path, 60);
    if (url) r = await fetch(url);
  }
  if (!r?.ok) throw new Error('Download failed.');
  const blob = await r.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  // A file stored without a type is named for the type it was served as.
  a.download = downloadName({
    ...asset,
    mime_type: asset.mime_type || blob.type,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
/** Downloads `asset` from its link where it was clicked, never in a tab: in
    one of its own a video plays instead of saving. The link says to
    download, so the server hands the file over as an attachment
    (server/files.js), fetched in a hidden frame: what isn't one (a file
    that's gone) loads there instead, never in Fil's own page, and is said.
    A file kept in the page downloads by its name. */
export function followDownload(asset) {
  const href = downloadHref(asset);
  if (!href) return;
  if (/^(blob|data):/.test(href)) {
    const a = document.createElement('a');
    a.href = href;
    a.download = downloadName(asset);
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    return;
  }
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  // A download loads nothing in the frame; anything that loads wasn't one.
  frame.addEventListener(
    'load',
    () => {
      frame.remove();
      toastNow(`${asset.name || 'That file'} didn’t download. Try again.`, {
        bad: true,
      });
    },
    { once: true },
  );
  frame.src = href;
  document.body.append(frame);
  setTimeout(() => frame.remove(), 600000);
}
/** Click handler for a download link. A page downloads as a standalone
    .html file with the images it shows embedded; other files are saved by
    the page, or, when large (or when that fails), follow the link in place
    (followDownload). The link's own target never opens. */
export const downloadClick = (asset) => (e) => {
  if (!asset?.url) return;
  e.preventDefault();
  const fallback = () => followDownload(asset);
  if (asset.kind === 'file') return void downloadDrive(asset).catch(fallback);
  if (
    asset.kind === 'code' &&
    !isProseAsset(asset) &&
    !isPlanAsset(asset) &&
    !isPostAsset(asset)
  )
    downloadPage(asset).catch(fallback);
  else if (asset.size_bytes > SAVE_MAX) fallback();
  else saveFile(asset).catch(fallback);
};

// Models already downloaded this session show at once when remounted.
const loadedModels = new Set();

/** A model not turning in its tile: its transparent thumbnail. Without
    one, a model too large to load in a tile says to open it (its first
    full view saves one); one `waiting` to turn shows its cube. */
function ModelThumb({ asset, waiting, boxRef }) {
  return asset.thumb ? (
    <img
      ref={boxRef}
      className="lv-mthumb"
      src={asset.thumb}
      alt={asset.name}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  ) : (
    <span ref={boxRef} className="lv-ph lv-mbig">
      <Icon name="cube" />
      {!waiting && <small>{mb(asset.size_bytes)} · open to view</small>}
    </span>
  );
}

// Saves a model's thumbnail; Workspace registers it. Each model is captured
// at most once a session.
let saveThumb = null;
const thumbed = new Set();
export function setThumbSaver(fn) {
  saveThumb = fn;
}
/** The rendered frame trimmed to the model (and its shadow) with a little
    room, at most 512 px, as a transparent PNG. */
async function thumbOf(viewer) {
  const bmp = await createImageBitmap(
    await viewer.toBlob({ mimeType: 'image/png' }),
  );
  const k = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d');
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let x0 = c.width,
    y0 = c.height,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (data[(y * c.width + x) * 4 + 3] > 8) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return null;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.06);
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(c.width - 1, x1 + pad);
  y1 = Math.min(c.height - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d').drawImage(c, -x0, -y0);
  return new Promise((ok) => out.toBlob(ok, 'image/png'));
}
/** A GLB in the full view or a tile. A scene with a look of its own from
    the 3D editor shows in the full view as the editor and its page draw it
    (SceneView); the rest in model-viewer (ModelViewer). */
function ModelView(props) {
  const { asset, interactive } = props;
  // In the full view, which is known once this file's start is read (or
  // couldn't be): { id, info }.
  const [read, setRead] = useState(null);
  useEffect(() => {
    if (!interactive) return;
    let live = true;
    const done = (info) =>
      live && setRead({ id: asset.id, info: info || null });
    glbInfo(asset).then(done, () => done(null));
    return () => {
      live = false;
    };
    // The asset object changes on every refresh; its file doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id, interactive]);
  if (!interactive) return <ModelViewer {...props} />;
  if (read?.id !== asset.id) return <ModelLoading asset={asset} />;
  return read.info?.scene?.look ? (
    <SceneView {...props} glb={read.info} />
  ) : (
    <ModelViewer {...props} />
  );
}

/** A model still on its way: its picture, else the dotted globe, with how
    far it has come (`p`, 0–1, or null while unknown). */
function ModelLoading({ asset, p = null, failed = false, again = false }) {
  return (
    <span className="lv-mload">
      {failed ? (
        <span className="lv-ph">
          <Icon name="warn" />
        </span>
      ) : (
        <>
          {asset.thumb ? (
            // The model's picture stands in until it loads.
            <img
              className="lv-mthumb"
              src={asset.thumb}
              alt=""
              draggable="false"
            />
          ) : (
            <GenField kind="3d" progress={Math.max(0.05, p ?? 0.05)} />
          )}
          {!again && (
            <span className="gstat">
              <span className="spin" />
              <span className="gs">
                Loading model{p == null ? '' : ` · ${Math.round(p * 100)}%`}
                {p != null && asset.size_bytes && !asset.view
                  ? ` of ${mb(asset.size_bytes)}`
                  : ''}
              </span>
            </span>
          )}
        </>
      )}
    </span>
  );
}

// The 3D editor's runtime (model3d/filScene.js), loaded when a scene
// first opens in the full view.
let sceneRuntime = null;
const loadSceneRuntime = () =>
  (sceneRuntime ||= import('./model3d/filScene.js').catch(
    (e) => ((sceneRuntime = null), Promise.reject(e)),
  ));
// A part's video or a photographed sky's own file (facet:asset/<id>):
// that library file's address, signed now.
const sceneFileSrc = async (src) => {
  const id = /^facet:asset\/([0-9a-f-]{36})$/i.exec(String(src || ''))?.[1];
  if (!id) return src;
  const { data } = await db
    .from('assets')
    .select('storage_path')
    .eq('id', id)
    .maybeSingle();
  return data?.storage_path ? signLink(data.storage_path) : null;
};

/** A scene from the 3D editor in the full view, drawn as its page draws it
    (filScene.js): in its style, lights, sky, background, backdrop and
    effects, through its first camera or from three-quarters, turning
    slowly, its interactions playing, the motion picked looping. */
function SceneView({ asset, glb, clip, boxRef }) {
  const host = useRef(null);
  const view = useRef(null);
  const setRef = useCallback(
    (el) => {
      host.current = el;
      boxRef?.(el);
    },
    [boxRef],
  );
  const motion = glb.clips.length ? pickClip(glb.clips, clip) : null;
  const again = loadedModels.has(asset.id);
  const [state, setState] = useState({ done: false, failed: false });
  useEffect(() => {
    let gone = false;
    setState({ done: false, failed: false });
    const fail = () => !gone && setState({ done: false, failed: true });
    loadSceneRuntime().then(({ mountScene }) => {
      if (gone) return;
      const v = mountScene(host.current, {
        src: asset.view || asset.url,
        // Its own, in case the lighter copy left them out.
        scene: glb.scene,
        spin: true,
        zoom: true,
        scroll: 'none',
        // The full view's arrows go to the next file.
        keys: false,
        clip: motion,
        fileSrc: sceneFileSrc,
      });
      view.current = v;
      v.ready.then(() => {
        if (gone) return;
        loadedModels.add(asset.id);
        setState({ done: true, failed: false });
      }, fail);
    }, fail);
    return () => {
      gone = true;
      view.current?.dispose();
      view.current = null;
    };
    // Mounted once a file; the motion picked plays below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id]);
  useEffect(() => {
    if (state.done && motion) view.current?.play(motion, true);
  }, [motion, state.done]);
  return (
    <>
      <div
        ref={setRef}
        className={state.done ? 'lv-mv lv-scene on' : 'lv-mv lv-scene'}
        role="img"
        aria-label={asset.name}
      />
      {!state.done && (
        <ModelLoading asset={asset} failed={state.failed} again={again} />
      )}
    </>
  );
}

/** A GLB in model-viewer. While it downloads, the dotted globe assembles with
    the real download progress in place of model-viewer's thin default bar. */
function ModelViewer({ asset, interactive, clip, boxRef }) {
  const ref = useRef(null);
  const setRef = useCallback(
    (el) => {
      ref.current = el;
      boxRef?.(el);
    },
    [boxRef],
  );
  // A rigged model plays its chosen motion (idle by default) on a loop.
  const glb = useGlbInfo(asset);
  const motion = glb?.clips.length ? pickClip(glb.clips, clip) : null;
  // One downloaded already shows at once; with a thumbnail, that stands in
  // until it has drawn, as a tile takes it back from its picture.
  const again = loadedModels.has(asset.id);
  const [state, setState] = useState(() =>
    again && !asset.thumb
      ? { done: true, p: 1 }
      : { done: false, p: again ? 1 : 0 },
  );
  useEffect(() => {
    const el = ref.current;
    const progress = (e) =>
      setState((s) =>
        s.done ? s : { ...s, p: e.detail?.totalProgress ?? s.p },
      );
    const load = () => {
      loadedModels.add(asset.id);
      setState({ done: true, p: 1 });
      // A model without a thumbnail gets one from its first view, once it
      // has drawn a frame or two.
      if (asset.thumb || !saveThumb || thumbed.has(asset.id)) return;
      thumbed.add(asset.id);
      setTimeout(
        () =>
          thumbOf(el)
            .then((blob) => blob && saveThumb(asset, blob))
            .catch(() => thumbed.delete(asset.id)),
        600,
      );
    };
    const error = () => setState({ done: false, p: 0, failed: true });
    el.addEventListener('progress', progress);
    el.addEventListener('load', load);
    el.addEventListener('error', error);
    return () => {
      el.removeEventListener('progress', progress);
      el.removeEventListener('load', load);
      el.removeEventListener('error', error);
    };
  }, [asset.id]);
  return (
    <>
      <model-viewer
        ref={setRef}
        className={state.done ? 'lv-mv on' : 'lv-mv'}
        src={asset.view || asset.url}
        alt={asset.name}
        auto-rotate=""
        auto-rotate-delay="0"
        rotation-per-second="16deg"
        interaction-prompt="none"
        environment-image="neutral"
        shadow-intensity="1"
        {...(motion ? { autoplay: true, 'animation-name': motion } : {})}
        {...(interactive
          ? { 'camera-controls': '' }
          : { 'disable-zoom': '', 'disable-pan': '' })}
      >
        <span slot="progress-bar" />
      </model-viewer>
      {!state.done && (
        <ModelLoading
          asset={asset}
          p={state.p}
          failed={state.failed}
          again={again}
        />
      )}
    </>
  );
}

// What a GLB holds, read from its JSON chunk at the start of the file: its
// animation clips, their lengths, whether it has a skeleton and what the
// 3D editor keeps in its scene. Once per asset.
const glbs = new Map();
async function readGlb(url) {
  const part = async (to) =>
    new Uint8Array(
      await (
        await fetch(url, { headers: { Range: `bytes=0-${to}` } })
      ).arrayBuffer(),
    );
  let b = await part(65535);
  const v = new DataView(b.buffer, b.byteOffset);
  // "glTF" magic, then a JSON chunk.
  if (b.length < 20 || v.getUint32(0, true) !== 0x46546c67) return null;
  const len = v.getUint32(12, true);
  if (v.getUint32(16, true) !== 0x4e4f534a || len > 8e6) return null;
  if (b.length < 20 + len) b = await part(19 + len);
  const json = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + len)));
  const anims = (json.animations || []).filter((a) => a.name);
  return {
    clips: sortClips(anims.map((a) => a.name)),
    // Seconds per clip: the last key time, which glTF stores as a bound.
    durations: Object.fromEntries(
      anims.map((a) => [
        a.name,
        Math.max(
          0,
          ...a.samplers.map((s) => json.accessors?.[s.input]?.max?.[0] || 0),
        ),
      ]),
    ),
    rigged: !!json.skins?.length,
    // Its triangles and texture maps, for the full view's facts.
    ...modelFacts(json),
    // What the 3D editor keeps in the scene (its look, cameras,
    // interactions…), when it was made or saved there.
    scene: json.scenes?.[json.scene || 0]?.extras?.fil || null,
  };
}
export function glbInfo(asset) {
  if (asset?.kind !== '3d' || !asset.url) return Promise.resolve(null);
  if (!glbs.has(asset.id))
    glbs.set(
      asset.id,
      readGlb(asset.url).catch(() => {
        glbs.delete(asset.id);
        return null;
      }),
    );
  return glbs.get(asset.id);
}
export function useGlbInfo(asset) {
  const [info, setInfo] = useState(null);
  const id = asset?.kind === '3d' && asset.url ? asset.id : null;
  useEffect(() => {
    setInfo(null);
    if (!id) return;
    let live = true;
    glbInfo(asset).then((x) => live && setInfo(x));
    return () => {
      live = false;
    };
    // The asset object changes on every refresh; its file doesn't.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return info;
}

// A motion's words, kind and icon (clipWords.js), as other files import them.
export { clipLabel, clipCat, clipIcon };
// The basic motions lead, in this order; the rest keep the file's order.
const FIRST = ['Idle', 'Walk', 'Sit', 'Run', 'Jump'];
const rank = (c) => {
  const i = FIRST.indexOf(clipLabel(c));
  return i < 0 ? FIRST.length : i;
};
export const sortClips = (clips) =>
  clips
    .map((c, i) => [c, i])
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
    .map(([c]) => c);
/** The clip to play: the chosen one if the model has it, else idle, else the
    first. */
export const pickClip = (clips, chosen) =>
  clips.includes(chosen)
    ? chosen
    : clips.find((c) => clipLabel(c) === 'Idle') || clips[0];

/** Hover buttons on a 3D model: Rig (until it has a skeleton), Animate,
    and Edit, its 3D editor (`onEdit`, where it can be edited). (Not
    .lv-post: that's a social post, which fills its tile.) */
export function PostButtons({ asset, onRig, onAnimate, onEdit, onTools }) {
  const glb = useGlbInfo(asset);
  if (!glb) return null;
  const hit = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };
  return (
    <>
      <button
        type="button"
        className="icon-btn lv-full lv-upscale"
        aria-label="Animate"
        data-tip="Animate"
        onClick={hit(onAnimate)}
      >
        <Icon name="steps" />
      </button>
      {!glb.rigged && (
        <button
          type="button"
          className="icon-btn lv-full lv-upscale lv-post-2"
          aria-label="Rig"
          data-tip="Rig"
          onClick={hit(onRig)}
        >
          <Icon name="body" />
        </button>
      )}
      {onEdit && (
        <button
          type="button"
          className="icon-btn lv-full lv-upscale lv-post-3"
          aria-label="Edit in 3D"
          data-tip="Edit in 3D"
          onClick={hit(onEdit)}
        >
          <Icon name="cube" />
        </button>
      )}
      {onTools && (
        <button
          type="button"
          className={'icon-btn lv-full lv-upscale lv-post-3 lv-post-4'}
          aria-label="3D tools"
          aria-haspopup="menu"
          data-tip="3D tools"
          onClick={(e) => {
            e.stopPropagation();
            onTools(e.currentTarget);
          }}
        >
          <Icon name="wand" />
        </button>
      )}
    </>
  );
}

/** The animated dot field for a generating tile. Falls back to the CSS shimmer
    when WebGL isn't available. */
export function GenField({ kind, since, progress, offset = 0 }) {
  const ref = useRef(null);
  const field = useRef(null);
  const start = since ? Date.parse(since) : null;
  useEffect(() => {
    const f = attachField(ref.current, {
      kind,
      since: start,
      progress,
      offset,
    });
    field.current = f;
    if (!f) ref.current.classList.add('off');
    return () => f?.stop();
    // progress is pushed below without restarting the field
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, start, offset]);
  useEffect(() => {
    field.current?.set({ progress });
  }, [progress]);
  return <canvas ref={ref} className="lv-field" aria-hidden="true" />;
}

// How far the busy ring reaches beyond a node, and the node's corner radius.
const RING_MARGIN = 18,
  NODE_RADIUS = 14;
/** Liquid metal flowing around a generating node, with particles. */
export function BusyRing({ kind, since }) {
  const ref = useRef(null);
  const start = since ? Date.parse(since) : null;
  useEffect(() => {
    const f = attachField(ref.current, {
      kind: 'ring',
      tint: kind,
      since: start,
      margin: RING_MARGIN,
      radius: NODE_RADIUS,
    });
    // Without WebGL the CSS border glow shows instead.
    if (!f) ref.current.classList.add('off');
    return () => f?.stop();
  }, [kind, start]);
  return <canvas ref={ref} className="lv-ring" aria-hidden="true" />;
}

/** The current time, refreshed every `ms` while mounted. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
/** 75 → "1:15". */
export const clock = (secs) => {
  const s = Math.max(0, Math.round(secs));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
/** Live time since `since`, as m:ss. */
export function Elapsed({ since }) {
  const now = useNow(1000);
  if (!since) return null;
  return (
    <span className="lv-time">{clock((now - Date.parse(since)) / 1000)}</span>
  );
}
// What a run usually takes, shown under the timer.
export const TYPICAL = {
  image: 'Usually under a minute',
  video: 'Usually 1–3 minutes',
  '3d': 'Usually 1–2 minutes',
  code: 'Usually 1–3 minutes',
  audio: 'Usually under a minute',
};
/** How long a finished job took, from submission to its saved output. */
export function took(job, asset) {
  if (!job?.created_at) return null;
  const end =
    asset?.created_at || (job.status === 'completed' && job.updated_at);
  return end ? (Date.parse(end) - Date.parse(job.created_at)) / 1000 : null;
}
const kTokens = (n) =>
  n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : String(n);
/** Provider usage as shown in the inspector, or null when unknown. */
export function costOf(usage) {
  if (!usage) return null;
  if (usage.credits != null)
    // (Some providers count in credits of their own.)
    return {
      main: `${Number(usage.credits).toLocaleString()} provider credits`,
    };
  if (usage.seconds != null && usage.usd != null)
    return {
      main: '$' + usage.usd.toFixed(2),
      sub: `${usage.seconds} s of video`,
    };
  if (usage.input_tokens == null)
    return usage.usd != null ? { main: '$' + usage.usd.toFixed(2) } : null;
  return {
    main:
      usage.usd != null
        ? usage.usd < 0.01
          ? '< $0.01'
          : '$' + usage.usd.toFixed(2)
        : `${kTokens(usage.input_tokens + usage.output_tokens)} tokens`,
    sub: `${kTokens(usage.input_tokens)} in · ${kTokens(usage.output_tokens)} out`,
  };
}
/** `n` cents in dollars, or a dash while it isn't known. */
export const fmtCost = (n) => (n == null ? '—' : money(n));
/** A price that can be a range: a code run's least and most, "$0.04–$0.50"
    (creditRange), kept on one line; one price when they're the same. */
export const fmtRange = (min, max) =>
  min != null && min < max
    ? `${fmtCost(min)}\u2060–\u2060${fmtCost(max)}`
    : fmtCost(max);
/** What a finished run cost: what its provider's price list makes of it (a
    page's price is worked out from the tokens it used), with its usage
    under it; or what the provider said, when Fil has no price for it. */
export function spentOf(job) {
  const usage = costOf(job?.usage);
  if (!['completed', 'failed'].includes(job?.status) || !(job.credits > 0))
    return usage;
  return { main: fmtCost(job.credits), sub: usage?.sub };
}

/** True for an output created moments ago, so it can reveal itself once. */
export function useFresh(asset) {
  const [fresh] = useState(
    () =>
      !!asset?.created_at && Date.now() - Date.parse(asset.created_at) < 12000,
  );
  return fresh;
}

/** Hover button on a preview that opens the full-size viewer (`label` says
    what it opens on, "View full size" unless told). */
export function FullButton({ onClick, label = 'View full size' }) {
  return (
    <button
      type="button"
      className="icon-btn lv-full"
      aria-label={label}
      data-tip={label}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Icon name="expand" />
    </button>
  );
}

/** Full-screen view of an image, video, model or page. With `items` (a run's
    variations, a node's gallery or every file on a canvas) a strip along the
    bottom switches between them, as do the left and right arrow keys. Esc or a click outside closes.
    `tabs(current)` puts the View and Edit tabs in its bar (FullView). */
/** What an edit asked for, shown with its result: the marked copy of its
    zones, numbered as in the editor, each change with where it is, then
    anything for the whole image. Nothing when there's nothing to show. */
export function AskedFor({ prompt, marked }) {
  const { changes, rest } = askedOf(prompt);
  if (!marked && !changes.length && !rest) return null;
  return (
    <div className="lv-asked">
      {(marked?.thumb || marked?.url) && (
        <img
          className="lv-asked-img"
          src={marked.thumb || marked.url}
          alt="The areas marked for this edit, numbered"
        />
      )}
      {changes.length > 0 && (
        <ol className="lv-asked-list">
          {changes.map((c) => (
            <li key={c.n}>
              <span className="lv-ed-num">{c.n}</span>
              <span>
                <span className="lv-ed-where">{c.where}</span> {c.note}
              </span>
            </li>
          ))}
        </ol>
      )}
      {rest && <p className="lv-asked-rest">{rest}</p>}
    </div>
  );
}

// The media the full view can show only one of, in the canvas's order.
const MEDIA = ['image', 'video', '3d', 'code', 'audio', 'pdf', 'file'];
export const MEDIA_PLURAL = {
  image: 'Images',
  video: 'Videos',
  '3d': '3D',
  code: 'Code',
  audio: 'Audio',
  pdf: 'PDFs',
  file: 'Files',
};

/** A file's small picture, or nothing: an image's small version, a video's
    poster and a page's picture (pageThumbs.js) once they're drawn, an SVG's
    own drawing, a model's, a PDF's or a Drive file's. Words, data and sounds
    have none. */
const picOf = (a) =>
  a.kind === 'image'
    ? a.thumb || a.url
    : a.kind === 'video'
      ? a.thumb
      : a.kind === 'code'
        ? isSvgAsset(a)
          ? a.thumb || a.url
          : !isProseAsset(a) &&
            !isDataAsset(a) &&
            !isPlanAsset(a) &&
            !isPostAsset(a) &&
            a.thumb
        : ['3d', 'pdf', 'file'].includes(a.kind) &&
          (previews.get(a.id) || a.thumb);

/** A thumbnail in the full view's strip, loaded once it nears view: a
    canvas's strip can hold hundreds. */
/** A file in the strip. A library can hold thousands, and only the two a step
    moves between draw again. */
const StripFile = memo(function StripFile({ asset, on, label, apart, onPick }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={on}
      aria-label={label}
      className={
        'lv-strip-t' + (on ? ' on' : '') + (apart ? ' lv-strip-new' : '')
      }
      onClick={() => onPick(asset)}
    >
      <StripThumb asset={asset} />
    </button>
  );
});

function StripThumb({ asset: a }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      (es) => es.some((e) => e.isIntersecting) && setNear(true),
      { root: el.closest('.lv-strip'), rootMargin: '0px 600px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const pic = picOf(a);
  return (
    <span ref={ref} className="lv-strip-in">
      {near && pic ? (
        <img src={pic} alt="" draggable="false" decoding="async" />
      ) : near && a.kind === 'video' && a.url ? (
        <video src={a.small || a.url} muted preload="metadata" />
      ) : near && isLottieAsset(a) ? (
        // A Lottie animation: itself, small (LottieView.jsx).
        <span className="lv-strip-lottie">
          <LottieView asset={a} />
        </span>
      ) : near && isRiveAsset(a) ? (
        <span className="lv-strip-rive">
          <RiveView asset={a} />
        </span>
      ) : near && a.kind === 'code' && a.url ? (
        // Words, a site's data or a page not drawn yet: the file as its
        // tile shows it, laid out four times larger and scaled down, so it
        // reads as a little page rather than a few big words.
        <span className="lv-strip-mini">
          <Media asset={a} still />
        </span>
      ) : (
        <Icon
          name={
            isLottieAsset(a)
              ? 'spline'
              : isRiveAsset(a)
                ? 'shapes'
                : KICON[a.kind] || 'image'
          }
        />
      )}
    </span>
  );
}

/** A file in a small square tile (the canvas's Assets), with what it is on
    a badge, so a video, a page or a sound never passes for a picture: its
    picture (picOf), else a video's frame just past the start, a sound's
    waveform, or words, data and a page not drawn yet as a little page.
    One whose picture doesn't load shows the next best, down to its kind's
    icon. Loads once it nears view in `root` (a selector for the list that
    scrolls). */
export function AssetThumb({ asset: a, root }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  // Links that didn't load.
  const [failed, setFailed] = useState(() => new Set());
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === 'undefined') return setNear(true);
    const io = new IntersectionObserver(
      (es) => es.some((e) => e.isIntersecting) && setNear(true),
      { root: root ? el.closest(root) : null, rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near, root]);
  const fail = (url) => () => setFailed((s) => new Set(s).add(url));
  // An image's small version, then the original.
  const pic = [picOf(a), a.kind === 'image' && a.url].find(
    (x) => x && !failed.has(x),
  );
  // A page whose picture didn't load shows the page itself.
  const page = useMemo(
    () => (a.thumb && failed.has(a.thumb) ? { ...a, thumb: null } : a),
    [a, failed],
  );
  const timed = (a.kind === 'video' || a.kind === 'audio') && a.duration_ms;
  let body = null;
  if (near)
    body = pic ? (
      <img
        src={pic}
        alt=""
        draggable="false"
        decoding="async"
        onError={fail(pic)}
      />
    ) : a.kind === 'video' && a.url && !failed.has(a.url) ? (
      // A frame just past the start, as its poster is drawn.
      <video
        src={(a.small || a.url) + '#t=0.1'}
        muted
        playsInline
        preload="metadata"
        onError={fail(a.url)}
      />
    ) : a.kind === 'audio' && a.url ? (
      <AudioCard asset={a} />
    ) : a.kind === 'code' && a.url ? (
      <span className="lv-strip-mini">
        <Media asset={page} still />
      </span>
    ) : null;
  return (
    <span
      ref={ref}
      className={'lv-at' + (body ? '' : ' lv-at-none')}
      style={{ '--k': KCOL[a.kind] }}
    >
      {body || <Icon name={KICON[a.kind] || 'image'} />}
      {a.kind !== 'image' && (
        <span className="lv-at-k">
          <Icon name={a.kind === 'video' ? 'play' : KICON[a.kind] || 'file'} />
          {timed ? clockOf(a.duration_ms / 1000) : KLABEL[a.kind] || 'File'}
        </span>
      )}
    </span>
  );
}

/** Whether a file is edited as text in the full view, as in Pages: a
    Markdown file a Code node wrote (a skill, an article) or its plain text. */
export const writable = (a) => !!a?.url && isProseAsset(a);
/** Where in its text plain text was double-clicked: the offset in the one
    run of text it's drawn as (TextFile, a text document's preview), or
    null. */
export function plainOffset(e) {
  const r = document.caretRangeFromPoint?.(e.clientX, e.clientY);
  return r?.startContainer.nodeType === 3 &&
    e.currentTarget.contains(r.startContainer)
    ? r.startOffset
    : null;
}

/** The full view of a file, stepping through `items`. When they hold more
    than one medium, a filter shows one of them. `groupOf(file)` keys the
    files that belong together (a node's runs), set apart in the strip.
    `asked(file)` gives what an edit asked for ({ prompt, marked }), shown
    beside its result, and `noteOf(file)` the note on its node, shown under
    its facts. With `write(file, text, note)`, which saves a new version of
    it ({ asset }), Markdown and plain text are edited where they read
    (DocEditor.jsx), from Edit in `tabs` (its third argument says whether
    it's on, and starts and stops it) or a double-click, with an inspector
    beside them (TextInspector.jsx) as in Craft or Notion; `askText(file,
    text, mode, instruction)` lets Claude rewrite or add to them there, and
    `writeNow` opens straight on Edit (the caret where it says, DocEditor's
    `at`, when it isn't just true). A document node's text shows as a
    file with `doc` ({ node, version, text }): it's saved back to the node
    against that version (`write`'s fourth argument, the editor's { text,
    version }, or null to keep it over another tab's), and holds what a document
    does. `details(file)` draws a file's details (FileDetails.jsx) in a panel
    beside it, shown or hidden from the bar (remembered); `tabs` is told whether
    it shows (its fourth argument), and Download leaves the bar for it. */
const NO_FEEDS = [];
const INSPECTOR_KEY = 'fil.textInspector';
const DETAILS_KEY = 'fil.fileDetails';
const shownUnlessOff = (key) => {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
};
const inspectorOn = () => shownUnlessOff(INSPECTOR_KEY);
export function Lightbox({
  asset,
  route,
  items,
  onClose,
  tabs,
  asked,
  noteOf,
  groupOf,
  findPage,
  onDesign,
  write,
  askText,
  writeNow = false,
  onShown,
  closeAsk = 0,
  pictures,
  details,
}) {
  const all = items?.length > 1 ? items : null;
  const kinds = useMemo(
    () => (all ? MEDIA.filter((k) => all.some((a) => a.kind === k)) : []),
    [all],
  );
  const [only, setOnly] = useState(null);
  const kind = kinds.length > 1 && kinds.includes(only) ? only : null;
  const list = useMemo(
    () => (all && kind ? all.filter((a) => a.kind === kind) : all),
    [all, kind],
  );
  // The file shown, as its node shows it now: a page opened a moment ago
  // follows its new versions (its data saved, Design's saves), and shows
  // its site's data as it is on the canvas. An earlier version picked to
  // look at stays put (`follow` off).
  const sync = useContext(SiteSync);
  // Where nothing syncs it (the Library), it's as it is in the files stepped
  // through, so a rename shows on one stepped to.
  const newest = (a) =>
    !a
      ? a
      : sync
        ? sync.newest(a) || a
        : items?.find((x) => x.id === a.id) || a;
  const newestRef = useRef(newest);
  newestRef.current = newest;
  const [picked, setPicked] = useState({ a: asset, follow: true });
  useEffect(() => setPicked({ a: asset, follow: true }), [asset]);
  // Followed from the newest version seen (`at`), not the file it opened
  // on: a node keeps only its last runs, and one gone from them is no
  // longer found, so following from it would show it again.
  const cur = picked.follow ? newest(picked.at || picked.a) : picked.a;
  useEffect(() => {
    if (picked.follow && cur.id !== (picked.at || picked.a).id)
      setPicked((p) => (p.a === picked.a && p.follow ? { ...p, at: cur } : p));
  }, [cur, picked]);
  const feeds = (sync && cur.kind === 'code' && sync.feedsOf(cur)) || NO_FEEDS;
  const plain = useInStep(feeds);
  // An earlier version of a calendar, board or Slides looked at reads
  // only, as Figma's do, until it's restored: a change to it would follow
  // on from neither it nor the version its node shows.
  const plans = useContext(PlanBridge);
  const looking = useMemo(() => plans && { ...plans, save: null }, [plans]);
  /** Shows `a` (another file, or a version of this one to look at), or
      what `a(shown)` gives. */
  const setCur = useCallback(
    (a) =>
      setPicked((p) => {
        const near = newestRef.current;
        const next =
          typeof a === 'function' ? a(p.follow ? near(p.at || p.a) : p.a) : a;
        return { a: next, follow: near(next)?.id === next?.id };
      }),
    [],
  );
  /** Shows only `k` (null for everything), moving to the next file of it
      when the one shown is another medium. */
  const show = (k) => {
    setOnly(k);
    if (!k || cur.kind === k) return;
    const i = Math.max(
      0,
      all.findIndex((a) => a.id === cur.id),
    );
    const next = [...all.slice(i), ...all.slice(0, i)].find(
      (a) => a.kind === k,
    );
    if (next) setCur(next);
  };
  // A rigged model's motions, to preview one at a time (idle first).
  const glb = useGlbInfo(cur?.kind === '3d' ? cur : null);
  const clips = glb?.clips || [];
  const [chosen, setChosen] = useState(null);
  useEffect(() => setChosen(null), [cur?.id]);
  const clip = clips.length ? pickClip(clips, chosen) : null;
  // Where the file shown is in the strip, or -1 when it isn't there (a
  // version just saved in Design).
  const at = list ? list.findIndex((a) => a.id === cur.id) : -1;
  const steps = !!list && (list.length > 1 || at < 0);
  // Steps from the latest position, so quick key repeats never skip or stall.
  const go = useCallback(
    (step) =>
      list?.length &&
      setCur((c) => {
        const i = list.findIndex((a) => a.id === c.id);
        if (i < 0) return list[step > 0 ? 0 : list.length - 1];
        return list[(i + step + list.length) % list.length];
      }),
    [list],
  );
  // The file being edited as text: { asset, text, at } (the caret where it
  // was double-clicked, and how far down it was).
  const { toast } = useUI();
  const [writing, setWriting] = useState(null);
  const editor = useRef(null);
  const canWrite = !!write && writable(cur);
  // The inspector beside it, how its page reads, what the selection has
  // and the text as it's typed.
  const side = useRef(null);
  const [insp, setInsp] = useState(inspectorOn);
  const [page, setPageState] = useState(readPage);
  const setPage = (p) => {
    setPageState(p);
    savePage(p);
  };
  const [docState, setDocState] = useState({});
  const [liveText, setLiveText] = useState(null);
  // The picker a picture's Replace (or Insert a picture) opened: { rect, mode }.
  const [picking, setPicking] = useState(null);
  useEffect(() => {
    if (!writing) setPicking(null);
  }, [writing]);
  /** A picture picked in `pictures`' picker (`src`, a library file `a` or a
      preset `x`) put in the text: in place of the one picked, or new. */
  const pickPicture = (src, a, x) => {
    const mode = picking?.mode;
    setPicking(null);
    const name = a
      ? String(a.name || '').replace(/\.[a-z0-9]+$/i, '')
      : x?.title || '';
    const url = a ? a.url || a.thumb : src;
    editor.current?.cmd.picture(
      mode === 'replace' && docState.pic?.alt
        ? { src, url }
        : { src, url, alt: name },
    );
  };
  const fileText = useFileText(canWrite ? cur : {});
  const showInsp = (canWrite || !!writing) && insp;
  const curRef = useRef(cur);
  curRef.current = cur;
  /** Edits the file shown, once its text is read (its view has it). */
  const startWriting = async (at) => {
    if (!canWrite || writing) return;
    const a = cur;
    let text;
    try {
      text = await pageText(a);
    } catch {
      return toast('This file couldn’t be read. Try again.', { bad: true });
    }
    // Not from a place clicked: where it was left, the caret at the start
    // of the block at the top there (or of its line, in plain text).
    const spot = !at && spotsOfDocs.get(docKey(a));
    if (spot?.ratio)
      at = isTextAsset(a)
        ? {
            offset:
              text.lastIndexOf('\n', Math.round(spot.ratio * text.length)) + 1,
            spot: true,
          }
        : { point: pointOf(spot), spot: true };
    setLiveText(null);
    setDocState({});
    setWriting({ asset: a, text, at });
  };
  /** Saves the text being edited and stops: whether it did (not over a
      conflict, or a save that failed). */
  const stopWriting = () =>
    writing
      ? (editor.current?.finish() ?? Promise.resolve(true))
      : Promise.resolve(true);
  // View's copy of the version just saved, let go when replaced or closed.
  const savedUrl = useRef(null);
  useEffect(
    () => () => savedUrl.current && URL.revokeObjectURL(savedUrl.current),
    [],
  );
  /** `text` saved as a new version of file `a` (a document against `base`),
      shown at once: its new asset, or null when it wasn't saved. */
  const saveText = async (a, text, note, base) => {
    const out = await write(a, text, note, base);
    if (!out?.asset) return null;
    keepText(out.asset.id, text);
    if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    const url = (savedUrl.current = URL.createObjectURL(
      new Blob([text], { type: 'text/plain' }),
    ));
    // Unless another file was picked meanwhile.
    setPicked((p) =>
      p.a.id === a.id || newestRef.current(p.at || p.a)?.id === a.id
        ? { a: { ...out.asset, url }, follow: true }
        : p,
    );
    return out.asset;
  };
  const saveWriting = async (text, base) =>
    !!(await saveText(writing.asset, text, undefined, base));
  // Opened on Edit: editing once it's shown.
  useEffect(() => {
    if (writeNow) startWriting(writeNow === true ? undefined : writeNow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** Claude rewrites the file shown or adds to it, as `instruction` asks;
      what's being edited is saved first. Its { summary }, or null. */
  const askClaude = async (mode, instruction) => {
    if (writing && !(await stopWriting())) return null;
    const a = curRef.current;
    const before = await pageText(a);
    const out = await askText(a, before, mode, instruction);
    if (out.text === before) {
      toast(`Claude left ${a.name} as it was.`, { quiet: true });
      return { summary: 'nothing changed' };
    }
    if (!(await saveText(a, out.text, out.summary || 'Changed by Claude')))
      throw new Error('It couldn’t be saved. Try again.');
    return out;
  };
  /** Heading `i` of the outline, scrolled to (and the caret put at its
      start while it's edited). */
  const goHeading = (i) => {
    const text = writing
      ? document.querySelector('.lv-mded-full .lv-mded-in')
      : document.querySelector('.lv-lb-media .lv-md-file .md');
    const h = text?.querySelectorAll('h1,h2,h3')[i];
    const scroller = text?.closest('.lv-md-file');
    if (!h || !scroller) return;
    scroller.scrollTo({
      top: Math.max(0, h.offsetTop - 24),
      behavior: 'smooth',
    });
    if (writing) {
      document.getSelection()?.collapse(h, 0);
      editor.current?.cmd.focus();
    }
  };
  const toggleInsp = () => {
    setInsp(!insp);
    try {
      localStorage.setItem(INSPECTOR_KEY, insp ? 'off' : 'on');
    } catch {
      // For this visit only.
    }
  };
  const writer =
    canWrite || writing
      ? { on: !!writing, start: () => startWriting(), stop: stopWriting }
      : null;
  // The file's details beside it, but for text being written (the
  // inspector's there), unless they're hidden.
  const [detailsOn, setDetailsOn] = useState(() => shownUnlessOff(DETAILS_KEY));
  const panel = details && !canWrite && !writing ? details(cur) : null;
  const detailed = !!panel && detailsOn;
  const toggleDetails = () => {
    setDetailsOn(!detailsOn);
    try {
      localStorage.setItem(DETAILS_KEY, detailsOn ? 'off' : 'on');
    } catch {
      // For this visit only.
    }
  };
  // Closing while editing saves first, and stays when it can't.
  const close = async () => {
    if (writing && !(await stopWriting())) return;
    onClose();
  };
  // Where each document was left (docSpot.js), by its node when it has one
  // (so its new versions open there too): kept as it's scrolled, read or
  // edited, and gone back to as it opens, unless it opens on a place
  // double-clicked.
  const docKey = (a) => (a ? a.doc?.node || groupOf?.(a) || a.id : null);
  const media = useRef(null),
    restoredAt = useRef(0);
  const tellDoc = (el) => {
    spotIn(el);
  };
  const reviewRef = useRef(null);
  reviewRef.current = null;
  useEffect(() => {
    const box = media.current,
      key = docKey(cur);
    if (!box || !key) return;
    let t = 0,
      told = 0,
      el = null;
    const keep = () => {
      clearTimeout(t);
      t = 0;
      if (el?.isConnected) spotsOfDocs.set(key, spotIn(el));
    };
    const scrolled = (e) => {
      // Not the scrolls that put it back.
      if (
        !e.target.matches?.(DOC_SCROLLERS) ||
        performance.now() - restoredAt.current < 150
      )
        return;
      el = e.target;
      clearTimeout(t);
      t = setTimeout(keep, 250);
      told ||= setTimeout(() => {
        told = 0;
        if (el?.isConnected) tellDoc(el);
      }, 100);
    };
    box.addEventListener('scroll', scrolled, true);
    return () => {
      box.removeEventListener('scroll', scrolled, true);
      clearTimeout(told);
      if (t) keep();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id]);
  useEffect(() => {
    const box = media.current,
      spot = spotsOfDocs.get(docKey(cur));
    if (!box || !spot?.ratio || (writing?.at && !writing.at.spot)) return;
    // Once its words or pages are there, and again as they settle
    // (pictures, a PDF's pages), until it's scrolled by hand.
    let raf = 0,
      stopped = false;
    const timers = [];
    const stop = () => (stopped = true);
    const put = () => {
      const el = box.querySelector(DOC_SCROLLERS);
      if (
        stopped ||
        !el ||
        el.querySelector(':scope > .lv-ph') ||
        el.scrollHeight <= el.clientHeight
      )
        return false;
      restoredAt.current = performance.now();
      goToSpot(el, spot);
      tellDoc(el);
      return true;
    };
    const t0 = performance.now();
    const wait = () => {
      if (put())
        for (const ms of [200, 600, 1200]) timers.push(setTimeout(put, ms));
      else if (!stopped && performance.now() - t0 < 4000)
        raf = requestAnimationFrame(wait);
    };
    raf = requestAnimationFrame(wait);
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
      box.addEventListener(type, stop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
        box.removeEventListener(type, stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id, !!writing]);
  // The file shown, told as it changes; closed as by its ✕ each time
  // `closeAsk` changes.
  useEffect(() => {
    onShown?.(cur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id]);
  const closeAsked = useRef(closeAsk);
  useEffect(() => {
    if (closeAsk === closeAsked.current) return;
    closeAsked.current = closeAsk;
    close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeAsk]);
  useEffect(() => {
    const key = (e) => {
      // Editing: the keys are the text's (Escape saves it, from the
      // inspector too).
      if (writing) {
        if (e.key === 'Escape' && side.current?.contains(e.target))
          stopWriting();
        return;
      }
      // A popover over the file (a colour's, a font's, an editor's floating
      // bar's) closes on its own Esc, before the full view; one that has
      // closed already marked the key as taken.
      if (
        e.key === 'Escape' &&
        (e.defaultPrevented || document.querySelector('.fz-pop'))
      )
        return;
      // A field's keys are its own; Escape leaves it.
      const field = e.target.closest?.(
        'input,textarea,[contenteditable="true"]',
      );
      if (field) {
        if (e.key === 'Escape') {
          field.blur();
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      const r = reviewRef.current;
      if (e.key === 'Escape') {
        if (r?.busy || r?.picked) r.cancel();
        else onClose();
      } else if (steps && e.key === 'ArrowLeft') go(-1);
      else if (steps && e.key === 'ArrowRight') go(1);
      else if (
        r &&
        (e.key === 'c' || e.key === 'C') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      )
        r.pin();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, steps, go, writing]);
  // The strip keeps the file shown in view: at once on opening, gliding
  // after that.
  const strip = useRef(null);
  const glide = useRef(false);
  useEffect(() => {
    strip.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: glide.current ? 'smooth' : 'instant',
    });
    glide.current = true;
  }, [cur.id, kind]);
  // Warm the neighbours so stepping through feels instant.
  useEffect(() => {
    if (!steps || at < 0) return;
    for (const step of [-1, 1]) {
      const a = list[(at + step + list.length) % list.length];
      if (a.kind === 'image' && a.url) viewUrl(a);
    }
  }, [list, at, steps]);
  // A click beside the text being edited saves it, rather than closing.
  const outside = (e) =>
    e.target === e.currentTarget && (writing ? stopWriting() : onClose());
  const ask = asked?.(cur);
  // Its node's note ("Tripo3D · Reconstruction brief"), less the counts the
  // facts above it give.
  const note = noteBesides(noteOf?.(cur));
  return (
    <div
      className="scrim on lv-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={cur.name}
      onPointerDown={outside}
    >
      <div className="lv-lb-bar">
        <span className="lv-lb-title">
          <b className="lv-ellipsis">{cur.prompt || cur.name}</b>
          <small>
            {cur.doc ? 'Document' : modelName(cur)} ·{' '}
            {cur.kind === '3d' && `${KLABEL['3d']} · `}
            <FileFacts asset={cur} model={glb} />
            {/* A document longer than Fil edits (longDocs.js): read only. */}
            {cur.doc?.tooLong && (
              <>
                {' · '}
                <span className="lv-fact">Too long to edit in Fil</span>
              </>
            )}
            {at >= 0 && list.length > 1 && (
              <>
                {' · '}
                <span className="lv-fact">
                  {at + 1} of {list.length}
                </span>
              </>
            )}
          </small>
          {note && (
            <small className="lv-ellipsis" title={note}>
              {note}
            </small>
          )}
        </span>
        {tabs?.(cur, setCur, writer, detailed)}
        {(canWrite || writing) && (
          <button
            type="button"
            className={'icon-btn lv-ti-toggle' + (insp ? ' on' : '')}
            aria-label={insp ? 'Hide the inspector' : 'Show the inspector'}
            aria-pressed={insp && true}
            data-tip={insp ? 'Hide the inspector' : 'Show the inspector'}
            onMouseDown={(e) => writing && e.preventDefault()}
            onClick={() => toggleInsp()}
          >
            <Icon name="panel-r" />
          </button>
        )}
        {panel && (
          <button
            type="button"
            className={'icon-btn lv-ti-toggle' + (detailsOn ? ' on' : '')}
            aria-label={detailsOn ? 'Hide details' : 'Show details'}
            aria-pressed={detailsOn}
            data-tip={detailsOn ? 'Hide details' : 'Show details'}
            onClick={toggleDetails}
          >
            <Icon name="panel-r" />
          </button>
        )}
        {cur.url && !detailed && (
          <a
            className="btn btn-sm"
            href={downloadHref(cur)}
            onClick={downloadClick(cur)}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="download" />
            Download
          </a>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label="Close full view"
          data-tip="Close"
          data-key="esc"
          onClick={close}
        >
          <Icon name="x" />
        </button>
      </div>
      <div className="lv-lb-body" onPointerDown={outside}>
        <div
          ref={media}
          className={
            'lv-lb-media' +
            (cur.kind === '3d' ? ' obj' : '') +
            (cur.kind === 'code' || drivePicture(cur) === 'page'
              ? ' page'
              : '') +
            // How a page of words reads here (the inspector's Page).
            (canWrite || writing ? pageClass(page) : '')
          }
          onPointerDown={outside}
          // Double-clicking Markdown or plain text edits it there.
          onDoubleClick={
            canWrite && !writing
              ? (e) => {
                  const page = e.target.closest('.lv-md-file');
                  if (!page || e.target.closest('a,button,input')) return;
                  startWriting({
                    x: e.clientX,
                    y: e.clientY,
                    scroll: page.scrollTop,
                    top: page.getBoundingClientRect().top,
                    offset: isTextAsset(cur)
                      ? plainOffset({
                          clientX: e.clientX,
                          clientY: e.clientY,
                          currentTarget: page,
                        })
                      : null,
                    pic: docPic({ target: e.target, currentTarget: page }),
                  });
                }
              : undefined
          }
        >
          {writing ? (
            <DocEditor
              key={writing.asset.id}
              handle={editor}
              className="lv-mded-full"
              // As View reads it (MarkdownFile, TextFile).
              page={
                'lv-md-file' +
                (isArticleAsset(writing.asset) ? ' lv-article' : '') +
                (isTextAsset(writing.asset) ? ' lv-text-file' : '')
              }
              text={writing.text}
              // A document's, so an edit made meanwhile is never lost.
              version={writing.asset.doc?.version ?? null}
              at={writing.at}
              // A document's limit (longDocs.js), or a file's.
              max={writing.asset.doc ? DOC_BYTES : FILE_BYTES}
              plain={isTextAsset(writing.asset)}
              // Its library pictures, as View shows them.
              workspace={writing.asset.workspace_id}
              save={saveWriting}
              onDone={() => setWriting(null)}
              // As in Notion: a toolbar over what's selected, "/" and a
              // handle by each block, with the inspector beside it.
              bar={false}
              handles
              side={side}
              onState={setDocState}
              onChange={setLiveText}
            />
          ) : (
            <PlanBridge.Provider
              value={!picked.follow && isPlanAsset(cur) ? looking : plans}
            >
              <Media
                // A post or a calendar being edited stays as it is through
                // its new versions (its editor's place and what's typed).
                key={
                  (isPostAsset(cur) || isPlanAsset(cur)) && picked.follow
                    ? 'file:' + picked.a.id
                    : cur.id
                }
                asset={cur}
                controls
                interactive
                zoomable
                full
                clip={clip}
                inStep={feeds.length ? plain : undefined}
                // The page of an app it opened on; another file starts at its own.
                route={
                  route && (cur.id === asset.id || newest(asset)?.id === cur.id)
                    ? route
                    : undefined
                }
                // A link that leads nowhere is fixed in Design.
                onFix={onDesign ? () => onDesign(cur) : undefined}
                // A link to another page of the site shows that page.
                onPage={(href) => {
                  const next = findPage?.(href, cur);
                  if (next) setCur(next);
                  return !!next;
                }}
              />
            </PlanBridge.Provider>
          )}
          {steps && !writing && (
            <>
              <button
                type="button"
                className="icon-btn lv-lb-nav prev"
                aria-label="Previous"
                data-tip="Previous"
                data-key="←"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => go(-1)}
              >
                <Icon name="arrow-l" />
              </button>
              <button
                type="button"
                className="icon-btn lv-lb-nav next"
                aria-label="Next"
                data-tip="Next"
                data-key="→"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => go(1)}
              >
                <Icon name="arrow-r" />
              </button>
            </>
          )}
        </div>
        {showInsp && (
          <aside className="lv-lb-side lv-ti" ref={side} aria-label="Inspector">
            <TextInspector
              text={writing ? (liveText ?? writing.text) : fileText}
              plain={isTextAsset(writing?.asset || cur)}
              editing={!!writing}
              state={docState}
              cmd={() => editor.current}
              page={page}
              setPage={setPage}
              onGo={goHeading}
              onAsk={askText ? askClaude : null}
              onEdit={() => startWriting()}
              onPicture={
                pictures && writing && !isTextAsset(writing.asset)
                  ? (r, mode) => {
                      // Beside the inspector, level with what opened it.
                      const x =
                        (side.current?.getBoundingClientRect().left ??
                          r.right) - 12;
                      setPicking({
                        rect: {
                          left: x,
                          right: x,
                          top: r.top - 8,
                          bottom: r.top - 8,
                        },
                        mode,
                      });
                    }
                  : null
              }
              name={cur.name}
            />
          </aside>
        )}
        {picking &&
          pictures &&
          createPortal(
            // Part of the text being edited (DocEditor's data-mded-pop), over the full view.
            // Pressing it keeps the text focused, but in its search field.
            <div
              className="lv-lb-pick"
              data-mded-pop=""
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => {
                e.stopPropagation();
                if (!e.target.closest('input')) e.preventDefault();
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {pictures({
                label: cur.name,
                rect: picking.rect,
                align: 'right',
                onPick: pickPicture,
                onClose: () => setPicking(null),
              })}
            </div>,
            document.body,
          )}
        {detailed && (
          <aside className="lv-lb-side insp lv-lb-details" aria-label="Details">
            {panel}
          </aside>
        )}
        {ask && (
          <aside className="lv-lb-side" aria-label="Asked for">
            <section className="ps">
              <div className="ps-h">Asked for</div>
              <AskedFor {...ask} />
            </section>
          </aside>
        )}
        {clips.length > 0 && (
          // The prototype rig studio's motion list.
          <aside className="lv-lb-side" aria-label="Motions">
            <section className="ps">
              <div className="ps-h">
                Animations
                <span>
                  {clips.length} clip{clips.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="clips">
                {clips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={'clip' + (c === clip ? ' on' : '')}
                    aria-pressed={c === clip}
                    onClick={() => setChosen(c)}
                  >
                    <span className="clip-ic">
                      <Icon name={clipIcon(c)} />
                    </span>
                    <span className="clip-t">
                      <b>{clipLabel(c)}</b>
                      <small>
                        {clipCat(c)}
                        {glb.durations?.[c]
                          ? ` · ${glb.durations[c].toFixed(1)} s`
                          : ''}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        )}
      </div>
      {list && (
        <div className="lv-lb-foot">
          {kinds.length > 1 && (
            <div className="seg lv-lb-kinds" role="group" aria-label="Show">
              {[null, ...kinds].map((k) => (
                <button
                  key={k || 'all'}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => show(k)}
                >
                  {k && <Icon name={KICON[k]} style={{ color: KCOL[k] }} />}
                  {k ? MEDIA_PLURAL[k] : 'All'}
                  <span className="lv-lb-n">
                    {k ? all.filter((a) => a.kind === k).length : all.length}
                  </span>
                </button>
              ))}
            </div>
          )}
          <div
            ref={strip}
            className="lv-strip"
            role="listbox"
            aria-label={groupOf ? 'Files' : 'Variations'}
          >
            {list.map((a, i) => (
              <StripFile
                key={a.id}
                asset={a}
                on={i === at}
                label={
                  groupOf
                    ? `${KLABEL[a.kind] || 'File'} ${i + 1}`
                    : `Variation ${i + 1}`
                }
                // A new node's files start a little apart.
                apart={
                  !!groupOf && i > 0 && groupOf(a) !== groupOf(list[i - 1])
                }
                onPick={setCur}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A finished output tile, styled like the prototype's feed and library
    tiles; `still`, a page shows its picture rather than running. */
export function Tile({
  asset,
  selected,
  onClick,
  ratio,
  hover = true,
  still = false,
}) {
  const obj = asset.kind === '3d';
  const fresh = useFresh(asset);
  // Site data has a button of its own (its collection menu), and a button
  // can't hold another: its tile takes a click anywhere else, and the
  // keyboard's at a button under its picture.
  const data = isDataAsset(asset);
  const Box = data ? 'div' : 'button';
  return (
    <Box
      type={data ? undefined : 'button'}
      className={
        'tile' +
        (obj ? ' obj' : '') +
        (asset.kind === 'video' ? ' lv-vid' : '') +
        (asset.kind === 'audio' ? ' lv-aud' : '') +
        (selected ? ' sel' : '') +
        (fresh ? ' lv-reveal' : '')
      }
      style={
        ratio || asset.kind === 'code' || asset.kind === 'audio'
          ? { aspectRatio: ratio || ratioOf(asset.kind) }
          : undefined
      }
      onClick={onClick}
    >
      {data && (
        <button
          type="button"
          className="lv-tile-open"
          aria-label={asset.name}
        />
      )}
      <Media asset={asset} still={still && asset.kind === 'code' && !data} />
      {asset.kind === 'video' && (
        <span className="badge">
          <Icon name="play" />
          Video
        </span>
      )}
      <MadeBy asset={asset} />
      {obj && <span className="badge">GLB · {mb(asset.size_bytes)}</span>}
      {asset.kind === 'file' && asset.thumb && (
        <span className="badge lv-file-badge">
          {isLottieAsset(asset) || isRiveAsset(asset)
            ? formatOf(asset)
            : fileKind(asset.name).label}{' '}
          · {mb(asset.size_bytes)}
        </span>
      )}
      {asset.kind === 'code' && (
        <span className="badge">
          {isPlanAsset(asset) || isPostAsset(asset) ? 'JSON' : 'HTML'} ·{' '}
          {mb(asset.size_bytes)}
        </span>
      )}
      {asset.kind === 'audio' && (
        <span className="badge">
          {formatOf(asset)} · {mb(asset.size_bytes)}
        </span>
      )}
      {hover && (asset.prompt || asset.name) && (
        <span className="hov">
          <p>{asset.prompt || asset.name}</p>
        </span>
      )}
    </Box>
  );
}

/** Pending or failed generation shown in place of its output. */
export function JobTile({ job, ratio, children }) {
  const live = ACTIVE.includes(job.status);
  // Why it failed, in plain words (server/runFailures.js).
  const words = live ? null : failureWords(job);
  return (
    <div
      className={'tile gen lv-gen' + (live ? '' : ' lv-failed')}
      style={{ aspectRatio: ratio, '--p': live ? 0.2 : 1 }}
    >
      {live ? (
        <>
          <GenField kind={job.medium} since={job.created_at} />
          <span className="gstat">
            <span className="spin" />
            <span className="gs">{jobLabel(job)}</span>
            <Elapsed since={job.created_at} />
          </span>
          {job.medium === 'code' ? (
            <LivePage
              jobId={job.id}
              workspaceId={job.workspace_id}
              eta={TYPICAL.code}
            />
          ) : (
            <span className="lv-eta">{TYPICAL[job.medium]}</span>
          )}
        </>
      ) : (
        <span className="lv-fail">
          <Icon name="warn" />
          <b>{words?.title || jobLabel(job)}</b>
          {words ? (
            <small>
              {[words.detail, words.said].filter(Boolean).join(' ')}
            </small>
          ) : (
            job.error && <small>{job.error}</small>
          )}
          {children}
        </span>
      )}
    </div>
  );
}

/** Position of an output in its run: output-0, output-1… */
export const outputIndex = (a) => +a.storage_path.split('-').pop() || 0;

/** Groups jobs and library files into the prototype's prompt batches.
    Each file shows once, as it is now, as the Library lists it: files a
    newer version has taken the place of (`older`, olderVersions) are in
    its version history, and a version shows only once it has its file. */
export function buildBatches({ jobs, assets, medium, older }) {
  const byJob = new Map();
  for (const a of assets) {
    if (a.archived || a.kind !== medium || older?.has(a.id)) continue;
    const id = jobOf(a);
    if (!byJob.has(id)) byJob.set(id, []);
    byJob.get(id).push(a);
  }
  const batches = [];
  for (const j of jobs) {
    // A video brought in is paid for as a run, but isn't one to show.
    if (
      j.medium !== medium ||
      j.model === IMPORT_MODEL ||
      j.model === READ_MODEL ||
      j.model === CLIPS_MODEL ||
      j.model === TRANSLATE_MODEL
    )
      continue;
    // Variants in the order they were made.
    const items = (byJob.get(j.id) || []).sort(
      (a, b) => outputIndex(a) - outputIndex(b),
    );
    byJob.delete(j.id);
    if (
      j.status === 'canceled' ||
      (!items.length && (j.status === 'completed' || revisesFile(j)))
    )
      continue;
    batches.push({
      id: j.id,
      model: j.model,
      prompt: j.prompt,
      created_at: j.created_at,
      by: j.created_by,
      job: j.status === 'completed' ? null : j,
      items,
    });
  }
  for (const [id, items] of byJob)
    batches.push({
      id,
      prompt: items[0].prompt || items[0].name,
      model: items[0].model,
      created_at: items[0].created_at,
      by: items[0].created_by,
      uploaded: !items[0].model,
      items,
    });
  return batches.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
