// @ts-check
import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import path from 'node:path';

/*
 * Dev-only endpoint used by /dev/render: the browser renders every listing's
 * photos with the 3D engine and posts the JPEGs here, which writes them to public/boats/.
 */
function saveRenders() {
  return {
    name: 'save-renders',
    hooks: {
      'astro:server:setup': ({ server }) => {
      server.middlewares.use('/__save', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          try {
            const { file, data } = JSON.parse(body);
            if (!/^boats\/[a-z0-9-]+\/(\d|card)\.jpg$/.test(file)) throw new Error('bad path');
            const out = path.join(process.cwd(), 'public', file);
            fs.mkdirSync(path.dirname(out), { recursive: true });
            fs.writeFileSync(out, Buffer.from(String(data).split(',')[1], 'base64'));
            res.end('ok');
          } catch (e) {
            res.statusCode = 400;
            res.end(String(e));
          }
        });
      });
      },
    },
  };
}

export default defineConfig({
  server: { port: 4321 },
  devToolbar: { enabled: false },
  integrations: [saveRenders()],
});
