/* When Fil's agents ask before they act, and how long a yes holds. Every
   action is in one of four tiers (`tierOf`):
   - 'free': free and undoable (adding and changing nodes, organizing,
     renaming, video edits, moving to the Trash): never asked, done with
     Undo.
   - 'paid': it costs money at a provider (a generation, a paid reply):
     asked the first time in a chat. A yes with "Don't ask again in this
     chat" holds for that chat, for runs up to `cap` cents each, within what
     the task they're for has left (chatTask.js: a message and the steps the
     chat takes on its own after it, `task` cents and `steps` steps at
     most); one past either asks again. "Auto in every chat" says the same
     for every chat (user_metadata.fil_approvals).
   - 'outward': it can't be taken back (deleting forever) or changes what
     every agent does (installing a skill): asked every time, never
     remembered.
   - 'never': passwords, card numbers, one-time codes, CAPTCHAs: Fil's
     agents leave these to the person.
   A chat's yes is kept in this browser, for one chat; Settings keeps the
   rest (`accountApprovals`). The same holds outside the chat: the Design
   and React agents (a page's thread is its chat, `designChat`) and the 3D
   and video agents' cards (their canvas chats), each through
   `startsUnasked`. */

import { boundedCall } from './macBilling.js';
import { money } from '../data/money.js';
import { LOOP_RUN_MOST } from '../data/agentLoop.js';

const KEY = 'fil.approvals';
// What a run may cost and still start without asking, in cents.
export const CAPS = [50, 100, 250];
export const CAP = 100;
// What a task (chatTask.js) may spend in all, and how many steps it takes.
export const TASK_BUDGETS = [100, 300, 1000];
export const TASK_BUDGET = 300;
export const TASK_STEPS = [5, 10, 25];
export const TASK_STEP_MAX = 10;
// Chats kept, newest first.
const KEEP = 200;
// How long a reply started here counts as started (other tabs skip it).
const STARTED_FOR = 30 * 60 * 1000;

const capOf = (v) => (CAPS.includes(v) ? v : null);
const taskOf = (v) => (TASK_BUDGETS.includes(v) ? v : null);
const stepsOf = (v) => (TASK_STEPS.includes(v) ? v : null);

/** What approval says for one run costing at most `price` cents, given a
    chat's state ({ mode, cap }) and what its task has left (`left`):
    { auto: true } to start it without asking, or { auto: false, why } with
    why 'ask' (it asks first), 'price' (no price to go by), 'cap' (it costs
    more than a run may) or 'budget' (more than the task has left). Only
    paid runs come here: other tiers never ask, or always do. */
export function decide(
  { mode = 'ask', cap = CAP } = {},
  price,
  left = Infinity,
) {
  if (mode === 'ask') return { auto: false, why: 'ask' };
  if (!(Number.isFinite(price) && price > 0))
    return { auto: false, why: 'price' };
  if (price > cap) return { auto: false, why: 'cap' };
  if (price > left) return { auto: false, why: 'budget' };
  return { auto: true };
}

/** Whether task `task` (chatTask.js) is a loop going on (src/data/
    agentLoop.js). */
export const inLoop = (task) =>
  !!task?.loop && ['running', 'waiting'].includes(task.state);
/** Where paid runs stand `a` (approvalOf) in a loop going on (`loop`,
    inLoop): its budget is the person's OK to spend it, so a run starts
    unasked while it fits what the loop has left (and LOOP_RUN_MOST);
    otherwise `a` as it is. */
export function loopApproval(a, loop) {
  if (!loop) return a;
  return {
    ...a,
    mode: a.mode === 'ask' ? 'chat' : a.mode,
    cap: Math.max(a.cap || 0, LOOP_RUN_MOST),
  };
}

/** Whether an agent's question starts without asking: a paid run of at
    most `q.maximum` cents that `decide` lets start, given where paid
    runs stand where it's asked (`a`, approvalOf) and what its task has
    left. A site's changes
    (`q.site`) and deleting a page (`q.remove`) aren't paid runs: they
    ask. */
