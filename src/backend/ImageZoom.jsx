import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { FITTED, ZOOM_MOST, keepView, zoomView } from './imageTools.js';

// The viewer and the editor use the same picture coordinates. Only listen on
// the picture stage, so scrolling a menu, the chat or the canvas stays local.
export function useImageZoom(stage, active, fitted, setView, fingers) {
  function zoomAt(by, cx, cy) {
    const r = stage.current?.getBoundingClientRect();
    if (!r || !fitted || !Number.isFinite(by) || by <= 0) return;
    const at = [
      cx == null ? 0 : cx - r.left - r.width / 2,
      cy == null ? 0 : cy - r.top - r.height / 2,
    ];
    setView((v) => zoomView(v, by, at, fitted, [r.width, r.height]));
  }
  const zoom = useRef();
  zoom.current = zoomAt;
  useEffect(() => {
    const el = stage.current;
    if (!active || !el || !fitted) return;
    let last = 1;
    function wheel(e) {
      if (
        e.target.closest?.(
          'input,textarea,button,select,[role="dialog"] [role="menu"]',
        )
      )
        return;
      e.preventDefault();
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
      ) {
        setView((v) =>
          keepView(
            {
              ...v,
              x: v.x - (e.deltaX || e.deltaY),
              y: v.y - (e.shiftKey ? 0 : e.deltaY),
            },
            fitted,
            [el.clientWidth, el.clientHeight],
          ),
        );
        return;
      }
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      zoom.current(
        Math.exp(
          -Math.min(60, Math.max(-60, dy)) *
            (e.ctrlKey || e.metaKey ? 0.01 : 0.004),
        ),
        e.clientX,
        e.clientY,
      );
    }
    function pinch(e) {
      e.preventDefault();
      if (fingers?.current.size) return;
      if (e.type === 'gesturestart') last = 1;
      else if (e.scale > 0) {
        zoom.current(e.scale / last, e.clientX, e.clientY);
        last = e.scale;
      }
    }
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('gesturestart', pinch);
    el.addEventListener('gesturechange', pinch);
    return () => {
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('gesturestart', pinch);
      el.removeEventListener('gesturechange', pinch);
    };
  }, [active, fitted, stage, setView, fingers]);
  return zoomAt;
}

export function ZoomStep({ out, view, zoomAt, disabled }) {
  const de = window.filMacLanguage === 'de';
  const label = out
    ? de
      ? 'Verkleinern'
      : 'Zoom out'
    : de
      ? 'Vergrößern'
      : 'Zoom in';
  return (
    <button
      type="button"
      className="btn btn-plain btn-sm lv-picture-step"
      aria-label={label}
      title={label}
      disabled={disabled || (out ? view.z <= 1 : view.z >= ZOOM_MOST)}
      onClick={() => zoomAt(out ? 0.8 : 1.25)}
    >
      {out ? '−' : '+'}
    </button>
  );
}

export default function ImageZoom({ children }) {
  const stage = useRef(null),
    drag = useRef(null);
  const [view, setView] = useState(FITTED);
  const [fitted, setFitted] = useState(null);
  const [pixelRatio, setPixelRatio] = useState(1);
  const de = window.filMacLanguage === 'de';
  const zoomAt = useImageZoom(stage, true, fitted, setView);
  const reset = de ? 'Einpassen' : 'Fit';
  useLayoutEffect(() => {
    const el = stage.current;
    const img = el.querySelector('img');
    function measure() {
      if (!img?.naturalWidth || !el.clientWidth || !el.clientHeight) return;
      const k = Math.min(
        el.clientWidth / img.naturalWidth,
        el.clientHeight / img.naturalHeight,
      );
      const size = [img.naturalWidth * k, img.naturalHeight * k];
      setFitted(size);
      setPixelRatio(k);
      setView((v) => keepView(v, size, [el.clientWidth, el.clientHeight]));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    img?.addEventListener('load', measure);
    measure();
    return () => {
      observer.disconnect();
      img?.removeEventListener('load', measure);
    };
  }, []);
  useEffect(() => {
    function key(e) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        e.target.closest?.('input,textarea,[contenteditable=true]') ||
        !stage.current?.offsetWidth
      )
        return;
      if (e.key === '0') setView(FITTED);
      else if (['+', '='].includes(e.key)) zoomAt(1.25);
      else if (e.key === '-') zoomAt(0.8);
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  const step = { zoomAt, view, disabled: !fitted };
  return (
    <div
      ref={stage}
      className={'lv-picture-view' + (view.z > 1 ? ' enlarged' : '')}
      style={{
        '--size': view.z * 100 + '%',
        '--dx': view.x + 'px',
        '--dy': view.y + 'px',
      }}
      onClick={(e) => {
        if (e.detail === 1 && view.z === 1 && e.target.tagName === 'IMG')
          zoomAt(2, e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (
          !fitted ||
          view.z === 1 ||
          e.button !== 0 ||
          e.target.tagName !== 'IMG'
        )
          return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          id: e.pointerId,
          x: e.clientX - view.x,
          y: e.clientY - view.y,
        };
      }}
      onPointerMove={(e) => {
        if (drag.current?.id !== e.pointerId) return;
        setView(
          keepView(
            {
              z: view.z,
              x: e.clientX - drag.current.x,
              y: e.clientY - drag.current.y,
            },
            fitted,
            [e.currentTarget.clientWidth, e.currentTarget.clientHeight],
          ),
        );
      }}
      onLostPointerCapture={() => (drag.current = null)}
    >
      {children}
      <div role="group" aria-label="Zoom" className="lv-picture-controls">
        <ZoomStep {...step} out />
        <button
          type="button"
          className="btn btn-plain btn-sm"
          aria-label={reset}
          title={reset + ' (⌘0)'}
          onClick={() => setView(FITTED)}
        >
          {view.z === 1 ? reset : Math.round(pixelRatio * view.z * 100) + '%'}
        </button>
        <ZoomStep {...step} />
      </div>
    </div>
  );
}
