import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { zipSync } from 'three/addons/libs/fflate.module.js';
import {
  readFig,
  filePages,
  pageBounds,
} from '../../src/backend/design/figmaFile.js';
import {
  isFigmaHtml,
  figmaParts,
  archiveChunks,
  unpack,
  readSchema,
  readMessage,
  readFigmaClipboard,
} from '../../src/backend/design/figmaClip.js';
import {
  figmaPage,
  figmaTrees,
  weightOf,
} from '../../src/backend/design/figmaPaste.js';

const NATIVE = [
  'bool',
  'byte',
  'int',
  'uint',
  'float',
  'string',
  'int64',
  'uint64',
];
class Writer {
  constructor() {
    this.b = [];
  }
  byte(v) {
    this.b.push(v & 255);
  }
  uint(v) {
    v >>>= 0;
    do {
      let x = v & 127;
      v >>>= 7;
      if (v) x |= 128;
      this.byte(x);
    } while (v);
  }
  int(v) {
    this.uint((v << 1) ^ (v >> 31));
  }
  uint64(v) {
    let x = BigInt(v);
    do {
      let b = Number(x & 127n);
      x >>= 7n;
      if (x) b |= 128;
      this.byte(b);
    } while (x);
  }
  int64(v) {
    const x = BigInt(v);
    this.uint64(x < 0n ? (-x << 1n) - 1n : x << 1n);
  }
  float(v) {
    const f = new Float32Array([v]);
    let bits = new Int32Array(f.buffer)[0];
    bits = (bits >>> 23) | (bits << 9);
    if ((bits & 255) === 0) return this.byte(0);
    for (let i = 0; i < 4; i++) this.byte(bits >>> (8 * i));
  }
  string(s) {
    for (const x of new TextEncoder().encode(s)) this.byte(x);
    this.byte(0);
  }
  bytes(a) {
    this.uint(a.length);
    for (const x of a) this.byte(x);
  }
  out() {
    return Uint8Array.from(this.b);
  }
}
function writeSchema(defs) {
  const w = new Writer();
  const index = new Map(defs.map(([name], i) => [name, i]));
  w.uint(defs.length);
  for (const [name, kind, fields] of defs) {
    w.string(name);
    w.byte(['ENUM', 'STRUCT', 'MESSAGE'].indexOf(kind));
    w.uint(fields.length);
    for (const [fname, type, array, value] of fields) {
      w.string(fname);
      w.int(
        NATIVE.includes(type) ? ~NATIVE.indexOf(type) : (index.get(type) ?? 0),
      );
      w.byte(array ? 1 : 0);
      w.uint(value);
    }
  }
  return w.out();
}
function writeMessage(defs, root, value) {
  const w = new Writer();
  const def = (name) => defs.find(([n]) => n === name);
  const one = (type, v) => {
    if (NATIVE.includes(type))
      return type === 'bool' ? w.byte(v ? 1 : 0) : w[type](v);
    const [, kind, fields] = def(type);
    if (kind === 'ENUM') return w.uint(fields.find(([n]) => n === v)[3]);
    if (kind === 'STRUCT')
      return fields.forEach(([n, t, a]) => field(t, a, v[n]));
    for (const [n, t, a, id] of fields)
      if (v[n] !== undefined) {
        w.uint(id);
        field(t, a, v[n]);
      }
    w.uint(0);
  };
  const field = (type, array, v) => {
    if (!array) return one(type, v);
    if (type === 'byte') return w.bytes(v);
    w.uint(v.length);
    v.forEach((x) => one(type, x));
  };
  one(root, value);
  return w.out();
}
const SCHEMA = [
  [
    'NodeType',
    'ENUM',
    [
      ['DOCUMENT', 0, 0, 1],
      ['CANVAS', 0, 0, 2],
      ['FRAME', 0, 0, 4],
      ['TEXT', 0, 0, 13],
    ],
  ],
  [
    'GUID',
    'STRUCT',
    [
      ['sessionID', 'uint', 0, 1],
      ['localID', 'uint', 0, 2],
    ],
  ],
  [
    'ParentIndex',
    'STRUCT',
    [
      ['guid', 'GUID', 0, 1],
      ['position', 'string', 0, 2],
    ],
  ],
  [
    'Vector',
    'STRUCT',
    [
      ['x', 'float', 0, 1],
      ['y', 'float', 0, 2],
    ],
  ],
  [
    'TextData',
    'MESSAGE',
    [
      ['characters', 'string', 0, 1],
      ['characterStyleIDs', 'uint', 1, 2],
    ],
  ],
  [
    'NodeChange',
    'MESSAGE',
    [
      ['guid', 'GUID', 0, 1],
      ['parentIndex', 'ParentIndex', 0, 2],
      ['type', 'NodeType', 0, 3],
      ['name', 'string', 0, 4],
      ['size', 'Vector', 0, 5],
      ['textData', 'TextData', 0, 6],
      ['visible', 'bool', 0, 7],
      ['opacity', 'float', 0, 8],
      ['big', 'uint64', 0, 9],
      ['delta', 'int', 0, 10],
    ],
  ],
  ['Blob', 'STRUCT', [['bytes', 'byte', 1, 1]]],
  [
    'Message',
    'MESSAGE',
    [
      ['pasteID', 'int', 0, 1],
      ['nodeChanges', 'NodeChange', 1, 2],
      ['blobs', 'Blob', 1, 3],
    ],
  ],
];
const G = (localID) => ({ sessionID: 1, localID });
const MESSAGE = {
  pasteID: -42,
  nodeChanges: [
    { guid: G(0), type: 'DOCUMENT', name: 'Doc' },
    {
      guid: G(1),
      parentIndex: { guid: G(0), position: '!' },
      type: 'CANVAS',
      name: 'Page 1',
    },
    {
      guid: G(2),
      parentIndex: { guid: G(1), position: '!' },
      type: 'FRAME',
      name: 'Hero',
      size: { x: 1440, y: 720.5 },
      visible: true,
      opacity: 0.75,
      big: 9007199254740,
      delta: -7,
    },
    {
      guid: G(3),
      parentIndex: { guid: G(2), position: '"' },
      type: 'TEXT',
      name: 'Title',
      textData: { characters: 'Héllo — 世界 👋', characterStyleIDs: [0, 0, 1] },
    },
  ],
  blobs: [{ bytes: Uint8Array.from([1, 2, 3]) }],
};
function figmaHtml({ zstd = true, version = 106, message = MESSAGE } = {}) {
  const schema = zlib.deflateRawSync(writeSchema(SCHEMA));
  const raw = writeMessage(SCHEMA, 'Message', message);
  const data =
    zstd && zlib.zstdCompressSync
      ? zlib.zstdCompressSync(raw)
      : zlib.deflateRawSync(raw);
  const head = Buffer.alloc(12);
  head.write('fig-kiwi', 0, 'latin1');
  head.writeUInt32LE(version, 8);
  const len = (b) => {
    const x = Buffer.alloc(4);
    x.writeUInt32LE(b.length);
    return x;
  };
  const archive = Buffer.concat([head, len(schema), schema, len(data), data]);
  const meta = Buffer.from(
    JSON.stringify({ fileKey: 'abc', pasteID: -42, dataType: 'scene' }),
  ).toString('base64');
  return `<meta charset="utf-8"><span data-metadata="<!--(figmeta)${meta}(/figmeta)-->"></span><span data-buffer="<!--(figma)${archive.toString('base64')}(/figma)-->"></span>`;
}

