import { showUrl } from '../svg.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, useUI } from '../ui.jsx';
import {
  fmtCost,
  fmtRange,
  pageText,
  Elapsed,
  clock,
  took,
  useNow,
  MakerMark,
} from '../media.jsx';
import { supabase as db } from '../supabase.js';
import { isReactText } from '../reactApp.js';
import {
  ACCOUNT_FILE,
  readTrailer,
  readAccount,
  agentSteps,
  changesOf,
  notesByFile,
  siteRows,
  readSaid,
} from '../agentReply.js';
import { versionTime } from './DesignHistory.jsx';
import { useAuth } from '../authContext.js';
import { decide } from '../approvals.js';
import {
  useApproval as useApprovals,
  ApprovalChip,
  RememberBox,
  allowChat,
} from '../Approvals.jsx';
import {
  EffortBars,
  effortRows,
  effortWordOf,
  plusItems,
  plusPick,
  useSlash,
} from '../composerBits.jsx';
import { useSkills, loadSkills } from '../skills.js';
import {
  currentModel,
  MAX_HISTORY,
  MAX_HISTORY_ITEM,
  PROVIDER_NAMES,
} from '../../../server/models.js';
import {
  MODES,
  modeOf,
  directionsOf,
  planText,
  letter,
  fixPrompt,
} from './agentModes.js';
import { scoreWord } from './pageReview.js';
import { enterAction, STEER_KEY } from '../agentQueue.js';
import { QueuedList } from '../AgentQueue.jsx';
import TaskBar from '../ChatTask.jsx';
import { Markdown } from '../markdown.jsx';
import { AgentWork, askerOf } from '../AgentWork.jsx';
import { changeOf, changeTaken, workGoing } from './workTurns.js';

/* The Design tab's agent: answers questions about the page and asks a code
   model (Claude Sonnet 5.6 unless another is picked) to change its code,
   making the change as surgical edits (find and replace; OpenAI's write the
   page whole), a new version of the page. Each message is read first
   (server/agentMedia.js): a question is answered in the thread, with
   nothing saved. A change is a paid run on the page's canvas node, so
   it asks first, in its thread above the box (as Codex and Claude do), what
   it may spend, and shows on the canvas too. The conversation is the page's
   AI edits from its version history (what was asked, and when) and the
   questions answered here. While a run works, its steps come from its live
   draft (agentReply.js): what it's reading, planning and editing, one after
   another, with the time it has taken. Once it's done it says what it
   changed, file by file in its own words, and what it cost once that's
   known. Where the editor allows (`modes`), a change can be
   planned first (a plan to read, refine and build) or made as directions
   to compare side by side, and each edit's result is looked at once it
   lands, what that finds shown under it with Fix these (agentModes.js,
   server/agentPlan.js). */

// Each mode's icon in the box (2 to 4 directions: columns, with how many).
const MODE_ICON = { edit: 'pencil', plan: 'list-checks' };
const EFFORTS = [
  ['low', 'Quick', 'Small, exact changes'],
  ['medium', 'Balanced', 'A few connected changes'],
  ['high', 'Thorough', 'Bigger changes across the page'],
];
// The model menu: a row for each maker, which picks the model under its
// name (the one in use, if it's that maker's, else its default: quick and
// exact for edits, as Sonnet 5.6 is Claude's; MiniMax's fastest) and, with
// more than one, opens them all in a column beside it (ui.jsx).
const MAKER_DEFAULT = {
  anthropic: 'claude-sonnet-5-6',
  openai: 'gpt-6.2-sol',
  google: 'gemini-4-carbon',
  meta: 'muse-spark-1.3',
  minimax: 'minimax-m3.1-flash',
};
const shortName = (m) => m.name.replace(/^Claude /, '');
// What sets a model apart from the maker's others ("Anthropic · faster").
const aside = (m) => {
  const t = m.by.split(' · ')[1];
  return t && t[0].toUpperCase() + t.slice(1);
};
// A model whose key isn't set (`off`: why) is listed, as a Code node's menu
// lists it, but can't be picked.
function modelMenu(models, current, off = () => '') {
  return [...new Set(models.map((m) => m.provider))].map((p) => {
    const own = models.filter((m) => m.provider === p);
    const ready = own.filter((m) => !off(m));
    const pick =
      ready.find((m) => m.id === current?.id) ||
      ready.find((m) => m.id === MAKER_DEFAULT[p]) ||
      ready[0] ||
      own[0];
    return {
      v: pick.id,
      label:
        p === 'google'
          ? 'Gemini'
          : PROVIDER_NAMES[p] || pick.by.split(' · ')[0],
      sub: ready.length ? shortName(pick) : off(pick).replace(/\.$/, ''),
      icon: <MakerMark endpoint={pick.endpoint} />,
      on: pick.id === current?.id,
      disabled: !ready.length,
      ...(own.length > 1 &&
        ready.length > 0 && {
          items: own.map((m) => ({
            v: m.id,
            label: m.name,
            sub: off(m) ? off(m).replace(/\.$/, '') : aside(m),
            on: m.id === current?.id,
            disabled: !!off(m),
          })),
        }),
    };
  });
}
const read = (k, d) => {
  try {
    return localStorage.getItem(k) || d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private window */
  }
};

// Runs watched here this session, the newest few, by job: what was asked
// and when, what it held, what it started from and its steps, and the
// editor's agent that ran it (`scope`, its `load`), so what a run did is
// still told when the panel or the file opens again.
const watched = new Map();
const MAX_WATCHED = 24;
// The `seed` each editor's composer has taken already.
const seeded = new WeakMap();
// What's typed and attached for each editor's next message, kept while
// its panel is put away (the Design tab, Version history) and back with it.
const drafts = new WeakMap();

/* What went with each message run (its `ctx`: the layer selected, the
   pictures attached to it and those wired into the node it looked at),
   kept by job in this browser, so a request's bubble still shows them when
   the file opens again. The runs themselves keep only the prompt. */
const SENT_KEY = 'fil.design.sent';
const MAX_SENT = 160;
const sentAll = () => {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
let sentCache = null;
/** What was sent with run `jobId`, if this browser kept it. */
export const sentWith = (jobId) => (sentCache ||= sentAll())[jobId] || null;
/** Keeps what was sent with run `jobId` (`ctx`), as small as it shows. */
export function keepSent(jobId, ctx) {
  if (!jobId || !ctx || (!ctx.layer && !ctx.pics?.length)) return;
  const all = (sentCache ||= sentAll());
  all[jobId] = {
    ...(ctx.layer
      ? {
          layer: {
            name: String(ctx.layer.name || '').slice(0, 80),
            path: String(ctx.layer.path || '').slice(0, 300),
          },
        }
      : {}),
    ...(ctx.pics?.length
      ? {
          pics: ctx.pics.slice(0, 16).map((p) => ({
            id: p.id,
            name: String(p.name || '').slice(0, 80),
            ...(p.attached ? { attached: true } : {}),
            ...(p.looked ? { looked: true } : {}),
          })),
        }
      : {}),
    t: Date.now(),
  };
  const keys = Object.keys(all);
  if (keys.length > MAX_SENT)
    keys
      .sort((a, b) => (all[a].t || 0) - (all[b].t || 0))
      .slice(0, keys.length - MAX_SENT)
      .forEach((k) => delete all[k]);
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(all));
  } catch {
    /* private window, or full: it's kept for this session only */
  }
}

// Pictures shown in a bubble before "+N".
const PICS_SHOWN = 4;
/** The pictures wired into the node, in the box: not sent with each
    message, as attached ones are, but known to the agent by name, and
    looked at when a message needs one. */
function OnCanvas({ pictures }) {
  if (!pictures?.length) return null;
  const names = pictures.map((p) => p.name).filter(Boolean);
  return (
    <span
      className="dz-with-canvas"
      data-tip={`${names.length ? names.slice(0, 6).join(', ') + (names.length > 6 ? ', …' : '') + ' · ' : ''}Wired into this page on the canvas. The agent knows each by its name, and looks at one when your message needs it.`}
    >
      <span className="dz-with-stack" aria-hidden="true">
        {pictures.slice(0, 3).map((p) => (
          <span key={p.id}>
            {p.thumb ? (
              <img src={p.thumb} alt="" draggable={false} />
            ) : (
              <Icon name="image" />
            )}
          </span>
        ))}
      </span>
      <span>{pictures.length} on canvas</span>
    </span>
  );
}
/** What goes with a message: the pictures attached to it, then those
    wired into the node it looked at (`pics`, each { id, name, thumb,
    attached, looked }, the thumb looked up again by `pictureOf` when it
    wasn't kept) and the layer selected (`layer`: { name, path }). In a
    request's bubble, and in the box (`box`), where an attached one can be
    taken out (`onRemove`) and each on its way (`adding`) shows. */
function SentWith({
  ctx,
  pictureOf,
  box = false,
  adding = 0,
  onRemove = null,
  children,
}) {
  const pics = (ctx?.pics || []).map((p) =>
    p.thumb && p.name ? p : { ...p, ...(pictureOf?.(p.id) || {}) },
  );
  if (!pics.length && !adding && !ctx?.layer && !children) return null;
  // In the box every attached one shows, to be taken out.
  const keep = box
    ? Math.max(PICS_SHOWN, pics.filter((p) => p.attached).length + adding + 1)
    : PICS_SHOWN;
  const more = pics.length + adding - keep;
  const shown = pics.slice(
    0,
    Math.max(0, (more > 0 ? keep - 1 : keep) - adding),
  );
  const pic = (p) => (
    <span
      key={p.id}
      className={'dz-with-pic' + (p.attached ? ' is-attached' : '')}
      data-tip={
        p.attached
          ? `${p.name || 'A picture'} · attached to ${box ? 'this message' : 'it'}`
          : p.looked
            ? `${p.name || 'A picture'} · wired into this page on the canvas, looked at for this`
            : p.name || 'A picture wired into this page'
      }
    >
      {p.thumb ? (
        <img src={p.thumb} alt="" draggable={false} />
      ) : (
        <Icon name="image" />
      )}
      {box && p.attached && onRemove && (
        <button
          type="button"
          className="dz-with-x"
          aria-label={`Don’t send ${p.name || 'this picture'}`}
          onClick={() => onRemove(p.id)}
        >
          <Icon name="x" />
        </button>
      )}
    </span>
  );
  return (
    <div className={'dz-with' + (box ? ' is-box' : '')}>
      {shown.filter((p) => p.attached).map(pic)}
      {Array.from({ length: adding }, (_, i) => (
        <span
          key={'adding-' + i}
          className="dz-with-pic is-adding"
          data-tip="Attaching…"
        >
          <span className="spin" />
        </span>
      ))}
      {shown.filter((p) => !p.attached).map(pic)}
      {more > 0 && (
        <span
          className="dz-with-more"
          data-tip={
            pics
              .slice(shown.length)
              .map((p) => p.name)
              .filter(Boolean)
              .join(', ') || `${more + 1} more pictures`
          }
        >
          +{more + 1}
        </span>
      )}
      {ctx?.layer && !box && (
        <span
          className="dz-with-layer"
          data-tip={ctx.layer.path || ctx.layer.name}
        >
          <Icon name="pointer" />
          <span>{ctx.layer.name}</span>
        </span>
      )}
      {children}
    </div>
  );
}
/** A request in the thread, as it was sent: what went with it, then its
    words. */
function Ask({ text, ctx, pictureOf }) {
  return (
    <div className="dz-ask">
      <SentWith ctx={ctx} pictureOf={pictureOf} />
      <p>{text}</p>
    </div>
  );
}

const ACTIVE = ['submitting', 'queued', 'in_progress', 'saving'];

