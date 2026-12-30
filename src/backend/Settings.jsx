import { useEditRoute } from './subscriptionEdit.js';
import { useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { money } from '../data/money.js';
import { Avatar, Icon, Modal, ThemePicker, peerColor, useUI } from './ui.jsx';
import { supabase, api } from './supabase.js';
import { useAuth } from './authContext.js';
import {
  accountApprovals,
  setAccountApprovals,
  onApprovals,
  CAPS,
  TASK_BUDGETS,
  TASK_STEPS,
} from './approvals.js';
import {
  saveMyProfile,
  squarePhoto,
  uploadPhoto,
  useMyProfile,
} from './myProfile.js';
import { LOGO } from '../data/icons.js';
import { SECTIONS } from './settingsSections.js';
import KeySettings from './KeySettings.jsx';
import SkillSettings from './SkillSettings.jsx';
import UsageSettings from './UsageSettings.jsx';
import './settings.css';

/* Settings: one window, its sections down the left (settingsSections.js).
   General: the theme, your name and photo. API keys: a key for each
   provider, added, tested, replaced and removed (KeySettings.jsx). Agents:
   when paid runs ask first, in the chat and every agent's tab, what a task
   may spend (approvals.js), what Claude remembers about you, and the
   agents you've connected. Skills: what you've taught them
   (SkillSettings.jsx). Usage: what your runs cost (UsageSettings.jsx).
   About: this version, its licence and where your work is kept. Opened from
   the Fil menu (Settings, ⌘,), ⌘K and any “Add key”, on `section`. */

const SOURCE = 'https://github.com/MengTo/fil';

export default function Settings({
  section = 'general',
  workspaceId,
  onClose,
}) {
  const user = useAuth()?.user;
  const [at, setAt] = useState(section);
  const shown = SECTIONS.find((s) => s.id === at) || SECTIONS[0];
  // On a phone the sections are a row that scrolls: the open one in sight.
  const nav = useRef(null);
  useEffect(() => {
    nav.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [at]);
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="lv-setx">
        <nav className="lv-setx-nav" aria-label="Settings" ref={nav}>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="lv-setx-tab"
              aria-current={s.id === shown.id ? 'page' : undefined}
              onClick={() => setAt(s.id)}
            >
              <Icon name={s.icon} />
              {s.label}
            </button>
          ))}
        </nav>
        <div className="lv-setx-pane" key={shown.id}>
          <h3 className="lv-setx-title">{shown.label}</h3>
          {shown.id === 'general' && (
            <>
              <Group title="Appearance">
                <ThemePicker />
              </Group>
              <Group title="You">
                <You user={user} />
              </Group>
            </>
          )}
          {shown.id === 'keys' && <KeySettings Group={Group} />}
          {shown.id === 'agents' && <Agents user={user} onClose={onClose} />}
          {shown.id === 'skills' && <SkillSettings workspaceId={workspaceId} />}
          {shown.id === 'usage' && <UsageSettings Group={Group} />}
          {shown.id === 'about' && <About />}
        </div>
      </div>
    </Modal>
  );
}

/** A group of settings under a quiet heading. */
function Group({ title, children, billing = false }) {
  return (
    <section
      className="lv-setx-group"
      aria-label={title}
      data-fil-billing={billing ? '' : undefined}
    >
      {title && <h4>{title}</h4>}
      {children}
    </section>
  );
}

/** A setting: what it is, a line on what it does, and its control. */
function Row({ label, note, id, children }) {
  return (
    <div className="toggle-row lv-setx-row">
      <span>
        {label}
        {note && <small id={id}>{note}</small>}
      </span>
      {children}
    </div>
  );
}

/** A switch for a setting saved as it's flipped. */
function Switch({ on, label, note, disabled, onFlip }) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={!!on}
      aria-label={label}
      aria-describedby={note}
      disabled={disabled}
      onClick={onFlip}
    />
  );
}

/** Your name and photo, saved as they're changed: what the chat calls you,
    and who a post you design shows. */
