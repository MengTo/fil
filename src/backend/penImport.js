import { preparePen, issuesOf } from './penResources.js';
export async function penFiles(file, toast, connect = null) {
  const input = await preparePen(file, connect);
  if (!input) return [];
  const { report, pages, definitions = [], pictures = {} } = input;
  const stem = file.name.slice(0, -4) + '-' + report.sourceSHA256.slice(0, 8);
  const warnings = report.warnings;
  const missing = [
    'missing-or-unsafe-image',
    'image-not-read',
    'missing-reference',
    'outside-image-directory',
    'shader-not-executed',
  ].reduce((n, k) => n + (warnings[k] || 0), 0);
  const computed = report.layout?.measured;
  const review = issuesOf(report).length;
  const needsSystem =
    definitions.length > 0 ||
    (report.variables > 0 && pages.some((f) => f.name.endsWith('.html')));
  const images = Object.entries(pictures);
  let attached = 0;
  if (images.length) {
    if (
      !connect ||
      images.some(
        ([k, v]) =>
          !/^[a-f0-9]{64}$/.test(k) ||
          !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      )
    )
      throw new Error('Unverified image set. Kept the original.');
    const ids = new Map();
    for (let i = 0; i < images.length; i += 4) {
      const group = images.slice(i, i + 4);
      const put = await connect.pictures(group.map((row) => row[1]));
      if (put.some((item) => !item?.id) || put.length !== group.length)
        throw Error(
          'A picture could not be stored. No incomplete page was placed.',
        );
      put.forEach((v, j) => ids.set(group[j][0], v.id));
    }
    const local = (text) =>
      text.replace(/facet:pen-picture\/([a-f0-9]{64})/g, (_, k) => {
        if (!ids.has(k)) throw Error('Missing local picture');
        return 'facet:asset/' + ids.get(k);
      });
    for (const f of pages) f.data = local(f.data);
    for (const def of definitions) def.markup = local(def.markup);
    attached = ids.size;
  }
  let files = pages;
  let links = 0;
  // Plain artboards are designs too. An HTML file dropped via the generic
  // document path would be a reference node instead of a versioned page.
  if (needsSystem || attached || (connect?.create && pages.some((f) => f.name.endsWith('.html')))) {
    if (!connect) throw Error('Open a writable canvas for linked Pen designs.');
    const html = pages.filter((f) => f.name.endsWith('.html'));
    const name = stem + ' · Components';
    const linked = needsSystem
      ? (await import('./penComponents.js')).linkPenPages({
          defs: definitions,
          pages: html.map((f) => f.data),
          name,
        })
      : { pages: html.map((f) => f.data), linked: 0 };
    if (needsSystem && linked.tokens !== report.variables)
      throw Error('One or more Pen variables are missing. Kept the original.');
    links = linked.linked;
    if (links !== (warnings['component-expanded'] || 0))
      throw Error('The component count changed. Keep the Pen original.');
    const inputs = linked.pages.map((text, i) => {
      const part = html[i].name.split('.')[0];
      const frame = report.frames.find((f) => f.id === part);
      return {
        text,
        name:
          part +
          ' · ' +
          String(frame?.name || stem).slice(0, 74) +
          ' · ' +
          report.sourceSHA256.slice(0, 7),
      };
    });
    await connect.create({ name, system: linked.system, inputs });
    files = pages.filter((f) => !f.name.endsWith('.html'));
  }
  const copies = input.includeTypeCopies ? input.typeCopies || [] : [];
  const msg = [
    pages.length + ' frames',
    copies.length ? copies.length + ' editable copies' : '',
    computed ? 'Pen measurements' : 'Layout calculated locally',
    links ? links + ' linked instances' : '',
    needsSystem && report.variables ? report.variables + ' design tokens' : '',
    attached ? attached + ' pictures' : '',
    missing
      ? missing + ' unresolved references · keep the original'
      : review
        ? 'Check import warnings'
        : '',
  ]
    .filter(Boolean)
    .join(' · ');
  toast('Pen · ' + msg, { bad: !!review });
  return [...files, ...copies].map(
    ({ name, data }) =>
      new File([data], stem + '-' + name, {
        type: name.endsWith('.svg') ? 'image/svg+xml' : 'text/html',
      }),
  );
}
