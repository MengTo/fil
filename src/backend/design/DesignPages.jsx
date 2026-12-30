import { useEffect, useRef, useState } from 'react';
import { FigImport } from './FigImport.jsx';
import { Icon, useUI } from '../ui.jsx';

/* The Pages section at the top of the Design tab's left panel, as in
   Figma: the site's pages, its design system and its data (a React app's
   own pages, at their routes), the open one marked, and a way to add a
   page (`onAdd` in place of the menu of ways). Each opens in place, keeping its changes and undo
   (DesignStudio.jsx). */

const SHUT = 'fil.design.pagesShut';
const readShut = () => {
  try {
    return localStorage.getItem(SHUT) === '1';
  } catch {
    return false;
  }
};

/** A name typed in place: Enter keeps it, Esc or leaving it empty
    doesn't. */
export function NameInput({ value = '', placeholder, onDone }) {
  const done = useRef(false);
  const finish = (v) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <input
      className="dz-text dz-name-in"
      autoFocus
      defaultValue={value}
      placeholder={placeholder}
      aria-label="Name"
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(e.currentTarget.value.trim());
        if (e.key === 'Escape') finish('');
      }}
      onBlur={(e) => finish(e.currentTarget.value.trim())}
    />
  );
}

/** A file's name in an editor's bar, renamed in place on a double-click
    (`onRename`, when it can be), over what it is (`sub`). */
/** The end of an editor's subtitle, " · saves as you go", left out on a
    narrow window: the bar's save state says it there (design.css). */
export const SavesAsYouGo = () => (
  <span className="dz-sub-more"> · saves as you go</span>
);

export function EditorTitle({ name, sub, onRename }) {
  const [naming, setNaming] = useState(false);
  return (
    <span className="lv-lb-title">
      {naming ? (
        <NameInput
          value={name}
          onDone={(v) => {
            setNaming(false);
            if (v && v !== name) onRename(v);
          }}
        />
      ) : (
        <b
          className="lv-ellipsis"
          onDoubleClick={onRename ? () => setNaming(true) : undefined}
        >
          {name}
        </b>
      )}
      <small>{sub}</small>
    </span>
  );
}

/** What a row's menu does, from DesignStudio's `studio` (null where it
    can't): `here(key)` duplicates the file shown as it is now, unsaved
    changes and all. Any editor showing Pages passes these as `actions`. */
export const pageActions = (studio, here = null) =>
  studio?.setHome
    ? {
        duplicate: (key) =>
          here && key === studio.current ? here(key) : studio.duplicate(key),
        setHome: studio.setHome,
        settings: studio.showSettings,
        remove: studio.remove,
        linksTo: studio.linksTo,
      }
    : null;

/** Deleting a page, asked first: how many links lead to it (read from the
    site's files) and whether its navigation's links go with it. */
