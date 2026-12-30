import {
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api } from './supabase.js';
import { Icon, Avatar, peerColor, ago, useUI, lazyPart } from './ui.jsx';
import { Markdown } from './markdown.jsx';
import {
  PlanBody,
  ReviewCard,
  NICON,
  NCOL,
  galleryOfNode,
  pendingTiles,
} from './canvasNodes.jsx';
import {
  Media,
  GenField,
  Elapsed,
  ratioOf,
  shapeOf,
  ACTIVE,
  fmtCost,
} from './media.jsx';
import { useChats, useMessages, useRuns, replying } from './chats.js';
import { newAnswers } from './chatAnswers.js';
import { LOGO } from '../data/icons.js';
import { BIG_MODEL } from '../../server/models.js';
import { isPageAsset } from './pageThumbs.js';
// A reply's capture of the screen, loaded with the first.
const CaptureCard = lazyPart(() => import('./CaptureCard.jsx'));
import { hereZone } from '../data/zones.js';
import { ActionCards, Choices, actKey } from './ChatActions.jsx';
import { useAgentQueue, enterAction, STEER_KEY } from './agentQueue.js';
import { readySheets, videoOf } from './videoSheets.js';
import { QueuedList } from './AgentQueue.jsx';
import AgentTrail, { AgentTodo } from './AgentTrail.jsx';
import { AgentCard } from './AgentWork.jsx';
import {
  CLAUDES,
  EFFORTS,
  effortOf,
  effortWord,
  keepPick,
} from './claudePicks.js';
import { slashGroups } from './slashCommands.js';
import {
  EffortBars,
  effortRows,
  plusItems,
  plusPick,
} from './composerBits.jsx';
import { mentionAt } from './mentions.js';
import { MentionMenu } from './MentionMenu.jsx';
import { useSkills, loadSkills } from './skills.js';
import { askAway, putAskAway } from './chatQuestions.js';
import { mayUndoTurn } from '../data/turnUndo.js';
import {
  approvalOf,
  decide,
  inLoop,
  loopApproval,
  startOnce,
} from './approvals.js';
import {
  useApproval,
  ApprovalChip,
  RememberBox,
  AutoTag,
  allowChat,
} from './Approvals.jsx';
import ChatQuestions from './ChatQuestions.jsx';
import {
  CARRY,
  GOING,
  START_GRACE,
  caughtUp,
  continues,
  keepTask,
  leftLong,
  newTask,
  nextMove,
  resumed,
  serverCarries,
  taskOf,
} from './chatTask.js';
import TaskBar from './ChatTask.jsx';
import { agentModel, agentModelMenu, agentModelName } from './agentModels.js';
import { needsKey } from '../data/providerKeys.js';

/* A canvas's chats (server/chat.js), in the canvas's left panel (layout
   'panel') or docked beside it as the big chat (layout 'docked'). People
   write; Claude answers with the canvas in view. When Claude proposes
   something to make, the reply shows Auto's confirmation (PlanBody): Add to
   canvas places a Prompt node holding the request and the planned nodes,
   wired as Auto wires them, and Generate also runs them. What a message
   made then shows under it, live from the canvas, with how long its runs
   took and what they cost. Messages take the column's full width; a
   person's words sit in a bubble on the right, under their avatar.

   Everything said here is on the canvas too (server/chat.js): a message is
   a Prompt node, and an answer the Markdown Code node it feeds, which the
   canvas brings into view as it arrives. Replies are billed to
   your Anthropic account (a few cents, at most chatToolCost); the nodes
   Claude names link to them, each with its picture. Everything that touches the canvas goes through
   `bridge.current` (WorkspaceCanvas.jsx). */

const MAX_TEXT = 4000;
const MAX_UPLOADS = 8;
const MAX_MENTIONS = 8;
const GENS = ['image', 'video', '3d', 'code', 'audio'];
const UPLOADS =
  'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,.html,.htm';
// What a new chat suggests asking.
const STARTERS = [
  'What’s on this canvas so far?',
  'Plan a set of launch visuals for this',
  'Make three more takes on the latest image',
];

/** Plan `plan` with node `j` of option `k` changed by `patch`, as the
    canvas keeps a model or shape picked in its plan. */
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

/** The nodes message `m` made: a confirmed plan's Prompt node and the
    generation nodes it feeds, or the nodes a message was made for. null when it
    made nothing; `gone` when what it made has left the canvas. */
function madeBy(m, byId, edges) {
  if (m.made?.prompt) {
    const prompt = byId.get(m.made.prompt);
    if (!prompt) return { gone: true, nodes: [] };
    const nodes = edges
      .filter((e) => e.from === prompt.id)
      .map((e) => byId.get(e.to))
      .filter(
        (n) =>
          n &&
          GENS.includes(n.kind) &&
          // A plan made on the canvas: the nodes it placed, not others the
          // prompt fed already.
          (m.plan?.from !== 'canvas' || n.c.planFrom === prompt.id),
      );
    return { prompt, nodes };
  }
  if (m.made?.nodes?.length) {
    const nodes = m.made.nodes.map((id) => byId.get(id)).filter(Boolean);
    return nodes.length ? { nodes } : { gone: true, nodes: [] };
  }
  return null;
}

/** Node content `c`'s runs, oldest first (as WorkspaceCanvas.jsx keeps them). */
const jobsOf = (c) => c.jobs || (c.jobId ? [c.jobId] : []);
/** How long runs `ids` took and what they cost, in cents, once none is
    running: the time spent generating, counting runs that overlap once,
    and every run's cost (a failed run's is 0). `runOf`
    reads a run by id; `ends` is when each run's first file was saved.
    null before any run finished. */
function costOfRuns(ids, runOf, ends) {
  const runs = ids.map(runOf).filter(Boolean);
  if (!runs.length || runs.some((j) => ACTIVE.includes(j.status))) return null;
  const spans = runs
    .filter((j) => j.status === 'completed')
    .map((j) => [
      Date.parse(j.created_at),
      Date.parse(ends.get(j.id) || j.updated_at),
    ])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  if (!spans.length) return null;
  let ms = 0,
    [from, to] = spans[0];
  for (const [a, b] of spans.slice(1)) {
    if (a > to) {
      ms += to - from;
      from = a;
    }
    to = Math.max(to, b);
  }
  ms += to - from;
  return {
    secs: ms / 1000,
    credits: runs.reduce((t, j) => t + (j.credits || 0), 0),
  };
}
/** 6.8 → "6.8 s", 42 → "42 s", 72 → "1 m 12 s", as the prototype writes
    a run's time. */
function runTime(secs) {
  if (secs < 9.95) return secs.toFixed(1) + ' s';
  const s = Math.round(secs);
  if (s < 60) return `${s} s`;
  return `${Math.floor(s / 60)} m` + (s % 60 ? ` ${s % 60} s` : '');
}
/** Under what a message made: how long it took and what it cost. */
function Spent({ cost }) {
  return (
    <p className="lv-chat-spent">
      <span data-tip="Time spent generating">
        <Icon name="clock" />
        {runTime(cost.secs)}
      </span>
      <span data-tip="Cost">{fmtCost(cost.credits)}</span>
    </p>
  );
}

/** Claude's mark, beside its replies. */
function ClaudeMark() {
  return (
    <span className="avatar lv-av lv-chat-mark" aria-hidden="true">
      <svg className="i" viewBox="0 0 24 24" fill="currentColor">
        <path d={LOGO.claude} />
      </svg>
    </span>
  );
}
// The chat's own Claude models (server/chat.js CHAT_MODELS, claudePicks.js),
// Sonnet 5.6 first.
const MODELS = CLAUDES;
const MODEL_KEY = 'fil.chat.model';
const readModel = () => {
  try {
    return localStorage.getItem(MODEL_KEY) || MODELS[0][0];
  } catch {
    return MODELS[0][0];
  }
};
/** A node's newest file, or a library node's. */
const fileOf = (n, i = {}) =>
  GENS.includes(n.kind) ? galleryOfNode(n, i)[0] : i.asset;
/** How node `n` shows as a thumbnail: 'still' (an image, a page's or a
    model's picture, a clip's first frame), 'live' (a model with no still
    yet, as a Library tile shows it), or null for its icon (words, data,
    sound, a page not yet drawn, nothing made yet). A large model without its lighter version
    only loads in the full view. */
function picKind(n, i) {
  const a = fileOf(n, i);
  if (!a) return null;
  if (a.kind === 'image') return a.thumb || a.url ? 'still' : null;
  if (!a.url) return a.kind === '3d' && a.thumb ? 'still' : null;
  if (a.kind === 'video' || (a.kind === '3d' && a.thumb)) return 'still';
  // A page; words and a site's data show their icon.
  // A page's picture (pageThumbs.js); words and a site's data show their
  // icon, and so does a page until its picture is drawn.
  if (a.kind === 'code') return a.thumb && isPageAsset(a) ? 'still' : null;
  if (a.kind === '3d')
    return a.view || !(a.size_bytes > BIG_MODEL) ? 'live' : null;
  return null;
}
/** Node `n`'s thumbnail (picKind) in a box of class `className`. A live
    one shows while the box is near view: each runs its page or model. A
    model's first view saves its still (media.jsx), drawn large and scaled
    down so it's as sharp as a tile's; after that it's an image. A file
    that won't load (a model that errors, a link that expired) shows the
    node's icon rather than a warning. */
export function NodePic({ n, i, className }) {
  const ref = useRef(null);
  const a = fileOf(n, i);
  const src = a ? a.thumb || a.url : null;
  const [failed, setFailed] = useState(null);
  const kind = failed && failed === src ? null : picKind(n, i);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    // An image's or a model's error doesn't bubble; it's caught on its way.
    const fail = (e) => e.target !== el && setFailed(src);
    el.addEventListener('error', fail, true);
    return () => el.removeEventListener('error', fail, true);
  }, [src]);
  useEffect(() => {
    const el = ref.current;
    if (!el || kind !== 'live') return;
    const io = new IntersectionObserver(
      (es) => setNear(es.some((e) => e.isIntersecting)),
      { root: el.closest('.lv-chat-thread'), rootMargin: PAGE_NEAR },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [kind]);
  return (
    <span ref={ref} className={'lv-npic ' + className} aria-hidden="true" inert>
      {kind === 'still' ? (
        // A video's poster once it's drawn (pageThumbs.js).
        a.kind === 'video' && !a.thumb ? (
          <video src={a.url} muted playsInline preload="metadata" />
        ) : (
          <img src={a.thumb || a.url} alt="" loading="lazy" />
        )
      ) : kind === 'live' && near ? (
        <Media asset={a} fill />
      ) : (
        <Icon name={NICON[n.kind] || 'image'} style={{ color: NCOL[n.kind] }} />
      )}
    </span>
  );
}
/** A node Claude names in a reply, [name](node:<id>): the node with its
    picture, opening it; one since removed reads as its name. The answer's
    node on the canvas shows them the same way (WorkspaceCanvas.jsx). */
export function NodeLink({ n, i, label, onOpen }) {
  if (!n) return <span className="lv-chat-node gone">{label}</span>;
  return (
    <button
      type="button"
      className="lv-chat-node"
      data-tip={`Show ${n.name}`}
      // Inside a node on the canvas, it doesn't move the node.
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(n.id);
      }}
    >
      {picKind(n, i) ? (
        <NodePic n={n} i={i} className="lv-chat-node-pic" />
      ) : (
        <Icon name={NICON[n.kind] || 'image'} style={{ color: NCOL[n.kind] }} />
      )}
      <span className="lv-ellipsis">{label}</span>
    </button>
  );
}
// The most tiles a node shows in the chat: its run's, then its newest
// results.
const SET_MAX = 4;
/** A tile's picture: an image, a model's still, a clip's first frame, or
    what a Code node made as its node shows it (a page scaled to fit, a
    site's data, a skill's file). */