export function startsUnasked(q, a, left = Infinity) {
  if (!q || q.site || q.remove) return false;
  return decide(a, q.maximum, left).auto;
}
// Where an agent outside the chat keeps its yes: a Design or React page's
// thread. (The 3D, Slides and video agents' threads
// are canvas chats, with their own ids.)
export const designChat = (thread) => `design:${thread || ''}`;

/* ---------- kept ---------- */

const told = new Set();
// Where storage can't be used (a private window): for this visit.
let memory = { chats: {}, account: {}, started: {} };
function load() {
  let raw;
  try {
    raw = globalThis.localStorage?.getItem(KEY);
  } catch {
    return memory;
  }
  if (raw === undefined) return memory;
  try {
    const v = JSON.parse(raw || 'null');
    if (v && typeof v === 'object')
      return {
        chats: v.chats || {},
        account: v.account || {},
        started: v.started || {},
      };
  } catch {
    /* unreadable: start over */
  }
  // Storage works and has nothing (cleared): nothing, not this visit's copy.
  return { chats: {}, account: {}, started: {} };
}
function save(v) {
  const chats = Object.entries(v.chats)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
    .slice(0, KEEP);
  const now = Date.now();
  const started = Object.fromEntries(
    Object.entries(v.started).filter(([, at]) => now - at < STARTED_FOR),
  );
  memory = { chats: Object.fromEntries(chats), account: v.account, started };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* private window */
  }
  for (const f of told) f();
}
const chatKey = (user, chatId) => `${user?.id || ''}:${chatId || ''}`;

const wordOf = (v) => ({
  auto: v?.auto === true,
  cap: capOf(v?.cap) || CAP,
  task: taskOf(v?.task) || TASK_BUDGET,
  steps: stepsOf(v?.steps) || TASK_STEP_MAX,
  help: v?.help !== false,
  at: Number(v?.at) || 0,
});
/** The account's word ({ auto, cap, task, steps, help, at }): auto in every
    chat, the most a run holds without asking, what a task may spend and
    how many steps it takes, and whether Claude helps unasked (names a new
    canvas, suggests a node as you write); the newer of what was last set here and
    what's saved (user_metadata.fil_approvals, which an open page may not
    have reloaded yet). */
export function accountApprovals(user) {
  const here = load().account[user?.id || ''];
  const v = user?.user_metadata?.fil_approvals;
  const there = v && typeof v === 'object' ? wordOf(v) : null;
  const newest =
    here && (!there || (Number(here.at) || 0) >= there.at)
      ? wordOf(here)
      : there;
  return newest || wordOf(null);
}

/** Where paid runs stand in chat `chatId` for `user`: { mode: 'ask' |
    'chat' (auto in this chat) | 'all' (auto in every chat), cap, task,
    steps }. */
export function approvalOf(user, chatId) {
  const c = load().chats[chatKey(user, chatId)] || {};
  const account = accountApprovals(user);
  const mode = c.on ? 'chat' : account.auto ? 'all' : 'ask';
  const cap = (mode === 'all' ? account.cap : capOf(c.cap)) || account.cap;
  return { mode, cap, task: account.task, steps: account.steps };
}

// The account's word, kept here and on the account through `db` (the
// database client), if it changed.
function keepAccount(v, user, word, db) {
  const was = accountApprovals(user);
  const changed = ['auto', 'cap', 'task', 'steps', 'help'].some(
    (k) => word[k] !== was[k],
  );
  const kept = { ...word, at: Date.now() };
  if (user?.id && changed) v.account[user.id] = kept;
  save(v);
  if (!changed || !db?.auth?.updateUser) return Promise.resolve();
  return Promise.resolve()
    .then(() => db.auth.updateUser({ data: { fil_approvals: kept } }))
    .then((r) => {
      if (r?.error) throw r.error;
    });
}

/** Sets how paid runs go in chat `chatId`: `mode` 'ask' (asks first,
    here and, if it was on, in every chat), 'chat' (auto in this chat) or
    'all' (auto in every chat, kept through `db`, the database client); `cap`,
    the most a run holds without asking; `task` and `steps`, a task's limits, on
    the account. Resolves once the account has it. */