function DeleteAsk({ page, linksTo, onDelete, onClose }) {
  const [links, setLinks] = useState(null);
  const [unlink, setUnlink] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    if (page.inSite) linksTo(page.key).then((r) => on && setLinks(r));
    else setLinks({ nav: 0, other: 0, pages: [] });
    return () => {
      on = false;
    };
  }, [page.key, page.inSite, linksTo]);
  useEffect(() => {
    // Esc closes this, not the Design tab behind it (whose keys listen on
    // the document: the window hears them first). Its other keys stay its own.
    const key = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ')
        e.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);
  const n = links?.nav || 0;
  const others = links?.pages || [];
  return (
    <div
      className="scrim on dz-ask"
      role="dialog"
      aria-modal="true"
      aria-label={`Delete ${page.name}`}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal dz-ask-b dz-del">
        <b>Delete {page.name}?</b>
        <p>
          It comes off the canvas, as a node deleted there does: Undo in the
          message that follows brings it back, and its file stays in your
          library.
          {page.slug ? ` Its address, /${page.slug}, is free again.` : ''}
        </p>
        {page.inSite && (
          <div className="dz-del-links" aria-live="polite">
            {!links ? (
              <span className="dz-del-wait">
                <span className="spin" />
                Looking for links to it…
              </span>
            ) : n ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={unlink}
                className={'fz-check' + (unlink ? ' on' : '')}
                onClick={() => setUnlink((v) => !v)}
              >
                <span className="fz-box">
                  {unlink && <Icon name="check" />}
                </span>
                <span>
                  Remove {n === 1 ? 'the link' : `the ${n} links`} to it from
                  the navigation
                  <small>Every page’s nav bar and footer follow</small>
                </span>
              </button>
            ) : (
              <span className="dz-del-none">
                <Icon name="check-c" />
                No navigation links to it
              </span>
            )}
            {others.length > 0 && (
              <p className="dz-del-note">
                <Icon name="warn" />
                {others.length === 1
                  ? `${others[0]} links to it in its content`
                  : `${others.slice(0, 3).join(', ')}${others.length > 3 ? ` and ${others.length - 3} more` : ''} link to it in their content`}
                : those links will be marked as leading nowhere.
              </p>
            )}
          </div>
        )}
        <div className="dz-ask-row">
          <button
            type="button"
            className="btn btn-sm btn-plain"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            autoFocus
            disabled={busy || (page.inSite && !links)}
            onClick={async () => {
              setBusy(true);
              await onDelete(page.key, { unlink: n > 0 && unlink });
              onClose();
            }}
          >
            {busy ? <span className="spin" /> : <Icon name="trash" />}
            Delete page
          </button>
        </div>
      </div>
    </div>
  );
}

// Requests to name a page just made, each taken once (its editor opens
// again on the renamed page with the same request).
const namedOnce = new Set();

