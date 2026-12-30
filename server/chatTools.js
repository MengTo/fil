import { take, uuid } from './jobs.js';
import { TOOLS } from './mcpTools.js';
import { checkArgs, ToolError } from './mcpProtocol.js';
import {
  SEARCH_TOOLS,
  WEB_SEARCH_USD,
  TODO_TOOL,
  DONE_TOOL,
  todoOf,
} from './agentTurn.js';
import {
  READ_TOOLS,
  SKILL_TOOLS,
  SKILL_TOOL_NAMES,
  readsFor,
  readTools,
} from './agentReads.js';
import {
  NOTE_MOST,
  rememberTool,
  forgetTool,
  searchPastChats,
} from './agentNotes.js';
import { decide } from '../src/backend/approvals.js';
import { money } from '../src/data/money.js';

/* Fil's tools as a canvas's chat gives them to Claude (server/chatAgent.js):
   the same ones agents get through Fil's MCP server (server/mcpTools.js),
   run as the person who asked. What spends money or can't be undone goes by
   the person's approvals: a paid tool is priced first and starts at once
   within what the chat lets start unasked, else it's kept on the reply for
   one press of Run; removing nodes, and fetching a link Claude put together,
   wait for Do it. */

const clip = (s, n) => {
  const t = String(s ?? '').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

/* ---------- the tools ---------- */

// Those that spend money: they take the most it may cost.
const PAID = new Set(
  TOOLS.filter((t) => t.inputSchema?.properties?.max_cents).map((t) => t.name),
);
// Those that wait for the person's OK every time, and what their card says.
const ASK_FIRST = {
  remove_node: () => 'Remove from the canvas',
  update_canvas_page: (a) =>
    a.remove && a.nodes_to_trash > 0
      ? `Delete the page and move its ${a.nodes_to_trash} node${a.nodes_to_trash === 1 ? '' : 's'} to the Trash`
      : null,
  // A link neither given nor shown to Claude, one it put together, could
  // carry what it read here to that site: the person sees it first.
  add_file: (a, ctx) =>
    a.url && ctx.reads && !ctx.reads.shown(a.url)
      ? `Get a file from ${clip(a.url, 160)}`
      : null,
};
const ICONS = {
  remove_node: 'trash',
  update_canvas_page: 'trash',
  add_file: 'globe',
};
// Fil's tools a canvas's chat doesn't take: those that need a computer's
// own files, the skills', which the chat's own reads (agentReads.js) stand
// for, and those reaching past its canvas.
const LEFT_OUT = new Set([
  'upload_file',
  'log',
  'get_account',
  'list_skills',
  'read_skill',
  'list_canvases',
  'create_canvas',
  'search_library',
]);

// The notes Claude keeps and the person's earlier chats (agentNotes.js).
export const NOTE_TOOLS = [
  {
    name: 'remember',
    description:
      'Keeps a note you read at the start of every chat from now on, as Claude Code keeps its memory: about the asker (about "me": how they like things, their role, what they work on; read in every chat, in any workspace) or about this workspace (about "workspace": the project’s names, house style, decisions, where things live; read in every chat here). For when they say "remember …", correct you on something that will come up again, or say how they always want something. Never for a one-off detail of the task in hand, a password or other secret, or what’s already in Fil. One fact in a line, as you’d want to read it later (“Ava writes British English”, “Launch videos are 16:9 with captions”). With replace, the note of that id (Notes you keep lists them) is rewritten instead: for a correction or an update. Free.',
    inputSchema: {
      type: 'object',
      required: ['note'],
      properties: {
        note: {
          type: 'string',
          maxLength: NOTE_MOST,
          description: 'The note, in a line.',
        },
        about: {
          type: 'string',
          enum: ['me', 'workspace'],
          description:
            'Whose: the asker’s own ("me", when not said) or this workspace’s.',
        },
        replace: {
          type: 'string',
          description: 'A note’s id, to rewrite that note with these words.',
        },
      },
    },
    run: (ctx, a) => rememberTool(ctx, a),
  },
  {
    name: 'forget',
    description:
      'Drops a note you keep, by its id (Notes you keep lists them), when the asker says to forget it or it no longer holds. Free.',
    inputSchema: {
      type: 'object',
      required: ['note_id'],
      properties: { note_id: { type: 'string' } },
    },
    run: (ctx, a) => forgetTool(ctx, a),
  },
  {
    name: 'search_past_chats',
    description:
      'Searches the asker’s own earlier chats with you in this workspace by words: what they asked you and what you answered in this canvas’s chats, newest first, each with a snippet and its link. For “what did we decide about…”, “the prompt you wrote me last week”, “where did I ask about…”. Free.',
    inputSchema: {
      type: 'object',
      required: ['words'],
      properties: {
        words: {
          type: 'string',
          maxLength: 120,
          description: 'Words that were in it, e.g. “logo colours”.',
        },
      },
    },
    async run(ctx, a) {
      return searchPastChats(ctx, a.words);
    },
  },
];

/** Installs the skill the person pressed Do it for (agentReads.js). */
async function installHeld(ctx, args) {
  const r = await readsFor({
    admin: ctx.admin,
    installs: { user: ctx.user, workspaceId: ctx.workspaceId, yes: true },
  }).run({ name: 'install_skill', input: args });
  if (r.is_error) throw new ToolError(r.content);
  // (Its first line: what's in, and from where. The rest tells an agent how
  // to go on.)
  const text = /^(Installed|Updated)/.test(r.content)
    ? r.content.split('\n')[0]
    : r.content;
  return { content: [{ type: 'text', text }] };
}

const BY_NAME = new Map(
  [
    ...TOOLS,
    ...NOTE_TOOLS,
    ...[...READ_TOOLS, ...SKILL_TOOLS].map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.input_schema,
      // (Run here once the person has pressed Do it: runHeld.)
      ...(t.name === 'install_skill' ? { run: installHeld } : {}),
    })),
  ].map((t) => [t.name, t]),
);

