// The page under test, served to one browser: web/ as it is, the test code under /_bugs/, the painters' notes under /_notes/, and one extra script tag so that the probe is there before the museum starts (two with ?othercard, see othercard.js).
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const KIND = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/plain; charset=utf-8' };
const TAG = (n) => `<script src="/_bugs/${n}.js"></script>\n`;

// root: the checkout. more: a folder with other test code, served as /_more/. over: a folder whose files take the place of those in web/ (to try an older or a broken version of a file without touching the checkout). said(name, body): what the page reports.
// For measuring (tests/speed): plain: without the extra script tags. keep: for how many seconds the browser may keep a file. zip: words and numbers packed on their way, as most hosts do it.
export async function serve({ root, over = null, more = null, port = 0, said = () => {}, plain = false, keep = 0, zip = false }) {
  const web = path.join(root, 'web'), packed = new Map(), here = import.meta.dirname, inside = (dir, p) => { const f = path.join(dir, p); return f.startsWith(dir + path.sep) ? f : null; };
  const find = async (p) => {
    const at = p.startsWith('/_bugs/') ? [inside(here, p.slice(7))] : p.startsWith('/_more/') ? [more && inside(path.resolve(more), p.slice(7))] : p.startsWith('/_notes/') ? [inside(path.join(root, 'paintings'), p.slice(8))] : [over && inside(path.resolve(over), p), inside(web, p)];
    for (const f of at) if (f) try { return await readFile(f); } catch { /* the next one */ }
    return null;
  };
  const server = http.createServer(async (q, a) => {
    try {
      const url = new URL(q.url, 'http://x'), asked = decodeURIComponent(url.pathname), p = asked === '/' ? '/index.html' : asked;
      if (q.method === 'POST') { const parts = []; for await (const c of q) parts.push(c); a.writeHead(204).end(); return await said(p.replace('/_bugs/say/', ''), Buffer.concat(parts)); }
      let body = await find(p); if (!body) return a.writeHead(404).end();
      if (p === '/index.html' && !plain) { const t = body.toString(); if (!t.includes('<script type="module"')) throw new Error('index.html has no module script to put the probe in front of'); body = t.replace('<script type="module"', TAG('probe') + (url.searchParams.has('othercard') ? TAG('othercard') : '') + '<script type="module"'); }
      const head = { 'Content-Type': KIND[path.extname(p)] ?? 'application/octet-stream', 'Cache-Control': keep ? `max-age=${keep}` : 'no-store' }; if (zip && /\.(html|js|json)$/.test(p) && /gzip/.test(q.headers['accept-encoding'])) { if (!packed.has(p)) packed.set(p, gzipSync(body)); body = packed.get(p); head['Content-Encoding'] = 'gzip'; }
      a.writeHead(200, { ...head, 'Content-Length': body.length }).end(body);
    } catch (e) { console.error('server:', e); if (!a.headersSent) a.writeHead(500).end(); }
  });
  await new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}
