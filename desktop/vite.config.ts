import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const DATA_ROOT = path.resolve(__dirname, '..', 'data');

const MIME: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

function dataMiddleware(req: any, res: any, next: any) {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]);
  const target = path.join(DATA_ROOT, rel);
  if (!target.startsWith(DATA_ROOT) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    return next();
  }
  const ext = path.extname(target).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  fs.createReadStream(target).pipe(res);
}

function serveAndCopyDataPlugin(): Plugin {
  return {
    name: 'serve-and-copy-data',
    configureServer(server) {
      server.middlewares.use('/data', dataMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/data', dataMiddleware);
    },
    writeBundle(options) {
      const outDir = options.dir || path.resolve(__dirname, 'dist');
      const dest = path.join(outDir, 'data');
      fs.cpSync(DATA_ROOT, dest, { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serveAndCopyDataPlugin()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