export default function DesignPages({
  pages,
  current,
  dirty,
  isSystem,
  canAi,
  // The site's collections ({ key, name, count }), each of which can have
  // a detail page.
  collections = [],
  onOpen,
  onNew,
  onAdd,
  addTip = 'Add a page',
  // Renames a page, system or data (by key) on a double-click; an app's
  // own routes are named in its code.
  onRename,
  // What a page's row menu does (by key): { duplicate, setHome, settings,
  // remove(key, {unlink}), linksTo }, and each page's links that lead
  // nowhere (`dead`, by key). Without them, rows have no menu.
  actions = null,
  dead = null,
  // A page just made ({ key, seq }): its name, ready to type over, once.
  nameNow = null,
  // Pages brought in (DesignEditor's importPage): { link(href, onStep),
  // file(File) }, each resolving true once the page is made; without it,
  // there's no Import.
  onImport = null,
}) {
  const { openMenu } = useUI();
  const [shut, setShut] = useState(readShut);
  const pageList = useRef(null);
  useEffect(() => {
    const list = pageList.current;
    const selected = list?.querySelector('[aria-selected="true"]');
    if (!selected || !list.clientHeight) return;
    const item = selected.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (item.top < box.top) list.scrollTop += item.top - box.top;
    else if (item.bottom > box.bottom)
      list.scrollTop += item.bottom - box.bottom;
  }, [current, shut, pages.length]);
  // Describing a page for a model to make, and whether it's being started.
  const [describing, setDescribing] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  // A website's address being typed to bring its page in, and where that
  // has got ('Getting example.com'), while it's being brought.
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState('');
  const [step, setStep] = useState(null);
  const linkField = useRef(null);
  const fileInput = useRef(null);
  const figInput = useRef(null);
  const [figFile, setFigFile] = useState(null);
  useEffect(() => {
    setFigFile(null);
  }, [current]);
  useEffect(() => {
    if (linking) linkField.current?.focus();
  }, [linking]);
  const bring = async () => {
    const t = href.trim();
    if (!t || step) return;
    const url = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : 'https://' + t;
    setStep('Getting the page');
    try {
      if (await onImport.link(url, setStep)) {
        setHref('');
        setLinking(false);
      }
    } finally {
      setStep(null);
    }
  };
  // The one being renamed, by key; the one being deleted (asked first).
  const [naming, setNaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  useEffect(() => {
    if (
      !nameNow?.seq ||
      namedOnce.has(nameNow.seq) ||
      !onRename ||
      !pages?.some((p) => p.key === nameNow.key)
    )
      return;
    namedOnce.add(nameNow.seq);
    setShut(false);
    setNaming(nameNow.key);
  }, [nameNow?.seq, nameNow?.key, pages, onRename]);
  const field = useRef(null);
  /** A row's menu (its ⋯, or a right-click at `at`): Rename, Duplicate,
      Set as home page, Page settings and Delete, as Framer's. */
  const rowMenu = (p, at) => {
    const page = p.kind === 'page';
    const items = [
      onRename &&
        p.kind !== 'route' && { label: 'Rename', v: 'rename', icon: 'pencil' },
      page &&
        actions?.duplicate && {
          label: 'Duplicate',
          v: 'duplicate',
          icon: 'dup',
          sub: 'A copy as it’s saved, linked in the navigation',
        },
      page &&
        p.inSite &&
        actions?.setHome && {
          label: p.home ? 'This is the home page' : 'Set as home page',
          v: 'home',
          icon: 'home',
          disabled: p.home,
          sub: p.home ? 'At / (index.html)' : 'It moves to /, and links follow',
        },
      page &&
        actions?.settings && {
          label: 'Page settings…',
          v: 'settings',
          icon: 'sliders',
          sub: 'Address, title, description, social image',
        },
      page && actions?.remove && { sep: true },
      page &&
        actions?.remove && {
          label: 'Delete page…',
          v: 'delete',
          icon: 'trash',
          danger: !p.home,
          disabled: p.home,
          sub: p.home ? 'Set another page as home first' : undefined,
        },
    ].filter(Boolean);
    if (!items.length) return;
    openMenu(at, items, (v) => {
      if (v === 'rename') setNaming(p.key);
      else if (v === 'duplicate') actions.duplicate(p.key);
      else if (v === 'home') actions.setHome(p.key);
      else if (v === 'settings') actions.settings(p.key);
      else if (v === 'delete') setDeleting(p);
    });
  };
  useEffect(() => {
    if (describing) field.current?.focus();
  }, [describing]);
  const toggle = () => {
    setShut((s) => {
      try {
        localStorage.setItem(SHUT, s ? '0' : '1');
      } catch {
        // A per-browser convenience only.
      }
      return !s;
    });
  };
  const add = (e) =>
    openMenu(
      e.currentTarget,
      [
        {
          label: 'Blank page',
          v: 'blank',
          icon: 'file',
          sub: 'Free · the same colours and type, nothing else',
        },
        !isSystem && {
          label: 'Duplicate this page',
          v: 'duplicate',
          icon: 'dup',
          sub: 'Free · as it is now, with your changes',
        },
        canAi && {
          label: 'New page with AI…',
          v: 'ai',
          icon: 'spark',
          sub: 'Made to match, from your description',
        },
        // A page per entry of a collection, designed once (Framer's CMS
        // detail page).
        ...(collections.length
          ? [{ sep: true }, { h: 'A page for each entry' }]
          : []),
        ...collections.map((c) => ({
          label: `Detail page for ${c.name}`,
          v: 'detail:' + c.key,
          icon: 'database',
          sub: `Free · ${c.key}/<slug>.html · ${c.count} ${c.count === 1 ? 'entry' : 'entries'}`,
        })),
        // A page from elsewhere, as it is there, to change here.
        ...(onImport
          ? [
              { sep: true },
              { h: 'Import' },
              {
                label: 'From a website…',
                v: 'import:link',
                icon: 'link',
                sub: 'Free · its page as it is there',
              },
              {
                label: 'From an HTML file…',
                v: 'import:file',
                icon: 'file',
                sub: 'Free · a page from your computer',
              },
              ...(onImport.figfile
                ? [
                    {
                      label:
                        window.filMacLanguage === 'de'
                          ? 'Aus einer Figma-Datei…'
                          : 'From a Figma file…',
                      v: 'import:figfile',
                      icon: 'file',
                      sub:
                        window.filMacLanguage === 'de'
                          ? 'Seite aus einer lokalen .fig-Datei wählen'
                          : 'Choose a page from a local .fig file',
                    },
                  ]
                : []),
              {
                label: 'From Figma',
                v: 'import:figma',
                icon: 'copy',
                sub: 'Copy layers in Figma, then paste here',
              },
            ]
          : []),
      ].filter(Boolean),
      (v) => {
        if (v === 'import:link') {
          setShut(false);
          setDescribing(false);
          return setLinking(true);
        }
        if (v === 'import:figfile') return figInput.current?.click();
        if (v === 'import:file') return fileInput.current?.click();
        if (v === 'import:figma') return onImport.figma?.();
        if (v !== 'ai') return onNew(v);
        setLinking(false);
        setShut(false);
        setDescribing(true);
      },
    );
  const make = async () => {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setBusy(true);
    try {
      if (await onNew('ai', prompt)) {
        setText('');
        setDescribing(false);
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={'dz-pages' + (shut ? ' shut' : '')} aria-label="Pages">
      <div className="ly-sec dz-pages-h">
        <button
          type="button"
          className="dz-pages-t"
          aria-expanded={!shut}
          onClick={toggle}
        >
          <Icon name={shut ? 'chev-r' : 'chev-d'} />
          Pages
          {shut && <span className="dz-pages-n">{pages.length}</span>}
        </button>
        {(onNew || onAdd) && (
          <button
            type="button"
            className="dz-ly-b dz-pages-add"
            aria-label="Add a page"
            data-tip={addTip}
            onClick={onAdd || add}
          >
            <Icon name="plus" />
          </button>
        )}
      </div>
      {!shut && (
        <div
          ref={pageList}
          className="dz-pages-l"
          role="listbox"
          aria-label="Pages"
        >
          {pages.map((p) => {
            const on = p.key === current;
            const wait = !p.ready;
            // The home page shows a house, as in Framer.
            const icon =
              p.kind === 'system'
                ? 'component'
                : p.kind === 'data'
                  ? 'database'
                  : p.home
                    ? 'home'
                    : 'file';
            // Being renamed: its name typed in place (not in a button).
            if (naming === p.key)
              return (
                <div
                  key={p.key}
                  className={'ly dz-page naming' + (on ? ' on' : '')}
                >
                  <Icon name={icon} />
                  <NameInput
                    value={p.name}
                    onDone={(v) => {
                      setNaming(null);
                      if (v && v !== p.name) onRename(p.key, v);
                    }}
                  />
                </div>
              );
            const broken = (p.kind === 'page' && dead?.get(p.key)) || [];
            const menu = actions && !wait && p.kind !== 'route';
            return (
              <div
                key={p.key}
                className={'dz-page-row' + (menu ? ' has-menu' : '')}
                onContextMenu={
                  menu
                    ? (e) => (
                        e.preventDefault(),
                        rowMenu(p, { x: e.clientX, y: e.clientY })
                      )
                    : undefined
                }
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={
                    'ly dz-page' + (on ? ' on' : '') + (wait ? ' wait' : '')
                  }
                  data-tip={
                    wait
                      ? p.running
                        ? 'Still being made: it opens once it’s done'
                        : 'Nothing made yet'
                      : p.home
                        ? 'The home page, at /'
                        : p.slug
                          ? `/${p.slug}`
                          : undefined
                  }
                  onClick={() => !on && !wait && onOpen(p.key)}
                  onDoubleClick={
                    onRename && p.kind !== 'route'
                      ? () => setNaming(p.key)
                      : undefined
                  }
                >
                  <Icon name={icon} />
                  <span className="t">{p.name}</span>
                  {p.sub && <small className="dz-page-sub">{p.sub}</small>}
                  {p.running ? (
                    <span className="s">
                      <span className="spin" />
                      Making
                    </span>
                  ) : (
                    <>
                      {broken.length > 0 && (
                        <span
                          className="dz-page-warn"
                          aria-label={`${broken.length} ${broken.length === 1 ? 'link leads' : 'links lead'} nowhere`}
                          data-tip={`${broken.length === 1 ? 'A link leads' : `${broken.length} links lead`} nowhere: ${broken
                            .slice(0, 3)
                            .map((x) => x.href)
                            .join(', ')}${broken.length > 3 ? '…' : ''}`}
                        />
                      )}
                      {dirty.has(p.key) && (
                        <span
                          className="dz-page-dot"
                          aria-label="Unsaved changes"
                          data-tip="Unsaved changes"
                        />
                      )}
                    </>
                  )}
                </button>
                {menu && (
                  <button
                    type="button"
                    className="dz-page-more"
                    aria-label={`More for ${p.name}`}
                    data-tip="Rename, duplicate, settings, delete"
                    onClick={(e) => rowMenu(p, e.currentTarget)}
                  >
                    <Icon name="dots" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {/* A page added from here, in sight below the others (the ＋ above
          does the same). */}
      {!shut && (onNew || onAdd) && (
        <button
          type="button"
          className="ly dz-page dz-page-adder"
          onClick={onAdd || add}
        >
          <Icon name="plus" />
          <span className="t">New page</span>
        </button>
      )}
      {!shut && describing && (
        <form
          className="dz-pages-ai"
          onSubmit={(e) => {
            e.preventDefault();
            make();
          }}
        >
          <textarea
            ref={field}
            rows={3}
            value={text}
            placeholder="Describe the page, like “a pricing page with three plans”"
            aria-label="Describe the new page"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') setDescribing(false);
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                make();
              }
            }}
          />
          <div className="dz-pages-ai-row">
            <button
              type="button"
              className="btn btn-sm btn-plain"
              onClick={() => setDescribing(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={!text.trim() || busy}
            >
              {busy ? <span className="spin" /> : <Icon name="spark" />}
              Make page
            </button>
          </div>
        </form>
      )}
      {onImport?.figfile && (
        <input
          type="file"
          ref={figInput}
          hidden
          accept=".fig"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              setShut(false);
              setLinking(false);
              setDescribing(false);
              setFigFile(file);
            }
          }}
        />
      )}
      {figFile && onImport?.figfile && !shut && (
        <FigImport
          key={current + '-' + figFile.name}
          file={figFile}
          close={() => setFigFile(null)}
          add={onImport.figfile}
        />
      )}
      {!shut && linking && (
        <form
          className="dz-pages-ai"
          onSubmit={(e) => {
            e.preventDefault();
            bring();
          }}
        >
          <input
            ref={linkField}
            type="url"
            className="input"
            value={href}
            placeholder="https://example.com/pricing"
            aria-label="The page’s address"
            disabled={!!step}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') setLinking(false);
            }}
          />
          <div className="dz-pages-ai-row">
            {step && <small className="dz-pages-step">{step}</small>}
            <button
              type="button"
              className="btn btn-sm btn-plain"
              onClick={() => setLinking(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={!href.trim() || !!step}
            >
              {step ? <span className="spin" /> : <Icon name="download" />}
              Import
            </button>
          </div>
        </form>
      )}
      {onImport && (
        <input
          ref={fileInput}
          type="file"
          accept=".html,.htm,text/html"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) onImport.file(f);
          }}
        />
      )}
      {deleting && actions?.remove && (
        <DeleteAsk
          page={deleting}
          linksTo={actions.linksTo}
          onDelete={actions.remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
