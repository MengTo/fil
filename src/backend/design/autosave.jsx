import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../ui.jsx';

/* The Design tab saves itself, as Figma does: a moment after the last
   change, at most once every `gap` while changes keep coming (each save is
   a version, so a burst of edits isn't a hundred), and at once when the
   file is put away (another file shown, the editor closing, the browser tab
   hidden). Never mid-gesture: while a pointer is down or `ready()` says the
   editor is busy (text being typed in place, the agent at work), it waits.
   The history groups a run of saves into one entry (DesignHistory). */

// While any pointer is down (a drag, a slider), nothing saves.
let pressed = 0;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => (pressed = Date.now()), true);
  document.addEventListener('pointerup', () => (pressed = 0), true);
  document.addEventListener('pointercancel', () => (pressed = 0), true);
}

/** Whether a pointer is down now (a drag, a slider). */
export const pressing = () => !!pressed && Date.now() - pressed < 30000;

/** Saves the file (`save({ auto: true })`, resolving to whether it did,
    or null when it couldn't yet: busy, not failed) while it's `dirty`;
    `change` is anything new with each edit. Every save goes through
    `flush` (⌘S, closing, the agent's save before it runs), one at a time.
    Returns { flush (save now), failed (the last save didn't) }. */
export function useAutosave({
  dirty,
  change,
  save,
  active = true,
  ready = () => true,
  wait = 1800,
  gap = 30000,
}) {
  const saveRef = useRef(save);
  saveRef.current = save;
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const spacing = useRef({ wait, gap });
  spacing.current = { wait, gap };
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const last = useRef(0);
  // When the changes not saved yet began: past `gap`, they save even while
  // more keep coming.
  const since = useRef(0);
  if (dirty && !since.current) since.current = Date.now();
  if (!dirty) since.current = 0;
  const timer = useRef(0);
  const running = useRef(null);
  const mounted = useRef(true);
  const dropped = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!dirty) setFailed(false);
  }, [dirty]);
  /** The next try, `ms` from now (one at a time). */
  const later = (ms) => {
    clearTimeout(timer.current);
    if (mounted.current)
      timer.current = setTimeout(() => flush(), Math.max(0, ms));
  };
  /** When a change saves: a moment after the last one, no sooner than `gap`
      after the save before, and no later than `gap` after it began. */
  const due = () => {
    const now = Date.now();
    const { wait, gap } = spacing.current;
    return Math.max(
      last.current + gap - now,
      Math.min(wait, (since.current || now) + gap - now),
    );
  };
  /** Saves now, unless there's nothing to save; after any save on its way. */
  const flush = useCallback(async ({ force = false, manual = false } = {}) => {
    clearTimeout(timer.current);
    while (running.current) await running.current;
    if (!dirtyRef.current || dropped.current) return true;
    // Busy: again in a moment (unless it must go now).
    if (
      !force &&
      ((pressed && Date.now() - pressed < 30000) || !readyRef.current())
    ) {
      later(900);
      return false;
    }
    last.current = Date.now();
    // ⌘S is a version of its own (it isn't folded into the next save).
    running.current = Promise.resolve(saveRef.current({ auto: !manual })).catch(
      () => false,
    );
    const ok = await running.current;
    running.current = null;
    if (ok === null) {
      // Not yet (another save, the agent): soon, not a failure.
      later(900);
      return false;
    }
    if (mounted.current) setFailed(!ok);
    // A failure tries again later, not on every change; changes made while
    // it saved are saved in their turn.
    if (!ok) later(30000);
    else if (dirtyRef.current) later(due());
    return ok;
    // The refs hold what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A native close can arrive before the idle autosave. The window waits
  // for every open design tab. Don't drop edits when a write fails.
  useEffect(() => {
    if (!navigator.userAgent.includes('FilMac/')) return;
    const flushAll = (event) => {
      if (!dirtyRef.current && !running.current) return;
      event.detail.saves.push(
        flush({ force: true, manual: !!event.detail.manual }),
      );
    };
    window.addEventListener('fil:save-designs', flushAll);
    return () => window.removeEventListener('fil:save-designs', flushAll);
  }, [flush]);
  // A change: saved when it's due.
  useEffect(() => {
    if (!dirty || running.current) return;
    later(due());
    // On each change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, change]);
  // Put away (another file shown, the browser tab hidden): saved now.
  useEffect(() => {
    if (!active && dirtyRef.current) flush();
  }, [active, flush]);
  useEffect(() => {
    mounted.current = true;
    const hide = () =>
      document.visibilityState === 'hidden' && dirtyRef.current && flush();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      // Gone without closing (the view itself went): what's left saves.
      mounted.current = false;
      clearTimeout(timer.current);
      if (dirtyRef.current && !running.current && !dropped.current)
        Promise.resolve(saveRef.current({ auto: true })).catch(() => {});
    };
  }, [flush]);
  /** Its changes thrown away (Discard): nothing more saves. */
  const drop = useCallback(() => {
    dropped.current = true;
    clearTimeout(timer.current);
  }, []);
  return { flush, failed, drop };
}

/** What the bar says of saving, in place of a Save button: saving, saved,
    or (when a save failed) not saved, with Retry. */
export function SaveState({ saving, dirty, failed, onRetry }) {
  if (failed && dirty)
    return (
      <button
        type="button"
        className="dz-saved bad"
        data-tip="Your changes aren’t saved yet. Try again"
        onClick={onRetry}
      >
        <Icon name="warn" />
        Not saved · Retry
      </button>
    );
  return (
    <span
      className="dz-saved"
      role="status"
      aria-live="polite"
      data-tip="Changes save as you go, each a version in the history · ⌘S saves now"
    >
      {saving ? (
        <span className="spin" />
      ) : (
        <Icon name={dirty ? 'dot' : 'check'} />
      )}
      {saving ? 'Saving…' : dirty ? 'Edited' : 'Saved'}
    </span>
  );
}
