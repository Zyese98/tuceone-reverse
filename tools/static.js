// static.js — 下载 图册One 前端静态素材: /client-assets/**、菜单图标 /client-assets/menu/**、入口页与懒加载 chunk
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString(), ...a);
let pauseUntil = 0;
async function dl(url, out, pacing = 400) {
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return 'skip';
  for (let i = 0; i < 6; i++) {
    const wait = pauseUntil - Date.now();
    if (wait > 0) await sleep(wait);
    await sleep(pacing);
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, referer: cfg.baseUrl + '/' } });
      if (r.status === 429) { pauseUntil = Date.now() + 32000; log('429 pause'); continue; }
      if (!r.ok) { if (r.status === 403 || r.status === 404) { await sleep(1500); continue; } await sleep(800); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length) return 'empty';
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      return 'ok';
    } catch (e) { await sleep(1000); }
  }
  return 'fail';
}
(async () => {
  const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'init-bundle.json'), 'utf8'));
  // 1) menu icons
  const icons = [...new Set(bundle.data.catalog.menus.map(m => (m.iconFile || '').trim()).filter(Boolean))];
  let st = { ok: 0, skip: 0, fail: 0 };
  for (const f of icons) {
    const res = await dl(cfg.baseUrl + '/client-assets/menu/' + encodeURIComponent(f), path.join(ASSETS, 'menu', f));
    st[res === 'ok' ? 'ok' : res === 'skip' ? 'skip' : 'fail']++;
  }
  log('menu icons', JSON.stringify(st), 'total', icons.length);
  // 2) client-assets
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'client_assets.json'), 'utf8'));
  st = { ok: 0, skip: 0, fail: 0 };
  let n = 0;
  for (const u of list) {
    const res = await dl(cfg.baseUrl + u, path.join(ASSETS, 'client-assets', u.replace('/client-assets/', '')));
    st[res === 'ok' ? 'ok' : res === 'skip' ? 'skip' : 'fail']++;
    if (++n % 100 === 0) log('client-assets', n, '/', list.length, JSON.stringify(st));
  }
  log('client-assets done', JSON.stringify(st));
  // 3) bundle chunks
  const chunks = JSON.parse(fs.readFileSync(path.join(__dirname, 'bundle_chunks.json'), 'utf8'));
  st = { ok: 0, skip: 0, fail: 0 };
  for (const c of chunks) {
    const res = await dl(cfg.baseUrl + c, path.join(ROOT, 'app', 'chunks', c.replace('/assets/', '')));
    st[res === 'ok' ? 'ok' : res === 'skip' ? 'skip' : 'fail']++;
  }
  log('chunks done', JSON.stringify(st));
  process.exit(0);
})();
