const labelForMac = (en,de) => globalThis.filMacLanguage === 'de' ? de : en;
// File inputs only hand us the selected File objects. Never request a local
// filename or an Internet URL from a .pen document.

// Paths here are keys into a finite set of File objects. A leading '..'
// is useful when the artwork lives in a subfolder. Never walk above the
// root the owner selected, even if a similarly named file is present.
function insideSelection(base, path) {
  const stack = base ? base.split('/') : [];
  for (const item of path.split('/')) {
    if (item === '..') {
      if (!stack.length) return null;
      stack.pop();
    } else if (!item || item.startsWith('.')) return null;
    else stack.push(item);
  }
  return stack.join('/').normalize('NFC');
}
async function selectedBase(files, input, sha) {
  const candidates = files.filter(
    (f) =>
      f.webkitRelativePath && f.name === input.name && f.size === input.size,
  );
  if (candidates.length !== 1) return '';
  const copy = candidates[0];
  const hash = await crypto.subtle.digest('SHA-256', await copy.arrayBuffer());
  if (
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('') !== sha
  )
    return '';
  return copy.webkitRelativePath.split('/').slice(1, -1).join('/');
}
export function matchResources(
  required,
  files,
  { loose = false, base = '' } = {},
) {
  const byPath = new Map(),
    byName = new Map(),
    counts = new Map();
  function add(map, key, f) {
    key = key.normalize('NFC');
    if (map.get(key) === f) return;
    map.set(key, map.has(key) ? null : f);
  }
  for (const file of files) {
    if (!file?.name || !/\.(?:png|webp|jpe?g|pen|glsl)$/i.test(file.name))
      continue;
    const path = file.webkitRelativePath;
    if (path) {
      const relative = path.split('/').slice(1).join('/');
      if (relative.split('/').some((s) => !s || s.startsWith('.'))) continue;
      add(byPath, relative, file);
    } else add(byName, file.name, file);
  }
  for (const { path, relative, remote } of required) {
    if (remote) continue;
    const key = (relative || path).split('/').at(-1).normalize('NFC');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const matched = new Map();
  for (const { path, relative, remote } of required) {
    if (remote) continue;
    const request = (relative || path).normalize('NFC');
    const exact = insideSelection(base, request),
      key = request.split('/').at(-1);
    const f =
      exact && byPath.has(exact)
        ? byPath.get(exact)
        : (loose || key === request) && counts.get(key) === 1
          ? byName.get(key)
          : null;
    if (f) matched.set(path, f);
  }
  return matched;
}

const reviewLabels = {
  'missing-reference': 'unresolved components',
  'unresolved-variable': 'unresolved variables',
  'unsupported-node': 'unsupported layers',
  'unsupported-fill': 'unsupported fills',
  'unmapped-icon': 'unavailable icons',
  'shader-not-executed': 'custom shaders',
  'image-not-read': 'image placements without a file',
  'missing-or-unsafe-image': 'image placements without a file',
  'outside-image-directory': 'image placements without a file',
  'font-unavailable': 'unbundled fonts',
  'external-library': 'external libraries',
  'image-transform': 'image transforms',
  'ambiguous-rotation': 'rotations to review',
  'rotation-review': 'rotations to review',
  'rich-text-review': 'rich text layers',
  'nested-library': 'nested libraries',
  'unknown-format': 'unverified Pen versions',
  'invalid-grid': 'invalid gradient grids',
  'mesh-opacity-or-color-review': 'mesh gradients to check',
  'invalid-mesh-handle': 'invalid gradient handles',
  'effect-review': 'effects without a direct equivalent',
  'unmeasured-layer': 'layers without calculated geometry',
  'font-metric-review': 'text measurements to check',
  'variant-set-as-frames': 'variant sets stored as separate components',
  'unsupported-ellipse': 'partial ellipses or rings to check',
  'invalid-polygon': 'invalid polygon vertex counts',
  'polygon-review': 'polygon fills to check',
};
export function issuesOf(report) {
  return Object.entries(report.warnings || {})
    .filter(([key, n]) => n && reviewLabels[key])
    .map(([key, n]) => n + ' ' + reviewLabels[key]);
}

function choose(name, resources, issues, notice, copies = []) {
  return new Promise((resolve) => {
    const box = document.createElement('dialog');
    box.setAttribute('aria-label', labelForMac('Review Pen import', "Pen-Import prüfen"));
    box.style.cssText =
      'max-width:min(470px,calc(100vw - 32px));box-sizing:border-box;padding:24px;border:1px solid #44454a;border-radius:20px;background:#1a1b1f;color:#f6f7fa;box-shadow:0 12px 64px #0008;font:14px/1.5 system-ui;color-scheme:dark;overflow-wrap:anywhere';
    const add = (tag, text, css = '', parent = box) => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.style.cssText = css;
      parent.append(el);
      return el;
    };
    const cancel = () => close(null);
    function close(result) {
      box.close();
      box.remove();
      resolve(result);
    }
    box.addEventListener('cancel', (e) => {
      e.preventDefault();
      cancel();
    });
    add('h2', labelForMac('Review Pen import', "Pen-Import prüfen"), 'font-size:20px;margin:0 0 6px');
    add('b', name, 'display:block;max-height:3em;overflow:auto');
    add(
      'p',
      resources.length
        ? labelForMac('Select the folder containing both your .pen file and its assets. To locate one file, click its name below. Web images need a local copy.', "Wähle den Ordner mit der .pen-Datei und den Bildern. Klicke für einzelne Dateien auf den Namen. Für Webbilder brauchst du eine lokale Kopie.")
        : issues.length ? labelForMac('Some layers may look different in Fil. The Pen original will stay intact.', "Einige Ebenen können in Fil anders aussehen. Das Original bleibt erhalten.")
        : labelForMac('The original vector outlines will be kept.', "Die ursprünglichen Vektorpfade bleiben erhalten."),
      'color:#c3c4ca',
    );
    if (issues.length) add('p', issues.join(' · '), 'color:#ffd39e');
    if (notice) add('p', notice, 'color:#ffd39e');
    let editable;
    if (copies.length) {
      const label = add('label', '', 'display:flex;align-items:flex-start;gap:10px;padding:12px;background:#28292f;border-radius:10px;cursor:pointer;margin:12px 0');
      editable = add('input', '', 'margin:4px 0;accent-color:#c5caff', label);
      editable.type = 'checkbox';
      editable.setAttribute('aria-label', labelForMac('Add editable text copies', "Kopien mit bearbeitbarem Text anlegen"));
      const count = copies.reduce((n, c) => n + c.fields, 0);
      add('span', labelForMac('Add editable text copies · ', "Kopien mit bearbeitbarem Text anlegen · ") + count +
        labelForMac(' text layers matched the original curves. Check spacing and line length after editing.', " Textebenen stimmen mit den Originalpfaden überein. Prüfe nach dem Bearbeiten Abstände und Zeilenlängen."), '', label);
    }
    if (resources.length) {
      add(
        'p',
        resources.length === 1
          ? labelForMac('1 file to locate', "1 Datei fehlt")
          : resources.length + labelForMac(' files to locate', " Dateien fehlen"),
        'margin-bottom:0;font-weight:600',
      );
      const list = add(
        'ul',
        '',
        'max-height:140px;padding:12px 12px 12px 28px;background:#101115;border-radius:10px;overflow:auto;font:12px/1.8 ui-monospace,monospace',
      );
      for (const r of resources) {
        const label = r.remote || r.relative || r.path;
        const row = add('li', '', 'margin:3px 4px 3px 0', list);
        const link = add(
          'button',
          label,
          'cursor:pointer;background:transparent;color:#bfd6ff;border:0;text-decoration:underline;padding:0;text-align:left;overflow-wrap:anywhere;font:inherit',
          row,
        );
        link.type = 'button';
        link.title = labelForMac('Choose a local file for ', "Lokale Datei wählen für ") + label;
        link.onclick = () => pick(false, r);
        if (r.remote)
          add('span', ' · ' + r.link.slice(0, 7), 'color:#b8bdca', row);
      }
    }
    function button(label, fn, primary = false) {
      const b = add(
        'button',
        label,
        'padding:8px 12px;margin:6px 6px 0 0;cursor:pointer;font:inherit;border:0;border-radius:9px;color:' +
          (primary
            ? '#101115;background:#f0f3ff'
            : '#e6e7ea;background:#33343a'),
      );
      b.type = 'button';
      b.onclick = fn;
      return b;
    }
    function pick(folder, dependency) {
      const f = document.createElement('input');
      f.type = 'file';
      f.multiple = !dependency;
      if (folder) f.setAttribute('webkitdirectory', '');
      else
        f.accept = dependency
          ? {
              image: '.png,.webp,.jpg,.jpeg',
              library: '.pen',
              shader: '.glsl',
            }[dependency.kind]
          : '.pen,.glsl,.png,.webp,.jpg,.jpeg';
      f.onchange = () => {
        if (f.files.length)
          close({ files: [...f.files], loose: !folder, dependency });
      };
      f.hidden = true;
      box.append(f);
      f.click();
    }
    if (resources.length) {
      button(labelForMac('Choose project folder', "Projektordner wählen"), () => pick(true), true);
      button(labelForMac('Choose files', "Dateien auswählen"), () => pick(false));
      add('div', '', 'height:8px');
    }
    const done = button(labelForMac('Cancel', "Abbrechen"), cancel);
    button(
      resources.length ? labelForMac('Import with missing files', "Mit fehlenden Dateien importieren") : issues.length ? labelForMac('Import with warnings', "Trotz Hinweisen importieren") : labelForMac('Import', "Importieren"),
      () => close({ skip: true, editable: !!editable?.checked }),
      !resources.length && !issues.length,
    );
    document.body.append(box);
    box.showModal();
    if (!resources.length) done.focus();
  });
}

