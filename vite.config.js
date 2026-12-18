import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

/** Recursively lists the files of a directory, relative to `root`. */
function listFiles(dir, root = dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full, root) : [relative(root, full).replaceAll('\\', '/')];
  });
}

/**
 * Emits `sw.js` from `sw/service-worker.js`, injecting the full list of built files
 * (hashed bundles + public assets) so the app shell works offline from the first install.
 */
function serviceWorkerPlugin() {
  return {
    name: 'tilde-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const bundled = Object.keys(bundle).filter((file) => !file.endsWith('.map'));
      const publicFiles = listFiles('public');
      const files = [...new Set(['index.html', ...bundled, ...publicFiles])].filter((f) => f !== 'sw.js');
      const version = createHash('sha1').update(files.sort().join('|')).digest('hex').slice(0, 10);
      const precache = ['./', ...files.map((f) => `./${f}`)];
      const source = readFileSync('sw/service-worker.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative base so the build works from any sub-path (e.g. GitHub Pages /repo/).
  base: './',
  plugins: [react(), tailwindcss(), serviceWorkerPlugin()],
});