/** "1 picture", "2 pictures and a video": what a request makes. */
export function mediaCount(items = []) {
  const pics = items.filter((x) => x.kind !== 'video').length,
    vids = items.length - pics;
  const n = (k, one, many) => (k === 1 ? `a ${one}` : `${k} ${many}`);
  return [
    pics && n(pics, 'picture', 'pictures'),
    vids && n(vids, 'video', 'videos'),
  ]
    .filter(Boolean)
    .join(' and ');
}

/** The question in the thread: what the run does (the edit and each
    picture and video it makes, with their prices), what it may spend in
    all, and Edit or Cancel (Enter or Esc). A request for
    pictures alone makes them, with no edit; one for a new page of the site
    (`q.page`: { name, prompt }) makes that page instead. Deleting a page
    of the site (`q.remove`: { name, here: the one shown }) is free: Delete
    or Cancel. */
function Approval({ q, noun }) {
  const user = useAuth()?.user;
  const a = useApprovals(user, q.chat);
  const card = useRef(null);
  const yes = useRef(null);
  const media = q.media || [];
  const page = q.page || null;
  const gone = q.remove || null;
  // Claude working on it with Fil's tools first (server/designChat.js).
  const working = !!q.work;
  const edit = !page && !gone && !working && (q.editing ?? q.edit !== 0);
  // Directions to compare: an edit each, at one price asked once.
  const vary = q.variants || 0;
  const things = mediaCount(media);
  // "Don't ask again on this page", ticked: approved that way, its paid
  // runs stop asking (approvals.js), as the chat's cards do.
  const [keep, setKeep] = useState(true);
  const go = () => {
    if (!gone && keep && a.mode === 'ask') allowChat(user, q.chat);
    q.answer(true);
  };
  // In view before Enter can approve it: never a run whose price is out
  // of sight.
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest' });
    yes.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={card}
      className="dz-approve"
      role="group"
      aria-label={gone ? `Delete the ${gone.name} page` : 'Approve this run'}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          q.answer(false);
        }
      }}
    >
      <div className="dz-approve-h">
        <Icon name={gone ? 'trash' : 'bolt'} />
        <b>
          {gone
            ? `Delete the ${gone.name} page?`
            : working
              ? 'Work on this with Fil’s tools?'
              : page
                ? `Make the ${page.name} page with ${q.model}?`
                : vary
                  ? `Make ${vary} directions with ${q.model}?`
                  : edit
                    ? `Edit this ${noun} with ${q.model}?`
                    : `Make ${things}?`}
        </b>
      </div>
      <p>
        {gone
          ? `It comes off the canvas and out of Pages, and the links to it leave the site’s navigation${gone.here ? '; the home page opens here' : ''}. Undo in the message that follows, or on the canvas, brings it back, and its file stays in your library. Nothing is spent.`
          : working
            ? `This needs more than the ${noun}: Claude reads it and the canvas around it, searches the web, uses skills and makes what it needs on the canvas, in as many steps as it takes. A change to the ${noun} it asks for comes next, as this ${noun}’s edit, asked here too.`
            : page
              ? `A new page of this site, made from its design system, components and data: the same header and footer, with a link in its navigation. It goes in Pages at the top left, and in the site’s node on the canvas, a tile of its own.`
              : vary
                ? `Each is an edit of its own, made side by side and kept apart from the ${noun}. Compare them on the stage and use one: the ${noun} stays as it is until you do.`
                : !edit
                  ? `${media.length > 1 ? 'Each goes' : 'It goes'} in place of the one it replaces when it’s made, and shows on the canvas too. You can undo it.`
                  : media.length
                    ? `It changes the code where it needs to, makes ${things} for it, and saves a new version you can undo or restore.`
                    : 'It changes the code where it needs to and saves a new version you can undo or restore.'}
      </p>
      {page && (
        <ul className="dz-plan" aria-label="What it makes">
          <li>
            <Icon name="file" />
            <span className="dz-plan-t">
              <b>{page.name}</b>
              <small>{q.model}</small>
              <span className="dz-plan-p">{page.prompt}</span>
            </span>
            <span className="dz-plan-c">{fmtRange(q.minimum, q.maximum)}</span>
          </li>
        </ul>
      )}
      {media.length > 0 && (
        <ul className="dz-plan" aria-label="What it makes">
          {edit && (
            <li>
              <Icon name="code" />
              <span className="dz-plan-t">
                <b>The edit</b>
                <small>{q.model}</small>
              </span>
              <span className="dz-plan-c">{fmtRange(q.editMin, q.edit)}</span>
            </li>
          )}
          {media.map((x) => (
            <li key={x.mark}>
              <Icon name={x.kind === 'video' ? 'film' : 'image'} />
              <span className="dz-plan-t">
                <b>{x.name}</b>
                <small>{x.model.name}</small>
                <span className="dz-plan-p">{x.prompt}</span>
              </span>
              <span className="dz-plan-c">{fmtCost(x.cost)}</span>
            </li>
          ))}
        </ul>
      )}
      {!gone && (
        <p className="dz-approve-cost">
          <b>{fmtRange(q.minimum, q.maximum)}</b>
          {(media.length > 0 && edit) || vary ? ' in all' : ''}.
          {q.minimum < q.maximum
            ? ' You pay for what it uses, never more than the most.'
            : ''}
        </p>
      )}
      <div className="dz-approve-row">
        <button
          ref={yes}
          type="button"
          className={'btn btn-sm ' + (gone ? 'btn-danger' : 'btn-primary')}
          onClick={go}
        >
          {gone
            ? 'Delete page'
            : working
              ? 'Start'
              : page
                ? 'Make page'
                : vary
                  ? `Make ${vary} directions`
                  : edit
                    ? `Edit ${noun}`
                    : media.length > 1
                      ? 'Make them'
                      : `Make ${media[0]?.kind === 'video' ? 'video' : 'picture'}`}
          <kbd>↵</kbd>
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => q.answer(false)}
        >
          Cancel
          <kbd>Esc</kbd>
        </button>
      </div>
      {!gone && q.chat && (
        <RememberBox
          a={a}
          why={decide(a, q.maximum, q.left ?? Infinity).why}
          left={q.left ?? 0}
          keep={keep}
          setKeep={setKeep}
          where="on this page"
        />
      )}
    </div>
  );
}
/** A run's cost, as it was approved (`auto`: started without asking,
    approvals.js). */
function Approved({ q }) {
  return (
    <small className="dz-approved">
      <Icon name="check" />
      {q.variants ? `${q.variants} directions, ` : ''}
      {fmtRange(q.minimum, q.maximum)}, {q.auto ? 'auto-approved' : 'approved'}
    </small>
  );
}
/** A plan written first (plan mode): what the edit will do, step by step,
    with any question it has; Build it runs it at an edit's price, asked
    first; a reply in the box refines it. */
