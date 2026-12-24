// A browser page to measure in: agent-browser opens it, and the browser's own debugging line tells it to be slow, to forget its files, and what came over the wire.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const sh = promisify(execFile), ARGS = '--no-sandbox,--use-gl=angle,--use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist';
export const ab = (session, ...a) => sh('agent-browser', a, { timeout: 120000, env: { ...process.env, AGENT_BROWSER_SESSION: session, AGENT_BROWSER_ARGS: ARGS } }).then((r) => r.stdout.trim());

// What a visitor sits before. down: bytes a second. wait: milliseconds before an answer begins. slower: how many times slower the page's processor is.
export const SETTINGS = {
  full: { size: [1280, 720] },
  home: { size: [1280, 720], down: 50e6 / 8, wait: 20 },
  phone: { size: [390, 844], down: 10e6 / 8, wait: 60, slower: 4, touch: true, ask: 'hand' },
};

export async function open(session) {
  await ab(session, 'open', 'about:blank'); const ws = new WebSocket(await ab(session, 'get', 'cdp-url')); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0, set = SETTINGS.full, sessionId = null, browser = null; const asked = new Map(), heard = new Set(), workers = new Set();
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { asked.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const cmd = (m, p, s = sessionId) => send(m, p, s);
  // Workers are pages of their own to the browser: slow their wire and, if it lets us, their processor as well.
  const slow = async (s) => { await cmd('Network.enable', {}, s).catch(() => {}); await cmd('Network.emulateNetworkConditions', { offline: false, latency: set.wait ?? 0, downloadThroughput: set.down ?? -1, uploadThroughput: set.down ?? -1 }, s).catch(() => {}); return cmd('Emulation.setCPUThrottlingRate', { rate: set.slower ?? 1 }, s).then(() => true, () => false); };
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data); if (d.id) { const [ok, no] = asked.get(d.id); asked.delete(d.id); return d.error ? no(new Error(d.error.message)) : ok(d.result); }
    if (d.method === 'Target.attachedToTarget' && d.sessionId === sessionId) { const s = d.params.sessionId; workers.add(s); slow(s).then((x) => { browser.workersSlowed = x; }).finally(() => cmd('Runtime.runIfWaitingForDebugger', {}, s).catch(() => {})); } if (d.method === 'Target.detachedFromTarget') workers.delete(d.params.sessionId);
    // A new page starts at full speed again, whatever was said before it: say it as soon as there is one.
    if (d.method === 'Runtime.executionContextCreated' && d.sessionId === sessionId && set.slower) cmd('Emulation.setCPUThrottlingRate', { rate: set.slower }).catch(() => {});
    for (const f of heard) f(d);
  };
  const { targetInfos } = await send('Target.getTargets'), { targetId } = targetInfos.find((t) => t.type === 'page'); ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await cmd('Page.enable'); await cmd('Page.bringToFront'); await cmd('Runtime.enable'); await cmd('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }); let first = null;
  return browser = {
    cmd, heard, workersSlowed: null, pid: () => ab(session, 'get', 'cdp-url').then(() => send('SystemInfo.getProcessInfo')).then((r) => r.processInfo),
    async run(expression) { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; },
    // Sit down before it, as one of SETTINGS. script: runs in every page before its own.
    async sit(name, script = '') {
      set = SETTINGS[name]; await slow(sessionId); await cmd('Emulation.setDeviceMetricsOverride', { width: set.size[0], height: set.size[1], deviceScaleFactor: 1, mobile: false }); await cmd('Emulation.setTouchEmulationEnabled', { enabled: !!set.touch });
      if (first) await cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: first }); first = script ? (await cmd('Page.addScriptToEvaluateOnNewDocument', { source: script })).identifier : null; return set.ask ? `&${set.ask}` : '';
    },
    forget: () => cmd('Network.clearBrowserCache'), blank: () => browser.go('about:blank'),
    async go(url) { const done = new Promise((ok) => { const f = (d) => { if (d.method === 'Page.loadEventFired') { heard.delete(f); ok(); } }; heard.add(f); }); const r = await cmd('Page.navigate', { url }); if (r.errorText) throw new Error(`${url}: ${r.errorText}`); await done; },
    async close() { ws.close(); await ab(session, 'close').catch(() => {}); },
  };
}
