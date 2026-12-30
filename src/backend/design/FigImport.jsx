import { useEffect, useRef, useState } from 'react';

// Read local copies outside the UI thread. Discard results when the active
// page changes, the user cancels or decoding takes too long.
export function FigImport({ file, close, add }) {
  const ref = useRef(null);
  const [names, list] = useState([]),
    [index, select] = useState(0);
  const [page, show] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  const de =
    window.filMacLanguage === 'de' || document.documentElement.lang === 'de';
  useEffect(() => {
    const worker = new Worker(
      new URL('./figmaFile.worker.js', import.meta.url),
      { type: 'module' },
    );
    let timer;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        worker.terminate();
        fail(de ? 'Datei zu komplex.' : 'This file took too long to open.');
      }, 15000);
    };
    ref.current = (index) => {
      worker.postMessage({ index });
      arm();
    };
    worker.onerror = () => {
      clearTimeout(timer);
      fail(de ? 'Datei nicht lesbar.' : 'Unable to read this file.');
    };
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) fail(data.error);
      if (data.names) {
        list(data.names);
        ref.current(0);
      }
      if (data.page) show(data.page);
    };
    show(null);
    fail('');
    list([]);
    select(0);
    worker.postMessage({ file });
    arm();
    return () => {
      clearTimeout(timer);
      worker.terminate();
      ref.current = null;
    };
  }, [file, de]);
  return (
    <div className="dz-pages-ai" data-fig-import="">
      <b>{file.name}</b>
      {!!names.length && (
        <select
          className="input"
          aria-label={de ? 'Figma-Seite' : 'Figma page'}
          value={index}
          disabled={busy || (!page && !error)}
          onChange={(e) => {
            const i = +e.target.value;
            select(i);
            fail('');
            show(null);
            ref.current?.(i);
          }}
        >
          {names.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
      )}
      <small role="status">
        {error ||
          (page
            ? de
              ? page.layers + ' Ebenen · ' + page.pictures + ' Bilder'
              : page.layers + ' layers · ' + page.pictures + ' images'
            : '…')}
      </small>
      {!!page?.spots && (
        <small>
          {page.spots} {de ? 'fehlende Bilder' : 'missing images'}
        </small>
      )}
      {!!page?.skipped?.length && (
        <small>
          {de ? 'Übersprungen' : 'Skipped'} · {page.skipped.join(', ')}
        </small>
      )}
      <div className="dz-pages-ai-row">
        <button
          className="btn btn-sm btn-plain"
          disabled={busy}
          onClick={close}
        >
          {de ? 'Abbrechen' : 'Cancel'}
        </button>
        <button
          className="btn btn-sm btn-primary"
          disabled={busy || !page}
          onClick={async () => {
            wait(true);
            try {
              if (await add(page)) close();
            } catch (e) {
              fail(e.message);
            } finally {
              wait(false);
            }
          }}
        >
          {de ? 'Importieren' : 'Import'}
        </button>
      </div>
    </div>
  );
}
