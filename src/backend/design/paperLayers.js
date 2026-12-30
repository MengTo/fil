// Runs in the editor iframe only. Let WebKit cache separate strips of a
// large sheet. Manual slots paint the real nodes without changing their
// order, light-DOM parents, IDs, markup or coordinates in the source.
export function paperLayers(doc) {
  const page = doc.querySelector('body > div[data-pen-frame]');
  if (
    !page ||
    page.childElementCount < 6000 ||
    page.shadowRoot ||
    !doc.defaultView.HTMLSlotElement?.prototype.assign
  )
    return;
  const [w, h] = page.dataset.penFrame.split(' ').map(Number);
  if (!(w * h >= 8000000)) return;

  // A new containing block is only neutral for absolute, pixel-sized
  // leaves. Stacking, percentages, rich text and flows stay on the normal
  // rendering path. Bound the total backing area on scattered layouts.
  const chunk = 1500;
  function fixedLeaf(node) {
    const s = node.style;
    return (
      s &&
      !node.childElementCount &&
      node.hasAttribute('data-pen-id') &&
      (node.dataset.penType === 'text' ||
        node.dataset.penType === 'rectangle') &&
      s.position === 'absolute' &&
      !s.right &&
      !s.bottom &&
      !s.zIndex &&
      !s.transform &&
      !s.mixBlendMode &&
      !s.backdropFilter &&
      [s.left, s.top, s.width, s.height].every((v) => /^-?[\d.]+px$/.test(v))
    );
  }
  function eligible(nodes) {
    if (nodes.length < 6000 || page.style.position !== 'relative') return false;
    let area = 0;
    for (let first = 0; first < nodes.length; first += chunk) {
      let left = Infinity,
        top = Infinity,
        right = -Infinity,
        bottom = -Infinity;
      for (let i = first; i < Math.min(first + chunk, nodes.length); i++) {
        const node = nodes[i],
          s = node.style;
        if (!fixedLeaf(node)) return false;
        const x = parseFloat(s.left),
          y = parseFloat(s.top);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + parseFloat(s.width));
        bottom = Math.max(bottom, y + parseFloat(s.height));
      }
      area += (right - left) * (bottom - top);
      if (area > 2 * w * h) return false;
    }
    return true;
  }

  const nodes = Array.from(page.childNodes);
  if (!eligible(nodes)) return;
  let shadow;
  try {
    shadow = page.attachShadow({ mode: 'open', slotAssignment: 'manual' });
  } catch {
    return; // A document with an existing closed shadow tree.
  }
  function distribute(list, grouped) {
    const fragment = doc.createDocumentFragment();
    for (let i = 0; i < list.length; i += chunk) {
      const slot = doc.createElement('slot');
      if (grouped) {
        const strip = doc.createElement('div');
        strip.style.cssText =
          'position:absolute;left:0;top:0;width:0;height:0;overflow:visible;transform:translateZ(0)';
        strip.append(slot);
        fragment.append(strip);
      } else fragment.append(slot);
      slot.assign(
        ...list
          .slice(i, i + chunk)
          .filter((n) => n.nodeType === 1 || n.nodeType === 3),
      );
    }
    shadow.replaceChildren(fragment);
  }
  distribute(nodes, true);
  // During drag, nudges or typing, never detach the edited element.
  // Structural edits redistribute in source order. When content starts
  // relying on its containing block, go back to transparent slots.
  let grouped = true;
  const observer = new doc.defaultView.MutationObserver((records) => {
    if (records.some((m) => m.target === page && m.type === 'childList')) {
      const current = Array.from(page.childNodes);
      grouped = eligible(current);
      distribute(current, grouped);
    } else if (grouped && records.some((m) => !fixedLeaf(m.target))) {
      grouped = false;
      for (const strip of shadow.children) strip.style.display = 'contents';
    }
  });
  observer.observe(page, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
}
