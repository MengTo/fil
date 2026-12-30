import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { macLabels } from './scripts/macLabels.js';
import localServer from './server/local/vite.js';

/* model-viewer loads its meshopt decoder with a classic <script>, which can't
   run meshoptimizer's ES module build. Serve the package's UMD build instead,
   at a .js path (src/modelViewer.js). */
function meshoptDecoder() {
  const file = createRequire(import.meta.url).resolve(
    'meshoptimizer/decoder.cjs',
  );
  return {
    name: 'meshopt-decoder',
    configureServer(server) {
      server.middlewares.use('/meshopt_decoder.js', (req, res) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'meshopt_decoder.js',
        source: readFileSync(file),
      });
    },
  };
}

export default defineConfig({
  plugins: [macLabels(), react(), localServer(), meshoptDecoder()],
  // Nothing from .env files goes into the app: they hold provider keys, and
  // only the server reads them (server/keys.js).
  envDir: false,
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT) || 4747,
    strictPort: true,
    cors: false,
  },
  // Loaded late; bundled up front so their first use doesn't reload the page.
  optimizeDeps: { include: ['pdfjs-dist'] },
  build: {
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules\/(react|react-dom|scheduler)\//,
            },
            { name: 'three', test: /node_modules\/three\// },
          ],
        },
      },
    },
  },
});
