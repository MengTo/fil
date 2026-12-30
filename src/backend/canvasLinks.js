const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Whether `s` is an id a link can carry. */
export const isId = (s) => UUID.test(s || '');

/* What a canvas link can open over its canvas, each by its node (which
   stays as its files change): `node`, the canvas with that node picked and
   in view; `video`, the video editor; `doc`, a document full screen;
   `view`, its file full screen (a picture, a video, a model, a sound, a
   PDF, a page, a post); `edit`, a picture on Edit; and `design`, the
   Design tab. View and Edit can name one of the node's files, after it. */
export const SCREENS = ['node', 'video', 'doc', 'view', 'edit', 'design'];
const FILED = ['view', 'edit'];

// The saved listing can be one version behind a just-committed canvas row.
// A file screen fixes its starting asset on mount. Open it from the fresh
// listing so that an old version is never mistaken for the editable one.
export const canShowKeptCanvas = (route) =>
  !route.open || route.open.screen === 'node';

/** The canvas a hash links to: { id, invalid }, and for its big chat
    (#canvas/<id>/chat, or /chat/<chat> for one chat) `chat`, the chat's id
    or '' for the latest; for a screen over it (#canvas/<id>/video/<node>)
    `open`: { screen, node, file? }. Anything else after the id is
    invalid. */
export function canvasRoute(hash = '') {
  const route = hash.replace(/^#/, '');
  if (!route.startsWith('canvas/')) return { id: null, invalid: false };
  const [id, sub, one, two, ...rest] = route.slice(7).split('/');
  const bad = { id: null, invalid: true };
  if (!UUID.test(id)) return bad;
  const canvas = id.toLowerCase();
  if (sub === undefined) return { id: canvas, invalid: false };
  if (sub === 'chat') {
    if (two !== undefined || (one && !UUID.test(one))) return bad;
    return { id: canvas, invalid: false, chat: one ? one.toLowerCase() : '' };
  }
  if (!SCREENS.includes(sub) || !UUID.test(one || '') || rest.length)
    return bad;
  if (two !== undefined && !(FILED.includes(sub) && UUID.test(two))) return bad;
  const open = { screen: sub, node: one.toLowerCase() };
  if (two) open.file = two.toLowerCase();
  return { id: canvas, invalid: false, open };
}

/** The hash of canvas `id`, or of its big chat when `chat` is given (a
    chat's id, or '' for the latest). */
export function canvasHash(id, chat) {
  if (!UUID.test(id)) throw new Error('Invalid canvas link.');
  if (chat != null && chat !== '' && !UUID.test(chat))
    throw new Error('Invalid chat link.');
  return (
    '#canvas/' +
    id.toLowerCase() +
    (chat == null ? '' : '/chat' + (chat ? '/' + chat.toLowerCase() : ''))
  );
}

/** The hash of canvas `id` with `open` ({ screen, node, file? }) over it, or
    of the canvas alone. */
export function screenHash(id, open) {
  if (!open) return canvasHash(id);
  const { screen, node, file } = open;
  if (
    !SCREENS.includes(screen) ||
    !UUID.test(node || '') ||
    (file != null && !(FILED.includes(screen) && UUID.test(file)))
  )
    throw new Error('Invalid canvas link.');
  return (
    canvasHash(id) +
    '/' +
    screen +
    '/' +
    node.toLowerCase() +
    (file ? '/' + file.toLowerCase() : '')
  );
}

export const canvasUrl = (origin, id, open) =>
  new URL('/' + screenHash(id, open), origin).href;
