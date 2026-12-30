import { readFig } from './figmaFile.js';

let design;
self.onmessage = async ({ data }) => {
  try {
    if (data.file) {
      if (data.file.size > 32 * 1024 * 1024)
        throw Error('Choose a .fig file up to 32 MB.');
      design = await readFig(new Uint8Array(await data.file.arrayBuffer()));
      self.postMessage({ names: design.names });
    } else {
      const page = design.render(data.index);
      self.postMessage({ page });
    }
  } catch (e) {
    self.postMessage({ error: e.message || 'This file could not be read.' });
  }
};
