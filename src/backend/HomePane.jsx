import { useEffect, useState } from 'react';
import { Icon, boardStyle } from './ui.jsx';
import CanvasCards, { Snap, Still, Thumb, useBoards } from './CanvasCards.jsx';
import { FirstCanvasArt } from './emptyArt.jsx';
import './homeTools.css';

/* Home, where the studio opens: every canvas on one page, most recently
   edited first, and every project on another, like Figma's Recents. Above
   them, the tools: the chat with Claude and the views that make one kind of
   file. */

// The tools: where each opens, its icon, name, what it makes and its key.
const TOOLS = [
  ['chat', 'comment', 'Chat', 'Ask Claude to make anything', 'T'],
  ['image', 'image', 'Image', 'Pictures from a prompt', 'I', 'var(--c1)'],
  ['video', 'film', 'Video', 'Clips from words or a picture', 'V', 'var(--c2)'],
  ['3d', 'cube', '3D', 'Models from a picture', 'M', 'var(--c3)'],
  ['code', 'terminal', 'Code', 'Pages, apps and more', 'O', 'var(--ok)'],
];

const TABS = [
  ['canvases', 'Canvases'],
  ['projects', 'Projects'],
];
const VISUAL = ['image', 'video', '3d'];
const time = (iso) => (iso ? Date.parse(iso) : 0);
const count = (n, one, many) => {
  const word = n === 1 ? one : many;
  const labels = { canvas:'Arbeitsfläche', canvases:'Arbeitsflächen',
    project:'Projekt', projects:'Projekte', file:'Datei', files:'Dateien' };
  return n+' '+(globalThis.filMacLanguage === 'de' ? labels[word] || word : word);
};
// The shape of each cell in a project's cover, by how many it shows, so a
// canvas miniature in it isn't stretched.
const CELLS = {
  1: [1.6],
  2: [0.8, 0.8],
  3: [0.8, 1.6, 1.6],
  4: [1.6, 1.6, 1.6, 1.6],
};
// Cards shown while the workspace loads, before anyone knows how many
// canvases it has: two rows of the grid at most widths.
const WAITING = 8;
// Lengths of the placeholder lines, varied so they read as names and facts.
const TITLE = ['62%', '78%', '48%', '70%', '56%'];
const FACTS = ['54%', '46%', '60%', '42%'];

