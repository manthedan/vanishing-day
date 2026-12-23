// The page under test, served to one browser: web/ as it is, the test code under /_bugs/, the painters' notes under /_notes/, and one extra script tag so that the probe is there before the museum starts.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const KIND = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/plain; charset=utf-8' };
const TAG = '<script src="/_bugs/probe.js"></script>\n';

// root: the checkout. over: a folder whose files take the place of those in web/ (to try an older or a broken version of a file without touching the checkout). said(name, body): what the page reports.
export async function serve({ root, over = null, port = 0, said = () => {} }) {
  const web = path.join(root, 'web'), here = import.meta.dirname, inside = (dir, p) => { const f = path.join(dir, p); return f.startsWith(dir + path.sep) ? f : null; };
  const find = async (p) => {
    const at = p.startsWith('/_bugs/') ? [inside(here, p.slice(7))] : p.startsWith('/_notes/') ? [inside(path.join(root, 'paintings'), p.slice(8))] : [over && inside(path.resolve(over), p), inside(web, p)];
    for (const f of at) if (f) try { return await readFile(f); } catch { /* the next one */ }
    return null;
  };
  const server = http.createServer(async (q, a) => {
    try {
      const asked = decodeURIComponent(new URL(q.url, 'http://x').pathname), p = asked === '/' ? '/index.html' : asked;
      if (q.method === 'POST') { const parts = []; for await (const c of q) parts.push(c); a.writeHead(204).end(); return await said(p.replace('/_bugs/say/', ''), Buffer.concat(parts)); }
      let body = await find(p); if (!body) return a.writeHead(404).end();
      if (p === '/index.html') { const t = body.toString(); if (!t.includes('<script type="module"')) throw new Error('index.html has no module script to put the probe in front of'); body = t.replace('<script type="module"', TAG + '<script type="module"'); }
      a.writeHead(200, { 'Content-Type': KIND[path.extname(p)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
    } catch (e) { console.error('server:', e); if (!a.headersSent) a.writeHead(500).end(); }
  });
  await new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}