test('a Figma copy is told from other HTML, and its parts read', () => {
  const html = figmaHtml();
  assert.equal(isFigmaHtml(html), true);
  assert.equal(isFigmaHtml('<p>Hello</p>'), false);
  const parts = figmaParts(html);
  assert.deepEqual(parts.meta, {
    fileKey: 'abc',
    pasteID: -42,
    dataType: 'scene',
  });
  const { version, chunks } = archiveChunks(parts.bytes);
  assert.equal(version, 106);
  assert.equal(chunks.length, 2);
  assert.throws(
    () =>
      archiveChunks(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])),
    /Not a Figma copy/,
  );
});

test('its schema and message read back exactly: varints, floats, strings, arrays, enums, structs', async () => {
  for (const zstd of [true, false]) {
    const { message, version, meta } = await readFigmaClipboard(
      figmaHtml({ zstd }),
    );
    assert.equal(version, 106);
    assert.equal(meta.fileKey, 'abc');
    assert.equal(message.pasteID, -42);
    const [doc, page, hero, title] = message.nodeChanges;
    assert.equal(doc.type, 'DOCUMENT');
    assert.deepEqual(page.parentIndex, { guid: G(0), position: '!' });
    assert.deepEqual(hero.size, { x: 1440, y: 720.5 });
    assert.equal(hero.visible, true);
    assert.ok(Math.abs(hero.opacity - 0.75) < 1e-6);
    assert.equal(hero.big, 9007199254740);
    assert.equal(hero.delta, -7);
    assert.equal(title.textData.characters, 'Héllo — 世界 👋');
    assert.deepEqual(title.textData.characterStyleIDs, [0, 0, 1]);
    assert.deepEqual([...message.blobs[0].bytes], [1, 2, 3]);
  }
});