function Pic({ a }) {
  // A page's picture or a video's poster (pageThumbs.js) once it's drawn;
  // the page itself, or the video, before.
  const src =
    a.kind === 'image'
      ? a.thumb || a.url
      : a.kind === '3d' ||
          a.kind === 'video' ||
          (a.kind === 'code' && isPageAsset(a))
        ? a.thumb
        : null;
  if (src) return <img src={src} alt="" loading="lazy" />;
  if (a.kind === 'video' && a.url)
    return <video src={a.url} muted playsInline preload="metadata" />;
  if (a.kind === 'code' && a.url) return <PagePic a={a} />;
  return (
    <Icon name={NICON[a.kind] || 'image'} style={{ color: NCOL[a.kind] }} />
  );
}
// How far beyond the thread's edges a page's tile shows it: each one runs
// its page, and a long chat made many.
const PAGE_NEAR = '600px 0px';
/** A Code node's result, shown while its tile is near view. */
function PagePic({ a }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => setNear(es.some((e) => e.isIntersecting)),
      { root: el.closest('.lv-chat-thread'), rootMargin: PAGE_NEAR },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref} className="lv-chat-page">
      {near ? (
        <Media asset={a} still />
      ) : (
        <Icon name={NICON.code} style={{ color: NCOL.code }} />
      )}
    </span>
  );
}

/** A node a message made, as its node on the canvas shows it: a tile per
    image its run in progress makes, with the node's own generating field
    and status, then its newest results; its name and how it's doing. */
function NodeSet({ n, i = {}, onOpen }) {
  const pend = pendingTiles(n, i);
  const gallery = GENS.includes(n.kind)
    ? galleryOfNode(n, i)
    : i.asset
      ? [i.asset]
      : [];
  const shown = gallery.slice(0, Math.max(0, SET_MAX - pend));
  const more = gallery.length - shown.length;
  const tiles = pend + shown.length;
  const status = i.waiting
    ? `Waits for ${i.waiting} ${i.waiting === 1 ? 'node' : 'nodes'}`
    : i.status === 'failed'
      ? 'Failed'
      : i.review && i.status !== 'gen'
        ? 'Waiting for your answer'
        : i.status === 'idle' && GENS.includes(n.kind) && !gallery.length
          ? 'Not generated yet'
          : gallery.length > 1 && !pend
            ? `${gallery.length} results`
            : null;
  return (
    <div
      className={
        'lv-chat-set' +
        (tiles > 1 ? ' many' : '') +
        (i.status === 'failed' ? ' bad' : '')
      }
      data-node={n.id}
    >
      <button
        type="button"
        className="lv-chat-grid"
        aria-label={`Show ${n.name}`}
        style={{ '--ar': ratioOf(n.kind, i.settings?.ar) }}
        onClick={() => onOpen(n.id)}
      >
        {!tiles && (
          <span
            className="tile lv-chat-pic"
            style={{ aspectRatio: 'var(--ar)' }}
          >
            <Icon
              name={i.status === 'failed' ? 'warn' : NICON[n.kind] || 'image'}
              style={{
                color: i.status === 'failed' ? undefined : NCOL[n.kind],
              }}
            />
          </span>
        )}
        {Array.from({ length: pend }, (_, k) => (
          <span
            key={'pend' + k}
            className="tile gen lv-gen lv-chat-pic"
            style={{ aspectRatio: 'var(--ar)', '--p': 0.15 }}
          >
            <GenField kind={n.kind} since={i.since} offset={k * 3.7} />
            {k === 0 && (
              <span className="gstat">
                <span className="spin" />
                <span className="gs">{i.label}</span>
                <Elapsed since={i.since} />
              </span>
            )}
          </span>
        ))}
        {shown.map((a, k) => (
          <span
            key={a.id}
            className="tile lv-chat-pic"
            style={{ aspectRatio: shapeOf(a) || 'var(--ar)' }}
          >
            <Pic a={a} />
            {more > 0 && k === shown.length - 1 && (
              <span className="lv-chat-more">+{more}</span>
            )}
          </span>
        ))}
      </button>
      <span className="mt">
        <b className="lv-ellipsis">{n.name}</b>
        {status && <small>{status}</small>}
      </span>
    </div>
  );
}

/** Who wrote node `n`'s prompt, when it isn't simply what someone typed. */
const promptBy = (n) =>
  n.c.via
    ? `Written by ${n.c.via}`
    : n.c.planFrom
      ? 'Written by the plan'
      : n.c.decided?.prompt
        ? 'Rewritten by the review'
        : 'covers' in n.c
          ? 'Rewritten by a review'
          : 'Prompt';
/** What was asked, as you wrote it: a message's text, except for a node whose
    prompt a review, a plan or an agent wrote, where it's the words the review
    replaced, when they were kept: the prompt wired in that the rewrite covers,
    then the node's own. null when the originals weren't kept. */
function wordsOf(m, made, history) {
  const n = history && !made?.prompt && made?.nodes?.[0];
  if (!n) return m.text;
  if (n.c.via || n.c.planFrom) return n.c.asked || '';
  if ('covers' in n.c) {
    const own =
      n.c.asked || (m.text.trim() !== (n.c.prompt || '').trim() ? m.text : '');
    return [n.c.covers, own].filter(Boolean).join('\n\n') || null;
  }
  return m.text;
}
/** The work behind what message `m` made, for its Steps: the plan and the
    reviews decided (kept on the nodes as `decided`), then each node's
    prompt where it isn't the message's own words. */
function stepsOf(words, made) {
  if (!made || made.gone) return [];
  const out = [];
  if (made.prompt?.c.decided)
    out.push({ type: 'decision', ...made.prompt.c.decided });
  const many = made.nodes.length > 1;
  for (const n of made.nodes) {
    if (n.c.decided)
      out.push({ type: 'decision', ...n.c.decided, name: many ? n.name : '' });
    const text = (n.c.prompt || '').trim();
    if (text && text !== (words || '').trim())
      out.push({
        type: 'prompt',
        text,
        kind: n.kind,
        name: n.name,
        by: promptBy(n),
      });
  }
  return out;
}

/** One step: a decision (Sonnet 5.6's plan or review: what it said and
    asked, its options, the one picked marked) or a node's prompt. */
