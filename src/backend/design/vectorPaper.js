// An SVG measured in px has no declared print size. A source label can
// suggest one, never authorize one. Keep the artwork and viewBox untouched.
export function fitWidthMm(value, box) {
  const input = String(value).trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(input)) return null;
  const width = Number(input.replace(',', '.'));
  const height = (width * box.height) / box.width;
  if (![width, height].every((x) => Number.isFinite(x) && x > 0 && x <= 5080))
    return null;
  return { width, height };
}
export function paperHint(name, box) {
  if (box.physical) return null;
  const hits = [
    ...String(name ?? '').matchAll(
      /(?:^|[^\d.,+-])(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm)\b/gi,
    ),
  ];
  if (hits.length !== 1) return null;
  const [, x, y, u] = hits[0],
    scale = u.toLowerCase() === 'cm' ? 10 : 1;
  const guess = fitWidthMm(Number(x.replace(',', '.')) * scale, box);
  return guess &&
    Math.abs(guess.height - Number(y.replace(',', '.')) * scale) < 0.01
    ? guess
    : null;
}
const show = (n) => String(Number(n.toFixed(5)));
export function choosePaper(root, box) {
  if (box.physical) return Promise.resolve(box);
  const title =
    root.getAttribute('data-name') ||
    root.querySelector(':scope > [data-name]')?.getAttribute('data-name');
  const hint = paperHint(title, box);
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-label', 'Vector PDF size');
    dlg.style.cssText =
      'max-width:min(360px,calc(100vw - 32px));margin:auto;border-radius:18px;border:1px solid #494950;padding:22px;color:#fafafb;background:#1a1b1f;box-shadow:0 12px 64px #0008;font:14px/1.5 system-ui;color-scheme:dark';
    const add = (tag, text, css) => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.style.cssText = css;
      dlg.append(el);
      return el;
    };
    add('h2', 'Vector PDF size', 'font-size:19px;margin:0 0 6px');
    add(
      'p',
      hint
        ? 'The artwork is in pixels. Check the size suggested by the layer name.'
        : 'The artwork is in pixels. Set the print width or use the suggested width at 96 pixels per inch.',
      'color:#c6c7cf;margin:0 0 16px',
    );
    const label = add('label', 'Width in mm', 'display:block;margin:0 0 6px');
    const field = add(
      'input',
      '',
      'width:100%;padding:10px;box-sizing:border-box;font:inherit;border:1px solid #686976;border-radius:8px;background:#111216;color:#fff',
    );
    label.htmlFor = field.id = 'fil-paper-width';
    field.inputMode = 'decimal';
    field.maxLength = 18;
    field.value = show((hint || box).width);
    const info = add(
      'p',
      '',
      'min-height:20px;margin:8px 0 18px;font-variant-numeric:tabular-nums',
    );
    info.setAttribute('aria-live', 'polite');
    const css =
      'cursor:pointer;border:none;padding:9px 14px;font:inherit;border-radius:9px;';
    const cancel = add(
      'button',
      'Cancel',
      css + 'background:#35353d;color:#fff;margin-right:8px',
    );
    const ok = add(
      'button',
      'Export PDF',
      css + 'color:#191a1d;background:#f6f7fa',
    );
    const size = () => fitWidthMm(field.value, box);
    function change() {
      const dims = size();
      info.textContent = dims
        ? show(dims.width) +
          ' × ' +
          show(dims.height) +
          ' mm · Proportions locked'
        : 'Enter a positive size up to 5,080 mm per side.';
      ok.disabled = !dims;
      ok.style.opacity = dims ? '1' : '0.5';
    }
    function finish(answer) {
      dlg.close();
      dlg.remove();
      resolve(answer);
    }
    const submit = () => {
      const result = size();
      if (result) finish(result);
    };
    field.oninput = change;
    cancel.onclick = () => finish(null);
    ok.onclick = submit;
    dlg.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.target === field && e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      finish(null);
    });
    document.body.append(dlg);
    change();
    dlg.showModal();
    field.focus();
    field.select();
  });
}
