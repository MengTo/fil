import { Decompress, decompress as unzstd } from 'fzstd';

/* What Figma puts on the clipboard when you copy layers: HTML holding two
   base64 blobs in comments, a little JSON about the copy, <!--(figmeta)…
   (/figmeta)-->, and the layers, <!--(figma)…(/figma)-->. The layers are a
   "fig-kiwi" archive: the 8-byte prelude, a version (little-endian u32),
   then chunks, each a u32 length and its bytes: first the schema the rest
   is written in (Evan Wallace's kiwi format, deflated), then the message
   itself (deflated, or zstd since about version 100). The schema comes
   with every copy, so this reads any version Figma writes, as long as the
   archive keeps that shape. Figma doesn't document any of it.

   Pure, apart from the browser's (or Node's) DecompressionStream. */

const PRELUDE = 'fig-kiwi';

/** Whether `html` (a paste's text/html) is layers copied from Figma. */
export const isFigmaHtml = (html) =>
  typeof html === 'string' &&
  html.includes('(figma)') &&
  html.includes('(figmeta)');

const fromBase64 = (s) => {
  const bin = atob(s.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

/** The copy's two parts: its `meta` (JSON: fileKey, pasteID, dataType…)
    and its archive's bytes; null when `html` isn't a Figma copy. */
export function figmaParts(html) {
  if (!isFigmaHtml(html)) return null;
  const meta = /\(figmeta\)([A-Za-z0-9+/=\s]*?)\(\/figmeta\)/.exec(html);
  const data = /\(figma\)([A-Za-z0-9+/=\s]*?)\(\/figma\)/.exec(html);
  if (!data) return null;
  let info = {};
  try {
    info = meta
      ? JSON.parse(new TextDecoder().decode(fromBase64(meta[1])))
      : {};
  } catch {
    info = {};
  }
  return { meta: info, bytes: fromBase64(data[1]) };
}

/** A fig-kiwi archive's version and chunks. */
export function archiveChunks(bytes) {
  if (
    bytes.length < 12 ||
    String.fromCharCode(...bytes.subarray(0, 8)) !== PRELUDE
  )
    throw new Error('Not a Figma copy.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = view.getUint32(8, true);
  const chunks = [];
  let at = 12;
  while (at + 4 <= bytes.length) {
    const n = view.getUint32(at, true);
    at += 4;
    if (at + n > bytes.length) throw new Error('The Figma copy is cut short.');
    chunks.push(bytes.subarray(at, at + n));
    at += n;
  }
  return { version, chunks };
}

/** Local files have explicit decompressed size budgets. Stop collecting
    output as soon as the limit is reached, including for zstd streams. */
export async function unpack(bytes, limit = Infinity) {
  const zstd =
    bytes[0] === 0x28 &&
    bytes[1] === 0xb5 &&
    bytes[2] === 0x2f &&
    bytes[3] === 0xfd;
  if (zstd && limit === Infinity) return unzstd(bytes);
  const chunks = [];
  let length = 0;
  const collect = (chunk) => {
    length += chunk.byteLength;
    if (length > limit) throw Error('The unpacked design is too large.');
    chunks.push(chunk);
  };
  if (zstd) {
    new Decompress(collect).push(bytes, true);
  } else {
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    if (limit === Infinity)
      return new Uint8Array(await new Response(stream).arrayBuffer());
    const reader = stream.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        collect(value);
      }
    } finally {
      await reader.cancel();
    }
  }
  const out = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/* ---------- kiwi ---------- */

const f32 = new Float32Array(1);
const i32 = new Int32Array(f32.buffer);

/** Kiwi's reader (its ByteBuffer): varints, kiwi's packed floats, strings
    ending in a zero byte. */
class Reader {
  constructor(data) {
    this.d = data;
    this.i = 0;
  }
  byte() {
    if (this.i >= this.d.length)
      throw new Error('The Figma copy ends too soon.');
    return this.d[this.i++];
  }
  bool() {
    return this.byte() !== 0;
  }
  uint() {
    let v = 0,
      shift = 0,
      b;
    do {
      b = this.byte();
      v |= (b & 127) << shift;
      shift += 7;
    } while (b & 128 && shift < 35);
    return v >>> 0;
  }
  int() {
    const v = this.uint() | 0;
    return v & 1 ? ~(v >>> 1) : v >>> 1;
  }
  uint64() {
    let v = 0n,
      shift = 0n,
      b;
    do {
      b = this.byte();
      v |= BigInt(b & 127) << shift;
      shift += 7n;
    } while (b & 128 && shift < 70n);
    return Number(v);
  }
  int64() {
    const v = BigInt(this.uint64());
    return Number(v & 1n ? ~(v >> 1n) : v >> 1n);
  }
  float() {
    const first = this.byte();
    if (first === 0) return 0;
    if (this.i + 3 > this.d.length)
      throw new Error('The Figma copy ends too soon.');
    let bits =
      first |
      (this.d[this.i] << 8) |
      (this.d[this.i + 1] << 16) |
      (this.d[this.i + 2] << 24);
    this.i += 3;
    bits = (bits << 23) | (bits >>> 9);
    i32[0] = bits;
    return f32[0];
  }
  string() {
    const start = this.i;
    while (this.byte() !== 0);
    return new TextDecoder().decode(this.d.subarray(start, this.i - 1));
  }
  bytes() {
    const n = this.uint();
    if (this.i + n > this.d.length)
      throw new Error('The Figma copy ends too soon.');
    const out = this.d.subarray(this.i, this.i + n);
    this.i += n;
    return out;
  }
}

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
const KINDS = ['ENUM', 'STRUCT', 'MESSAGE'];

/** A binary kiwi schema: its definitions, each { name, kind, fields:
    [{ name, type (a native type's name or a definition's index), array,
    value }] }. */
export function readSchema(bytes) {
  const r = new Reader(bytes);
  const defs = [];
  for (let n = r.uint(); n > 0; n--) {
    const name = r.string();
    const kind = KINDS[r.byte()];
    if (!kind)
      throw new Error('The Figma copy’s schema is one this can’t read.');
    const fields = [];
    for (let m = r.uint(); m > 0; m--) {
      const field = { name: r.string() };
      const type = r.int();
      field.type = type < 0 ? NATIVE[~type] : type;
      field.array = r.byte() === 1;
      field.value = r.uint();
      fields.push(field);
    }
    defs.push({ name, kind, fields });
  }
  for (const d of defs) {
    d.byValue = new Map(d.fields.map((f) => [f.value, f]));
    for (const f of d.fields)
      if (typeof f.type === 'number' && !defs[f.type])
        throw new Error('The Figma copy’s schema is one this can’t read.');
  }
  return defs;
}

/** Message `bytes` read as `root` (a definition's name) of `schema`. */
export function readMessage(schema, bytes, root = 'Message') {
  const top = schema.find((d) => d.name === root);
  if (!top) throw new Error('The Figma copy has no ' + root + '.');
  const r = new Reader(bytes);
  const one = (type) => {
    switch (type) {
      case 'bool':
        return r.bool();
      case 'byte':
        return r.byte();
      case 'int':
        return r.int();
      case 'uint':
        return r.uint();
      case 'float':
        return r.float();
      case 'string':
        return r.string();
      case 'int64':
        return r.int64();
      case 'uint64':
        return r.uint64();
      default:
        return read(schema[type]);
    }
  };
  const field = (f) => {
    if (!f.array) return one(f.type);
    if (f.type === 'byte') return r.bytes();
    const out = new Array(r.uint());
    for (let i = 0; i < out.length; i++) out[i] = one(f.type);
    return out;
  };
  function read(def) {
    if (def.kind === 'ENUM') {
      const v = r.uint();
      return def.byValue.get(v)?.name ?? v;
    }
    const out = {};
    if (def.kind === 'STRUCT') {
      for (const f of def.fields) out[f.name] = field(f);
      return out;
    }
    for (;;) {
      const id = r.uint();
      if (id === 0) return out;
      const f = def.byValue.get(id);
      if (!f) throw new Error('The Figma copy has a part this can’t read.');
      out[f.name] = field(f);
    }
  }
  return read(top);
}

/** The layers copied from Figma in `html`: { meta, version, message } (the
    message's nodeChanges are the layers, its blobs their vector shapes). */
export async function readFigmaClipboard(html) {
  const parts = figmaParts(html);
  if (!parts) return null;
  const { version, chunks } = archiveChunks(parts.bytes);
  if (chunks.length < 2)
    throw new Error('The Figma copy is missing its layers.');
  const schema = readSchema(await unpack(chunks[0]));
  const message = readMessage(schema, await unpack(chunks[1]));
  return { meta: parts.meta, version, message };
}