function Step({ s }) {
  if (s.type === 'prompt')
    return (
      <div className="lv-chat-step">
        <div className="lv-chat-step-h">
          <Icon
            name={NICON[s.kind] || 'type'}
            style={{ color: NCOL[s.kind] }}
          />
          <b className="lv-ellipsis">{s.name}</b>
          <span>{s.by}</span>
        </div>
        <p className="lv-chat-step-p">{s.text}</p>
      </div>
    );
  const picked = s.options?.[s.picked];
  return (
    <div className="lv-chat-step">
      <div className="lv-chat-step-h">
        <Icon name="spark" />
        <b>{s.by === 'plan' ? 'Plan' : 'Review'}</b>
        <span className="lv-ellipsis">
          Claude Sonnet 5.6{s.name ? ` · ${s.name}` : ''}
        </span>
      </div>
      {s.note && <p>{s.note}</p>}
      {s.question && <p className="lv-chat-step-q">{s.question}</p>}
      {s.options?.length > (s.by === 'plan' ? 1 : 0) && (
        <ol className="lv-chat-step-o">
          {s.options.map((o, k) => (
            <li key={k} data-on={k === s.picked || undefined}>
              <span className="n">
                {k === s.picked ? <Icon name="check" /> : k + 1}
              </span>
              <span>
                <b>{o.label}</b>
                {o.detail && <small>{o.detail}</small>}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="lv-chat-step-pick">
        {s.picked === -1
          ? 'Generated as it was'
          : picked
            ? `Went with ${picked.label}`
            : ''}
      </p>
    </div>
  );
}

/** Something long folded as Codex folds it: a few lines with the rest
    fading out, opened on request. */
function Fold({ children, className = '' }) {
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  const inner = useRef(null);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const box = el.parentElement;
    const check = () => setOver(el.offsetHeight > box.clientHeight + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      className={
        'lv-chat-steps' +
        (open ? ' open' : over ? ' folded' : '') +
        (className ? ' ' + className : '')
      }
    >
      <div className="lv-chat-steps-b">
        <div ref={inner}>{children}</div>
      </div>
      {(over || open) && (
        <button
          type="button"
          className="lv-chat-steps-x"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Show less' : 'Show more'}
          <Icon name="chev-d" className="i chev" />
        </button>
      )}
    </div>
  );
}
/** The work behind a message, folded. */
function Steps({ steps }) {
  if (!steps.length) return null;
  return (
    <Fold>
      {steps.map((s, k) => (
        <Step key={k} s={s} />
      ))}
    </Fold>
  );
}

/** What message `m` made, live from the canvas: the work behind it, a
    review waiting on one of its nodes (the node's own, answered here or
    on the canvas), the nodes, and what their runs took and cost. */
function Made({ made, words, view, info, act, editable }) {
  const asking = made.nodes.filter((n) => {
    const i = info.get(n.id);
    return i?.review && i.status !== 'gen';
  });
  const cost = view.cost(made);
  return (
    <>
      <Steps steps={stepsOf(words, made)} />
      {asking.map((n) => {
        const i = info.get(n.id);
        return (
          <div key={n.id} className="lv-chat-review">
            <ReviewCard
              key={i.review.key}
              n={n}
              info={i}
              act={act}
              editable={editable}
            />
          </div>
        );
      })}
      {made.nodes.length > 0 && (
        <div className="lv-chat-tiles">{made.nodes.map(view.tile)}</div>
      )}
      {cost && <Spent cost={cost} />}
    </>
  );
}

/** A reply's proposal to organize the canvas (server/chat.js
    arrangeOfReply, canvasArrange.js): how many nodes, in which sections,
    and a button to do it; once they're laid out so, it says so. */
function ArrangeCard({ a, byId, editable, bridge }) {
  const count = a.groups.reduce(
    (k, g) => k + g.ids.filter((id) => byId.has(id)).length,
    0,
  );
  if (!count) return null;
  const titles = a.groups
    .filter((g) => g.title && g.ids.some((id) => byId.has(id)))
    .map((g) => g.title);
  const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
  const what = `${many(count, 'node')}${titles.length ? ` in ${many(titles.length, 'section')}` : ''}`;
  // Read off the canvas, so an undo offers it again.
  const done = bridge.current?.arranged?.(a);
  return (
    <div className="lv-chat-folded lv-chat-arrange">
      <Icon name="frame" />
      <span>
        <span className="lv-ellipsis">
          {done
            ? `Organized ${what}`
            : editable
              ? `Organize ${what}`
              : `Proposed: organize ${what}`}
        </span>
        {titles.length > 0 && (
          <small className="lv-ellipsis">{titles.join(' · ')}</small>
        )}
      </span>
      {!done && editable && (
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => bridge.current?.arrange(a)}
        >
          Organize
        </button>
      )}
    </div>
  );
}
/** A reply's video edit to make or change (server/chat.js videoOfReply):
    what it does and a button to do it; once done, a way into the video
    editor. */
function VideoCard({ v, m, byId, editable, bridge }) {
  const [busy, setBusy] = useState(false);
  // Marked on the reply (server/chat.js chatMade), or on the node.
  const made =
    (m.made?.edit && byId.has(m.made.edit) ? m.made.edit : null) ||
    bridge.current?.videoFor?.(m.id);
  const target = v.to ? byId.get(v.to) : null;
  if (v.to && !target && !made) return null;
  const adds = v.ids.filter((id) => byId.has(id));
  const what =
    v.summary ||
    (target
      ? `Changes to “${target.name}”`
      : `A video edit of ${adds.length === 1 ? `“${byId.get(adds[0]).name}”` : `${adds.length} nodes`}`);
  const name = made ? byId.get(made)?.name : null;
  return (
    <div className="lv-chat-folded lv-chat-vis lv-chat-video">
      <Icon name="clapper" />
      <span className="lv-ellipsis" title={what}>
        {made
          ? `Done: ${name ? `“${name}”` : 'the video edit'}${v.export ? `, its ${v.export === 'gif' ? 'GIF' : v.export === 'webm' ? 'WebM' : 'MP4'} on the way` : ''}`
          : editable
            ? what
            : `Proposed: ${what}`}
      </span>
      {made ? (
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => bridge.current?.openVideo(made)}
        >
          Open
        </button>
      ) : (
        editable && (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              const id = bridge.current?.video(v, m.id);
              setBusy(false);
              if (id && !v.export) bridge.current?.openVideo(id);
            }}
          >
            {target ? 'Apply' : 'Make video'}
            {v.export
              ? v.export === 'gif'
                ? ' and export a GIF'
                : v.export === 'webm'
                  ? ' and export a WebM'
                  : ' and export'
              : ''}
          </button>
        )
      )}
    </div>
  );
}
function PlanCard({
  m,
  ask,
  uploads,
  newest,
  editable,
  made,
  bridge,
  view,
  info,
  act,
  user,
  chatId,
  // Just written here, for this person: it may start without asking
  // (approvals.js), within what its task has left (`left`, chatTask.js),
  // which is told whether it was generated (`onGo`).
  fresh = false,
  left = Infinity,
  // In a loop going on, which may spend its budget unasked.
  loop = false,
  onGo,
  // Told the most its plan costs, as its card shows it.
  onPrice,
}) {
  const [plan, setPlan] = useState(m.plan);
  useEffect(() => setPlan(m.plan), [m.plan]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);
  const a = loopApproval(useApproval(user, chatId), loop);
  // Why the card asks, at the price it shows (its note).
  const asking = useRef('ask');
  // Claimed moments ago: the nodes are on their way to the canvas.
  const arriving =
    m.made?.prompt &&
    made?.gone &&
    Date.now() - Date.parse(m.applied_at || 0) < 120000;
  if (made && !made.gone)
    return (
      <div className="lv-chat-made">
        {made.prompt && (
          <button
            type="button"
            className="lv-chat-from"
            onClick={() => view(made.prompt.id)}
          >
            <Icon name="canvas" />
            On the canvas from <b>{made.prompt.name}</b>
          </button>
        )}
        {m.made?.auto && <AutoTag />}
        <Made
          made={made}
          words={m.text}
          view={view}
          info={info}
          act={act}
          editable={editable}
        />
      </div>
    );
  const label = plan.options[0]?.label;
  // Planned on the canvas and closed there: kept to read here, and made
  // from its Prompt node.
  if (plan.from === 'canvas')
    return (
      <div className="lv-chat-canvasplan">
        <div className="lv-chat-folded">
          <Icon name="spark" />
          <span className="lv-ellipsis">
            Planned {label}
            {plan.options.length > 1
              ? ` (or ${plan.options.length - 1} more)`
              : ''}
            {made?.gone ? ' · removed from the canvas' : ' · not made'}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-plain"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Hide' : 'Show'}
          </button>
        </div>
        {open && (
          <div className="lv-chat-steps open">
            <div className="lv-chat-steps-b">
              <div className="lv-chat-step">
                {plan.context && <p>{plan.context}</p>}
                <ol className="lv-chat-step-o">
                  {plan.options.map((o, k) => (
                    <li key={k}>
                      <span className="n">{k + 1}</span>
                      <span>
                        <b>{o.label}</b>
                        <small>
                          {o.nodes.map((pn) => pn.name).join(' · ')}
                        </small>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  if (arriving || busy)
    return (
      <p className="lv-chat-note">
        <span className="spin" />
        Adding to the canvas…
      </p>
    );
  if (!editable || (!newest && !open))
    return (
      <div className="lv-chat-folded">
        <Icon name="spark" />
        <span className="lv-ellipsis">
          Proposed {label}
          {plan.options.length > 1
            ? ` (or ${plan.options.length - 1} more)`
            : ''}
          {made?.gone ? ' · removed from the canvas' : ' · not made'}
        </span>
        {editable && (
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={() => setOpen(true)}
          >
            {made?.gone ? 'Make again' : 'Show'}
          </button>
        )}
      </div>
    );
  return (
    <div className="lv-plan lv-chat-plan">
      <PlanBody
        plan={[]}
        rowsFor={(refs) => bridge.current.rowsFor(m, [], uploads, refs)}
        recent={bridge.current.recent}
        onUpload={bridge.current.uploadOne}
        blockedBy={bridge.current.blocked}
        capabilities={bridge.current.capabilities}
        addText="Add to canvas"
        busy={busy}
        onEdit={(k, j, patch) => setPlan((p) => planWith(p, k, j, patch))}
        onClose={!newest ? () => setOpen(false) : undefined}
        auto={
          fresh
            ? (total) =>
                decide(a, total, left).auto &&
                !bridge.current.blocked(total) &&
                startOnce(m.id)
            : null
        }
        // Asked again once its task has more to spend (Continue).
        autoKey={`${fresh}:${Math.floor(left)}`}
        note={(total) => {
          onPrice?.(m.id, total);
          const d = decide(a, total, left);
          asking.current = d.why;
          return d.auto ? null : (
            <RememberBox
              a={a}
              why={d.why}
              left={left}
              keep={remember}
              setKeep={setRemember}
            />
          );
        }}
        onConfirm={async (choice, keep, go, refs, auto = false) => {
          if (go && !auto && remember && asking.current === 'ask')
            allowChat(user, chatId);
          // Its task waits on what Generate starts, not on Add to canvas.
          onGo?.(m.id, go);
          setBusy(true);
          try {
            await bridge.current.apply(
              m,
              [],
              uploads,
              choice,
              keep,
              go,
              refs,
              ask,
              auto,
            );
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function ChatPanel({
  layout = 'panel',
  canvas,
  workspaceId,
  user,
  nameOf,
  photoOf,
  role,
  editable,
  capabilities,
  nodes,
  byId,
  edges,
  info,
  jobById,
  sels,
  assets,
  chatId,
  setChatId,
  bridge,
  act,
  // Something to ask, put in the box for you to send ({ id, text,
  // mentions }).
  draft = null,
}) {
  const { toast, openMenu, ask } = useUI();
  const { chats, loading: listing, put, drop } = useChats(canvas.id);
  // A new chat has its id before its first message makes it.
  const [fresh, setFresh] = useState(() => crypto.randomUUID());
  const current = chatId || chats[0]?.id || fresh;
  const chat = chats.find((c) => c.id === current) || null;
  const { messages, loading, merge, remove } = useMessages(current);
  const [text, setText] = useState('');
  // The "/" menu being typed at a line's start (slashCommands.js): what's
  // after the "/", where it starts, and the item Enter picks.
  const [slash, setSlash] = useState(null);
  const skillList = useSkills(workspaceId).skills || [];
  // A reply that installed a skill (install_skill, on the server): the
  // workspace's skills read again, so the + menu and "/" list it at once.
  const skillsSeen = useRef(new Set());
  useEffect(() => {
    for (const m of messages) {
      if (m.status !== 'done' || skillsSeen.current.has(m.id)) continue;
      skillsSeen.current.add(m.id);
      if (
        m.plan?.agent?.did?.some((d) => d.tool === 'install_skill' && !d.failed)
      )
        loadSkills(workspaceId);
    }
  }, [messages, workspaceId]);
  // Questions put away (Not now), each brought back from its reply.
  const [, setAway] = useState(0);
  const modelChip = useRef(null);
  const effortChip = useRef(null);
  const plusButton = useRef(null);
  const [uploads, setUploads] = useState([]);
  const [mentions, setMentions] = useState([]);
  const [sending, setSending] = useState(false);
  const [adding, setAdding] = useState(false);
  const [naming, setNaming] = useState(null);
  // Your message being edited to ask again (askAgain): { id, text }.
  const [redo, setRedo] = useState(null);
  const thread = useRef(null),
    field = useRef(null),
    files = useRef(null),
    stick = useRef(true);
  useEffect(() => {
    if (!draft?.id) return;
    setText(draft.text || '');
    setMentions((draft.mentions || []).filter((id) => byId.has(id)));
    requestAnimationFrame(() => {
      const f = field.current;
      if (!f) return;
      f.focus();
      f.setSelectionRange?.(f.value.length, f.value.length);
    });
    // (Once per draft.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id]);
  const waiting = messages.some(replying);
  // Replies seen being written here: one that finishes may start its paid
  // card without asking (approvals.js); the rest were done before this
  // visit, and wait for a click.
  const watched = useRef(new Set());
  for (const m of messages)
    if (m.role === 'assistant' && replying(m)) watched.current.add(m.id);
  const [chosen, setChosen] = useState(readModel);
  const model = agentModel(chosen, MODELS, []);
  const setModel = (v) => {
    setChosen(v);
    try {
      localStorage.setItem(MODEL_KEY, v);
    } catch {
      /* kept for this visit */
    }
  };
  // What picking an item of the "/" menu does (slashCommands.js): a skill
  // or a request's start written in place of the "/", or a new chat, or the
  // model or effort menu.
  /** The "/" before the caret in field `el`, if it starts a line: its
      menu opens, follows, or closes. */
  const lookSlash = (el) => {
    const m = mentionAt(el.value, el.selectionStart);
    const on =
      m?.trigger === '/' &&
      el.selectionStart === el.selectionEnd &&
      /(^|\n)$/.test(el.value.slice(0, m.start));
    setSlash((x) =>
      on
        ? {
            query: m.query,
            start: m.start,
            at: x?.start === m.start ? x.at : 0,
          }
        : null,
    );
  };
  const pickSlash = (it) => {
    if (!it || !slash) return;
    const el = field.current;
    const caret = el?.selectionStart ?? text.length;
    const rest = text.slice(0, slash.start) + text.slice(caret);
    setSlash(null);
    if (it.pick.say) {
      const value =
        text.slice(0, slash.start) + it.pick.say + text.slice(caret);
      setText(value);
      const at = slash.start + it.pick.say.length;
      requestAnimationFrame(() => field.current?.setSelectionRange(at, at));
      return;
    }
    setText(rest);
    if (it.pick.act === 'new') newChat();
    else if (it.pick.act === 'model') modelChip.current?.click();
    // (By the + when a narrow box has no room for the effort's chip.)
    else if (it.pick.act === 'effort')
      effortChip.current?.offsetWidth
        ? effortChip.current.click()
        : openMenu(plusButton.current, effortRows(EFFORTS, effort), pickEffort);
  };
  // How much a reply thinks (claudePicks.js), on Claude.
  const [effort, setEffort] = useState(() => effortOf('canvas'));
  const pickEffort = (v) => (keepPick('canvas', { effort: v }), setEffort(v));
  // The least and the most a reply on Claude's model `m` holds: with Fil's
  // tools (server/chatAgent.js) the most, without them the least.
  const holdOf = (m) =>
    capabilities?.chatPrices?.[m] || {
      least: capabilities?.chatCost || 0,
      most: capabilities?.chatToolCost || capabilities?.chatCost || 0,
    };
  // The most a reply can cost; it's billed for what it used.
  const price = holdOf(model).most;
  // A new answer on the canvas comes into view as it's placed; the ones
  // already there when a chat opens stay where they are (chatAnswers.js),
  // the latest chat's too, which opens once the canvas's
  // chats arrive (else its answers took the canvas to their page, out of
  // the video editor).
  const seen = useRef(null);
  useEffect(() => {
    const [now, fresh] = newAnswers(seen.current, current, messages, loading);
    seen.current = now;
    for (const a of fresh) bridge.current.focus(a);
  }, [messages, loading, current, bridge]);
  const why =
    capabilities && !capabilities.providers?.anthropic
      ? needsKey('anthropic', 'Chat')
      : '';
  const can = !why;
  // Messages typed while Claude replies (agentQueue.js): each sent once
  // it's done; one steered goes first, the moment the reply is written.
  const queue = useAgentQueue({
    key: current ? 'chat:' + current : null,
    free: can && !sending && !waiting,
    send: (x) => send(x.text, { from: x.with || {} }),
  });
  const working = queue.working;
  // The task the chat works through for you (chatTask.js): your message
  // and the steps it takes on its own after it, kept for this chat.
  const [task, setTaskNow] = useState(null);
  const taskRef = useRef(null);
  const setTask = (t) => {
    taskRef.current = t;
    setTaskNow(t);
    keepTask(t, current, user.id);
  };
  useEffect(() => {
    const t = taskOf(current, user.id);
    taskRef.current = t;
    setTaskNow(t);
  }, [current, user.id]);

  // The thread follows a reply as it streams, unless you've scrolled up.
  useEffect(() => {
    stick.current = true;
  }, [current]);
  useLayoutEffect(() => {
    const el = thread.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, current]);
  const onScroll = () => {
    const el = thread.current;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const newChat = () => {
    const id = crypto.randomUUID();
    setFresh(id);
    setChatId(id);
    setText('');
    setUploads([]);
    setMentions([]);
    requestAnimationFrame(() => field.current?.focus());
  };
  // What its paid cards may hold and start without asking: the chat's cap
  // a run, within what the task has left.
  // (In a loop, what the loop has left: its budget is the OK.)
  const autoOf = (left = Infinity, loop = false) => {
    const ap = loopApproval(approvalOf(user, current), loop);
    const most = ap.mode === 'ask' ? 0 : Math.floor(Math.min(ap.cap, left));
    return most > 0 ? { auto: most } : {};
  };
  /** Sends `words` (by default what's typed, with its files and nodes); a
      reply's quick reply (`quick`) goes alone, leaving what's typed, and
      one from the queue (`from`, what went with it) leaves the box too.
      While Claude replies, what's typed is queued (`how`), or steered:
      sent first, the moment the reply is written. `carry`: the chat
      carrying on with its task by itself ({ nodes it shows, the task, and
      the reply it goes on `from` }).
      Every message is a step of a task (chatTask.js): the one going on, or
      a new one. Resolves false when it wasn't sent. */
  async function send(
    words = text,
    { quick = false, from = null, how = 'send', carry = null } = {},
  ) {
    // (A "/" menu open over what's sent closes.)
    setSlash(null);
    const body = words.trim();
    if (!body || sending) return false;
    if (!can) return (toast(why, { bad: true }), false);
    if (!carry && !from && !quick && (how !== 'send' || waiting)) {
      queue.add(body, { uploads, mentions }, { steer: how === 'steer' });
      setText('');
      setUploads([]);
      setMentions([]);
      stick.current = true;
      return true;
    }
    if (waiting) return false;
    const id = crypto.randomUUID();
    const was = carry
      ? { text: words, uploads: [], mentions: carry.nodes }
      : from
        ? {
            text: words,
            uploads: from.uploads || [],
            mentions: from.mentions || [],
          }
        : {
            text: words,
            uploads: quick ? [] : uploads,
            mentions: quick ? [] : mentions,
          };
    // The task it's a step of: the one going on (or paused) takes it as its
    // next step, else it starts one with the account's limits.
    const was0 = taskRef.current;
    const ap = approvalOf(user, current);
    const joins =
      !!was0 &&
      was0.chat === current &&
      [...GOING, 'paused'].includes(was0.state);
    const t = carry
      ? carry.task
      : joins
        ? {
            ...was0,
            step: was0.step + 1,
            state: 'running',
            why: '',
            seen: false,
          }
        : newTask({
            id,
            chat: current,
            by: user.id,
            words: body,
            budget: ap.task,
            steps: ap.steps,
          });
    const left = Math.max(
      0,
      Math.floor(t.budget - (carry || joins ? taskSpent(t) : 0)),
    );
    const step = {
      step: t.step,
      of: Math.max(t.steps, t.step),
      left,
      ...(carry ? { carry: true, words: t.words } : {}),
      ...(t.loop ? { loop: true } : {}),
    };
    setTask(t);
    stick.current = true;
    setSending(true);
    merge([
      {
        id,
        chat_id: current,
        role: 'user',
        author_id: user.id,
        text: body,
        attachments: [
          ...was.uploads.map((a) => ({ asset: a.id })),
          ...was.mentions.map((node) => ({ node })),
        ],
        ...(carry ? { made: { task: step } } : {}),
        created_at: new Date().toISOString(),
        pending: true,
      },
    ]);
    if (!quick && !from && !carry) {
      setText('');
      setUploads([]);
      setMentions([]);
    }
    if (!chatId) setChatId(current);
    try {
      // The videos it's about, with their storyboards for Claude to see (a
      // few seconds at most; the canvas makes the rest, videoSheets.js).
      await readySheets({ workspaceId, canvasId: canvas.id }, [
        ...was.mentions.map((n) => videoOf(info.get(n))),
        ...was.uploads,
      ]);
      const out = await api('chat', {
        workspaceId,
        canvasId: canvas.id,
        chatId: current,
        messageId: id,
        text: body,
        uploads: was.uploads.map((a) => a.id),
        mentions: was.mentions.filter((n) => byId.has(n)),
        // What its paid cards may hold and start without asking, so the
        // reply says it's starting them (approvals.js).
        ...autoOf(left, !!t.loop),
        // The task it's a step of (chatTask.js), and the reply a step the
        // chat takes goes on from, which goes on once.
        task: step,
        ...(carry?.from ? { from: carry.from } : {}),
        // Another Claude, when one's picked, thinking as much as picked.
        ...(model !== MODELS[0][0] ? { model } : {}),
        effort,
        // For "tonight at 9" (server/chatActions.js).
        tz: hereZone(),
        // The page of the canvas it's sent from, for its Prompt node
        // (canvasPages.js).
        ...(bridge.current.page ? { page: bridge.current.page } : {}),
      });
      if (out.chat) put(out.chat);
      if (out.messages)
        merge(out.messages.map((r) => ({ ...r, pending: false })));
      // The message on the canvas, in view as the answer is written.
      const own = out.messages?.find((r) => r.id === id)?.made?.prompt;
      if (own) bridge.current.focus(own);
      return true;
    } catch (e) {
      remove(id);
      // A step another took first (the server, chatCarry.js, or another
      // tab): the task goes on with theirs, which comes in its place.
      if (carry && e.status === 409 && e.body?.carried) {
        setTask({ ...t, step: t.step - 1, own: null });
        return false;
      }
      // A step the chat took that didn't go: the task stops there.
      if (carry) setTask({ ...t, step: t.step - 1, state: 'stopped', why: '' });
      else setTask(was0 || null);
      if (!quick && !from && !carry) {
        setText((t) => t || was.text);
        setUploads((u) => (u.length ? u : was.uploads));
        setMentions((m) => (m.length ? m : was.mentions));
      }
      toast(e.message || 'The message couldn’t be sent.', {
        bad: true,
        provider: e.provider,
      });
      return false;
    } finally {
      setSending(false);
    }
  }
  /** Writes failed reply `m` again. */
  async function retry(m) {
    try {
      // Written again as a new reply, in the failed one's place.
      const out = await api('chatRetry', {
        workspaceId,
        messageId: m.id,
      });
      if (out.replaced) remove(out.replaced);
      if (out.message) merge([out.message]);
    } catch (e) {
      toast(e.message, { bad: true });
    }
  }
  const [writing, setWriting] = useState(false);
  async function addFiles(list) {
    const room = MAX_UPLOADS - uploads.length;
    if (!list.length || !room) return;
    setAdding(true);
    try {
      const added = await bridge.current.uploadMany(list.slice(0, room));
      if (added.length)
        setUploads((u) => [...u, ...added].slice(0, MAX_UPLOADS));
    } finally {
      setAdding(false);
    }
  }
  const mention = (id) =>
    setMentions((m) =>
      m.includes(id)
        ? m.filter((x) => x !== id)
        : [...m, id].slice(0, MAX_MENTIONS),
    );
  // The + by the box, as Codex's: files, a node to mention, a skill, or a
  // request's start (slashCommands.js plusRows), so the row keeps one
  // button for all of them. Files also come in dropped or pasted.
  const plusMenu = (anchor) =>
    // (Read again for the next time: one may have been installed elsewhere.)
    (
      loadSkills(workspaceId),
      openMenu(
        anchor,
        plusItems({
          files: {
            label: 'Add files',
            disabled: uploads.length >= MAX_UPLOADS,
          },
          mentions: nodes.slice(0, 60).map((n) => ({
            v: n.id,
            label: n.name,
            // Its picture, else its icon, in the same place.
            icon: <NodePic n={n} i={info.get(n.id)} className="lv-menu-pic" />,
            color: NCOL[n.kind],
            on: mentions.includes(n.id),
          })),
          // The effort, here once a narrow box has no room for its chip.
          extra:
            effortChip.current && !effortChip.current.offsetWidth
              ? [
                  {
                    label: 'Effort',
                    icon: <EffortBars v={effort} />,
                    kbd: effortWord(effort),
                    items: effortRows(EFFORTS, effort).map((x) => ({
                      ...x,
                      v: 'effort:' + x.v,
                      effort: x.v,
                    })),
                  },
                ]
              : [],
          skills: skillList,
        }),
        plusPick({
          files: () => files.current?.click(),
          mention,
          pick: (it) => it?.effort && pickEffort(it.effort),
          text,
          setText,
          field,
        }),
      )
    );
  const rename = async (title) => {
    setNaming(null);
    const name = title.trim();
    if (!chat || !name || name === chat.title) return;
    put({ ...chat, title: name });
    try {
      const out = await api('chatRename', {
        workspaceId,
        chatId: chat.id,
        title: name,
      });
      if (out.chat) put(out.chat);
    } catch (e) {
      put(chat);
      toast(e.message, { bad: true });
    }
  };
  const mayDelete = (c) =>
    role === 'owner' || (role === 'editor' && c.created_by === user.id);
  const switcher = (anchor) =>
    openMenu(
      anchor,
      [
        { h: 'Chats on this canvas' },
        ...chats.map((c) => ({
          v: 'go:' + c.id,
          label: c.title,
          sub: `${c.origin === 'canvas' ? 'Earlier work · ' : ''}${ago(c.updated_at) === 'now' ? 'just now' : ago(c.updated_at)}`,
          icon: c.origin === 'canvas' ? 'history' : 'comment',
          on: c.id === current,
        })),
        ...(editable && can
          ? [{ v: 'new', label: 'New chat', icon: 'compose' }]
          : []),
        ...(chat && editable
          ? [
              { sep: true },
              { v: 'rename', label: 'Rename', icon: 'type' },
              ...(mayDelete(chat)
                ? [
                    {
                      v: 'delete',
                      label: 'Delete chat',
                      icon: 'trash',
                      danger: true,
                    },
                  ]
                : []),
            ]
          : []),
      ],
      (v) => {
        if (v === 'new') return newChat();
        if (v === 'rename') return setNaming(chat.title);
        if (v === 'delete')
          return openMenu(
            anchor,
            [
              {
                h: `Delete “${chat.title}”? What it made stays on the canvas.`,
              },
              { v: 'yes', label: 'Delete chat', icon: 'trash', danger: true },
              { v: 'no', label: 'Keep it', icon: 'x' },
            ],
            async (ok) => {
              if (ok !== 'yes') return;
              const gone = chat;
              drop(gone.id);
              setChatId(null);
              try {
                await api('chatDelete', { workspaceId, chatId: gone.id });
                toast('Chat deleted', { quiet: true });
              } catch (e) {
                put(gone);
                toast(e.message, { bad: true });
              }
            },
          );
        if (v?.startsWith('go:')) setChatId(v.slice(3));
      },
    );

  // What can be wired into the next message from the canvas: its selection.
  const picked = sels.filter((id) => byId.has(id) && !mentions.includes(id));
  // The plan still to confirm here; one made on the canvas is confirmed
  // there.
  const lastPlan = messages.findLast(
    (m) =>
      m.role === 'assistant' &&
      m.plan?.options?.length &&
      m.plan.from !== 'canvas' &&
      !m.made,
  )?.id;
  // A canvas's earlier work: the same words run on several nodes in a row
  // read as one message.
  const history = chat?.origin === 'canvas';
  const rows = [];
  for (const m of messages) {
    const prev = rows.at(-1);
    if (
      history &&
      prev?.role === 'user' &&
      m.role === 'user' &&
      prev.made?.nodes &&
      m.made?.nodes &&
      prev.text.trim() === m.text.trim()
    )
      rows[rows.length - 1] = {
        ...prev,
        made: { nodes: [...prev.made.nodes, ...m.made.nodes] },
      };
    else rows.push(m);
  }
  const madeOf = new Map(rows.map((m) => [m.id, madeBy(m, byId, edges)]));
  // The runs behind what the thread made, for their time and cost: the
  // workspace has its newest; older ones are read here.
  // A reply's own run shares its id.
  const runOf = useRuns(
    [
      ...new Set([
        ...[...madeOf.values()].flatMap((x) =>
          x && !x.gone ? x.nodes.flatMap((n) => jobsOf(n.c)) : [],
        ),
        ...rows.filter((m) => m.role === 'assistant').map((m) => m.id),
        // What a reply's tools started (server/chatAgent.js).
        ...rows.flatMap((m) =>
          (m.plan?.agent?.started || []).map((x) => x.job),
        ),
      ]),
    ],
    jobById,
  );
  // The "/" menu's groups and items.
  const slashCan = ['new', 'model', 'effort'];
  const slashGroupsNow = slash
    ? slashGroups(slash.query, { skills: skillList, can: slashCan })
    : [];
  const slashItems = slashGroupsNow.flatMap((g) => g.items);
  // When each run's first file was saved: where its time ends.
  const ends = useMemo(() => {
    const at = new Map();
    for (const a of assets) {
      const job = a.storage_path?.split('/')[1];
      if (job && !(at.get(job) <= a.created_at)) at.set(job, a.created_at);
    }
    return at;
  }, [assets]);
  const view = (id) => bridge.current.open(id);
  view.tile = (n) => (
    <NodeSet key={n.id} n={n} i={info.get(n.id)} onOpen={view} />
  );
  view.cost = (made) =>
    costOfRuns(
      made.nodes.flatMap((n) => jobsOf(n.c)),
      runOf,
      ends,
    );
  // Each canvas action's newest proposal (ChatActions.jsx actKey): an
  // older card not yet done gives way to it.
  const newestActs = new Map();
  for (const m of messages)
    for (const a of m.plan?.actions || []) newestActs.set(actKey(a), m.id);
  /** Where reply `m`'s capture of the screen landed on the canvas
      (CaptureCard.jsx), or null. */
  const capturedOf = (m) => {
    const id = bridge.current?.capture?.of(m.id);
    if (!id) return null;
    const n = byId.get(id);
    return {
      label: n ? `On the canvas as “${n.name}”` : 'On the canvas',
      show: n ? () => bridge.current?.open(id) : null,
    };
  };
  /** The message reply `m` answers. */
  const askOf = (m) => {
    const k = messages.indexOf(m);
    return messages.slice(0, k).findLast((x) => x.role === 'user');
  };
  /** Claude's replies after your message `m`, when it's your newest to
      Claude (only its replies and the steps the chat took by itself come
      after it) and none is still being written: it can be edited and
      asked again (server/chat.js chatAgain). Else null. */
  const againAfter = (m) => {
    if (
      history ||
      !editable ||
      !can ||
      waiting ||
      m.pending ||
      m.author_id !== user.id
    )
      return null;
    if (m.made?.task?.carry || m.made?.video || m.made?.model3d || m.made?.deck)
      return null;
    const later = messages.slice(messages.indexOf(m) + 1);
    if (
      later[0]?.role !== 'assistant' ||
      later.some(
        (x) =>
          x.pending ||
          (x.role === 'user' &&
            !(x.author_id === user.id && x.made?.task?.carry)),
      )
    )
      return null;
    return later.filter((x) => x.role === 'assistant');
  };
  /** Your message `m` asked again with words `text`, in place of Claude's
      replies since: what they changed on the canvas goes back first,
      which it asks about. A new task, as a message sent is. */
  async function askAgain(m, text) {
    const body = text.trim();
    if (!body || sending) return;
    if (body === m.text.trim()) return setRedo(null);
    const replies = againAfter(m) || [];
    const undoes = replies.some((r) =>
      mayUndoTurn(r.plan?.agent?.undo, user.id, user.id),
    );
    if (
      undoes &&
      !(await ask({
        title: 'Ask Claude again?',
        text: 'Claude answers your message as it reads now, in place of its answer. What that answer changed on the canvas is put back first, where nobody has changed it since.',
        confirm: 'Ask again',
      }))
    )
      return;
    const ap = approvalOf(user, current);
    const t = newTask({
      id: m.id,
      chat: current,
      by: user.id,
      words: body,
      budget: ap.task,
      steps: ap.steps,
    });
    setSending(true);
    try {
      const out = await api('chatAgain', {
        workspaceId,
        messageId: m.id,
        text: body,
        ...autoOf(t.budget, !!t.loop),
        task: {
          step: t.step,
          of: t.steps,
          left: Math.max(0, Math.floor(t.budget)),
          ...(t.loop ? { loop: true } : {}),
        },
        tz: hereZone(),
      });
      setRedo(null);
      setTask(t);
      stick.current = true;
      for (const id of out.replaced || []) remove(id);
      merge([out.message, out.reply].filter(Boolean));
    } catch (e) {
      toast(e.message || 'That couldn’t be asked again.', { bad: true });
    } finally {
      setSending(false);
    }
  }
  // A reply written while this chat was open, to a message of yours, in a
  // task still going (not stopped, nor at a limit).
  const freshFor = (m) =>
    m.status === 'done' &&
    watched.current.has(m.id) &&
    askOf(m)?.author_id === user.id &&
    GOING.includes(taskRef.current?.state);

  /* ---------- the task (chatTask.js) ---------- */

  /** What reply `r` and what it started cost so far: held while they
      run, then what they used. */
  const costOfReply = (r) => {
    const own = runOf(r.id)?.credits ?? (replying(r) ? price : 0);
    const made = madeOf.get(r.id);
    const nodes =
      made && !made.gone
        ? made.nodes
            .flatMap((n) => jobsOf(n.c))
            .reduce((s, id) => s + (runOf(id)?.credits || 0), 0)
        : 0;
    // (Runs on nodes its plan made are counted there already.)
    const counted = new Set(
      made && !made.gone ? made.nodes.flatMap((n) => jobsOf(n.c)) : [],
    );
    const tools = (r.plan?.agent?.started || [])
      .filter((x) => !counted.has(x.job))
      .reduce((s, x) => s + (runOf(x.job)?.credits || 0), 0);
    return own + nodes + 0 + tools;
  };
  /** Task `t`'s messages: its first, and everything since. */
  const taskMessages = (t) => {
    const k = t ? messages.findIndex((m) => m.id === t.id) : -1;
    return k < 0 ? [] : messages.slice(k);
  };
  const taskSpent = (t) =>
    taskMessages(t).reduce(
      (s, m) => (m.role === 'assistant' ? s + costOfReply(m) : s),
      0,
    );
  /** Where reply `r`'s step stands (chatTask.js nextMove), `since` it was
      written. */
  const stepOf = (r, since, t) => {
    if (replying(r)) return { reply: 'writing' };
    if (r.status === 'failed') return { reply: 'failed' };
    const p = r.plan || {};
    const s = {
      reply: 'done',
      more: !!p.more,
      started: false,
      running: false,
      waiting: '',
      over: false,
      questions: !!p.questions?.length,
      failed: false,
      since: Date.now() - since,
    };
    let tried = 0,
      bad = 0;
    // A card waiting only for costing more than the task has left.
    const ap = loopApproval(approvalOf(user, current), inLoop(t));
    const over = (cost) =>
      decide(ap, cost, t.budget - taskSpent(t)).why === 'budget';
    // A plan: its nodes' runs, once it's made.
    if (p.options?.length && p.from !== 'canvas') {
      if (!r.made?.prompt) {
        s.waiting ||= 'plan';
        s.over ||= over(planPrices.current.get(r.id));
      } else {
        const made = madeOf.get(r.id);
        const nodes = made && !made.gone ? made.nodes : [];
        const go = t.go?.[r.id];
        // Made moments ago: its nodes are on their way to the canvas.
        const young =
          Date.now() - Date.parse(r.applied_at || r.updated_at) < START_GRACE;
        if (!nodes.length && young && go !== false) s.running = true;
        for (const n of nodes) {
          const runs = jobsOf(n.c).map(runOf).filter(Boolean);
          if (!runs.length) {
            // Added without generating, or about to start, or its prompt's
            // review asking first.
            if (go === false) continue;
            if (young) s.running = true;
            else if (go) s.waiting ||= 'review';
            continue;
          }
          s.started = true;
          tried++;
          const last = runs.at(-1);
          if (ACTIVE.includes(last.status)) s.running = true;
          else if (last.status !== 'completed') bad++;
        }
      }
    }
    // Its tools (server/chatAgent.js): what waits for your OK, and the
    // runs they started. Work done with them is a step taken, so the task
    // goes on when Claude says there's more.
    const ag = p.agent;
    if (ag) {
      if (ag.did?.some((d) => !d.failed && !d.held)) s.started = true;
      if (['waiting', 'running'].includes(ag.state)) {
        s.waiting ||= 'run';
        s.over ||= over(ag.price || 0);
      }
      for (const x of ag.started || []) {
        s.started = true;
        tried++;
        const run = runOf(x.job);
        if (!run || ACTIVE.includes(run.status)) s.running = true;
        else if (run.status !== 'completed') bad++;
      }
    }
    // A capture: started by the person each time.
    if (p.capture) {
      if (bridge.current?.capture?.of?.(r.id)) {
        s.started = true;
        tried++;
      } else s.waiting ||= 'capture';
    }
    s.failed = tried > 0 && bad === tried;
    return s;
  };
  // When each step's reply was written, the steps carried on from, and the
  // most each plan still to make costs (its card says).
  const doneAt = useRef(new Map());
  const carried = useRef(new Set());
  const planPrices = useRef(new Map());
  // While a task goes, it's looked at again now and then (a step's runs
  // can go on too long).
  const [, tick] = useState(0);
  const going = !!task && GOING.includes(task.state);
  useEffect(() => {
    if (!going) return;
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, [going]);
  // The task's newest step: once it's settled, the chat carries on, waits
  // for you, or ends the task (chatTask.js nextMove). The steps the server
  // took meanwhile, or where it ended the task, come first (caughtUp).
  useEffect(() => {
    let t = taskRef.current;
    if (!t || loading || sending) return;
    const caught = caughtUp(t, taskMessages(t));
    if (caught !== t) setTask((t = caught));
    if (!GOING.includes(t.state)) return;
    const last = taskMessages(t).at(-1);
    if (!last || last.role === 'user') return;
    if (!replying(last) && !doneAt.current.has(last.id))
      doneAt.current.set(last.id, Date.now());
    const s = stepOf(last, doneAt.current.get(last.id) ?? Date.now(), t);
    const ran = t.ran || !!s.started;
    const next = nextMove(t, s, { left: t.budget - taskSpent(t), hold: price });
    if (next.move === 'carry') {
      // A message you queued goes in its place, as the task's next step.
      if (carried.current.has(last.id) || queue.items.some((x) => !x.held))
        return;
      // Not this person's message: left as it is.
      if (askOf(last)?.author_id !== user.id)
        return setTask({ ...t, state: 'paused', why: '', ran });
      // A step the server carries on (chatTask.js serverCarries), the chat
      // open or not: told it's settled, so it goes now rather than at the
      // server's next minute. Its step comes in as the server writes it.
      if (serverCarries(askOf(last), last) && t.own !== last.id) {
        // (One settled before this visit and left long since goes on with
        // Continue, as the server leaves it too.)
        if (!watched.current.has(last.id) && leftLong(last))
          return setTask({ ...t, state: 'paused', why: '', ran });
        carried.current.add(last.id);
        // (Not taken now, the server's minute takes it.)
        api('chatCarry', { op: 'go', workspaceId, messageId: last.id }).catch(
          () => {},
        );
        if (next.fails !== t.fails || ran !== t.ran)
          setTask({ ...t, fails: next.fails, ran });
        return;
      }
      // A reply written before this visit: carried on only when asked
      // (Continue).
      if (!watched.current.has(last.id))
        return setTask({ ...t, state: 'paused', why: '', ran });
      carried.current.add(last.id);
      const made = madeOf.get(last.id);
      const shown = [
        ...(made && !made.gone ? made.nodes.map((n) => n.id) : []),
        bridge.current?.capture?.of?.(last.id),
      ]
        .filter((id) => id && byId.has(id))
        .slice(0, MAX_MENTIONS);
      send(CARRY, {
        carry: {
          nodes: shown,
          from: last.id,
          task: {
            ...t,
            step: t.step + 1,
            state: 'running',
            why: '',
            fails: next.fails,
            ran,
            own: null,
          },
        },
      });
      return;
    }
    if (
      next.state !== t.state ||
      next.why !== t.why ||
      next.fails !== t.fails ||
      ran !== t.ran
    )
      setTask({
        ...t,
        state: next.state,
        why: next.why,
        fails: next.fails,
        ran,
      });
  });
  // Stop: no step after this one starts; what's running finishes. The
  // server, which carries steps on with the chat closed, hears it too.
  const stopTask = () => {
    const t = taskRef.current;
    if (!t) return;
    setTask({ ...t, state: 'stopped', why: '' });
    api('chatCarry', { op: 'stop', workspaceId, chatId: t.chat }).catch(
      () => {},
    );
  };
  // Continue: past a limit, as much again; paused or stopped, from where
  // it was.
  const continueTask = () => {
    const t = taskRef.current;
    if (!continues(t)) return;
    const last = taskMessages(t).findLast((m) => m.role === 'assistant');
    if (last) {
      watched.current.add(last.id);
      doneAt.current.set(last.id, Date.now());
      carried.current.delete(last.id);
    }
    // Its next step is the chat's own, with the limits Continue gave it,
    // wherever the server ended it.
    setTask({ ...resumed(t, taskSpent(t)), own: last?.id || null });
  };
  const closeTask = () => {
    const t = taskRef.current;
    if (t) setTask({ ...t, seen: true });
  };
  // Whether Generate ran a plan's nodes (or only added them).
  const onGo = (id, go) => {
    const t = taskRef.current;
    if (t) setTask({ ...t, go: { ...t.go, [id]: go } });
  };
  // What the task going on has left, for its cards.
  const taskLeft = going ? task.budget - taskSpent(task) : Infinity;
  const uploadsOf = (m) =>
    (askOf(m)?.attachments || []).map((a) => a.asset).filter(Boolean);
  const asset = (id) => assets.find((a) => a.id === id);
  // The nodes a reply names, as the nodes, with their pictures.
  const link = (href, label, key) => {
    const to = /^node:([0-9a-f-]{36})$/i.exec(href)?.[1];
    if (!to) return null;
    return (
      <NodeLink
        key={key}
        n={byId.get(to) || bridge.current?.anywhere?.(to)}
        i={info.get(to)}
        label={label}
        onOpen={view}
      />
    );
  };

  return (
    <div
      className={'lv-chat lv-chat-' + layout}
      // A click anywhere in the chat keeps the keyboard in it, so what's
      // typed next never reaches the canvas's shortcuts.
      tabIndex={-1}
      onDragOver={(e) => {
        if (!can || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={(e) => {
        if (!can || !e.dataTransfer.files.length) return;
        e.preventDefault();
        e.stopPropagation();
        addFiles([...e.dataTransfer.files]);
      }}
    >
      <div className="lv-chat-h">
        {naming != null ? (
          <input
            className="input lv-chat-name"
            autoFocus
            maxLength={80}
            aria-label="Chat name"
            value={naming}
            onChange={(e) => setNaming(e.target.value)}
            onBlur={(e) => rename(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') setNaming(null);
            }}
          />
        ) : (
          <button
            type="button"
            className="lv-chat-pick"
            aria-haspopup="menu"
            onClick={(e) => switcher(e.currentTarget)}
            onDoubleClick={() => chat && editable && setNaming(chat.title)}
          >
            <span className="lv-ellipsis">
              {chat?.title || (listing ? 'Chats' : 'New chat')}
            </span>
            <Icon name="chev-d" className="i chev" />
          </button>
        )}
        {editable && can && (
          <button
            type="button"
            className="icon-btn"
            aria-label="New chat"
            data-tip="New chat"
            onClick={newChat}
          >
            <Icon name="compose" />
          </button>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-label={
            layout === 'panel' ? 'Open the big chat' : 'Back to the canvas'
          }
          data-tip={
            layout === 'panel' ? 'Open the big chat' : 'Back to the canvas'
          }
          onClick={() =>
            layout === 'panel'
              ? bridge.current.expand(current)
              : bridge.current.collapse(current)
          }
        >
          <Icon name={layout === 'panel' ? 'expand' : 'panel-l'} />
        </button>
      </div>

      <div className="lv-chat-thread" ref={thread} onScroll={onScroll}>
        {!messages.length && !loading ? (
          <div className="lv-chat-empty">
            <span className="tic">
              <Icon name="spark" />
            </span>
            <b>Chat about this canvas</b>
            <p>
              Ask Claude about what’s here, plan the next piece, or describe
              what to make. What it makes lands on this canvas.
            </p>
            {can && (
              <div className="lv-chat-starters">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setText(s);
                      field.current?.focus();
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          rows.map((m) => {
            const made = madeOf.get(m.id);
            if (m.role === 'user') {
              // A step the chat took on its own (chatTask.js): a line, not
              // your words.
              if (m.made?.task?.carry)
                return (
                  <div key={m.id} className="lv-chat-carry" role="separator">
                    <span>
                      <Icon name="steps" />
                      Step {m.made.task.step} · carrying on by itself
                    </span>
                  </div>
                );
              const words = wordsOf(m, made, history);
              // An agent's work, through Fil's MCP server.
              const via = history && (made?.prompt || made?.nodes?.[0])?.c.via;
              const name = nameOf(m.author_id);
              const files = (m.attachments || []).filter((a) => a.asset);
              const tagged = (m.attachments || [])
                .map((a) => a.node && byId.get(a.node))
                .filter(Boolean);
              // Sent here: its own Prompt node, whose answer is Claude's.
              const asked = !!m.made?.answerAt;
              return (
                <article key={m.id} className="msg lv-chat-msg lv-chat-me">
                  <div className="lv-chat-by">
                    {history && !asked && (
                      <span className="lv-chat-badge">
                        {via ? `Through ${via}` : 'From the canvas'}
                      </span>
                    )}
                    <time>
                      {m.pending
                        ? 'Sending…'
                        : ago(m.created_at) === 'now'
                          ? 'just now'
                          : ago(m.created_at)}
                    </time>
                    <b>{name}</b>
                    <Avatar
                      name={
                        name === 'You'
                          ? user.user_metadata?.full_name || user.email
                          : name
                      }
                      src={photoOf?.(m.author_id)}
                      color={peerColor(m.author_id || '')}
                      className="avatar lv-av"
                    />
                  </div>
                  {redo?.id === m.id ? (
                    <form
                      className="lv-chat-redo"
                      onSubmit={(e) => {
                        e.preventDefault();
                        askAgain(m, redo.text);
                      }}
                    >
                      <label className="vh" htmlFor={'redo-' + m.id}>
                        Edit message
                      </label>
                      <textarea
                        id={'redo-' + m.id}
                        rows={3}
                        maxLength={MAX_TEXT}
                        value={redo.text}
                        autoFocus
                        // (From the end of the words, as the box below does.)
                        onFocus={(e) =>
                          e.target.setSelectionRange(
                            e.target.value.length,
                            e.target.value.length,
                          )
                        }
                        onChange={(e) =>
                          setRedo({ id: m.id, text: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.stopPropagation();
                            setRedo(null);
                          }
                          if (
                            e.key === 'Enter' &&
                            !e.shiftKey &&
                            !e.nativeEvent.isComposing
                          ) {
                            e.preventDefault();
                            askAgain(m, redo.text);
                          }
                        }}
                      />
                      <div className="lv-chat-redo-f">
                        <button
                          type="button"
                          className="btn btn-sm btn-plain"
                          onClick={() => setRedo(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn btn-sm btn-primary"
                          disabled={sending || !redo.text.trim()}
                        >
                          Ask again
                          {price > 0 && (
                            <span className="node-cost lv-price">
                              ≤{fmtCost(price)}
                            </span>
                          )}
                        </button>
                      </div>
                    </form>
                  ) : words ? (
                    <p className="lv-chat-text">{words}</p>
                  ) : (
                    words === null && (
                      <p className="lv-chat-text lv-chat-lost">
                        Your original prompt wasn’t saved before a review
                        rewrote it.
                      </p>
                    )
                  )}
                  {(files.length > 0 || tagged.length > 0) && (
                    <div className="lv-chat-att">
                      {files.map(({ asset: id }) => {
                        const a = asset(id);
                        return (
                          <span
                            key={id}
                            className="lv-chat-file"
                            data-tip={a?.name}
                          >
                            {a?.kind === 'image' && (a.thumb || a.url) ? (
                              <img src={a.thumb || a.url} alt="" />
                            ) : (
                              <Icon
                                name={a?.kind === 'video' ? 'film' : 'upload'}
                              />
                            )}
                          </span>
                        );
                      })}
                      {tagged.map((n) => (
                        <NodeLink
                          key={n.id}
                          n={n}
                          i={info.get(n.id)}
                          label={n.name}
                          onOpen={view}
                        />
                      ))}
                    </div>
                  )}
                  {made && !made.gone && !asked && (
                    <Made
                      made={made}
                      words={words}
                      view={view}
                      info={info}
                      act={act}
                      editable={editable}
                    />
                  )}
                  {made?.gone && history && !asked && (
                    <p className="lv-chat-gone">Removed from the canvas</p>
                  )}
                  {redo?.id !== m.id && againAfter(m) && (
                    <button
                      type="button"
                      className="lv-chat-edit"
                      onClick={() => setRedo({ id: m.id, text: m.text })}
                    >
                      <Icon name="pencil" />
                      Edit
                    </button>
                  )}
                </article>
              );
            }
            // Its answer on the canvas, and what writing it took and cost.
            const answer = m.made?.answer && byId.get(m.made.answer);
            const spent =
              m.status === 'done'
                ? // With what its tools started (server/chatAgent.js).
                  costOfRuns(
                    [m.id, ...(m.plan?.agent?.started || []).map((x) => x.job)],
                    runOf,
                    ends,
                  )
                : null;
            return (
              <article key={m.id} className="msg lv-chat-msg lv-chat-ai">
                <div className="lv-chat-by">
                  <ClaudeMark />
                  <b>Claude</b>
                  {!replying(m) && (
                    <time>
                      {ago(m.updated_at) === 'now'
                        ? 'just now'
                        : ago(m.updated_at)}
                    </time>
                  )}
                </div>
                {m.text ? (
                  <div
                    className={
                      'lv-chat-md' + (m.status === 'writing' ? ' typing' : '')
                    }
                  >
                    <Markdown text={m.text} link={link} />
                  </div>
                ) : replying(m) ? (
                  <p className="lv-chat-note">
                    <span className="spin" />
                    Thinking…
                  </p>
                ) : null}
                {m.status === 'failed' && (
                  <div className="lv-chat-err" role="alert">
                    <Icon name="warn" />
                    <span>{m.error || 'The reply couldn’t be finished.'}</span>
                    {editable && can && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => retry(m)}
                      >
                        Try again
                        {price > 0 && (
                          <span className="node-cost lv-price">
                            ≤{fmtCost(price)}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                )}
                {/* Its plan, ticked as it works (server/chatAgent.js). */}
                <AgentTodo todo={m.plan?.agent?.todo} live={replying(m)} />
                {m.status === 'done' && m.plan?.agent?.did?.length > 0 && (
                  <AgentTrail
                    did={m.plan.agent.did}
                    node={(d) =>
                      byId.has(d.node) && (
                        <NodeLink
                          n={byId.get(d.node)}
                          i={info.get(d.node)}
                          label={byId.get(d.node).name}
                          onOpen={view}
                        />
                      )
                    }
                    // What it changed on the canvas, put back (server/turnUndo.js).
                    undo={
                      m.plan.agent.undo && {
                        u: m.plan.agent.undo,
                        can:
                          editable &&
                          can &&
                          mayUndoTurn(
                            m.plan.agent.undo,
                            askOf(m)?.author_id,
                            user.id,
                            role === 'owner',
                          ),
                        run: () =>
                          api('chatUndo', { messageId: m.id })
                            .then((r) => r?.message && merge([r.message]))
                            .catch((e) =>
                              toast(e.message || 'That couldn’t be undone.', {
                                bad: true,
                              }),
                            ),
                      }
                    }
                  />
                )}
                {m.status === 'done' && m.plan?.agent && (
                  <AgentCard
                    m={m}
                    user={user}
                    chatId={current}
                    mine={askOf(m)?.author_id === user.id}
                    editable={editable && can}
                    onRan={(row) => merge([row])}
                  />
                )}
                {m.status === 'done' && m.plan?.video && (
                  <VideoCard
                    v={m.plan.video}
                    m={m}
                    byId={byId}
                    editable={editable && can}
                    bridge={bridge}
                  />
                )}
                {m.status === 'done' && m.plan?.capture && (
                  <Suspense fallback={null}>
                    <CaptureCard
                      m={m}
                      editable={editable && can}
                      // What it takes goes beside its answer on the canvas.
                      keep={(got) =>
                        bridge.current.capture.keep({
                          ...got,
                          near:
                            m.made?.answer || askOf(m)?.made?.prompt || null,
                        })
                      }
                      done={capturedOf(m)}
                    />
                  </Suspense>
                )}
                {m.status === 'done' && m.plan?.arrange && (
                  <ArrangeCard
                    a={m.plan.arrange}
                    byId={byId}
                    editable={editable && can}
                    bridge={bridge}
                  />
                )}
                {m.status === 'done' && m.plan?.actions?.length > 0 && (
                  <ActionCards
                    m={m}
                    // What it adds goes beside its answer on the canvas.
                    near={m.made?.answer || askOf(m)?.made?.prompt || null}
                    newest={newestActs}
                    byId={byId}
                    editable={editable && can}
                    bridge={bridge}
                  />
                )}
                {m.status === 'done' && m.plan?.options?.length > 0 && (
                  <PlanCard
                    m={m}
                    ask={askOf(m)?.made?.answerAt ? askOf(m).made.prompt : null}
                    uploads={uploadsOf(m)}
                    newest={m.id === lastPlan}
                    editable={editable && can}
                    made={made}
                    bridge={bridge}
                    view={view}
                    info={info}
                    act={act}
                    user={user}
                    chatId={current}
                    fresh={freshFor(m) && m.id === lastPlan}
                    left={taskLeft}
                    loop={inLoop(task)}
                    onGo={onGo}
                    onPrice={(id, total) => planPrices.current.set(id, total)}
                  />
                )}
                {(answer || spent) && (
                  <div className="lv-chat-foot">
                    {answer && (
                      <button
                        type="button"
                        className="lv-chat-from"
                        onClick={() => view(answer.id)}
                      >
                        <Icon name="canvas" />
                        On the canvas as <b>{answer.name}</b>
                      </button>
                    )}
                    {spent && <Spent cost={spent} />}
                  </div>
                )}
                {/* The newest reply's quick replies, each sent as yours. */}
                {m.status === 'done' &&
                  m.plan?.choices?.length > 0 &&
                  m.id === messages.at(-1)?.id &&
                  editable &&
                  can && (
                    <Choices
                      list={m.plan.choices}
                      busy={sending || waiting}
                      onPick={(c) => send(c, { quick: true })}
                    />
                  )}
                {/* Its questions, one at a time; the answers go as yours. */}
                {m.status === 'done' &&
                  m.plan?.questions?.length > 0 &&
                  m.id === messages.at(-1)?.id &&
                  editable &&
                  can &&
                  (askAway(m.id) ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-plain lv-ask-back"
                      onClick={() => {
                        putAskAway(m.id, false);
                        setAway((n) => n + 1);
                      }}
                    >
                      <Icon name="list" />
                      Answer its questions
                    </button>
                  ) : (
                    <ChatQuestions
                      key={m.id}
                      qs={m.plan.questions}
                      busy={sending || waiting}
                      onSend={(t) => send(t, { quick: true })}
                      // Put away, nothing sent: the box is yours to answer in.
                      onClose={() => {
                        putAskAway(m.id);
                        setAway((n) => n + 1);
                        requestAnimationFrame(() => field.current?.focus());
                      }}
                    />
                  ))}
              </article>
            );
          })
        )}
      </div>

      {/* The task the chat is working through: its step, what it spent,
          Stop, and Continue once it stopped short. */}
      {can &&
        task &&
        task.chat === current &&
        taskMessages(task).length > 0 && (
          <TaskBar
            task={task}
            spent={taskSpent(task)}
            onStop={stopTask}
            onContinue={continueTask}
            onClose={closeTask}
          />
        )}
      {/* What's queued while Claude replies, first to go on top. */}
      {can && (
        <QueuedList
          q={queue}
          className="lv-chat-aq"
          onEdit={(x) => {
            setText((t) =>
              (t.trim() ? `${x.text}\n\n${t}` : x.text).slice(0, MAX_TEXT),
            );
            setUploads((u) =>
              [
                ...u,
                ...(x.with?.uploads || []).filter(
                  (y) => !u.some((z) => z.id === y.id),
                ),
              ].slice(0, MAX_UPLOADS),
            );
            setMentions((m) =>
              [
                ...m,
                ...(x.with?.mentions || []).filter((y) => !m.includes(y)),
              ].slice(0, MAX_MENTIONS),
            );
            requestAnimationFrame(() => field.current?.focus());
          }}
        />
      )}
      {window.webkit?.messageHandlers?.filChat ? (
        <button type="button" className="btn btn-primary" onClick={()=>window.webkit.messageHandlers.filChat.postMessage({action:'show', draft:text})}>
          {window.filMacLanguage === 'de' ? 'Abo-Chat öffnen · ⌘4' : 'Open subscription chat · ⌘4'}
        </button>
      ) : can ? (
        <form
          className="composer lv-chat-cmp"
          autoComplete="off"
          // Its empty space is the box to type in.
          onPointerDown={(e) => {
            if (e.target.closest('button,a,input,textarea,label')) return;
            e.preventDefault();
            field.current?.focus();
          }}
          onSubmit={(e) => {
            e.preventDefault();
            send(text, { how: working ? 'queue' : 'send' });
          }}
        >
          {(uploads.length > 0 || mentions.length > 0 || adding) && (
            <div className="lv-chat-att">
              {uploads.map((up) => {
                // The library's row, signed, once the upload is in it.
                const a = asset(up.id) || up;
                return (
                  <span key={a.id} className="lv-chat-file" data-tip={a.name}>
                    {a.kind === 'image' && (a.thumb || a.url) ? (
                      <img src={a.thumb || a.url} alt="" />
                    ) : (
                      <Icon name={a.kind === 'video' ? 'film' : 'upload'} />
                    )}
                    <button
                      type="button"
                      className="lv-chat-x"
                      aria-label={`Remove ${a.name}`}
                      onClick={() =>
                        setUploads((u) => u.filter((x) => x.id !== a.id))
                      }
                    >
                      <Icon name="x" />
                    </button>
                  </span>
                );
              })}
              {adding && (
                <span className="lv-chat-file">
                  <span className="spin" />
                </span>
              )}
              {mentions.map((id) => {
                const n = byId.get(id);
                return n ? (
                  <button
                    key={id}
                    type="button"
                    className="chip lv-chat-tag on"
                    aria-label={`Stop mentioning ${n.name}`}
                    onClick={() => mention(id)}
                  >
                    <Icon
                      name={NICON[n.kind] || 'image'}
                      style={{ color: NCOL[n.kind] }}
                    />
                    {n.name}
                    <Icon name="x" className="i lv-chat-tag-x" />
                  </button>
                ) : null;
              })}
            </div>
          )}
          <label className="vh" htmlFor={'chat-' + layout}>
            Message
          </label>
          <textarea
            ref={field}
            id={'chat-' + layout}
            rows={1}
            maxLength={MAX_TEXT}
            placeholder={
              working && !sending
                ? `While Claude replies: ↵ queues, ${STEER_KEY} steers`
                : messages.length
                  ? 'Reply, or ask for changes'
                  : 'Ask about this canvas, or describe what to make'
            }
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              lookSlash(e.target);
            }}
            // (And where the caret moves.)
            onSelect={(e) => lookSlash(e.target)}
            onFocus={() => setWriting(true)}
            onBlur={() => {
              setSlash(null);
              if (document.hasFocus()) setWriting(false);
            }}
            onPaste={(e) => {
              const list = [...(e.clipboardData?.files || [])];
              if (!list.length) return;
              e.preventDefault();
              addFiles(list);
            }}
            onKeyDown={(e) => {
              // The "/" menu takes the arrows, ↵ and Tab, and Esc (not while
              // a word is being composed).
              if (slash && slashItems.length && !e.nativeEvent.isComposing) {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const n = slashItems.length;
                  setSlash({
                    ...slash,
                    at: (slash.at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n,
                  });
                  return;
                }
                if (
                  (e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.metaKey &&
                    !e.ctrlKey) ||
                  e.key === 'Tab'
                ) {
                  e.preventDefault();
                  pickSlash(
                    slashItems[Math.min(slash.at, slashItems.length - 1)],
                  );
                  return;
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setSlash(null);
                  return;
                }
              }
              // ↵ sends (while Claude replies, queues; ⌘↵ steers).
              const how = enterAction(e, working);
              if (how) {
                e.preventDefault();
                send(text, { how });
              }
            }}
          />
          {slash && writing && (
            <MentionMenu
              up
              field={field.current}
              groups={slashGroupsNow}
              active={Math.min(slash.at, Math.max(0, slashItems.length - 1))}
              empty={`No skill or command called “${slash.query}”`}
              onPick={pickSlash}
              onHover={(at) => setSlash((x) => x && { ...x, at })}
            />
          )}
          <div className="cmp-row">
            <button
              ref={plusButton}
              type="button"
              className="icon-btn lv-chat-plus"
              aria-label="Add files, mentions and skills"
              data-tip="Add"
              aria-haspopup="menu"
              onClick={(e) => plusMenu(e.currentTarget)}
            >
              <Icon name="plus" />
            </button>
            {picked.length > 0 && mentions.length < MAX_MENTIONS && (
              <button
                type="button"
                className="chip lv-chat-sel"
                data-tip="Mention what’s selected on the canvas"
                onClick={() =>
                  setMentions((m) => [...m, ...picked].slice(0, MAX_MENTIONS))
                }
              >
                <Icon name="at" />
                <span className="lv-ellipsis">
                  {picked.length === 1
                    ? byId.get(picked[0]).name
                    : `${picked.length} selected`}
                </span>
              </button>
            )}
            {/* Whether its paid cards ask first or start on their own. */}
            <ApprovalChip user={user} chatId={current} bare />
            {/* Which Claude writes the replies, and how much it thinks. */}
            <button
              ref={modelChip}
              type="button"
              className="chip lv-chat-model"
              aria-haspopup="menu"
              data-tip={agentModelName(model, MODELS)}
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  agentModelMenu(MODELS, {
                    current: model,
                    price: (v) => holdOf(v).most && fmtCost(holdOf(v).most),
                  }),
                  setModel,
                )
              }
            >
              <svg
                className="i"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d={LOGO.claude} />
              </svg>
              <span>{agentModelName(model, MODELS)}</span>
            </button>
            <button
              ref={effortChip}
              type="button"
              className="chip lv-chat-model lv-chat-effort"
              aria-haspopup="menu"
              aria-label={`Effort: ${effortWord(effort)}`}
              data-tip={effortWord(effort)}
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  effortRows(EFFORTS, effort),
                  pickEffort,
                )
              }
            >
              <EffortBars v={effort} />
            </button>
            <span className="sp" />
            {price > 0 && (
              <span
                className="node-cost lv-price lv-chat-price"
                data-tip={`Billed to your Anthropic account for what Claude reads and writes: usually a few cents, at most ${fmtCost(price)}`}
              >
                ≤{fmtCost(price)}
              </span>
            )}
            <button
              type="submit"
              className="btn btn-primary lv-chat-send"
              aria-label="Send"
              data-tip={
                waiting
                  ? 'Queue'
                  : price
                    ? `Send · Enter · up to ${fmtCost(price)}`
                    : 'Send · Enter'
              }
              data-key={waiting ? '↵' : undefined}
              disabled={!text.trim() || sending}
              aria-busy={sending || undefined}
            >
              {sending || (waiting && !text.trim()) ? (
                <span className="spin" />
              ) : (
                <Icon name="send" />
              )}
            </button>
          </div>
          <input
            ref={files}
            type="file"
            multiple
            hidden
            accept={UPLOADS}
            onChange={(e) => {
              const list = [...e.target.files];
              e.target.value = '';
              addFiles(list);
            }}
          />
        </form>
      ) : (
        <p className="lv-chat-off">{why}</p>
      )}
    </div>
  );
}

export default memo(ChatPanel);