function You({ user }) {
  const { toast } = useUI();
  const { profile } = useMyProfile();
  const [name, setName] = useState(null);
  const [busy, setBusy] = useState(false);
  const picker = useRef(null);
  if (!profile) return null;
  const typed = name ?? profile.name;
  const save = async (patch) => {
    try {
      await saveMyProfile(patch);
      return true;
    } catch (e) {
      toast(e.message || 'That didn’t save. Try again.', { bad: true });
      return false;
    }
  };
  const keepName = async () => {
    const next = typed.replace(/\s+/g, ' ').trim();
    if (next && next !== profile.name) await save({ name: next });
    setName(null);
  };
  const pick = async (file) => {
    setBusy(true);
    try {
      await save({
        avatar: await uploadPhoto(await squarePhoto(file), user.id),
      });
    } catch (e) {
      toast(e.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="lv-you">
      <button
        type="button"
        className="lv-prof-photo"
        aria-label="Change photo"
        data-tip="Change photo"
        disabled={busy}
        onClick={() => picker.current.click()}
      >
        <Avatar
          name={typed}
          src={profile.photo}
          size={72}
          color={peerColor(profile.id)}
          className="avatar lv-av lv-prof-av"
        />
        <span className="lv-prof-cam" aria-hidden="true">
          {busy ? <span className="spin" /> : <Icon name="camera" />}
        </span>
      </button>
      <div className="lv-you-name">
        <label className="flabel" htmlFor="setxName">
          Name
        </label>
        <input
          className="input"
          id="setxName"
          maxLength={80}
          autoComplete="off"
          value={typed}
          onChange={(e) => setName(e.target.value)}
          onBlur={keepName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
      {profile.photo && (
        <button
          type="button"
          className="btn btn-sm btn-plain"
          onClick={() => save({ avatar: null })}
        >
          Remove photo
        </button>
      )}
      <input
        ref={picker}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) pick(file);
        }}
      />
    </div>
  );
}

/** This Fil: its version and licence, and the folder your work is in. */
function About() {
  const [home, setHome] = useState(null);
  useEffect(() => {
    let on = true;
    api('about').then(
      (r) => on && setHome(r.folder),
      () => {},
    );
    return () => {
      on = false;
    };
  }, []);
  return (
    <>
      <Group title="Fil">
        <Row
          label={`Version ${version}`}
          note="Open source under the GNU Affero General Public License, version 3."
        >
          <a
            className="btn btn-sm"
            href={SOURCE}
            target="_blank"
            rel="noreferrer noopener"
          >
            <svg
              className="i"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={LOGO.github} />
            </svg>
            Source code
          </a>
        </Row>
      </Group>
      {home && (
        <Group title="Your work">
          <Row
            label="Everything is in one folder"
            note="Copy it to back up your canvases and files. It holds your keys too, so keep copies somewhere safe."
          />
          <code className="lv-setx-path">{home}</code>
        </Group>
      )}
    </>
  );
}

function Agents({ user, onClose }) {
  const [sub, route] = useEditRoute();
  const de = window.filMacLanguage === 'de';
  return (
    <>
      <NativeAgents sub={sub} route={route} />
      {sub ? (
        <details className="lv-other-tools" data-fil-billing="">
          <summary>
            {de
              ? 'Weitere API-Werkzeuge in Fil (optional)'
              : 'Other API tools in Fil (optional)'}
          </summary>
          <p>
            {de
              ? 'Diese Einstellungen gelten für separate Werkzeuge wie Video und 3D. Der Abo-Chat und der Bildeditor bleiben im Abo.'
              : 'For separate tools such as video and 3D. Chat and image edits stay on your subscription.'}
          </p>
          <PaidSettings user={user} />
        </details>
      ) : (
        <PaidSettings user={user} />
      )}
      <ClaudeNotes />
      <Group title="Connected agents">
        <Row
          label="Claude Code, Codex and others"
          note="The agents you’ve let work in Fil, their keys and daily limits."
        >
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              location.hash = 'agents';
              onClose();
            }}
          >
            Manage
          </button>
        </Row>
      </Group>
    </>
  );
}

