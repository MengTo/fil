import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, ago, boardStyle } from './ui.jsx';
import { useWorkspaceChats, useChatThreads, replying } from './chats.js';
import { canvasHash } from './canvasLinks.js';
import { Snap, Thumb, Still, useBoards } from './CanvasCards.jsx';
import { stillOf } from './canvasThumb.js';
import { fmtCost } from './media.jsx';
import { needsKey } from '../data/providerKeys.js';

/* Chat home (#chat): start a chat, which gets a canvas of its own where
   everything it makes lands, or pick up an earlier one, each a card with what it made and its latest messages. A chat itself opens as
   the big chat, docked beside its canvas (ChatPanel.jsx in
   WorkspaceCanvas.jsx). */

const MAX_TEXT = 4000;
// Cards shown at first, and how many more each "Show more" adds.
const PAGE = 24;
// Cards that stand in while the chats load, and their titles' widths.
const WAITING = 3;
const TITLE = ['62%', '48%', '70%'];
const STARTERS = [
  'A landing page for a small coffee roaster, with photos',
  'Three logo ideas for a cycling club',
  'Plan a launch campaign for a new running shoe',
];

// Words for the composer from elsewhere in the studio, typed in when Chat
// home next opens.
let draft = '';
function takeDraft() {
  const t = draft;
  draft = '';
  return t;
}