export default function HomePane({
  tab,
  setTab,
  loading,
  canvases,
  projects,
  assets,
  editable,
  projectOf,
  snaps,
  saveSnapshot,
  openCanvas,
  showProject,
  newCanvas,
  newProject,
  canvasDrag,
  canvasDrop,
  canvasMenu,
  projectMenu,
  mayDeleteProject,
  dropOn,
  swatch,
}) {
  const [search, setSearch] = useState('');
  if (!TABS.some(([v]) => v === tab)) tab = 'canvases';
  const q = search.trim().toLowerCase();
  // Canvases without a snapshot yet show (and save) a live miniature.
  const unsnapped = snaps ? canvases.filter((c) => !snaps.has(c.id)) : [];
  const minis = useBoards(unsnapped, assets, editable && saveSnapshot);
  const lastEdit = (c) =>
    time(snaps?.get(c.id)?.edited || minis.get(c.id)?.at || c.created_at);
  // The grid waits for the first load's snapshots and miniatures, so cards
  // don't reshuffle as each arrives; canvases added later sort in as they come.
  const ready =
    snaps && canvases.every((c) => snaps.has(c.id) || minis.get(c.id));
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!loading && ready) setSettled(true);
  }, [loading, ready]);
  const projectIn = (c) => projects.find((p) => p.id === projectOf(c));
  const nameOf = (c) => projectIn(c)?.name;
  const recent = canvases
    .slice()
    .sort(
      (a, b) =>
        lastEdit(b) - lastEdit(a) || time(b.created_at) - time(a.created_at),
    );
  const live = assets.filter((a) => !a.archived);
  const folders = projects
    .map((p) => {
      const inside = recent.filter((c) => projectOf(c) === p.id);
      const files = live.filter((a) => a.project_id === p.id);
      const at = Math.max(
        time(p.created_at),
        ...inside.map(lastEdit),
        ...files.map((a) => time(a.created_at)),
      );
      return { p, inside, files, at };
    })
    .sort((a, b) => b.at - a.at);
  const shownCanvases = recent.filter(
    (c) => !q || (c.name + ' ' + (nameOf(c) || '')).toLowerCase().includes(q),
  );
  const shownProjects = folders.filter(
    (f) => !q || f.p.name.toLowerCase().includes(q),
  );
  const onProjects = tab === 'projects';
  const [shown, total] = onProjects
    ? [shownProjects.length, projects.length]
    : [shownCanvases.length, canvases.length];
  return (
    <section className="pane on" data-pane="home">
      <div className="lib">
        <nav className="lv-home-tools" aria-label="Make">
          {TOOLS.map(([id, icon, name, what, key, color]) => (
            <a key={id} className="lv-home-tool" href={'#' + id}
              onClick={(event) => {
                if (id !== 'chat' || !globalThis.filMacLanguage || !window.webkit?.messageHandlers?.filChat) return;
                event.preventDefault();
                window.webkit.messageHandlers.filChat.postMessage({ action: 'show' });
              }}>
              <span className="lv-home-toolic" aria-hidden="true">
                <Icon name={icon} style={color && { color }} />
              </span>
              <span className="lv-home-toolt">
                <b>{name}</b>
                <small className="lv-ellipsis">{what}</small>
              </span>
              <kbd>{key}</kbd>
            </a>
          ))}
        </nav>
        <div className="lib-bar">
          <div className="lib-search">
            <Icon name="search" />
            <label className="vh" htmlFor="homeQ">
              Search {onProjects ? 'projects' : 'canvases'}
            </label>
            <input
              className="input"
              id="homeQ"
              placeholder={onProjects ? 'Search projects' : 'Search canvases'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="seg" role="group" aria-label="Show">
            {TABS.map(([v, l]) => (
              <button
                key={v}
                type="button"
                aria-pressed={tab === v}
                onClick={() => setTab(v)}
              >
                {l}
              </button>
            ))}
          </div>
          <span className="sp" />
          <span className="lib-count num">
            {loading
              ? ''
              : q
                ? `${shown} of ${total}`
                : onProjects
                  ? count(total, 'project', 'projects')
                  : count(total, 'canvas', 'canvases')}
          </span>
          {editable && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onProjects ? newProject : newCanvas}
            >
              <Icon name="plus" />
              {onProjects ? 'New project' : 'New canvas'}
            </button>
          )}
        </div>
        {loading || (!onProjects && !settled) ? (
          <div className="lv-pcvs-grid" aria-busy="true">
            <span className="vh" role="status">
              Loading your workspace…
            </span>
            {loading
              ? Array.from({ length: WAITING }, (_, i) => (
                  <WaitCard key={i} i={i} />
                ))
              : canvases.map((c, i) => (
                  <WaitCard key={c.id} i={i} canvas={c} sw={swatch(c.id)} />
                ))}
          </div>
        ) : shown ? (
          <div className="lv-pcvs-grid">
            {onProjects ? (
              shownProjects.map((f) => (
                <ProjectCard
                  key={f.p.id}
                  {...f}
                  snaps={snaps}
                  minis={minis}
                  drop={canvasDrop(f.p.id)}
                  dropping={dropOn === f.p.id}
                  open={() => showProject(f.p.id)}
                  menu={
                    editable && mayDeleteProject?.(f.p)
                      ? (anchor) => projectMenu(anchor, f.p)
                      : null
                  }
                />
              ))
            ) : (
              <CanvasCards
                canvases={shownCanvases}
                snaps={snaps}
                boards={minis}
                editable={editable}
                openCanvas={openCanvas}
                canvasDrag={canvasDrag}
                canvasMenu={canvasMenu}
                swatch={swatch}
                project={projectIn}
                showProject={showProject}
              />
            )}
          </div>
        ) : (
          <div
            className={
              'lv-empty' + (!q && !onProjects ? ' lv-empty-first' : '')
            }
          >
            {!q && !onProjects ? (
              <FirstCanvasArt />
            ) : (
              <div className="lv-empty-art" aria-hidden="true">
                <span style={{ color: 'var(--c1)' }}>
                  <Icon name={onProjects ? 'folder' : 'canvas'} />
                </span>
                <span style={{ color: 'var(--c2)' }}>
                  <Icon name="image" />
                </span>
                <span style={{ color: 'var(--c3)' }}>
                  <Icon name="cube" />
                </span>
              </div>
            )}
            <h2>
              {q
                ? `Nothing matches “${search.trim()}”.`
                : onProjects
                  ? 'No projects yet.'
                  : 'Start your first canvas.'}
            </h2>
            <p>
              {q
                ? `Try another ${onProjects ? 'project' : 'canvas'} name.`
                : onProjects
                  ? 'Projects group canvases and files. Drag canvases onto one from the sidebar.'
                  : 'Write a prompt, wire it into an image, then turn that image into 3D. A canvas keeps every step connected.'}
            </p>
            {!q && editable && (
              <div className="lv-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onProjects ? newProject : newCanvas}
                >
                  <Icon name="plus" />
                  {onProjects ? 'New project' : 'New canvas'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** A canvas card while it loads: its miniature's dot grid pulsing, and its
    swatch, name and facts as lines until they're known. Shaped like the
    card it stands in for, so nothing moves when that arrives. */
function WaitCard({ i, canvas, sw }) {
  return (
    <div className="lv-ccard lv-ccard-wait" aria-hidden="true">
      <div className="lv-ccard-a">
        <div className="lv-thumb lv-thumb-wait" />
        <span className="lv-ccard-meta">
          {canvas ? (
            <span className="board-sw" style={boardStyle(canvas, sw)} />
          ) : (
            <span className="lv-sk lv-sk-sw" />
          )}
          <span className="lv-ccard-t">
            <b className="lv-ellipsis">
              {canvas ? (
                canvas.name
              ) : (
                <i className="lv-sk" style={{ width: TITLE[i % 5] }} />
              )}
            </b>
            <small>
              <i className="lv-sk" style={{ width: FACTS[i % 4] }} />
            </small>
          </span>
        </span>
      </div>
    </div>
  );
}

/** A project as a file card: a cover of its latest canvases, then its latest
    images, videos and models, its name, and what's in it. Canvases dragged
    from the sidebar drop onto it. Its options (`menu`), for whoever may
    delete it. */
function ProjectCard({
  p,
  inside,
  files,
  snaps,
  minis,
  drop,
  dropping,
  open,
  menu,
}) {
  const cells = [
    ...inside.map((c) => ({
      id: c.id,
      snap: snaps?.get(c.id),
      board: minis.get(c.id),
    })),
    ...files
      .filter((a) => VISUAL.includes(a.kind))
      .map((a) => ({ id: a.id, asset: a })),
  ].slice(0, 4);
  const shapes = CELLS[cells.length];
  const facts = [
    inside.length && count(inside.length, 'canvas', 'canvases'),
    files.length && count(files.length, 'file', 'files'),
  ].filter(Boolean);
  return (
    <div
      className={'lv-ccard lv-pcard' + (dropping ? ' lv-drop' : '')}
      {...drop}
    >
      <a href="#library" className="lv-ccard-a" onClick={open}>
        {cells.length ? (
          <div className="lv-pcover" data-n={cells.length} aria-hidden="true">
            {cells.map((cell, i) => (
              <div key={cell.id} className="lv-pcell">
                {cell.snap ? (
                  <Snap snap={cell.snap} />
                ) : cell.asset ? (
                  <Still
                    asset={cell.asset}
                    icon={
                      { video: 'film', '3d': 'cube' }[cell.asset.kind] ||
                      'image'
                    }
                  />
                ) : (
                  <Thumb board={cell.board} aspect={shapes[i]} />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="lv-pcover lv-thumb-empty" aria-hidden="true">
            <Icon name="folder" />
          </div>
        )}
        <span className="lv-ccard-meta">
          <span className="lv-pfolder">
            <Icon name="folder" />
          </span>
          <span className="lv-ccard-t">
            <b className="lv-ellipsis">{p.name}</b>
            <small className="lv-ellipsis">
              {facts.length ? facts.join(' · ') : 'Empty'}
            </small>
          </span>
        </span>
      </a>
      {menu && (
        <button
          type="button"
          className="icon-btn lv-ccard-more"
          aria-label={`Options for ${p.name}`}
          onClick={(e) => menu(e.currentTarget)}
        >
          <Icon name="dots" />
        </button>
      )}
    </div>
  );
}
