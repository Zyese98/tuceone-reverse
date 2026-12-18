// crawl.js — 图册One (web.tuceone.com) 全量爬取: 模板 / 素材 / 编辑器资源
// 用法: node crawl.js [all|bundle|templates|assets|static]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { makeClient, login } = require('./tuce_client');
const { SealDecoder } = require('./seal');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const TPL_DIR = path.join(DATA, 'templates');
const ASSETS = path.join(ROOT, 'assets');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const LOG = (...a) => { const s = new Date().toISOString() + ' ' + a.join(' '); fs.appendFileSync(path.join(ROOT, 'crawl.log'), s + '\n'); console.log(s); };

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function saveJSON(p, o) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o, null, 1)); }

// ---- 代理池（可选，USE_PROXY=1 时启用，绕过按 IP 限流）----
let PROXY_ON = false;
async function setupProxy() {
  if (process.env.USE_PROXY !== '1') return;
  const pp = require('./proxy_pool');
  const cache = path.join(__dirname, 'proxies.json');
  let pool = null;
  if (fs.existsSync(cache)) { try { const c = JSON.parse(fs.readFileSync(cache, 'utf8')); if (c.ts > Date.now() - 1800000 && c.list.length >= 5) pool = c.list; } catch (e) { } }
  if (!pool) {
    pool = await pp.buildPool(cfg.baseUrl, Number(process.env.POOL_SIZE || 30));
    fs.writeFileSync(cache, JSON.stringify({ ts: Date.now(), list: pool }));
  }
  pp.install(pool);
  PROXY_ON = true;
  LOG('proxy pool installed size=' + pool.length);
}

let C = null;
let seal = null;
async function ensureClient(force) {
  if (C && !force) return C;
  if (cfg.token && !force) {
    try { C = await makeClient(cfg.baseUrl, cfg.token); return C; } catch (e) { }
  }
  C = await login(cfg.baseUrl, cfg.username, cfg.password);
  cfg.token = C.token;
  saveJSON(path.join(ROOT, 'config.json'), cfg);
  return C;
}
// ---- 全局限速 + Cloudflare 1015 处理 ----
const PACING_MS = Number(process.env.PACING_MS || (process.env.USE_PROXY === '1' ? 0 : 120));   // 每个请求最小间隔
let pauseUntil = 0, lastStart = 0, gateChain = Promise.resolve();
function gate() {
  gateChain = gateChain.then(async () => {
    const now = Date.now();
    const wait = Math.max(0, Math.max(pauseUntil, lastStart + PACING_MS) - now);
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();
  });
  return gateChain;
}
function isRateLimit(r) {
  return r && (r.error_name === 'rate_limited' || r.error_code === 1015 || r.code === 'RATE_LIMITED' || r.status === 429);
}
async function call(p, body, tries = 12) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      await gate();
      const c = await ensureClient();
      const r = await c.rawCall(p, body);
      if (isRateLimit(r)) {
        const ra = Number(r.retry_after || 30);
        pauseUntil = Date.now() + (ra + 2) * 1000;
        LOG('rate-limited, pause ' + ra + 's');
        continue;
      }
      if (r && (r.code === 'TOKEN_EXPIRED' || r.code === 'TOKEN_REQUIRED' || r.code === 'TRANSPORT_SESSION_EXPIRED' || r.code === 'TRANSPORT_TIMESTAMP_EXPIRED')) {
        await ensureClient(true); continue;
      }
      if (!r || typeof r !== 'object' || (r.success === undefined && r.code === undefined && !r.__binary)) { await sleep(300); continue; }
      return r;
    } catch (e) { last = e; await sleep(800 * (i + 1)); }
  }
  throw last || new Error('call exhausted ' + p);
}

async function stepBundle() {
  LOG('bundle: fetching /init-bundle');
  const b = await call('/init-bundle', { afterRevision: 0, includeAnnouncement: true, includeOfflineLease: true });
  if (!b.success) throw new Error('init-bundle failed ' + JSON.stringify(b).slice(0, 300));
  saveJSON(path.join(DATA, 'init-bundle.json'), b);
  const cat = b.data.catalog;
  saveJSON(path.join(DATA, 'catalog.json'), {
    frameserver: undefined,
    latestRevision: cat.latestRevision,
    categories: cat.categories, menus: cat.menus, templates: cat.templates
  });
  LOG('bundle: categories=' + cat.categories.length + ' menus=' + cat.menus.length + ' templates=' + cat.templates.length);
  return b;
}