test('a schema with a field it doesn’t know, or a message cut short, fails with a message', () => {
  const schema = readSchema(writeSchema(SCHEMA));
  assert.throws(
    () => readMessage(schema, Uint8Array.from([99])),
    /part this can’t read/,
  );
  assert.throws(
    () => readMessage(schema, Uint8Array.from([2, 5])),
    /ends too soon/,
  );
});

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13,
]);
const white = { r: 1, g: 1, b: 1, a: 1 };
const ink = { r: 0.1, g: 0.1, b: 0.1, a: 1 };
const solid = (color, more = {}) => ({
  type: 'SOLID',
  color,
  opacity: 1,
  visible: true,
  ...more,
});
function pathBlob() {
  const b = Buffer.alloc(1 + 8 + 1 + 8 + 1 + 8 + 1);
  let o = 0;
  for (const [c, ...xy] of [[1, 0, 0], [2, 10, 0], [2, 10, 10], [0]]) {
    b[o++] = c;
    for (const v of xy) {
      b.writeFloatLE(v, o);
      o += 4;
    }
  }
  return Uint8Array.from(b);
}
const at = (x, y) => ({ m00: 1, m01: 0, m02: x, m10: 0, m11: 1, m12: y });
const node = (id, parent, pos, fields) => ({
  guid: G(id),
  parentIndex: { guid: G(parent), position: pos },
  phase: 'CREATED',
  visible: true,
  opacity: 1,
  transform: at(0, 0),
  ...fields,
});
const PAGE = {
  blobs: [{ bytes: PNG }, { bytes: pathBlob() }],
  nodeChanges: [
    { guid: G(0), type: 'DOCUMENT' },
    {
      guid: G(1),
      parentIndex: { guid: G(0), position: '!' },
      type: 'CANVAS',
      name: 'Page 1',
    },
    {
      guid: G(90),
      parentIndex: { guid: G(0), position: '"' },
      type: 'CANVAS',
      name: 'Internal Only Canvas',
      internalOnly: true,
    },
    {
      guid: G(91),
      parentIndex: { guid: G(90), position: '!' },
      type: 'VARIABLE',
      key: 'brand-key',
      variableDataValues: {
        entries: [
          {
            variableData: { value: { colorValue: { r: 1, g: 0, b: 0, a: 1 } } },
          },
        ],
      },
    },
    node(2, 1, '!', {
      type: 'FRAME',
      name: 'Card',
      size: { x: 400, y: 600 },
      stackMode: 'VERTICAL',
      stackSpacing: 12,
      stackVerticalPadding: 24,
      stackHorizontalPadding: 20,
      stackPaddingRight: 20,
      stackPaddingBottom: 32,
      stackPrimarySizing: 'RESIZE_TO_FIT',
      stackCounterSizing: 'FIXED',
      stackCounterAlignItems: 'CENTER',
      fillPaints: [solid(white)],
      cornerRadius: 16,
      strokePaints: [solid(ink)],
      strokeWeight: 1,
      strokeAlign: 'INSIDE',
      frameMaskDisabled: false,
      effects: [
        {
          type: 'DROP_SHADOW',
          color: { r: 0, g: 0, b: 0, a: 0.25 },
          offset: { x: 0, y: 8 },
          radius: 24,
          spread: 0,
          visible: true,
        },
        { type: 'BACKGROUND_BLUR', radius: 20, visible: true },
      ],
    }),
    node(3, 2, '!', {
      type: 'TEXT',
      name: 'Slow mornings',
      autoRename: true,
      size: { x: 360, y: 64 },
      textAutoResize: 'HEIGHT',
      stackChildAlignSelf: 'STRETCH',
      fontName: { family: 'Fraunces', style: 'SemiBold Italic' },
      fontSize: 28,
      lineHeight: { value: 32, units: 'PIXELS' },
      letterSpacing: { value: -2, units: 'PERCENT' },
      textCase: 'UPPER',
      textAlignHorizontal: 'CENTER',
      fillPaints: [solid(ink)],
      textData: {
        characters: 'Slow & steady\nmornings',
        characterStyleIDs: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        styleOverrideTable: [
          {
            styleID: 1,
            fontName: { family: 'Inter', style: 'Regular' },
            fillPaints: [solid({ r: 0, g: 0.5, b: 0, a: 1 })],
            hyperlink: { url: 'https://example.com/' },
          },
        ],
      },
    }),
    node(4, 2, '"', {
      type: 'ROUNDED_RECTANGLE',
      name: 'Photo',
      size: { x: 360, y: 200 },
      cornerRadius: 12,
      fillPaints: [
        {
          type: 'IMAGE',
          visible: true,
          opacity: 1,
          imageScaleMode: 'FILL',
          image: { hash: Uint8Array.from([1]), dataBlob: 0 },
        },
      ],
    }),
    node(5, 2, '#', {
      type: 'RECTANGLE',
      name: 'Rectangle 7',
      size: { x: 360, y: 100 },
      fillPaints: [
        {
          type: 'IMAGE',
          visible: true,
          opacity: 1,
          imageScaleMode: 'FIT',
          image: { hash: Uint8Array.from([2]) },
        },
      ],
    }),
    node(6, 2, '$', {
      type: 'VECTOR',
      name: 'Icon',
      size: { x: 10, y: 10 },
      fillGeometry: [{ windingRule: 'ODD', commandsBlob: 1 }],
      fillPaints: [solid(ink)],
    }),
    node(7, 2, '%', {
      type: 'FRAME',
      name: 'Glow',
      size: { x: 200, y: 100 },
      stackChildPrimaryGrow: 1,
      fillPaints: [
        {
          type: 'GRADIENT_LINEAR',
          visible: true,
          opacity: 1,
          transform: { m00: 1, m01: 0, m02: 0, m10: 0, m11: 1, m12: 0 },
          stops: [
            { color: white, position: 0 },
            { color: ink, position: 1 },
          ],
        },
      ],
    }),
    node(8, 2, '&', {
      type: 'FRAME',
      name: 'Grid',
      size: { x: 360, y: 80 },
      stackMode: 'GRID',
      gridRowGap: 4,
      gridColumnGap: 16,
      gridColumns: {
        entries: [
          { id: G(201), position: '"' },
          { id: G(200), position: '!' },
        ],
      },
      gridRows: { entries: [{ id: G(300), position: '!' }] },
      gridColumnsSizing: {
        entries: [
          { id: G(200), trackSize: { maxSizing: { type: 'FLEX', value: 1 } } },
          {
            id: G(201),
            trackSize: { maxSizing: { type: 'FIXED', value: 120 } },
          },
        ],
      },
    }),
    node(9, 8, '!', {
      type: 'FRAME',
      name: 'Cell',
      size: { x: 100, y: 40 },
      gridRowAnchor: G(300),
      gridColumnAnchor: G(201),
    }),
    node(10, 2, "'", {
      type: 'FRAME',
      name: 'Secret',
      visible: false,
      size: { x: 10, y: 10 },
    }),
    node(11, 2, '(', {
      type: 'RECTANGLE',
      name: 'Mask',
      mask: true,
      size: { x: 10, y: 10 },
    }),
    node(20, 90, '"', {
      type: 'SYMBOL',
      name: 'Button',
      size: { x: 120, y: 40 },
      stackMode: 'HORIZONTAL',
      stackPrimarySizing: 'FIXED',
      stackCounterSizing: 'FIXED',
      fillPaints: [
        solid(ink, {
          colorVar: { value: { alias: { assetRef: { key: 'brand-key' } } } },
        }),
      ],
    }),
    node(21, 20, '!', {
      type: 'TEXT',
      name: 'Label',
      overrideKey: { sessionID: 7, localID: 70 },
      size: { x: 80, y: 20 },
      textAutoResize: 'WIDTH_AND_HEIGHT',
      fontName: { family: 'Inter', style: 'Medium' },
      fontSize: 14,
      fillPaints: [solid(white)],
      textData: { characters: 'Click' },
    }),
    node(22, 20, '"', {
      type: 'TEXT',
      name: 'Badge',
      overrideKey: { sessionID: 7, localID: 71 },
      size: { x: 20, y: 20 },
      textData: { characters: 'NEW' },
      componentPropRefs: [{ defID: G(500), componentPropNodeField: 'VISIBLE' }],
    }),
    node(12, 1, '"', {
      type: 'INSTANCE',
      name: 'Buy button',
      size: { x: 160, y: 40 },
      transform: at(500, 0),
      symbolData: {
        symbolID: G(20),
        symbolOverrides: [
          {
            guidPath: { guids: [{ sessionID: 7, localID: 70 }] },
            textData: { characters: 'Buy now' },
          },
        ],
      },
      componentPropAssignments: [
        { defID: G(500), value: { boolValue: false } },
      ],
    }),
  ],
};