// The tools are the same for every reply: kept in Claude's cache for an
// hour, so most replies read them for a tenth of the price.
const HOUR = { type: 'ephemeral', ttl: '1h' };
/** The tools a canvas's chat gives Claude, as it takes them: searching the
    web and its checklist, the chat's reads (read_skill, read_url), then
    Fil's tools as this chat runs them (runTool), then its notes', the last
    marked for the cache. */
export function canvasToolDefs() {
  const list = [
    ...readTools(true).map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.input_schema,
    })),
    ...[...TOOLS.filter((t) => !LEFT_OUT.has(t.name)), ...NOTE_TOOLS].map(
      (t) => ({
        name: t.name,
        description: t.description,
        input_schema: t.inputSchema,
      }),
    ),
  ];
  return [
    ...SEARCH_TOOLS,
    TODO_TOOL,
    DONE_TOOL,
    ...list.map((t, i) =>
      i === list.length - 1 ? { ...t, cache_control: HOUR } : t,
    ),
  ];
}

/** Usage `u` (tokenUsage's) with `n` web searches, each paid apart. */
export const withSearches = (u, n = 0) =>
  n
    ? {
        ...u,
        web_searches: n,
        usd: Math.round(((u.usd || 0) + n * WEB_SEARCH_USD) * 1e6) / 1e6,
      }
    : u;

/** An MCP tool result as Claude's tool_result content. */
const resultContent = (r) =>
  (r?.content || [])
    .map((c) =>
      // Already as Claude takes it: a chat's pictures and PDFs.
      c.source
        ? c
        : c.type === 'image'
          ? {
              type: 'image',
              source: { type: 'base64', media_type: c.mimeType, data: c.data },
            }
          : { type: 'text', text: clip(c.text, 12000) },
    )
    .filter((c) => c.type !== 'text' || c.text);

