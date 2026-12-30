import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { convertMeasured } from "./measured.mjs";
import { proof } from "./print.mjs";

const home = path.dirname(fileURLToPath(import.meta.url));
const inbox = path.join(home, "inbox"),
  out = path.join(home, "output");
for (const p of [inbox, out]) {
  fs.mkdirSync(p, { mode: 0o700, recursive: true });
  if (fs.realpathSync(p) !== p) throw Error("Use local directories, not links");
}
const tools = [
  {
    name: "list_pen_files",
    description:
      "List local Pen inputs staged in inbox. Does not read the rest of the computer.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "convert_pen",
    description:
      "Convert one local inbox file into Fil-ready HTML and eligible SVGs in a new output directory. Review report.json before use. Optional physical width generates an RGB proof for flat vector artwork. No upload or publication.",
    inputSchema: {
      type: "object",
      properties: {
        file: { type: "string", pattern: "^[^/]+[.]pen$" },
        width_mm: { type: "number", exclusiveMinimum: 0, maximum: 10000 },
        include_images: { type: "boolean" },
      },
      required: ["file"],
      additionalProperties: false,
    },
    annotations: { destructiveHint: false, openWorldHint: false },
  },
];
const files = () =>
  fs
    .readdirSync(inbox, { withFileTypes: true })
    .filter((x) => x.isFile() && x.name.endsWith(".pen"))
    .map((x) => x.name);
const message = (x, isError = false) => ({
  content: [{ type: "text", text: JSON.stringify(x) }],
  isError,
});
async function call(name, args) {
  if (name === "list_pen_files") return message(files());
  if (name !== "convert_pen") throw Error("Unknown tool");
  if (!files().includes(args.file)) throw Error("Choose a .pen file in inbox");
  if (
    args.width_mm !== undefined &&
    (!(args.width_mm > 0) || args.width_mm > 10000 || !Number.isFinite(args.width_mm))
  )
    throw Error("Use a positive width in mm");
  const f = path.join(inbox, args.file);
  if (fs.realpathSync(f) !== f || fs.statSync(f).nlink !== 1)
    throw Error("Linked file refused");
  const { dir, report } = convertMeasured(
    f,
    out,
    args.width_mm ?? 0,
    args.include_images === true,
  );
  if (args.width_mm) await proof(f, dir, args.width_mm);
  return message({
    dir,
    frames: report.frames.length,
    layout: report.layout.measured ? "pen" : "estimated",
    measured: report.layout.measured,
    images: report.images,
    warnings: report.warnings,
    verified: false,
  });
}
const send = (m) =>
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
for await (const line of readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
})) {
  let r;
  try {
    r = JSON.parse(line);
  } catch {
    send({ id: null, error: { code: -32700, message: "Parse error" } });
    continue;
  }
  if (!r || r.id === undefined) continue;
  const { id, method, params = {} } = r;
  if (method === "initialize")
    send({
      id,
      result: {
        protocolVersion: [
          "2024-11-05",
          "2025-03-26",
          "2025-06-18",
          "2025-11-25",
        ].includes(params.protocolVersion)
          ? params.protocolVersion
          : "2025-11-25",
        capabilities: { tools: {} },
        serverInfo: { name: "pen-to-fil", version: "0.6.0" },
      },
    });
  else if (method === "tools/list") send({ id, result: { tools } });
  else if (method === "tools/call") {
    try {
      send({ id, result: await call(params.name, params.arguments || {}) });
    } catch (e) {
      send({ id, result: message({ error: e.message.slice(0, 200) }, true) });
    }
  } else if (method === "ping") send({ id, result: {} });
  else send({ id, error: { code: -32601, message: "Method not found" } });
}
