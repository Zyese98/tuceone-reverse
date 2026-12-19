// assets_static.js — 静态资源抓取: 直连优先(快) -> 代理池兜底
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const DATA = path.join(ROOT, 'data');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const nativeFetch = globalThis.fetch.bind(globalThis);
let pp = null;
if (process.env.USE_PROXY === '1') {
  pp = require('./proxy_pool');
  const c = JSON.parse(fs.readFileSync(path.join(__dirname, 'proxies.json'), 'utf8'));
  pp.install(c.list);
  console.log('proxy pool', c.list.length);
}
const CONC = Number(process.env.CONC || 3);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let okc = 0, skipc = 0, failc = 0;
async function fetchAny(url) {
  const headers = { 'user-agent': UA, referer: cfg.baseUrl + '/' };
  await sleep(Number(process.env.PACE || 250));
  try {
    const r = await nativeFetch(url, { headers, signal: AbortSignal.timeout(12000) });
    if (r.ok) return r;
  } catch (e) { }
  if (pp) {
    try { return await globalThis.fetch(url, { headers }); } catch (e) { }
  }
  return null;
}
async function dl(url, out) {
  if (fs.existsSync(out) && fs.statSync(out).size > 0) { skipc++; return 'skip'; }
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetchAny(url);
      if (!r) { await sleep(300); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length) return 'empty';
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      okc++; return 'ok';
    } catch (e) { await sleep(300); }
  }
  failc++; return 'fail';
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (true) { const j = i++; if (j >= items.length) break; await fn(items[j], j); } }));
}
(async () => {
  const bundle = JSON.parse(fs.readFileSync(path.join(DATA, 'init-bundle.json'), 'utf8'));
  const icons = [...new Set(bundle.data.catalog.menus.map(m => (m.iconFile || '').trim()).filter(Boolean))];
  await pool(icons, CONC, async f => dl(cfg.baseUrl + '/client-assets/menu/' + encodeURIComponent(f), path.join(ASSETS, 'menu', f)));
  console.log('menu', okc, skipc, failc);
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'client_assets.json'), 'utf8'));
  let n = 0;
  await pool(list, CONC, async u => { await dl(cfg.baseUrl + u, path.join(ASSETS, 'client-assets', u.replace('/client-assets/', ''))); if (++n % 100 === 0) console.log('client-assets', n, '/', list.length, okc, skipc, failc); });
  console.log('client-assets', okc, skipc, failc);
  const chunks = JSON.parse(fs.readFileSync(path.join(__dirname, 'bundle_chunks.json'), 'utf8'));
  await pool(chunks, CONC, async c => dl(cfg.baseUrl + c, path.join(ROOT, 'app', 'chunks', c.replace('/assets/', ''))));
  console.log('chunks', okc, skipc, failc);
  const legacy = bundle.data.catalog.templates.filter(t => (t.target || '').startsWith('/images/pages/'));
  await pool(legacy, CONC, async t => {
    const rel = t.target.replace(/^\/images\/pages\//, '').replace(/\.json$/i, '');
    await dl(cfg.baseUrl + t.target + '.json', path.join(DATA, 'legacy-templates', rel + '.json'));
  });
  console.log('legacy', okc, skipc, failc, 'of', legacy.length);
  const files = fs.readdirSync(path.join(DATA, 'templates')).filter(f => f.endsWith('.json'));
  const names = new Set();
  for (const f of files) {
    try { const d = JSON.parse(fs.readFileSync(path.join(DATA, 'templates', f), 'utf8')); const a = d.template && d.template.$assets; if (a) for (const k of Object.keys(a)) names.add(k); } catch (e) { }
  }
  const arr = [...names];
  console.log('template assets to fetch', arr.length);
  await pool(arr, CONC, async n => dl(cfg.baseUrl + '/api/v2/assets/' + n, path.join(ASSETS, 'template', n)));
  console.log('template-assets', okc, skipc, failc);
  console.log('ALL DONE');
  process.exit(0);
})();