/** What a held call does, in a few words, for its card. */
function heldWords(name, a, data) {
  if (name === 'remove_node') return ASK_FIRST[name](a);
  const what = data?.node_name ? `“${data.node_name}”` : '';
  if (name === 'generate')
    return [
      `Generate ${what}`.trim(),
      data?.model_name && `with ${data.model_name}`,
    ]
      .filter(Boolean)
      .join(' ');
  if (name === 'edit_image')
    return [
      `Edit the picture ${what}`.trim(),
      data?.model_name && `with ${data.model_name}`,
    ]
      .filter(Boolean)
      .join(' ');
  if (name === 'edit_video') return 'Make captions for the video edit';
  if (name === 'update_node') return 'Clean up the recording’s voice';
  if (name === 'turn_into_skill') return 'Write a skill from the flow';
  return name.replace(/_/g, ' ');
}

/** Tool `name`'s arguments `a` kept to this canvas's workspace, and
    only its canvases and files; a ToolError for anything else. */
export async function inWorkspace(ctx, name, a) {
  const tool = BY_NAME.get(name);
  const props = tool?.inputSchema?.properties || {};
  const out = { ...a };
  if ('workspace_id' in props) out.workspace_id = ctx.workspaceId;
  if (out.canvas_id) {
    const c = uuid(out.canvas_id)
      ? take(
          await ctx.admin
            .from('canvases')
            .select('workspace_id')
            .eq('id', out.canvas_id)
            .maybeSingle(),
        )
      : null;
    if (!c || c.workspace_id !== ctx.workspaceId)
      throw new ToolError('That canvas isn’t in this workspace.');
  }
  if (out.asset_id && 'asset_id' in props) {
    const f = uuid(out.asset_id)
      ? take(
          await ctx.admin
            .from('assets')
            .select('workspace_id')
            .eq('id', out.asset_id)
            .maybeSingle(),
        )
      : null;
    if (!f || f.workspace_id !== ctx.workspaceId)
      throw new ToolError('That file isn’t in this workspace’s library.');
  }
  return out;
}

/** Runs tool use `u` (oneTool), and notes on `turn.did`, when the turn
    keeps one, what it was and how it went: its words, the node and canvas
    it was on, whether it was held for an OK, started within the asker's
    auto budget or failed, and the nodes it made and changed, as the
    canvases' writes say (turn.rec, server/turnUndo.js), for its Undo. */
export async function runTool(ctx, turn, u) {
  // (The loop takes it itself: agentTurn.js toolTurn.)
  if (u.name === DONE_TOOL.name) return { content: 'Write your reply now.' };
  // Its plan's checklist: kept and shown, not a step of the work.
  if (u.name === TODO_TOOL.name) {
    const todo = todoOf(u.input);
    if (!todo)
      return { content: 'items: a list of { text, state }.', is_error: true };
    turn.todo = todo;
    turn.onTodo?.(todo);
    return {
      content: `Shown: ${todo.filter((x) => x.state === 'done').length} of ${todo.length} done.`,
    };
  }
  turn.seen = null;
  const held = turn.held.length;
  const auto = turn.auto.length;
  const mark = turn.rec?.mark();
  ctx.reads?.wrote(u.input);
  const r = await oneTool(ctx, turn, u);
  ctx.reads?.see(r?.content);
  if (turn.did) {
    const data = turn.seen || {};
    const on = {
      node: data.node_id || u.input?.node_id,
      canvas: data.canvas_id || u.input?.canvas_id,
    };
    const started = turn.auto.length > auto;
    const wrote = turn.rec ? turn.rec.step(mark) : { made: [], changed: [] };
    turn.did.push({
      tool: u.name,
      // (A paid run priced and started at once was started, not priced.)
      what: clip(
        stepWords(u.name, u.input || {}).replace(
          /^Pricing (an? )/,
          started ? 'Starting $1' : 'Pricing $1',
        ),
        80,
      ),
      ...(uuid(on.node) ? { node: on.node } : {}),
      ...(uuid(on.canvas) ? { canvas: on.canvas } : {}),
      ...(wrote.made.length ? { made: wrote.made } : {}),
      ...(wrote.changed.length ? { changed: wrote.changed } : {}),
      ...(turn.held.length > held
        ? { held: true }
        : started
          ? { auto: true }
          : r?.is_error
            ? { failed: true }
            : {}),
    });
  }
  return r;
}

/** Runs tool use `u` as the asker, or keeps it for their OK: a tool_result
    for Claude, with what was held and made noted on `turn`. */
