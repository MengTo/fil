// Only web controls in the current Fil window. No model-supplied selector,
// scripts, keystrokes, links, file picker, credentials, or OS automation.
const controls = new Map();
const label = (e) =>
  (
    e.getAttribute('aria-label') ||
    e.getAttribute('data-tip') ||
    e.title ||
    e.placeholder ||
    e.labels?.[0]?.innerText ||
    e.innerText ||
    ''
  )
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 100);
function usable(e) {
  if (
    !e.isConnected ||
    e.closest('[data-fil-billing]') ||
    e.closest(
      '[hidden],[inert],[aria-hidden=true],[aria-disabled=true],:disabled',
    ) ||
    !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
  )
    return false;
  const b = e.getBoundingClientRect();
  const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
  return (
    top &&
    e.contains(top) &&
    !/password|token|keychain|api.?key|secret|passwort/i.test(
      [label(e), e.name, e.autocomplete].join(' '),
    )
  );
}
export function controlAction(scope, name, args) {
  if (name === 'inspect_controls') {
    controls.clear();
    const rows = [];
    for (const e of document.querySelectorAll(
      'button,[role=button],input[type=text],input[type=search],input:not([type]),textarea,select',
    )) {
      if (!usable(e) || !label(e) || e.closest('a, [contenteditable=true]'))
        continue;
      const action = e.matches('input,textarea')
        ? 'fill'
        : e.matches('select')
          ? 'select'
          : 'click';
      if (action === 'click' && e.matches('input,textarea,select')) continue;
      const id = String(rows.length + 1);
      controls.set(id, { scope, e, label: label(e), action });
      rows.push({ id, label: label(e), action });
      if (rows.length === 100) break;
    }
    return { ok: true, text: JSON.stringify(rows) };
  }
  const item = controls.get(String(args.id));
  if (
    !item ||
    item.scope !== scope ||
    item.action !== args.action ||
    item.label !== args.label ||
    !usable(item.e) ||
    label(item.e) !== item.label
  )
    return { ok: false, text: 'This control changed. Inspect the view again.' };
  controls.clear();
  const { e, action } = item;
  if (action === 'click') e.click();
  else {
    if (
      typeof args.value !== 'string' ||
      e.readOnly ||
      e.matches('input:not([type=text]):not([type=search])[type]')
    )
      return { ok: false, text: 'Not editable' };
    if (
      action === 'select' &&
      ![...e.options].some((o) => o.value === args.value && !o.disabled)
    )
      return { ok: false, text: 'Unknown option' };
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(
      e,
      args.value,
    );
    for (const type of ['input', 'change'])
      e.dispatchEvent(new Event(type, { bubbles: true }));
  }
  return {
    ok: true,
    text:
      'Input sent to ' +
      item.label +
      '. Inspect the view to verify the result.',
  };
}
