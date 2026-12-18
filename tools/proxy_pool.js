// proxy_pool.js — 免费 HTTP 代理池 + 轮换 fetch（绕过按 IP 的 CF/APP 限流）
const { requestViaProxy } = require('./proxy_fetch');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchCandidates() {
  const sources = [
    'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=text&timeout=5000',
    'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt',
    'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'
  ];
  const set = new Set();
  for (const s of sources) {
    try {
      const r = await fetch(s);
      const t = await r.text();
      for (const line of t.split('\n')) {
        const m = line.trim().match(/^(\d+\.\d+\.\d+\.\d+):(\d+)$/);
        if (m) set.add(m[1] + ':' + m[2]);
      }
    } catch (e) { }
  }
  return [...set];
}

async function validate(proxy, baseUrl) {
  try {
    const r = await requestViaProxy(proxy, baseUrl + '/api/v2/web/bootstrap', {
      method: 'POST', timeout: 15000,
      headers: { 'content-type': 'application/json', 'user-agent': UA, 'referer': baseUrl + '/' },
      body: JSON.stringify({ clientPublicKey: 'x', clientNonce: 'y', platform: 'web' })
    });
    const t = await r.text();
    if (t.includes('BASE64URL_INVALID') || t.includes('INVALID_BOOTSTRAP_PAYLOAD')) return true;
    if (r.status === 200 && t.includes('success')) return true;
    return false;
  } catch (e) { return false; }
}

async function buildPool(baseUrl, limit = 40) {
  const cands = await fetchCandidates();
  console.log('candidates', cands.length);
  const good = [];
  let i = 0;
  async function worker() {
    while (true) {
      const j = i++; if (j >= cands.length) break;
      if (good.length >= limit) return;
      if (await validate(cands[j], baseUrl)) { good.push(cands[j]); console.log('good proxy', cands[j], good.length); }
    }
  }
  await Promise.all(Array.from({ length: 30 }, worker));
  return good;
}

let POOL = [], rr = 0, coolUntil = new Map();
function pick() {
  const now = Date.now();
  for (let k = 0; k < POOL.length; k++) {
    const p = POOL[(rr++) % POOL.length];
    if ((coolUntil.get(p) || 0) <= now) return p;
  }
  return POOL[(rr++) % POOL.length];
}
function cool(p, ms) { coolUntil.set(p, Date.now() + ms); }

async function proxyFetch(url, init = {}) {
  let lastErr;
  const tries = Math.max(6, Math.min(POOL.length, 15));
  for (let n = 0; n < tries; n++) {
    const p = pick();
    if (!p) { lastErr = new Error('NO_PROXY'); break; }
    try {
      const r = await requestViaProxy(p, url, { method: init.method || 'GET', headers: init.headers || {}, body: init.body, timeout: 30000 });
      const text = await r.text();
      if (r.status === 429) { cool(p, 60000); lastErr = new Error('429'); continue; }
      if (text.includes('IP_TEMP_BANNED') || text.includes('You have been blocked')) { cool(p, 300000); lastErr = new Error('BANNED'); continue; }
      r.text = async () => text;
      r.json = async () => JSON.parse(text);
      r.arrayBuffer = async () => r._buf.buffer.slice(r._buf.byteOffset, r._buf.byteOffset + r._buf.byteLength);
      return r;
    } catch (e) { lastErr = e; cool(p, 60000); }
  }
  throw lastErr || new Error('PROXY_FETCH_FAILED');
}

function install(pool) {
  POOL = pool.slice();
  globalThis.fetch = (url, init) => proxyFetch(String(url), init);
  return { size: POOL.length };
}
module.exports = { fetchCandidates, validate, buildPool, install, proxyFetch, get pool() { return POOL; } };