test('Figma layers become a page’s layers: auto layout, text, pictures, vectors, grids, components', () => {
  const out = figmaPage(PAGE, { spot: 'facet:slot' });
  const { html } = out;
  assert.deepEqual(
    figmaTrees(PAGE).map((t) => t.name),
    ['Card', 'Buy button'],
  );
  const card = /<div data-name="Card" style="([^"]*)"/.exec(html)[1];
  for (const want of [
    'display: flex',
    'flex-direction: column',
    'gap: 12px',
    'padding: 24px 20px 32px 20px',
    'width: 400px',
    'background-color: #FFFFFF',
    'border-radius: 16px',
    'border: 1px solid #1A1A1A',
    'box-shadow: 0px 8px 24px 0px rgba(0, 0, 0, 0.25)',
    'backdrop-filter: blur(10px)',
    'overflow: hidden',
    'align-items: center',
  ])
    assert.ok(card.includes(want), `card has ${want}: ${card}`);
  assert.ok(
    !/height: 600px/.test(card),
    'a card that hugs its content has no fixed height',
  );
  assert.equal(card.match(/box-sizing/g).length, 1, 'each property once');
  const h = /<p style="([^"]*)">(.*?)<\/p>/.exec(html);
  for (const want of [
    'font-family: &quot;Fraunces&quot;, serif',
    'font-weight: 600',
    'font-style: italic',
    'font-size: 28px',
    'line-height: 32px',
    'letter-spacing: -0.02em',
    'text-transform: uppercase',
    'text-align: center',
    'align-self: stretch',
    'white-space: pre-wrap',
  ])
    assert.ok(h[1].includes(want), `heading has ${want}: ${h[1]}`);
  assert.ok(
    !/data-name="Slow mornings"/.test(html),
    'text named after its words isn’t named twice',
  );
  assert.match(
    h[2],
    /^Slow <a href="https:\/\/example.com\/"><span style="[^"]*font-family: &quot;Inter&quot;, sans-serif; font-weight: 400[^"]*color: #008000">&amp; steady<\/span><\/a><br>mornings$/,
  );
  assert.match(
    html,
    /<img src="data:image\/png;base64,iVBORw0KGgoAAAAN" alt="Photo" data-name="Photo" style="[^"]*border-radius: 12px[^"]*object-fit: cover/,
  );
  assert.match(html, /<img src="facet:slot" alt=""[^>]*object-fit: contain/);
  assert.equal(out.pictures, 1);
  assert.equal(out.spots, 1);
  assert.match(
    html,
    /<svg data-name="Icon"[^>]*viewBox="0 0 10 10"[^>]*><path d="M0 0L10 0L10 10Z" fill="#1A1A1A" fill-rule="evenodd"\/><\/svg>/,
  );
  assert.match(
    html,
    /data-name="Glow" style="flex: 1 1 0; min-height: 0; width: 200px; background: linear-gradient\(90deg, #FFFFFF 0%, #1A1A1A 100%\)/,
  );
  assert.match(
    html,
    /data-name="Grid" style="[^"]*display: grid; grid-template-columns: minmax\(0, 1fr\) 120px; grid-template-rows: minmax\(0, 1fr\); gap: 4px 16px/,
  );
  assert.match(
    html,
    /data-name="Cell" style="grid-row: 1 \/ span 1; grid-column: 2 \/ span 1; width: 100px; height: 40px"/,
  );
  assert.doesNotMatch(html, /Secret|data-name="Mask"/);
  const button =
    /<div data-name="Buy button" style="([^"]*)">(.*?)<\/div>/.exec(html);
  assert.ok(
    button[1].includes('width: 160px') &&
      button[1].includes('display: flex') &&
      button[1].includes('background-color: #FF0000'),
    button[1],
  );
  assert.match(button[2], /white-space: pre[^"]*">Buy now<\/p>$/);
  assert.doesNotMatch(button[2], /NEW/);
  assert.equal(out.name, 'Card');
  assert.equal(out.background, '#FFFFFF');
  assert.deepEqual(out.fonts, [
    { family: 'Fraunces', weights: [600], italic: true },
    { family: 'Inter', weights: [400, 500], italic: false },
  ]);
});

