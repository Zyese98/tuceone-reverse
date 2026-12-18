// legacy.js — 拉取目录里 target 以 /images/pages/ 开头的旧版模板（静态 JSON: <baseUrl><target>.json）
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'legacy-templates');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pauseUntil = 0, lastStart = 0, chain = Promise.resolve();
function gate(interval) {
  chain = chain.then(async () => {
    const now = Date.now();
    const wait = Math.max(0, Math.max(pauseUntil, lastStart + interval) - now);
    if (wait) await sleep(wait);
    lastStart = Date.now();
  });
  return chain;
}
async function dl(url, out, interval) {
  for (let i = 0; i < 8; i++) {
    await gate(interval);
    const r = await fetch(url, { headers: { 'user-agent': UA, referer: cfg.baseUrl + '/' } });
    if (r.status === 429) { pauseUntil = Date.now() + 32000; continue; }
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
    return true;
  }
  return false;
}
(async () => {
  const bundle = JSON.parse(fs.readFileSync(path.join(DATA, 'init-bundle.json'), 'utf8'));
  const legacy = bundle.data.catalog.templates.filter(t => (t.target || '').startsWith('/images/pages/'));
  console.log('legacy targets', legacy.length);
  let ok = 0, miss = 0;
  for (const t of legacy) {
    const rel = t.target.replace(/^\/images\/pages\//, '').replace(/\.json$/i, '');
    const out = path.join(OUT, rel + '.json');
    if (fs.existsSync(out) && fs.statSync(out).size > 10) { ok++; continue; }
    const good = await dl(cfg.baseUrl + t.target + '.json', out, 700);
    good ? ok++ : miss++;
    if ((ok + miss) % 20 === 0) console.log('legacy', ok + miss, '/', legacy.length, 'ok', ok, 'miss', miss);
  }
  console.log('legacy done ok=' + ok + ' miss=' + miss);
  process.exit(0);
})();