function Planned({ a, disabled, cost, onBuild }) {
  const p = a.plan;
  return (
    <div className="dz-said dz-plan-card">
      <div className="dz-said-h">
        <span className="dz-said-i" aria-hidden="true">
          <Icon name="list-ol" />
        </span>
        <span className="dz-run-who">
          <b>Plan</b>
          <small>{versionTime(a.at)} · nothing changed yet</small>
        </span>
      </div>
      <div className="dz-said-b">
        {p.summary && <p>{p.summary}</p>}
        <ol className="dz-steps-plan">
          {p.steps.map((x, i) => (
            <li key={i}>
              <b>{x.title}</b>
              {x.detail && <span>{x.detail}</span>}
            </li>
          ))}
        </ol>
        {p.questions?.length > 0 && (
          <ul className="dz-plan-qs" aria-label="Questions">
            {p.questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        )}
      </div>
      {a.built ? (
        <small className="dz-plan-built">
          <Icon name="check" />
          Built
        </small>
      ) : (
        <div className="dz-plan-go">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={disabled}
            onClick={onBuild}
          >
            Build it
          </button>
          <small>{cost} · or reply to change the plan</small>
        </div>
      )}
    </div>
  );
}
/** Directions compared for a change: each one's name and how its run is
    going, Compare to see them side by side, and which was used. */
function Directions({ v, state, open, onCompare, onPutAway }) {
  const sts = v.list.map((d) => state(d.jobId));
  const done = sts.filter(
    (st) => st?.status === 'completed' && st.asset,
  ).length;
  const live = sts.some((st) => !st || ACTIVE.includes(st.status));
  useNow(live ? 1000 : 3600000);
  const used = v.picked ? v.list.findIndex((d) => d.jobId === v.picked) : -1;
  return (
    <div className={'dz-vary-card' + (v.closed ? ' is-closed' : '')}>
      <div className="dz-said-h">
        <span className="dz-said-i" aria-hidden="true">
          <Icon name="layers" />
        </span>
        <span className="dz-run-who">
          <b>
            {used >= 0
              ? `Used ${letter(used)}, ${v.list[used].name}`
              : v.closed
                ? 'Put away'
                : live
                  ? `Making ${v.list.length} directions`
                  : `${v.list.length} directions to compare`}
          </b>
          <small>
            {used >= 0 || v.closed
              ? `${v.list.length} directions compared`
              : `${done} of ${v.list.length} ready`}
          </small>
        </span>
      </div>
      <ul className="dz-vary-list">
        {v.list.map((d, i) => {
          const st = sts[i];
          const bad = FAILED.includes(st?.status);
          return (
            <li
              key={d.jobId}
              className={v.picked === d.jobId ? 'is-used' : undefined}
            >
              <span className="dz-vary-l">{letter(i)}</span>
              <span className="dz-vary-t">
                <b>{d.name}</b>
                <small>
                  {bad
                    ? 'Couldn’t be made'
                    : st?.status === 'completed'
                      ? v.picked === d.jobId
                        ? 'Used'
                        : 'Ready'
                      : 'Making it…'}
                </small>
              </span>
              {!bad && !v.closed && st?.status !== 'completed' && (
                <span className="dz-run-spin" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ul>
      {!v.picked && !v.closed && (
        <div className="dz-plan-go">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={onCompare}
            disabled={!open && !done}
          >
            Compare
          </button>
          <button type="button" className="btn btn-sm" onClick={onPutAway}>
            Put away
          </button>
        </div>
      )}
    </div>
  );
}
/** What the look at an edit's result saw (server/agentPlan.js): looking,
    that it holds up, or what's wrong with Fix these. Two or more findings
    are each ticked to start; Fix these mends the ticked ones and leaves
    the rest (`onFix(left)`), and once it's sent `l.left` keeps them. */
function Looked({ l, disabled, onFix }) {
  const [skip, setSkip] = useState([]);
  if (!l) return null;
  if (l.checking)
    return (
      <div className="dz-look is-checking" role="status">
        <span className="dz-run-spin" aria-hidden="true" />
        Checking the result at desktop and phone widths…
      </div>
    );
  if (l.error)
    return (
      <div className="dz-look is-off">
        <Icon name="eye-off" />
        <span>
          Couldn’t check the result: {String(l.error).replace(/\.$/, '')}.
        </span>
      </div>
    );
  if (l.ok)
    return (
      <div className="dz-look is-ok">
        <Icon name="check" />
        <span>
          <b>Checked</b>{' '}
          {l.summary || 'It did what was asked, and nothing looks broken.'}
        </span>
      </div>
    );
  const left = l.fixed
    ? l.left || []
    : skip.filter((x) => l.issues.includes(x));
  const ticking = l.issues.length > 1;
  const fixing = l.issues.length - left.length;
  return (
    <div className="dz-look is-found">
      <div className="dz-look-h">
        <Icon name="eye" />
        <span>
          <b>
            The check found{' '}
            {l.issues.length === 1 ? 'something' : `${l.issues.length} things`}
          </b>
          {l.summary && <small>{l.summary}</small>}
        </span>
      </div>
      {ticking ? (
        <ul className="dz-look-picks">
          {l.issues.map((x, i) => (
            <li key={i}>
              <label className={left.includes(x) ? 'is-left' : undefined}>
                <input
                  type="checkbox"
                  checked={!left.includes(x)}
                  disabled={!!l.fixed}
                  onChange={(e) =>
                    setSkip((s) =>
                      e.target.checked ? s.filter((y) => y !== x) : [...s, x],
                    )
                  }
                />
                <span>{x}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <ul>
          {l.issues.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
      {l.fixed ? (
        <small className="dz-plan-built">
          <Icon name="check" />
          {left.length
            ? `Fix sent for ${fixing} of ${l.issues.length}`
            : 'Fix sent'}
        </small>
      ) : (
        <button
          type="button"
          className="btn btn-sm"
          disabled={disabled || !fixing}
          onClick={() => onFix(left)}
        >
          {fixing === 1 ? 'Fix this' : 'Fix these'}
        </button>
      )}
    </div>
  );
}
/** A new page of the site the agent was asked for (`p`: { name, page,
    about, read }), as it's made: `st.state` 'making' (since `p.at`), 'done'
    (opened with `onOpen`), 'gone' (no longer on the canvas) or 'bad'
    (`st.error`). One it deleted (`p.removed`): deleted, or why it wasn't
    (`p.error`). */
function PageMade({ p, st, onOpen }) {
  if (p.removed)
    return (
      <div className={'dz-did' + (p.error ? ' missed' : '')}>
        <Icon name={p.error ? 'warn' : 'trash'} />
        <span>
          {p.error
            ? `Didn’t delete the ${p.name} page`
            : `Deleted the ${p.name} page`}
          <small>
            {p.error ||
              'Off the canvas and out of Pages, its links gone from the navigation · Undo on the canvas brings it back'}
          </small>
        </span>
      </div>
    );
  const state = st?.state || 'making';
  const bad = state === 'bad';
  return (
    <div className={'dz-did' + (bad ? ' missed' : '')}>
      {state === 'making' ? (
        <span className="spin" aria-hidden="true" />
      ) : (
        <Icon name={bad ? 'warn' : 'check'} />
      )}
      <span>
        {bad
          ? `Didn’t make the ${p.name} page`
          : state === 'making'
            ? `Making the ${p.name} page…`
            : `Made the ${p.name} page`}
        <small>
          {bad
            ? st.error || 'It couldn’t be made.'
            : state === 'gone'
              ? 'It’s no longer on the canvas'
              : state === 'making'
                ? `${p.model ? `${p.model} · ` : ''}it’s in Pages and in the site’s node on the canvas while it’s made`
                : `In Pages, and in the site’s node on the canvas`}
        </small>
        {/* The skills and links it read for the page (server/agentMedia.js). */}
        {p.read?.length > 0 && (
          <span className="dz-did-read">
            <Icon name="book" />
            {readSaid(p.read)}
          </span>
        )}
        {p.about && <span className="dz-did-note">{p.about}</span>}
        {/* What else was asked with it, sent to that page's agent. */}
        {p.also && (
          <span className="dz-did-also">
            {p.also.here
              ? 'Also asked here, sent below: '
              : `Also asked on ${p.also.on}, waiting in its agent: `}
            {p.also.text}
            {!p.also.here && p.also.key && onOpen && (
              <button
                type="button"
                className="dz-also-open"
                onClick={() => onOpen(p.also.key)}
              >
                Open {p.also.on}
              </button>
            )}
          </span>
        )}
      </span>
      {state === 'done' && onOpen && (
        <button
          type="button"
          className="dz-run-view"
          data-tip={`Open ${p.name} here`}
          onClick={() => onOpen(p.page)}
        >
          Open
        </button>
      )}
    </div>
  );
}
const FAILED = ['failed', 'nsfw', 'canceled', 'cancelled', 'unknown'];
/** Where a message just sent is (the editor's `planning`): being read,
    priced, or, once approved, starting. */
const stageText = (p) =>
  p.stage === 'start'
    ? 'Starting…'
    : p.stage === 'price'
      ? 'Working out what it costs…'
      : p.stage === 'plan'
        ? 'Writing a plan…'
        : p.stage === 'directions'
          ? 'Working out directions…'
          : 'Reading your message…';
/** The pictures and videos a request makes, as they're made: each one's
    picture once it's there, where it went (the page, or the canvas when
    the edit left it nowhere to go), or why it wasn't made. `status(x)` is
    its run's ({ status, error, asset }). `before`: asked for before the file
    opened this time, so a run the canvas no longer lists isn't starting:
    it's on the canvas, as it went. */
function MediaList({ items, status, waiting = false, before = false }) {
  const gone = (st) =>
    before && !st?.asset && (!st || st.status === 'submitting');
  const live = items.some((x) => {
    const st = status(x);
    return !x.error && !st?.asset && !FAILED.includes(st?.status) && !gone(st);
  });
  useNow(live ? 1000 : 3600000);
  return (
    <ul className="dz-made" aria-label="Pictures and videos">
      {items.map((x) => {
        const st = status(x);
        const bad =
          x.error ||
          (FAILED.includes(st?.status) &&
            (st.error ||
              (st.status === 'nsfw'
                ? 'Held back by the model’s safety check'
                : st.status.startsWith('cancel')
                  ? 'Canceled'
                  : 'It couldn’t be made')));
        const done = !bad && st?.asset;
        const off = !bad && !done && gone(st);
        const where = x.lost
          ? 'On the canvas beside the page'
          : x.placed
            ? 'In the page'
            : waiting
              ? 'Made · goes in with the edit'
              : 'Going in…';
        return (
          <li
            key={x.mark}
            className={
              'dz-made-i ' +
              (bad ? 'is-bad' : done || off ? 'is-done' : 'is-work')
            }
          >
            <span className="dz-made-th" aria-hidden="true">
              {done &&
              x.kind !== 'video' &&
              (st.asset.thumb || st.asset.url) ? (
                <img src={st.asset.thumb || st.asset.url} alt="" />
              ) : (
                <Icon name={x.kind === 'video' ? 'film' : 'image'} />
              )}
            </span>
            <span className="dz-made-t">
              <b>{x.name}</b>
              <small>
                {bad ||
                  (done || off
                    ? where
                    : st?.status && st.status !== 'submitting'
                      ? `${x.model.name} is making it`
                      : 'Starting…')}
              </small>
            </span>
            <span className="dz-made-s" aria-hidden="true">
              {bad ? (
                <Icon name="warn" />
              ) : done ? (
                <Icon name="check" />
              ) : off ? null : (
                <span className="dz-run-spin" />
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
const POLL = 900;
// How much of a draft's end is read for its progress (progressTrailer).
const TAIL = 12000;
const fileName = (p) =>
  String(p || '')
    .split('/')
    .pop();
/** A file's text from the library. */
async function fileText(path) {
  const { data, error } = await db.storage.from('library').download(path);
  if (error || !data) throw error || new Error('That file isn’t there.');
  return data.text();
}

/** How far run `jobId` has got, from the end of its live draft, while it
    runs: { progress, drafted, whole }. `drafted` once the draft has moved;
    `whole` when it stops saying (the reply is writing the whole file).
    Until there's a draft it stays empty, and the steps are the plain
    phases. */
const NONE = { progress: null, drafted: false, whole: false };
function useProgress(jobId) {
  const [got, setGot] = useState(NONE);
  useEffect(() => {
    setGot(NONE);
    if (!jobId || !db) return;
    let on = true,
      total = -1,
      start = -1,
      had = false,
      last = '',
      timer = 0;
    const tick = async (again = false) => {
      if (document.hidden) {
        timer = setTimeout(tick, POLL);
        return;
      }
      // Only its length the first time, then from near its end.
      const { data, error } = await db.rpc('job_draft', {
        job: jobId,
        after: total < 0 ? 1e9 : Math.max(0, total - TAIL),
      });
      if (!on) return;
      const row = !error && data?.[0];
      if (row) {
        const first = total < 0,
          moved = row.total !== total;
        total = row.total;
        if (start < 0) start = row.total;
        if (first) {
          timer = setTimeout(() => tick(true), 0);
          return;
        }
        const p = readTrailer(row.html);
        if (p) {
          had = true;
          const said = JSON.stringify(p);
          if (said !== last)
            setGot({ progress: p, drafted: true, whole: false });
          last = said;
        } else if (moved && !again) {
          // It changed past where this read began: once more, from its end.
          timer = setTimeout(() => tick(true), 0);
          return;
        } else
          setGot((g) => ({
            ...g,
            drafted: g.drafted || row.total !== start,
            whole: had,
          }));
      }
      timer = setTimeout(tick, POLL);
    };
    tick();
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [jobId]);
  return got;
}

/** What a finished run did, read once: its files before and after (the
    lines each changed), and what the agent said (its account beside the
    file, or its summary as the run's note). Kept on the run. */
function useAccount(run, st) {
  const [, bump] = useState(0);
  const out = st?.asset;
  useEffect(() => {
    if (!run || !out || run.result || run.reading) return;
    const dir = out.storage_path.replace(/[^/]+$/, '');
    run.reading = Promise.all([
      run.before != null
        ? run.before
        : run.from?.storage_path
          ? fileText(run.from.storage_path)
          : null,
      out.url
        ? pageText({ id: out.id, url: out.url }).catch(() =>
            fileText(out.storage_path),
          )
        : fileText(out.storage_path),
      fileText(dir + ACCOUNT_FILE).then(readAccount, () => null),
    ])
      .then(([before, after, account]) => {
        const changes =
          before == null
            ? null
            : changesOf(before, after, { app: isReactText(after) });
        run.result = { changes, account };
        run.before = null;
      })
      .catch(() => {
        run.result = { changes: null, account: null };
      })
      .finally(() => {
        run.reading = null;
        bump((n) => n + 1);
      });
  }, [run, out]);
  return run?.result || null;
}

/** A line of text that rolls to its new value, as a slot machine's reel. */
function Reel({ text }) {
  const [list, setList] = useState(() => [{ text, k: 0 }]);
  useEffect(() => {
    setList((l) =>
      l.at(-1).text === text ? l : [l.at(-1), { text, k: l.at(-1).k + 1 }],
    );
  }, [text]);
  useEffect(() => {
    if (list.length < 2) return;
    const t = setTimeout(() => setList((l) => l.slice(-1)), 520);
    return () => clearTimeout(t);
  }, [list]);
  return (
    <span className="dz-reel">
      {list.map((x, i) => (
        <span
          key={x.k}
          className={list.length > 1 ? (i ? 'in' : 'out') : undefined}
          aria-hidden={i < list.length - 1 || undefined}
        >
          {x.text}
        </span>
      ))}
    </span>
  );
}

/** The steps of a run, finished ones ticked and the one it's on rolling in. */
function Steps({ steps }) {
  return (
    <ol className="dz-steps">
      {steps.map((s, i) => {
        const label = s.count ? `${s.label} · ${s.count} edits` : s.label;
        return (
          <li key={i} className={'dz-step is-' + s.state}>
            <span className="dz-step-i" aria-hidden="true">
              {s.state === 'done' ? (
                <Icon name="check" />
              ) : (
                <span className="dz-step-ring" />
              )}
            </span>
            <span className="dz-step-t">
              {s.state === 'active' ? (
                <Reel text={label} />
              ) : (
                <span className="dz-step-l">{label}</span>
              )}
              {s.sub && <small>{s.sub}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** What a finished run cost: what the model used, once that's known, and
    "Settling…" until then (it holds the most it may cost while it runs). */
function costOf(run, job, now) {
  if (!job) return null;
  const charge = job.credits ?? 0,
    held = run.held || charge;
  // What it will come to, from what the model used (settleCredits).
  const usd = job.usage?.usd;
  const due = usd == null ? null : Math.ceil(usd * 100 - 1e-6);
  if (charge >= held && held && due != null && due < held) {
    const since = Date.parse(job.updated_at || job.created_at) || now;
    if (now - since < 90000) return { settling: true, text: 'Settling…' };
    return { text: `Cost ${fmtCost(due)}` };
  }
  return charge ? { text: `Cost ${fmtCost(charge)}` } : null;
}

// The site's parts an edit can change besides its page (agentReply.js
// siteRows): their names and icons.
const SITE_PART = {
  data: { name: 'Site data', icon: 'database', tip: 'Open the site’s data' },
  system: {
    name: 'Design system',
    icon: 'palette',
    tip: 'Open the design system',
  },
};

/** A finished run told in full: what it did in its own words, the files it
    changed (each with its lines added and removed, opening its module) and
    the site's data and design system when it changed them (each opening
    there), the steps it took and what it cost. */
function DoneRun({
  run,
  st,
  row,
  noun,
  changed,
  onSelect,
  onView,
  onBefore,
  onOpenPart,
}) {
  const result = useAccount(run, st);
  const [open, setOpen] = useState(false);
  const cost = costOf(run, st.job, Date.now());
  useNow(cost?.settling ? 5000 : 3600000);
  const secs = took(st.job, st.asset);
  const account = result?.account || null;
  const summary = account?.summary || st.job?.note || '';
  const { files, other } = notesByFile(result?.changes || [], account);
  const parts = siteRows(account);
  const app = noun === 'app';
  const opens = (path) =>
    app && !!onSelect && changed?.some((c) => c.id === path);
  const steps = run.steps?.filter((s) => s.label !== 'Starting') || [];
  return (
    <div className="dz-run is-done">
      <div className="dz-run-h">
        <span className="dz-run-ok" aria-hidden="true">
          <Icon name="check" />
        </span>
        <span className="dz-run-who">
          <b>
            {parts.length && result?.changes && !result.changes.length
              ? 'Changed the site'
              : `Edited the ${noun}`}
          </b>
          <small>
            {versionTime(
              st.asset?.created_at || row?.at || new Date().toISOString(),
            )}
            {secs != null && !steps.length ? ` · took ${clock(secs)}` : ''}
            {run.model ? ` · ${run.model}` : ''}
          </small>
        </span>
        {/* The page as it was before this edit, and as the edit left it. */}
        {onBefore && (
          <button
            type="button"
            className="dz-run-view"
            data-tip={`The ${noun} as it was before this edit`}
            onClick={onBefore}
          >
            Before
          </button>
        )}
        {onView && row && (
          <button
            type="button"
            className="dz-run-view"
            data-tip="The version this edit made"
            onClick={() => onView(row)}
            disabled={!row.assetId}
          >
            View
          </button>
        )}
      </div>
      {steps.length > 0 && (
        <button
          type="button"
          className="dz-run-more"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {secs != null ? `Worked for ${clock(secs)} · ` : ''}
          {steps.length} {steps.length === 1 ? 'step' : 'steps'}
          <Icon name={open ? 'chev-u' : 'chev-d'} />
        </button>
      )}
      {open && (
        <Steps
          steps={steps.map((s) => ({
            ...s,
            state: 'done',
            sub: s.sub === summary ? '' : s.sub,
          }))}
        />
      )}
      {!result && st.asset && (
        <span className="dz-run-wait">Reading what changed…</span>
      )}
      {summary && <p className="dz-run-sum">{summary}</p>}
      {(files.length > 0 || parts.length > 0) && (
        <ul className="dz-run-files" aria-label="What changed">
          {files.map((f) => {
            const body = (
              <>
                <Icon
                  name={
                    !f.path
                      ? 'file'
                      : /\.css$/.test(f.path)
                        ? 'palette'
                        : /\.json$/.test(f.path)
                          ? 'database'
                          : 'code'
                  }
                />
                <span className={'dz-run-fname' + (f.path ? '' : ' is-whole')}>
                  {f.path ? fileName(f.path) : `This ${noun}`}
                </span>
                {f.added && <em className="dz-run-tag">new</em>}
                {f.removed && <em className="dz-run-tag is-gone">removed</em>}
                <span
                  className="dz-run-delta"
                  aria-label={`${f.add} lines added, ${f.del} removed`}
                >
                  {f.add > 0 && <ins>+{f.add}</ins>}
                  {f.del > 0 && <del>−{f.del}</del>}
                </span>
              </>
            );
            return (
              <li key={f.path || 'page'}>
                {opens(f.path) ? (
                  <button
                    type="button"
                    className="dz-run-file"
                    data-tip={`Open ${f.path}`}
                    onClick={() => onSelect(f.path)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className="dz-run-file" data-tip={f.path || undefined}>
                    {body}
                  </div>
                )}
                {f.says && (
                  <p className="dz-run-says">
                    {f.added
                      ? f.says.replace(/^new\b\s*[:—–-]?\s*/i, '')
                      : f.says}
                  </p>
                )}
              </li>
            );
          })}
          {parts.map((p) => {
            const part = SITE_PART[p.kind];
            const body = (
              <>
                <Icon name={part.icon} />
                <span className="dz-run-fname is-whole">{part.name}</span>
                <span className="dz-run-delta is-count">
                  {p.count} {p.count === 1 ? 'change' : 'changes'}
                </span>
              </>
            );
            return (
              <li key={p.kind}>
                {onOpenPart ? (
                  <button
                    type="button"
                    className="dz-run-file"
                    data-tip={part.tip}
                    onClick={() => onOpenPart(p.kind)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className="dz-run-file">{body}</div>
                )}
                {p.says && <p className="dz-run-says">{p.says}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {other.length > 0 && (
        <ul className="dz-run-notes">
          {other.map((n, i) => (
            <li key={i}>
              {n.part && <b>{n.part}</b>}
              {n.part && ' — '}
              {n.says}
            </li>
          ))}
        </ul>
      )}
      {!app && changed?.length > 0 && (
        <div className="dz-changed">
          <small>Changed layers</small>
          {changed.map((c) => (
            <button key={c.id} type="button" onClick={() => onSelect(c.id)}>
              <Icon name="pointer" />
              {c.name}
            </button>
          ))}
        </div>
      )}
      {cost && (
        <div className="dz-run-f">
          <span
            className={'dz-run-cost' + (cost.settling ? ' is-settling' : '')}
            role="status"
          >
            {cost.text}
          </span>
        </div>
      )}
    </div>
  );
}

/** The run at work: its steps as they come, how long it has taken, Cancel.
    `onGrow` keeps a new step in view. `stop` is where a Cancel is: asked
    (`canceling`), turned down by a model that can't stop a run once it's
    started (`cantStop`), or failed (`why`). */
function WorkingRun({ run, st, noun, stop = {}, onCancel, onGrow }) {
  const got = useProgress(run.jobId);
  const now = useNow(1000);
  const since = st.job?.created_at || run.started;
  const steps = agentSteps({
    status: st.status,
    progress: got.progress,
    whole: got.whole,
    drafted: got.drafted,
    elapsed: (now - Date.parse(since)) / 1000,
    noun,
    focus: run.focusName,
    // The skills and links its planner read first (server/agentMedia.js).
    read: run.read || [],
  });
  run.steps = steps;
  const n = got.progress?.n || 0;
  const count = steps.length + (steps.at(-1)?.sub ? 0.5 : 0);
  useEffect(() => {
    onGrow();
  }, [count, onGrow]);
  return (
    <div className="dz-run is-working">
      <div className="dz-run-h">
        <span className="dz-run-spin" aria-hidden="true" />
        <span className="dz-run-who">
          <b>Editing the {noun}</b>
          <small>
            {run.model}
            {n > 0 ? ` · ${n} edit${n === 1 ? '' : 's'} so far` : ''}
          </small>
        </span>
        {/* Not read out each second. */}
        <span className="dz-run-time" aria-hidden="true">
          <Elapsed since={since} />
        </span>
      </div>
      <Steps steps={steps} />
      {(stop.cantStop || stop.why) && (
        <small
          className={'dz-run-note' + (stop.why ? ' is-bad' : '')}
          role="status"
        >
          {stop.cantStop
            ? `${run.model} can’t stop once it’s started. It finishes the edit, which you can undo.`
            : stop.why}
        </small>
      )}
      {/* (Nothing to hold or cancel: no foot.) */}
      {(run.held > 0 || !stop.cantStop) && (
        <div className="dz-run-f">
          <span className="dz-run-hold">
            {run.held ? `Up to ${fmtCost(run.held)}` : ''}
          </span>
          {!stop.cantStop && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onCancel}
              disabled={!!stop.canceling}
              aria-busy={stop.canceling || undefined}
            >
              {stop.canceling ? (
                <>
                  <span className="spin" />
                  Canceling…
                </>
              ) : (
                'Cancel'
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** A question's answer in the thread: the agent's words (its lines and
    "- " lists kept) and, for when it took a change for a question,
    a way to make it as an edit instead. */
/** A message Claude worked on with Fil's tools (server/designChat.js), as
    the canvas's chat shows one: what it's doing while it works, its reply,
    its checklist, steps and Run card (AgentWork.jsx), and the page's change
    it asked Design for, made next as this page's edit (or, when that didn't
    happen here, with Make this change). `work` is the editor's turns
    (design/designWork.js). */
function Worked({ t, work, chat, user, noun, cost, disabled, onChange }) {
  const r = t.reply;
  const going = !r || workGoing(r);
  const change = changeOf(r);
  const took = change && changeTaken(r.id);
  return (
    <div className={'dz-said is-work' + (going ? ' is-going' : '')}>
      <div className="dz-said-h">
        <span className="dz-said-i" aria-hidden="true">
          {going ? <span className="dz-run-spin" /> : <Icon name="wand" />}
        </span>
        <span className="dz-run-who">
          <b>
            {going
              ? 'Working with Fil’s tools'
              : r.status !== 'done'
                ? 'Couldn’t finish'
                : 'Worked with Fil’s tools'}
          </b>
          <small>
            {versionTime(r?.updated_at || t.at)}
            {cost ? ` · ${fmtCost(cost)}` : ''}
          </small>
        </span>
      </div>
      {r?.text && !(going && /^_.*…_$/.test(r.text)) ? (
        <div
          className={
            'dz-said-b lv-chat-md' + (r.status === 'writing' ? ' typing' : '')
          }
        >
          <Markdown text={r.text} link={work.host?.link} />
        </div>
      ) : going ? (
        <p className="dz-said-step" role="status">
          {r?.text
            ? r.text.replace(/^_|…_$/g, '') + '…'
            : 'Reading the canvas and the page…'}
        </p>
      ) : null}
      {r && (
        <AgentWork
          m={r}
          user={user}
          // Its paid runs keep their yes where this page's do (approvals.js).
          chatId={chat}
          mine={!!user && askerOf(work.messages, r) === user.id}
          editable={!work.host?.why}
          onRan={(row) => work.merge([row])}
        />
      )}
      {r && !going && r.status !== 'done' && (
        <p className="dz-said-read is-bad" role="alert">
          <Icon name="warn" />
          {r.error ||
            (r.status === 'failed'
              ? 'The reply couldn’t be finished.'
              : 'It stopped without finishing.')}
        </p>
      )}
      {change && (
        <div className="dz-said-change">
          <small>
            {took
              ? `Asked for this change to the ${noun}`
              : `The change it asks of the ${noun}`}
          </small>
          <p>{change}</p>
          {!took && (
            <button
              type="button"
              className="btn btn-sm"
              disabled={disabled}
              onClick={() => onChange(r, change)}
              data-tip={`It asks what it may spend first`}
            >
              <Icon name="pencil" />
              Make this change
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Said({ a, noun, disabled, onEdit }) {
  const blocks = [];
  for (const line of a.reply.split('\n')) {
    const item = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/.exec(line);
    const last = blocks.at(-1);
    if (item)
      last?.list ? last.list.push(item[1]) : blocks.push({ list: [item[1]] });
    else if (line.trim())
      last?.text != null && !last.done
        ? (last.text += ' ' + line.trim())
        : blocks.push({ text: line.trim() });
    else if (last) last.done = true;
  }
  return (
    <div className="dz-said">
      <div className="dz-said-h">
        <span className="dz-said-i" aria-hidden="true">
          <Icon name="wand" />
        </span>
        <span className="dz-run-who">
          <b>Answered</b>
          <small>{versionTime(a.at)} · nothing changed</small>
        </span>
      </div>
      {/* The skills and links it read to answer (server/agentMedia.js). */}
      {a.read?.length > 0 && (
        <p className="dz-said-read">
          <Icon name="book" />
          {readSaid(a.read)}
        </p>
      )}
      <div className="dz-said-b">
        {blocks.map((b, i) =>
          b.list ? (
            <ul key={i}>
              {b.list.map((t, k) => (
                <li key={k}>{t}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.text}</p>
          ),
        )}
      </div>
      <button
        type="button"
        className="dz-said-edit"
        disabled={disabled}
        onClick={onEdit}
        data-tip={`Ask for this as a change to the ${noun}: it asks what it may spend first`}
      >
        <Icon name="pencil" />
        Make it a change instead
      </button>
    </div>
  );
}

// The conversation the agent reads before it answers (server/agentMedia.js
// MAX_AGENT_THREAD and its lengths).
const THREAD = 12;
const ASKED_MAX = 600;
const SAID_MAX = 1200;
const cut = (s, n) => {
  const t = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
/** What a finished edit did, in its own words: its summary, then what
    each of its edits says. */
const didOf = (account, note) => {
  const parts = (account?.edits || [])
    .concat(account?.notes || [])
    .filter((e) => e.says);
  const said = parts.map((e) => (e.part ? `${e.part}: ${e.says}` : e.says));
  return cut(
    [
      account?.summary || note || '',
      said.length ? `Changes: ${said.join('; ')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
    SAID_MAX,
  );
};

/** A review of the page: its score, and its notes to tick for a fix. */
function ReviewCard({ review, onNote, onFix, onClose }) {
  const [skip, setSkip] = useState([]);
  // Brought into view as it starts and ends, once each: it's above the
  // thread, which may be scrolled to its end. By its top, so a card taller
  // than the panel shows its score first.
  const box = useRef(null);
  useEffect(
    () => { box.current?.scrollIntoView({ block: 'start' }); },
    [!!review.busy, !!review.error],
  );
  if (review.busy)
    return (
      <div ref={box} className="dz-look is-checking">
        <span className="spin" aria-hidden="true" />
        Reviewing the page at desktop and phone widths…
      </div>
    );
  if (review.error)
    return (
      <div ref={box} className="dz-look is-off">
        <Icon name="eye-off" />
        <span>{review.error}</span>
      </div>
    );
  const notes = review.notes || [];
  const fixing = notes.length - skip.length;
  return (
    <div ref={box} className="dz-review">
      <header>
        <b className="dz-review-n">
          {review.score}
          <small>/10</small>
        </b>
        <span>
          <b>{scoreWord(review.score)}</b>
          {review.summary && <small>{review.summary}</small>}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Put the review away"
          data-tip="Put away"
          onClick={onClose}
        >
          <Icon name="x" />
        </button>
      </header>
      {notes.length > 0 && (
        <ol>
          {notes.map((n, i) => (
            <li key={i}>
              <input
                type="checkbox"
                aria-label={`Fix note ${i + 1}`}
                checked={!skip.includes(i)}
                onChange={(e) =>
                  setSkip((s) =>
                    e.target.checked ? s.filter((x) => x !== i) : [...s, i],
                  )
                }
              />
              <i>{i + 1}</i>
              <div>
                <p>{n.note}</p>
                <small>
                  {n.id ? (
                    <button
                      type="button"
                      className="dz-review-to"
                      onClick={() => onNote(n.id)}
                    >
                      {n.layer}
                    </button>
                  ) : (
                    n.layer || 'The whole page'
                  )}
                  {' · '}
                  {n.where}
                </small>
              </div>
            </li>
          ))}
        </ol>
      )}
      {notes.length > 0 && (
        <button
          type="button"
          className="btn btn-sm"
          disabled={!fixing}
          onClick={() => onFix(skip)}
        >
          <Icon name="sparkle" />
          {fixing === 1 ? 'Fix this' : `Fix these ${fixing}`}
        </button>
      )}
    </div>
  );
}

export default function DesignAgent({
  agent,
  // Its workspace, for the skills in the box's +.
  workspaceId = null,
  load,
  refresh,
  focus,
  onClearFocus,
  pageBytes,
  // The images wired into its node ({ id, name, thumb }), which the agent
  // knows by name and looks at when a message needs one; a picture's
  // name and thumb looked up by `pictureOf(id)`.
  pictures = [],
  pictureOf = null,
  running,
  // The run's cost being asked (useApproval's `asking`), and where paid
  // runs keep their yes (its `chat`).
  asking = null,
  approvals = null,
  changed,
  missed = [],
  // Questions answered here ({ key, prompt, reply, at, open }).
  answers = [],
  // Messages Claude worked on with Fil's tools (design/designWork.js), each
  // with what went with it when it was sent here (`workCtx(id)`), and the
  // page's change one asked for, made from its turn (`onWorkChange`).
  work = null,
  workCtx = () => null,
  onWorkChange = null,
  // New pages of the site it was asked for ({ key, prompt, name, page,
  // about, at, approved }), each one's state (`pageState`, PageMade), and
  // opening one here once it's made.
  pages = [],
  pageState = () => null,
  onOpenPage = null,
  // What requests make besides their edits (DesignEditor's `made`), the
  // request being planned, and a picture or video's run (MediaList).
  made = [],
  planning = null,
  mediaStatus = () => null,
  // Opens the site's data or design system ('data', 'system'), from an
  // edit that changed it.
  onOpenPart = null,
  onSelect,
  onRun,
  // Stops the message being read or priced (before anything's spent), and
  // the run at work.
  onStop = null,
  onCancel,
  onView,
  busy,
  // What it edits ("page", or "app" for a React app), and how to start.
  noun = 'page',
  hint = 'Select a layer and say what to change, or describe it.',
  // What to ask, put in the box when picked; or, with `onSuggest`, each a
  // { key, label } that fits what's selected, done by the editor its own
  // way (a review, a look, a section, a message priced as any other), shown
  // whenever the box is empty and the agent is free. `suggestBusy`: one of
  // them is being written (quick words), so they wait.
  suggestions = [
    'Make the hero heading two lines',
    'Use the brand colour for every button',
    'Add a pricing section after the cards',
  ],
  onSuggest = null,
  suggestBusy = false,
  // A request to put in the box ({ text, n }): a new `n` replaces what's
  // there and focuses it, without running anything; with `send` (from the
  // stage's floating bar) it's sent, as if typed here.
  seed = null,
  // Messages typed while the agent works (the editor's useAgentQueue):
  // queued above the box, or steered; the editor sends each as a `seed`.
  queue = null,
  // The task it's working through (the editor's useAgentTask): its bar
  // above the box, with Stop and Continue. A fix it makes on its own comes
  // as a `seed` with `fix` (the run whose look found it) and `carry`.
  task = null,
  // Plan mode, directions to compare and a look at each result (where the
  // editor has them): the directions compared ({ key, prompt, list, picked,
  // closed }), the one open now (`varyOn`, its key), each run's state, and
  // what the looks found ({ jobId, checking, ok, issues, fix, … }).
  modes = false,
  variants = [],
  varyOn = null,
  variantState = () => null,
  onCompare = null,
  onPutAway = null,
  looks = [],
  // A review of the page (pageReview.js), its notes each with a Go to and a
  // tick, and the fixes for those ticked.
  review = null,
  onReview = null,
  onReviewNote = null,
  onReviewFix = null,
  onReviewClose = null,
}) {
  const { openMenu, toast } = useUI();
  const signedIn = useAuth()?.user || null;
  const [rows, setRows] = useState(null);
  // Every version of the file, newest first: where an edit started from.
  const [all, setAll] = useState([]);
  const [text, setText] = useState(() => drafts.get(load)?.text || '');
  const [modelId, setModelId] = useState(() =>
    read('fil.design.agentModel', ''),
  );
  const [effort, setEffort] = useState(() =>
    read('fil.design.agentEffort', 'low'),
  );
  // How it works on a change (agentModes.js), and whether each edit's
  // result is looked at.
  const [mode, setMode] = useState(
    () => modeOf(read('fil.design.agentMode', 'edit')).v,
  );
  const [lookOn, setLookOn] = useState(
    () => read('fil.design.agentLook', 'on') !== 'off',
  );
  // Pictures attached to the next message alone ({ id, name, thumb,
  // attached }), how many are uploading, and a drag of files over the panel.
  const [attached, setAttached] = useState(
    () => drafts.get(load)?.attached || [],
  );
  const [adding, setAdding] = useState(0);
  const [over, setOver] = useState(false);
  const box = useRef(null);
  const area = useRef(null);
  const end = useRef(null);
  const filesIn = useRef(null);
  const skillList = useSkills(workspaceId).skills || [];
  // The "/" menu, as the canvas chat's ("/model" and "/effort" open those
  // chips' menus; no "/plan": the mode has one).
  const modelChip = useRef(null);
  const effortChip = useRef(null);
  const slash = useSlash({
    field: area,
    text,
    setText: (v) => setText(v.slice(0, 4000)),
    skills: skillList,
    can: ['model', 'effort'],
    omit: ['plan'],
    onAct: (act) => (act === 'model' ? modelChip : effortChip).current?.click(),
  });
  // Claude Sonnet 5.6 unless another was picked: quick and exact for edits.
  // (Of those this server runs.)
  const ready = agent.models.filter((m) => !agent.off?.(m));
  const model =
    ready.find((m) => m.id === modelId) ||
    // (One picked before a newer model followed it is that newer one now.)
    ready.find((m) => m.id === currentModel(modelId)) ||
    ready.find((m) => m.id === 'claude-sonnet-5-6') ||
    ready[0];
  useEffect(() => {
    let on = true;
    load()
      .then((r) => {
        if (!on) return;
        setAll(r || []);
        setRows((r || []).filter((v) => v.kind === 'revision').reverse());
      })
      .catch(() => on && setRows([]));
    return () => {
      on = false;
    };
  }, [load, refresh]);
  useEffect(() => {
    drafts.set(load, { text, attached });
  }, [load, text, attached]);
  // The runs watched, and the one at work.
  const runs = watched;
  if (running?.jobId && !runs.has(running.jobId)) {
    runs.set(running.jobId, {
      scope: load,
      jobId: running.jobId,
      prompt: running.prompt,
      model: running.model,
      from: running.from || null,
      before: typeof running.before === 'string' ? running.before : null,
      focusName: running.ctx
        ? running.ctx.layer?.name || ''
        : focus?.name || '',
      // The skills and links read for it first, its first step.
      ...(running.read?.length ? { read: running.read } : {}),
      started: new Date().toISOString(),
      held: 0,
      approved: running.approved || null,
      ctx: running.ctx || null,
    });
    keepSent(running.jobId, running.ctx);
    if (runs.size > MAX_WATCHED) runs.delete(runs.keys().next().value);
  }
  const run = running?.jobId ? runs.get(running.jobId) : null;
  const runSt = run ? agent.status(run.jobId) : null;
  // The most it may cost, while it runs.
  if (run && runSt?.job && ACTIVE.includes(runSt.job.status))
    run.held = Math.max(run.held, runSt.job.credits || 0);
  // A suggestion put in the box from outside (`seed`), once.
  useEffect(() => {
    if (!seed?.n || seed.send || seeded.get(load) === seed.n) return;
    seeded.set(load, seed.n);
    setText(String(seed.text || '').slice(0, 4000));
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }, [seed?.n, seed?.text, load]);
  // New steps and answers stay in view, unless the thread was scrolled up
  // to read.
  const pinned = useRef(true);
  const follow = useCallback(() => {
    if (pinned.current) end.current?.scrollIntoView({ block: 'end' });
  }, []);
  useEffect(follow, [
    rows,
    running?.jobId,
    changed,
    asking,
    planning,
    made,
    answers,
    pages,
    work?.messages,
    follow,
  ]);
  const prompt = text.trim();
  // The last requests, each as long as a run may carry.
  const asked = (rows || [])
    .slice(-MAX_HISTORY)
    .map((r) => String(r.prompt || '').trim())
    .filter(Boolean)
    .map((p) =>
      p.length > MAX_HISTORY_ITEM ? p.slice(0, MAX_HISTORY_ITEM - 1) + '…' : p,
    );
  // (The pictures wired in go by name: only those attached cost as
  // pictures, until a message needs to see one.)
  const priced = {
    effort,
    chars: prompt.length + (focus?.text.length || 0) + asked.join('').length,
    pageBytes,
    refs: attached.length,
  };
  const cost = model ? agent.costOf(model, priced) : 0;
  // The least it's likely to cost, shown before the most (creditRange).
  const least = model ? agent.rangeOf?.(model, priced).min : null;
  const why = !model
    ? 'No model can edit code here yet.'
    : agent.whyNot(model, cost);
  // Whether paid runs start without asking on this page (approvals.js).
  const user = useAuth()?.user;
  const auto = useApprovals(user, approvals).mode !== 'ask';
  // (An edit that can't run says why once it's read as one.)
  const canRun =
    !!prompt && !!model && !running && !busy && !asking && !adding && !varyOn;
  // A message being read or priced can be canceled; once approved it starts.
  const stoppable = !!planning && !asking && planning.stage !== 'start';
  // What a run makes besides its edit.
  const mediaOf = (jobId) => made.find((m) => m.key === jobId)?.items || null;
  // Runs watched here that finished: told in full where the history lists
  // them, or after it until it does. The newest has the layers it changed.
  const done = [...runs.values()].filter(
    (r) =>
      r.scope === load &&
      r !== run &&
      agent.status(r.jobId).status === 'completed',
  );
  const listed = new Set((rows || []).map((r) => r.jobId));
  const newest = done.at(-1)?.jobId;
  // The conversation so far, oldest first, as the agent reads it before it
  // answers: each request with what its edit did (or why it didn't), each
  // question with its answer.
  // (The newest edit's changed layers too: its own words may say little.)
  const layersOf = (jobId) =>
    jobId === newest && changed?.length
      ? `Layers it changed: ${changed
          .slice(0, 12)
          .map((c) => cut(c.name, 60))
          .join(', ')}.`
      : '';
  const didWith = (jobId, account, note) =>
    cut(
      [didOf(account, note), layersOf(jobId)].filter(Boolean).join(' '),
      SAID_MAX,
    );
  const thread = [
    ...(rows || []).map((r) => {
      const mine = runs.get(r.jobId);
      return {
        at: r.at,
        asked: r.prompt,
        did: didWith(r.jobId, mine?.result?.account, r.note),
        kind: 'edit',
      };
    }),
    ...done
      .filter((r) => !listed.has(r.jobId))
      .map((r) => ({
        at: r.started,
        asked: r.prompt,
        did: didWith(
          r.jobId,
          r.result?.account,
          agent.status(r.jobId).job?.note,
        ),
        kind: 'edit',
      })),
    ...missed
      .filter((m) => !m.answer)
      .map((m) => ({
        at: m.at || '',
        asked: m.prompt,
        did: m.canceled
          ? 'Not made: canceled before anything was spent.'
          : `Not made: ${String(m.why || 'it failed').replace(/\.$/, '')}.`,
        kind: 'edit',
      })),
    ...answers.map((a) => ({
      at: a.at,
      asked: a.prompt,
      said: a.plan
        ? `Here is the plan${a.built ? ' (built)' : ''}:\n${planText(a.plan)}`
        : a.reply,
      kind: 'answer',
    })),
    // What Claude did with Fil's tools, and the change it asked for.
    ...(work?.turns || [])
      .filter((t) => t.reply?.status === 'done')
      .map((t) => ({
        at: t.at,
        asked: t.ask.text,
        said: [
          t.reply.text,
          changeOf(t.reply)
            ? `Then asked for this change to the ${noun}: ${changeOf(t.reply)}`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
        kind: 'answer',
      })),
    ...variants.map((v) => {
      const used = v.list.find((d) => d.jobId === v.picked);
      return {
        at: v.at,
        asked: v.prompt,
        did: used
          ? `Made ${v.list.length} directions to compare (${v.list.map((d) => d.name).join(', ')}) and used ${used.name}: ${used.brief}`
          : `Made ${v.list.length} directions to compare (${v.list.map((d) => d.name).join(', ')})${v.closed ? '; none was used, so the page is as it was' : ''}.`,
        kind: 'edit',
      };
    }),
    ...pages.map((p) => ({
      at: p.at,
      asked: p.prompt,
      did: p.removed
        ? p.error
          ? `Not deleted: ${String(p.error).replace(/\.$/, '')}.`
          : `Deleted the site's ${p.name} page; its links left the navigation, and it's no longer in Pages.`
        : `Made a new page of the site, ${p.name}, from its design system, components and data, linked in its navigation; it's in Pages.`,
      kind: 'edit',
    })),
  ]
    .filter((t) => String(t.asked || '').trim())
    .sort((a, b) =>
      String(a.at) < String(b.at) ? -1 : String(a.at) > String(b.at) ? 1 : 0,
    )
    .slice(-THREAD)
    .map(({ asked: q, did, said, kind }) => ({
      asked: cut(q, ASKED_MAX),
      ...(did ? { did } : {}),
      ...(said ? { said: cut(said, SAID_MAX) } : {}),
      kind,
    }));
  // What goes with a message: the layer selected and the pictures
  // attached to it, as many as the model reads. Those wired into the node
  // go by name; the planner says which a message has to look at.
  const most = model?.images ?? 0;
  const sentPics = attached.slice(0, most);
  const wired = pictures.filter((p) => !attached.some((a) => a.id === p.id));
  const ctxNow = {
    layer: focus
      ? {
          id: focus.id ?? null,
          name: focus.name,
          path: focus.path,
          text: focus.text,
        }
      : null,
    pics: sentPics,
  };
  /** Sends `p` with what goes with it now, or what went with it before
      (`o.ctx`: sent again from the thread, as it was). */
  const start = (p, o = {}) =>
    onRun({
      prompt: p,
      model,
      effort,
      history: asked,
      thread,
      why,
      ctx: ctxNow,
      ...(modes ? { mode } : {}),
      ...o,
    });
  // What an edit costs, by Send (the most, its words in the tip), as the
  // canvas chat shows a reply's: a mode that makes more costs that many.
  const makes = modes ? directionsOf(mode) : 1;
  const priceWords =
    modes && mode === 'plan'
      ? `Building the plan is ${fmtRange(least, cost)}. Writing it costs much less.`
      : makes > 1
        ? `${modeOf(mode).label} are ${fmtRange(least == null ? null : least * makes, cost * makes)}. A question costs much less.`
        : `An edit is ${fmtRange(least, cost)}. A question costs much less.`;
  const costNote =
    adding > 0
      ? `Attaching ${adding === 1 ? 'a picture' : `${adding} pictures`}…`
      : planning && !asking
        ? stageText(planning)
        : asking
          ? 'Answer above to go on'
          : why || null;
  // Nothing in the thread yet: it says what the agent does, with Review.
  const empty =
    !!rows &&
    !rows.length &&
    !running &&
    !asking &&
    !planning &&
    !done.length &&
    !missed.length &&
    !answers.length &&
    !pages.length &&
    !work?.turns?.length;
  const reviewRow = !!onReview && !review && !busy && (!onSuggest || empty);
  // The suggestions picked from (one being written shows it).
  const [suggested, setSuggested] = useState(null);
  const chip = (s) => (
    <button
      key={s.key}
      type="button"
      className="dz-sugg"
      disabled={suggestBusy}
      aria-busy={(suggestBusy && suggested === s.key) || undefined}
      onClick={() => {
        setSuggested(s.key);
        onSuggest(s.key);
      }}
    >
      {suggestBusy && suggested === s.key && <span className="spin" />}
      {s.label}
    </button>
  );
  /** Sends what's typed as Codex and Claude do: the box empties at once
      (its attached pictures go with it) and the message stays in the
      thread, where it's read, asked, then answered, run or told why not.
      Only a message the editor didn't take at all comes back to the box. */
  // While the agent works (a request, its look at the result, a message
  // a new page left), what's typed waits in the queue above the box, or is
  // steered into the work under way, as Codex and Claude Code have it.
  const working = queue
    ? queue.working
    : !!running || busy || !!asking || !!planning || !!varyOn;
  const send = (how = 'send') => {
    if (how !== 'send' && queue) {
      if (!prompt || adding) return;
      queue.add(prompt, { ctx: ctxNow }, { steer: how === 'steer' });
      setText('');
      setAttached([]);
      pinned.current = true;
      return;
    }
    if (!canRun) return;
    const p = prompt;
    const was = attached;
    setText('');
    setAttached([]);
    // What's sent, and what comes of it, in view: even when the thread was
    // scrolled up to read. The box keeps the keys (Esc cancels it).
    pinned.current = true;
    area.current?.focus();
    start(p).then((ok) => {
      if (ok) return;
      setText((t) => t || p);
      setAttached((a) => (a.length ? a : was));
    });
  };
  // A message from the floating bar on the stage, sent once the thread
  // it goes with has loaded; while another is under way it waits in the
  // box instead.
  useEffect(() => {
    if (!seed?.send || !seed.n || seeded.get(load) === seed.n || rows === null)
      return;
    seeded.set(load, seed.n);
    const p = String(seed.text || '')
      .trim()
      .slice(0, 4000);
    if (!p) return void seed.done?.(true);
    // One from the queue (`done`) goes with what went with it then; it's
    // held there when it can't go now. One from the floating bar waits in
    // the queue while the agent works.
    if (!model || running || busy || asking || (adding && !seed.done)) {
      if (seed.done) return void seed.done(false);
      if (queue) return void queue.add(p, { ctx: { ...ctxNow, pics: [] } });
      setText(p);
      return void requestAnimationFrame(() => area.current?.focus());
    }
    pinned.current = true;
    start(p, {
      ...(seed.ctx ? { ctx: seed.ctx } : {}),
      ...(seed.fix
        ? { edit: true, mode: 'edit', fixes: seed.fix, carry: !!seed.carry }
        : {}),
      // A change asked for on the page's behalf (Claude with Fil's tools):
      // an edit, a step of the task going.
      ...(seed.edit && !seed.fix
        ? { edit: true, mode: 'edit', carry: !!seed.carry }
        : {}),
    }).then((ok) => {
      if (seed.done) return seed.done(ok);
      if (!ok) setText((t) => t || p);
    });
    // Once per message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.n, rows === null]);
  /** Pictures from the computer for the next message (the +, a drop or a
      paste): each into the library, shown in the box as it uploads, as
      many as the model reads. */
  const attach = async (list) => {
    if (!agent.upload) return;
    const all = [...(list || [])];
    const pics = all.filter((f) => /^image\//.test(f.type || ''));
    if (all.length > pics.length)
      toast(
        pics.length
          ? 'Only pictures go with a message here.'
          : 'Attach a picture: PNG, JPEG, WebP, GIF or SVG.',
        { bad: !pics.length },
      );
    const room = most - attached.length - adding;
    if (!pics.length) return;
    if (room <= 0)
      return void toast(
        `${model?.name || 'The agent'} reads ${most} pictures with a message. Take one out to attach another.`,
      );
    const take = pics.slice(0, room);
    if (pics.length > room)
      toast(
        `${model?.name || 'The agent'} reads ${most} pictures with a message, so ${room === 1 ? 'one was' : `${room} were`} attached.`,
      );
    setAdding((n) => n + take.length);
    const got = await Promise.all(
      take.map((f) =>
        agent
          .upload(f)
          .catch(() => null)
          .then(async (a) => {
            // (Here, shown from the file itself until the library has it.)
            const pic = a?.id
              ? {
                  id: a.id,
                  name: a.name || f.name,
                  thumb: await showUrl(f),
                  attached: true,
                }
              : null;
            setAdding((n) => n - 1);
            return pic;
          }),
      ),
    );
    const ok = got.filter(Boolean);
    if (ok.length)
      setAttached((a) =>
        [...a, ...ok.filter((p) => !a.some((x) => x.id === p.id))].slice(
          0,
          most,
        ),
      );
    area.current?.focus();
  };
  const unattach = (id) => setAttached((a) => a.filter((p) => p.id !== id));
  // Files dragged over the panel: dropped, they're attached.
  const dragging = (e) =>
    !!agent.upload && [...(e.dataTransfer?.types || [])].includes('Files');
  /** Opens the version an edit started from (`from`: its file, or its
      id), as the history has it, to see the page as it was before. */
  const beforeOf = (from, at) => {
    const id = typeof from === 'string' ? from : from?.id;
    if (!id || !onView) return null;
    const v = all.find((x) => x.assetId === id);
    return () =>
      onView(
        v || {
          jobId: 'before-' + id,
          assetId: id,
          kind: 'before',
          note: 'Before the agent’s edit',
          at: at || new Date().toISOString(),
        },
      );
  };
  const told = (r, row) => {
    const st = agent.status(r.jobId);
    return (
      <>
        {r.approved && <Approved q={r.approved} />}
        <DoneRun
          run={r}
          st={st}
          row={row}
          noun={noun}
          changed={r.jobId === newest ? changed : null}
          onSelect={onSelect}
          onView={onView}
          onBefore={beforeOf(row?.from || r.from, row?.at || r.started)}
          onOpenPart={onOpenPart}
        />
        {mediaOf(r.jobId) && (
          <MediaList items={mediaOf(r.jobId)} status={mediaStatus} />
        )}
        {lookOf(r.jobId)}
      </>
    );
  };
  // A direction that was used: its request is on the directions card.
  const usedDirection = (jobId) => variants.some((v) => v.picked === jobId);
  // What the look at a run's result found, with Fix these.
  const off = !!running || busy || !!asking || !!planning || !!varyOn;
  const lookOf = (jobId) => {
    const l = looks.find((x) => x.jobId === jobId);
    return l ? (
      <Looked
        l={l}
        disabled={off}
        onFix={(left) =>
          start(fixPrompt(l, left), {
            edit: true,
            mode: 'edit',
            fixes: jobId,
            left,
          })
        }
      />
    ) : null;
  };
  return (
    <div
      className="dz-agent"
      onDragOver={(e) => {
        if (!dragging(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        if (!over) setOver(true);
      }}
      onDragLeave={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setOver(false)
      }
      onDrop={(e) => {
        if (!dragging(e)) return;
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        attach(e.dataTransfer.files);
      }}
    >
      <header className="fz-head">
        <span className="fz-kind">
          <Icon name="wand" />
        </span>
        <div className="fz-who">
          <b>Agent</b>
          <small>Answers questions and edits this {noun}</small>
        </div>
      </header>
      <div
        className="dz-thread"
        aria-live="polite"
        onScroll={(e) => {
          const t = e.currentTarget;
          pinned.current = t.scrollHeight - t.scrollTop - t.clientHeight < 80;
        }}
      >
        {rows == null && (
          <span className="spin dz-thread-spin" aria-label="Loading" />
        )}
        {empty && (
          <div className="dz-agent-empty">
            <Icon name="wand" />
            <b>Ask a question, or for a change</b>
            <p>
              {hint} A question is answered here. A change edits only what it
              needs to, each a new version you can undo or restore.
              {onOpenPage
                ? ' Ask for a new page and it’s made from the site’s design system, components and data.'
                : ''}
            </p>
            {onSuggest
              ? // (Review this page is the row under them here.)
                suggestions
                  .filter((x) => !(reviewRow && x.key === 'review'))
                  .map(chip)
              : (onOpenPage
                  ? [...suggestions.slice(0, 2), 'Create an About page']
                  : suggestions
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="dz-sugg"
                    onClick={() => setText(s)}
                  >
                    {s}
                  </button>
                ))}
          </div>
        )}
        {reviewRow && (
          <button type="button" className="dz-review-go" onClick={onReview}>
            <Icon name="eye" />
            <span>
              <b>Review this page</b>
              <small>A score and what would raise it. Changes nothing.</small>
            </span>
          </button>
        )}
        {review && (
          <ReviewCard
            review={review}
            onNote={onReviewNote}
            onFix={onReviewFix}
            onClose={onReviewClose}
          />
        )}
        {[
          ...(rows || []).map((r) => {
            const mine = runs.get(r.jobId);
            return [
              r.at,
              <div key={r.jobId} className="dz-turn">
                {!usedDirection(r.jobId) && (
                  <Ask
                    text={r.prompt}
                    ctx={mine?.ctx || sentWith(r.jobId)}
                    pictureOf={pictureOf}
                  />
                )}
                {mine && mine !== run
                  ? told(mine, r)
                  : (() => {
                      const body = (
                        <>
                          <Icon name="check" />
                          <span>
                            Edited the {noun}
                            <small>
                              {versionTime(r.at)}
                              {r.credits > 0 ? ` · ${fmtCost(r.credits)}` : ''}
                            </small>
                            {r.note && (
                              <span className="dz-did-note">{r.note}</span>
                            )}
                          </span>
                        </>
                      );
                      // Its version, and the one it started from, open where
                      // there's a history to show them in.
                      const before = beforeOf(r.from, r.at);
                      return onView ? (
                        <>
                          <div className="dz-did">
                            {body}
                            {before && (
                              <button
                                type="button"
                                className="dz-run-view"
                                data-tip={`The ${noun} as it was before this edit`}
                                onClick={before}
                              >
                                Before
                              </button>
                            )}
                            <button
                              type="button"
                              className="dz-run-view"
                              data-tip="The version this edit made"
                              onClick={() => onView(r)}
                              disabled={!r.assetId}
                            >
                              View
                            </button>
                          </div>
                          {lookOf(r.jobId)}
                        </>
                      ) : (
                        <>
                          <div className="dz-did">{body}</div>
                          {lookOf(r.jobId)}
                        </>
                      );
                    })()}
              </div>,
            ];
          }),
          ...done
            .filter((r) => rows && !listed.has(r.jobId))
            .map((r) => [
              r.started,
              <div key={r.jobId} className="dz-turn">
                {!usedDirection(r.jobId) && (
                  <Ask
                    text={r.prompt}
                    ctx={r.ctx || sentWith(r.jobId)}
                    pictureOf={pictureOf}
                  />
                )}
                {told(r, null)}
              </div>,
            ]),
          // Pictures and videos asked for alone.
          ...made
            .filter((m) => !m.edit && m.approved)
            .map((m) => [
              m.at,
              <div key={m.key} className="dz-turn">
                <Ask text={m.prompt} ctx={m.ctx} pictureOf={pictureOf} />
                <Approved q={m.approved} />
                <MediaList
                  items={m.items}
                  status={mediaStatus}
                  before={!!m.before}
                />
              </div>,
            ]),
          // New pages of the site.
          ...pages.map((p) => [
            p.at,
            <div key={p.key} className="dz-turn">
              <Ask text={p.prompt} ctx={p.ctx} pictureOf={pictureOf} />
              {p.approved && !p.removed && <Approved q={p.approved} />}
              <PageMade
                p={p}
                st={pageState(p)}
                noun={noun}
                onOpen={onOpenPage}
              />
            </div>,
          ]),
          // Directions compared.
          ...variants.map((v) => [
            v.at,
            <div key={v.key} className="dz-turn">
              <Ask text={v.prompt} ctx={v.ctx} pictureOf={pictureOf} />
              {v.approved && <Approved q={v.approved} />}
              <Directions
                v={v}
                state={variantState}
                open={varyOn === v.key}
                onCompare={() => onCompare?.(v.key)}
                onPutAway={() => onPutAway?.(v.key)}
              />
            </div>,
          ]),
          // Questions, answered here.
          ...answers.map((a) => [
            a.at,
            <div key={a.key} className="dz-turn">
              <Ask text={a.prompt} ctx={a.ctx} pictureOf={pictureOf} />
              {a.plan ? (
                <Planned
                  a={a}
                  disabled={off || !model}
                  cost={
                    why ||
                    `${fmtRange(least, cost)}${auto ? '' : ', asked first'}`
                  }
                  onBuild={() =>
                    start(a.prompt, {
                      edit: true,
                      mode: 'edit',
                      planned: a.plan,
                      planKey: a.key,
                      ...(a.ctx ? { ctx: a.ctx } : {}),
                    })
                  }
                />
              ) : (
                <Said
                  a={a}
                  noun={noun}
                  disabled={!!running || busy || !!asking || !!planning}
                  onEdit={() =>
                    start(a.prompt, {
                      edit: true,
                      mode: 'edit',
                      ...(a.ctx ? { ctx: a.ctx } : {}),
                    })
                  }
                />
              )}
            </div>,
          ]),
          // Messages Claude worked on with Fil's tools.
          ...(work?.turns || []).map((t) => [
            t.at,
            <div key={t.ask.id} className="dz-turn">
              <Ask
                text={t.ask.text}
                ctx={
                  workCtx(t.ask.id) || {
                    layer: null,
                    pics: (t.ask.attachments || [])
                      .filter((x) => x.asset)
                      .map((x) => ({ id: x.asset, attached: true })),
                  }
                }
                pictureOf={pictureOf}
              />
              <Worked
                t={t}
                work={work}
                chat={approvals}
                user={signedIn}
                noun={noun}
                cost={
                  t.reply?.status === 'done'
                    ? agent.status(t.reply.id)?.job?.credits || 0
                    : 0
                }
                disabled={
                  !!running || busy || !!asking || !!planning || !onWorkChange
                }
                onChange={(r, change) =>
                  onWorkChange?.(r, change, workCtx(t.ask.id))
                }
              />
            </div>,
          ]),
          ...missed.map((m) => {
            const o = {
              ...(m.answer || m.plain ? {} : { edit: true }),
              ...(m.ctx ? { ctx: m.ctx } : {}),
            };
            const off = !!running || busy || !!asking || !!planning;
            return [
              m.at || '~',
              <div key={m.jobId} className="dz-turn">
                <Ask text={m.prompt} ctx={m.ctx} pictureOf={pictureOf} />
                <div className={'dz-did missed'}>
                  <Icon name={m.canceled ? 'x' : 'warn'} />
                  <span>
                    {m.canceled
                      ? 'Canceled'
                      : m.answer
                        ? 'Didn’t answer'
                        : `Didn’t edit the ${noun}`}
                    {m.why && m.why !== 'Canceled' && <small>{m.why}</small>}
                  </span>
                  {/* Sent again from here, as asked before (a change is asked
                  what it may spend again). */}
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={off}
                    onClick={() => start(m.prompt, o)}
                  >
                    Try again
                  </button>
                </div>
              </div>,
            ];
          }),
        ]
          // In the order they were asked.
          .sort((a, b) =>
            String(a[0] || '') < String(b[0] || '')
              ? -1
              : String(a[0] || '') > String(b[0] || '')
                ? 1
                : 0,
          )
          .map((t) => t[1])}
        {changed?.length > 0 && !running && !done.length && (
          <div className="dz-changed">
            <small>Changed just now</small>
            {changed.map((c) => (
              <button key={c.id} type="button" onClick={() => onSelect(c.id)}>
                <Icon name="pointer" />
                {c.name}
              </button>
            ))}
          </div>
        )}
        {/* What was sent, from the moment it's sent until it's answered,
            asked or run. */}
        {planning && !asking && !run && (
          <div className="dz-turn">
            <Ask
              text={planning.prompt}
              ctx={planning.ctx}
              pictureOf={pictureOf}
            />
            <div className="dz-planning">
              <span className="dz-run-spin" aria-hidden="true" />
              <span role="status">{stageText(planning)}</span>
              {/* Until it's approved nothing's spent: it can stop. */}
              {onStop && stoppable && (
                <button type="button" className="btn btn-sm" onClick={onStop}>
                  Cancel
                  <kbd>Esc</kbd>
                </button>
              )}
            </div>
          </div>
        )}
        {asking && !run && (
          <div className="dz-turn">
            <Ask text={asking.prompt} ctx={asking.ctx} pictureOf={pictureOf} />
            <Approval
              key={asking.prompt + asking.maximum}
              q={asking}
              noun={noun}
            />
          </div>
        )}
        {run && (
          <div className="dz-turn">
            {!usedDirection(run.jobId) && (
              <Ask text={run.prompt} ctx={run.ctx} pictureOf={pictureOf} />
            )}
            {run.approved && <Approved q={run.approved} />}
            <WorkingRun
              key={run.jobId}
              run={run}
              st={runSt}
              noun={noun}
              stop={{
                canceling: running.canceling,
                cantStop: running.cantStop,
                why: running.stopWhy,
              }}
              onCancel={onCancel}
              onGrow={follow}
            />
            {mediaOf(run.jobId) && (
              <MediaList
                items={mediaOf(run.jobId)}
                status={mediaStatus}
                waiting
              />
            )}
          </div>
        )}
        <span ref={end} />
      </div>
      <div className="dz-composer" ref={box}>
        {/* The task it's working through; then what's queued while it
            works, first to go on top: Steer, Edit (back in the box, with
            its pictures) or Remove. */}
        {task?.task && (
          <TaskBar
            className="is-agent"
            task={task.task}
            spent={task.spent}
            onStop={task.stop}
            onContinue={task.resume}
            onClose={task.close}
          />
        )}
        <QueuedList
          q={queue}
          onEdit={(x) => {
            setText((t) =>
              (t.trim() ? `${x.text}\n\n${t}` : x.text).slice(0, 4000),
            );
            const pics = (x.with?.ctx?.pics || []).filter((p) => p.attached);
            if (pics.length)
              setAttached((a) =>
                [
                  ...a,
                  ...pics.filter((p) => !a.some((y) => y.id === p.id)),
                ].slice(0, most),
              );
            requestAnimationFrame(() => area.current?.focus());
          }}
        />
        {/* Once there's a thread, the suggestions for what's selected sit
            over the box while it's empty and the agent is free. */}
        {onSuggest &&
          !empty &&
          rows &&
          !prompt &&
          !working &&
          !adding &&
          suggestions.length > 0 && (
            <div className="dz-sugg-row" role="group" aria-label="Suggestions">
              {suggestions.map(chip)}
            </div>
          )}
        {/* One box, as the canvas's chat has it: what's selected, the
            message, then the model, how much it thinks and Send. */}
        <div
          className={'dz-cbox' + (over ? ' is-over' : '')}
          onPointerDown={(e) =>
            e.target === e.currentTarget &&
            (e.preventDefault(), area.current?.focus())
          }
        >
          {/* What goes with the message: the pictures attached to it (which
              can be taken out), those wired into the node (known by name),
              then the layer selected (which can be left out). */}
          {(focus || sentPics.length > 0 || adding > 0 || wired.length > 0) && (
            <SentWith
              ctx={{ pics: sentPics }}
              pictureOf={pictureOf}
              box
              adding={adding}
              onRemove={unattach}
            >
              <OnCanvas pictures={wired} />
              {focus && (
                <span className="dz-focus" data-tip={focus.path}>
                  <Icon name="pointer" />
                  <span>{focus.name}</span>
                  <button
                    type="button"
                    aria-label="Don’t send the selected layer"
                    onClick={onClearFocus}
                  >
                    <Icon name="x" />
                  </button>
                </span>
              )}
            </SentWith>
          )}
          <textarea
            ref={area}
            rows={2}
            value={text}
            placeholder={
              working && queue
                ? `While it works: ↵ queues, ${STEER_KEY} steers`
                : focus
                  ? `Ask about ${focus.name}, or what should change`
                  : `Ask about this ${noun}, or what should change`
            }
            aria-label="Message the agent"
            onChange={(e) => {
              setText(e.target.value.slice(0, 4000));
              slash.look(e.target);
            }}
            onSelect={(e) => slash.look(e.target)}
            onBlur={slash.close}
            // A picture pasted goes with the message.
            onPaste={(e) => {
              const list = [...(e.clipboardData?.files || [])].filter((f) =>
                /^image\//.test(f.type || ''),
              );
              if (!list.length || !agent.upload) return;
              e.preventDefault();
              e.stopPropagation();
              attach(list);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (slash.keyDown(e)) return;
              // Esc stops what was just sent while nothing's spent (being
              // read or priced, or its cost asked); else it leaves the box,
              // the keys going back to the editor.
              if (e.key === 'Escape') {
                e.preventDefault();
                if (asking) asking.answer(false);
                else if (onStop && stoppable) onStop();
                else e.currentTarget.blur();
              }
              // Enter sends, as in the canvas's chat (while the agent works it
              // queues, and ⌘Enter steers); Shift+Enter is a new line.
              const how = enterAction(e, working);
              if (how) {
                e.preventDefault();
                send(how);
              }
            }}
          />
          {slash.menu}
          <div className="dz-cbar">
            {/* The +, as the canvas chat's: pictures, a skill or a request's
                start (no Plan first: the mode has one). Skills are read
                again as it opens: one may have been installed elsewhere. */}
            <button
              type="button"
              className="dz-pick dz-attach"
              aria-label="Add pictures, skills and more"
              aria-haspopup="menu"
              data-tip="Add"
              onClick={(e) => (
                loadSkills(workspaceId),
                openMenu(
                  e.currentTarget,
                  plusItems({
                    files: agent.upload && {
                      label: 'Add pictures',
                      disabled: adding + attached.length >= most,
                    },
                    skills: skillList,
                    omit: ['plan'],
                  }),
                  plusPick({
                    files: () => filesIn.current?.click(),
                    text,
                    setText: (v) => setText(v.slice(0, 4000)),
                    field: area,
                  }),
                )
              )}
            >
              <Icon name="plus" />
            </button>
            {/* Ask first or Auto on this page, as the chat's box has it. */}
            {approvals && !asking && (
              <ApprovalChip
                user={user}
                chatId={approvals}
                where="on this page"
                bare
              />
            )}
            <button
              ref={modelChip}
              type="button"
              className="chip dz-model"
              aria-haspopup="menu"
              data-tip={model ? model.name : 'Model'}
              onClick={(e) =>
                openMenu(
                  e.currentTarget,
                  modelMenu(agent.models, model, agent.off),
                  (v) => {
                    setModelId(v);
                    write('fil.design.agentModel', v);
                  },
                )
              }
            >
              {model ? (
                <MakerMark endpoint={model.endpoint} />
              ) : (
                <Icon name="spark" />
              )}
              <span>{model ? shortName(model) : 'No model'}</span>
            </button>
            <button
              ref={effortChip}
              type="button"
              className="chip"
              aria-haspopup="menu"
              aria-label={`Effort: ${effortWordOf(EFFORTS, effort)}`}
              data-tip={effortWordOf(EFFORTS, effort)}
              onClick={(e) =>
                openMenu(e.currentTarget, effortRows(EFFORTS, effort), (v) => {
                  setEffort(v);
                  write('fil.design.agentEffort', v);
                })
              }
            >
              <EffortBars v={effort} />
            </button>
            {modes && (
              <button
                type="button"
                className={'chip' + (mode !== 'edit' ? ' is-on' : '')}
                aria-haspopup="menu"
                aria-label={`Mode: ${modeOf(mode).label}`}
                data-tip={modeOf(mode).label}
                onClick={(e) =>
                  openMenu(
                    e.currentTarget,
                    [
                      ...MODES.map((m) => ({
                        label: m.label,
                        sub: m.sub,
                        v: m.v,
                        on: m.v === mode,
                        icon: MODE_ICON[m.v] || 'grid-cols',
                      })),
                      { sep: true },
                      // Whether each edit's result is looked at: on unless cleared.
                      {
                        label: 'Check results',
                        sub: 'Look at each edit on desktop and phone',
                        v: ':look',
                        on: lookOn,
                        icon: 'eye',
                      },
                    ],
                    (v) => {
                      if (v === ':look') {
                        setLookOn(!lookOn);
                        return write(
                          'fil.design.agentLook',
                          lookOn ? 'off' : 'on',
                        );
                      }
                      setMode(v);
                      write('fil.design.agentMode', v);
                    },
                  )
                }
              >
                <Icon name={MODE_ICON[mode] || 'grid-cols'} />
                {directionsOf(mode) > 1 && (
                  <span className="dz-n">{directionsOf(mode)}</span>
                )}
              </button>
            )}
            <span className="sp" />
            {cost > 0 && (
              <small
                className="node-cost lv-price lv-chat-price dz-price"
                data-tip={priceWords}
              >
                ≤{fmtCost(cost * makes)}
              </small>
            )}
            {working && queue ? (
              <button
                type="button"
                className="btn btn-primary dz-send"
                aria-label="Queue"
                disabled={!prompt || adding > 0}
                aria-busy={(busy && !prompt) || undefined}
                data-tip="Queue"
                data-key="↵"
                onClick={() => send('queue')}
              >
                {busy && !prompt ? (
                  <span className="spin" />
                ) : (
                  <Icon name="arrow-u" />
                )}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary dz-send"
                aria-label="Send"
                disabled={!canRun}
                aria-busy={busy || undefined}
                data-tip={
                  adding
                    ? 'Send once the pictures are attached'
                    : `Send · Enter · an edit is ${fmtRange(least, cost)}, ${auto ? 'started without asking' : 'asked first'}`
                }
                onClick={() => send()}
              >
                {busy ? <span className="spin" /> : <Icon name="arrow-u" />}
              </button>
            )}
          </div>
          {agent.upload && (
            <input
              ref={filesIn}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                const list = [...e.target.files];
                e.target.value = '';
                attach(list);
              }}
            />
          )}
        </div>
        {/* Under the box only what needs saying: what it's doing, or why it
            can't edit (the price is by Send, as the canvas chat has it). */}
        {costNote && (
          <div className="dz-cost-row">
            <small className="dz-cost">{costNote}</small>
          </div>
        )}
      </div>
    </div>
  );
}