test('font weights by their style names', () => {
  assert.deepEqual(
    [
      'Thin',
      'ExtraLight',
      'Light',
      'Regular',
      'Medium',
      'SemiBold',
      'Bold',
      'ExtraBold',
      'Black',
      'Bold Italic',
      'Book',
    ].map(weightOf),
    [100, 200, 300, 400, 500, 600, 700, 800, 900, 700, 400],
  );
});

test('a copy too big to paste says so', () => {
  const many = {
    nodeChanges: [
      { guid: G(0), type: 'DOCUMENT' },
      {
        guid: G(1),
        parentIndex: { guid: G(0), position: '!' },
        type: 'CANVAS',
      },
      ...Array.from({ length: 4100 }, (_, i) =>
        node(1000 + i, 1, String(i).padStart(5, '0'), {
          type: 'FRAME',
          size: { x: 1, y: 1 },
        }),
      ),
    ],
  };
  assert.equal(figmaPage(many).big, true);
});

for (const zstd of [false, true])
  test(
    'local .fig file and ZIP container use the same decoder, zstd=' + zstd,
    async () => {
      const raw = figmaParts(figmaHtml({ zstd })).bytes;
      for (const data of [
        raw,
        zipSync({ 'canvas.fig': raw, 'thumbnail.png': new Uint8Array([0]) }),
      ]) {
        const design = await readFig(data);
        assert.deepEqual(design.names, ['Page 1']);
        const page = design.render(0);
        assert.deepEqual(page.bounds, { x: 0, y: 0, width: 1440, height: 721 });
        assert.equal(page.layers, 2);
        assert.match(page.html, /Héllo/);
        assert.throws(() => design.render(1), /Choose/);
      }
      await assert.rejects(
        unpack(archiveChunks(raw).chunks[1], 2),
        /too large/,
      );
    },
  );