async function convert(file, picked) {
  let body = file,
    headers = { 'Content-Type': 'application/octet-stream' };
  if (picked.size) {
    body = new FormData();
    headers = {};
    body.set('document', file, 'drawing.pen');
    let bytes = 0;
    for (const [name, item] of picked) {
      if (
        item.size > 32 * 1024 * 1024 ||
        (bytes += item.size) > 96 * 1024 * 1024
      )
        throw Error(
          'A Pen companion file exceeds 32 MiB or the set exceeds 96 MiB. No page was imported.',
        );
      body.set('file-' + encodeURIComponent(name), item, 'attachment');
    }
  }
  const r = await fetch('/api/pen-import', { method: 'POST', headers, body });
  if (!r.ok)
    throw Error(
      r.status === 413
        ? 'This Pen document is too large.'
        : 'Pen import failed. Check the original file and selected dependencies.',
    );
  return r.json();
}

export async function preparePen(file, connect) {
  if (file.size > 32 * 1024 * 1024) throw Error('Pen input exceeds 32 MiB.');
  const chosen = new Map(),
    pool = (connect?.files || []).filter((f) => f !== file);
  let last = '',
    base = '',
    result = await convert(file, chosen),
    notice = '';
  for (;;) {
    const resources = result.report.resources || [],
      problems = issuesOf(result.report);
    const copies = result.typeCopies || [];
    if (!resources.length && !problems.length && !copies.length) return result;
    const pending = JSON.stringify(resources);
    if (resources.length && pending !== last) {
      last = pending;
      const found = matchResources(resources, pool, { loose: true, base });
      if (found.size) {
        for (const [path, f] of found) {
          chosen.set(path, f);
          connect?.used?.add(f);
        }
        result = await convert(file, chosen);
        continue;
      }
    }
    const answer = await choose(file.name, resources, problems, notice, copies);
    if (!answer) return null;
    if (answer.skip) return { ...result, includeTypeCopies: answer.editable };
    if (!answer.loose)
      base = await selectedBase(answer.files, file, result.report.sourceSHA256);
    const matches = answer.dependency
      ? new Map([[answer.dependency.path, answer.files[0]]])
      : matchResources(resources, answer.files, { ...answer, base });
    if (!matches.size) {
      notice =
        'No unique match. Select a common parent folder, or click a file name to locate it.';
      continue;
    }
    for (const [path, f] of matches) chosen.set(path, f);
    if (!answer.loose) pool.push(...answer.files);
    result = await convert(file, chosen);
    notice =
      JSON.stringify(result.report.resources || []) === pending
        ? 'These files could not be used. Check their names and formats.'
        : '';
  }
}