async function oneTool(ctx, turn, u) {
  const tool = BY_NAME.get(u.name);
  if (!tool)
    return { content: `There's no tool ${u.name} here.`, is_error: true };
  // A link people gave, read whole (agentReads.js keeps to those).
  if (u.name === 'read_url') {
    turn.step('Reading the link');
    return ctx.reads.run(u);
  }
  // Skills found on GitHub and installed (agentReads.js), as the asker.
  if (SKILL_TOOL_NAMES.has(u.name)) {
    turn.step(stepWords(u.name, u.input || {}));
    return ctx.reads.run(u);
  }
  let args;
  let ask;
  try {
    args = await inWorkspace(ctx, u.name, checkArgs(tool.inputSchema, u.input));
    ask = ASK_FIRST[u.name]?.(args, ctx);
  } catch (e) {
    return { content: e.message, is_error: true };
  }
  if (ask) {
    turn.held.push({
      id: u.id,
      tool: u.name,
      args,
      what: ask,
      price: 0,
      icon: ICONS[u.name] || 'check',
    });
    turn.step(`Waiting for the OK to ${ask.toLowerCase()}`);
    // Free, so its card's button says Do it (Run is for what's priced).
    return {
      content: `Held for ${turn.asker.name}'s OK: “${ask}” runs when they press Do it under your reply. Tell them it's waiting; don't call it again.`,
    };
  }
  turn.step(stepWords(u.name, args));
  try {
    const r = await tool.run(
      ctx,
      PAID.has(u.name) ? { ...args, max_cents: 0 } : args,
      {},
    );
    const data = r?.data || {};
    turn.seen = data;
    const text = (r?.content || [])
      .filter((c) => c.type === 'text')
      .map((c) => c.text)
      .join('\n');
    if (PAID.has(u.name)) {
      const price = Number(data.cents) || 0;
      const waits =
        data.status === 'needs_approval' ||
        /nothing ran|nothing made|once the user agrees|over max_cents/i.test(
          text,
        );
      if (waits && price > 0) {
        // Run as it was priced: the node that waits for it, or the same call.
        const again =
          (u.name === 'generate' || u.name === 'edit_image') && data.node_id
            ? {
                tool: 'generate',
                args: {
                  canvas_id: data.canvas_id,
                  node_id: data.node_id,
                  max_cents: price,
                },
              }
            : { tool: u.name, args: { ...args, max_cents: price } };
        const what = heldWords(u.name, args, data);
        const canvas = data.canvas_id || args.canvas_id || null;
        const node = data.node_id || null;
        // On auto for them (approvals.js): it starts, within the cap a run
        // and what the task has left. Nothing here reaches outside: only
        // what a tool prices comes this way, never what ASK_FIRST holds.
        const say = decide(
          { mode: turn.cap ? 'chat' : 'ask', cap: turn.cap || undefined },
          price,
          turn.left(),
        );
        if (say.auto) {
          const go = BY_NAME.get(again.tool);
          const made = await go.run(
            ctx,
            await inWorkspace(
              ctx,
              again.tool,
              checkArgs(go.inputSchema, again.args),
            ),
            {},
          );
          turn.ran += price;
          turn.auto.push({ id: u.id, what, price, canvas, node });
          if (made?.data?.job_id)
            turn.started.push({
              job_id: made.data.job_id,
              canvas_id: made.data.canvas_id || canvas,
              node: made.data.node_id || node,
              what: clip(made.data.node_name || what, 200),
            });
          if (canvas) turn.touched.add(canvas);
          const started = (made?.content || [])
            .filter((c) => c.type === 'text')
            .map((c) => c.text)
            .join('\n');
          return {
            content: `${started}\n\n(Started, up to ${money(price)}, within ${turn.asker.name}'s auto budget. Fil posts its result in this chat as soon as it's done, so don't wait for it, and don't call it again.)`,
          };
        }
        const why = say.why === 'cap' || say.why === 'budget' ? say.why : null;
        turn.held.push({
          id: u.id,
          ...again,
          what,
          price,
          canvas,
          node,
          ...(why ? { why } : {}),
        });
        return {
          content: `${text}\n\n(Fil keeps this for ${turn.asker.name}: it runs, up to ${money(price)}, when they press Run under your reply${why === 'cap' ? `, as it's more than the ${money(turn.cap)} a run their auto budget starts` : why === 'budget' ? ", as it's more than this task has left" : ''}. Don't call it again.)`,
        };
      }
    }
    if (data.canvas_id || args.canvas_id)
      turn.touched.add(data.canvas_id || args.canvas_id);
    return { content: resultContent(r) };
  } catch (e) {
    return {
      content: e?.toolError
        ? e.message
        : 'That didn’t work: ' + clip(e?.message || 'an error', 300),
      is_error: true,
    };
  }
}