test('file import isolates the chosen canvas and maps embedded images, including negative origins', () => {
  const canvas = {
    guid: G(4),
    type: 'CANVAS',
    name: 'Icons',
    parentIndex: { guid: G(0) },
  };
  const image = {
    guid: G(5),
    name: 'Photo',
    type: 'RECTANGLE',
    size: { x: 140, y: 65 },
    transform: { m02: -85, m12: -35 },
    parentIndex: { guid: G(4) },
    fillPaints: [
      { type: 'IMAGE', image: { hash: new Uint8Array(20).fill(1) } },
    ],
  };
  const msg = {
    nodeChanges: [
      ...MESSAGE.nodeChanges,
      canvas,
      image,
      { ...canvas, guid: G(6), internalOnly: true },
      { ...canvas, guid: G(7), phase: 'REMOVED' },
      { ...image, guid: G(8), phase: 'REMOVED', size: { x: 4000, y: 4000 } },
      { ...image, guid: G(9), visible: false, size: { x: 5000, y: 5000 } },
    ],
  };
  const images = {
    ['images/' + '01'.repeat(20)]: Uint8Array.of(
      137,
      80,
      78,
      71,
      13,
      10,
      26,
      10,
    ),
  };
  const design = filePages(msg, images);
  assert.deepEqual(design.names, ['Page 1', 'Icons']);
  const page = design.render(1);
  assert.deepEqual(page.bounds, { x: -85, y: -35, width: 140, height: 65 });
  assert.equal(page.pictures, 1);
  assert.equal(page.spots, 0);
  assert.match(page.html, /data:image\/png/);
  assert.doesNotMatch(page.html, /Héllo/);
  assert.equal(filePages(msg).render(1).spots, 1);
  assert.equal(design.render(0).pictures, 0);
  assert.match(design.render(0).html, /Héllo/);
});

