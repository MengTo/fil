import { editGrid, meshControls, drawGrid, asHandles } from '../meshGrid.js';
import { money } from '../../data/money.js';
import { useEffect, useRef, useState } from 'react';
import { Icon, useUI } from '../ui.jsx';
import {
  Section,
  Label,
  Field,
  TextField,
  IconBtn,
  Seg,
  Select,
  Check,
  Popover,
  PaintRow,
  PaintPopover,
  ColorRow,
  colorOf,
  BpDot,
  wholeVar,
} from './designFields.jsx';
import {
  parseLen,
  fmtNum,
  fmtColor,
  parseShadows,
  fmtShadows,
  splitTop,
  parseGradient,
  fmtGradient,
  typedLineHeight,
  BREAKPOINTS,
  parseColor,
} from './cssValues.js';
import { decompose, parseTransform } from './svgGeom.js';
import {
  cropWindow,
  cropsAcross,
  cropsAtAll,
  cropsDown,
  parsePlace,
  placeAt,
  placeValue,
  windowRect,
} from './picturePlace.js';
import {
  SHADERS,
  drawShaderTile,
  formatShader,
  parseShader,
  resolveShader,
  shaderLabel,
} from '../shaders.js';
import {
  drawsClear,
  isClearPicture,
  pictureAlt,
  pictureShape,
  regenModel,
  takesPicture,
  wordsAround,
} from './regen.js';
import { wordsMenu } from './quickWords.js';
import { ROLES, contrastChip, readableColor } from './a11y.js';
import {
  featuresCss,
  featuresText,
  gradientTextStyles,
  hasNumeric,
  numberStyle,
  plainTextStyles,
  trimOf,
  trimStyles,
  withNumberStyle,
  withNumeric,
} from './typeDetails.js';
import { useLastModels, saveLastModels } from '../lastModels.js';
import { MakerMark, modelItems } from '../media.jsx';
import { unstamp } from './designDoc.js';
import { shapesOnly } from './shapesOnly.js';
import { STATES, stateOf, typeOf } from '../designSystem.js';
import { textStyles, styleLabel, useVarDelete } from './assetTools.jsx';
import { PageSettings } from './PageSettings.jsx';
import { overrideBps, overrideMarks, overridesAt } from './bpOverrides.js';
import {
  SYSTEM_FONTS,
  fontCalled,
  fontNamed,
  fontsHref,
} from '../../data/fonts.js';
import { FontOffer, FontPopover } from './FontPicker.jsx';
import { fontHere, useLocalFonts } from '../localFonts.js';
import {
  isWorkspaceFont,
  useWorkspaceFonts,
  workspaceFace,
} from '../workspaceFonts.js';
import {
  MOTION,
  MOTION_KINDS,
  REST,
  STATE,
  EASES,
  parseMotion,
  resolveMotion,
  formatMotion,
  motionLabel,
  motionAttr,
  motionAt,
  parseKeys,
  formatKeys,
  atKeys,
} from '../motion.js';
import {
  ACTIONS,
  ACTION_KINDS,
  BACKDROPS,
  CLICK,
  OVERLAY,
  SPOTS,
  parseClick,
  parseOverlay,
} from '../interactions.js';
import {
  EMBEDS,
  FIELD_KINDS,
  embedAttrs,
  embedInput,
  embedKind,
} from './blocks.js';
import { ICON, iconLabel, iconOf } from './icons.js';
import { IconPicker } from './IconPicker.jsx';
import { BOOLEANS } from './pathBoolean.js';

/* The Design tab's right panel, laid out as Figma's: the layer at the top,
   then Position (alignment, X and Y, rotation), Layout (auto layout, width
   and height as Fixed, Hug or Fill, alignment, gap, padding), Appearance
   (opacity, corner radius), Text, Fill, Stroke, Effects and Motion, each
   list with its own + and −. SVG shapes and Three.js objects get the same panel for
   what they have. */

export const MIXED = Symbol('mixed');

/** Every computed property the inspector shows. */
export const COMPUTED = [
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'z-index',
  'width',
  'height',
  'min-width',
  'max-width',
  'min-height',
  'max-height',
  'overflow',
  'overflow-x',
  'aspect-ratio',
  'box-sizing',
  'flex-direction',
  'flex-wrap',
  'justify-content',
  'align-items',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'justify-items',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-self',
  'justify-self',
  'grid-column',
  'grid-row',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'color',
  'text-align',
  'text-decoration-line',
  'text-transform',
  'font-style',
  'white-space',
  'text-wrap',
  'text-shadow',
  'font-variant-numeric',
  'font-variant-caps',
  'font-variant-ligatures',
  'font-feature-settings',
  'text-box-trim',
  'text-box-edge',
  'background-clip',
  'background-color',
  'background-image',
  'background-size',
  'background-repeat',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-top-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'opacity',
  'box-shadow',
  'filter',
  'backdrop-filter',
  'mix-blend-mode',
  'cursor',
  'rotate',
  'object-fit',
  'object-position',
  'visibility',
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
];

/** What the inspector asks the page about the selection: which variable
    its colours and type are set from, when one is. */
export const BOUND = [
  'color',
  'background-color',
  'border-top-color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'border-top-left-radius',
  'padding-top',
  'padding-left',
  'row-gap',
  'column-gap',
];

export const KIND_ICON = {
  frame: 'frame',
  text: 'type',
  link: 'link',
  button: 'btn-shape',
  image: 'image',
  video: 'film',
  canvas: 'cube',
  svg: 'pen-tool',
  input: 'input-box',
  list: 'stack-v',
  group: 'group',
  shape: 'spline',
  defs: 'palette',
  three: 'cube',
};
const KIND_NAME = {
  frame: 'Frame',
  text: 'Text',
  link: 'Link',
  button: 'Button',
  image: 'Image',
  video: 'Video',
  canvas: 'Canvas',
  svg: 'SVG',
  input: 'Input',
  list: 'List',
  group: 'Group',
  shape: 'Shape',
  defs: 'Definitions',
};

const BLENDS = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
  'color-burn',
  'hard-light',
  'soft-light',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
].map((v) => ({
  v,
  label:
    v === 'normal'
      ? 'Pass through'
      : v[0].toUpperCase() + v.slice(1).replace('-', ' '),
}));
const WEIGHTS = [
  ['100', 'Thin'],
  ['200', 'Extra Light'],
  ['300', 'Light'],
  ['400', 'Regular'],
  ['500', 'Medium'],
  ['600', 'Semi Bold'],
  ['700', 'Bold'],
  ['800', 'Extra Bold'],
  ['900', 'Black'],
].map(([v, label]) => ({ v, label }));
const SIZES = [
  10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 96,
  128,
];
const TAGS = {
  text: [
    'p',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'span',
    'blockquote',
    'li',
    'label',
  ],
  frame: [
    'div',
    'section',
    'header',
    'footer',
    'main',
    'nav',
    'article',
    'aside',
    'figure',
    'form',
  ],
};
/* Fonts the picker offers besides the page's own: Fil's list
   (src/data/fonts.js), a Google font added to the page's head when picked
   with the weights and italics it has (Google Fonts refuses a request for
   any it doesn't, and the page falls back to its next font). */
const GENERIC =
  /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-\w+)$/;
const ALL_AXES = 'ital,wght@0,300..800;1,300..800';
// A font's fallback on a page, by its kind.
const GENERIC_OF = {
  sans: 'sans-serif',
  serif: 'serif',
  display: 'sans-serif',
  mono: 'monospace',
  hand: 'cursive',
};
const fallbackOf = (name) =>
  GENERIC_OF[
    (SYSTEM_FONTS.find((f) => f.name === name) || fontCalled(name))?.kind
  ] || 'sans-serif';
/** The stylesheet loading Google Font `name`: one on the list with its own
    weights and italics, another as Google Fonts serves it. */
export const fontLink = (name) => {
  const known = fontNamed(name);
  return known && known.name === name
    ? fontsHref([known])
    : `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&display=swap`;
};
/** The link this studio wrote for `name` before each font had its own
    weights: a page holding it gets the right one when the font's picked. */
export const oldFontLink = (name) =>
  `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}:${ALL_AXES}&display=swap`;
const familyOf = (stack = '') =>
  stack
    .split(',')[0]
    .trim()
    .replace(/^["']|["']$/g, '');
const fontValue = (name, fallback) =>
  GENERIC.test(name) ? name : `'${name}', ${fallback}`;
/** Font `name` as a font-family: 'Inter', sans-serif. */
const fontStack = (name) => fontValue(name, fallbackOf(name));
/** A font picked in FontPopover, on the selection: a Google font's link
    goes in the page's head. */
const pickFont = (api, name, src) =>
  api.font(fontStack(name), loadOf(name, src));
/** What a page needs to load font `name`, picked from `src`: a Google
    font's name (its link goes in), a workspace font's @font-face rules
    ({ name, faces }; from any group: the page may name it without loading
    it), or nothing (a font on this computer, the system's). */
const loadOf = (name, src) =>
  src === 'web' ? name : isWorkspaceFont(name) ? workspaceFace(name) : null;
/** The font the selection's text is in, as the font field reads it: set
    to a variable (a text style's font), the font it is, as the page works
    it out, never var(--…) itself; and the variable it's from. */
function fontShown({ ex, cv, bv, mx }, vars) {
  const famV = ex('font-family');
  const famOwnVar = famV && famV !== MIXED ? wholeVar(famV) : null;
  const fam = familyOf(
    mx('font-family')
      ? ''
      : famOwnVar
        ? cv('font-family') ||
          (vars || []).find((v) => v.name === famOwnVar)?.value ||
          ''
        : famV || cv('font-family'),
  );
  const famVar = mx('font-family')
    ? null
    : famOwnVar || (!famV ? bv('font-family') : null);
  return { famV, fam, famVar };
}
/** The text style the selection's type is set from on the page
    (--text-<style>-size and such), when it's one of the page's; its size
    field then reads as the number, the style named above it. */
function textStyleOf({ bv, mx }, vars) {
  const name =
    /^--text-(.+)-(?:size|family|weight|line-height|letter-spacing)$/.exec(
      bv('font-size') || bv('font-family') || '',
    )?.[1];
  return name && !mx('font-size')
    ? pageVars(vars).styles.find((s) => s.name === name) || null
    : null;
}
const px = (v) => parseLen(v)?.n ?? 0;
const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? fmtNum(n, 1) : '';
};
const round = (n) => Math.round(n) + 'px';

/** The inspector for the selection. */
export default function DesignInspector(props) {
  const { infos, three } = props;
  if (three?.path != null) return <SceneInspector {...props} />;
  if (!infos.length && props.page) return <PageInspector {...props} />;
  if (!infos.length)
    return (
      <div className="fz-empty">
        <Icon name="pointer" />
        <b>Nothing selected</b>
        <p>Select a layer on the page or in Layers to change it.</p>
        {KEYS}
      </div>
    );
  // A new selection starts with its popovers closed.
  const key = infos.map((i) => i.id).join();
  return infos[0].svg ? (
    <SvgInspector key={key} {...props} />
  ) : (
    <HtmlInspector key={key} {...props} />
  );
}

const KEYS = (
  <p className="fz-keys">
    <kbd>Click</kbd> select <kbd>⇧</kbd> add <kbd>Double-click</kbd> type{' '}
    <kbd>Esc</kbd> parent <kbd>?</kbd> all keys
  </p>
);

/* ---------- the page's variables ---------- */

const vname = (n) => n.replace(/^--/, '');
// A font variable's label: what it's for.
const fontVarLabel = (n) =>
  ({
    '--font-heading': 'Headings',
    '--font-body': 'Body',
    '--font-mono': 'Code',
    '--font-display': 'Display',
  })[n] ||
  vname(n)
    .replace(/^font-/, '')
    .replace(/-/g, ' ')
    .replace(/^./, (c) => c.toUpperCase());
const STYLE_ORDER = [
  'display',
  'hero',
  'title',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'lead',
  'body',
  'small',
  'caption',
  'label',
];
const sortStyles = (list) =>
  [...list].sort((a, b) => {
    const i = STYLE_ORDER.indexOf(a.name),
      j = STYLE_ORDER.indexOf(b.name);
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
  });
// A size as it reads in a list: 56, or 40–72 for one that changes with the
// screen.
const sizeLabel = (v = '') => {
  const c = /^clamp\(\s*([^,]+),[^,]+,\s*([^)]+)\)$/.exec(v.trim());
  const short = (x) => x.trim().replace(/px$/, '');
  return c ? `${short(c[1])}–${short(c[2])}` : short(v);
};
/** The page's variables, sorted for the panel: colours, fonts (not a
    text style's own) and text styles, each value as it's written. */
function pageVars(vars = []) {
  const plain = (v) => !/^--text-/.test(v.name);
  return {
    colours: vars.filter((v) => plain(v) && colorOf(v.value)),
    fonts: vars.filter(
      (v) => plain(v) && typeOf(v.name, v.raw || v.value) === 'fontFamily',
    ),
    styles: sortStyles(
      textStyles(vars.map((v) => ({ name: v.name, value: v.raw || v.value }))),
    ),
  };
}
// A typed size or spacing with no unit gets px.
const withPx = (v) =>
  /^-?\d*\.?\d+$/.test(v.trim()) && parseFloat(v) !== 0
    ? v.trim() + 'px'
    : v.trim();

/** A font variable: its face, what it's for and its family; picking
    another changes the variable, and so every text that uses it. */
function FontVarRow({ v, onPick }) {
  const fam = familyOf(v.value);
  return (
    <button
      type="button"
      className="fz-vrow"
      data-tip={`${v.name} · every text set in it changes`}
      onClick={(e) => onPick(e.currentTarget.getBoundingClientRect())}
    >
      <span className="fz-vrow-aa" style={{ fontFamily: v.value }}>
        Aa
      </span>
      <span className="fz-vrow-t">
        <b>{fontVarLabel(v.name)}</b>
        <small style={{ fontFamily: v.value }}>{fam || '—'}</small>
      </span>
      <Icon name="chev-d" />
    </button>
  );
}

/** A text style (its --text-<style>-* variables): a sample in its face,
    and its family, size and line height. */