async function stepTemplates() {
  if (!seal) seal = await SealDecoder.fromFile(path.join(ROOT, 'app', 'tuce-seal.wasm'));
  const bundle = JSON.parse(fs.readFileSync(path.join(DATA, 'init-bundle.json'), 'utf8'));
  const userId = String(bundle.data.heartbeat.userId);
  const list = bundle.data.catalog.templates.filter(t => t.enabled && !t.deleted && t.target);
  LOG('templates: total=' + list.length + ' userId=' + userId);
  fs.mkdirSync(TPL_DIR, { recursive: true });
  const errors = [];
  let done = 0, ok = 0, skip = 0;
  let idx = 0;
  const CONC = Number(process.env.CONC || (process.env.USE_PROXY === '1' ? 10 : 3));
  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= list.length) break;
      const t = list[i];
      const outf = path.join(TPL_DIR, t.target + '.json');
      if (fs.existsSync(outf) && fs.statSync(outf).size > 200) { skip++; done++; continue; }
      try {
        const r = await call('/templates/item', { imagesId: t.target, format: 'v2s' });
        if (!r || !r.success) { errors.push({ id: t.id, target: t.target, resp: r }); continue; }
        const dec = seal.decrypt(r.data.sealed, userId, Date.now());
        saveJSON(outf, {
          imagesId: t.target, imageVersion: dec.imageVersion || t.imagesVersion,
          assetBaseUrl: dec.assetBaseUrl || '/api/v2/assets/',
          meta: t, template: dec.template
        });
        ok++;
      } catch (e) { errors.push({ id: t.id, target: t.target, err: String(e) }); }
      done++;
      if (done % 100 === 0) LOG('templates: ' + done + '/' + list.length + ' ok=' + ok + ' err=' + errors.length + ' skip=' + skip);
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  saveJSON(path.join(DATA, 'template-errors.json'), errors);
  LOG('templates: finished ok=' + ok + ' skip=' + skip + ' errors=' + errors.length);
  return ok;
}

async function downloadFile(url, outPath, tries = 3) {
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) return true;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, referer: cfg.baseUrl + '/', origin: cfg.baseUrl } });
      if (!r.ok) { if (r.status === 404) return false; await sleep(400 * (i + 1)); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length) return false;
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buf);
      return true;
    } catch (e) { await sleep(500 * (i + 1)); }
  }
  return false;
}

async function stepAssets() {
  const files = fs.readdirSync(TPL_DIR).filter(f => f.endsWith('.json'));
  const assets = new Map(); // file -> {sha256, contentType, bytes, from:[]}
  for (const f of files) {
    let d; try { d = JSON.parse(fs.readFileSync(path.join(TPL_DIR, f), 'utf8')); } catch (e) { continue; }
    const a = d.template && d.template.$assets;
    if (a) for (const [k, v] of Object.entries(a)) {
      if (!assets.has(k)) assets.set(k, { ...v, usedBy: 0 });
      assets.get(k).usedBy++;
    }
  }
  LOG('assets: unique template assets=' + assets.size);
  saveJSON(path.join(DATA, 'asset-index.json'), Object.fromEntries(assets));
  const outDir = path.join(ASSETS, 'template');
  const arr = [...assets.keys()];
  let i = 0, okc = 0, miss = 0;
  const CONC = 8;
  async function worker() {
    while (true) {
      const j = i++; if (j >= arr.length) break;
      const name = arr[j];
      const url = cfg.baseUrl + '/api/v2/assets/' + name;
      const ok = await downloadFile(url, path.join(outDir, name));
      if (ok) okc++; else miss++;
      if ((okc + miss) % 200 === 0) LOG('assets: ' + (okc + miss) + '/' + arr.length + ' ok=' + okc + ' miss=' + miss);
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  LOG('assets: downloaded ok=' + okc + ' missing=' + miss);
  return { okc, miss };
}

async function stepMenuIcons() {
  const bundle = JSON.parse(fs.readFileSync(path.join(DATA, 'init-bundle.json'), 'utf8'));
  const menus = bundle.data.catalog.menus;
  const icons = [...new Set(menus.map(m => (m.iconFile || '').trim()).filter(Boolean))];
  LOG('menu icons: ' + icons.length);
  let okc = 0, miss = 0, i = 0;
  const CONC = 8;
  async function worker() {
    while (true) {
      const j = i++; if (j >= icons.length) break;
      const f = icons[j];
      const ok = await downloadFile(cfg.baseUrl + '/client-assets/menu/' + encodeURIComponent(f), path.join(ASSETS, 'menu', f));
      ok ? okc++ : miss++;
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  LOG('menu icons: ok=' + okc + ' miss=' + miss);
}

async function stepStatic() {
  const clientAssets = JSON.parse(fs.readFileSync(path.join(__dirname, 'client_assets.json'), 'utf8'));
  const chunks = JSON.parse(fs.readFileSync(path.join(__dirname, 'bundle_chunks.json'), 'utf8'));
  let okc = 0, miss = 0, i = 0; const list = clientAssets.slice(); const CONC = 8;
  async function worker() {
    while (true) {
      const j = i++; if (j >= list.length) break;
      const u = list[j];
      const ok = await downloadFile(cfg.baseUrl + u, path.join(ASSETS, 'client-assets', u.replace('/client-assets/', '')));
      ok ? okc++ : miss++;
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  LOG('client-assets: ok=' + okc + ' miss=' + miss);
  // bundle chunks from web.tuceone.com
  let ok2 = 0, miss2 = 0;
  for (const c of chunks) {
    const ok = await downloadFile(cfg.baseUrl + c, path.join(ROOT, 'app', 'chunks', c.replace('/assets/', '')));
    ok ? ok2++ : miss2++;
  }
  LOG('chunks: ok=' + ok2 + ' miss=' + miss2);
}

(async () => {
  const mode = process.argv[2] || 'all';
  await setupProxy();
  if (mode === 'bundle' || mode === 'all') await stepBundle();
  if (mode === 'templates' || mode === 'all') await stepTemplates();
  if (mode === 'assets' || mode === 'all') { await stepAssets(); await stepMenuIcons(); }
  if (mode === 'static' || mode === 'all') await stepStatic();
  LOG('done: ' + mode);
  process.exit(0);
})().catch(e => { LOG('FATAL ' + (e && e.stack || e)); process.exit(1); });