test('file import rejects invalid archives and pages outside the editor budget', async () => {
  await assert.rejects(readFig(new Uint8Array()), /32 MB/);
  await assert.rejects(readFig({ length: 32 * 1024 * 1024 + 1 }), /32 MB/);
  await assert.rejects(
    readFig(zipSync({ 'other.txt': new Uint8Array() })),
    /canvas\.fig/,
  );
  await assert.rejects(readFig(new Uint8Array(32)), /Figma/);
  assert.throws(() => filePages({}), /no design pages/);
  const canvas = MESSAGE.nodeChanges[1];
  assert.throws(() => pageBounds([], canvas), /empty/);
  const item = { ...MESSAGE.nodeChanges[2], type: 'RECTANGLE' };
  assert.throws(
    () => pageBounds([{ ...item, size: { x: 20000, y: 3 } }], canvas),
    /outside/,
  );
  assert.deepEqual(
    pageBounds(
      [
        {
          ...item,
          size: { x: 12, y: 20 },
          transform: { m00: 0, m01: -1, m10: 1, m11: 0 },
        },
      ],
      canvas,
    ),
    { x: -20, y: 0, width: 20, height: 12 },
  );
  const many = Array.from({ length: 4001 }, (_, i) => ({
    ...item,
    guid: G(2 + i),
  }));
  const file = filePages({ nodeChanges: [canvas, ...many] });
  assert.throws(() => file.render(0), /4,000/);
});