export function setApproval(
  user,
  chatId,
  { mode, cap, task, steps } = {},
  db = null,
) {
  const v = load();
  const key = chatKey(user, chatId);
  const was = approvalOf(user, chatId);
  const account = accountApprovals(user);
  const c = { ...(v.chats[key] || {}), at: Date.now() };
  const next = capOf(cap) || was.cap;
  if (mode) c.on = mode === 'chat';
  if (mode !== 'all') c.cap = next;
  v.chats[key] = c;
  return keepAccount(
    v,
    user,
    {
      auto: mode ? mode === 'all' : account.auto,
      cap: mode === 'all' || (!mode && was.mode === 'all') ? next : account.cap,
      task: taskOf(task) || account.task,
      steps: stepsOf(steps) || account.steps,
      help: account.help,
    },
    db,
  );
}

/** Sets the account's word (Settings): any of `auto` (every chat), `cap`,
    `task`, `steps` and `help`. */
export function setAccountApprovals(user, patch = {}, db = null) {
  const was = accountApprovals(user);
  return keepAccount(
    load(),
    user,
    {
      auto: typeof patch.auto === 'boolean' ? patch.auto : was.auto,
      cap: capOf(patch.cap) || was.cap,
      task: taskOf(patch.task) || was.task,
      steps: stepsOf(patch.steps) || was.steps,
      help: typeof patch.help === 'boolean' ? patch.help : was.help,
    },
    db,
  );
}

/** Marks reply `id`'s card as started from this browser, true the first
    time: another tab showing the same reply leaves it (the server starts
    a reply's run once anyway). */
export function startOnce(id) {
  const v = load();
  const at = v.started[id];
  if (at && Date.now() - at < STARTED_FOR) return false;
  v.started[id] = Date.now();
  save(v);
  return true;
}

/** Calls `f` when approvals change, here or in another tab. */
export function onApprovals(f) {
  told.add(f);
  const other = (e) => e.key === KEY && f();
  globalThis.addEventListener?.('storage', other);
  return () => {
    told.delete(f);
    globalThis.removeEventListener?.('storage', other);
  };
}

/** The chip's words for a chat's state. */
export const approvalLabel = (a) => (a.mode === 'ask' ? 'Ask first' : 'Auto');
/** Why a card still asks under auto, in a few words, or ''. `left`: what
    its task has left. */
export function askingWhy(a, why, left = 0) {
  if (why === 'cap') return `Asks above ${money(a.cap)} a run`;
  if (why === 'budget')
    return `This task has ${money(Math.max(0, Math.floor(left)))} left`;
  return '';
}

// The Mac subscription sidebar performs one Fil operation per user message.
// Keep this allowlist limited to reversible trash and tools whose server
// rejects a price above the supplied maximum. No inferred or open budget.
export function macAutomatic(name, args, canvas, prefs, trash) {
  if (!canvas || args?.canvas_id !== canvas) return false;
  if (name === 'remove_node') {
    return (
      trash === true &&
      typeof args.node_id === 'string' &&
      !!args.node_id.trim() &&
      Object.keys(args).every((k) => ['canvas_id', 'node_id'].includes(k))
    );
  }
  if (name === 'update_canvas_page') {
    return (
      trash === true &&
      args.remove === true &&
      typeof args.page === 'string' &&
      !!args.page.trim() &&
      Number.isSafeInteger(args.nodes_to_trash) &&
      args.nodes_to_trash >= 0 &&
      Object.keys(args).every((k) =>
        ['canvas_id', 'page', 'remove', 'nodes_to_trash'].includes(k),
      )
    );
  }
  return (
    prefs?.mode === 'api' &&
    boundedCall(name, args) &&
    prefs?.auto === true &&
    CAPS.includes(prefs.cap) &&
    TASK_BUDGETS.includes(prefs.task) &&
    Number.isSafeInteger(args.max_cents) &&
    decide({ mode: 'all', cap: prefs.cap }, args.max_cents, prefs.task).auto
  );
}