function PaidSettings({ user }) {
  const { toast } = useUI();
  const [, redraw] = useState(0);
  useEffect(() => onApprovals(() => redraw((n) => n + 1)), []);
  const a = accountApprovals(user);
  const set = (word) =>
    setAccountApprovals(user, word, supabase).catch(() =>
      toast('That didn’t save. Try again.', { bad: true }),
    );
  return (
    <>
      <Group billing title="Paid runs">
        <Row
          label="Start paid runs without asking"
          id="setxAuto"
          note={
            window.webkit?.messageHandlers?.filChat && !a.auto
              ? window.filMacLanguage === 'de'
                ? 'Aus. Jeder kostenpflichtige Auftrag erfordert eine Freigabe. Dein Abo bleibt unverändert.'
                : 'Off. Paid actions require approval. Your subscription is unchanged.'
              : `In every chat and agent: generations, Design and 3D edits, and a video’s new clips and captions, up to ${money(a.cap)} each start as soon as they’re proposed. Each chat’s chip can still say Ask first.`
          }
        >
          <Switch
            on={a.auto}
            label="Start paid runs without asking"
            note="setxAuto"
            onFlip={() => set({ auto: !a.auto })}
          />
        </Row>
        {(a.auto || !window.webkit?.messageHandlers?.filChat) && (
          <Row
            label="Each run up to"
            note="A run that could cost more asks first, whatever the switch says."
          >
            <div
              className="seg lv-setx-seg"
              role="group"
              aria-label="Each run up to"
            >
              {CAPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={a.cap === c}
                  onClick={() => set({ cap: c })}
                >
                  {money(c)}
                </button>
              ))}
            </div>
          </Row>
        )}
        <p className="lv-setx-note">
          <Icon name="lock" />
          <span>Deleting forever always asks, every time.</span>
        </p>
      </Group>
      <Group billing title="Tasks">
        <Row
          label="Each task up to"
          note="What the chat, or the agent in Design, 3D, Slides or a video edit, may spend on one thing you ask, its replies and runs together, before it stops and asks to go on."
        >
          <div
            className="seg lv-setx-seg"
            role="group"
            aria-label="Each task up to"
          >
            {TASK_BUDGETS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={a.task === c}
                onClick={() => set({ task: c })}
              >
                {money(c)}
              </button>
            ))}
          </div>
        </Row>
        <Row
          label="Steps"
          note="How many times it may look at what it made and take the next step on its own."
        >
          <div className="seg lv-setx-seg" role="group" aria-label="Steps">
            {TASK_STEPS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={a.steps === n}
                onClick={() => set({ steps: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </Row>
      </Group>
      <Group billing title="Small jobs">
        <Row
          label="Let Claude help as you work"
          id="setxHelp"
          note="Names a new canvas, and suggests what a node could be from the prompt you’re writing. Each costs a fraction of a cent on your Anthropic key and shows in Usage."
        >
          <Switch
            on={a.help}
            label="Let Claude help as you work"
            note="setxHelp"
            onFlip={() => set({ help: !a.help })}
          />
        </Row>
      </Group>
    </>
  );
}

/** The notes Claude keeps (server/agentNotes.js), read in every chat you
    ask it in. Each can be changed or deleted here, and one added. Nothing
    shows until they're read. */
function ClaudeNotes() {
  const { toast } = useUI();
  const [n, setN] = useState(null);
  useEffect(() => {
    let on = true;
    api('agentNotes', { op: 'list' })
      .then((r) => on && !r?.off && setN(r))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  if (!n) return null;
  /** A change, the notes as they are after it; a toast when it fails. */
  const send = (body) =>
    api('agentNotes', body).then(
      (r) => {
        if (!r?.off) setN(r);
      },
      (e) => {
        toast(e.message || 'That didn’t save. Try again.', { bad: true });
        throw e;
      },
    );
  const remove = (note) =>
    send({ op: 'delete', id: note.id }).then(
      () =>
        toast('Note deleted', {
          action: {
            label: 'Undo',
            run: () =>
              send({ op: 'add', about: 'me', text: note.text }).catch(() => {}),
          },
        }),
      () => {},
    );
  return (
    <Group title="Notes about you">
      <p className="lv-setx-note">
        Claude reads these in every chat you ask it in, and adds to them when
        you say “remember …” or tell it how you like things.
      </p>
      <NoteList notes={n.mine} most={n.most} send={send} remove={remove} />
    </Group>
  );
}

/** Notes `notes`, each to change or delete, and one to add. */
function NoteList({ notes, most, send, remove }) {
  const [adding, setAdding] = useState(false);
  const full = notes.length >= most.mine;
  return (
    <>
      {notes.map((note) => (
        <NoteRow
          key={note.id}
          note={note}
          most={most.note}
          save={(text) => send({ op: 'edit', id: note.id, text })}
          remove={() => remove(note)}
        />
      ))}
      {!notes.length && !adding && <p className="lv-setx-note">None yet.</p>}
      {adding ? (
        <NoteForm
          most={most.note}
          label="New note"
          save={(text) =>
            send({ op: 'add', about: 'me', text }).then(() => setAdding(false))
          }
          cancel={() => setAdding(false)}
        />
      ) : (
        !full && (
          <button
            type="button"
            className="btn btn-sm lv-setx-add"
            onClick={() => setAdding(true)}
          >
            <Icon name="plus" />
            Add a note
          </button>
        )
      )}
    </>
  );
}

/** One note: its words, Edit and Delete. */
function NoteRow({ note, most, save, remove }) {
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <NoteForm
        most={most}
        label="Note"
        text={note.text}
        save={(text) => save(text).then(() => setEditing(false))}
        cancel={() => setEditing(false)}
      />
    );
  return (
    <div className="toggle-row lv-setx-row lv-setx-memo">
      <span>{note.text}</span>
      <div className="lv-setx-memo-acts">
        <button
          type="button"
          className="icon-btn"
          aria-label="Edit note"
          data-tip="Edit"
          onClick={() => setEditing(true)}
        >
          <Icon name="pencil" />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Delete note"
          data-tip="Delete"
          onClick={remove}
        >
          <Icon name="trash" />
        </button>
      </div>
    </div>
  );
}

/** A note's words to write, saved with Save (or Return). */
function NoteForm({ most, label, text = '', save, cancel }) {
  const [draft, setDraft] = useState(text);
  const [busy, setBusy] = useState(false);
  const words = draft.replace(/\s+/g, ' ').trim();
  const submit = (e) => {
    e.preventDefault();
    if (!words || busy) return;
    setBusy(true);
    save(words).catch(() => setBusy(false));
  };
  return (
    <form className="lv-setx-memo-edit" onSubmit={submit}>
      <input
        className="input"
        value={draft}
        maxLength={most}
        aria-label={label}
        placeholder="One thing, in a line"
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
      />
      <button
        type="button"
        className="btn btn-sm"
        disabled={busy}
        onClick={cancel}
      >
        Cancel
      </button>
      <button
        type="submit"
        className="btn btn-sm btn-primary"
        disabled={busy || !words || words === text}
      >
        Save
      </button>
    </form>
  );
}

function NativeAgents({ sub, route }) {
  const de = window.filMacLanguage === 'de';
  const [info, setInfo] = useState(null),
    [note, setNote] = useState('');
  async function call(op) {
    try {
      const r = await fetch('/api/local-agent/' + op, {
        method: 'POST',
        headers: { 'X-Fil-Agent': 'native' },
      });
      if (!r.ok) throw Error();
      const v = await r.json();
      if (op === 'status') {
        setInfo(v);
        setNote('');
      } else
        setNote(
          'Continue in the official app in Terminal. Ask it to use Fil MCP.',
        );
    } catch {
      if (op === 'status') setInfo(false);
      setNote(
        de
          ? 'Verbindung zu den Apps nicht verfügbar. Klicke auf „Aktualisieren“, um es erneut zu versuchen.'
          : 'Can’t check local apps. Choose Refresh to try again.',
      );
    }
  }
  useEffect(() => {
    call('status');
  }, []);
  return (
    <Group title={de ? 'Abo auf diesem Mac' : 'Subscription on this Mac'}>
      {window.webkit?.messageHandlers?.filChat && (
        <>
          <Row
            label="Chat"
            note={
              de
                ? 'Nutzt immer dein angemeldetes Abo.'
                : 'Always uses your signed-in subscription.'
            }
          >
            <button
              type="button"
              className="btn"
              onClick={() =>
                window.webkit.messageHandlers.filChat.postMessage({
                  action: 'settings',
                })
              }
            >
              {de
                ? 'Zugriff, Modell und Denkstufe …'
                : 'Access, model and effort…'}
            </button>
          </Row>
          <Row
            label={
              de
                ? 'Bildeditor und Chat-Werkzeuge'
                : 'Image editor and chat tools'
            }
            note={
              sub
                ? de
                  ? 'Kein API-Schlüssel oder Ausgabenlimit nötig. Fil wechselt nie automatisch zur API.'
                  : 'No API key or budget needed. Fil never switches to a paid API on its own.'
                : de
                  ? 'Bildbearbeitung über deinen API-Schlüssel. Kostenpflichtige Chat-Werkzeuge nutzen die Kontoeinstellungen unten.'
                  : 'Image edits use your API key. Paid chat tools follow the account settings below.'
            }
          >
            <select
              className="btn"
              data-fil-billing=""
              aria-label={
                de
                  ? 'Bildeditor und Chat-Werkzeuge'
                  : 'Image editor and chat tools'
              }
              value={sub ? 'subscription' : 'api'}
              onChange={(e) => route(e.target.value)}
            >
              <option value="subscription">
                {de ? 'Nur Abo' : 'Subscription only'}
              </option>
              <option value="api">
                {de ? 'Kostenpflichtige API' : 'Paid API'}
              </option>
            </select>
          </Row>
        </>
      )}
      {Object.entries({
        codex: 'ChatGPT · Codex',
        claude: 'Claude Max · Claude Code',
        google: 'Gemini · Antigravity',
      }).map(([id, title]) => (
        <Row
          key={id}
          label={title}
          note={
            info === false
              ? de
                ? 'Status nicht verfügbar'
                : 'Status unavailable'
              : info
                ? info[id]
                  ? de
                    ? 'Angemeldet'
                    : 'Signed in'
                  : de
                    ? 'Anmeldung erforderlich'
                    : 'Sign-in required'
                : de
                  ? 'Prüfung läuft …'
                  : 'Checking…'
          }
        >
          {info && (
            <button
              type="button"
              className="btn btn-sm"
              aria-label={(info[id] ? 'Open ' : 'Sign in to ') + title}
              onClick={() => call(id)}
            >
              {info[id]
                ? de
                  ? 'Öffnen'
                  : 'Open'
                : de
                  ? 'Anmelden'
                  : 'Sign in'}
            </button>
          )}
        </Row>
      ))}
      <Row
        label={
          de
            ? 'Fil MCP im offiziellen Client nutzen'
            : 'Use Fil MCP in the official client'
        }
        note={
          note ||
          (de
            ? 'Öffnet den offiziellen Client mit deiner bestehenden Anmeldung.'
            : 'Opens the official client with your existing sign-in.')
        }
      >
        <button
          className="btn btn-sm"
          type="button"
          onClick={() => call('status')}
        >
          {de ? 'Aktualisieren' : 'Refresh'}
        </button>
      </Row>
    </Group>
  );
}