function TextStyleRow({ s, vars, onOpen, onDetach, menu }) {
  const now = (k) =>
    s.parts[k]
      ? vars.find((v) => v.name === s.parts[k].name)?.value || s.parts[k].value
      : '';
  const fam = familyOf(now('family'));
  return (
    <div
      className="fz-vrow-wrap"
      onContextMenu={
        menu
          ? (e) => (e.preventDefault(), menu({ x: e.clientX, y: e.clientY }))
          : undefined
      }
    >
      <button
        type="button"
        className="fz-vrow"
        data-tip={`${styleLabel(s.name)} text style · a change changes every text in it`}
        onClick={(e) => onOpen(e.currentTarget.getBoundingClientRect())}
      >
        <span
          className="fz-vrow-aa"
          style={{
            fontFamily: now('family') || undefined,
            fontWeight: now('weight') || undefined,
          }}
        >
          Ag
        </span>
        <span className="fz-vrow-t">
          <b>{styleLabel(s.name)}</b>
          <small>
            {[
              fam,
              [sizeLabel(now('size')), now('line-height')]
                .filter(Boolean)
                .join('/'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </span>
        <Icon name="chev-r" />
      </button>
      {onDetach && (
        <button
          type="button"
          className="fz-ib fz-vrow-x"
          aria-label="Detach text style"
          data-tip="Detach: this text’s own type, not the style"
          onClick={onDetach}
        >
          <Icon name="unlink" />
        </button>
      )}
      {menu && (
        <button
          type="button"
          className="fz-ib fz-vrow-x"
          aria-label={`${styleLabel(s.name)} options`}
          onClick={(e) => menu(e.currentTarget.getBoundingClientRect())}
        >
          <Icon name="dots" />
        </button>
      )}
    </div>
  );
}

/** A text style's variables, each changed for every text in the style:
    its font (one of the page's font variables, or another font), weight,
    size, line height and letter spacing. */
function TextStylePopover({ anchor, s, vars, fonts, api, onClose }) {
  const [picking, setPicking] = useState(false);
  const raw = (k) => s.parts[k]?.value ?? '';
  const now = (k) =>
    s.parts[k]
      ? vars.find((v) => v.name === s.parts[k].name)?.value || raw(k)
      : '';
  const set = (k, v) => {
    const t = s.parts[k];
    if (t && v != null && String(v).trim() && v !== raw(k))
      api.page.setVar(t.name, String(v).trim());
  };
  const { fonts: fontVars } = pageVars(vars);
  const famVar = /^var\(\s*(--[\w-]+)\s*\)$/.exec(raw('family'))?.[1];
  if (picking)
    return (
      <FontPopover
        anchor={anchor}
        current={familyOf(now('family'))}
        fonts={fonts}
        onClose={() => setPicking(false)}
        onPick={(name, src) => {
          const fallback = fallbackOf(name);
          api.page.fontVar(
            s.parts.family.name,
            fontValue(name, fallback),
            loadOf(name, src),
          );
        }}
      />
    );
  return (
    <Popover
      anchor={anchor}
      title={`${styleLabel(s.name)} text style`}
      onClose={onClose}
      width={268}
    >
      <p
        className="fz-ts-sample"
        style={{
          fontFamily: now('family') || undefined,
          fontWeight: now('weight') || undefined,
          letterSpacing: now('letter-spacing') || undefined,
        }}
      >
        The quick brown fox
      </p>
      <div className="fz-popgrid">
        {s.parts.family && (
          <>
            <Label>Font</Label>
            <Select
              col="all"
              tip="Font"
              value={raw('family')}
              display={
                famVar
                  ? `${fontVarLabel(famVar)} · ${familyOf(now('family'))}`
                  : familyOf(now('family')) || '—'
              }
              font={now('family')}
              options={[
                ...(fontVars.length ? [{ h: 'Page fonts' }] : []),
                ...fontVars.map((v) => ({
                  v: `var(${v.name})`,
                  label: `${fontVarLabel(v.name)} · ${familyOf(v.value)}`,
                  icon: 'variable',
                })),
                ...(fontVars.length ? [{ sep: true }] : []),
                { v: ':other', label: 'Another font…', icon: 'type' },
              ]}
              onChange={(v) =>
                v === ':other' ? setPicking(true) : set('family', v)
              }
            />
          </>
        )}
        {s.parts.weight && (
          <>
            <Label>Weight</Label>
            <Select
              col="all"
              tip="Weight"
              options={WEIGHTS}
              value={raw('weight')}
              ph={raw('weight')}
              onChange={(v) => set('weight', v)}
            />
          </>
        )}
        {s.parts.size && (
          <>
            <Label>Size</Label>
            <TextField
              col="all"
              tip="Size (a number, px, rem or clamp())"
              value={raw('size')}
              onChange={(v) => set('size', withPx(v))}
            />
          </>
        )}
        {s.parts['line-height'] && (
          <>
            <Label>Line height</Label>
            <TextField
              col="all"
              tip="Line height (1.2 is 1.2× the size)"
              value={raw('line-height')}
              onChange={(v) => set('line-height', v)}
            />
          </>
        )}
        {s.parts['letter-spacing'] && (
          <>
            <Label>Letter spacing</Label>
            <TextField
              col="all"
              tip="Letter spacing (em or px)"
              value={raw('letter-spacing')}
              onChange={(v) => set('letter-spacing', withPx(v))}
            />
          </>
        )}
      </div>
    </Popover>
  );
}

/** The page's layout grid at the breakpoint being edited (layoutGrid.js):
    its columns, gutter, margin and widest, shown or not (⌃G). */
function GridSection({ g }) {
  const v = g.value;
  const set = (k) => (val, o) =>
    g.set(
      { ...v, [k]: parseFloat(val) || 0 },
      { ...o, merge: o?.merge && 'grid' + k },
    );
  return (
    <Section
      title="Layout grid"
      actions={
        <IconBtn
          icon={g.shown ? 'eye' : 'eye-off'}
          tip={g.shown ? 'Hide layout grid' : 'Show layout grid'}
          on={g.shown}
          onClick={g.toggle}
        />
      }
    >
      <Field
        prefix="Columns"
        tip="Columns"
        numeric
        col="a"
        unit=""
        min={1}
        max={24}
        value={String(v.columns)}
        onChange={set('columns')}
      />
      <Field
        prefix="Gutter"
        tip="Gutter"
        numeric
        col="b"
        min={0}
        value={String(v.gutter)}
        onChange={set('gutter')}
      />
      <Field
        prefix="Margin"
        tip="Margin"
        numeric
        col="a"
        min={0}
        value={String(v.margin)}
        onChange={set('margin')}
      />
      <Field
        prefix="Max"
        tip="Max width"
        numeric
        col="b"
        min={0}
        value={v.max ? String(v.max) : ''}
        ph="None"
        onChange={set('max')}
      />
      <p className="fz-varnote" style={{ gridColumn: '1 / -1' }}>
        {g.label}’s grid: each breakpoint has its own. While it shows, layers
        snap to its columns.
      </p>
    </Section>
  );
}

/** Nothing selected: the page itself, as Figma shows a file's variables:
    its background and text, bound to the variables they're set from, its
    fonts and text styles, and its colours. Changing any of them changes
    the variable, so every place that uses it follows. */
function PageInspector({ page, api, vars, fonts }) {
  const [picking, setPicking] = useState(null);
  const [styleAt, setStyleAt] = useState(null);
  const { openMenu } = useUI();
  // Its variables added, renamed and deleted here (editorTools.js).
  const tk = api.tokens?.can ? api.tokens : null;
  const [naming, setNaming] = useState(null);
  const [darkAt, setDarkAt] = useState(null);
  const [delNode, askDelete] = useVarDelete(tk);
  const startName = (n) => n && setTimeout(() => setNaming(n), 60);
  const varMenu = (v, kind) => (at) =>
    openMenu(
      at,
      [
        { label: 'Rename', v: 'rename', icon: 'pencil' },
        ...(kind === 'color' && tk?.meta
          ? [
              {
                label: 'Dark mode colour…',
                v: 'dark',
                icon: 'moon',
                sub: 'Its value when the screen is dark',
              },
            ]
          : []),
        { label: 'Copy variable', v: 'copy', sub: `var(${v.name})` },
        { sep: true },
        { label: 'Delete', v: 'delete', icon: 'trash', danger: true },
      ],
      (k) =>
        k === 'rename'
          ? setNaming(v.name)
          : k === 'copy'
            ? navigator.clipboard?.writeText(`var(${v.name})`).catch(() => {})
            : k === 'dark'
              ? setDarkAt({ v, at })
              : askDelete([v.name], vname(v.name), v.raw || v.value),
    );
  const named = (v) =>
    naming === v.name ? (
      <InlineName
        key={v.name}
        value={vname(v.name)}
        label="Variable name"
        className="fz-span"
        onCommit={(n) => {
          setNaming(null);
          if (n) tk?.rename(v.name, n);
        }}
        onCancel={() => setNaming(null)}
      />
    ) : null;
  const numbers = (re) =>
    vars.filter((v) => re.test(v.name) && !/^--text-/.test(v.name));
  const spacing = numbers(/^--(space|spacing|gap|gutter)(-|$)/);
  const radii = numbers(/^--radius(-|$)/);
  const look = page.look;
  const bound = look?.bound || {};
  const bg = look?.['background-color'];
  const hasBg = colorOf(bg)?.a > 0;
  const fam = familyOf(look?.['font-family'] || '');
  const { colours, fonts: fontVars, styles } = pageVars(vars);
  const setVar = (n, v, o) => api.page.setVar(n, v, o);
  const open = styleAt && styles.find((s) => s.name === styleAt.name);
  return (
    <>
      <header className="fz-head">
        <span className="fz-kind">
          <Icon name="monitor" />
        </span>
        <div className="fz-who">
          <b>Page</b>
          <small>Nothing selected</small>
        </div>
      </header>
      {/* Its address, title, description, social image and search
          (PageSettings.jsx), as Framer's page settings. */}
      {page.settings && <PageSettings s={page.settings} />}
      {page.grid && <GridSection g={page.grid} />}
      <Section title={page.settings ? 'Fill and type' : 'Page'}>
        <PaintRow
          name="Background"
          paint={{
            type: 'solid',
            color: bound['background-color']
              ? `var(${bound['background-color']})`
              : hasBg
                ? bg
                : '#FFFFFF',
          }}
          placeholder={!hasBg}
          vars={vars}
          tip="Page background"
          onVar={setVar}
          varFirst
          onChange={(p, o) =>
            api.page.style({ 'background-color': p.color }, o, look?.bgId)
          }
        />
        <PaintRow
          name="Text"
          paint={{
            type: 'solid',
            color: bound.color
              ? `var(${bound.color})`
              : look?.color || '#000000',
          }}
          placeholder={!look?.color}
          vars={vars}
          tip="Text colour"
          onVar={setVar}
          varFirst
          onChange={(p, o) => api.page.style({ color: p.color }, o)}
        />
        {!fontVars.length && (
          <button
            type="button"
            className="fz-field fz-select fz-font"
            style={{ gridColumn: '1 / 3' }}
            aria-label="Page font"
            data-tip="Page font"
            onClick={(e) =>
              setPicking({
                at: e.currentTarget.getBoundingClientRect(),
                current: fam,
              })
            }
          >
            <span className="fz-sel" style={{ fontFamily: fam }}>
              {fam || '—'}
            </span>
            <Icon name="chev-d" className="i fz-sel-i" />
          </button>
        )}
      </Section>
      {(fontVars.length > 0 || styles.length > 0 || tk?.meta) && (
        <Section
          title="Text styles"
          actions={
            tk?.meta && (
              <IconBtn
                icon="plus"
                tip="Add a text style"
                onClick={() => {
                  const s = tk.addStyle();
                  if (s) startName('style:' + s);
                }}
              />
            )
          }
        >
          {fontVars.map((v) => (
            <FontVarRow
              key={v.name}
              v={v}
              onPick={(at) =>
                setPicking({ at, name: v.name, current: familyOf(v.value) })
              }
            />
          ))}
          {fontVars.length > 0 && styles.length > 0 && (
            <span className="fz-vsep" />
          )}
          {styles.map((s) =>
            naming === 'style:' + s.name ? (
              <InlineName
                key={s.name}
                value={s.name}
                label="Text style name"
                className="fz-span"
                onCommit={(n) => {
                  setNaming(null);
                  if (n) tk?.renameStyle(s.name, n);
                }}
                onCancel={() => setNaming(null)}
              />
            ) : (
              <TextStyleRow
                key={s.name}
                s={s}
                vars={vars}
                onOpen={(at) => setStyleAt({ at, name: s.name })}
                menu={
                  tk?.meta
                    ? (at) =>
                        openMenu(
                          at,
                          [
                            { label: 'Edit…', v: 'edit', icon: 'sliders' },
                            { label: 'Rename', v: 'rename', icon: 'pencil' },
                            { sep: true },
                            {
                              label: 'Delete',
                              v: 'delete',
                              icon: 'trash',
                              danger: true,
                            },
                          ],
                          (k) =>
                            k === 'edit'
                              ? setStyleAt({ at, name: s.name })
                              : k === 'rename'
                                ? setNaming('style:' + s.name)
                                : askDelete(
                                    tk.styleNames(s.name),
                                    `the ${styleLabel(s.name)} text style`,
                                    '',
                                  ),
                        )
                    : null
                }
              />
            ),
          )}
        </Section>
      )}
      {darkAt && (
        <PaintPopover
          anchor={darkAt.at}
          title={`${vname(darkAt.v.name)} · dark`}
          paint={{
            type: 'solid',
            color:
              tk?.edit &&
              (api.tokens?.darkOf?.(darkAt.v.name) ||
                darkAt.v.raw ||
                darkAt.v.value),
          }}
          kinds={['solid']}
          vars={vars}
          onChange={(p, o) =>
            p?.type === 'solid' &&
            tk?.dark(darkAt.v.name, p.color, {
              merge: o?.merge && 'dark:' + darkAt.v.name,
            })
          }
          onClose={() => setDarkAt(null)}
        />
      )}
      {(colours.length > 0 || tk) && (
        <Section
          title="Colours"
          actions={
            tk && (
              <IconBtn
                icon="plus"
                tip="Add a colour"
                onClick={() => startName(tk.add('color'))}
              />
            )
          }
        >
          {page.system && (
            <p className="fz-varnote">
              From {page.system}. Saving this page saves them into it, and its
              other pages follow.
            </p>
          )}
          {colours.map(
            (v) =>
              named(v) || (
                <PaintRow
                  key={v.name}
                  name={vname(v.name)}
                  paint={{ type: 'solid', color: v.value }}
                  vars={vars}
                  tip={v.name}
                  onChange={(p, o) => api.page.setVar(v.name, p.color, o)}
                  menu={tk ? varMenu(v, 'color') : undefined}
                />
              ),
          )}
          {!colours.length && (
            <p className="fz-varnote">
              No colour variables yet. Add one with +, or Make variables below.
            </p>
          )}
        </Section>
      )}
      {[
        ['Spacing', spacing, 'space'],
        ['Radius', radii, 'radius'],
      ].map(([title, list, group]) =>
        list.length > 0 || tk ? (
          <Section
            key={title}
            title={title}
            actions={
              tk && (
                <IconBtn
                  icon="plus"
                  tip={`Add a ${title.toLowerCase()} value`}
                  onClick={() => startName(tk.add(group))}
                />
              )
            }
          >
            {list.map(
              (v) =>
                named(v) || (
                  <div
                    key={v.name}
                    className="fz-numvar-row"
                    onContextMenu={
                      tk
                        ? (e) => (
                            e.preventDefault(),
                            varMenu(v)({ x: e.clientX, y: e.clientY })
                          )
                        : undefined
                    }
                  >
                    <span className="fz-numvar-n" title={v.name}>
                      <Icon name="variable" />
                      {vname(v.name)}
                    </span>
                    <TextField
                      col={null}
                      value={v.raw || v.value}
                      tip={v.name}
                      onChange={(val) =>
                        val.trim() && api.page.setVar(v.name, withPx(val))
                      }
                    />
                    {tk && (
                      <IconBtn
                        icon="dots"
                        tip={`${vname(v.name)} options`}
                        onClick={(e) =>
                          varMenu(v)(e.currentTarget.getBoundingClientRect())
                        }
                      />
                    )}
                  </div>
                ),
            )}
            {!list.length && (
              <p className="fz-varnote">
                None yet. Add one with +, then use it on{' '}
                {group === 'radius' ? 'corners' : 'padding and gaps'}.
              </p>
            )}
          </Section>
        ) : null,
      )}
      {delNode}
      {page.raw > 0 && api.page.makeVariables && (
        <div className="fz-mkvars">
          <span className="fz-mkvars-i">
            <Icon name="variable" />
          </span>
          <div>
            <b>
              {page.raw}{' '}
              {page.raw === 1
                ? 'colour or font isn’t a variable'
                : 'colours and fonts aren’t variables'}
            </b>
            <small>
              Make them variables, so changing one here changes every place that
              uses it.
            </small>
            <button
              type="button"
              className="btn btn-sm"
              onClick={api.page.makeVariables}
            >
              Make variables
            </button>
          </div>
        </div>
      )}
      <div className="fz-pagehint">
        <p>Select a layer on the page or in Layers to change it.</p>
        {KEYS}
      </div>
      {picking && (
        <FontPopover
          anchor={picking.at}
          current={picking.current}
          fonts={fonts}
          onClose={() => setPicking(null)}
          onPick={(name, src) => {
            const fallback = fallbackOf(name);
            const web = loadOf(name, src);
            if (picking.name)
              api.page.fontVar(picking.name, fontValue(name, fallback), web);
            else api.page.font(fontValue(name, fallback), web);
          }}
        />
      )}
      {open && (
        <TextStylePopover
          anchor={styleAt.at}
          s={open}
          vars={vars}
          fonts={fonts}
          api={api}
          onClose={() => setStyleAt(null)}
        />
      )}
    </>
  );
}

/** Values across the selection: `ex` what's set at this breakpoint (or
    MIXED), `cv` what the page computes for the first, `val` either. */
function useValues({ infos, doc, bp, computed }) {
  const ex = (prop) => {
    const vals = infos.map((i) =>
      bp === 'base'
        ? (i.inline[prop] ?? doc.sheet.wide?.[i.dclass]?.[prop] ?? '')
        : (doc.sheet[bp]?.[i.dclass]?.[prop] ?? ''),
    );
    return vals.every((v) => v === vals[0]) ? vals[0] : MIXED;
  };
  const cv = (prop) => computed?.values?.[prop] ?? '';
  // The variable a property is set from on the page (not by the Design
  // tab's own changes, which ex reads).
  const bv = (prop) => computed?.bound?.[prop] || null;
  const val = (prop) => {
    const v = ex(prop);
    return v && v !== MIXED ? v : cv(prop);
  };
  // Several layers whose values differ (set or not): the field reads Mixed.
  const all =
    infos.length > 1 && computed?.all ? Object.values(computed.all) : null;
  const mixed = (prop) =>
    ex(prop) === MIXED ||
    (!!all && all.some((v) => (v?.[prop] ?? '') !== (all[0]?.[prop] ?? '')));
  return { ex, cv, bv, val, mixed };
}

/** Where the selection's content comes from in the site's data, as
    Framer's CMS shows it: the fields it's bound to (with their values),
    the list it repeats for, or the entry it's in; and binding it,
    repeating it for a list, or letting go of either. */
const short = (v) => {
  const s =
    v == null
      ? ''
      : Array.isArray(v)
        ? v.join(', ')
        : typeof v === 'object'
          ? JSON.stringify(v)
          : String(v);
  return s.length > 60 ? s.slice(0, 60) + '…' : s;
};
const pathLabel = (full) =>
  full
    .split('.')
    .map((p) => (/^\d+$/.test(p) ? `#${Number(p) + 1}` : p))
    .join(' › ');
// A field's type as the data editor marks it.
const FIELD_ICON = {
  richtext: 'pilcrow',
  markdown: 'pilcrow',
  image: 'image',
  link: 'link',
  number: 'hash',
  boolean: 'check-c',
  date: 'clock',
  tags: 'layers',
  json: 'code',
  option: 'radio',
  reference: 'arrow-ne',
  references: 'stack-v',
};
const isRich = (f) => f.type === 'richtext' || f.type === 'markdown';
const plainShort = (v) =>
  short(
    String(v ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[*#>[\]]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  );
function DataSection({ d }) {
  const { openMenu } = useUI();
  const src = d.sources[0];
  // Each field as its type shows it: rich text as rich text, a picture's
  // first for an image; a link can take its address from a field.
  const fieldMenu = (e) => {
    const fields = d.image
      ? [
          ...d.can.fields.filter((f) => f.type === 'image'),
          ...d.can.fields.filter((f) => f.type !== 'image'),
        ]
      : d.can.fields;
    const links = d.link
      ? d.can.fields.filter(
          (f) =>
            f.type === 'link' ||
            /^(https?:|mailto:|tel:|\/|#)|\.html?$/.test(String(f.value ?? '')),
        )
      : [];
    openMenu(
      e.currentTarget,
      fields.length
        ? [
            {
              h:
                d.entry || d.detail
                  ? 'This entry’s fields, then the site’s'
                  : 'Fields',
            },
            ...fields.map((f) =>
              isRich(f)
                ? {
                    label: f.label,
                    v: 'html:' + f.path,
                    sub: `Rich text · ${plainShort(f.value) || 'empty'}`,
                    icon: 'pilcrow',
                  }
                : {
                    label: f.label,
                    v: f.path,
                    sub: short(f.value),
                    icon: FIELD_ICON[f.type] || 'database',
                  },
            ),
            ...(links.length
              ? [
                  { h: 'Its link’s address' },
                  ...links.map((f) => ({
                    label: f.label,
                    v: 'href:' + f.path,
                    sub: short(f.value),
                    icon: 'link',
                  })),
                ]
              : []),
          ]
        : [
            {
              label: 'The data has no fields to show here',
              v: '',
              disabled: true,
            },
          ],
      (v) => v && d.onBind(v),
    );
  };
  // Shown only while a field is on (a yes or no), or has something in it.
  const showMenu = (e) => {
    const yes = d.can.fields.filter((f) => f.type === 'boolean');
    const other = d.can.fields.filter((f) => f.type !== 'boolean');
    openMenu(
      e.currentTarget,
      [
        ...(yes.length
          ? [
              { h: 'Show only when' },
              ...yes.flatMap((f) => [
                {
                  label: `${f.label} is on`,
                  v: 'if:' + f.path,
                  icon: 'check-c',
                },
                {
                  label: `${f.label} is off`,
                  v: 'if:!' + f.path,
                  icon: 'eye-off',
                },
              ]),
            ]
          : []),
        ...(other.length
          ? [
              { h: yes.length ? 'Or when it has' : 'Show only when it has' },
              ...other.map((f) => ({
                label: f.label,
                v: 'if:' + f.path,
                sub: short(f.value) || 'empty here',
                icon: FIELD_ICON[f.type] || 'database',
              })),
            ]
          : []),
      ],
      (v) => v && d.onBind(v),
    );
  };
  const cond = d.showIf
    ? d.showIf.startsWith('!')
      ? `${d.showIf.slice(1)} isn’t set`
      : /[=<>]/.test(d.showIf)
        ? d.showIf
        : `${d.showIf} is set`
    : null;
  const listMenu = (e) =>
    openMenu(
      e.currentTarget,
      d.can.lists.length
        ? [
            { h: 'Repeat for each entry of' },
            ...d.can.lists.map((l) => ({
              label: l.label,
              v: l.path,
              sub: `${l.count} ${l.count === 1 ? 'entry' : 'entries'}`,
              icon: 'stack-v',
            })),
          ]
        : [{ label: 'The data has no lists', v: '', disabled: true }],
      (v) => v && d.onRepeat(v),
    );
  return (
    <Section
      title="Data"
      actions={
        src && (
          <button
            type="button"
            className="fz-hm"
            data-tip={`Open ${src.name}`}
            onClick={() => d.onOpen(src.key)}
          >
            <Icon name="database" />
            {src.name}
          </button>
        )
      }
    >
      {d.list && (
        <div className="fz-data-note">
          <Icon name="stack-v" />
          <span>
            <b>Repeats for each of {d.list.path}</b>
            <small>
              {d.list.total != null && d.list.total !== d.list.count
                ? `${d.list.count} of ${d.list.total} entries shown`
                : d.list.count === 1
                  ? '1 entry shown'
                  : `${d.list.count} entries shown`}{' '}
              ·{' '}
              {d.list.waiting
                ? `${d.list.waiting === 1 ? '1 is a draft' : `${d.list.waiting} are drafts`}`
                : d.list.instances
                  ? 'each an instance of its own'
                  : 'change the first and they all follow'}
            </small>
          </span>
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={d.onStopRepeat}
            data-tip="Keep the first entry’s layer, as an ordinary one"
          >
            Stop
          </button>
        </div>
      )}
      {d.list && <ListControls l={d.list} />}
      {d.entry && !d.list && (
        <p className="fz-varnote">
          Entry {d.entry.index + 1} of {d.entry.of} in {d.entry.path}:{' '}
          {d.entry.own
            ? 'an instance of its own, so what you change in it stays in it, its bound content too.'
            : 'its layers change in every entry, its bound content only here.'}{' '}
          Drag it to reorder {d.entry.path} in the data.
        </p>
      )}
      {d.entry?.list && !d.list && !d.bindings.length && !d.within && (
        <EntryPageRow l={d.entry.list} />
      )}
      {d.detail && (
        <p className="fz-varnote">
          This page shows one entry of {d.detail.path} at a time
          {d.detail.name ? `, ${d.detail.name} now` : ''}: its fields come
          first. Each entry gets its own page.
        </p>
      )}
      {d.within && (
        <p className="fz-varnote">
          Part of rich text from the data: what’s typed here changes it.
        </p>
      )}
      {d.bindings.map((b) =>
        b.page ? (
          // An entry's own page: its address, worked out from its slug.
          <div
            key={b.attr + b.path}
            className="fz-bound"
            style={{ gridColumn: '1 / -1' }}
          >
            <Icon name="link" />
            <span>
              <b>Opens its entry’s page</b>
              <small>
                {short(b.value) || `${d.entry?.path || ''}/<slug>.html`}
              </small>
            </span>
            <button
              type="button"
              className="fz-ib"
              aria-label="Stop linking to entry pages"
              data-tip="Stop linking each entry to its page"
              onClick={() =>
                d.entry?.list?.linked
                  ? d.entry.list.onLink(false)
                  : d.onUnbind(b.attr)
              }
            >
              <Icon name="unlink" />
            </button>
          </div>
        ) : (
          <div
            key={b.attr + b.path}
            className="fz-bound"
            style={{ gridColumn: '1 / -1' }}
          >
            <Icon name="database" />
            <span>
              <b>{pathLabel(b.full)}</b>
              <small>
                {b.attr === 'text'
                  ? d.image
                    ? 'Image'
                    : 'Text'
                  : b.attr === 'html'
                    ? 'Rich text'
                    : b.attr}{' '}
                ·{' '}
                {(b.attr === 'html' ? plainShort(b.value) : short(b.value)) ||
                  'empty'}
              </small>
            </span>
            <button
              type="button"
              className="fz-ib"
              aria-label="Disconnect from data"
              data-tip="Disconnect: keep what it shows as its own"
              onClick={() => d.onUnbind(b.attr)}
            >
              <Icon name="unlink" />
            </button>
          </div>
        ),
      )}
      {/* A text or a picture shows a field; a container of alike layers
          (cards) repeats for a list. Neither replaces layers. */}
      {!d.bindings.length && !d.list && !d.within && !d.container && (
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          onClick={fieldMenu}
          data-tip="Show a field of the data here"
        >
          <Icon name="database" />
          Connect to data
          <Icon name="chev-d" />
        </button>
      )}
      {!d.list && !d.bindings.length && !d.within && d.container && d.alike && (
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          onClick={listMenu}
          data-tip="Its first layer, once for each entry of a list: the others it has now make way"
        >
          <Icon name="stack-v" />
          Repeat for each…
        </button>
      )}
      {/* Shown only while the data says so (a badge for what's on sale). */}
      {cond ? (
        <div className="fz-bound" style={{ gridColumn: '1 / -1' }}>
          <Icon name="eye" />
          <span>
            <b>Shows only when {cond}</b>
            <small>
              {d.entry
                ? 'In each entry, by its own data'
                : 'Hidden while it isn’t'}
            </small>
          </span>
          <button
            type="button"
            className="fz-ib"
            aria-label="Always show"
            data-tip="Always show it"
            onClick={d.onUnbindIf}
          >
            <Icon name="unlink" />
          </button>
        </div>
      ) : (
        !d.list &&
        !d.within &&
        d.can.fields.length > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-plain fz-comp-wide fz-show-if"
            onClick={showMenu}
            data-tip="Show it only while a field is on, or has something in it"
          >
            <Icon name="eye" />
            Show only when…
            <Icon name="chev-d" />
          </button>
        )
      )}
    </Section>
  );
}

/** What a list shows of its collection, as Framer's Collection List sets
    it: sorted by a field (up or down), filtered (each filter a field set,
    not set, is, isn't, more or less than, or the same as the entry it's
    in, all of them kept), cut short, a page at a time with a pager, and
    its entries linked to their own pages. Each change is one undo step,
    the list filled in again. */
const WHERE_OPS = [
  { v: 'set', label: 'is set' },
  { v: 'unset', label: 'is not set' },
  { v: 'eq', label: 'is' },
  { v: 'ne', label: 'is not' },
  { v: 'gt', label: 'is more than', num: true },
  { v: 'lt', label: 'is less than', num: true },
  { v: 'same', label: 'is this entry’s', mine: true },
  { v: 'notsame', label: 'isn’t this entry’s', mine: true },
];
const MINE = '@entry.';
// A filter as the controls show it ("same" for category=@entry.category),
// and back.
const shownOp = (w) =>
  w.value === MINE + w.path
    ? w.op === 'eq'
      ? 'same'
      : w.op === 'ne'
        ? 'notsame'
        : w.op
    : w.op;
const keptWhere = (w, op) =>
  op === 'same' || op === 'notsame'
    ? { path: w.path, op: op === 'same' ? 'eq' : 'ne', value: MINE + w.path }
    : {
        ...w,
        op,
        value: w.value?.startsWith?.('@entry') ? '' : (w.value ?? ''),
      };
const PAGER_STYLES = [
  { v: 'pages', label: 'Previous and next' },
  { v: 'more', label: 'Load more' },
];
function ListControls({ l }) {
  const field = (k) => l.fields.find((f) => f.key === k);
  const wheres = l.wheres || [];
  const setAt = (i, w) =>
    l.onWheres(
      w
        ? wheres.map((x, j) => (j === i ? w : x))
        : wheres.filter((_, j) => j !== i),
    );
  // A new filter starts on the field most lists are filtered by: a choice,
  // a reference, a yes or no, tags; never the slug.
  const free = l.fields.filter((f) => !wheres.some((w) => w.path === f.key));
  const firstFree =
    ['option', 'reference', 'references', 'boolean', 'tags']
      .map((t) => free.find((f) => f.type === t))
      .find(Boolean) ||
    free.find((f) => !/^(slug|id)$/.test(f.key)) ||
    free[0] ||
    l.fields[0];
  return (
    <div className="fz-list-ctl" style={{ gridColumn: '1 / -1' }}>
      <div className="fz-lrow">
        <span className="fz-ll">Sort</span>
        <Select
          col="b"
          tip="Sort entries by"
          value={l.sort?.key || ''}
          options={[
            { v: '', label: 'Data order' },
            ...l.fields.map((f) => ({ v: f.key, label: f.label })),
          ]}
          onChange={(k) =>
            l.onAttrs({
              'data-fil-sort': k ? (l.sort?.desc ? '-' : '') + k : null,
            })
          }
        />
        <IconBtn
          col="c"
          icon={l.sort?.desc ? 'arrow-d' : 'arrow-u'}
          tip={
            !l.sort
              ? 'Sort by a field first'
              : l.sort.desc
                ? 'Highest first: click for lowest first'
                : 'Lowest first: click for highest first'
          }
          disabled={!l.sort}
          onClick={() =>
            l.onAttrs({
              'data-fil-sort': (l.sort.desc ? '' : '-') + l.sort.key,
            })
          }
        />
      </div>
      {wheres.map((w, i) => {
        const f = field(w.path);
        const op = shownOp(w);
        const ops = WHERE_OPS.filter(
          (o) =>
            (!o.num || ['number', 'date'].includes(f?.type)) &&
            (!o.mine || l.inEntry || op === o.v),
        );
        const typed = !['set', 'unset', 'same', 'notsame'].includes(op);
        return (
          <div key={i} className="fz-lfilter">
            <div className="fz-lrow">
              <span className="fz-ll">{i ? 'And' : 'Filter'}</span>
              <Select
                col="b"
                tip="Show the entries where"
                value={w.path}
                options={l.fields.map((f) => ({ v: f.key, label: f.label }))}
                onChange={(k) =>
                  setAt(i, {
                    path: k,
                    op: op === 'same' || op === 'notsame' ? 'set' : w.op,
                    value: '',
                  })
                }
              />
              <IconBtn
                col="c"
                icon="x"
                tip="Remove filter"
                onClick={() => setAt(i, null)}
              />
            </div>
            <div className="fz-lrow">
              <span className="fz-ll" />
              <div className="fz-lpair">
                <Select
                  col="a"
                  tip="Condition"
                  value={op}
                  options={ops}
                  onChange={(o) => setAt(i, keptWhere(w, o))}
                />
                {!typed ? null : f?.choices ? (
                  <Select
                    col="b"
                    tip="Value"
                    value={w.value || ''}
                    ph="Choose…"
                    options={
                      f.choices.length
                        ? f.choices
                        : [{ v: '', label: 'No choices yet' }]
                    }
                    onChange={(v) => setAt(i, { ...w, value: v })}
                  />
                ) : (
                  <TextField
                    col="b"
                    tip="Value"
                    ph={f?.type === 'number' ? '0' : 'Value'}
                    value={w.value || ''}
                    onChange={(v) => setAt(i, { ...w, value: v.trim() })}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div className="fz-lrow">
        <span className="fz-ll">{wheres.length ? '' : 'Filter'}</span>
        <button
          type="button"
          className="btn btn-sm btn-plain fz-ladd"
          disabled={!l.fields.length}
          onClick={() =>
            firstFree &&
            l.onWheres([
              ...wheres,
              firstFree.choices?.length
                ? {
                    path: firstFree.key,
                    op: 'eq',
                    value: firstFree.choices[0].v,
                  }
                : { path: firstFree.key, op: 'set' },
            ])
          }
        >
          <Icon name="plus" />
          {wheres.length ? 'Add another filter' : 'Add a filter'}
        </button>
        <span />
      </div>
      {l.inEntry && (
        <div className="fz-lrow fz-lpage">
          <Check
            col="b"
            label="Leave this entry out"
            on={l.notSelf}
            onChange={(on) => l.onNotSelf(on)}
          />
        </div>
      )}
      <div className="fz-lrow">
        <span className="fz-ll">Show</span>
        <TextField
          col="b"
          tip="Show at most this many entries"
          ph={l.total != null ? `All ${l.total}` : 'All'}
          value={l.limit ? String(l.limit) : ''}
          onChange={(v) => {
            const n = parseInt(v, 10);
            l.onAttrs({ 'data-fil-limit': n > 0 ? String(n) : null });
          }}
        />
        <span />
      </div>
      <div className="fz-lrow">
        <span className="fz-ll">Pages</span>
        <TextField
          col="b"
          tip="Entries a page"
          ph="One page"
          value={l.paged ? String(l.paged.size) : ''}
          onChange={(v) => {
            const n = parseInt(v, 10);
            l.onPaging(n > 0 ? n : 0, l.paged?.style || 'pages');
          }}
        />
        <span />
      </div>
      {l.paged && (
        <div className="fz-lrow">
          <span className="fz-ll" />
          <div className="fz-lpair">
            <Select
              col="a"
              tip="Pager"
              value={l.paged.style}
              options={PAGER_STYLES}
              onChange={(st) => l.onPaging(l.paged.size, st)}
            />
            <small className="fz-lnote">
              {l.paged.pages === 1 ? '1 page' : `${l.paged.pages} pages`}
            </small>
          </div>
        </div>
      )}
      <EntryPageRow l={l} />
    </div>
  );
}
/** A list's entries linked to their own pages (its detail page's), or a
    way to make that page. */
function EntryPageRow({ l }) {
  if (!l.detail)
    return (
      <button
        type="button"
        className="btn btn-sm fz-comp-wide"
        style={{ gridColumn: '1 / -1' }}
        onClick={l.onDetail}
        data-tip={`A page designed once that shows each entry, at ${l.path}/<slug>.html`}
      >
        <Icon name="file" />
        Make a page for each entry
      </button>
    );
  return (
    <div className="fz-lrow fz-lpage">
      <Check
        col="b"
        label="Link to each entry’s page"
        on={l.linked}
        onChange={(on) => l.onLink(on)}
        tip={`Each entry opens its page: ${l.path}/<slug>.html`}
      />
      <button
        type="button"
        className="fz-ib"
        aria-label={`Open ${l.detail.name}`}
        data-tip={`Open ${l.detail.name}`}
        onClick={l.onOpenDetail}
        style={{ gridColumn: '3' }}
      >
        <Icon name="arrow-r" />
      </button>
    </div>
  );
}

/** A name typed in place: Enter or leaving keeps it, Esc doesn't. */
export function InlineName({
  value,
  onCommit,
  onCancel,
  label = 'Name',
  className = '',
}) {
  const done = useRef(false);
  const finish = (v) => {
    if (done.current) return;
    done.current = true;
    if (v == null) onCancel?.();
    else onCommit(v);
  };
  return (
    <input
      className={'fz-inline-name ' + className}
      autoFocus
      defaultValue={value}
      aria-label={label}
      spellCheck={false}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(e.currentTarget.value.trim());
        if (e.key === 'Escape') finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value.trim())}
    />
  );
}

const PROP_ICON = {
  text: 'type',
  image: 'image',
  link: 'link',
  visible: 'eye',
};

/** A main in its system, as Framer shows a component: its variants (the
    main itself, those an instance can pick, its hover state) and its
    properties, and what the selected layer can be a property of. */
function MainSection({ c }) {
  const { openMenu } = useUI();
  const [naming, setNaming] = useState(null);
  const variants = c.variants || [];
  const here = variants.find((v) => v.on);
  const variantMenu = (v, at) =>
    openMenu(
      at,
      [
        { label: 'Rename', v: 'rename', icon: 'pencil' },
        { label: 'Duplicate', v: 'dup', icon: 'copy' },
        { sep: true },
        { label: 'Delete', v: 'delete', icon: 'trash', danger: true },
      ],
      (k) => {
        if (k === 'rename') setNaming({ variant: v.id });
        else if (k === 'dup') c.onDuplicateVariant(v.id);
        else if (k === 'delete') c.onDeleteVariant(v.id);
      },
    );
  return (
    <Section
      title="Main component"
      actions={
        c.onAddVariant && (
          <HeadMenu
            tip="Add a variant"
            icon="plus"
            items={[
              {
                label:
                  here?.on && here.name !== 'Default'
                    ? `Variant from ${here.name}`
                    : 'Variant',
                sub: 'A copy of it to style differently',
                v: 'variant',
                icon: 'component',
              },
              // Its states (Hover, Pressed, Focus, Disabled) it hasn't got yet.
              ...(c.addStates?.length
                ? [
                    { sep: true },
                    ...c.addStates.map((st) => ({
                      label: `${st.name} state`,
                      sub: st.sub,
                      v: 'state:' + st.key,
                      icon: st.icon,
                    })),
                  ]
                : []),
            ]}
            onPick={(k) =>
              k.startsWith('state:')
                ? c.onAddState(k.slice(6))
                : c.onAddVariant()
            }
          />
        )
      }
    >
      <div className="fz-comp" style={{ gridColumn: '1 / -1' }}>
        <Icon name="component" />
        <span>
          <b>{c.name}</b>
          <small>
            {c.variant
              ? STATE_NOTE[stateOf(c.variant)] || `The ${c.variant} variant`
              : c.root
                ? 'Pages that use it update from here'
                : 'Inside the main component'}
          </small>
        </span>
        {!c.root && c.onSelect && (
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={c.onSelect}
          >
            Select
          </button>
        )}
      </div>
      {c.root && <LibraryRow lib={c.lib} />}
      {variants.length > 1 && (
        <div
          className="fz-vlist"
          style={{ gridColumn: '1 / -1' }}
          role="list"
          aria-label="Variants"
        >
          <span className="fz-sublabel">Variants</span>
          {variants.map((v) =>
            naming?.variant === v.id ? (
              <InlineName
                key={v.id}
                value={v.name}
                label="Variant name"
                onCommit={(n) => {
                  setNaming(null);
                  if (n && n !== v.name) c.onRenameVariant(v.id, n);
                }}
                onCancel={() => setNaming(null)}
              />
            ) : (
              <div
                key={v.id}
                className={'fz-vrow2' + (v.on ? ' is-on' : '')}
                role="listitem"
              >
                <button
                  type="button"
                  className="fz-vrow2-b"
                  onClick={() => c.onSelect(v.id)}
                  onDoubleClick={() =>
                    v.name !== 'Default' && setNaming({ variant: v.id })
                  }
                  data-tip={
                    v.state
                      ? `Its ${v.name.toLowerCase()} state`
                      : v.name === 'Default'
                        ? 'The main itself'
                        : 'Double-click to rename'
                  }
                >
                  <Icon
                    name={
                      v.state
                        ? STATES.find((st) => st.key === v.state)?.icon ||
                          'pointer'
                        : v.name === 'Default'
                          ? 'component'
                          : 'diamond'
                    }
                  />
                  <span>{v.name}</span>
                </button>
                {v.name !== 'Default' && (
                  <button
                    type="button"
                    className="fz-ib"
                    aria-label={`${v.name} options`}
                    onClick={(e) =>
                      variantMenu(v, e.currentTarget.getBoundingClientRect())
                    }
                  >
                    <Icon name="dots" />
                  </button>
                )}
              </div>
            ),
          )}
        </div>
      )}
      {variants.length <= 1 && c.onAddVariant && (
        <p className="fz-note" style={{ gridColumn: '1 / -1' }}>
          Add a variant (Featured, Dark…) or a state (Hover, Pressed, Focus,
          Disabled) with +. Instances pick a variant in their inspector.
        </p>
      )}
      <div className="fz-vlist" style={{ gridColumn: '1 / -1' }}>
        <span className="fz-sublabel">Properties</span>
        {(c.props || []).map((p) =>
          naming?.prop === p.id + p.kind ? (
            <InlineName
              key={p.id + p.kind}
              value={p.name}
              label="Property name"
              onCommit={(n) => {
                setNaming(null);
                if (n && n !== p.name) c.onRenameProp(p.id, p.kind, n);
              }}
              onCancel={() => setNaming(null)}
            />
          ) : (
            <div key={p.id + p.kind} className="fz-vrow2">
              <button
                type="button"
                className="fz-vrow2-b"
                onClick={() => c.onSelect(p.id)}
                onDoubleClick={() => setNaming({ prop: p.id + p.kind })}
                data-tip={`${PROP_KINDS_LABEL[p.kind]} of ${p.layer} · double-click to rename`}
              >
                <Icon name={PROP_ICON[p.kind]} />
                <span>{p.name}</span>
                <small>{PROP_KINDS_LABEL[p.kind]}</small>
              </button>
              <button
                type="button"
                className="fz-ib"
                aria-label={`Remove the ${p.name} property`}
                data-tip="No longer a property"
                onClick={() => c.onRemoveProp(p.id, p.kind)}
              >
                <Icon name="minus" />
              </button>
            </div>
          ),
        )}
        {!c.props?.length && (
          <p className="fz-note">
            Make a layer’s text, picture, link or visibility a property, and set
            it on each instance.
          </p>
        )}
        {c.layer && c.onSetProp && (
          <button
            type="button"
            className="btn btn-sm fz-comp-wide"
            onClick={(e) =>
              openMenu(
                e.currentTarget,
                [
                  { h: 'Make this layer’s…' },
                  ...c.layer.kinds.map((k) => ({
                    label: k.label,
                    sub: c.layer.props.some((p) => p.kind === k.kind)
                      ? 'A property already'
                      : `As “${k.name}”`,
                    v: k.kind,
                    icon: PROP_ICON[k.kind],
                    disabled: c.layer.props.some((p) => p.kind === k.kind),
                  })),
                ],
                (kind) => {
                  const k = c.layer.kinds.find((x) => x.kind === kind);
                  if (k && c.onSetProp(kind, k.name))
                    setTimeout(() => setNaming(null), 0);
                },
              )
            }
            data-tip="Its text, picture, link or whether it shows, set on each instance"
          >
            <Icon name="plus" />
            Add a property from this layer
            <Icon name="chev-d" />
          </button>
        )}
      </div>
      {c.onUpdatePages && (
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          onClick={c.onUpdatePages}
          data-tip="Saves this system, then updates every page it feeds, each as a new version"
        >
          <Icon name="rotate-cw" />
          Save and update all pages
        </button>
      )}
    </Section>
  );
}
const PROP_KINDS_LABEL = {
  text: 'Text',
  image: 'Image',
  link: 'Link',
  visible: 'Visibility',
};

/** An instance's property: its text, picture, link or whether it shows,
    marked when it's this instance's own. */
function PropRow({ p, i, c, api }) {
  const reset = p.own ? (
    <button
      type="button"
      className="fz-ov is-inline"
      aria-label={`${p.name}: changed on this instance. Reset to main component`}
      data-tip="Changed on this instance · click to reset"
      onClick={() => c.onResetProp(i)}
    />
  ) : null;
  return (
    <div className={'fz-prow' + (p.own ? ' is-over' : '')}>
      <span className="fz-prow-l" title={p.name}>
        {reset}
        {p.name}
      </span>
      {p.kind === 'visible' ? (
        <button
          type="button"
          role="switch"
          aria-checked={!!p.value}
          aria-label={p.name}
          className={'dz-switch' + (p.value ? ' on' : '')}
          onClick={() => c.onProp(i, !p.value)}
        >
          <i />
        </button>
      ) : p.kind === 'image' ? (
        <button
          type="button"
          className="fz-field fz-prow-img"
          data-tip="Pick another picture"
          onClick={() => api.pickImage((src) => src && c.onProp(i, src))}
        >
          {p.value ? (
            <img src={/^facet:/.test(p.value) ? undefined : p.value} alt="" />
          ) : (
            <Icon name="image" />
          )}
          <span>Replace…</span>
        </button>
      ) : (
        <TextField
          col={null}
          value={p.value}
          icon={p.kind === 'link' ? 'link' : undefined}
          tip={p.name}
          onChange={(v) => c.onProp(i, v)}
        />
      )}
    </div>
  );
}

/** The selection's component, as Figma shows it: an instance (its main,
    its variant and properties, its own changes, swap, reset, detach, push
    to its main) or, in the system, a main. */
// What a main's state variant is, as its inspector says.
const STATE_NOTE = {
  hover:
    'Its hover state: what changes here shows while the pointer is over an instance',
  pressed:
    'Its pressed state: what changes here shows while an instance is pressed',
  focus:
    'Its focus state: what changes here shows when an instance is reached with Tab',
  disabled:
    'Its disabled state: what changes here shows on an instance ticked Disabled',
};
/** "It changes on hover and press: try it in Play." */
function statesNote(names) {
  const words = names
    .map(
      (n) =>
        ({
          Hover: 'on hover',
          Pressed: 'when pressed',
          Focus: 'on focus',
          Disabled: 'when disabled',
        })[n],
    )
    .filter(Boolean);
  const list =
    words.length > 1
      ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
      : words[0];
  return `It changes ${list}: try it in Play.`;
}

/** Where a main came from, when another site's design system was its
    library (libraries.js): which, whether it's changed there since, Update
    when it has, and Detach in its menu (it stays, as this site's own; the
    instance's own Detach is beside it). A React app's component too
    (reactLibraries.js), `here` 'app'. */
export function LibraryRow({ lib, here = 'site' }) {
  const { openMenu } = useUI();
  if (!lib) return null;
  const menu = (e) =>
    openMenu(
      e.currentTarget,
      [
        {
          label: `Detach from ${lib.name}`,
          sub: `Keep it as this ${here}’s own`,
          v: 'detach',
          icon: 'unlink',
        },
      ],
      (v) => v === 'detach' && lib.onDetach(),
    );
  return (
    <>
      <div className="fz-lib" style={{ gridColumn: '1 / -1' }}>
        <Icon name="book" />
        <span>
          <b>From {lib.name}</b>
          <small>
            {lib.gone
              ? 'Its library hasn’t got it any more'
              : lib.changed
                ? lib.edited
                  ? 'Changed there and here: Update takes theirs'
                  : 'Changed there since'
                : 'Linked to its library'}
          </small>
        </span>
        <button
          type="button"
          className="fz-ib"
          aria-label={`${lib.name} options`}
          data-tip="Library"
          onClick={menu}
        >
          <Icon name="dots" />
        </button>
      </div>
      {lib.changed && lib.onUpdate && (
        <button
          type="button"
          className="btn btn-sm btn-primary fz-comp-wide"
          onClick={lib.onUpdate}
        >
          <Icon name="rotate-cw" />
          Update from {lib.name}
        </button>
      )}
    </>
  );
}

function ComponentSection({ c, api }) {
  const { openMenu } = useUI();
  if (c.type === 'main') return <MainSection c={c} />;
  return (
    <Section title="Component">
      <div className="fz-comp is-inst" style={{ gridColumn: '1 / -1' }}>
        <Icon name="diamond" />
        <span>
          <b>{c.name}</b>
          <small>
            {c.gone
              ? 'Its main isn’t in the design system any more'
              : !c.root
                ? 'Inside an instance: change its text and style'
                : c.overrides
                  ? `Instance · ${c.overrides} ${c.overrides === 1 ? 'change' : 'changes'} of its own`
                  : 'Instance'}
          </small>
        </span>
        {!c.root ? (
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={c.onSelect}
          >
            Select
          </button>
        ) : (
          c.onMain && (
            <button
              type="button"
              className="fz-ib"
              aria-label="Go to main component"
              data-tip="Go to main component"
              onClick={c.onMain}
            >
              <Icon name="arrow-r" />
            </button>
          )
        )}
      </div>
      {c.root && <LibraryRow lib={c.lib} />}
      {c.stale && (
        <button
          type="button"
          className="dz-update fz-comp-wide"
          onClick={c.onUpdate}
        >
          <Icon name="rotate-cw" />
          <span>
            <b>Its main has changed</b>
            <small>Update its instances on this page</small>
          </span>
        </button>
      )}
      {c.root &&
        (c.variants?.length > 0 ||
          c.props?.length > 0 ||
          c.states?.length > 0) && (
          <div className="fz-props" style={{ gridColumn: '1 / -1' }}>
            {c.variants?.length > 0 && (
              <div className="fz-prow">
                <span className="fz-prow-l">Variant</span>
                <Select
                  col={null}
                  tip="Variant"
                  value={c.variant || ':main'}
                  display={c.variant || 'Default'}
                  options={[
                    { v: ':main', label: 'Default', icon: 'component' },
                    ...c.variants.map((n) => ({
                      v: n,
                      label: n,
                      icon: 'diamond',
                    })),
                  ]}
                  onChange={(v) => c.onVariant(v === ':main' ? null : v)}
                />
              </div>
            )}
            {(c.props || []).map((p, i) => (
              <PropRow key={i} p={p} i={i} c={c} api={api} />
            ))}
            {c.onDisabled && (
              <div className="fz-prow">
                <Check
                  label="Disabled"
                  on={c.disabled}
                  onChange={(on) => c.onDisabled(on)}
                />
              </div>
            )}
            {c.states?.length > 0 && (
              <p className="fz-note">{statesNote(c.states)}</p>
            )}
          </div>
        )}
      {c.root && (
        <div className="fz-comp-acts">
          <button
            type="button"
            className="btn btn-sm"
            disabled={!c.others.length}
            data-tip={
              c.others.length
                ? 'Swap for another component'
                : 'No other components in this system'
            }
            onClick={(e) =>
              openMenu(
                e.currentTarget,
                c.others.map((m) => ({
                  label: m.name,
                  v: m.key,
                  icon: 'diamond',
                })),
                (k) => c.onSwap(c.others.find((m) => m.key === k)),
              )
            }
          >
            Swap
            <Icon name="chev-d" />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!c.onReset || !c.overrides}
            data-tip="Back to the main as it is, without this instance’s own changes"
            onClick={c.onReset}
          >
            Reset
          </button>
          <button
            type="button"
            className="btn btn-sm"
            data-tip="Ordinary layers again, styled as they are"
            data-key="⌥⌘B"
            onClick={c.onDetach}
          >
            Detach
          </button>
        </div>
      )}
      {c.root && c.onEditHere && (
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          onClick={c.onEditHere}
          data-tip="Edit main here"
        >
          <Icon name="component" />
          Edit main here
        </button>
      )}
      {c.root && c.overrides > 0 && c.onPush && (
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          onClick={c.onPush}
          data-tip={`Its own changes become ${c.name}${c.variant ? ` (${c.variant})` : ''}’s, in the design system: every instance shows them`}
        >
          <Icon name="upload" />
          Push changes to main component
        </button>
      )}
    </Section>
  );
}

// A CSS property as the inspector names it: font-size reads Font size.
const propName = (p) => {
  const s = String(p)
    .replace(/^-+/, '')
    .replace(/^fd-off-/, 'hidden ')
    .replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const shortVal = (v) => {
  const s = String(v ?? '').trim();
  return s.length > 28 ? s.slice(0, 27) + '…' : s;
};
/** The breakpoint chip: where changes made now apply, and a menu of the
    layer's own changes at each breakpoint, each with Reset, and Reset all.
    At Desktop it shows only when there are some. */
function BpChip({ bp, infos, doc, api }) {
  const { openMenu } = useUI();
  const b = BREAKPOINTS.find((x) => x.id === bp);
  const many = infos.length > 1;
  const classes = infos.map((i) => i.dclass).filter(Boolean);
  const lists = overrideBps().map((x) => ({
    b: x,
    vals: doc?.sheet ? overridesAt(doc.sheet, classes, x.id) : [],
  }));
  const count = lists.reduce((n, x) => n + x.vals.length, 0);
  if (bp === 'base' && !count) return null;
  const at = lists.filter((x) => x.vals.length);
  const what = many ? 'these layers' : 'this layer';
  const open = (e) =>
    openMenu(
      e.currentTarget,
      [
        ...(bp !== 'base'
          ? [{ h: `Changes here apply up to ${b.max} px wide` }, { sep: true }]
          : []),
        ...(at.length
          ? at.flatMap(({ b: x, vals }, i) => [
              ...(i ? [{ sep: true }] : []),
              { h: `${x.label} changes on ${what} (${vals.length})` },
              ...vals.map(([p, v]) => ({
                label: p === 'display' && v === 'none' ? 'Hidden' : propName(p),
                sub: p === 'display' && v === 'none' ? undefined : shortVal(v),
                v: `one:${x.id}:${p}`,
                kbd: 'Reset',
              })),
              ...(x.id !== bp && api.showBp
                ? [
                    {
                      label: `Show at ${x.label}`,
                      v: `go:${x.id}`,
                      icon: x.id === 'tablet' ? 'tablet' : 'smartphone',
                    },
                  ]
                : []),
              {
                label: `Reset all at ${x.label}`,
                v: `all:${x.id}`,
                icon: 'undo',
                danger: true,
              },
            ])
          : [
              {
                label: `No ${b.label} changes on ${what} yet`,
                v: ':none',
                disabled: true,
              },
            ]),
      ],
      (v) => {
        const [act, id, p] = String(v).split(':');
        if (act === 'one') api.resetBp?.(id, [p]);
        else if (act === 'all') api.resetBp?.(id, null);
        else if (act === 'go') api.showBp?.(id);
      },
    );
  const tip =
    bp === 'base'
      ? `Changed at ${at.map((x) => `${x.b.label} (${x.vals.length})`).join(' and ')} · click to see or reset`
      : `Changes here apply up to ${b.max} px wide · click for ${what}’s changes at each breakpoint`;
  return (
    <button
      type="button"
      className={'fz-bp' + (bp === 'base' ? ' is-desk' : '')}
      data-tip={tip}
      aria-label={tip}
      onClick={open}
    >
      {bp === 'base' ? (
        at.map((x) => (
          <Icon
            key={x.b.id}
            name={x.b.id === 'tablet' ? 'tablet' : 'smartphone'}
          />
        ))
      ) : (
        <>
          <Icon name={bp === 'tablet' ? 'tablet' : 'smartphone'} />
          {b.label}
        </>
      )}
      {count > 0 && <span className="fz-bp-n">{count}</span>}
      <Icon name="chev-d" className="i fz-bp-c" />
    </button>
  );
}

function Header({ info, infos, api, bp, doc }) {
  const { openMenu } = useUI();
  const [naming, setNaming] = useState(false);
  const many = infos.length > 1;
  const tags = TAGS.text.includes(info.tag)
    ? TAGS.text
    : TAGS.frame.includes(info.tag)
      ? TAGS.frame
      : null;
  return (
    <header className="fz-head">
      <span className="fz-kind">
        <Icon name={many ? 'layers' : KIND_ICON[info.kind] || 'frame'} />
      </span>
      <div className="fz-who">
        {naming && !many ? (
          <input
            className="fz-name-in"
            autoFocus
            defaultValue={info.name}
            aria-label="Layer name"
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') e.target.blur();
              if (e.key === 'Escape') setNaming(false);
            }}
            onBlur={(e) => {
              setNaming(false);
              if (e.target.value.trim() !== info.name)
                api.rename(e.target.value.trim());
            }}
          />
        ) : (
          <b
            onDoubleClick={() => !many && setNaming(true)}
            title={many ? undefined : 'Double-click to rename'}
          >
            {many ? `${infos.length} layers` : info.name}
          </b>
        )}
        <small>
          {many
            ? 'Changes apply to all of them'
            : KIND_NAME[info.kind] || 'Layer'}
          {!many && tags ? (
            <button
              type="button"
              className="fz-tag"
              data-tip="Change the element"
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  tags.map((t) => ({
                    label: `<${t}>`,
                    v: t,
                    on: t === info.tag,
                  })),
                  (t) => t !== info.tag && api.retag(t),
                )
              }
            >
              {`<${info.tag}>`}
              <Icon name="chev-d" />
            </button>
          ) : (
            !many && <span className="fz-tag plain">{`<${info.tag}>`}</span>
          )}
        </small>
      </div>
      {!info.svg && <BpChip bp={bp} infos={infos} doc={doc} api={api} />}
    </header>
  );
}

/** A header action that opens a menu (position type, display, blend). */
function HeadMenu({ label, icon, items, onPick, tip }) {
  const { openMenu } = useUI();
  return (
    <button
      type="button"
      className={'fz-hm' + (icon && !label ? ' icon' : '')}
      aria-label={tip}
      data-tip={tip}
      onClick={(e) => openMenu(e.currentTarget, items, onPick)}
    >
      {icon && <Icon name={icon} />}
      {label}
      {label && <Icon name="chev-d" />}
    </button>
  );
}

/* ---------- HTML ---------- */

/** What the fields read and write for the selection: its values (its own,
    the page's, from a variable), each field's props (`f`) and the marks of
    its own and breakpoint changes (`ov`). The inspector and the floating
    bar on the stage (FloatBar.jsx) share it. */
export function useFields(props) {
  const { infos, api, bp } = props;
  const many = infos.length > 1;
  const { ex, cv, bv, val, mixed } = useValues(props);
  const tone = bp === 'base' ? 'set' : 'bp';
  // A colour as the page sets it: its variable when it's one.
  const paintOf = (prop) =>
    ex(prop) && ex(prop) !== MIXED
      ? ex(prop)
      : bv(prop)
        ? `var(${bv(prop)})`
        : cv(prop);
  // Properties a layer of an instance has of its own: marked on their
  // fields, each reset to its main's on its own (at Desktop, where they
  // are).
  const own = !many && bp === 'base' ? props.component?.own : null;
  // And its changes at the other breakpoints (a dot on the field, at any
  // breakpoint), and what resetting one here goes back to.
  const classes = infos.map((i) => i.dclass).filter(Boolean);
  const resetTip =
    bp === 'phone'
      ? 'back to Tablet’s or Desktop’s value'
      : bp === 'tablet'
        ? 'back to Desktop’s value'
        : undefined;
  const bpx = (ps) => {
    const marks =
      props.doc?.sheet && classes.length
        ? overrideMarks(props.doc.sheet, classes, ps, bp)
        : [];
    return {
      resetTip,
      ...(marks.length && api.resetBp
        ? {
            bps: marks,
            onBp: (id, act) =>
              act === 'go' ? api.showBp?.(id) : api.resetBp(id, ps),
          }
        : {}),
    };
  };
  const ov = (ps) => ({
    ...bpx(ps),
    ...(own &&
    props.component.onResetOwn &&
    ps.some((p) => own.props.includes(p))
      ? {
          over: true,
          onOver: () =>
            props.component.onResetOwn(
              ps.filter((p) => own.props.includes(p)).map((p) => 'style:' + p),
            ),
        }
      : {}),
  });
  // A field's value and what to do with it.
  const f = (prop, o = {}) => {
    const v = ex(prop);
    return {
      value: v === MIXED ? '' : v,
      mixed: mixed(prop),
      stepEach: (by, o) => api.stepEach([prop], by, o),
      ph: cv(prop),
      tone,
      onChange: (next, opt) =>
        api.style(prop, next, { ...opt, merge: opt?.merge && prop }),
      onReset: () => api.style(prop, ''),
      ...ov([prop]),
      ...o,
    };
  };
  const texty = infos.some((i) => i.text);
  return { ex, cv, bv, val, mixed, tone, paintOf, ov, f, texty, many };
}

/** The gradient filling a text's words, when one does. */
export function textGradient(ex) {
  if (ex('background-clip') !== 'text') return null;
  const css = ex('background-image');
  return (css && css !== MIXED && parseGradient(css)) || null;
}

/** A text's first gradient, from `p` as the picker starts one: across its
    words, ending in a softer colour rather than fading to nothing, which would
    lose the ends of them. */
export function firstTextGradient(p, vars) {
  const c = colorOf(p.stops[0]?.color, vars);
  if (!c) return p;
  return {
    ...p,
    angle: 90,
    stops: p.stops.map((x, i) =>
      i ? { ...x, color: fmtColor({ ...c, a: 0.5 }) } : x,
    ),
  };
}

/** A text's colour: its paint row, with the eye that hides it. */
export function TextFill({
  ex,
  val,
  mixed,
  api,
  vars,
  tone,
  paintOf,
  ov,
  computed,
}) {
  // The text colour, when the eye has hidden it.
  const offText = readOff(
    ex('--fd-off-color') && ex('--fd-off-color') !== MIXED
      ? ex('--fd-off-color')
      : '',
  );
  const textOff = offText.items[0]?.css || null;
  // Words filled with a gradient (typeDetails.js).
  const gradient = textGradient(ex);
  // How it reads on what's behind it (a11y.js).
  const chip =
    gradient || textOff || mixed('color')
      ? null
      : contrastChip({
          color: computed?.values?.color,
          behind: computed?.behind,
          size: parseFloat(computed?.values?.['font-size']),
          weight: parseFloat(computed?.values?.['font-weight']),
        });
  return (
    <Section title="Fill">
      <PaintRow
        paint={
          gradient || { type: 'solid', color: textOff || paintOf('color') }
        }
        kinds={textOff ? ['solid'] : ['solid', 'linear', 'radial']}
        onVar={api.page.setVar}
        mixed={!textOff && !gradient && mixed('color')}
        off={!!textOff}
        placeholder={!gradient && (!ex('color') || ex('color') === MIXED)}
        tone={tone}
        vars={vars}
        tip="Text colour"
        {...ov(['color'])}
        onChange={(p, o) => {
          const merge = o?.merge && 'text-fill';
          if (p && p.type !== 'solid')
            return api.styles(
              gradientTextStyles(
                fmtGradient(gradient ? p : firstTextGradient(p, vars)),
              ),
              { ...o, merge },
            );
          if (gradient)
            return api.styles(plainTextStyles(p?.color || ''), { ...o, merge });
          return textOff
            ? api.style(
                '--fd-off-color',
                packOff([{ at: 0, css: p.color }], false),
              )
            : api.style('color', p?.color || '', {
                ...o,
                merge: o?.merge && 'color',
              });
        }}
        // Layers with different colours have no single colour to hide.
        onToggle={
          gradient || (!textOff && mixed('color'))
            ? undefined
            : () =>
                textOff
                  ? api.styles({
                      color: offText.page ? '' : textOff,
                      '--fd-off-color': '',
                    })
                  : api.styles({
                      color: 'transparent',
                      '--fd-off-color': packOff(
                        [{ at: 0, css: val('color') }],
                        !ex('color'),
                      ),
                    })
        }
        onRemove={
          gradient
            ? () => api.styles(plainTextStyles())
            : textOff
              ? () => api.styles({ color: '', '--fd-off-color': '' })
              : ex('color') && ex('color') !== MIXED
                ? () => api.style('color', '')
                : undefined
        }
      />
      {chip && (
        <div
          className={'fz-contrast' + (chip.grade === 'Low' ? ' is-low' : '')}
          style={{ gridColumn: '1 / -1' }}
        >
          <span>Contrast</span>
          <b>{chip.ratio}</b>
          <em>{chip.grade}</em>
          {chip.grade === 'Low' && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => api.style('color', readableColor(chip))}
            >
              Fix
            </button>
          )}
        </div>
      )}
    </Section>
  );
}

function HtmlInspector(props) {
  const { infos, computed, api, bp, vars, fonts, library, onSpacingHover } =
    props;
  const info = infos[0];
  const fields = useFields(props);
  const { ex, cv, bv, val, mixed, tone, ov, f, texty, many } = fields;
  return (
    <>
      <Header info={info} infos={infos} api={api} bp={bp} doc={props.doc} />
      {props.component && props.component.type !== 'none' && (
        <ComponentSection c={props.component} api={api} />
      )}
      {props.data && <DataSection d={props.data} />}
      {!many && api.form?.of() && <FormSection api={api} />}
      {!info.root && (
        <PositionSection
          {...props}
          info={info}
          ex={ex}
          cv={cv}
          val={val}
          f={f}
          many={many}
        />
      )}
      <LayoutSection
        {...props}
        info={info}
        ex={ex}
        cv={cv}
        bv={bv}
        val={val}
        f={f}
        mx={mixed}
        many={many}
        onSpacingHover={onSpacingHover}
        ov={ov}
      />
      <AppearanceSection
        {...props}
        info={info}
        ex={ex}
        cv={cv}
        bv={bv}
        val={val}
        f={f}
        mx={mixed}
        ov={ov}
      />
      {texty && (
        <TextSection
          {...props}
          info={info}
          ex={ex}
          cv={cv}
          bv={bv}
          val={val}
          f={f}
          mx={mixed}
          fonts={fonts}
          ov={ov}
        />
      )}
      {texty && (
        <TextFill {...fields} api={api} vars={vars} computed={computed} />
      )}
      {/* (Words filled with a gradient have no box of their own to paint.) */}
      {!(texty && ex('background-clip') === 'text') && (
        <BackgroundSection
          {...props}
          title={texty ? 'Background' : 'Fill'}
          ex={ex}
          cv={cv}
          bv={bv}
          mx={mixed}
          tone={tone}
          library={library}
          ov={ov}
        />
      )}
      <StrokeSection
        {...props}
        ex={ex}
        cv={cv}
        bv={bv}
        val={val}
        f={f}
        tone={tone}
      />
      {!info.root &&
        api.shader &&
        !texty &&
        !/^(img|video|svg|iframe|canvas|input|textarea|select|hr|br)$/.test(
          info.tag || '',
        ) && <ShaderSection infos={infos} api={api} vars={vars} />}
      {!info.root && (
        <SelectionColours computed={computed} api={api} vars={vars} />
      )}
      <EffectsSection {...props} ex={ex} cv={cv} texty={texty} tone={tone} />
      {/* Motion is Desktop's, Tablet's or Phone's (motion.js): at Large it's
          Desktop's, at Small phone Phone's. */}
      {!info.root && (
        <MotionSection
          infos={infos}
          api={api}
          bp={bp === 'large' ? 'base' : bp === 'small' ? 'phone' : bp}
          words
        />
      )}
      {!info.root && api.interact && (
        <InteractionsSection infos={infos} api={api} bp={props.bp} />
      )}
      {!info.root && !many && (
        <AccessSection key={info.id} info={info} api={api} />
      )}
      {!many && (
        <ContentSection
          info={info}
          computed={computed}
          api={api}
          library={library}
        />
      )}
      {!many && <CodeSection info={info} api={api} bp={bp} doc={props.doc} />}
    </>
  );
}

/** Several layers' gaps: even across or down, or tidied into rows. For layers
    placed freely; a stack they make up spaces them itself. */
function ArrangeBar({ api }) {
  const free = !!api.canArrange?.();
  const stack = free ? null : api.stackOf?.();
  return (
    <div className="fz-alignbar fz-arrange" style={{ gridColumn: '1 / 3' }}>
      <IconBtn
        icon="dist-h"
        tip="Distribute across"
        disabled={!free && stack?.axis !== 'x'}
        onClick={() => api.arrange('x')}
      />
      <IconBtn
        icon="dist-v"
        tip="Distribute down"
        disabled={!free && stack?.axis !== 'y'}
        onClick={() => api.arrange('y')}
      />
      <span className="fz-sep" />
      <IconBtn
        icon="tidy"
        tip="Tidy up"
        disabled={!free}
        onClick={() => api.arrange('tidy')}
      />
    </div>
  );
}

/** A shader's tile in the picker: one frame of it, drawn once. */
function ShaderTile({ name, on, onPick }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawShaderTile(ref.current, name);
  }, [name]);
  return (
    <button
      type="button"
      className={'fz-shadertile' + (on ? ' on' : '')}
      aria-pressed={!!on}
      onClick={() => onPick(name)}
    >
      <canvas ref={ref} width={200} height={140} aria-hidden="true" />
      <span>{SHADERS[name].label}</span>
    </button>
  );
}

/** A frame's animated background (shaders.js): a row as Motion's are, with
    the presets to pick from as tiles, and its colours, speed, size and grain. */
export function MeshPoints({ s, change, vars }) {
  const [picked, select] = useState(0);
  const selected = Math.min(picked, s.colors.length - 1);
  const [cols, rows] = s.grid || [2, 2];
  const points = s.points || [0.2, 0.2, 0.8, 0.2, 0.2, 0.8, 0.8, 0.8];
  const resize = (axis, insert) => {
    const next = editGrid({ ...s, points }, axis, selected, insert);
    const x = selected % cols,
      y = Math.floor(selected / cols);
    select(
      Math.min(next.grid[1] - 1, y + (axis === 1 && insert ? 1 : 0)) *
        next.grid[0] +
        Math.min(next.grid[0] - 1, x + (axis === 0 && insert ? 1 : 0)),
    );
    change(next);
  };
  const canvas = useRef(null);
  const [curves, setCurves] = useState(true);
  const [side, setSide] = useState(1);
  const geo = meshControls([cols, rows], points, s.handles);
  const [sx, sy] = geo.point(selected);
  const sides = ['Left', 'Right', 'Top', 'Bottom'];
  const enabled = [
    selected % cols > 0,
    selected % cols < cols - 1,
    selected >= cols,
    selected + cols < s.colors.length,
  ];
  const activeSide = enabled[side] ? side : enabled.indexOf(true);
  const limits = (n) =>
    Math.min(4, Math.max(-4, Math.round(n * 10000) / 10000));
  const adjust = (d, pair, merge = true) => {
    const map = new Map(geo.values);
    if (pair) map.set(selected * 4 + d, pair.map(limits));
    else if (d != null) map.delete(selected * 4 + d);
    else sides.forEach((_, k) => map.delete(selected * 4 + k));
    change({ handles: map.size ? asHandles(map) : undefined }, { merge });
  };
  useEffect(() => {
    const c = canvas.current;
    if (!c || !s.grid) return;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const swatches = c.parentElement.querySelectorAll('[data-mesh-color]');
    const colors = Array.from(swatches, (el) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = getComputedStyle(el).backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data, (x) => x / 255);
    });
    if (colors.length === s.colors.length)
      drawGrid(ctx, s.grid, points, colors, s.grain, s.handles);
  }, [s]);
  const lines = [],
    arms = [];
  const xy = (p) => p.map((c) => c * 100).join(',');
  for (let i = 0; i < points.length / 2; i++)
    for (const [j, d] of [
      [i % cols < cols - 1 ? i + 1 : -1, 1],
      [i + cols, 3],
    ])
      if (j >= 0 && j < points.length / 2)
        lines.push(
          'M' +
            xy(geo.point(i)) +
            'C' +
            xy(geo.control(i, d)) +
            ' ' +
            xy(geo.control(j, d - 1)) +
            ' ' +
            xy(geo.point(j)),
        );
  const show = !!s.grid && curves;
  const thumb = (d) =>
    geo.control(selected, d).map((t) => Math.max(0, Math.min(1, t)));
  if (show)
    sides.forEach((_, d) => {
      if (enabled[d]) arms.push('M' + xy([sx, sy]) + 'L' + xy(thumb(d)));
    });
  const arrows = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  const move = (i, x, y) => {
    const next = points.slice();
    next.splice(
      i * 2,
      2,
      ...[x, y].map((v) =>
        Math.max(0, Math.min(1, Math.round(v * 1000) / 1000)),
      ),
    );
    change({ points: next }, { merge: true });
  };
  return (
    <div style={{ gridColumn: '1/-1' }}>
      <div
        style={{
          position: 'relative',
          height: s.grid ? 170 : 130,
          margin: '14px 11px 18px',
          borderRadius: 6,
          background: s.colors
            .slice(0, 16)
            .map(
              (c, i) =>
                `radial-gradient(ellipse at ${points[i * 2] * 100}% ${points[i * 2 + 1] * 100}%, ${c}, transparent 82%)`,
            )
            .join(','),
        }}
      >
        {s.grid && (
          <canvas
            ref={canvas}
            width="456"
            height="340"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 6,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          />
        )}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          <path
            d={lines.join('')}
            fill="none"
            stroke="#15163299"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={lines.join('')}
            fill="none"
            stroke="#ffffffbf"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={arms.join('')}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={arms.join('')}
            fill="none"
            stroke="#4338ca"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {show &&
          sides.map((name, d) => {
            if (!enabled[d]) return null;
            const [x, y] = thumb(d);
            const title = name + ' Bézier handle';
            return (
              <button
                type="button"
                key={name}
                aria-label={title}
                title={title + ' · Arrow keys to nudge, double-click to reset'}
                style={{
                  position: 'absolute',
                  zIndex: 3,
                  left: x * 100 + '%',
                  top: y * 100 + '%',
                  width: 11,
                  height: 11,
                  border: '1.5px solid #4338ca',
                  borderRadius: 3,
                  background: geo.values.has(4 * selected + d)
                    ? '#6055ff'
                    : 'white',
                  boxShadow: '0 0 0 1px white',
                  padding: 0,
                  transform: 'translate(-50%,-50%) rotate(45deg)',
                  cursor: 'crosshair',
                  touchAction: 'none',
                }}
                onFocus={() => setSide(d)}
                onDoubleClick={() => adjust(d, null, false)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSide(d);
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const r =
                    e.currentTarget.parentElement.getBoundingClientRect();
                  adjust(d, [
                    (e.clientX - r.left) / r.width - sx,
                    (e.clientY - r.top) / r.height - sy,
                  ]);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Delete' || e.key === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    adjust(d, null, false);
                    return;
                  }
                  const delta = arrows[e.key];
                  if (!delta) return;
                  e.preventDefault();
                  e.stopPropagation();
                  adjust(
                    d,
                    geo
                      .offset(selected, d)
                      .map(
                        (v, k) => v + delta[k] * (e.shiftKey ? 0.05 : 0.005),
                      ),
                  );
                }}
              />
            );
          })}
        {s.colors.map((c, i) => (
          <button
            type="button"
            key={i}
            data-mesh-color={i}
            aria-label={'Mesh point ' + (i + 1)}
            style={{
              position: 'absolute',
              top: points[2 * i + 1] * 100 + '%',
              left: points[2 * i] * 100 + '%',
              width: Math.min(18, Math.max(6, 120 / Math.max(cols, rows))),
              aspectRatio: '1',
              zIndex: i === selected ? 1 : 0,
              outline: i === selected ? '2px solid #5b52ff' : undefined,
              padding: 0,
              border: '2px solid white',
              boxShadow: '0 0 0 1px #0007',
              borderRadius: '50%',
              transform: 'translate(-50%,-50%)',
              background: c,
              touchAction: 'none',
              cursor: 'grab',
            }}
            onFocus={() => select(i)}
            aria-pressed={i === selected}
            onKeyDown={(e) => {
              const delta = arrows[e.key];
              if (!delta) return;
              e.stopPropagation();
              e.preventDefault();
              move(
                i,
                points[2 * i] + delta[0] * 0.01,
                points[2 * i + 1] + delta[1] * 0.01,
              );
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              select(i);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const r = e.currentTarget.parentElement.getBoundingClientRect();
              move(
                i,
                (e.clientX - r.left) / r.width,
                (e.clientY - r.top) / r.height,
              );
            }}
          />
        ))}
      </div>
      {s.grid && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: 6,
            marginBottom: 10,
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            className="btn btn-sm"
            aria-label="Bézier handles"
            aria-pressed={curves}
            onClick={() => setCurves((v) => !v)}
          >
            {curves ? 'Hide handles' : 'Show handles'}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!sides.some((_, k) => geo.values.has(selected * 4 + k))}
            aria-label="Reset point handles"
            onClick={() => adjust(null, null, false)}
          >
            Reset point
          </button>
          {show && (
            <div
              style={{
                gridColumn: '1/-1',
                display: 'flex',
                gap: 6,
                alignItems: 'center',
                fontSize: 12,
              }}
            >
              <select
                aria-label="Handle direction"
                value={activeSide}
                onChange={(e) => setSide(Number(e.target.value))}
              >
                {sides.map(
                  (side, k) =>
                    enabled[k] && (
                      <option key={side} value={k}>
                        {side}
                      </option>
                    ),
                )}
              </select>
              {['X', 'Y'].map((name, k) => (
                <label
                  key={name}
                  style={{
                    display: 'flex',
                    minWidth: 0,
                    gap: 3,
                    alignItems: 'center',
                  }}
                >
                  {name}
                  <input
                    type="number"
                    step="0.01"
                    min="-4"
                    max="4"
                    style={{
                      minWidth: 0,
                      width: '100%',
                      font: 'inherit',
                      color: 'inherit',
                      background: 'var(--surface-2)',
                      padding: 4,
                      borderRadius: 5,
                      border: 'none',
                    }}
                    aria-label={sides[activeSide] + ' handle ' + name}
                    key={selected + '-' + activeSide + '-' + k}
                    ref={(el) => {
                      if (el && document.activeElement !== el)
                        el.value = Number(
                          geo.offset(selected, activeSide)[k].toFixed(4),
                        );
                    }}
                    onBlur={(e) => {
                      e.currentTarget.value = Number(
                        geo.offset(selected, activeSide)[k].toFixed(4),
                      );
                    }}
                    onChange={(e) => {
                      const val = e.target.valueAsNumber;
                      if (Number.isFinite(val))
                        adjust(
                          activeSide,
                          geo
                            .offset(selected, activeSide)
                            .map((v, idx) => (k === idx ? val : v)),
                        );
                    }}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto auto',
          gap: 6,
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        {['Column', 'Row'].map((name, i) => (
          <div key={name} style={{ display: 'contents' }}>
            <span>
              {name}s · {[cols, rows][i]}
            </span>
            {[false, true].map((add) => (
              <button
                type="button"
                className="btn btn-sm"
                key={String(add)}
                aria-label={(add ? 'Add ' : 'Remove ') + name.toLowerCase()}
                disabled={add ? [cols, rows][i] >= 64 : [cols, rows][i] <= 2}
                onClick={() => resize(i, add)}
              >
                {add ? '+' : '−'}
              </button>
            ))}
          </div>
        ))}
      </div>
      {s.grid && (
        <>
          <label>
            Point{' '}
            <select
              aria-label="Select mesh point"
              value={selected}
              onChange={(e) => select(Number(e.target.value))}
            >
              {s.colors.map((c, i) => (
                <option key={i} value={i}>
                  {i + 1} · {Math.floor(i / cols) + 1}, {(i % cols) + 1}
                </option>
              ))}
            </select>
          </label>
          <PaintRow
            key={selected}
            paint={{ type: 'solid', color: s.colors[selected] }}
            tip="Point colour"
            vars={vars}
            onChange={(p, o) => {
              if (p?.type === 'solid') {
                const colors = s.colors.slice();
                colors[selected] = p.color.replace(/\s*,\s*/g, ',');
                change({ colors }, o);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              change({
                points: points.map((_, i) =>
                  i % 2
                    ? Math.floor(i / 2 / cols) / (rows - 1)
                    : (Math.floor(i / 2) % cols) / (cols - 1),
                ),
              })
            }
          >
            Align grid
          </button>
        </>
      )}
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => {
          select(0);
          change({
            grid: undefined,
            handles: undefined,
            colors: s.grid
              ? [
                  s.colors[0],
                  s.colors[cols - 1],
                  s.colors.at(-cols),
                  s.colors.at(-1),
                ]
              : s.colors,
            points: s.points ? undefined : points,
          });
        }}
      >
        {s.points ? 'Restore animated mesh' : 'Use draggable points'}
      </button>
    </div>
  );
}
export function ShaderSection({ infos, api, vars }) {
  const value = attrOf(infos[0], 'data-fil-shader');
  const on = value != null;
  const [pick, setPick] = useState(null);
  const [set, setSet] = useState(null);
  const s = on ? resolveShader(value) : null;
  const own = on ? parseShader(value).own : {};
  const change = (patch, o) =>
    api.shader(
      formatShader(s.preset, { ...own, colors: s.colors, ...patch }),
      o,
    );
  const preview = () => setTimeout(() => api.shaderPreview?.(), 80);
  const tiles = pick && (
    <Popover
      anchor={pick}
      title="Shader"
      onClose={() => setPick(null)}
      width={300}
    >
      <div className="fz-shadertiles">
        {Object.keys(SHADERS).map((name) => (
          <ShaderTile
            key={name}
            name={name}
            on={s?.preset === name}
            onPick={(n) => {
              // The preset's own colours: its look is most of what it is.
              api.shader(formatShader(n, {}));
              preview();
              setPick(null);
            }}
          />
        ))}
      </div>
    </Popover>
  );
  if (!on)
    return (
      <Section
        title="Shader"
        actions={
          <IconBtn
            icon="plus"
            tip="Add a shader"
            onClick={(e) => setPick(e.currentTarget.getBoundingClientRect())}
          />
        }
      >
        {tiles}
      </Section>
    );
  return (
    <Section title="Shader">
      <div className="fz-effect" style={{ gridColumn: '1 / -1' }}>
        <div className="fz-field fz-eff set">
          <button
            type="button"
            className="fz-eff-set"
            aria-label="Shader settings"
            data-tip="Settings"
            onClick={(e) =>
              setSet(e.currentTarget.closest('.fz-eff').getBoundingClientRect())
            }
          >
            <Icon name="sparkle" />
          </button>
          <button
            type="button"
            className="fz-eff-kind fz-motion"
            data-tip="Preset"
            onClick={(e) => setPick(e.currentTarget.getBoundingClientRect())}
          >
            <b>{shaderLabel(value)}</b>
            <Icon name="chev-d" />
          </button>
          {api.shaderPreview && (
            <button
              type="button"
              className="fz-eye"
              aria-label="Preview shader"
              data-tip="Preview"
              onClick={() => api.shaderPreview()}
            >
              <Icon name="play" />
            </button>
          )}
        </div>
        <IconBtn icon="minus" tip="Remove" onClick={() => api.shader(null)} />
      </div>
      {tiles}
      {set && (
        <Popover
          anchor={set}
          title={shaderLabel(value)}
          onClose={() => setSet(null)}
          width={s.preset === 'mesh' ? 312 : 260}
        >
          <div className="fz-popgrid">
            {s.preset === 'mesh' && (
              <MeshPoints s={s} change={change} vars={vars} />
            )}
            {!s.grid && <Label>Colours</Label>}
            {!s.grid &&
              s.colors.map((c, i) => (
                <PaintRow
                  key={i}
                  paint={{ type: 'solid', color: c }}
                  tip="Colour"
                  vars={vars}
                  onChange={(p, o) => {
                    if (p?.type !== 'solid') return;
                    const next = [...s.colors];
                    next[i] = p.color.replace(/\s*,\s*/g, ',');
                    change({ colors: next }, o);
                  }}
                />
              ))}
            {!s.grid && (
              <>
                <Label>Movement</Label>
                <Field
                  prefix="Speed"
                  tip="Speed"
                  col="a"
                  numeric
                  unit=""
                  step={0.05}
                  min={0}
                  max={3}
                  value={String(s.speed)}
                  onChange={(v, o) => change({ speed: parseFloat(v) || 0 }, o)}
                />
                <Field
                  prefix="Size"
                  tip="Size"
                  col="b"
                  numeric
                  unit=""
                  step={0.1}
                  min={0.2}
                  max={6}
                  value={String(s.scale)}
                  onChange={(v, o) => change({ scale: parseFloat(v) || 1 }, o)}
                />
              </>
            )}
            <Field
              prefix="Grain"
              tip="Grain"
              col="a"
              numeric
              unit=""
              step={0.05}
              min={0}
              max={1}
              value={String(s.grain)}
              onChange={(v, o) => change({ grain: parseFloat(v) || 0 }, o)}
            />
          </div>
        </Popover>
      )}
    </Section>
  );
}

/** Every colour the selection and what's inside it use, each a row: changing
    one changes it everywhere in the selection, as Figma's Selection colours
    do. */
function SelectionColours({ computed, api, vars }) {
  // (Held while it's edited: the list reads again as the colour changes.)
  const [held, setHeld] = useState(null);
  useEffect(() => setHeld(null), [computed?.id]);
  const list = computed?.colours;
  if (!list?.length) return null;
  // The one being changed stays in its row, however the list reads it back.
  const same = (a, b) => {
    const x = parseColor(a),
      y = parseColor(b);
    return (
      !!x &&
      !!y &&
      x.r === y.r &&
      x.g === y.g &&
      x.b === y.b &&
      (x.a ?? 1) === (y.a ?? 1)
    );
  };
  const rest = held ? list.filter((c) => !same(c.color, held.color)) : list;
  const rows = held
    ? [...rest.slice(0, held.i), held, ...rest.slice(held.i)]
    : list;
  return (
    <Section title="Selection colours">
      {rows.slice(0, 12).map((c, i) => (
        <PaintRow
          key={i}
          paint={{ type: 'solid', color: c.color }}
          tip="Selection colour"
          vars={vars}
          onChange={(p, o) => {
            if (p?.type !== 'solid') return;
            setHeld({ color: p.color, uses: c.uses, i });
            api.colourUses(c.uses, p.color, o);
          }}
        />
      ))}
      {list.length > 12 && (
        <p className="fz-varnote">And {list.length - 12} more</p>
      )}
    </Section>
  );
}

function PositionSection({ info, computed, api, ex, cv, val, f, many }) {
  const position = val('position') || 'static';
  const placed = /^(absolute|fixed)$/.test(position);
  const r = computed?.rect,
    pr = computed?.prect,
    o = computed?.origin;
  const parent = computed?.parent || {};
  const flex = /flex/.test(parent.display || '');
  const grid = /grid/.test(parent.display || '');
  const fills = r && pr && r[2] >= pr[2] - 1;
  // Alignment within the parent, as Figma's: an absolute layer moves; a
  // layer in a stack aligns itself (or takes up the slack with margins);
  // one in the page's flow centres or sides itself with margins.
  const align = (dir) => {
    const horiz = 'lcr'.includes(dir);
    // Several placed freely line up with one another.
    if (many && api.canArrange?.()) return api.arrange(dir);
    if (placed) {
      if (!r || !o) return;
      const free = horiz ? o[2] - r[2] : o[3] - r[3];
      const at = { l: 0, c: free / 2, r: free, t: 0, m: free / 2, b: free }[
        dir
      ];
      return api.styles(
        horiz
          ? { left: round(at), right: 'auto' }
          : { top: round(at), bottom: 'auto' },
      );
    }
    if (flex) {
      const row = /^row/.test(parent.dir || 'row');
      if (horiz === row) {
        const [a, b] = horiz
          ? ['margin-left', 'margin-right']
          : ['margin-top', 'margin-bottom'];
        const m = {
          l: ['0px', 'auto'],
          t: ['0px', 'auto'],
          c: ['auto', 'auto'],
          m: ['auto', 'auto'],
          r: ['auto', '0px'],
          b: ['auto', '0px'],
        }[dir];
        return api.styles({ [a]: m[0], [b]: m[1] });
      }
      return api.style(
        'align-self',
        {
          l: 'flex-start',
          t: 'flex-start',
          c: 'center',
          m: 'center',
          r: 'flex-end',
          b: 'flex-end',
        }[dir],
      );
    }
    if (grid)
      return horiz
        ? api.style('justify-self', { l: 'start', c: 'center', r: 'end' }[dir])
        : api.style('align-self', { t: 'start', m: 'center', b: 'end' }[dir]);
    if (!horiz) return;
    const m = { l: ['0px', 'auto'], c: ['auto', 'auto'], r: ['auto', '0px'] }[
      dir
    ];
    api.styles({ 'margin-left': m[0], 'margin-right': m[1] });
  };
  const flowV = !placed && !flex && !grid;
  const tipOf = (dir, name) =>
    flowV && !'lcr'.includes(dir)
      ? `${name}: only in a stack or when absolute`
      : flowV && fills
        ? `${name}: it fills its parent; Hug or a width first`
        : name;
  const offX = r && pr ? r[0] - pr[0] : null,
    offY = r && pr ? r[1] - pr[1] : null;
  const absolute = () => {
    if (placed) {
      const keep = ex('position') && ex('position') !== MIXED;
      return api.styles({
        position: keep ? '' : 'static',
        left: '',
        top: '',
        right: '',
        bottom: '',
      });
    }
    if (!r || !o) return;
    // Its size stays as it was in the layout.
    const inner =
      cv('box-sizing') === 'content-box'
        ? px(cv('padding-left')) +
          px(cv('padding-right')) +
          px(cv('border-left-width')) +
          px(cv('border-right-width'))
        : 0;
    api.styles({
      position: 'absolute',
      left: round(r[0] - o[0]),
      top: round(r[1] - o[1]),
      width: round(r[2] - inner),
    });
  };
  return (
    <Section
      title="Position"
      actions={
        <HeadMenu
          tip="How it's placed"
          label={
            {
              static: 'Auto',
              relative: 'Relative',
              absolute: 'Absolute',
              fixed: 'Fixed',
              sticky: 'Sticky',
            }[position] || 'Auto'
          }
          items={[
            {
              label: 'Auto (in the flow)',
              v: 'static',
              on: position === 'static',
            },
            { label: 'Relative', v: 'relative', on: position === 'relative' },
            { label: 'Absolute', v: 'absolute', on: position === 'absolute' },
            {
              label: 'Fixed to the screen',
              v: 'fixed',
              on: position === 'fixed',
            },
            { label: 'Sticky', v: 'sticky', on: position === 'sticky' },
          ]}
          onPick={(v) =>
            v === 'absolute' && !placed ? absolute() : api.style('position', v)
          }
        />
      }
    >
      <div className="fz-alignbar" style={{ gridColumn: '1 / 3' }}>
        {[
          ['l', 'al-l', 'Align left'],
          ['c', 'al-c', 'Align horizontal centres'],
          ['r', 'al-r', 'Align right'],
        ].map(([d, icon, tip]) => (
          <IconBtn
            key={d}
            icon={icon}
            tip={tipOf(d, tip)}
            disabled={flowV && fills}
            onClick={() => align(d)}
          />
        ))}
        <span className="fz-sep" />
        {[
          ['t', 'al-t', 'Align top'],
          ['m', 'al-m', 'Align vertical centres'],
          ['b', 'al-b', 'Align bottom'],
        ].map(([d, icon, tip]) => (
          <IconBtn
            key={d}
            icon={icon}
            tip={tipOf(d, tip)}
            disabled={flowV}
            onClick={() => align(d)}
          />
        ))}
      </div>
      {many && <ArrangeBar api={api} />}
      {placed ? (
        <>
          <Field prefix="X" tip="X (left)" col="a" {...f('left')} />
          <Field prefix="Y" tip="Y (top)" col="b" {...f('top')} />
        </>
      ) : (
        <>
          <Field
            prefix="X"
            tip="X · placed by the layout; make it absolute to move it freely"
            col="a"
            disabled
            value=""
            ph={offX == null ? '' : String(Math.round(offX))}
            onChange={() => {}}
          />
          <Field
            prefix="Y"
            tip="Y · placed by the layout; make it absolute to move it freely"
            col="b"
            disabled
            value=""
            ph={offY == null ? '' : String(Math.round(offY))}
            onChange={() => {}}
          />
        </>
      )}
      <IconBtn
        icon="absolute"
        col="c"
        on={placed}
        tip={
          placed
            ? 'Back into the layout'
            : 'Absolute position: take it out of the layout'
        }
        onClick={absolute}
        disabled={many && !placed}
      />
      <Field
        icon="angle"
        tip="Rotation"
        numeric
        col="a"
        unit=""
        suffix="°"
        value={num(ex('rotate') === MIXED ? '' : ex('rotate'))}
        mixed={ex('rotate') === MIXED}
        ph={cv('rotate') === 'none' ? '0' : num(cv('rotate'))}
        tone={f('rotate').tone}
        onChange={(v, o2) =>
          api.style('rotate', v === '' ? '' : `${parseFloat(v) || 0}deg`, {
            ...o2,
            merge: o2?.merge && 'rotate',
          })
        }
        onReset={() => api.style('rotate', '')}
      />
      {position !== 'static' && (
        <Field
          icon="z-order"
          tip="Layer order (z-index)"
          col="b"
          unit=""
          {...f('z-index')}
          ph={cv('z-index') === 'auto' ? 'Auto' : cv('z-index')}
        />
      )}
    </Section>
  );
}

/** Width or height: Fixed, Hug contents or Fill container. */
function useSizing({ ex, cv, val, computed, api, info }) {
  const parent = computed?.parent || {};
  const flex = /flex/.test(parent.display || '');
  const row = /^row/.test(parent.dir || 'row');
  const r = computed?.rect;
  const modeOf = (axis) => {
    const prop = axis === 'w' ? 'width' : 'height';
    const v = ex(prop);
    if (v === MIXED) return 'mixed';
    const main = flex && (axis === 'w') === row;
    const grow = parseFloat(val('flex-grow')) > 0;
    if (main && grow) return 'fill';
    if (v === '100%') return 'fill';
    if (/^(fit|max|min)-content/.test(v)) return 'hug';
    if (v && v !== 'auto') return 'fixed';
    if (flex && !main) {
      const self = val('align-self');
      const items = parent.align;
      if (
        self === 'stretch' ||
        ((self === 'auto' || self === 'normal' || !self) &&
          (items === 'stretch' || items === 'normal'))
      )
        return v ? 'hug' : 'fill';
    }
    if (
      axis === 'w' &&
      !flex &&
      /^(block|flex|grid|table|list-item|flow-root)$/.test(cv('display')) &&
      !/^(absolute|fixed)$/.test(val('position'))
    )
      return 'fill';
    // Set elsewhere in the page's CSS: what it computes to.
    return 'hug';
  };
  const set = (axis, mode) => {
    const prop = axis === 'w' ? 'width' : 'height';
    const main = flex && (axis === 'w') === row;
    const grow = parseFloat(val('flex-grow')) > 0;
    const size = r ? Math.round(axis === 'w' ? r[2] : r[3]) : null;
    if (mode === 'fixed' && size != null)
      return api.styles({
        [prop]: size + 'px',
        ...(main && grow ? { 'flex-grow': '0' } : {}),
      });
    if (mode === 'hug')
      return api.styles({
        [prop]: axis === 'w' ? 'fit-content' : 'auto',
        ...(main && grow ? { 'flex-grow': '0' } : {}),
      });
    if (mode === 'fill') {
      if (main)
        return api.styles({
          'flex-grow': '1',
          'flex-basis': '0%',
          [prop]: 'auto',
          [axis === 'w' ? 'min-width' : 'min-height']: '0px',
        });
      if (flex) return api.styles({ 'align-self': 'stretch', [prop]: 'auto' });
      return api.styles({
        [prop]:
          axis === 'w' && /^(block|flex|grid)$/.test(cv('display'))
            ? 'auto'
            : '100%',
      });
    }
  };
  void info;
  return { modeOf, set };
}

function SizeFields({
  ex,
  cv,
  f,
  sizing,
  computed,
  api,
  tone,
  ov = () => ({}),
}) {
  const [extra, setExtra] = useState({});
  const r = computed?.rect;
  const field = (axis) => {
    const prop = axis === 'w' ? 'width' : 'height';
    const mode = sizing.modeOf(axis);
    const word = mode === 'hug' ? 'Hug' : mode === 'fill' ? 'Fill' : undefined;
    const now = r ? Math.round(axis === 'w' ? r[2] : r[3]) : '';
    const name = axis === 'w' ? 'width' : 'height';
    return (
      <Field
        prefix={axis === 'w' ? 'W' : 'H'}
        tip={axis === 'w' ? 'Width' : 'Height'}
        col={axis === 'w' ? 'a' : 'b'}
        value={mode === 'fixed' ? ex(prop) : ''}
        mixed={mode === 'mixed'}
        ph={String(now)}
        display={word}
        tone={
          word && (ex(prop) || ex('flex-grow') || ex('align-self'))
            ? tone
            : undefined
        }
        onChange={(v, o) =>
          api.style(prop, v, { ...o, merge: o?.merge && prop })
        }
        onReset={() => api.style(prop, '')}
        {...ov([
          prop,
          ...(axis === 'w'
            ? ['flex-grow', 'flex-basis', 'min-width', 'align-self']
            : ['min-height']),
        ])}
        menu={[
          {
            label: `Fixed ${name}`,
            sub: now ? `${now}` : undefined,
            v: 'fixed',
            on: mode === 'fixed',
          },
          { label: 'Hug contents', v: 'hug', on: mode === 'hug' },
          { label: 'Fill container', v: 'fill', on: mode === 'fill' },
          { sep: true },
          {
            label: `Add min ${name}`,
            v: 'min',
            on:
              !!extra['min-' + name] ||
              !!(ex('min-' + name) && ex('min-' + name) !== MIXED),
          },
          {
            label: `Add max ${name}`,
            v: 'max',
            on:
              !!extra['max-' + name] ||
              !!(ex('max-' + name) && ex('max-' + name) !== MIXED),
          },
        ]}
        onMenu={(v) => {
          if (v === 'min' || v === 'max')
            return setExtra((e) => ({
              ...e,
              [`${v}-${name}`]: !e[`${v}-${name}`],
            }));
          sizing.set(axis, v);
        }}
      />
    );
  };
  const ratio = ex('aspect-ratio');
  const lim = (p, label) =>
    (extra[p] || (ex(p) && ex(p) !== MIXED)) && (
      <Field
        key={p}
        prefix={label}
        tip={p.replace('-', ' ')}
        col={p.endsWith('width') ? 'a' : 'b'}
        {...f(p)}
        ph={cv(p) === 'none' || cv(p) === '0px' ? '' : cv(p)}
      />
    );
  return (
    <>
      {field('w')}
      {field('h')}
      <IconBtn
        icon="link"
        col="c"
        on={!!ratio && ratio !== MIXED && ratio !== 'auto'}
        tip={
          ratio && ratio !== MIXED
            ? `Keeps its shape (${ratio}) · click to free it`
            : 'Keep its shape (aspect ratio)'
        }
        onClick={() =>
          api.style(
            'aspect-ratio',
            ratio && ratio !== MIXED
              ? ''
              : r
                ? `${Math.round(r[2])} / ${Math.round(r[3])}`
                : '',
          )
        }
      />
      {lim('min-width', 'Min W')}
      {lim('min-height', 'Min H')}
      {lim('max-width', 'Max W')}
      {lim('max-height', 'Max H')}
    </>
  );
}

/** Nine dots: where a stack's children sit along and across it. */
function AlignGrid({ dir, justify, align, onChange, between }) {
  const col = /^column/.test(dir || '');
  const J = ['flex-start', 'center', 'flex-end'];
  const norm = (v) =>
    v === 'start' || v === 'left'
      ? 'flex-start'
      : v === 'end' || v === 'right'
        ? 'flex-end'
        : v === 'normal' || v === 'stretch' || v === 'baseline'
          ? 'flex-start'
          : v;
  const ji = J.indexOf(norm(justify)),
    ai = J.indexOf(norm(align));
  return (
    <div
      className={
        'fz-align' + (col ? ' col' : ' row') + (between ? ' between' : '')
      }
      role="group"
      aria-label="Alignment"
      style={{ gridColumn: '1', gridRow: 'span 2' }}
    >
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => {
          // Along the stack is justify; across it is align.
          const along = col ? r : c,
            across = col ? c : r;
          const on = (between ? true : ji === along) && ai === across;
          return (
            <button
              key={r + '-' + c}
              type="button"
              className={on ? 'on' : undefined}
              aria-pressed={on}
              aria-label={`${['Top', 'Middle', 'Bottom'][r]} ${['left', 'center', 'right'][c]}`}
              data-tip={`${['Top', 'Middle', 'Bottom'][r]} ${['left', 'centre', 'right'][c]}`}
              onClick={() => onChange(J[along], J[across])}
            >
              <span />
            </button>
          );
        }),
      )}
    </div>
  );
}

/** Four sides as one pair of fields (left and right, top and bottom), or
    each on its own. */
function Sides({
  kind,
  ex,
  cv,
  bv = () => null,
  mx,
  api,
  tone,
  open,
  setOpen,
  iconH,
  iconV,
  tipH,
  tipV,
  onHover,
  vars,
  ov = () => ({}),
}) {
  const p = (s) => `${kind}-${s}`;
  const pair = (a, b) => {
    const va = ex(p(a)),
      vb = ex(p(b));
    if (va === MIXED || vb === MIXED || va !== vb)
      return {
        value: '',
        mixed: !!(va || vb),
        ph: cv(p(a)) === cv(p(b)) ? cv(p(a)) : '',
      };
    if (mx(p(a)) || mx(p(b)))
      return {
        value: va,
        mixed: true,
        ph: '',
        stepEach: (by, o) => api.stepEach([p(a), p(b)], by, o),
      };
    return { value: va, ph: cv(p(a)) };
  };
  const setPair = (a, b) => (v, o) =>
    api.styles({ [p(a)]: v, [p(b)]: v }, { ...o, merge: o?.merge && kind + a });
  const one = (s, col, icon) => {
    const v = ex(p(s));
    return (
      <Field
        key={s}
        icon={icon}
        tip={`${kind[0].toUpperCase() + kind.slice(1)} ${s}`}
        col={col}
        tone={tone}
        value={v === MIXED ? '' : v}
        mixed={mx(p(s))}
        stepEach={(by, o) => api.stepEach([p(s)], by, o)}
        ph={cv(p(s))}
        onChange={(val, o) =>
          api.style(p(s), val, { ...o, merge: o?.merge && p(s) })
        }
        onReset={() => api.style(p(s), '')}
        vars={vars}
        varKind="space"
        bound={bv(p(s === 'right' ? 'left' : s === 'bottom' ? 'top' : s))}
        {...ov([p(s), kind])}
      />
    );
  };
  // Its spacing variables, set or the page's.
  const sp = { vars, varKind: 'space' };
  return (
    <div
      className="fz-sub"
      style={{ gridColumn: '1 / -1' }}
      onPointerEnter={onHover && (() => onHover(true))}
      onPointerLeave={onHover && (() => onHover(false))}
    >
      {open ? (
        <>
          {one('left', 'a', 'pad-l')}
          {one('top', 'b', 'pad-t')}
          <IconBtn
            icon="corners"
            col="c"
            on
            tip={`One value per side · click to join them`}
            onClick={() => setOpen(false)}
          />
          {one('right', 'a', 'pad-r')}
          {one('bottom', 'b', 'pad-b')}
        </>
      ) : (
        <>
          <Field
            icon={iconH}
            tip={tipH}
            col="a"
            tone={tone}
            {...pair('left', 'right')}
            {...sp}
            bound={bv(p('left'))}
            {...ov([p('left'), p('right'), kind])}
            onChange={setPair('left', 'right')}
            onReset={() => api.styles({ [p('left')]: '', [p('right')]: '' })}
          />
          <Field
            icon={iconV}
            tip={tipV}
            col="b"
            tone={tone}
            {...pair('top', 'bottom')}
            {...sp}
            bound={bv(p('top'))}
            {...ov([p('top'), p('bottom'), kind])}
            onChange={setPair('top', 'bottom')}
            onReset={() => api.styles({ [p('top')]: '', [p('bottom')]: '' })}
          />
          <IconBtn
            icon="corners"
            col="c"
            tip={`${kind === 'padding' ? 'Padding' : 'Margin'} for each side`}
            onClick={() => setOpen(true)}
          />
        </>
      )}
    </div>
  );
}

function LayoutSection(props) {
  const {
    info,
    computed,
    api,
    bp,
    ex,
    cv,
    val,
    f,
    mx,
    many,
    onSpacingHover,
    vars,
    bv = () => null,
    ov = () => ({}),
  } = props;
  const tone = bp === 'base' ? 'set' : 'bp';
  const display = val('display');
  const flex = /flex/.test(display);
  const grid = /grid/.test(display);
  const auto = flex || grid;
  const sizing = useSizing(props);
  const [padEach, setPadEach] = useState(false);
  const [marEach, setMarEach] = useState(false);
  const parent = computed?.parent || {};
  const inGrid = /grid/.test(parent.display || '');
  const wrap = val('flex-wrap') === 'wrap';
  const dir = grid
    ? 'grid'
    : wrap
      ? 'wrap'
      : /^column/.test(val('flex-direction'))
        ? 'column'
        : 'row';
  const between = /space-(between|around|evenly)/.test(val('justify-content'));
  const overflow = val('overflow') || val('overflow-x');
  const setDir = (v) => {
    if (v === 'grid')
      return api.styles({
        display: 'grid',
        'grid-template-columns': 'repeat(2, minmax(0, 1fr))',
        'flex-direction': '',
        'flex-wrap': '',
      });
    api.styles({
      display:
        grid || !flex
          ? 'flex'
          : ex('display') && ex('display') !== MIXED
            ? ex('display')
            : '',
      'flex-direction': v === 'column' ? 'column' : 'row',
      'flex-wrap': v === 'wrap' ? 'wrap' : '',
      ...(grid ? { 'grid-template-columns': '' } : {}),
    });
  };
  const addAuto = () =>
    api.styles({
      display: 'flex',
      'flex-direction': 'column',
      'row-gap': '16px',
      'column-gap': '16px',
    });
  const removeAuto = () =>
    api.styles({
      display: /inline/.test(cv('display')) ? 'inline-block' : 'block',
      'flex-direction': '',
      'flex-wrap': '',
      'justify-content': '',
      'align-items': '',
      'grid-template-columns': '',
      'grid-template-rows': '',
    });
  const count = (s) => {
    const m = /^repeat\((\d+),/.exec(s || '');
    if (m) return m[1];
    const parts = String(s || '')
      .split(/\s+/)
      .filter(Boolean);
    return parts.length && parts[0] !== 'none' ? String(parts.length) : '';
  };
  const gapV =
    ex('column-gap') === MIXED
      ? MIXED
      : ex(dir === 'column' ? 'row-gap' : 'column-gap');
  return (
    <Section
      title={auto ? 'Auto layout' : 'Layout'}
      actions={
        <>
          <HeadMenu
            tip="Display"
            icon="dots"
            items={[
              { h: 'Display' },
              { label: 'Block', v: 'block', on: display === 'block' },
              {
                label: 'Inline block',
                v: 'inline-block',
                on: display === 'inline-block',
              },
              { label: 'Inline', v: 'inline', on: display === 'inline' },
              { label: 'Stack (flex)', v: 'flex', on: /flex/.test(display) },
              { label: 'Grid', v: 'grid', on: /grid/.test(display) },
              { sep: true },
              { label: 'Hidden', v: 'none', on: display === 'none' },
            ]}
            onPick={(v) =>
              v === 'flex' && !flex ? addAuto() : api.style('display', v)
            }
          />
          {auto ? (
            <IconBtn
              icon="minus"
              tip="Remove auto layout"
              onClick={removeAuto}
            />
          ) : (
            !many && (
              <IconBtn
                icon="plus"
                tip="Add auto layout (a stack)"
                onClick={addAuto}
              />
            )
          )}
        </>
      }
    >
      {auto && (
        <>
          <Seg
            col="ab"
            label="Direction"
            value={dir}
            options={[
              { v: 'column', icon: 'arrow-d', tip: 'Vertical' },
              { v: 'row', icon: 'arrow-r', tip: 'Horizontal' },
              { v: 'wrap', icon: 'wrap-flow', tip: 'Wrap' },
              { v: 'grid', icon: 'grid', tip: 'Grid' },
            ]}
            onChange={setDir}
          />
        </>
      )}
      <SizeFields {...props} sizing={sizing} tone={tone} />
      {flex && (
        <>
          <AlignGrid
            dir={val('flex-direction')}
            justify={val('justify-content')}
            align={val('align-items')}
            between={between}
            onChange={(j, a) =>
              api.styles({
                'justify-content': between ? val('justify-content') : j,
                'align-items': a,
              })
            }
          />
          <Field
            icon={dir === 'column' ? 'gap-v' : 'gap-h'}
            tip={
              between ? 'Gap · spread out (space between)' : 'Gap between items'
            }
            col="b"
            tone={tone}
            value={between ? '' : gapV === MIXED ? '' : gapV}
            mixed={gapV === MIXED}
            ph={cv(dir === 'column' ? 'row-gap' : 'column-gap')}
            display={between ? 'Auto' : undefined}
            onChange={(v, o) =>
              api.styles(
                {
                  'row-gap': v,
                  'column-gap': v,
                  ...(between ? { 'justify-content': 'flex-start' } : {}),
                },
                { ...o, merge: o?.merge && 'gap' },
              )
            }
            onReset={() => api.styles({ 'row-gap': '', 'column-gap': '' })}
            vars={between ? null : vars}
            varKind="space"
            bound={
              between ? null : bv(dir === 'column' ? 'row-gap' : 'column-gap')
            }
            {...ov(['row-gap', 'column-gap', 'gap'])}
            menu={[
              { label: 'Fixed gap', v: 'fixed', on: !between },
              {
                label: 'Auto (space between)',
                v: 'space-between',
                on: val('justify-content') === 'space-between',
              },
              {
                label: 'Space around',
                v: 'space-around',
                on: val('justify-content') === 'space-around',
              },
              {
                label: 'Space evenly',
                v: 'space-evenly',
                on: val('justify-content') === 'space-evenly',
              },
            ]}
            onMenu={(v) =>
              api.style('justify-content', v === 'fixed' ? 'flex-start' : v)
            }
          />
          {wrap ? (
            <Field
              icon={dir === 'column' ? 'gap-h' : 'gap-v'}
              tip="Gap between lines"
              col="b"
              {...f('row-gap')}
              vars={vars}
              varKind="space"
              bound={bv('row-gap')}
            />
          ) : (
            <span style={{ gridColumn: '2' }} />
          )}
        </>
      )}
      {grid && (
        <>
          <Field
            icon="grid-cols"
            tip="Columns"
            col="a"
            unit=""
            min={1}
            max={24}
            tone={tone}
            value={
              ex('grid-template-columns') &&
              ex('grid-template-columns') !== MIXED
                ? count(ex('grid-template-columns'))
                : ''
            }
            ph={count(cv('grid-template-columns'))}
            onChange={(n) =>
              n &&
              api.style(
                'grid-template-columns',
                `repeat(${parseInt(n, 10) || 1}, minmax(0, 1fr))`,
              )
            }
          />
          <Field
            icon="grid-rows"
            tip="Rows (blank: as many as it needs)"
            col="b"
            unit=""
            min={1}
            max={24}
            tone={tone}
            value={
              ex('grid-template-rows') && ex('grid-template-rows') !== MIXED
                ? count(ex('grid-template-rows'))
                : ''
            }
            ph={count(cv('grid-template-rows')) || 'Auto'}
            onChange={(n) =>
              api.style(
                'grid-template-rows',
                n ? `repeat(${parseInt(n, 10) || 1}, auto)` : '',
              )
            }
          />
          <Field
            icon="gap-h"
            tip="Column gap"
            col="a"
            {...f('column-gap')}
            vars={vars}
            varKind="space"
            bound={bv('column-gap')}
          />
          <Field
            icon="gap-v"
            tip="Row gap"
            col="b"
            {...f('row-gap')}
            vars={vars}
            varKind="space"
            bound={bv('row-gap')}
          />
        </>
      )}
      <Sides
        kind="padding"
        iconH="pad-h"
        iconV="pad-v"
        tipH="Horizontal padding"
        tipV="Vertical padding"
        ex={ex}
        cv={cv}
        mx={mx}
        api={api}
        tone={tone}
        open={padEach}
        setOpen={setPadEach}
        onHover={onSpacingHover}
        vars={vars}
        bv={bv}
        ov={ov}
      />
      {!info.root && (
        <Sides
          kind="margin"
          iconH="mar-h"
          iconV="mar-v"
          tipH="Horizontal margin (outside)"
          tipV="Vertical margin (outside)"
          ex={ex}
          cv={cv}
          mx={mx}
          api={api}
          tone={tone}
          open={marEach}
          setOpen={setMarEach}
          onHover={onSpacingHover}
          vars={vars}
          bv={bv}
          ov={ov}
        />
      )}
      {inGrid && !info.root && (
        <>
          <Field
            icon="grid-cols"
            tip="Columns it spans"
            col="a"
            unit=""
            min={1}
            value={
              /span (\d+)/.exec(
                ex('grid-column') === MIXED ? '' : ex('grid-column'),
              )?.[1] || ''
            }
            ph={/span (\d+)/.exec(cv('grid-column'))?.[1] || '1'}
            onChange={(v) =>
              api.style('grid-column', v ? `span ${parseInt(v, 10) || 1}` : '')
            }
          />
          <Field
            icon="grid-rows"
            tip="Rows it spans"
            col="b"
            unit=""
            min={1}
            value={
              /span (\d+)/.exec(
                ex('grid-row') === MIXED ? '' : ex('grid-row'),
              )?.[1] || ''
            }
            ph={/span (\d+)/.exec(cv('grid-row'))?.[1] || '1'}
            onChange={(v) =>
              api.style('grid-row', v ? `span ${parseInt(v, 10) || 1}` : '')
            }
          />
        </>
      )}
      <Check
        col="all"
        label="Clip content"
        tip="Hide what spills outside it (overflow: hidden)"
        on={/hidden|clip/.test(overflow)}
        onChange={(on) =>
          api.style('overflow', on ? 'hidden' : ex('overflow') ? '' : 'visible')
        }
      />
    </Section>
  );
}

function AppearanceSection({
  ex,
  cv,
  bv,
  val,
  api,
  bp,
  f,
  mx,
  vars,
  ov = () => ({}),
}) {
  const [each, setEach] = useState(false);
  const tone = bp === 'base' ? 'set' : 'bp';
  const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
  const rp = corners.map((c) => `border-${c}-radius`);
  const all = () => {
    const vs = rp.map(ex);
    if (vs.some((v) => v === MIXED)) return { value: '', mixed: true };
    return vs.every((v) => v === vs[0])
      ? { value: vs[0] }
      : { value: '', mixed: vs.some(Boolean) };
  };
  const hidden = val('display') === 'none';
  const sizeLabel =
    bp && bp !== 'base' ? BREAKPOINTS.find((b) => b.id === bp)?.label : null;
  const hideTip = sizeLabel
    ? `${hidden ? 'Show' : 'Hide'} at ${sizeLabel}`
    : hidden
      ? 'Show it'
      : 'Hide it';
  const blend = val('mix-blend-mode') || 'normal';
  const op = ex('opacity');
  return (
    <Section
      title="Appearance"
      actions={
        <>
          <HeadMenu
            tip={`Blend mode: ${BLENDS.find((b) => b.v === blend)?.label || blend}`}
            icon="blend"
            items={BLENDS.map((b) => ({
              label: b.label,
              v: b.v,
              on: b.v === blend,
            }))}
            onPick={(v) => api.style('mix-blend-mode', v === 'normal' ? '' : v)}
          />
          <IconBtn
            icon={hidden ? 'eye-off' : 'eye'}
            on={hidden}
            tip={hideTip}
            onClick={() => api.toggleHidden()}
          />
        </>
      }
    >
      <Field
        icon="droplet"
        tip="Opacity"
        numeric
        col="a"
        unit=""
        suffix="%"
        min={0}
        max={100}
        tone={tone}
        value={op === MIXED || op === '' ? '' : fmtNum(parseFloat(op) * 100)}
        mixed={mx('opacity')}
        ph={fmtNum(parseFloat(cv('opacity') || '1') * 100)}
        onChange={(v, o) =>
          api.style(
            'opacity',
            v === ''
              ? ''
              : fmtNum(Math.min(100, Math.max(0, parseFloat(v))) / 100, 3),
            { ...o, merge: o?.merge && 'opacity' },
          )
        }
        onReset={() => api.style('opacity', '')}
      />
      {!each && (
        <Field
          icon="corner"
          tip="Corner radius"
          col="b"
          min={0}
          tone={tone}
          {...all()}
          mixed={all().mixed || rp.some((p) => mx(p))}
          stepEach={(by, o) => api.stepEach(rp, by, { ...o, min: 0 })}
          ph={cv('border-top-left-radius')}
          onChange={(v, o) =>
            api.styles(Object.fromEntries(rp.map((p) => [p, v])), {
              ...o,
              merge: o?.merge && 'radius',
            })
          }
          onReset={() => api.styles(Object.fromEntries(rp.map((p) => [p, ''])))}
          vars={vars}
          varKind="radius"
          bound={bv('border-top-left-radius')}
          {...ov([...rp, 'border-radius'])}
        />
      )}
      <IconBtn
        icon="corners"
        col="c"
        on={each}
        tip={each ? 'One radius for every corner' : 'A radius for each corner'}
        onClick={() => setEach(!each)}
      />
      {each &&
        corners.map((c, i) => (
          <Field
            key={c}
            icon={'corner-' + ['tl', 'tr', 'br', 'bl'][i]}
            tip={`${c.replace('-', ' ')} radius`}
            col={i % 2 ? 'b' : 'a'}
            min={0}
            {...f(`border-${c}-radius`)}
            vars={vars}
            varKind="radius"
          />
        ))}
    </Section>
  );
}

function TextSection({
  ex,
  cv,
  bv,
  val,
  api,
  bp,
  f,
  mx,
  fonts,
  served,
  vars,
  ov = () => ({}),
  info,
}) {
  const { openMenu } = useUI();
  const [settings, setSettings] = useState(null);
  const [picking, setPicking] = useState(null);
  const [styleAt, setStyleAt] = useState(null);
  const tone = bp === 'base' ? 'set' : 'bp';
  // (A font from a variable shows the variable's chip.)
  const { famV, fam, famVar } = fontShown({ ex, cv, bv, mx }, vars);
  // A font the page names that neither it nor this computer has; or a
  // workspace font it names without loading it (drawn nowhere else).
  useLocalFonts();
  useWorkspaceFonts();
  const missing =
    !!served && !!fam && !mx('font-family') && !fontHere(fam, served);
  const unloaded =
    !!served &&
    !!fam &&
    !mx('font-family') &&
    isWorkspaceFont(fam) &&
    !served.some((x) => x.toLowerCase() === fam.toLowerCase());
  // The text style its type is set from (--text-<style>-size and such).
  const styles = pageVars(vars).styles;
  const style = textStyleOf({ bv, mx }, vars);
  // A text style applied: its variables on the text's type, whole.
  const applyStyle = (s) =>
    api.styles(
      Object.fromEntries(
        [
          ['font-family', 'family'],
          ['font-size', 'size'],
          ['font-weight', 'weight'],
          ['line-height', 'line-height'],
          ['letter-spacing', 'letter-spacing'],
        ]
          .filter(([, k]) => s.parts[k])
          .map(([p, k]) => [p, `var(${s.parts[k].name})`]),
      ),
    );
  const styleNow = (s, k) =>
    s.parts[k]
      ? vars.find((v) => v.name === s.parts[k].name)?.value || s.parts[k].value
      : '';
  // Detached: the style's values as this text's own (a size that changes
  // with the screen still does).
  const detachStyle = () => {
    const now = (k) =>
      style?.parts[k]
        ? (vars || []).find((v) => v.name === style.parts[k].name)?.value
        : '';
    api.styles(
      Object.fromEntries(
        [
          ['font-family', 'family'],
          ['font-size', 'size'],
          ['font-weight', 'weight'],
          ['line-height', 'line-height'],
          ['letter-spacing', 'letter-spacing'],
        ].map(([p, k]) => [p, now(k) || cv(p)]),
      ),
    );
  };
  const lh = ex('line-height');
  const lhPh = (() => {
    const l = cv('line-height'),
      s = parseFloat(cv('font-size'));
    if (l === 'normal' || !l) return 'Auto';
    const n = parseFloat(l);
    return n && s ? fmtNum(n / s, 2) : l;
  })();
  const size = ex('font-size');
  // A value it has, when its layers agree on one.
  const exOr = (p) => (ex(p) === MIXED ? '' : ex(p) || '');
  const numeric =
    exOr('font-variant-numeric') ||
    (cv('font-variant-numeric') === 'normal'
      ? ''
      : cv('font-variant-numeric') || '');
  return (
    <Section
      title="Text"
      actions={
        api.rewrite &&
        api.canRewrite?.(info) &&
        (api.wording ? (
          <span className="spin fz-wording" aria-label="Writing" />
        ) : (
          <IconBtn
            icon="wand"
            tip="Rewrite"
            onClick={(e) =>
              openMenu(e.currentTarget, wordsMenu(), (way) => api.rewrite(way))
            }
          />
        ))
      }
    >
      {styles.length > 0 && (
        <>
          <Select
            col="ab"
            tip="Text style"
            className="fz-tstyle-sel"
            dim={!style}
            value={style ? style.name : null}
            ph=":none"
            display={
              style
                ? `${styleLabel(style.name)} · ${[sizeLabel(styleNow(style, 'size')), styleNow(style, 'line-height')].filter(Boolean).join('/')}`
                : mx('font-size')
                  ? 'Mixed'
                  : 'No text style'
            }
            font={style ? styleNow(style, 'family') : undefined}
            options={[
              { h: 'Text styles' },
              ...styles.map((s) => ({
                v: s.name,
                label: styleLabel(s.name),
                sub: [
                  familyOf(styleNow(s, 'family')),
                  [sizeLabel(styleNow(s, 'size')), styleNow(s, 'line-height')]
                    .filter(Boolean)
                    .join('/'),
                ]
                  .filter(Boolean)
                  .join(' · '),
                on: s.name === style?.name,
              })),
              ...(style
                ? [
                    { sep: true },
                    {
                      v: ':edit',
                      label: 'Edit this text style…',
                      icon: 'sliders',
                    },
                    {
                      v: ':detach',
                      label: 'Detach text style',
                      icon: 'unlink',
                    },
                  ]
                : []),
            ]}
            onChange={(v) => {
              if (v === ':detach') return detachStyle();
              if (v === ':edit')
                return setStyleAt(
                  document
                    .querySelector('.dz:not([hidden]) .fz-tstyle-sel')
                    ?.getBoundingClientRect() || null,
                );
              const s = styles.find((x) => x.name === v);
              if (s) applyStyle(s);
            }}
          />
          {style ? (
            <IconBtn
              icon="unlink"
              col="c"
              tip="Detach text style: its type is this text’s own"
              onClick={detachStyle}
            />
          ) : (
            <span style={{ gridColumn: '3' }} />
          )}
        </>
      )}
      <div className="fz-font-wrap" style={{ gridColumn: '1 / 3' }}>
        <BpDot tip="Font" {...ov(['font-family', 'font'])} />
        <button
          type="button"
          className={'fz-field fz-select fz-font' + (famV ? ' ' + tone : '')}
          aria-label="Font"
          data-tip={famVar ? `Font, from ${famVar}` : 'Font'}
          onClick={(e) => setPicking(e.currentTarget.getBoundingClientRect())}
        >
          {famVar && <Icon name="variable" className="i fz-sel-v" />}
          <span className="fz-sel" style={{ fontFamily: fam }}>
            {mx('font-family') ? 'Mixed' : fam || '—'}
          </span>
          {missing && <Icon name="warn" className="i fz-miss-i" />}
          <Icon name="chev-d" className="i fz-sel-i" />
        </button>
      </div>
      <IconBtn
        icon="sliders"
        col="c"
        tip="Type settings"
        on={!!settings}
        onClick={(e) => setSettings(e.currentTarget.getBoundingClientRect())}
      />
      {missing && (
        <p className="fz-warn fz-font-miss" style={{ gridColumn: '1 / -1' }}>
          <Icon name="warn" />
          Not on this computer, so it shows in a similar font here.
        </p>
      )}
      {unloaded && (
        <p className="fz-warn fz-font-miss" style={{ gridColumn: '1 / -1' }}>
          <Icon name="warn" />
          <span>
            This page doesn’t load {fam} yet.{' '}
            <button
              type="button"
              className="fz-link fz-font-add"
              onClick={() => pickFont(api, fam, 'team')}
            >
              Load it
            </button>
          </span>
        </p>
      )}
      {!missing && !unloaded && !!served && !mx('font-family') && (
        <FontOffer name={fam} onAdded={(n) => pickFont(api, n, 'team')} />
      )}
      <Select
        col="a"
        tip="Weight"
        options={WEIGHTS}
        value={mx('font-weight') ? null : ex('font-weight') || null}
        ph={cv('font-weight')}
        display={mx('font-weight') ? 'Mixed' : undefined}
        onChange={(v) => api.style('font-weight', v)}
      />
      <Field
        prefix={null}
        icon="type"
        tip="Font size"
        col="b"
        tone={tone}
        value={size === MIXED ? '' : size}
        mixed={mx('font-size')}
        stepEach={(by, o) => api.stepEach(['font-size'], by, { ...o, min: 1 })}
        ph={cv('font-size')}
        onChange={(v, o) =>
          api.style('font-size', v, { ...o, merge: o?.merge && 'font-size' })
        }
        onReset={() => api.style('font-size', '')}
        vars={vars}
        varKind="size"
        bound={style ? null : bv('font-size')}
        {...ov(['font-size', 'font'])}
        menu={SIZES.map((s) => ({
          label: String(s),
          v: s + 'px',
          on: px(val('font-size')) === s,
        }))}
        onMenu={(v) => api.style('font-size', v)}
      />
      <Field
        icon="line-height"
        tip="Line height (1.2 is 1.2× the size; 28 is 28 px)"
        col="a"
        unit=""
        step={0.05}
        tone={tone}
        value={lh === MIXED ? '' : lh === 'normal' ? 'Auto' : lh}
        mixed={mx('line-height')}
        ph={lhPh}
        parse={typedLineHeight}
        strip={false}
        onChange={(v, o) =>
          api.style('line-height', v, {
            ...o,
            merge: o?.merge && 'line-height',
          })
        }
        onReset={() => api.style('line-height', '')}
        {...ov(['line-height', 'font'])}
      />
      <Field
        icon="letter-sp"
        tip="Letter spacing"
        col="b"
        step={0.1}
        {...f('letter-spacing')}
        ph={cv('letter-spacing') === 'normal' ? '0' : cv('letter-spacing')}
      />
      <Seg
        col="ab"
        label="Text align"
        value={mx('text-align') ? null : ex('text-align') || null}
        ph={
          mx('text-align')
            ? null
            : cv('text-align') === 'start'
              ? 'left'
              : cv('text-align')
        }
        options={[
          { v: 'left', icon: 'txt-l', tip: 'Align left' },
          { v: 'center', icon: 'txt-c', tip: 'Align centre' },
          { v: 'right', icon: 'txt-r', tip: 'Align right' },
          { v: 'justify', icon: 'txt-j', tip: 'Justify' },
        ]}
        onChange={(v) => api.style('text-align', v)}
      />
      {picking && (
        <FontPopover
          anchor={picking}
          current={fam}
          fonts={fonts}
          onClose={() => setPicking(null)}
          onPick={(name, src) => pickFont(api, name, src)}
        />
      )}
      {styleAt && style && (
        <TextStylePopover
          anchor={styleAt}
          s={style}
          vars={vars}
          fonts={fonts}
          api={api}
          onClose={() => setStyleAt(null)}
        />
      )}
      {settings && (
        <Popover
          anchor={settings}
          title="Type settings"
          onClose={() => setSettings(null)}
        >
          <div className="fz-popgrid">
            <Label>Case</Label>
            <Seg
              col="all"
              label="Case"
              value={
                ex('text-transform') === MIXED
                  ? null
                  : ex('text-transform') || null
              }
              ph={cv('text-transform')}
              options={[
                { v: 'none', label: '—', tip: 'As typed' },
                { v: 'uppercase', label: 'AG', tip: 'Upper case' },
                { v: 'lowercase', label: 'ag', tip: 'Lower case' },
                { v: 'capitalize', label: 'Ag', tip: 'Title case' },
              ]}
              onChange={(v) => api.style('text-transform', v)}
            />
            <Label>Decoration</Label>
            <Seg
              col="all"
              label="Decoration"
              value={
                ex('text-decoration-line') === MIXED
                  ? null
                  : ex('text-decoration-line') || null
              }
              ph={cv('text-decoration-line')}
              options={[
                { v: 'none', label: '—', tip: 'None' },
                { v: 'underline', label: <u>U</u>, tip: 'Underline' },
                { v: 'line-through', label: <s>S</s>, tip: 'Strikethrough' },
              ]}
              onChange={(v) => api.style('text-decoration-line', v)}
            />
            <Label>Style</Label>
            <Seg
              col="all"
              label="Style"
              value={
                ex('font-style') === MIXED ? null : ex('font-style') || null
              }
              ph={cv('font-style')}
              options={[
                { v: 'normal', label: 'Regular', tip: 'Upright' },
                { v: 'italic', label: <i>Italic</i>, tip: 'Italic' },
              ]}
              onChange={(v) => api.style('font-style', v)}
            />
            <Label>Wrapping</Label>
            <Seg
              col="all"
              label="Wrapping"
              value={
                ex('text-wrap') === 'balance'
                  ? 'balance'
                  : ex('white-space') === 'nowrap'
                    ? 'nowrap'
                    : ex('white-space') || ex('text-wrap')
                      ? 'normal'
                      : null
              }
              ph={
                cv('text-wrap') === 'balance'
                  ? 'balance'
                  : cv('white-space') === 'nowrap'
                    ? 'nowrap'
                    : 'normal'
              }
              options={[
                { v: 'normal', label: 'Wrap', tip: 'Wrap lines' },
                { v: 'balance', label: 'Balance', tip: 'Even line lengths' },
                { v: 'nowrap', label: 'One line', tip: 'Never wrap' },
              ]}
              onChange={(v) =>
                api.styles(
                  v === 'balance'
                    ? { 'text-wrap': 'balance', 'white-space': '' }
                    : v === 'nowrap'
                      ? { 'white-space': 'nowrap', 'text-wrap': '' }
                      : { 'white-space': '', 'text-wrap': '' },
                )
              }
            />
            <Label>Trim</Label>
            {ex('background-clip') === 'text' ? (
              <p className="fz-varnote" style={{ gridColumn: '1 / -1' }}>
                Words filled with a gradient can’t be trimmed: it would cut off
                the bottoms of their low letters.
              </p>
            ) : (
              <Seg
                col="all"
                label="Trim"
                value={
                  exOr('text-box-trim')
                    ? trimOf(
                        exOr('text-box-trim'),
                        exOr('text-box-edge') || cv('text-box-edge'),
                      )
                    : null
                }
                ph={trimOf(cv('text-box-trim'), cv('text-box-edge'))}
                options={[
                  { v: 'none', label: '—', tip: 'No trim' },
                  {
                    v: 'cap',
                    label: 'Cap height',
                    tip: 'From the top of its capitals to the baseline',
                  },
                  {
                    v: 'ex',
                    label: 'x-height',
                    tip: 'From the top of its small letters to the baseline',
                  },
                ]}
                onChange={(v) => api.styles(trimStyles(v))}
              />
            )}
            <Label>Numbers</Label>
            <Seg
              col="all"
              label="Numbers"
              value={exOr('font-variant-numeric') ? numberStyle(numeric) : null}
              ph={numberStyle(numeric)}
              options={[
                { v: 'normal', label: '—', tip: 'As the font draws them' },
                {
                  v: 'tabular-nums',
                  label: 'Tabular',
                  tip: 'All one width, so columns line up',
                },
                {
                  v: 'oldstyle-nums',
                  label: 'Old style',
                  tip: 'Rising and falling, as in a line of text',
                },
              ]}
              onChange={(v) =>
                api.style('font-variant-numeric', withNumberStyle(numeric, v))
              }
            />
            <Check
              label="Slashed zero"
              on={hasNumeric(numeric, 'slashed-zero')}
              onChange={(on) =>
                api.style(
                  'font-variant-numeric',
                  withNumeric(numeric, 'slashed-zero', on),
                )
              }
            />
            <Check
              label="Fractions"
              on={hasNumeric(numeric, 'diagonal-fractions')}
              onChange={(on) =>
                api.style(
                  'font-variant-numeric',
                  withNumeric(numeric, 'diagonal-fractions', on),
                )
              }
            />
            <Label>Letters</Label>
            <Seg
              col="all"
              label="Small capitals"
              value={exOr('font-variant-caps') || null}
              ph={cv('font-variant-caps') || 'normal'}
              options={[
                { v: 'normal', label: '—', tip: 'As typed' },
                {
                  v: 'small-caps',
                  label: 'Small caps',
                  tip: 'Small letters as small capitals',
                },
                {
                  v: 'all-small-caps',
                  label: 'All small',
                  tip: 'Every letter a small capital',
                },
              ]}
              onChange={(v) =>
                api.style('font-variant-caps', v === 'normal' ? '' : v)
              }
            />
            <Check
              label="Ligatures"
              on={
                (exOr('font-variant-ligatures') ||
                  cv('font-variant-ligatures')) !== 'none'
              }
              onChange={(on) =>
                api.style('font-variant-ligatures', on ? '' : 'none')
              }
            />
            <TextField
              col="all"
              tip="OpenType features"
              ph="OpenType features: ss01 cv11"
              value={featuresText(exOr('font-feature-settings'))}
              onChange={(t) =>
                api.style('font-feature-settings', featuresCss(t))
              }
            />
          </div>
        </Popover>
      )}
    </Section>
  );
}

/* Background layers: images and gradients over a colour, each a row. */
function readPaint(css, shown) {
  const s = String(css || '').trim();
  const g = parseGradient(s);
  if (g) {
    const same = g.stops.length === 2 && g.stops[0].color === g.stops[1].color;
    return same ? { type: 'solid', color: g.stops[0].color, layer: true } : g;
  }
  const u = /^url\(\s*["']?([^"')]+)["']?\s*\)$/.exec(s);
  if (u)
    return {
      type: 'image',
      src: u[1],
      url: /^url\(\s*["']?([^"')]+)/.exec(shown || '')?.[1] || u[1],
    };
  return { type: 'custom', css: s };
}
const writePaint = (p) =>
  p.type === 'solid'
    ? `linear-gradient(${p.color}, ${p.color})`
    : p.type === 'image'
      ? `url("${p.src}")`
      : p.type === 'custom'
        ? p.css
        : fmtGradient(p);

function BackgroundSection({
  ex,
  cv,
  bv,
  mx,
  api,
  tone,
  vars,
  library,
  title,
  ov = () => ({}),
}) {
  const exImg = ex('background-image'),
    exCol = ex('background-color');
  const mixed =
    exImg === MIXED ||
    exCol === MIXED ||
    (mx && (mx('background-image') || mx('background-color')));
  const imgCss = exImg && exImg !== MIXED ? exImg : cv('background-image');
  const shownList = splitTop(
    cv('background-image') === 'none' ? '' : cv('background-image'),
  );
  const layers =
    imgCss && imgCss !== 'none'
      ? splitTop(imgCss).map((s, i) => readPaint(s, shownList[i]))
      : [];
  const sizes = splitTop(
    ex('background-size') && ex('background-size') !== MIXED
      ? ex('background-size')
      : cv('background-size'),
  );
  const repeats = splitTop(
    ex('background-repeat') && ex('background-repeat') !== MIXED
      ? ex('background-repeat')
      : cv('background-repeat'),
  );
  layers.forEach((l, i) => {
    if (l.type === 'image')
      l.fit =
        /repeat/.test(repeats[i] || '') && !/no-repeat/.test(repeats[i] || '')
          ? 'tile'
          : sizes[i] === 'contain'
            ? 'contain'
            : 'cover';
  });
  const colCss =
    exCol && exCol !== MIXED
      ? exCol
      : bv?.('background-color')
        ? `var(${bv('background-color')})`
        : cv('background-color');
  const c = colorOf(colCss, vars);
  const color =
    colCss && c && c.a > 0 ? { type: 'solid', color: colCss } : null;
  // Hidden layers and colour (the eye), kept on the element with their
  // places, and whether they were the page's own (see readOff).
  const offOf = (p) => (ex(p) && ex(p) !== MIXED ? ex(p) : '');
  const OFF_IMG = '--fd-off-background-image',
    OFF_COL = '--fd-off-background-color';
  const offImg = readOff(offOf(OFF_IMG));
  const offLayers = offImg.items.map(({ at, css }) => ({
    ...readPaint(css),
    at,
  }));
  const offCol = readOff(offOf(OFF_COL));
  const offColor = offCol.items[0]?.css || null;
  const item = (l) => ({ at: l.at, css: writePaint(l) });
  // An edit makes the layers the element's own.
  const owned = () =>
    offImg.page && offLayers.length
      ? { [OFF_IMG]: packOff(offLayers.map(item), false) }
      : {};
  const LAYER_PROPS = {
    'background-image': '',
    'background-size': '',
    'background-repeat': '',
    'background-position': '',
  };
  const writeLayers = (list, o, extra = {}, hide) => {
    if (!list.length)
      return api.styles(
        {
          ...LAYER_PROPS,
          'background-image': exImg && !hide ? '' : 'none',
          ...extra,
        },
        o,
      );
    const hasImage = list.some((l) => l.type === 'image');
    api.styles(
      {
        'background-image': list.map(writePaint).join(', '),
        ...(hasImage
          ? {
              'background-size': list
                .map((l) =>
                  l.type === 'image'
                    ? l.fit === 'tile'
                      ? 'auto'
                      : l.fit || 'cover'
                    : 'auto',
                )
                .join(', '),
              'background-repeat': list
                .map((l) =>
                  l.type === 'image' && l.fit === 'tile'
                    ? 'repeat'
                    : 'no-repeat',
                )
                .join(', '),
              'background-position': list.map(() => 'center').join(', '),
            }
          : {
              'background-size': '',
              'background-repeat': '',
              'background-position': '',
            }),
        ...extra,
      },
      o,
    );
  };
  const add = () => {
    if (mixed)
      return api.styles({
        'background-image': 'none',
        'background-color': '#D9D9D9',
      });
    if (!color) return api.style('background-color', '#D9D9D9');
    writeLayers([{ type: 'solid', color: '#D9D9D9' }, ...layers]);
  };
  // Replacing what several layers have with one paint.
  const replace = (p, o) =>
    p.type === 'solid'
      ? api.styles(
          { 'background-image': 'none', 'background-color': p.color },
          o,
        )
      : writeLayers([p], o, { 'background-color': 'transparent' });
  const toneOf = (own) => (own ? tone : undefined);
  // The open paint popover, by row, so it stays open when the colour row
  // turns into a gradient or image layer.
  const [pop, setPop] = useState(null);
  const popOf = (k) => ({
    open: pop?.k === k ? pop.at : null,
    onOpen: (at) => setPop(at && { k, at }),
  });
  const kinds = ['solid', 'linear', 'radial', 'image'];
  return (
    <Section
      title={title}
      actions={
        <IconBtn
          icon="plus"
          tip={
            mixed
              ? `Replace the mixed ${title.toLowerCase()}`
              : `Add ${title.toLowerCase()}`
          }
          onClick={add}
        />
      }
    >
      {mixed && (
        <PaintRow
          {...popOf('m')}
          mixed
          paint={{ type: 'solid', color: '#D9D9D9' }}
          kinds={kinds}
          vars={vars}
          library={library}
          tip={title}
          onChange={(p, o) => {
            replace(p, o);
            // Once they match, the popover carries on in the row they share.
            setPop(
              (cur) => cur && { ...cur, k: p.type === 'solid' ? 'c' : 'l0' },
            );
          }}
        />
      )}
      {!mixed &&
        layers.map((l, i) =>
          l.type === 'custom' ? (
            <CustomRow
              key={'l' + i}
              css={l.css}
              onRemove={() => writeLayers(layers.filter((_, j) => j !== i))}
            />
          ) : (
            <PaintRow
              key={'l' + i}
              {...popOf('l' + i)}
              paint={l}
              tone={toneOf(exImg)}
              placeholder={!exImg}
              kinds={kinds}
              vars={vars}
              library={library}
              tip={title}
              onChange={(p, o) => {
                // A lone layer turned solid is just the background colour.
                if (p.type === 'solid' && layers.length === 1 && !color) {
                  api.styles(
                    {
                      ...LAYER_PROPS,
                      'background-image': exImg ? '' : 'none',
                      'background-color': p.color,
                      ...owned(),
                    },
                    { ...o, merge: o?.merge && 'bgc' },
                  );
                  return setPop((cur) => cur && { ...cur, k: 'c' });
                }
                writeLayers(
                  layers.map((x, j) => (j === i ? p : x)),
                  { ...o, merge: o?.merge && 'bg' + i },
                  owned(),
                );
              }}
              onToggle={() =>
                writeLayers(
                  layers.filter((_, j) => j !== i),
                  undefined,
                  {
                    [OFF_IMG]: packOff(
                      [...offLayers.map(item), { at: i, css: writePaint(l) }],
                      offLayers.length ? offImg.page : !exImg,
                    ),
                  },
                  true,
                )
              }
              onRemove={() =>
                writeLayers(
                  layers.filter((_, j) => j !== i),
                  undefined,
                  owned(),
                )
              }
            />
          ),
        )}
      {!mixed && color && (
        <PaintRow
          {...popOf('c')}
          {...ov(['background-color', 'background'])}
          paint={color}
          onVar={api.page.setVar}
          tone={toneOf(exCol)}
          placeholder={!exCol}
          kinds={kinds}
          vars={vars}
          library={library}
          tip={title}
          onChange={(p, o) => {
            if (p.type === 'solid')
              return api.style('background-color', p.color, {
                ...o,
                merge: o?.merge && 'bgc',
              });
            // Turning the colour into a gradient or image: it becomes the
            // bottom layer.
            writeLayers([...layers, p], o, {
              'background-color': 'transparent',
            });
            setPop((cur) => cur && { ...cur, k: 'l' + layers.length });
          }}
          onToggle={() =>
            api.styles({
              'background-color': 'transparent',
              [OFF_COL]: packOff([{ at: 0, css: colCss }], !exCol),
            })
          }
          onRemove={() =>
            api.style(
              'background-color',
              exCol && cv('background-color') === 'rgba(0, 0, 0, 0)'
                ? ''
                : 'transparent',
            )
          }
        />
      )}
      {!mixed &&
        offLayers.map((l, j) => {
          const rest = offLayers.filter((_, k) => k !== j);
          const show = () => {
            const { at, ...x } = l;
            // The last of the page's own layers back: drop the override.
            if (!rest.length && offImg.page)
              return api.styles({ ...LAYER_PROPS, [OFF_IMG]: '' });
            writeLayers(
              insertAt(layers, Math.min(at, layers.length), x),
              undefined,
              { [OFF_IMG]: packOff(rest.map(item), offImg.page) },
            );
          };
          return (
            <PaintRow
              key={'o' + j}
              off
              paint={l}
              kinds={kinds}
              vars={vars}
              library={library}
              tip={title}
              onChange={(p) =>
                api.styles({
                  [OFF_IMG]: packOff(
                    offLayers.map((x, k) =>
                      item(k === j ? { ...p, at: x.at } : x),
                    ),
                    false,
                  ),
                })
              }
              onToggle={show}
              onRemove={() =>
                api.styles({ [OFF_IMG]: packOff(rest.map(item), offImg.page) })
              }
            />
          );
        })}
      {!mixed && offColor && (
        <PaintRow
          off
          paint={{ type: 'solid', color: offColor }}
          vars={vars}
          tip={title}
          onChange={(p) =>
            api.style(OFF_COL, packOff([{ at: 0, css: p.color }], false))
          }
          onToggle={() =>
            api.styles({
              'background-color': offCol.page ? '' : offColor,
              [OFF_COL]: '',
            })
          }
          onRemove={() => api.style(OFF_COL, '')}
        />
      )}
    </Section>
  );
}
function CustomRow({ css, onRemove }) {
  return (
    <>
      <div
        className="fz-field fz-paint set"
        style={{ gridColumn: '1 / 3' }}
        data-tip={css}
      >
        <span className="fz-swatch" style={{ '--p': css }} />
        <span className="fz-ptype mono">{css.slice(0, 26)}</span>
      </div>
      <IconBtn icon="minus" col="c" tip="Remove" onClick={onRemove} />
    </>
  );
}

function StrokeSection({ ex, cv, bv, val, api, tone, vars, f }) {
  const [each, setEach] = useState(false);
  const sides = ['top', 'right', 'bottom', 'left'];
  const widths = sides.map((s) => `border-${s}-width`);
  const styleV = val('border-top-style');
  // Hidden with the eye: the style it had waits in a custom property.
  const offS = readOff(
    ex('--fd-off-border-style') && ex('--fd-off-border-style') !== MIXED
      ? ex('--fd-off-border-style')
      : '',
  );
  const offStyle = offS.items[0]?.css || null;
  const has =
    (sides.some((s) => px(val(`border-${s}-width`)) > 0) &&
      styleV &&
      styleV !== 'none') ||
    !!offStyle;
  const styles = (v) =>
    Object.fromEntries(sides.map((s) => [`border-${s}-style`, v]));
  const allW = () => {
    const vs = widths.map(ex);
    if (vs.some((v) => v === MIXED)) return { value: '', mixed: true };
    return vs.every((v) => v === vs[0])
      ? { value: vs[0] }
      : { value: '', mixed: true };
  };
  const colV = ex('border-top-color');
  const add = () =>
    api.styles(
      Object.fromEntries(
        sides.flatMap((s) => [
          [`border-${s}-width`, '1px'],
          [`border-${s}-style`, 'solid'],
          [`border-${s}-color`, '#000000'],
        ]),
      ),
    );
  const remove = () =>
    api.styles(
      Object.fromEntries(
        sides.flatMap((s) => [
          [`border-${s}-width`, '0px'],
          [`border-${s}-style`, 'none'],
        ]),
      ),
    );
  return (
    <Section
      title="Stroke"
      actions={!has && <IconBtn icon="plus" tip="Add stroke" onClick={add} />}
    >
      {has && (
        <>
          <PaintRow
            paint={{
              type: 'solid',
              color:
                colV && colV !== MIXED
                  ? colV
                  : bv?.('border-top-color')
                    ? `var(${bv('border-top-color')})`
                    : cv('border-top-color'),
            }}
            onVar={api.page.setVar}
            placeholder={!colV || colV === MIXED}
            tone={tone}
            vars={vars}
            tip="Stroke"
            onChange={(p, o) =>
              api.styles(
                Object.fromEntries(
                  sides.map((s) => [`border-${s}-color`, p.color]),
                ),
                { ...o, merge: o?.merge && 'bc' },
              )
            }
            off={!!offStyle}
            onToggle={() =>
              offStyle
                ? api.styles({
                    ...styles(offS.page ? '' : offStyle),
                    '--fd-off-border-style': '',
                  })
                : api.styles({
                    ...styles('none'),
                    '--fd-off-border-style': packOff(
                      [{ at: 0, css: styleV || 'solid' }],
                      !ex('border-top-style'),
                    ),
                  })
            }
            onRemove={() =>
              offStyle
                ? api.styles({
                    ...Object.fromEntries(widths.map((p) => [p, '0px'])),
                    '--fd-off-border-style': '',
                  })
                : remove()
            }
          />
          {!each && (
            <Field
              icon="stroke-w"
              tip="Stroke weight"
              col="a"
              min={0}
              tone={tone}
              {...allW()}
              ph={cv('border-top-width')}
              onChange={(v, o) =>
                api.styles(Object.fromEntries(widths.map((p) => [p, v])), {
                  ...o,
                  merge: o?.merge && 'bw',
                })
              }
            />
          )}
          <Select
            col="b"
            tip="Stroke style"
            options={[
              { v: 'solid', label: 'Solid' },
              { v: 'dashed', label: 'Dashed' },
              { v: 'dotted', label: 'Dotted' },
              { v: 'double', label: 'Double' },
            ]}
            value={
              offStyle ||
              (ex('border-top-style') && ex('border-top-style') !== MIXED
                ? ex('border-top-style')
                : null)
            }
            ph={cv('border-top-style')}
            onChange={(v) =>
              api.styles(
                offStyle
                  ? {
                      '--fd-off-border-style': packOff(
                        [{ at: 0, css: v }],
                        false,
                      ),
                    }
                  : styles(v),
              )
            }
          />
          <IconBtn
            icon="corners"
            col="c"
            on={each}
            tip={each ? 'One weight for every side' : 'A weight for each side'}
            onClick={() => setEach(!each)}
          />
          {each &&
            sides.map((s, i) => (
              <Field
                key={s}
                icon={'pad-' + s[0]}
                tip={`${s} stroke`}
                col={i % 2 ? 'b' : 'a'}
                min={0}
                {...f(`border-${s}-width`)}
              />
            ))}
        </>
      )}
    </Section>
  );
}

/* Effects: shadows (drop, inner, text) and blurs, each a row. */
const EFFECT = {
  drop: ['shadow', 'Drop shadow'],
  inner: ['inner-shadow', 'Inner shadow'],
  text: ['shadow', 'Text shadow'],
  layer: ['blur', 'Layer blur'],
  bg: ['bg-blur', 'Background blur'],
};
const SHADOW = { x: 0, y: 4, blur: 4, spread: 0, color: 'rgba(0, 0, 0, 0.25)' };
// A hidden effect or paint is kept in a custom property on the element, so
// the eye can bring it back (and it saves with the page) without showing.
// Each hidden item keeps its place in its list ("@1 …"), and "page" marks
// that the shown value was the page's own CSS: showing it again then drops
// the override instead of copying what the page had.
const OFF = {
  box: '--fd-off-box-shadow',
  txt: '--fd-off-text-shadow',
  layer: '--fd-off-filter',
  bg: '--fd-off-backdrop-filter',
};
export function readOff(v) {
  const parts = splitTop(String(v || ''))
    .map((x) => x.trim())
    .filter(Boolean);
  const page = parts[0] === 'page';
  const items = parts
    .filter((x) => x !== 'page')
    .map((x) => {
      const m = /^@(\d+)\s+([\s\S]+)$/.exec(x);
      return m ? { at: +m[1], css: m[2] } : { at: 1e6, css: x };
    });
  return { page, items };
}
export const packOff = (items, page) =>
  items.length
    ? [
        ...(page ? ['page'] : []),
        ...items.map((x) => `@${x.at} ${x.css}`),
      ].join(', ')
    : '';
const insertAt = (list, at, item) => [
  ...list.slice(0, at),
  item,
  ...list.slice(at),
];

/** Effects' +: a drop shadow, as ever, at once; on a frame, a menu with the
    surfaces too. */
function EffectAdd({ api, texty, onShadow }) {
  const { openMenu } = useUI();
  if (texty || !api.surface)
    return <IconBtn icon="plus" tip="Add effect" onClick={onShadow} />;
  return (
    <IconBtn
      icon="plus"
      tip="Add effect"
      onClick={(e) =>
        openMenu(
          e.currentTarget,
          [
            { label: 'Drop shadow', v: 'shadow', icon: 'shadow' },
            {
              label: 'Glass',
              sub: 'Frosted, with a light edge',
              v: 'glass',
              icon: 'bg-blur',
            },
            {
              label: 'Noise',
              sub: 'A layer of fine grain over it',
              v: 'noise',
              icon: 'sparkle',
            },
            {
              label: 'Progressive blur',
              sub: 'A layer that blurs more towards its foot',
              v: 'progressive',
              icon: 'blur',
            },
          ],
          (v) =>
            v === 'shadow'
              ? onShadow()
              : v === 'glass'
                ? api.glass()
                : api.surface(v),
        )
      }
    />
  );
}

function EffectsSection({ ex, cv, api, texty, vars }) {
  const { openMenu } = useUI();
  const [open, setOpen] = useState(null);
  const pick = (p) =>
    ex(p) === MIXED ? null : ex(p) || (cv(p) === 'none' ? '' : cv(p));
  const off = (p) => readOff(ex(p) && ex(p) !== MIXED ? ex(p) : '');
  const blurOf = (v) => /blur\(([^)]*)\)/.exec(v || '')?.[1] || null;
  const shadowsOf = (o) =>
    o.items
      .map(({ at, css }) => ({ ...parseShadows(css)[0], at }))
      .filter((x) => x.color != null);
  const ob = off(OFF.box),
    ot = off(OFF.txt),
    ol = off(OFF.layer),
    og = off(OFF.bg);
  const now = {
    box: parseShadows(pick('box-shadow')),
    txt: texty ? parseShadows(pick('text-shadow')) : [],
    layer: blurOf(pick('filter')),
    bg: blurOf(pick('backdrop-filter')),
    offBox: shadowsOf(ob),
    offTxt: texty ? shadowsOf(ot) : [],
    offLayer: ol.items[0]?.css || null,
    offBg: og.items[0]?.css || null,
    page: { box: ob.page, txt: ot.page, layer: ol.page, bg: og.page },
  };
  const list = [
    ...now.box.map((s, i) => ({ kind: s.inset ? 'inner' : 'drop', s, i })),
    ...now.txt.map((s, i) => ({ kind: 'text', s, i })),
    ...(now.layer ? [{ kind: 'layer', v: now.layer }] : []),
    ...(now.bg ? [{ kind: 'bg', v: now.bg }] : []),
    ...now.offBox.map((s, i) => ({
      kind: s.inset ? 'inner' : 'drop',
      s,
      i,
      off: true,
    })),
    ...now.offTxt.map((s, i) => ({ kind: 'text', s, i, off: true })),
    ...(now.offLayer ? [{ kind: 'layer', v: now.offLayer, off: true }] : []),
    ...(now.offBg ? [{ kind: 'bg', v: now.offBg, off: true }] : []),
  ];
  const PROP = {
    box: 'box-shadow',
    txt: 'text-shadow',
    layer: 'filter',
    bg: 'backdrop-filter',
  };
  // Writes the effects that changed, as one step. An edit makes a list the
  // element's own; only the eye keeps a list the page's.
  const withBlur = (prop, v) => {
    const rest = (pick(prop) || '').replace(/blur\([^)]*\)/, '').trim();
    return v ? `${rest} blur(${v})`.trim() : rest || 'none';
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const empty = (x) => (Array.isArray(x) ? !x.length : !x);
  const strip = (l) => l.map(({ at, ...x }) => (void at, x));
  const write = (next, o, toggle) => {
    const map = {};
    const page = { ...now.page };
    for (const k of ['box', 'txt', 'layer', 'bg']) {
      const offK = 'off' + k[0].toUpperCase() + k.slice(1);
      const changed = !same(next[k], now[k]);
      if (changed && !toggle) page[k] = false;
      // The first one hidden: was the list the page's own?
      if (toggle && changed && empty(now[offK])) page[k] = !ex(PROP[k]);
      const offEmpty = empty(next[offK]);
      if (changed) {
        // Back to how the page had it: drop the override.
        if (toggle && offEmpty && page[k]) map[PROP[k]] = '';
        else if (k === 'box' || k === 'txt')
          map[PROP[k]] = next[k].length
            ? fmtShadows(strip(next[k]), k === 'txt')
            : 'none';
        else map[PROP[k]] = withBlur(PROP[k], next[k]);
      }
      if (!same(next[offK], now[offK]) || page[k] !== now.page[k]) {
        const items = Array.isArray(next[offK])
          ? next[offK].map((x) => ({
              at: x.at,
              css: fmtShadows(strip([x]), k === 'txt'),
            }))
          : next[offK]
            ? [{ at: 0, css: next[offK] }]
            : [];
        map[OFF[k]] = packOff(items, page[k]);
      }
    }
    if (Object.keys(map).length) api.styles(map, o);
  };
  // The keys an effect lives under, shown or hidden.
  const keyOf = (e) =>
    e.kind === 'drop' || e.kind === 'inner'
      ? 'box'
      : e.kind === 'text'
        ? 'txt'
        : e.kind;
  const keysOf = (e) => {
    const k = keyOf(e);
    return e.off ? 'off' + k[0].toUpperCase() + k.slice(1) : k;
  };
  const without = (e) => {
    const k = keysOf(e);
    return {
      ...now,
      [k]: Array.isArray(now[k]) ? now[k].filter((_, j) => j !== e.i) : null,
    };
  };
  const toggle = (e) => {
    const next = without(e);
    const k = keyOf(e),
      offK = 'off' + k[0].toUpperCase() + k.slice(1);
    if (e.off) {
      if (Array.isArray(next[k])) {
        const { at, ...x } = e.s;
        next[k] = insertAt(
          next[k],
          Math.min(at ?? next[k].length, next[k].length),
          x,
        );
      } else next[k] = e.v;
    } else
      next[offK] = Array.isArray(next[offK])
        ? [...next[offK], { ...e.s, at: e.i }]
        : e.v;
    write(next, undefined, true);
  };
  const adding = (state, kind, s = SHADOW) =>
    kind === 'drop' || kind === 'inner'
      ? { ...state, box: [...state.box, { ...s, inset: kind === 'inner' }] }
      : kind === 'text'
        ? { ...state, txt: [...state.txt, { ...s, inset: false }] }
        : { ...state, [kind]: '4px' };
  const changeKind = (e, to) => {
    if (to === e.kind) return;
    const k = keysOf(e);
    if (
      (e.kind === 'drop' || e.kind === 'inner') &&
      (to === 'drop' || to === 'inner')
    )
      return write({
        ...now,
        [k]: now[k].map((x, j) =>
          j === e.i ? { ...x, inset: to === 'inner' } : x,
        ),
      });
    const { at, ...s } = e.s || SHADOW;
    void at;
    write(adding(without(e), to, s));
  };
  const putShadow = (e, patch, o) => {
    const k = keysOf(e);
    write(
      {
        ...now,
        [k]: now[k].map((x, j) => (j === e.i ? { ...x, ...patch } : x)),
      },
      o,
    );
  };
  const kinds = ['drop', 'inner', ...(texty ? ['text'] : []), 'layer', 'bg'];
  const own = (e) => e.off || !!ex(PROP[keyOf(e)]);
  const cur = open && list[open.n];
  return (
    <Section
      title="Effects"
      actions={
        <EffectAdd
          api={api}
          texty={texty}
          onShadow={() => write(adding(now, 'drop'))}
        />
      }
    >
      {list.map((e, n) => (
        <div
          key={n}
          className={'fz-effect' + (e.off ? ' off' : '')}
          style={{ gridColumn: '1 / -1' }}
        >
          <div className={'fz-field fz-eff' + (own(e) ? ' set' : '')}>
            <button
              type="button"
              className="fz-eff-set"
              aria-label="Effect settings"
              data-tip="Effect settings"
              onClick={(ev) =>
                setOpen({
                  n,
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <Icon name={EFFECT[e.kind][0]} />
            </button>
            <button
              type="button"
              className="fz-eff-kind"
              data-tip="Change the effect"
              onClick={(ev) =>
                openMenu(
                  ev.currentTarget,
                  kinds.map((k) => ({
                    label: EFFECT[k][1],
                    v: k,
                    icon: EFFECT[k][0],
                    on: k === e.kind,
                  })),
                  (k) => changeKind(e, k),
                )
              }
            >
              {EFFECT[e.kind][1]}
              <Icon name="chev-d" />
            </button>
            <button
              type="button"
              className="fz-eye"
              aria-label={e.off ? 'Show effect' : 'Hide effect'}
              data-tip={e.off ? 'Show effect' : 'Hide effect'}
              aria-pressed={!!e.off}
              onClick={() => toggle(e)}
            >
              <Icon name={e.off ? 'eye-off' : 'eye'} />
            </button>
          </div>
          <IconBtn
            icon="minus"
            tip="Remove effect"
            onClick={() => write(without(e))}
          />
        </div>
      ))}
      {cur && (
        <Popover
          anchor={open.at}
          title={EFFECT[cur.kind][1]}
          onClose={() => setOpen(null)}
        >
          <div className="fz-popgrid">
            {cur.s ? (
              <>
                <Field
                  prefix="X"
                  tip="X offset"
                  numeric
                  col="a"
                  value={fmtNum(cur.s.x)}
                  onChange={(v, o) =>
                    putShadow(
                      cur,
                      { x: parseFloat(v) || 0 },
                      { ...o, merge: o?.merge && 'sx' },
                    )
                  }
                />
                <Field
                  prefix="Y"
                  tip="Y offset"
                  numeric
                  col="b"
                  value={fmtNum(cur.s.y)}
                  onChange={(v, o) =>
                    putShadow(
                      cur,
                      { y: parseFloat(v) || 0 },
                      { ...o, merge: o?.merge && 'sy' },
                    )
                  }
                />
                <Field
                  prefix="Blur"
                  tip="Blur"
                  numeric
                  col="a"
                  min={0}
                  value={fmtNum(cur.s.blur)}
                  onChange={(v, o) =>
                    putShadow(
                      cur,
                      { blur: Math.max(0, parseFloat(v) || 0) },
                      { ...o, merge: o?.merge && 'sb' },
                    )
                  }
                />
                {cur.kind !== 'text' && (
                  <Field
                    prefix="Spread"
                    tip="Spread"
                    numeric
                    col="b"
                    value={fmtNum(cur.s.spread)}
                    onChange={(v, o) =>
                      putShadow(
                        cur,
                        { spread: parseFloat(v) || 0 },
                        { ...o, merge: o?.merge && 'ss' },
                      )
                    }
                  />
                )}
                <PaintRow
                  paint={{ type: 'solid', color: cur.s.color }}
                  vars={vars}
                  tip="Shadow colour"
                  onChange={(p, o) =>
                    putShadow(
                      cur,
                      { color: p.color },
                      { ...o, merge: o?.merge && 'sc' },
                    )
                  }
                />
              </>
            ) : (
              <Field
                prefix="Blur"
                tip="Blur"
                numeric
                col="a"
                min={0}
                value={cur.v}
                onChange={(v, o) =>
                  write(
                    { ...now, [keysOf(cur)]: v && parseFloat(v) ? v : null },
                    { ...o, merge: o?.merge && 'blur' },
                  )
                }
              />
            )}
          </div>
        </Popover>
      )}
    </Section>
  );
}

const attrOf = (info, n) => info.attrs.find(([k]) => k === n)?.[1] ?? null;

/** A layer's accessibility: what a screen reader says for it and calls it,
    whether Tab stops there, and hiding it from readers. Empty until it's asked
    for or the layer has one. */
export function AccessSection({ info, api }) {
  const [asked, setAsked] = useState(false);
  const label = attrOf(info, 'aria-label');
  const role = attrOf(info, 'role');
  const tab = attrOf(info, 'tabindex');
  const hidden = attrOf(info, 'aria-hidden');
  const on =
    asked || label != null || role != null || tab != null || hidden != null;
  const tabs = [
    { v: '', label: 'Auto', tip: 'As its tag has it' },
    { v: '0', label: 'In order', tip: 'Tab stops here, in the page’s order' },
    { v: '-1', label: 'Skipped', tip: 'Tab passes over it' },
  ];
  // (A number someone set stays one of the choices.)
  if (tab != null && !tabs.some((t) => t.v === tab))
    tabs.push({ v: tab, label: tab, tip: 'Its place in the tab order' });
  return (
    <Section
      title="Accessibility"
      actions={
        !on && (
          <IconBtn
            icon="plus"
            tip="Add accessibility"
            onClick={() => setAsked(true)}
          />
        )
      }
    >
      {on && (
        <>
          <TextField
            col="all"
            tip="Label"
            ph="Label: what a screen reader says"
            value={label || ''}
            onChange={(v) => api.attr('aria-label', v.trim() ? v : null)}
          />
          <Select
            col="all"
            tip="Role"
            icon="tag"
            value={role || ''}
            ph=""
            options={[
              { v: '', label: 'Role: as its tag says' },
              ...ROLES.map((r) => ({ v: r, label: r })),
              ...(role && !ROLES.includes(role)
                ? [{ v: role, label: role }]
                : []),
            ]}
            onChange={(v) => api.attr('role', v || null)}
          />
          <Label>Tab order</Label>
          <Seg
            col="all"
            label="Tab order"
            value={tab ?? ''}
            options={tabs}
            onChange={(v) => api.attr('tabindex', v === '' ? null : v)}
          />
          <Check
            label="Hidden from screen readers"
            on={hidden === 'true'}
            onChange={(v) => api.attr('aria-hidden', v ? 'true' : null)}
          />
        </>
      )}
    </Section>
  );
}

/* ---------- Motion ---------- */

// How each value reads in Motion's fields (opacity in percent).
const MOVES = {
  opacity: {
    icon: 'droplet',
    tip: 'Opacity',
    suffix: '%',
    min: 0,
    max: 100,
    show: (v) => v * 100,
    keep: (n) => n / 100,
  },
  x: { prefix: 'X', tip: 'X offset', suffix: 'px' },
  y: { prefix: 'Y', tip: 'Y offset', suffix: 'px' },
  scale: { icon: 'expand', tip: 'Scale', step: 0.01, min: 0 },
  rotate: { icon: 'angle', tip: 'Rotation', suffix: '°' },
  blur: { icon: 'blur', tip: 'Blur', suffix: 'px', min: 0 },
  duration: { icon: 'clock', tip: 'Duration', suffix: 's', step: 0.1, min: 0 },
  delay: { prefix: 'Delay', tip: 'Delay', suffix: 's', step: 0.1, min: 0 },
  speed: { prefix: 'Speed', tip: 'Speed', step: 0.05, min: -2, max: 2 },
  stagger: { prefix: 'Gap', tip: 'Gap', suffix: 's', step: 0.01, min: 0 },
};
// What a preset's values say, by kind and mode.
const movesWord = (kind, mode) =>
  kind === 'appear' || kind === 'words' || mode === 'in'
    ? 'Starts from'
    : mode === 'across'
      ? 'Moves from, and on past'
      : mode === 'mirror'
        ? 'Swings either way by'
        : 'Moves to';

/** Motion: the layer's appear, scroll, hover, press and loop effects
    (motion.js), each a row as Effects are: its preset, a preview on the
    stage and its settings. They play at every breakpoint, unless one is
    changed (or turned off) at Tablet or Phone, edited there: its own
    attribute at that width (data-fil-appear-phone). */
export function MotionSection({ infos, api, bp = 'base', words = false }) {
  const { openMenu } = useUI();
  const [open, setOpen] = useState(null);
  const later = useRef(0);
  useEffect(() => () => clearTimeout(later.current), []);
  const where = BREAKPOINTS.find((b) => b.id === bp)?.label || 'Desktop';
  /** Kind `kind` here: motionAt's, from the first layer that has one. */
  const at = (kind) => {
    for (const i of infos) {
      const m = motionAt((n) => attrOf(i, n), kind, bp);
      if (m.value != null) return m;
    }
    return { value: null, own: false, at: null };
  };
  const valueOf = (kind) => {
    const v = at(kind).value;
    return v == null || v.trim().toLowerCase() === 'none' ? null : v;
  };
  const on = MOTION_KINDS.filter((kind) => valueOf(kind) != null);
  // Turned off at this width (and on at a wider one).
  const off = MOTION_KINDS.filter(
    (kind) => at(kind).value != null && valueOf(kind) == null,
  );
  // (A text's words: only a text has them. A React app's play in a copy
  // over the text, motion.js overlay.)
  const left = MOTION_KINDS.filter(
    (kind) =>
      !on.includes(kind) &&
      !off.includes(kind) &&
      (kind !== 'words' || (words && infos.some((i) => i.text))),
  );
  // Played on the stage once it's there; after a drag on a field, once
  // it stops.
  const preview = (kind, wait = 0) => {
    clearTimeout(later.current);
    later.current = setTimeout(() => api.motionPreview?.(kind), wait);
  };
  const write = (kind, v, o) => {
    api.attr(motionAttr(kind, bp), v, o);
    if (v != null && api.motionPreview) preview(kind, o?.merge ? 450 : 60);
  };
  // A preset in place of the values set: when and how it starts stay.
  const pick = (kind, name) => {
    const { own } = parseMotion(kind, valueOf(kind));
    const keep = Object.fromEntries(
      Object.entries(own).filter(([key]) =>
        ['trigger', 'stagger', 'repeat', 'delay'].includes(key),
      ),
    );
    write(kind, formatMotion(kind, name, keep));
  };
  const presetMenu = (kind, at) => {
    const { preset } = parseMotion(kind, valueOf(kind));
    openMenu(
      at,
      Object.entries(MOTION[kind].presets).map(([name, p]) => ({
        label: p.label,
        v: name,
        on: name === preset,
      })),
      (name) => pick(kind, name),
    );
  };
  const cur = open && on.includes(open.kind) ? open : null;
  return (
    <Section
      title="Motion"
      actions={
        <>
          {api.motionTimeline && on.length > 0 && (
            <IconBtn
              icon="timeline"
              tip="Timeline"
              onClick={api.motionTimeline}
            />
          )}
          {left.length > 0 && (
            <IconBtn
              icon="plus"
              tip="Add motion"
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  left.map((kind) => ({
                    label: MOTION[kind].label,
                    sub: MOTION[kind].hint,
                    icon: MOTION[kind].icon,
                    v: kind,
                  })),
                  (kind) => write(kind, MOTION[kind].first),
                )
              }
            />
          )}
        </>
      }
    >
      {off.map((kind) => (
        <div key={kind} className="fz-effect" style={{ gridColumn: '1 / -1' }}>
          <div className="fz-field fz-eff set is-off">
            <span className="fz-eff-set" aria-hidden="true">
              <Icon name={MOTION[kind].icon} />
            </span>
            <span className="fz-eff-kind fz-motion">
              <b>{MOTION[kind].label}</b>
              <span>Off at {where}</span>
            </span>
          </div>
          <IconBtn icon="undo" tip="Reset" onClick={() => write(kind, null)} />
        </div>
      ))}
      {on.map((kind) => (
        <div key={kind} className="fz-effect" style={{ gridColumn: '1 / -1' }}>
          <div className="fz-field fz-eff set">
            <button
              type="button"
              className="fz-eff-set"
              aria-label={`${MOTION[kind].label} settings`}
              data-tip="Settings"
              onClick={(ev) =>
                setOpen({
                  kind,
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <Icon name={MOTION[kind].icon} />
            </button>
            <button
              type="button"
              className="fz-eff-kind fz-motion"
              data-tip="Preset"
              onClick={(ev) => presetMenu(kind, ev.currentTarget)}
            >
              <b>{MOTION[kind].label}</b>
              <span>
                {motionLabel(kind, valueOf(kind))}
                {bp !== 'base' && at(kind).own ? ` · ${where}` : ''}
              </span>
              <Icon name="chev-d" />
            </button>
            {api.motionPreview && (
              <button
                type="button"
                className="fz-eye"
                aria-label={`Preview ${MOTION[kind].label.toLowerCase()}`}
                data-tip="Preview"
                onClick={() => preview(kind)}
              >
                <Icon name="play" />
              </button>
            )}
          </div>
          {bp !== 'base' && at(kind).own ? (
            <IconBtn
              icon="undo"
              tip="Reset"
              onClick={() => {
                write(kind, null);
                if (open?.kind === kind) setOpen(null);
              }}
            />
          ) : (
            <IconBtn
              icon="minus"
              tip={bp === 'base' ? 'Remove' : `Off at ${where}`}
              onClick={() => {
                // At Desktop, gone at every size; at a smaller one, off there.
                if (bp === 'base')
                  api.attrs(
                    Object.fromEntries(
                      ['base', 'tablet', 'phone'].map((b) => [
                        motionAttr(kind, b),
                        null,
                      ]),
                    ),
                  );
                else write(kind, 'none');
                if (open?.kind === kind) setOpen(null);
              }}
            />
          )}
        </div>
      ))}
      {(on.length > 0 || off.length > 0) && bp !== 'base' && (
        <p className="fz-varnote">
          Changes here are for {where}
          {bp === 'tablet' ? ' and Phone' : ''}.
        </p>
      )}
      {cur && (
        <MotionPopover
          key={cur.kind}
          kind={cur.kind}
          value={valueOf(cur.kind)}
          anchor={cur.at}
          onSet={(v, o) => write(cur.kind, v, o)}
          onPreset={(at) => presetMenu(cur.kind, at)}
          onPreview={api.motionPreview ? () => preview(cur.kind) : null}
          onClose={() => setOpen(null)}
          noNumber={
            cur.kind === 'words' && !infos.some((i) => /\d/.test(i.text || ''))
          }
        />
      )}
    </Section>
  );
}

/** One effect's settings: its preset, the values it moves by (the preset's
    show greyed until changed) and when and how it plays. */
function MotionPopover({
  kind,
  value,
  anchor,
  onSet,
  onPreset,
  onPreview,
  onClose,
  noNumber,
}) {
  const k = MOTION[kind];
  const { preset, own } = parseMotion(kind, value);
  const s = resolveMotion(kind, value);
  const base = {
    ...k.timing,
    ...REST,
    ...((preset && k.presets[preset]) || {}),
  };
  const set = (key, v, o) => {
    const next = { ...own };
    if (v === '' || v == null) delete next[key];
    else next[key] = v;
    onSet(formatMotion(kind, preset, next), o);
  };
  const field = (key, col) => {
    const m = MOVES[key];
    const read = (v) =>
      v == null || v === '' ? '' : fmtNum(m.show ? m.show(+v) : +v, 3);
    return (
      <Field
        key={key}
        prefix={m.prefix}
        icon={m.icon}
        tip={m.tip}
        col={col}
        numeric
        unit=""
        strip={false}
        suffix={m.suffix}
        step={m.step || 1}
        min={m.min}
        max={m.max}
        value={key in own ? read(own[key]) : ''}
        ph={read(base[key])}
        onChange={(v, o) =>
          set(
            key,
            v === '' ? '' : m.keep ? m.keep(parseFloat(v)) : parseFloat(v),
            { ...o, merge: o?.merge && `motion:${kind}:${key}` },
          )
        }
        onReset={() => set(key, '')}
      />
    );
  };
  const cols = ['a', 'b'];
  const ticker = s.mode === 'ticker';
  const keyed = s.mode === 'keys';
  // A text's words: what `by` plays with.
  const by = kind === 'words' ? s.by : null;
  const moves =
    s.mode === 'speed'
      ? ['speed']
      : ticker || keyed
        ? []
        : by === 'read'
          ? ['opacity']
          : by && by !== 'words' && by !== 'letters'
            ? []
            : k.fields;
  const timing =
    by === 'read'
      ? []
      : by === 'type'
        ? ['stagger', 'delay']
        : by === 'scramble' || by === 'count'
          ? ['duration', 'delay']
          : by
            ? ['duration', 'stagger', 'delay']
            : kind === 'scroll'
              ? []
              : [
                  'duration',
                  ...(kind === 'appear' || kind === 'loop' ? ['delay'] : []),
                ];
  return (
    <Popover
      anchor={anchor}
      title={k.label}
      onClose={onClose}
      actions={
        onPreview && <IconBtn icon="play" tip="Preview" onClick={onPreview} />
      }
    >
      <div className="fz-popgrid">
        <button
          type="button"
          className="fz-field fz-select set"
          style={{ gridColumn: '1 / -1' }}
          aria-label="Preset"
          data-tip="Preset"
          onClick={(e) => onPreset(e.currentTarget)}
        >
          <span className="fz-pre" aria-hidden="true">
            <Icon name={k.icon} />
          </span>
          <span className="fz-sel">
            {preset ? k.presets[preset].label : 'Custom'}
          </span>
          <Icon name="chev-d" className="i fz-sel-i" />
        </button>
        {(kind === 'appear' || (by && by !== 'read')) && (
          <Seg
            col="all"
            label="When it plays"
            value={s.trigger === 'load' ? 'load' : 'view'}
            options={[
              { v: 'view', label: 'In view', tip: 'As it comes into view' },
              { v: 'load', label: 'On load', tip: 'As the page opens' },
            ]}
            onChange={(v) => set('trigger', v === 'view' ? '' : v)}
          />
        )}
        {ticker ? (
          <>
            <Label>Runs</Label>
            <Seg
              col="all"
              label="Which way it runs"
              value={s.x > 0 ? 'right' : 'left'}
              options={[
                { v: 'left', label: 'Leftwards', tip: 'Right to left' },
                { v: 'right', label: 'Rightwards', tip: 'Left to right' },
              ]}
              onChange={(v) => set('x', v === 'right' ? 1 : '')}
            />
            <p className="fz-varnote">
              Its children run past in a line, round and round, repeated to fill
              the frame it’s in. Duration is one round.
            </p>
          </>
        ) : keyed ? (
          <ScrollKeys value={s.keys} onSet={(v, o) => set('keys', v, o)} />
        ) : moves.length > 0 ? (
          <Label>
            {s.mode === 'speed'
              ? 'Lags the scroll by'
              : by === 'read'
                ? 'Before it’s lit'
                : movesWord(kind, s.mode)}
          </Label>
        ) : null}
        {by === 'count' && noNumber && (
          <p className="fz-varnote">
            This text has no number to count up. Its numbers are what move.
          </p>
        )}
        {moves.map((key, i) => field(key, cols[i % 2]))}
        {timing.length > 0 && <Label>Timing</Label>}
        {timing.map((key, i) => field(key, cols[i % 2]))}
        {kind !== 'scroll' &&
          !ticker &&
          (!by || by === 'words' || by === 'letters' || by === 'lines') && (
            <Select
              col="all"
              tip="Easing"
              icon="spline"
              value={s.ease}
              options={EASES}
              onChange={(v) => set('ease', v === base.ease ? '' : v)}
            />
          )}
        {by && by !== 'read' && s.trigger !== 'load' && (
          <Check
            label="Every time it comes into view"
            on={s.repeat === 'yes'}
            onChange={(v) => set('repeat', v ? 'yes' : '')}
          />
        )}
        {kind === 'appear' && (
          <>
            <Check
              label="Children one by one"
              on={s.stagger > 0}
              onChange={(v) => set('stagger', v ? 0.08 : '')}
            />
            {s.stagger > 0 && field('stagger', 'a')}
            {s.trigger !== 'load' && (
              <Check
                label="Every time it comes into view"
                on={s.repeat === 'yes'}
                onChange={(v) => set('repeat', v ? 'yes' : '')}
              />
            )}
          </>
        )}
      </div>
    </Popover>
  );
}

/** A scroll effect's keyframes (motion.js parseKeys): each a point of the
    layer's pass (0 coming in at the bottom, 100 leaving at the top) and
    what it is there, a value left blank not keyed at that point. */
function ScrollKeys({ value, onSet }) {
  const keys = parseKeys(value);
  const put = (next, o) => onSet(formatKeys(next), o);
  const change = (i, f, v, o) => {
    const next = keys.map((x) => ({ at: x.at, v: { ...x.v } }));
    if (f === 'at') next[i].at = Math.min(1, Math.max(0, v / 100));
    else if (v === '' || v == null || !Number.isFinite(v)) delete next[i].v[f];
    else next[i].v[f] = v;
    put(f === 'at' ? next.sort((a, b) => a.at - b.at) : next, {
      ...o,
      merge: o?.merge && `motion:keys:${i}:${f}`,
    });
  };
  // A new one halfway along the widest gap, as the layer is there.
  const add = () => {
    const pts = [0, ...keys.map((x) => x.at), 1];
    let best = 0;
    for (let i = 1; i < pts.length; i++)
      if (pts[i] - pts[i - 1] > pts[best + 1] - pts[best]) best = i - 1;
    const at = Math.round(((pts[best] + pts[best + 1]) / 2) * 100) / 100;
    const v = Object.fromEntries(
      Object.entries(atKeys(keys, at)).map(([f, n]) => [
        f,
        Math.round(n * 1000) / 1000,
      ]),
    );
    put(
      [...keys, { at, v: Object.keys(v).length ? v : { opacity: 1 } }].sort(
        (a, b) => a.at - b.at,
      ),
    );
  };
  const cols = ['a', 'b'];
  return (
    <>
      <Label>At points of its pass</Label>
      {keys.map((key, i) => (
        <div key={i} className="fz-keyframe" style={{ gridColumn: '1 / -1' }}>
          <div className="fz-popgrid">
            <Field
              prefix="At"
              tip="Where in its pass: 0 coming in at the bottom, 100 leaving at the top"
              col="a"
              numeric
              unit=""
              strip={false}
              suffix="%"
              step={5}
              min={0}
              max={100}
              value={fmtNum(key.at * 100, 1)}
              onChange={(v, o) => change(i, 'at', parseFloat(v), o)}
            />
            <div className="fz-keyframe-x" style={{ gridColumn: '3' }}>
              {keys.length > 1 && (
                <IconBtn
                  icon="minus"
                  tip="Remove"
                  onClick={() => put(keys.filter((_, j) => j !== i))}
                />
              )}
            </div>
            {STATE.map((f, j) => {
              const m = MOVES[f];
              const read = (v) =>
                v == null ? '' : fmtNum(m.show ? m.show(+v) : +v, 3);
              return (
                <Field
                  key={f}
                  prefix={m.prefix}
                  icon={m.icon}
                  tip={m.tip}
                  col={cols[j % 2]}
                  numeric
                  unit=""
                  strip={false}
                  suffix={m.suffix}
                  step={m.step || 1}
                  min={m.min}
                  max={m.max}
                  value={read(key.v[f])}
                  ph="–"
                  onChange={(v, o) =>
                    change(
                      i,
                      f,
                      v === ''
                        ? ''
                        : m.keep
                          ? m.keep(parseFloat(v))
                          : parseFloat(v),
                      o,
                    )
                  }
                  onReset={() => change(i, f, '')}
                />
              );
            })}
          </div>
        </div>
      ))}
      {keys.length < 6 && (
        <button
          type="button"
          className="btn btn-sm fz-addkey"
          style={{ gridColumn: '1 / -1' }}
          onClick={add}
        >
          <Icon name="plus" />
          Add a point
        </button>
      )}
    </>
  );
}

/* ---------- Form ---------- */

const KIND_OPTIONS = Object.entries(FIELD_KINDS).map(([v, k]) => ({
  v,
  label: k.label,
}));

/** The form the selection is in (blocks.js): its name, as its answers are
    kept, and its fields, each a row as Interactions' are (its settings in a
    popover), added, removed and renamed here. */
function FormSection({ api }) {
  const { openMenu } = useUI();
  const fm = api.form.of();
  const [open, setOpen] = useState(null);
  const add = (e) =>
    openMenu(
      e.currentTarget,
      [
        { h: 'Add a field' },
        ...Object.entries(FIELD_KINDS)
          .filter(([v]) => v !== 'file' || fm.files)
          .map(([v, k]) => ({ label: k.label, icon: k.icon, v })),
      ],
      (v) => api.form.add(v),
    );
  const cur = open && fm.fields.find((f) => f.fil === open.fil);
  return (
    <Section
      title="Form"
      actions={<IconBtn icon="plus" tip="Add a field" onClick={add} />}
    >
      {fm.fields.length > 1 && (
        <Select
          col="all"
          tip="Steps"
          icon="stack-v"
          value={String(api.form.stepCount() || 1)}
          options={[1, 2, 3, 4]
            .filter((n) => n <= fm.fields.length)
            .map((n) => ({
              v: String(n),
              label: n === 1 ? 'All on one page' : `${n} steps`,
            }))}
          onChange={(v) => api.form.steps(+v)}
        />
      )}
      <TextField
        icon="list-checks"
        col="all"
        tip="Form name, as its answers are kept"
        mono
        value={fm.name}
        ph="contact"
        onChange={(v) => api.form.rename(v)}
      />
      {fm.fields.map((f) => (
        <div key={f.fil} className="fz-effect" style={{ gridColumn: '1 / -1' }}>
          <div className="fz-field fz-eff set">
            <button
              type="button"
              className="fz-eff-set"
              aria-label={`${f.label} settings`}
              data-tip="Settings"
              onClick={(ev) =>
                setOpen({
                  fil: f.fil,
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <Icon name={FIELD_KINDS[f.kind].icon} />
            </button>
            <button
              type="button"
              className="fz-eff-kind fz-motion"
              onClick={(ev) =>
                setOpen({
                  fil: f.fil,
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <b>{f.label}</b>
              <span>
                {FIELD_KINDS[f.kind].label}
                {f.required ? ' · Required' : ''}
              </span>
              <Icon name="chev-d" />
            </button>
          </div>
          <IconBtn
            icon="minus"
            tip="Remove"
            onClick={() => {
              api.form.remove(f.fil);
              if (open?.fil === f.fil) setOpen(null);
            }}
          />
        </div>
      ))}
      {!fm.fields.length && (
        <p className="fz-varnote">No fields yet: add one with +.</p>
      )}
      <p className="fz-varnote">
        Here it shows what it says once it’s sent, and sends nothing. On your
        own host, connect it to the service you collect answers with.
      </p>
      {cur && (
        <Popover anchor={open.at} title="Field" onClose={() => setOpen(null)}>
          <div className="fz-popgrid">
            <Label>Called</Label>
            <TextField
              col="all"
              tip="Its label"
              value={cur.label}
              ph="What to fill in"
              onChange={(v) => api.form.label(cur.fil, v)}
            />
            <Select
              col="all"
              tip="Kind of field"
              icon={FIELD_KINDS[cur.kind].icon}
              value={cur.kind}
              options={KIND_OPTIONS.filter(
                (o) => o.v !== 'file' || fm.files || cur.kind === 'file',
              )}
              onChange={(v) => api.form.kind(cur.fil, v)}
            />
            <Check
              label="Required"
              on={cur.required}
              onChange={(v) => api.form.required(cur.fil, v)}
            />
            {(cur.kind === 'choice' || cur.kind === 'radio') && (
              <>
                <Label>Choices, one a line</Label>
                <TextField
                  area
                  rows={4}
                  col="all"
                  tip="Choices"
                  value={(cur.options || []).join('\n')}
                  onChange={(v) => api.form.options(cur.fil, v)}
                />
              </>
            )}
            <p className="fz-varnote">
              Answers are kept under <code>{cur.name}</code>.
            </p>
            <button
              type="button"
              className="btn btn-sm"
              style={{ gridColumn: '1 / -1' }}
              onClick={() => api.form.select(cur.fil)}
            >
              Select it on the page
            </button>
          </div>
        </Popover>
      )}
    </Section>
  );
}

/* ---------- Interactions ---------- */

/** Interactions: what a click on the layer does (interactions.js), each a
    row as Motion's are (its target picked from the row, its settings in a
    popover), and the layer as an overlay: hidden until a click opens it
    over the page. */
function InteractionsSection({ infos, api, bp = 'base' }) {
  const { openMenu } = useUI();
  const it = api.interact;
  const info = infos.at(-1);
  const [open, setOpen] = useState(null);
  // Away from Desktop, the clicks of that size: its own, else what's above it.
  const sizeAttr = bp === 'tablet' || bp === 'phone' ? `${CLICK}-${bp}` : null;
  const ownSize = sizeAttr ? attrOf(info, sizeAttr) : null;
  const sizeLabel = sizeAttr
    ? BREAKPOINTS.find((b) => b.id === bp)?.label
    : null;
  const list = parseClick(ownSize != null ? ownSize : attrOf(info, CLICK));
  const dragHow = attrOf(info, 'data-fil-drag');
  const ovRaw = attrOf(info, OVERLAY);
  const overlay = ovRaw != null ? parseOverlay(ovRaw) : null;
  const overlays = it.overlays();
  const pages = (api.sitePages || []).filter((p) => !p.detail);
  const write = (next, extra) => it.write(next, extra, sizeAttr || CLICK);
  const setAt = (i, a, extra) =>
    write(
      list.map((x, j) => (j === i ? a : x)),
      extra,
    );

  // What each action reads as in its row.
  const overlayName = (anchor) =>
    overlays.find((o) => o.anchor === anchor)?.name ||
    (anchor ? 'Gone' : 'Choose an overlay');
  const goLabel = (to) => {
    const h = String(to || '').trim();
    if (!h) return 'Choose where';
    if (h.startsWith('#'))
      return (
        api.links?.sections().find((s) => '#' + s.anchor === h)?.label || h
      );
    const p = pages.find((x) => x.href === h);
    if (p) return p.name;
    try {
      return new URL(h).host || h;
    } catch {
      return h;
    }
  };
  const stateOf = (a) => {
    const s = it.states();
    const t =
      !a.of || a.of === 'this'
        ? s.here
        : /^all\s+/i.test(a.of)
          ? s.kinds.find((k) => 'all ' + k.key === a.of)
          : it.named(a.of)?.comp;
    return { s, t };
  };
  const toLabel = (to) =>
    !to || /^next$/i.test(to)
      ? 'its next state'
      : /^default$/i.test(to)
        ? 'Default'
        : to;
  // The component a switch acts on, by name.
  const whoOf = (a) => {
    const { t } = stateOf(a);
    return !a.of || a.of === 'this'
      ? t?.name || 'Its component'
      : /^all\s+/i.test(a.of)
        ? `Every ${t?.name || 'one'}`
        : t?.label || a.of;
  };
  // A layer a click opens, shows or slides, by name.
  const layerName = (anchor) =>
    anchor ? it.named(anchor)?.name || 'Gone' : 'Choose a layer';
  const summary = (a) => {
    if (a.do === 'go') return goLabel(a.to);
    if (a.do === 'open') return overlayName(a.overlay);
    if (a.do === 'close')
      return a.overlay ? overlayName(a.overlay) : 'The one it’s in';
    if (a.do === 'toggle')
      return a.of ? layerName(a.of) : 'The question it’s in';
    if (a.do === 'show') return layerName(a.of);
    if (a.do === 'slide')
      return `${layerName(a.of)}, ${/^prev/i.test(a.to || '') ? 'back' : 'on'}`;
    if (a.do === 'zoom') return 'Its picture, full screen';
    return `${whoOf(a)} to ${toLabel(a.to)}`;
  };

  // Pickers, each a menu from the row (or the popover).
  const pickGo = (el, i) => {
    // (Not an overlay: it opens, it isn't scrolled to.)
    const sections = (api.links ? api.links.sections() : []).filter(
      (s) => !overlays.some((o) => o.fil === s.id),
    );
    const cur = i == null ? '' : list[i].to || '';
    openMenu(
      el,
      [
        ...(pages.length
          ? [
              { h: 'Pages of the site' },
              ...pages.map((p) => ({
                label: p.name,
                v: 'page:' + p.href,
                sub:
                  (p.home
                    ? '/ · the home page'
                    : `/${p.slug ?? p.href.replace(/[.]html$/, '')}`) +
                  (p.here ? ' · this page' : ''),
                icon: p.home ? 'home' : 'file',
                on: cur === p.href,
              })),
            ]
          : []),
        ...(sections.length
          ? [
              { h: 'Places on this page' },
              ...sections.map((s) => ({
                label: s.label,
                v: 'sec:' + s.id,
                sub: `#${s.anchor}`,
                icon: 'hash',
                on: cur === '#' + s.anchor,
              })),
            ]
          : []),
        { h: 'Another site' },
        { label: 'A web address…', v: 'url', icon: 'arrow-ne' },
      ],
      (v) => {
        const at = i == null ? list.length : i;
        const prev = i == null ? { do: 'go' } : list[i];
        const next = (a, extra) =>
          i == null ? write([...list, a], extra) : setAt(i, a, extra);
        if (v.startsWith('page:')) return next({ ...prev, to: v.slice(5) });
        const s = sections.find((x) => 'sec:' + x.id === v);
        if (s)
          return next(
            { do: 'go', to: '#' + s.anchor },
            s.has ? [] : [{ t: 'attr', id: s.id, n: 'id', v: s.anchor }],
          );
        if (v === 'url') {
          if (i == null) write([...list, { do: 'go' }]);
          setOpen({
            i: at,
            at:
              el.closest('.fz-eff')?.getBoundingClientRect() ||
              el.getBoundingClientRect(),
            focus: 'url',
          });
        }
      },
    );
  };
  const pickOverlay = (el, i, kind) => {
    const cur = i == null ? null : list[i].overlay || null;
    openMenu(
      el,
      [
        ...(kind === 'close'
          ? [
              {
                label: 'The one it’s in',
                v: '@in',
                icon: 'x',
                sub: 'Or the one on top',
                on: i != null && !cur,
              },
            ]
          : []),
        ...(overlays.length
          ? [
              { h: 'Overlays on this page' },
              ...overlays.map((o) => ({
                label: o.name,
                v: 'ov:' + o.anchor,
                sub: o.anchor ? `#${o.anchor}` : '',
                icon: 'frame',
                on: cur === o.anchor,
              })),
            ]
          : []),
        ...(kind === 'open'
          ? [
              { h: 'New' },
              {
                label: 'New overlay',
                v: '@new',
                sub: 'At the end of the page, to design',
                icon: 'plus',
              },
            ]
          : []),
      ],
      (v) => {
        const rest = i == null ? list : list.filter((_, j) => j !== i);
        if (v === '@new') return it.newOverlay(rest);
        const a = {
          do: kind,
          ...(v.startsWith('ov:') ? { overlay: v.slice(3) } : {}),
        };
        if (i == null) write([...list, a]);
        else setAt(i, a);
      },
    );
  };
  const pickTarget = (el, i) => {
    const { here, others, kinds } = it.states();
    const a = list[i];
    openMenu(
      el,
      [
        ...(here
          ? [
              { h: 'This component' },
              {
                label: here.name,
                v: 'here',
                sub: here.variants.length
                  ? `${here.variants.length + 1} states`
                  : 'No variants yet',
                icon: 'component',
                on: !a.of || a.of === 'this',
              },
            ]
          : []),
        ...(others.length
          ? [
              { h: 'Others on this page' },
              ...others.map((o) => ({
                label: o.label,
                v: 'one:' + o.fil,
                sub: o.name + (o.anchor ? ` · #${o.anchor}` : ''),
                icon: 'component',
                on: !!o.anchor && a.of === o.anchor,
              })),
            ]
          : []),
        ...(kinds.length
          ? [
              { h: 'All of a kind' },
              ...kinds.map((k) => ({
                label: `Every ${k.name}`,
                v: 'all:' + k.fil,
                sub: `${k.count} on this page`,
                icon: 'layers',
                on: a.of === 'all ' + k.key,
              })),
            ]
          : []),
        ...(!here && !others.length
          ? [{ label: 'No components on this page', v: '', disabled: true }]
          : []),
      ],
      (v) => {
        if (!v) return;
        const [k, fil] = v.includes(':')
          ? [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)]
          : [v, here?.fil];
        const label = (k === 'one' ? others.find((o) => o.fil === fil) : null)
          ?.label;
        setAt(i, {
          do: 'state',
          to: 'next',
          target: { fil, here: k === 'here', every: k === 'all', label },
        });
      },
    );
  };
  const pickState = (el, i) => {
    const a = list[i];
    const { t } = stateOf(a);
    const names = t?.variants || [];
    openMenu(
      el,
      [
        {
          label: 'Its next state',
          v: 'next',
          sub: names.length
            ? ['Default', ...names].join(' → ')
            : 'Its variants, in turn',
          icon: 'arrow-r',
          on: !a.to || /^next$/i.test(a.to),
        },
        { h: 'A state' },
        {
          label: 'Default',
          v: 'default',
          sub: 'The main itself',
          icon: 'component',
          on: /^default$/i.test(a.to || ''),
        },
        ...names.map((n) => ({
          label: n,
          v: n,
          icon: 'component',
          on: (a.to || '').toLowerCase() === n.toLowerCase(),
        })),
      ],
      (v) => setAt(i, { ...a, to: v }),
    );
  };
  // The layer a click opens or closes, shows, or slides.
  const pickLayer = (el, i, kind) => {
    const { list: layers, inDetails } = it.targets(kind);
    const a = i == null ? { do: kind } : list[i];
    const put = (next) => (i == null ? write([...list, next]) : setAt(i, next));
    openMenu(
      el,
      [
        ...(kind === 'toggle' && inDetails
          ? [
              {
                label: 'The question it’s in',
                v: '@in',
                sub: 'Its answer opens and closes',
                icon: 'chev-d',
                on: i != null && !a.of,
              },
            ]
          : []),
        ...(layers.length
          ? [
              {
                h:
                  kind === 'slide'
                    ? 'Rows that scroll sideways'
                    : 'Layers with an id',
              },
              ...layers.map((l) => ({
                label: l.name,
                v: 'l:' + l.fil,
                sub: l.anchor ? `#${l.anchor}` : 'Gets an id',
                icon: kind === 'slide' ? 'slides' : 'layers',
                on: !!l.anchor && a.of === l.anchor,
              })),
            ]
          : [
              {
                label:
                  kind === 'slide'
                    ? 'No row here scrolls sideways'
                    : 'No layer here has an id',
                v: '',
                disabled: true,
              },
            ]),
      ],
      (v) => {
        if (!v) return;
        if (v === '@in') {
          const { of, ...rest } = a;
          void of;
          return put(rest);
        }
        const l = layers.find((x) => 'l:' + x.fil === v);
        if (l) put({ ...a, do: kind, target: { fil: l.fil, label: l.name } });
      },
    );
  };
  const kindMenu = (i, el) => {
    const a = list[i];
    if (a.do === 'go') return pickGo(el, i);
    if (a.do === 'open' || a.do === 'close') return pickOverlay(el, i, a.do);
    if (a.do === 'toggle' || a.do === 'show' || a.do === 'slide')
      return pickLayer(el, i, a.do);
    if (a.do === 'zoom') return;
    return pickState(el, i);
  };

  const add = (e) => {
    const el = e.currentTarget;
    openMenu(
      el,
      [
        { h: 'On click' },
        ...ACTION_KINDS.map((k) => ({
          label: ACTIONS[k].label,
          sub: ACTIONS[k].hint,
          icon: ACTIONS[k].icon,
          v: k,
        })),
        ...(overlay
          ? []
          : [
              { h: 'This layer' },
              {
                label: 'Make it an overlay',
                sub: 'Hidden until a click opens it over the page',
                icon: 'frame',
                v: '@overlay',
              },
            ]),
      ],
      (v) => {
        if (v === '@overlay') return it.setOverlay({});
        if (v === 'go') return pickGo(el, null);
        if (v === 'open')
          return overlays.length
            ? pickOverlay(el, null, 'open')
            : it.newOverlay(list);
        if (v === 'close') return write([...list, { do: 'close' }]);
        if (v === 'zoom') return write([...list, { do: 'zoom' }]);
        if (v === 'toggle' && it.targets('toggle').inDetails)
          return write([...list, { do: 'toggle' }]);
        if (v === 'toggle' || v === 'show' || v === 'slide')
          return pickLayer(el, null, v);
        if (v === 'state') {
          const { here } = it.states();
          write([
            ...list,
            {
              do: 'state',
              to: 'next',
              ...(here ? { target: { fil: here.fil, here: true } } : {}),
            },
          ]);
          if (!here)
            setTimeout(
              () => setOpen({ i: list.length, at: el.getBoundingClientRect() }),
              0,
            );
        }
      },
    );
  };

  const cur =
    open && (open.i === 'overlay' ? overlay : list[open.i]) ? open : null;
  // What the click being edited does, on the page meanwhile.
  const curAction = cur && cur.i !== 'overlay' ? list[cur.i] : null;
  const curKey = curAction ? JSON.stringify(curAction) : '';
  useEffect(() => {
    if (!curKey) return;
    it.peek?.(curAction);
    return () => it.peek?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curKey]);
  return (
    <Section
      title="Interactions"
      actions={<IconBtn icon="plus" tip="Add an interaction" onClick={add} />}
    >
      <Select
        col="all"
        tip="Can be dragged"
        icon="move3d"
        value={dragHow || 'off'}
        options={[
          { v: 'off', label: 'Stays where it is' },
          { v: 'free', label: 'Visitors can drag it' },
          { v: 'x', label: 'Drag left and right' },
          { v: 'y', label: 'Drag up and down' },
        ]}
        onChange={(v) => it.setDrag(v === 'off' ? null : v)}
      />
      {overlay && (
        <div className="fz-effect" style={{ gridColumn: '1 / -1' }}>
          <div className="fz-field fz-eff set">
            <button
              type="button"
              className="fz-eff-set"
              aria-label="Overlay settings"
              data-tip="Settings"
              onClick={(ev) =>
                setOpen({
                  i: 'overlay',
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <Icon name="frame" />
            </button>
            <button
              type="button"
              className="fz-eff-kind fz-motion"
              data-tip="Where it opens"
              onClick={(ev) =>
                setOpen({
                  i: 'overlay',
                  at: ev.currentTarget
                    .closest('.fz-eff')
                    .getBoundingClientRect(),
                })
              }
            >
              <b>Overlay</b>
              <span>
                {SPOTS.find((s) => s.v === overlay.at)?.label} ·{' '}
                {overlay.backdrop === 'none'
                  ? 'No backdrop'
                  : BACKDROPS.find((b) => b.v === overlay.backdrop)?.label}
              </span>
              <Icon name="chev-d" />
            </button>
          </div>
          <IconBtn
            icon="minus"
            tip="No longer an overlay"
            onClick={() => it.setOverlay(null)}
          />
        </div>
      )}
      {sizeAttr && ownSize != null && (
        <div className="fz-size-note" style={{ gridColumn: '1 / -1' }}>
          <span>{sizeLabel}’s own clicks</span>
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={() => it.resetSize(sizeAttr)}
          >
            Reset
          </button>
        </div>
      )}
      {list.map((a, i) => {
        const ov =
          a.do === 'open' && overlays.find((o) => o.anchor === a.overlay);
        return (
          <div key={i} className="fz-effect" style={{ gridColumn: '1 / -1' }}>
            <div className="fz-field fz-eff set">
              <button
                type="button"
                className="fz-eff-set"
                aria-label={`${ACTIONS[a.do].label} settings`}
                data-tip="Settings"
                onClick={(ev) =>
                  setOpen({
                    i,
                    at: ev.currentTarget
                      .closest('.fz-eff')
                      .getBoundingClientRect(),
                  })
                }
              >
                <Icon name={ACTIONS[a.do].icon} />
              </button>
              <button
                type="button"
                className="fz-eff-kind fz-motion"
                data-tip={ACTIONS[a.do].hint}
                onClick={(ev) => kindMenu(i, ev.currentTarget)}
              >
                <b>{ACTIONS[a.do].label}</b>
                <span>{summary(a)}</span>
                <Icon name="chev-d" />
              </button>
              {ov && (
                <button
                  type="button"
                  className="fz-eye"
                  aria-label={`Design ${ov.name}`}
                  data-tip="Design it"
                  onClick={() => it.select(ov.fil)}
                >
                  <Icon name="arrow-r" />
                </button>
              )}
            </div>
            <IconBtn
              icon="minus"
              tip="Remove"
              onClick={() => {
                write(list.filter((_, j) => j !== i));
                if (open?.i === i) setOpen(null);
              }}
            />
          </div>
        );
      })}
      {list.length > 1 && (
        <p className="fz-varnote">A click does these in order.</p>
      )}
      {cur && cur.i === 'overlay' && (
        <Popover anchor={cur.at} title="Overlay" onClose={() => setOpen(null)}>
          <div className="fz-popgrid">
            <Label>Opens</Label>
            <Select
              col="all"
              tip="Where it opens"
              icon="frame"
              value={overlay.at}
              options={SPOTS}
              onChange={(v) => it.setOverlay({ ...overlay, at: v })}
            />
            <Label>Behind it</Label>
            <Seg
              col="all"
              label="Behind it"
              value={overlay.backdrop}
              options={BACKDROPS}
              onChange={(v) => it.setOverlay({ ...overlay, backdrop: v })}
            />
            <Check
              label="A click outside closes it"
              on={overlay.outside !== 'stay'}
              onChange={(v) =>
                it.setOverlay({ ...overlay, outside: v ? 'close' : 'stay' })
              }
            />
            <p className="fz-varnote">
              Hidden until a click opens it. Esc closes it too. It shows here
              while you design it.
            </p>
          </div>
        </Popover>
      )}
      {cur && cur.i !== 'overlay' && (
        <ActionPopover
          key={cur.i}
          a={list[cur.i]}
          anchor={cur.at}
          focus={cur.focus}
          summary={summary}
          whoOf={whoOf}
          stateOf={stateOf}
          toLabel={toLabel}
          overlays={overlays}
          onSet={(a) => setAt(cur.i, a)}
          onPick={(el, which) =>
            which === 'target'
              ? list[cur.i].do === 'state'
                ? pickTarget(el, cur.i)
                : pickLayer(el, cur.i, list[cur.i].do)
              : kindMenu(cur.i, el)
          }
          onDesign={(fil) => it.select(fil)}
          onClose={() => setOpen(null)}
        />
      )}
    </Section>
  );
}

/** One click action's settings: what it goes to, opens, closes or switches. */
function ActionPopover({
  a,
  anchor,
  focus,
  summary,
  whoOf,
  stateOf,
  toLabel,
  overlays,
  onSet,
  onPick,
  onDesign,
  onClose,
}) {
  const k = ACTIONS[a.do];
  const pickBtn = (label, icon, which, tip) => (
    <button
      type="button"
      className="fz-field fz-select set"
      style={{ gridColumn: '1 / -1' }}
      aria-label={tip}
      data-tip={tip}
      onClick={(e) => onPick(e.currentTarget, which)}
    >
      <span className="fz-pre" aria-hidden="true">
        <Icon name={icon} />
      </span>
      <span className="fz-sel">{label}</span>
      <Icon name="chev-d" className="i fz-sel-i" />
    </button>
  );
  const ov = a.overlay && overlays.find((o) => o.anchor === a.overlay);
  const st = a.do === 'state' ? stateOf(a) : null;
  const local = a.do === 'go' && String(a.to || '').startsWith('#');
  return (
    <Popover anchor={anchor} title={k.label} onClose={onClose}>
      <div className="fz-popgrid">
        {a.do === 'go' && (
          <>
            <Label>Goes to</Label>
            {pickBtn(
              summary(a),
              'link',
              'kind',
              'A page or a place on this page',
            )}
            <AutoFocus on={focus === 'url'}>
              <TextField
                icon="link"
                col="all"
                tip="Address"
                mono
                value={a.to || ''}
                ph="https://, a page or #place"
                onChange={(v) => onSet({ ...a, to: v.trim() })}
              />
            </AutoFocus>
            {!local && (
              <Check
                label="Open in a new tab"
                on={a.tab === 'new'}
                onChange={(v) => onSet({ ...a, tab: v ? 'new' : null })}
              />
            )}
          </>
        )}
        {(a.do === 'open' || a.do === 'close') && (
          <>
            <Label>{a.do === 'open' ? 'Opens' : 'Closes'}</Label>
            {pickBtn(
              summary(a),
              'frame',
              'kind',
              a.do === 'open'
                ? 'The overlay it opens'
                : 'The overlay it closes',
            )}
            {ov && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ gridColumn: '1 / -1' }}
                onClick={() => onDesign(ov.fil)}
              >
                Design {ov.name}
              </button>
            )}
            {a.do === 'open' && (
              <p className="fz-varnote">
                A click on it again, outside the overlay, closes it. It shows on
                the page while this is open.
              </p>
            )}
          </>
        )}
        {a.do === 'state' && (
          <>
            <Label>Switches</Label>
            {pickBtn(
              st.t ? whoOf(a) : 'Choose a component',
              'component',
              'target',
              'The component it switches',
            )}
            <Label>To</Label>
            {pickBtn(
              toLabel(a.to).replace(/^./, (c) => c.toUpperCase()),
              'arrow-r',
              'kind',
              'The state it switches to',
            )}
            {st.t && !st.t.variants.length && (
              <p className="fz-varnote">
                {st.t.name} has no variants yet. Add one (Open, Selected…) to
                its main, and a click switches to it.
              </p>
            )}
            {st.t && !st.t.variants.length && st.t.onMain && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ gridColumn: '1 / -1' }}
                onClick={st.t.onMain}
              >
                Open its main
              </button>
            )}
            {st.t && st.t.variants.length > 0 && (
              <p className="fz-varnote">
                A state shows how its variant looks; the words stay this one’s.
                It shows on the page while this is open.
              </p>
            )}
          </>
        )}
        {(a.do === 'toggle' || a.do === 'show' || a.do === 'slide') && (
          <>
            <Label>
              {a.do === 'toggle'
                ? 'Opens or closes'
                : a.do === 'show'
                  ? 'Shows'
                  : 'Moves'}
            </Label>
            {pickBtn(
              summary(a).replace(/, (back|on)$/, ''),
              a.do === 'slide'
                ? 'slides'
                : a.do === 'toggle'
                  ? 'chev-d'
                  : 'layers',
              'target',
              'The layer it acts on',
            )}
            {a.do === 'slide' && (
              <Seg
                col="all"
                label="Which way"
                value={/^prev/i.test(a.to || '') ? 'prev' : 'next'}
                options={[
                  { v: 'prev', label: 'Back', tip: 'To the card before' },
                  { v: 'next', label: 'On', tip: 'To the next card' },
                ]}
                onChange={(v) => onSet({ ...a, to: v })}
              />
            )}
            <p className="fz-varnote">
              {a.do === 'toggle'
                ? a.of
                  ? 'A click shows it, the next hides it.'
                  : 'In an FAQ’s question: its answer opens, eased, and closes again.'
                : a.do === 'show'
                  ? 'The others beside it that a click shows are hidden. The tab of the one showing in the file has the current look: a click hands it on.'
                  : 'The row moves on by a card, back to the start from the end.'}
            </p>
          </>
        )}
        {a.do === 'zoom' && (
          <p className="fz-varnote">
            Its picture opens over the page, with arrows through the others
            around it that zoom too. Esc or a click outside closes it.
          </p>
        )}
      </div>
    </Popover>
  );
}

/** Focuses the field inside it once, when `on`. */
function AutoFocus({ on, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (on) ref.current?.querySelector('input,textarea')?.focus();
  }, [on]);
  return (
    <div ref={ref} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}

/** A picture's address on the page, when it's a file in the library. */
export const pictureFile = (info) =>
  /^facet:asset\/[0-9a-f-]{36}$/.test(attrOf(info, 'src') || '');

// The size of a picture's box on the page.
const boxOf = (computed) => computed?.rect?.slice(2) || null;

/** A picture's box crops it, so there's a part of it to keep in frame: at
    Fill, with its sizes known and its place readable. */
export const picturePlaces = (computed) =>
  computed?.values?.['object-fit'] === 'cover' &&
  computed?.values?.['object-position'] != null &&
  !!cropWindow(computed?.natural, boxOf(computed));

/** And some of it's cut off at this size. */
export const picturesCrop = (computed) =>
  picturePlaces(computed) &&
  cropsAtAll(cropWindow(computed.natural, boxOf(computed)));

/** The whole picture, what its box shows of it lit and the rest dimmed.
    Drag, or click, to choose what stays in frame as the box crops it, at the
    breakpoint shown, as any style is; double-click to centre it. The arrow
    keys move it too, by two sliders (Design leaves a field its keys). */
export function PictureWindow({ src, computed, onChange }) {
  const ref = useRef(null);
  const natural = computed?.natural;
  const win = picturePlaces(computed)
    ? cropWindow(natural, boxOf(computed))
    : null;
  const value = computed?.values?.['object-position'];
  // Where it's being dragged to, until the page reads that back.
  const [held, setHeld] = useState(null);
  const moving = useRef(false);
  useEffect(() => {
    if (!moving.current) setHeld(null);
  }, [value]);
  const at = held || parsePlace(value);
  const put = (next, merge = true) => {
    if (next.x === at.x && next.y === at.y) return;
    setHeld(next);
    onChange(placeValue(next), merge ? { merge: true } : undefined);
  };
  const cuts = cropsAtAll(win);
  const rect = cuts ? windowRect(win, at) : null;
  const down = (e) => {
    if (!cuts || e.button !== 0) return;
    e.preventDefault();
    const box = ref.current.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width,
      py = (e.clientY - box.top) / box.height;
    // Held inside the window it moves from there; outside, it comes to the
    // pointer first.
    const inside =
      px >= rect.left &&
      px <= rect.left + rect.width &&
      py >= rect.top &&
      py <= rect.top + rect.height;
    const off = inside
      ? [px - rect.left - rect.width / 2, py - rect.top - rect.height / 2]
      : [0, 0];
    let last = at;
    const go = (x, y) => {
      const next = placeAt(
        win,
        (x - box.left) / box.width - off[0],
        (y - box.top) / box.height - off[1],
        last,
      );
      if (next.x === last.x && next.y === last.y) return;
      last = next;
      setHeld(next);
      onChange(placeValue(next), { merge: true });
    };
    moving.current = true;
    go(e.clientX, e.clientY);
    const move = (m) => go(m.clientX, m.clientY);
    const up = () => {
      moving.current = false;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };
  const ratio =
    natural?.[0] > 0 && natural?.[1] > 0 ? natural[0] / natural[1] : 16 / 10;
  return (
    <div className="fz-picbox">
      <div
        ref={ref}
        className={'fz-pic' + (cuts ? ' is-cut' : '')}
        style={{ '--r': ratio }}
        onPointerDown={down}
        onDoubleClick={() => cuts && put({ x: 50, y: 50 }, false)}
      >
        {src ? (
          <img src={src} alt="" draggable={false} />
        ) : (
          <Icon name="image" />
        )}
        {cuts && cropsAcross(win) && (
          <input
            type="range"
            className="fz-pic-key"
            min={0}
            max={100}
            value={Math.round(at.x)}
            aria-label="Focal point across"
            onChange={(e) => put({ ...at, x: Number(e.target.value) })}
          />
        )}
        {cuts && cropsDown(win) && (
          <input
            type="range"
            className="fz-pic-key"
            min={0}
            max={100}
            value={Math.round(at.y)}
            aria-label="Focal point down"
            onChange={(e) => put({ ...at, y: Number(e.target.value) })}
          />
        )}
        {cuts && (
          <span
            className="fz-pic-win"
            style={{
              left: `${rect.left * 100}%`,
              top: `${rect.top * 100}%`,
              width: `${rect.width * 100}%`,
              height: `${rect.height * 100}%`,
            }}
          />
        )}
      </div>
    </div>
  );
}

function ContentSection({ info, computed, api }) {
  const { openMenu } = useUI();
  const tag = info.tag;
  const [regen, setRegen] = useState(null);
  const making = api.regenerating?.(info.id);
  if (tag === 'img') {
    // What the page shows (a library image's signed link), never an
    // address only the studio reads.
    const src = /^(https?:|blob:|data:image\/)/.test(computed?.src || '')
      ? computed.src
      : '';
    const places = picturesCrop(computed);
    return (
      <Section title="Image">
        <div className="fz-picrow" style={{ gridColumn: '1 / -1' }}>
          <PictureWindow
            src={src}
            computed={computed}
            onChange={(v, o) =>
              api.style('object-position', v, {
                ...o,
                merge: o?.merge && 'object-position',
              })
            }
          />
          <div className="fz-picnote">
            <b>
              {computed?.natural?.[0] > 0
                ? `${computed.natural[0]} × ${computed.natural[1]}`
                : /^facet:slot(#|$)/.test(attrOf(info, 'src') || '')
                  ? 'Waiting for a picture'
                  : 'Image'}
            </b>
            {places && <small>Drag to choose what stays in frame</small>}
          </div>
          {making ? (
            <span className="fz-making">
              <span className="spin" />
              {making.model} is making a new one
            </span>
          ) : (
            <span className="fz-imgacts">
              <button
                type="button"
                className="btn btn-sm"
                data-tip="Another picture, from your library or computer"
                onClick={() =>
                  api.pickImage((s, a) =>
                    api.attrs({ src: s, srcset: null, ...pictureAlt(a) }),
                  )
                }
              >
                Replace
              </button>
              {api.regenerate && (
                <button
                  type="button"
                  className="btn btn-sm"
                  data-tip="Make a new picture with AI, from what it shows"
                  onClick={(e) =>
                    setRegen(e.currentTarget.getBoundingClientRect())
                  }
                >
                  <Icon name="wand" />
                  Regenerate
                </button>
              )}
              {api.editPicture && pictureFile(info) && (
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-haspopup="menu"
                  onClick={(e) => api.editPicture(e.currentTarget)}
                >
                  <Icon name="brush" />
                  Edit
                </button>
              )}
            </span>
          )}
        </div>
        {regen && (
          <RegenPopover
            anchor={regen}
            info={info}
            computed={computed}
            api={api}
            onClose={() => setRegen(null)}
          />
        )}
        <Seg
          col="ab"
          label="Fit"
          value={info.inline['object-fit'] || null}
          ph={computed?.values?.['object-fit'] || 'fill'}
          options={[
            { v: 'cover', label: 'Fill', tip: 'Fill: crop to cover' },
            { v: 'contain', label: 'Fit', tip: 'Fit: show it whole' },
            { v: 'fill', label: 'Stretch', tip: 'Stretch to the box' },
          ]}
          onChange={(v) => api.style('object-fit', v)}
        />
        <TextField
          area
          rows={2}
          col="ab"
          tip="Alt text"
          value={attrOf(info, 'alt') || ''}
          ph="Alt text: what the image shows"
          onChange={(v) => api.attr('alt', v)}
        />
        {api.writeAlt && pictureFile(info) && (
          <div className="fz-alt-write" style={{ gridColumn: '1 / -1' }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={api.wording}
              onClick={() => api.writeAlt()}
            >
              {api.wording ? <span className="spin" /> : <Icon name="wand" />}
              Write alt text
            </button>
          </div>
        )}
      </Section>
    );
  }
  if (tag === 'a') {
    const href = attrOf(info, 'href') || '';
    // What it leads to: a page of the site, a section, another site, or
    // nowhere (PageSettings.jsx usePageTools).
    const to = api.links?.check(
      href,
      (info.el?.textContent || '').replace(/\s+/g, ' ').trim(),
    );
    // The site's pages and this page's sections to pick from, as Framer's
    // link picker.
    const sections = api.links ? api.links.sections() : [];
    // In a list's entry: its own page, as the entry's link.
    const entry = api.entryLink?.() || null;
    // (A collection's detail page is a page per entry: an entry's link.)
    const pages = (api.sitePages || []).filter((p) => !p.detail);
    const sitePicks = pages.length > 1 || pages.some((p) => p.inSite);
    const pick = (e) =>
      openMenu(
        e.currentTarget,
        [
          ...(entry
            ? [
                { h: 'This entry' },
                {
                  label: 'Its own page',
                  v: '@entry',
                  sub: `${entry.path}/<slug>.html`,
                  icon: 'database',
                },
              ]
            : []),
          ...(sitePicks
            ? [
                { h: 'Pages of the site' },
                ...pages.map((p) => ({
                  label: p.name,
                  v: 'page:' + p.href,
                  sub:
                    (p.home
                      ? '/ · the home page'
                      : `/${p.slug ?? p.href.replace(/[.]html$/, '')}`) +
                    (p.here ? ' · this page' : ''),
                  icon: p.home ? 'home' : 'file',
                  on: to?.kind === 'page' && to.page.key === p.key,
                })),
              ]
            : []),
          ...(sections.length
            ? [
                { h: 'Sections on this page' },
                ...sections.map((s) => ({
                  label: s.label,
                  v: 'sec:' + s.id,
                  sub: s.has
                    ? `#${s.anchor}`
                    : `#${s.anchor} · gives it this id`,
                  icon: 'hash',
                  on: href === '#' + s.anchor,
                })),
              ]
            : []),
        ],
        (v) => {
          if (v === '@entry') return entry.set(true);
          if (v.startsWith('page:'))
            return api.attrs({ href: v.slice(5), target: null, rel: null });
          const s = sections.find((x) => 'sec:' + x.id === v);
          if (s) api.links.toSection(info.id, s);
        },
      );
    return (
      <Section title="Link">
        {entry?.on ? (
          <div className="fz-bound" style={{ gridColumn: '1 / -1' }}>
            <Icon name="database" />
            <span>
              <b>Its entry’s page</b>
              <small>
                {href || `${entry.path}/<slug>.html`} · each entry its own
              </small>
            </span>
            <button
              type="button"
              className="fz-ib"
              aria-label="Disconnect from its entry"
              data-tip="Disconnect: keep this address as its own"
              onClick={() => entry.set(false)}
            >
              <Icon name="unlink" />
            </button>
          </div>
        ) : (
          <TextField
            icon="link"
            col="ab"
            tip="Link"
            mono
            value={href}
            ph="https://, /page or #section"
            onChange={(v) => api.attr('href', v || null)}
          />
        )}
        {!entry?.on && (sitePicks || sections.length > 0 || entry) && (
          <IconBtn
            icon="file"
            col="c"
            tip="Link to a page or a section"
            onClick={pick}
          />
        )}
        {!entry?.on && to?.kind === 'page' && (
          <span className="fz-linkto" style={{ gridColumn: '1 / -1' }}>
            <Icon name={to.page.home ? 'home' : 'file'} />
            {to.page.here ? `This page, ${to.page.name}` : to.page.name}
          </span>
        )}
        {!entry?.on && to?.kind === 'entry' && (
          <span className="fz-linkto" style={{ gridColumn: '1 / -1' }}>
            <Icon name="database" />
            {to.key}, on {to.page.name}
          </span>
        )}
        {!entry?.on && to?.kind === 'section' && (
          <span className="fz-linkto" style={{ gridColumn: '1 / -1' }}>
            <Icon name="hash" />
            Scrolls to {to.label}
          </span>
        )}
        {!entry?.on && to?.kind === 'dead' && (
          <div
            className="fz-linkdead"
            role="alert"
            style={{ gridColumn: '1 / -1' }}
          >
            <Icon name="warn" />
            <span>
              <b>No page at /{to.slug}</b>
              <small>This link leads nowhere yet.</small>
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                api.links.createFor({ slug: to.slug, text: to.name })
              }
            >
              Create page “{to.name}”
            </button>
          </div>
        )}
        {!entry?.on && to?.kind === 'deadSection' && (
          <div
            className="fz-linkdead"
            role="alert"
            style={{ gridColumn: '1 / -1' }}
          >
            <Icon name="warn" />
            <span>
              <b>No section #{to.hash} on this page</b>
              <small>Pick one from the list, or give a layer this id.</small>
            </span>
          </div>
        )}
        <Check
          label="Open in a new tab"
          on={attrOf(info, 'target') === '_blank'}
          onChange={(on) =>
            api.attrs(
              on
                ? { target: '_blank', rel: 'noopener' }
                : { target: null, rel: null },
            )
          }
        />
      </Section>
    );
  }
  if (tag === 'video')
    return (
      <Section title="Video">
        <TextField
          icon="film"
          col="ab"
          tip="Video address"
          mono
          value={attrOf(info, 'src') || ''}
          ph="https://…mp4"
          onChange={(v) => api.attr('src', v || null)}
        />
        {['autoplay', 'loop', 'muted', 'controls'].map((k, i) => (
          <Check
            key={k}
            col={i % 2 ? 'b' : 'a'}
            label={k[0].toUpperCase() + k.slice(1)}
            on={attrOf(info, k) != null}
            onChange={(on) => api.attr(k, on ? '' : null)}
          />
        ))}
      </Section>
    );
  if (tag === 'iframe' && attrOf(info, 'data-fil-embed') === 'motion')
    return (
      <Section title="Motion scene">
        <p className="fz-varnote">
          A motion scene from this canvas, playing round and round. After you
          change it, add it again from Insert › Motion.
        </p>
        <TextField
          col="all"
          tip="Title, for screen readers"
          value={attrOf(info, 'title') || ''}
          ph="What it shows"
          onChange={(v) => api.attr('title', v || null)}
        />
      </Section>
    );
  if (tag === 'iframe') return <EmbedSection info={info} api={api} />;
  if (tag === 'details')
    return (
      <Section title="Question">
        <Check
          label="Open at first"
          on={attrOf(info, 'open') != null}
          onChange={(on) => api.attr('open', on ? '' : null)}
        />
      </Section>
    );
  if (tag === 'input' || tag === 'textarea')
    return (
      <Section title="Field">
        <TextField
          col="ab"
          tip="Placeholder"
          value={attrOf(info, 'placeholder') || ''}
          ph="Placeholder"
          onChange={(v) => api.attr('placeholder', v || null)}
        />
      </Section>
    );
  return null;
}

// SVG shapes drawn by points (pathData.js shapeNodes).
const SHAPE_TAGS = /^(path|rect|circle|ellipse|line|polyline|polygon)$/;
/** A shape's points to edit (Enter on the stage too), or the selected
    shapes combined into one (pathBoolean.js), as Figma's boolean
    operations do: the shapes above cut out of the bottom one, and so on. */
function VectorSection({ infos, api }) {
  const shapes = infos.filter((i) => SHAPE_TAGS.test(i.tag));
  if (infos.length === 1 && shapes.length === 1)
    return (
      <Section title="Vector">
        <button
          type="button"
          className="btn btn-sm fz-comp-wide"
          data-key="↵"
          onClick={() => api.editPoints()}
        >
          <Icon name="pen-tool" />
          Edit points
        </button>
      </Section>
    );
  if (shapes.length < 2 || shapes.length !== infos.length) return null;
  return (
    <Section title="Combine">
      <div
        className="seg dz-bool"
        role="group"
        aria-label="Combine"
        style={{ gridColumn: '1 / -1' }}
      >
        {BOOLEANS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => api.combine(k)}>
            {label}
          </button>
        ))}
      </div>
    </Section>
  );
}

/** An SVG on a page as an icon (icons.js): swapped for one from the icon
    library, its size, an outline icon's stroke, and its colour, the
    colour of its text (currentColor), so a design system's colour styles
    it. */
function IconSection({ info, computed, api, vars }) {
  const [picking, setPicking] = useState(null);
  const value = attrOf(info, ICON);
  const which = iconOf(value);
  const stroke = attrOf(info, 'stroke');
  const outline = !!stroke && stroke !== 'none';
  // Its colour follows its text's when it's drawn in currentColor.
  const tinted =
    !!which ||
    /currentcolor/i.test(
      `${attrOf(info, 'fill')} ${stroke} ${info.el?.innerHTML || ''}`,
    );
  const colour = info.inline.color || '';
  return (
    <Section
      title="Icon"
      actions={
        which && (
          <span className="fz-hint">{which.brand ? 'Logo' : 'Lucide'}</span>
        )
      }
    >
      <button
        type="button"
        className="fz-field fz-select dz-icon-swap"
        style={{ gridColumn: '1 / -1' }}
        aria-label="Swap icon"
        data-tip="Swap icon"
        onClick={(e) => setPicking(e.currentTarget.getBoundingClientRect())}
      >
        <svg
          className="dz-icon-now"
          viewBox={attrOf(info, 'viewBox') || '0 0 24 24'}
          fill={attrOf(info, 'fill') || 'currentColor'}
          stroke={stroke || 'none'}
          strokeWidth={attrOf(info, 'stroke-width') || undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          dangerouslySetInnerHTML={{
            __html: shapesOnly(info.el?.innerHTML || '', 'dz-icon-'),
          }}
        />
        <span className="fz-sel">
          {which
            ? info.named || iconLabel(value) || which.name
            : 'Swap for an icon…'}
        </span>
        <Icon name="chev-d" className="i fz-sel-i" />
      </button>
      <Field
        prefix="Size"
        tip="Size"
        col="a"
        min={1}
        value={attrOf(info, 'width') || ''}
        ph="24"
        onChange={(v) => api.attrs({ width: v || null, height: v || null })}
      />
      {outline && (
        <Field
          icon="stroke-w"
          tip="Stroke weight"
          col="b"
          unit=""
          min={0}
          step={0.25}
          value={attrOf(info, 'stroke-width') || ''}
          ph="2"
          onChange={(v, o) => api.attr('stroke-width', v || null, o)}
        />
      )}
      {tinted && (
        <PaintRow
          paint={{
            type: 'solid',
            color: colour || computed?.values?.color || '#000000',
          }}
          placeholder={!colour}
          kinds={['solid']}
          vars={vars}
          onVar={api.page?.setVar}
          tip="Icon colour"
          onChange={(p, o) =>
            api.style('color', p?.color || '', {
              ...o,
              merge: o?.merge && 'color',
            })
          }
          onRemove={colour ? () => api.style('color', '') : undefined}
        />
      )}
      {picking && (
        <IconPicker
          anchor={picking}
          title="Swap icon"
          current={value}
          onPick={(icon) => api.icon(icon)}
          onClose={() => setPicking(null)}
        />
      )}
    </Section>
  );
}

/** An embed (blocks.js): its link, place or HTML, as people share them,
    made the address its frame shows. */
function EmbedSection({ info, api }) {
  const [err, setErr] = useState(null);
  const kind = embedKind({
    'data-fil-embed': attrOf(info, 'data-fil-embed'),
    src: attrOf(info, 'src'),
  });
  const e = kind ? EMBEDS[kind] : null;
  const value = kind
    ? embedInput(kind, {
        src: attrOf(info, 'src') || '',
        srcdoc: attrOf(info, 'srcdoc') || '',
      })
    : attrOf(info, 'src') || '';
  const set = (v) => {
    if (!kind) return api.attr('src', v || null);
    const a = embedAttrs(kind, v);
    setErr(a.error || null);
    if (!a.error)
      api.attrs(a.srcdoc != null ? { srcdoc: a.srcdoc } : { src: a.src });
  };
  const icon =
    { youtube: 'play', map: 'map', calendly: 'calendar', lottie: 'spline' }[
      kind
    ] || 'link';
  return (
    <Section
      title="Embed"
      actions={e && <span className="fz-hint">{e.label}</span>}
    >
      {kind === 'html' ? (
        <TextField
          area
          mono
          rows={6}
          col="all"
          tip="HTML"
          value={value}
          ph={e.ph}
          onChange={set}
        />
      ) : (
        <TextField
          icon={icon}
          col="all"
          tip={e ? e.ask : 'Address'}
          mono={kind !== 'map'}
          value={value}
          ph={e ? e.ph : 'https://…'}
          onChange={set}
        />
      )}
      {err && (
        <p className="fz-varnote" role="alert">
          {err}
        </p>
      )}
      <TextField
        col="all"
        tip="Title, for screen readers"
        value={attrOf(info, 'title') || ''}
        ph="What it shows"
        onChange={(v) => api.attr('title', v || null)}
      />
    </Section>
  );
}

/** A new picture for an image: what it should show (its alt text to
    start, or one of Claude's ideas), which model (the image model last used
    here, else the default; GPT Image 2.6 Flare for a transparent PNG),
    whether it starts from the picture there now, and its price. Its button,
    price and all, is the confirmation. */
function RegenPopover({ anchor, info, computed, api, onClose }) {
  const models = api.images.models;
  const last = useLastModels().image;
  const [model, setModel] = useState(() => regenModel(models, { last }));
  // Picked here: then a transparent picture doesn't change it.
  const picked = useRef(false);
  const [prompt, setPrompt] = useState(() => attrOf(info, 'alt') || '');
  // The picture there now, when it's a library file: a model can start
  // from it, when asked (otherwise it makes a new one from the prompt).
  const ref =
    /^facet:asset\/([0-9a-f-]{36})$/.exec(attrOf(info, 'src') || '')?.[1] ||
    null;
  const [fromPicture, setFromPicture] = useState(false);
  const starts = !!ref && fromPicture && takesPicture(model);
  // Whether it's a transparent PNG (a cutout): read from its pixels once,
  // undefined until then. A new one keeps the background clear, on a model
  // that can draw that.
  const src = /^(https?:|blob:|data:image\/)/.test(computed?.src || '')
    ? computed.src
    : '';
  const [clear, setClear] = useState(undefined);
  const [keepClear, setKeepClear] = useState(true);
  useEffect(() => {
    let on = true;
    isClearPicture(src).then((c) => {
      if (!on) return;
      setClear(!!c);
      if (c && !picked.current)
        setModel(regenModel(models, { last, clear: true }));
    });
    return () => {
      on = false;
    };
    // Read once, on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clearOn = !!clear && keepClear && drawsClear(model);
  // The shape it has on the page (its box), else its picture's.
  const [w, h] = pictureShape(computed);
  const cost = model
    ? api.images.costOf(model, {
        w,
        h,
        ref,
        fromPicture,
        prompt: prompt.trim(),
        clear: clearOn,
      })
    : 0;
  const why = model && api.images.whyNot(model, cost);
  // What the page says around it, so the ideas suit the page.
  const [around] = useState(() => wordsAround(info.el));
  const ideas = useIdeas(
    api.images.ideas,
    attrOf(info, 'alt') || '',
    ref,
    clear,
    around,
  );
  const pick = (m) => {
    picked.current = true;
    setModel(m);
    // The image model used last, everywhere (lastModels.js).
    saveLastModels({ image: m.id });
  };
  return (
    <Popover anchor={anchor} title="Regenerate" onClose={onClose} width={300}>
      <div className="fz-popgrid">
        <Label>What it shows</Label>
        <textarea
          className="fz-area"
          rows={3}
          style={{ gridColumn: '1 / -1' }}
          aria-label="What the new picture shows"
          placeholder="A misty forest at dawn, a hiker on a rock…"
          spellCheck={false}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        {ideas && (
          <>
            <Label>
              Ideas
              <button
                type="button"
                className="fz-ideas-more"
                disabled={ideas.busy || (!prompt.trim() && !ref)}
                data-tip="More ideas from Claude Sonnet 5.6: other subjects for this spot"
                onClick={() => ideas.more(prompt)}
              >
                <Icon name="shuffle" />
                More
              </button>
            </Label>
            <div className="fz-ideas" aria-busy={ideas.busy || undefined}>
              {ideas.busy ? (
                [0, 1, 2].map((i) => (
                  <span key={i} className="fz-idea is-wait" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                ))
              ) : ideas.error ? (
                <p className="fz-ideas-note">{ideas.error}</p>
              ) : !ideas.list.length ? (
                <p className="fz-ideas-note">
                  Say what it shows, and Claude suggests other subjects for this
                  spot.
                </p>
              ) : (
                ideas.list.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    className={'fz-idea' + (idea === prompt ? ' on' : '')}
                    data-tip={idea.length > 110 ? idea : undefined}
                    onClick={() => setPrompt(idea)}
                  >
                    <span>{idea}</span>
                  </button>
                ))
              )}
            </div>
          </>
        )}
        <Label>Model</Label>
        <Select
          col="all"
          tip="Model"
          icon={model && <MakerMark endpoint={model.endpoint} />}
          options={modelItems(models, model?.id).map((x) => ({
            ...x,
            sub: models.find((m) => m.id === x.v)?.by,
          }))}
          value={model?.id}
          onChange={(v) => pick(models.find((m) => m.id === v))}
        />
        {clear && (
          <Check
            label="Keep it a transparent PNG"
            tip={
              drawsClear(model)
                ? 'A clear background, as it has now'
                : `${model?.name} can’t draw a clear background: this switches to GPT Image 2.6 Flare`
            }
            on={clearOn}
            onChange={(on) => {
              setKeepClear(on);
              if (on && !drawsClear(model))
                pick(regenModel(models, { clear: true }));
            }}
          />
        )}
        {ref && (
          <Check
            label="Start from the picture there now"
            tip={
              takesPicture(model)
                ? 'It redraws that picture as described'
                : `${model?.name} can’t start from a picture`
            }
            on={starts}
            onChange={(on) => takesPicture(model) && setFromPicture(on)}
          />
        )}
      </div>
      <p className="fz-varnote">
        {starts
          ? `${model.name} redraws the picture there now as described`
          : ref && fromPicture
            ? `${model?.name} can’t start from a picture, so it makes a new one from what it shows`
            : 'A new picture from what it shows, in this image’s shape'}
        {clearOn
          ? ', on a transparent background'
          : clear && keepClear
            ? `. ${model?.name} can’t keep the background clear`
            : ''}
        . It goes in its place when it’s done, for up to {money(cost)}.
      </p>
      <button
        type="button"
        className="btn btn-sm btn-primary fz-comp-wide"
        disabled={!prompt.trim() || !model || !!why}
        data-tip={why || undefined}
        onClick={() => {
          api.regenerate({
            prompt: prompt.trim(),
            model,
            fromPicture: starts,
            clear: clearOn,
          });
          onClose();
        }}
      >
        <Icon name="wand" />
        Make a new picture · {money(cost)}
      </button>
    </Popover>
  );
}

// Ideas already written this session, by what they were for, so opening
// Regenerate again shows them without asking Claude again; and those being
// written.
const ideasMade = new Map();
const ideasAsked = new Map();
/** Claude's prompt ideas for a picture showing `alt` (and the library file
    `ref`; a transparent one when `clear`) on a page saying `around` it:
    written once `clear` is known, more on request. Null where there are
    none to have (no `ask`). */
function useIdeas(ask, alt, ref, clear, around = '') {
  const key = ref + '|' + alt.trim() + '|' + !!clear + '|' + around;
  // Waiting from the start when they'll be asked for, so the popover opens
  // at the size it keeps.
  const [state, setState] = useState(() => ({
    list: [],
    busy: !!ask && !!(alt.trim() || ref),
    error: '',
  }));
  const seen = useRef([]);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const load = async (prompt, previous) => {
    if (!ask || (!prompt.trim() && !ref)) return;
    setState((s) => ({ ...s, busy: true, error: '' }));
    try {
      // One request for the same ideas, however often it's asked for.
      const at = key + '|' + prompt.trim() + '|' + previous.length;
      if (!ideasAsked.has(at))
        ideasAsked.set(
          at,
          ask({ prompt, ref, clear: !!clear, previous, around }).finally(() =>
            ideasAsked.delete(at),
          ),
        );
      const list = await ideasAsked.get(at);
      seen.current = [...previous, ...list];
      ideasMade.set(key, list);
      if (live.current) setState({ list, busy: false, error: '' });
    } catch (e) {
      if (live.current)
        setState((s) => ({
          ...s,
          busy: false,
          error: e?.message || 'No ideas came back. Try again.',
        }));
    }
  };
  useEffect(() => {
    // Once whether it's transparent is known.
    if (clear === undefined) return;
    if (ideasMade.has(key)) {
      seen.current = ideasMade.get(key);
      setState({ list: ideasMade.get(key), busy: false, error: '' });
    } else load(alt, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clear === undefined]);
  if (!ask) return null;
  return { ...state, more: (prompt) => load(prompt, seen.current) };
}

function CodeSection({ info, api, bp, doc }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const base = bp === 'base';
  const css = base
    ? info.el.getAttribute('style') || ''
    : Object.entries(doc.sheet[bp]?.[info.dclass] || {})
        .map(([p, v]) => `${p}: ${v};`)
        .join(' ');
  const classes = (attrOf(info, 'class') || '').split(/\s+/).filter(Boolean);
  const others = info.attrs.filter(
    ([k]) => !['class', 'style', 'id', 'data-name'].includes(k),
  );
  return (
    <Section title="Code" open={open} onToggle={() => setOpen(!open)}>
      <Label>
        {base
          ? 'Style'
          : `${BREAKPOINTS.find((b) => b.id === bp)?.label} changes`}
      </Label>
      <TextField
        area
        mono
        rows={4}
        col="all"
        tip="CSS"
        value={css.replace(/;\s*/g, ';\n').trim()}
        ph="color: red;"
        onChange={(v) => api.css(v)}
      />
      <TextField
        icon="at"
        col="all"
        tip="ID"
        mono
        value={attrOf(info, 'id') || ''}
        ph="ID"
        onChange={(v) => api.attr('id', v.trim() || null)}
      />
      <div className="fz-classes" style={{ gridColumn: '1 / -1' }}>
        {classes.map((c) => (
          <span
            key={c}
            className={'fz-class' + (c.startsWith('fd-') ? ' own' : '')}
          >
            .{c}
            <button
              type="button"
              aria-label={`Remove ${c}`}
              onClick={() =>
                api.attr(
                  'class',
                  classes.filter((x) => x !== c).join(' ') || null,
                )
              }
            >
              <Icon name="x" />
            </button>
          </span>
        ))}
        <input
          className="fz-class-in"
          placeholder="Add class"
          aria-label="Add a class"
          onKeyDown={(e) => {
            e.stopPropagation();
            const v = e.target.value.trim().replace(/^\./, '');
            if (e.key === 'Enter' && v && /^[\w-]+$/.test(v)) {
              api.attr('class', [...classes, v].join(' '));
              e.target.value = '';
            }
          }}
        />
      </div>
      {others.map(([k, v]) => (
        <div key={k} className="fz-attr" style={{ gridColumn: '1 / -1' }}>
          <span className="fz-attr-k mono">{k}</span>
          <TextField
            col="b"
            tip={k}
            mono
            value={v}
            onChange={(nv) => api.attr(k, nv)}
          />
          <IconBtn
            icon="minus"
            tip={`Remove ${k}`}
            onClick={() => api.attr(k, null)}
          />
        </div>
      ))}
      {adding ? (
        <form
          className="fz-attr"
          style={{ gridColumn: '1 / -1' }}
          onSubmit={(e) => {
            e.preventDefault();
            const k = e.target.k.value.trim().toLowerCase();
            if (/^[a-z_:][\w:.-]*$/.test(k) && k !== 'data-fil-id')
              api.attr(k, e.target.v.value);
            setAdding(false);
          }}
        >
          <input
            name="k"
            className="fz-plain mono"
            placeholder="name"
            autoFocus
            onKeyDown={(e) => e.stopPropagation()}
          />
          <input
            name="v"
            className="fz-plain mono"
            placeholder="value"
            onKeyDown={(e) => e.stopPropagation()}
          />
          <button type="submit" className="fz-ib" aria-label="Add attribute">
            <Icon name="check" />
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="fz-link"
          style={{ gridColumn: '1 / -1' }}
          onClick={() => setAdding(true)}
        >
          <Icon name="plus" /> Add attribute
        </button>
      )}
      {!info.root && (
        <button
          type="button"
          className="btn btn-sm fz-wide"
          style={{ gridColumn: '1 / -1' }}
          onClick={() => api.editHtml(unstamp(info.el.outerHTML))}
        >
          <Icon name="code" /> Edit {info.svg ? 'markup' : 'HTML'}…
        </button>
      )}
    </Section>
  );
}

/* ---------- SVG ---------- */

const GEOMETRY = {
  rect: ['x', 'y', 'width', 'height'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  image: ['x', 'y', 'width', 'height'],
  use: ['x', 'y', 'width', 'height'],
  text: ['x', 'y'],
  svg: ['width', 'height'],
};

/** An SVG paint (a fill or stroke attribute) as a paint the picker edits:
    a colour with its own opacity, a gradient from <defs>, or none. */
function svgPaint(doc, v, opacity) {
  const s = String(v || '').trim();
  if (!s || s === 'none') return null;
  const id = /url\(\s*#([^)\s]+)\s*\)/.exec(s)?.[1];
  if (id) {
    const g = doc.doc.querySelector(`[id="${CSS.escape(id)}"]`);
    if (!g || !/gradient$/i.test(g.localName))
      return { type: 'custom', css: s };
    const stops = [...g.querySelectorAll('stop')].map((st) => {
      const off = st.getAttribute('offset') || '0';
      const pos = off.endsWith('%') ? parseFloat(off) : parseFloat(off) * 100;
      const col = colorOf(
        st.getAttribute('stop-color') ||
          st.style?.getPropertyValue('stop-color') ||
          '#000000',
      ) || { r: 0, g: 0, b: 0, a: 1 };
      const a = parseFloat(st.getAttribute('stop-opacity') ?? '1');
      return {
        color: fmtColor({ ...col, a: Number.isFinite(a) ? a : 1 }),
        pos: Number.isFinite(pos) ? pos : 0,
      };
    });
    const radial = /radial/i.test(g.localName);
    let angle = 180;
    if (!radial) {
      const n = (a, d) => {
        const t = g.getAttribute(a);
        if (t == null) return d;
        return t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t);
      };
      const dx = n('x2', 1) - n('x1', 0),
        dy = n('y2', 0) - n('y1', 0);
      angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    }
    return {
      type: radial ? 'radial' : 'linear',
      angle,
      stops,
      gid: g.getAttribute('data-fil-id'),
      id,
    };
  }
  const c = colorOf(s);
  if (!c) return { type: 'solid', color: s };
  const a = parseFloat(opacity ?? '1');
  return {
    type: 'solid',
    color: fmtColor({ ...c, a: c.a * (Number.isFinite(a) ? a : 1) }),
  };
}

// SVG elements that aren't drawn shapes (their Position, Fill and Stroke
// don't apply).
const NOT_SHAPE =
  /^(svg|defs|lineargradient|radialgradient|stop|filter|clippath|mask|pattern|symbol|title|desc)$/i;
/** Whether every layer of `infos` is a drawn SVG shape (a path, a rect, a
    group…), as the SVG inspector and the bar by the selection read one. */
export const svgShapes = (infos) =>
  infos.length > 0 && infos.every((i) => i.svg && !NOT_SHAPE.test(i.tag || ''));
/** An SVG selection's paints as the SVG inspector reads and sets them, for
    it and the bar by the selection (FloatBar.jsx SvgBar): a presentation
    property read from the element's style, else its attribute (`paint`,
    MIXED across layers), as it shows (`cv`), either (`pv`), its fill and
    stroke as paints, and `setPaint(prop)`, which writes a solid colour's
    alpha as its -opacity and a gradient into the file's defs. */
export function svgFields({ infos, computed, api, vars, doc }) {
  const paint = (prop) => {
    const vals = infos.map((i) => i.inline[prop] ?? attrOf(i, prop) ?? '');
    return vals.every((v) => v === vals[0]) ? vals[0] : MIXED;
  };
  const cv = (prop) => computed?.values?.[prop] ?? '';
  const pv = (prop) =>
    paint(prop) && paint(prop) !== MIXED ? paint(prop) : cv(prop);
  const setPaint = (prop) => (p, o) => {
    if (!p) return api.paint(prop, 'none');
    if (p.type === 'solid') {
      const c = colorOf(p.color, vars);
      if (c && c.a < 1) {
        api.paint(prop, fmtColor({ ...c, a: 1 }), o);
        return api.paint(`${prop}-opacity`, fmtNum(c.a, 3), o);
      }
      api.paint(prop, p.color, o);
      if (paint(`${prop}-opacity`)) api.paint(`${prop}-opacity`, '', o);
      return;
    }
    if (p.type === 'linear' || p.type === 'radial')
      return api.svgGradient(prop, p, o);
  };
  return {
    paint,
    cv,
    pv,
    setPaint,
    fillP: svgPaint(doc, pv('fill'), pv('fill-opacity')),
    strokeP: svgPaint(doc, pv('stroke'), pv('stroke-opacity')),
  };
}

function SvgInspector(props) {
  const { infos, computed, api, vars, doc } = props;
  const info = infos[0];
  const many = infos.length > 1;
  const tag = info.tag.toLowerCase();
  const [lock, setLock] = useState(false);
  const [strokeSet, setStrokeSet] = useState(null);
  const { paint, cv, pv, setPaint, fillP, strokeP } = svgFields(props);
  const t = decompose(parseTransform(attrOf(info, 'transform')));
  const bbox = computed?.bbox;
  const shape = !NOT_SHAPE.test(tag);
  const box = api.box();
  const vb = (doc.root.getAttribute('viewBox') || '')
    .split(/[\s,]+/)
    .map(Number);
  const canvas =
    vb.length === 4 && vb.every(Number.isFinite)
      ? { x: vb[0], y: vb[1], w: vb[2], h: vb[3] }
      : null;
  const align = (dir) => {
    if (!canvas || !bbox) return;
    const horiz = 'lcr'.includes(dir);
    const free = horiz ? canvas.w - box.w : canvas.h - box.h;
    const at = { l: 0, c: free / 2, r: free, t: 0, m: free / 2, b: free }[dir];
    api.place(horiz ? { x: canvas.x + at } : { y: canvas.y + at });
  };
  // Hidden with the eye: the paint waits in a custom property.
  const offR = (prop) => {
    const v = paint('--fd-off-' + prop);
    return readOff(v && v !== MIXED ? v : '');
  };
  const offP = (prop) => offR(prop).items[0]?.css || null;
  const hide = (prop) =>
    api.paints({
      [prop]: 'none',
      ['--fd-off-' + prop]: packOff(
        [{ at: 0, css: pv(prop) }],
        !paint(prop) || paint(prop) === MIXED,
      ),
    });
  const show = (prop) =>
    api.paints({
      [prop]: offR(prop).page ? '' : offP(prop),
      ['--fd-off-' + prop]: '',
    });
  const hiddenRow = (prop, tip) =>
    offP(prop) && (
      <PaintRow
        off
        paint={
          svgPaint(doc, offP(prop), null) || {
            type: 'solid',
            color: offP(prop),
          }
        }
        vars={vars}
        tip={tip}
        onChange={(p) =>
          p?.type === 'solid' &&
          api.paints({
            ['--fd-off-' + prop]: packOff([{ at: 0, css: p.color }], false),
          })
        }
        onToggle={() => show(prop)}
        onRemove={() => api.paints({ ['--fd-off-' + prop]: '' })}
      />
    );
  const dashes = pv('stroke-dasharray');
  const dashKind =
    !dashes || dashes === 'none'
      ? 'solid'
      : /^\s*[\d.]+(px)?\s*[, ]\s*[\d.]+/.test(dashes) &&
          parseFloat(dashes) <= parseFloat(pv('stroke-width') || 1)
        ? 'dotted'
        : 'dashed';
  const opacity = paint('opacity');
  return (
    <>
      <Header info={info} infos={infos} api={api} bp="base" />
      <VectorSection infos={infos} api={api} />
      {shape && (
        <Section title="Position">
          <div className="fz-alignbar" style={{ gridColumn: '1 / 3' }}>
            {[
              ['l', 'al-l', 'Align left'],
              ['c', 'al-c', 'Align horizontal centres'],
              ['r', 'al-r', 'Align right'],
            ].map(([d, icon, tip]) => (
              <IconBtn
                key={d}
                icon={icon}
                tip={many ? tip : tip + ' (to the canvas)'}
                disabled={many ? !api.canArrange?.() : !bbox}
                onClick={() => (many ? api.arrange(d) : align(d))}
              />
            ))}
            <span className="fz-sep" />
            {[
              ['t', 'al-t', 'Align top'],
              ['m', 'al-m', 'Align vertical centres'],
              ['b', 'al-b', 'Align bottom'],
            ].map(([d, icon, tip]) => (
              <IconBtn
                key={d}
                icon={icon}
                tip={many ? tip : tip + ' (to the canvas)'}
                disabled={many ? !api.canArrange?.() : !bbox}
                onClick={() => (many ? api.arrange(d) : align(d))}
              />
            ))}
          </div>
          {many && <ArrangeBar api={api} />}
          {!many && bbox ? (
            <>
              <Field
                prefix="X"
                tip="X"
                col="a"
                unit=""
                value={fmtNum(box.x, 1)}
                onChange={(v, o) =>
                  api.place(
                    { x: parseFloat(v) },
                    { ...o, merge: o?.merge && 'x' },
                  )
                }
              />
              <Field
                prefix="Y"
                tip="Y"
                col="b"
                unit=""
                value={fmtNum(box.y, 1)}
                onChange={(v, o) =>
                  api.place(
                    { y: parseFloat(v) },
                    { ...o, merge: o?.merge && 'y' },
                  )
                }
              />
              <Field
                prefix="W"
                tip="Width"
                col="a"
                unit=""
                min={0.1}
                value={fmtNum(box.w, 1)}
                onChange={(v, o) => {
                  const w = parseFloat(v);
                  api.place(
                    lock && box.w ? { w, h: (box.h * w) / box.w } : { w },
                    { ...o, merge: o?.merge && 'w' },
                  );
                }}
              />
              <Field
                prefix="H"
                tip="Height"
                col="b"
                unit=""
                min={0.1}
                value={fmtNum(box.h, 1)}
                onChange={(v, o) => {
                  const h = parseFloat(v);
                  api.place(
                    lock && box.h ? { h, w: (box.w * h) / box.h } : { h },
                    { ...o, merge: o?.merge && 'h' },
                  );
                }}
              />
              <IconBtn
                icon="link"
                col="c"
                on={lock}
                tip={
                  lock ? 'Keeps its shape · click to free it' : 'Keep its shape'
                }
                onClick={() => setLock(!lock)}
              />
              <Field
                icon="angle"
                tip="Rotation"
                numeric
                col="a"
                unit=""
                suffix="°"
                value={fmtNum(t.rotate, 1)}
                onChange={(v, o) =>
                  api.rotateTo(parseFloat(v) || 0, {
                    ...o,
                    merge: o?.merge && 'rot',
                  })
                }
              />
            </>
          ) : (
            <Label tone="soft">
              {many ? 'Several shapes: move them on the canvas.' : 'Measuring…'}
            </Label>
          )}
        </Section>
      )}
      {tag === 'svg' && doc.kind !== 'svg' && !many && (
        <IconSection info={info} computed={computed} api={api} vars={vars} />
      )}
      {tag === 'svg' && !(doc.kind !== 'svg' && iconOf(attrOf(info, ICON))) && (
        <Section title="Canvas">
          <Field
            prefix="W"
            tip="Width"
            col="a"
            unit=""
            value={attrOf(info, 'width') || ''}
            ph={canvas ? String(canvas.w) : ''}
            onChange={(v) => api.attr('width', v || null)}
          />
          <Field
            prefix="H"
            tip="Height"
            col="b"
            unit=""
            value={attrOf(info, 'height') || ''}
            ph={canvas ? String(canvas.h) : ''}
            onChange={(v) => api.attr('height', v || null)}
          />
          <TextField
            icon="frame"
            col="ab"
            tip="viewBox"
            mono
            value={attrOf(info, 'viewBox') || ''}
            ph="0 0 800 600"
            onChange={(v) => api.attr('viewBox', v || null)}
          />
        </Section>
      )}
      {shape && (
        <Section title="Appearance">
          <Field
            icon="droplet"
            tip="Opacity"
            numeric
            col="a"
            unit=""
            suffix="%"
            min={0}
            max={100}
            value={
              opacity && opacity !== MIXED
                ? fmtNum(parseFloat(opacity) * 100)
                : ''
            }
            mixed={opacity === MIXED}
            ph={fmtNum(parseFloat(cv('opacity') || '1') * 100)}
            onChange={(v, o) =>
              api.paint(
                'opacity',
                v === '' ? '' : fmtNum(parseFloat(v) / 100, 3),
                { ...o, merge: o?.merge && 'op' },
              )
            }
          />
          {tag === 'rect' && !many && (
            <Field
              icon="corner"
              tip="Corner radius"
              col="b"
              unit=""
              min={0}
              value={attrOf(info, 'rx') || ''}
              ph="0"
              onChange={(v, o) =>
                api.attrs({ rx: v || null, ry: v || null }, o)
              }
            />
          )}
          <HeadMenuRow info={info} api={api} />
        </Section>
      )}
      {shape && (
        <Section
          title="Fill"
          actions={
            !fillP &&
            !offP('fill') && (
              <IconBtn
                icon="plus"
                tip="Add fill"
                onClick={() => api.paint('fill', '#D9D9D9')}
              />
            )
          }
        >
          {fillP &&
            (fillP.type === 'custom' ? (
              <CustomRow
                css={fillP.css}
                onRemove={() => api.paint('fill', 'none')}
              />
            ) : (
              <PaintRow
                paint={fillP}
                kinds={['solid', 'linear', 'radial']}
                vars={vars}
                tip="Fill"
                placeholder={!paint('fill') || paint('fill') === MIXED}
                onChange={setPaint('fill')}
                onToggle={() => hide('fill')}
                onRemove={() => api.paint('fill', 'none')}
              />
            ))}
          {!fillP && hiddenRow('fill', 'Fill')}
        </Section>
      )}
      {shape && (
        <Section
          title="Stroke"
          actions={
            !strokeP &&
            !offP('stroke') && (
              <IconBtn
                icon="plus"
                tip="Add stroke"
                onClick={() =>
                  api.paints({ stroke: '#000000', 'stroke-width': '1' })
                }
              />
            )
          }
        >
          {!strokeP && hiddenRow('stroke', 'Stroke')}
          {strokeP && (
            <>
              {strokeP.type === 'custom' ? (
                <CustomRow
                  css={strokeP.css}
                  onRemove={() => api.paint('stroke', 'none')}
                />
              ) : (
                <PaintRow
                  paint={strokeP}
                  kinds={['solid', 'linear', 'radial']}
                  vars={vars}
                  tip="Stroke"
                  placeholder={!paint('stroke') || paint('stroke') === MIXED}
                  onChange={setPaint('stroke')}
                  onToggle={() => hide('stroke')}
                  onRemove={() => api.paint('stroke', 'none')}
                />
              )}
              <Field
                icon="stroke-w"
                tip="Stroke weight"
                col="a"
                unit=""
                min={0}
                value={
                  paint('stroke-width') === MIXED ? '' : paint('stroke-width')
                }
                ph={num(cv('stroke-width'))}
                onChange={(v, o) =>
                  api.paint('stroke-width', v, {
                    ...o,
                    merge: o?.merge && 'sw',
                  })
                }
              />
              <Select
                col="b"
                tip="Stroke style"
                options={[
                  { v: 'solid', label: 'Solid' },
                  { v: 'dashed', label: 'Dashed' },
                  { v: 'dotted', label: 'Dotted' },
                ]}
                value={dashKind}
                onChange={(v) => {
                  const w = parseFloat(pv('stroke-width')) || 1;
                  api.paint(
                    'stroke-dasharray',
                    v === 'solid'
                      ? ''
                      : v === 'dashed'
                        ? `${fmtNum(w * 4)} ${fmtNum(w * 3)}`
                        : `${fmtNum(w)} ${fmtNum(w * 2)}`,
                  );
                  if (v === 'dotted') api.paint('stroke-linecap', 'round');
                }}
              />
              <IconBtn
                icon="sliders"
                col="c"
                tip="Stroke settings: ends and joins"
                on={!!strokeSet}
                onClick={(e) =>
                  setStrokeSet(e.currentTarget.getBoundingClientRect())
                }
              />
              {strokeSet && (
                <Popover
                  anchor={strokeSet}
                  title="Stroke settings"
                  onClose={() => setStrokeSet(null)}
                >
                  <div className="fz-popgrid">
                    <Label>Ends</Label>
                    <Seg
                      col="all"
                      label="Line cap"
                      value={
                        paint('stroke-linecap') &&
                        paint('stroke-linecap') !== MIXED
                          ? paint('stroke-linecap')
                          : null
                      }
                      ph={cv('stroke-linecap')}
                      options={[
                        { v: 'butt', label: 'Flat' },
                        { v: 'round', label: 'Round' },
                        { v: 'square', label: 'Square' },
                      ]}
                      onChange={(v) => api.paint('stroke-linecap', v)}
                    />
                    <Label>Joins</Label>
                    <Seg
                      col="all"
                      label="Line join"
                      value={
                        paint('stroke-linejoin') &&
                        paint('stroke-linejoin') !== MIXED
                          ? paint('stroke-linejoin')
                          : null
                      }
                      ph={cv('stroke-linejoin')}
                      options={[
                        { v: 'miter', label: 'Miter' },
                        { v: 'round', label: 'Round' },
                        { v: 'bevel', label: 'Bevel' },
                      ]}
                      onChange={(v) => api.paint('stroke-linejoin', v)}
                    />
                    <Label>Dashes</Label>
                    <TextField
                      col="all"
                      tip="Dash pattern"
                      mono
                      value={
                        paint('stroke-dasharray') === MIXED
                          ? ''
                          : paint('stroke-dasharray')
                      }
                      ph="e.g. 6 4"
                      onChange={(v) => api.paint('stroke-dasharray', v)}
                    />
                  </div>
                </Popover>
              )}
            </>
          )}
        </Section>
      )}
      {tag === 'text' && !many && (
        <Section title="Text">
          <TextField
            col="ab"
            tip="Text"
            value={info.el.textContent}
            onChange={(v) => api.text(v)}
          />
          <TextField
            col="ab"
            tip="Font family"
            value={paint('font-family') === MIXED ? '' : paint('font-family')}
            ph={cv('font-family') || 'sans-serif'}
            onChange={(v) => api.paint('font-family', v)}
          />
          <Select
            col="a"
            tip="Weight"
            options={WEIGHTS}
            value={
              paint('font-weight') && paint('font-weight') !== MIXED
                ? paint('font-weight')
                : null
            }
            ph={cv('font-weight')}
            onChange={(v) => api.paint('font-weight', v)}
          />
          <Field
            icon="type"
            tip="Font size"
            col="b"
            unit=""
            value={paint('font-size') === MIXED ? '' : paint('font-size')}
            ph={num(cv('font-size'))}
            onChange={(v, o) =>
              api.paint('font-size', v, { ...o, merge: o?.merge && 'fs' })
            }
          />
          <Seg
            col="ab"
            label="Text anchor"
            value={
              paint('text-anchor') && paint('text-anchor') !== MIXED
                ? paint('text-anchor')
                : null
            }
            ph="start"
            options={[
              { v: 'start', icon: 'txt-l', tip: 'Start' },
              { v: 'middle', icon: 'txt-c', tip: 'Middle' },
              { v: 'end', icon: 'txt-r', tip: 'End' },
            ]}
            onChange={(v) => api.paint('text-anchor', v)}
          />
        </Section>
      )}
      {(/^(lineargradient|radialgradient)$/.test(tag) ||
        (fillP && fillP.gid && !many)) &&
        null}
      {!many && <SvgCode info={info} api={api} tag={tag} />}
    </>
  );
}
/** Blend mode for an SVG shape, in its Appearance row. */
function HeadMenuRow({ info, api }) {
  const blend = info.inline['mix-blend-mode'] || 'normal';
  return (
    <span style={{ gridColumn: '3' }}>
      <HeadMenu
        tip={`Blend mode: ${BLENDS.find((b) => b.v === blend)?.label}`}
        icon="blend"
        items={BLENDS.map((b) => ({
          label: b.label,
          v: b.v,
          on: b.v === blend,
        }))}
        onPick={(v) => api.style('mix-blend-mode', v === 'normal' ? '' : v)}
      />
    </span>
  );
}
function SvgCode({ info, api, tag }) {
  const [open, setOpen] = useState(false);
  return (
    <Section title="Code" open={open} onToggle={() => setOpen(!open)}>
      {GEOMETRY[tag] &&
        GEOMETRY[tag].map((a, i) => (
          <Field
            key={a}
            prefix={a}
            tip={a}
            col={i % 2 ? 'b' : 'a'}
            unit=""
            value={attrOf(info, a) ?? ''}
            onChange={(v, o) =>
              api.attr(a, v === '' ? null : v, { ...o, merge: o?.merge && a })
            }
          />
        ))}
      {/^(path|polygon|polyline)$/.test(tag) && (
        <TextField
          area
          mono
          rows={4}
          col="all"
          tip={tag === 'path' ? 'Path data' : 'Points'}
          value={attrOf(info, tag === 'path' ? 'd' : 'points') || ''}
          onChange={(v) => api.attr(tag === 'path' ? 'd' : 'points', v)}
        />
      )}
      <TextField
        icon="at"
        col="all"
        tip="ID"
        mono
        value={attrOf(info, 'id') || ''}
        ph="ID"
        onChange={(v) => api.attr('id', v.trim() || null)}
      />
      {!info.root && (
        <button
          type="button"
          className="btn btn-sm fz-wide"
          style={{ gridColumn: '1 / -1' }}
          onClick={() => api.editHtml(unstamp(info.el.outerHTML))}
        >
          <Icon name="code" /> Edit markup…
        </button>
      )}
    </Section>
  );
}

/* ---------- Three.js ---------- */

function SceneInspector({ three }) {
  const p = three.props;
  const [lock, setLock] = useState(false);
  if (!p)
    return (
      <div className="fz-empty">
        <span className="spin" />
      </div>
    );
  const set = (prop, v, o) => three.set(prop, v, o);
  const vec = (key, label, step, unit = '') =>
    ['x', 'y', 'z'].map((a, i) => (
      <Field
        key={key + a}
        prefix={a.toUpperCase()}
        tip={`${label} ${a}`}
        numeric
        unit=""
        step={step}
        suffix={unit}
        strip={false}
        value={fmtNum(p[key][i], key === 'rotation' ? 1 : 3)}
        onChange={(v, o) => {
          const n = parseFloat(v) || 0;
          if (key === 'scale' && lock) {
            const k = p.scale[i] ? n / p.scale[i] : 1;
            ['x', 'y', 'z'].forEach((b, j) =>
              set(`scale.${b}`, Math.round(p.scale[j] * k * 1000) / 1000, {
                ...o,
                merge: o?.merge && 'scale',
              }),
            );
            return;
          }
          set(`${key}.${a}`, n, { ...o, merge: o?.merge && `${key}.${a}` });
        }}
      />
    ));
  const m = p.material;
  const l = p.light;
  return (
    <>
      <header className="fz-head">
        <span className="fz-kind">
          <Icon
            name={
              l
                ? 'bulb'
                : p.camera
                  ? 'camera'
                  : p.type === 'Scene'
                    ? 'globe'
                    : 'cube'
            }
          />
        </span>
        <div className="fz-who">
          <b>{p.name || p.type}</b>
          <small>{p.type} · Three.js</small>
        </div>
      </header>
      {p.type !== 'Scene' && (
        <Section
          title="Object"
          actions={
            <IconBtn
              icon={p.visible ? 'eye' : 'eye-off'}
              on={!p.visible}
              tip={p.visible ? 'Hide it' : 'Show it'}
              onClick={() => set('visible', !p.visible)}
            />
          }
        >
          <TextField
            col="ab"
            tip="Name"
            value={p.name}
            ph={p.type}
            onChange={(v) => set('name', v)}
          />
          {p.castShadow != null && (
            <>
              <Check
                col="ab"
                label="Casts shadows"
                on={p.castShadow}
                onChange={(v) => set('castShadow', v)}
              />
              <Check
                col="ab"
                label="Receives shadows"
                on={p.receiveShadow}
                onChange={(v) => set('receiveShadow', v)}
              />
            </>
          )}
        </Section>
      )}
      {p.type !== 'Scene' && (
        <Section title="Transform">
          <Label>Position</Label>
          <div className="fz-row3">{vec('position', 'Position', 0.1)}</div>
          <Label>Rotation</Label>
          <div className="fz-row3">{vec('rotation', 'Rotation', 1, '°')}</div>
          <Label>
            Scale
            <IconBtn
              icon="link"
              on={lock}
              tip={lock ? 'Scales evenly · click to free it' : 'Scale evenly'}
              onClick={() => setLock(!lock)}
            />
          </Label>
          <div className="fz-row3">{vec('scale', 'Scale', 0.1)}</div>
          {three.animated && (
            <p className="fz-warn" style={{ gridColumn: '1 / -1' }}>
              <Icon name="warn" /> The scene’s code sets its {three.animated}{' '}
              every frame, so a change there won’t stay.
            </p>
          )}
        </Section>
      )}
      {m && (
        <Section
          title="Material"
          actions={
            <span className="fz-hint">
              {m.type.replace('Mesh', '').replace('Material', '')}
            </span>
          }
        >
          {m.color != null && (
            <ColorRow
              value={m.color}
              tip="Colour"
              onChange={(v, o) =>
                set('material.color', v, { ...o, merge: o?.merge && 'mc' })
              }
            />
          )}
          {m.metalness != null && (
            <>
              <Field
                prefix="Metalness"
                tip="Metalness: 0 is plastic, 1 is metal"
                numeric
                col="a"
                unit=""
                step={0.05}
                min={0}
                max={1}
                strip={false}
                value={fmtNum(m.metalness)}
                onChange={(v, o) =>
                  set('material.metalness', parseFloat(v) || 0, {
                    ...o,
                    merge: o?.merge && 'mm',
                  })
                }
              />
              <Field
                prefix="Roughness"
                tip="Roughness: 0 is mirror-smooth, 1 is matte"
                numeric
                col="b"
                unit=""
                step={0.05}
                min={0}
                max={1}
                strip={false}
                value={fmtNum(m.roughness)}
                onChange={(v, o) =>
                  set('material.roughness', parseFloat(v) || 0, {
                    ...o,
                    merge: o?.merge && 'mr',
                  })
                }
              />
            </>
          )}
          <Field
            icon="droplet"
            tip="Opacity"
            numeric
            col="a"
            unit=""
            suffix="%"
            min={0}
            max={100}
            value={fmtNum(m.opacity * 100)}
            onChange={(v, o) => {
              set(
                'material.opacity',
                Math.min(100, Math.max(0, parseFloat(v))) / 100,
                { ...o, merge: o?.merge && 'mo' },
              );
              if (parseFloat(v) < 100 && !m.transparent)
                set('material.transparent', true);
            }}
          />
          <Check
            col="b"
            label="Wireframe"
            on={m.wireframe}
            onChange={(v) => set('material.wireframe', v)}
          />
          {m.emissive != null && (
            <>
              <Label>Glow</Label>
              <ColorRow
                value={m.emissive}
                tip="Glow colour"
                onChange={(v, o) =>
                  set('material.emissive', v, { ...o, merge: o?.merge && 'me' })
                }
              />
              <Field
                prefix="Strength"
                tip="Glow strength"
                numeric
                col="a"
                unit=""
                step={0.1}
                min={0}
                strip={false}
                value={fmtNum(m.emissiveIntensity)}
                onChange={(v, o) =>
                  set('material.emissiveIntensity', parseFloat(v) || 0, {
                    ...o,
                    merge: o?.merge && 'mi',
                  })
                }
              />
            </>
          )}
        </Section>
      )}
      {l && (
        <Section title="Light">
          <ColorRow
            value={l.color}
            tip="Light colour"
            onChange={(v, o) =>
              set('light.color', v, { ...o, merge: o?.merge && 'lc' })
            }
          />
          {l.groundColor && (
            <>
              <Label>Ground</Label>
              <ColorRow
                value={l.groundColor}
                tip="Ground colour"
                onChange={(v, o) =>
                  set('light.groundColor', v, { ...o, merge: o?.merge && 'lg' })
                }
              />
            </>
          )}
          <Field
            icon="bulb"
            tip="Intensity"
            numeric
            col="a"
            unit=""
            step={0.1}
            min={0}
            strip={false}
            value={fmtNum(l.intensity)}
            onChange={(v, o) =>
              set('light.intensity', parseFloat(v) || 0, {
                ...o,
                merge: o?.merge && 'li',
              })
            }
          />
          {l.angle != null && (
            <Field
              icon="angle"
              tip="Cone angle"
              numeric
              col="b"
              unit=""
              suffix="°"
              value={fmtNum(l.angle)}
              onChange={(v, o) => set('light.angle', parseFloat(v) || 0, o)}
            />
          )}
        </Section>
      )}
      {p.camera && (
        <Section title="Camera">
          <Field
            prefix="FOV"
            tip="Field of view"
            col="a"
            unit=""
            suffix="°"
            strip={false}
            value={fmtNum(p.camera.fov)}
            onChange={(v, o) => set('camera.fov', parseFloat(v) || 50, o)}
          />
        </Section>
      )}
      {p.scene && (
        <Section
          title="Background"
          actions={
            !p.scene.background && (
              <IconBtn
                icon="plus"
                tip="Add a background colour"
                onClick={() => set('scene.background', '#101010')}
              />
            )
          }
        >
          {p.scene.background && (
            <ColorRow
              value={p.scene.background}
              tip="Background"
              onChange={(v, o) =>
                set('scene.background', v || null, {
                  ...o,
                  merge: o?.merge && 'bg',
                })
              }
              onRemove={() => set('scene.background', null)}
            />
          )}
        </Section>
      )}
    </>
  );
}

/* What the floating bar on the stage (FloatBar.jsx) shows of the
   inspector: its sections whole, in popovers by the bar, and the fields
   it has of its own. */
export {
  PositionSection,
  TextSection,
  LayoutSection,
  AppearanceSection,
  BackgroundSection,
  StrokeSection,
  EffectsSection,
  ContentSection,
  FontPopover,
  RegenPopover,
  WEIGHTS,
  SIZES,
  fontShown,
  textStyleOf,
  fontStack,
  familyOf,
  pickFont,
  attrOf,
  px,
};