/** What Claude is doing, for its message while it works. */
export function stepWords(name, a) {
  const words = {
    get_canvas: 'Reading the canvas',
    find_skill: `Looking on GitHub for “${clip(a.query || '', 40)}”`,
    install_skill: `Installing ${clip(String(a.from || 'the skill').replace(/^https?:\/\/(www\.)?/, ''), 50)}`,
    remember: a.replace ? 'Changing a note' : 'Noting it',
    forget: 'Forgetting a note',
    search_past_chats: 'Looking through your earlier chats',
    read_skill: `Reading the ${clip(a.name || '', 40)} skill`,
    add_prompt: 'Adding a prompt',
    add_document: `Writing${a.name ? ` “${clip(a.name, 40)}”` : ' a document'}`,
    add_node: 'Adding a node',
    add_nodes: 'Adding nodes',
    connect: 'Linking nodes',
    arrange: 'Organizing the canvas',
    add_section: 'Adding a section',
    add_canvas_page: a.copy_of ? 'Duplicating a page' : 'Adding a page',
    update_canvas_page: a.remove ? 'Deleting a page' : 'Changing a page',
    update_node: 'Changing a node',
    generate: 'Pricing a run',
    edit_image: 'Pricing an edit',
    outpaint_image: 'Pricing an outpaint',
    crop_image: 'Cropping a picture',
    relight_image: 'Pricing a relight',
    make_final: 'Pricing a final',
    angle_image: 'Pricing a new angle',
    edit_image_text: 'Reading a picture’s words',
    check_node: 'Checking how it went',
    look: 'Looking at it',
    write_file: 'Writing a file',
    make_video: 'Making a video edit',
    edit_video: 'Editing the video',
    read_url: 'Reading the link',
    get_site: 'Reading the site',
    read_file: 'Reading a file',
    get_video: 'Reading the video edit',
    get_drawing: 'Looking at the drawing',
    list_models: 'Looking through the models',
    set_data: 'Changing the site’s content',
    set_variables: 'Changing the design system',
    set_component: 'Changing a component',
    set_module: 'Changing a module',
    add_page: 'Adding a page',
    remove_node: 'Removing a node',
    set_site: 'Changing the page’s settings',
  };
  return words[name] || 'Working';
}

/** Runs what the person OK'd under a reply: a note of how each went,
    for Claude, and the runs that started. */
export async function runHeld(ctx, held) {
  const lines = [];
  const jobs = [];
  const started = [];
  for (const h of held) {
    const tool = BY_NAME.get(h.tool);
    try {
      const r = await tool.run(
        ctx,
        await inWorkspace(ctx, h.tool, checkArgs(tool.inputSchema, h.args)),
        { held: true },
      );
      const text = (r?.content || [])
        .filter((c) => c.type === 'text')
        .map((c) => c.text)
        .join('\n');
      if (r?.data?.job_id) {
        jobs.push(r.data.job_id);
        started.push({
          job_id: r.data.job_id,
          canvas_id: r.data.canvas_id || h.canvas || null,
          node: r.data.node_id || h.node || null,
          what: clip(r.data.node_name || h.what, 200),
        });
      }
      lines.push(`- ${h.what}: ${clip(text, 1500)}`);
    } catch (e) {
      lines.push(
        `- ${h.what}: didn’t run (${clip(e?.message || 'an error', 300)}).`,
      );
    }
  }
  return { lines, jobs, started };
}