/** A reply's Markdown as plain words, for a one-line preview. */
const plain = (t) =>
  String(t || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|\*|`|~~)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** The pictures chat `msgs` made (newest messages first), as its canvas's
    miniature `board` holds them: each node's picked or newest result. */
function picsOf(msgs, board) {
  if (!msgs || !board?.nodes) return [];
  const byId = new Map(board.nodes.map((n) => [n.id, n]));
  const out = [],
    seen = new Set();
  for (const m of msgs) {
    const ids = m.made?.nodes
      ? m.made.nodes
      : m.made?.prompt
        ? board.links.filter((l) => l.from === m.made.prompt).map((l) => l.to)
        : [];
    for (const id of ids) {
      const a = byId.get(id)?.asset;
      if (!stillOf(a) || seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
      if (out.length === 3) return out;
    }
  }
  return out;
}

/** A chat as a card: what it made (else its canvas's miniature), its name
    and canvas, and its latest two messages. */
function ChatCard({ chat, canvas, msgs, board, snap, swatch, nameOf }) {
  const pics = picsOf(msgs, board);
  const last = (msgs || []).slice(0, 2).reverse();
  return (
    <a className="lv-chome-card" href={canvasHash(canvas.id, chat.id)}>
      <span className={'lv-chome-pv n' + pics.length}>
        {pics.length ? (
          pics.map((a) => (
            <span key={a.id} className="lv-chome-pic">
              <Still asset={a} icon="image" />
            </span>
          ))
        ) : snap ? (
          <Snap snap={snap} />
        ) : (
          <Thumb board={board} />
        )}
      </span>
      <span className="lv-chome-meta">
        <span className="lv-chome-t">
          <Icon name={chat.origin === 'canvas' ? 'history' : 'comment'} />
          <b className="lv-ellipsis">{chat.title}</b>
          <time>
            {ago(chat.updated_at) === 'now' ? 'just now' : ago(chat.updated_at)}
          </time>
        </span>
        <span className="lv-chome-cv">
          <span
            className="board-sw"
            style={boardStyle(canvas, swatch(canvas.id))}
          />
          <span className="lv-ellipsis">{canvas.name}</span>
        </span>
        <span className="lv-chome-thread">
          {!msgs ? (
            <>
              <span className="lv-chome-skel" />
              <span className="lv-chome-skel sm" />
            </>
          ) : (
            last.map((m) => (
              <span key={m.id} className="lv-chome-line">
                <b>{m.role === 'user' ? nameOf(m.author_id) : 'Claude'}</b>
                <span className="lv-ellipsis">
                  {plain(m.text) ||
                    (replying(m)
                      ? 'Thinking…'
                      : m.status === 'failed'
                        ? 'Couldn’t reply'
                        : '')}
                </span>
              </span>
            ))
          )}
        </span>
      </span>
    </a>
  );
}

/** A card standing in for a chat while the chats and their canvases load. */
function WaitCard({ i }) {
  return (
    <div className="lv-chome-card lv-chome-wait" aria-hidden="true">
      <span className="lv-chome-pv lv-thumb-wait" />
      <span className="lv-chome-meta">
        <span className="lv-chome-t">
          <i className="lv-sk" style={{ width: TITLE[i % TITLE.length] }} />
        </span>
        <span className="lv-chome-cv">
          <span className="board-sw lv-sk" />
          <i className="lv-sk" style={{ width: '36%' }} />
        </span>
        <span className="lv-chome-thread">
          <span className="lv-chome-skel" />
          <span className="lv-chome-skel sm" />
        </span>
      </span>
    </div>
  );
}

export default function ChatHome({
  workspaceId,
  // The workspace still loading: its canvases.
  loading,
  canvases,
  assets,
  snaps,
  nameOf,
  editable,
  capabilities,
  startChat,
  swatch,
}) {
  const { chats, loading: chatsLoading } = useWorkspaceChats(workspaceId);
  const [text, setText] = useState(takeDraft);
  const [sending, setSending] = useState(false);
  // Words typed in from elsewhere: the caret goes after them.
  const box = useRef(null);
  useEffect(() => {
    const n = box.current?.value.length;
    if (n) box.current.setSelectionRange(n, n);
  }, []);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const desktop = window.webkit?.messageHandlers?.filChat;
  const why =
    capabilities && !capabilities.providers?.anthropic
      ? needsKey('anthropic', 'Chat')
      : '';
  const q = search.trim().toLowerCase();
  // Chats on canvases that are here, the most recently active first.
  const list = [];
  for (const c of chats) {
    const canvas = canvases.find((x) => x.id === c.canvas_id);
    if (!canvas) continue;
    if (
      q &&
      !c.title.toLowerCase().includes(q) &&
      !canvas.name.toLowerCase().includes(q)
    )
      continue;
    list.push({ chat: c, canvas });
  }
  const page = list.slice(0, shown);
  // Chats show once their canvases have loaded too, which they're listed by;
  // with none at all there's nothing to wait for.
  const waiting = chatsLoading || (loading && chats.length > 0);
  const threads = useChatThreads(page.map((x) => x.chat));
  const pageCanvases = useMemo(
    () => [...new Map(page.map((x) => [x.canvas.id, x.canvas])).values()],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page.map((x) => x.canvas.id).join(',')],
  );
  const boards = useBoards(pageCanvases, assets);
  async function submit(words = text) {
    const body = words.trim();
    if (desktop && body) {
      desktop.postMessage({ action: 'show', draft: body });
      return;
    }
    if (!body || sending || why || loading) return;
    setSending(true);
    try {
      if (await startChat(body)) setText('');
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="pane on lv-chathome" data-pane="chat">
      <div className="lv-chome-wrap">
        <div className="lv-chome-hero">
          <span className="tic">
            <Icon name="spark" />
          </span>
          <h2>What do you want to make?</h2>
          {desktop ? <p>{window.filMacLanguage === 'de' ? 'Mit deinem Abo in Codex, Claude Code oder Gemini chatten.' : 'Chat with your subscription in Codex, Claude Code or Gemini.'}</p> :
          <p>
            Ask, plan and make with Claude. Each chat gets a canvas of its own,
            where everything it makes lands as nodes you can keep working on.
          </p>}
        </div>
        {desktop ? (
          <button type="button" className="btn btn-primary" onClick={()=>desktop.postMessage({action:'show',draft:text})}>
            {window.filMacLanguage === 'de' ? 'Abo-Chat öffnen · ⌘4' : 'Open subscription chat · ⌘4'}
          </button>
        ) : why ? (
          <p className="lv-chat-off">{why}</p>
        ) : (
          <>
            <form
              className="composer lv-chome-cmp"
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label className="vh" htmlFor="chatHomeText">
                What do you want to make?
              </label>
              <textarea
                ref={box}
                id="chatHomeText"
                rows={2}
                maxLength={MAX_TEXT}
                autoFocus
                placeholder="Describe what to make, or ask anything"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              <div className="cmp-row">
                <span className="lv-chome-note">
                  <Icon name="canvas" />
                  Starts a new canvas
                </span>
                <span className="sp" />
                {/* The most its first reply holds, as the chat's box says. */}
                {capabilities?.chatCost > 0 && (
                  <span
                    className="node-cost lv-price lv-chat-price"
                    data-tip="Most a reply costs"
                  >
                    ≤{fmtCost(capabilities.chatCost)}
                  </span>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!text.trim() || sending || loading}
                  aria-busy={sending || undefined}
                >
                  {sending ? (
                    <>
                      <span className="spin" />
                      Starting…
                    </>
                  ) : (
                    <>
                      Start chat <kbd>↵</kbd>
                    </>
                  )}
                </button>
              </div>
            </form>
            <div className="lv-chome-starters">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setText(s);
                    document.getElementById('chatHomeText')?.focus();
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="lv-chome-list">
          <div className="lv-chome-bar">
            <h3>Recent chats</h3>
            {chats.length > 0 && (
              <div className="lib-search">
                <Icon name="search" />
                <label className="vh" htmlFor="chatHomeQ">
                  Search chats
                </label>
                <input
                  className="input"
                  id="chatHomeQ"
                  placeholder="Search chats"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShown(PAGE);
                  }}
                />
              </div>
            )}
          </div>
          {waiting ? (
            <div className="lv-chome-grid" aria-busy="true">
              <span className="vh" role="status">
                Loading chats…
              </span>
              {Array.from(
                { length: Math.min(chats.length || WAITING, WAITING) },
                (_, i) => (
                  <WaitCard key={i} i={i} />
                ),
              )}
            </div>
          ) : page.length ? (
            <>
              <div className="lv-chome-grid">
                {page.map(({ chat, canvas }) => (
                  <ChatCard
                    key={chat.id}
                    chat={chat}
                    canvas={canvas}
                    msgs={threads[chat.id]}
                    board={boards.get(canvas.id)}
                    snap={snaps?.get(canvas.id)}
                    swatch={swatch}
                    nameOf={nameOf}
                  />
                ))}
              </div>
              {list.length > page.length && (
                <button
                  type="button"
                  className="btn btn-sm lv-chome-more"
                  onClick={() => setShown((n) => n + PAGE)}
                >
                  Show more
                </button>
              )}
            </>
          ) : (
            <p className="lv-chome-empty">
              {q
                ? 'No chats match.'
                : 'No chats yet. Start one above, or open a canvas and use its Chat tab.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
