// 图册 服务端（本地 MVP）· node:http + node:sqlite，零依赖
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'app.db'));
const SECRET = process.env.TUCE_SECRET || 'dev-secret-change-me';
const PORT = Number(process.env.PORT || 8787);

db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, pwd TEXT NOT NULL, role TEXT DEFAULT 'user', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS brands(key TEXT PRIMARY KEY, name TEXT, package_id TEXT, theme TEXT, copy TEXT, card_prefix TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS plans(code TEXT PRIMARY KEY, name TEXT, days INTEGER, price_cents INTEGER);
CREATE TABLE IF NOT EXISTS cards(code TEXT PRIMARY KEY, plan_code TEXT, brand_key TEXT, status TEXT DEFAULT 'unused', used_by INTEGER, used_at TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS subscriptions(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, plan_code TEXT, card_code TEXT, starts_at TEXT, ends_at TEXT);
CREATE TABLE IF NOT EXISTS releases(id INTEGER PRIMARY KEY AUTOINCREMENT, brand_key TEXT, os TEXT, version TEXT, url TEXT, sha256 TEXT, size INTEGER, mandatory INTEGER DEFAULT 0, notes TEXT, ts TEXT);
CREATE TABLE IF NOT EXISTS devices(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, fp TEXT, name TEXT, last_seen TEXT);
`);

// ---- seed plans + brands ----
const seedPlans = [['trial','体验 3 天',3,0],['m7','7 天',7,900],['m30','30 天',30,3900],['forever','永久',36500,19900]];
for (const [c,n,d,p] of seedPlans) db.prepare('INSERT OR IGNORE INTO plans(code,name,days,price_cents) VALUES(?,?,?,?)').run(c,n,d,p);
const idxPath = path.join(__dirname, '..', '..', 'brands', '_index.json');
if (fs.existsSync(idxPath)) {
  const list = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  for (const b of list) {
    db.prepare('INSERT INTO brands(key,name,package_id,theme,copy,card_prefix,active) VALUES(?,?,?,?,?,?,1) ON CONFLICT(key) DO UPDATE SET name=excluded.name, theme=excluded.theme, card_prefix=excluded.card_prefix')
      .run(b.key, b.name, b.pkg, JSON.stringify({ brand: b.brand }), JSON.stringify({ tagline: b.name + ' · 模板一键成稿' }), b.cardPrefix);
  }

}

// ---- helpers ----
const now = () => new Date().toISOString();
const sign = (payload) => { const p = Buffer.from(JSON.stringify(payload)).toString('base64url'); const s = crypto.createHmac('sha256', SECRET).update(p).digest('base64url'); return p + '.' + s; };
const verify = (tok) => { try { const [p, s] = tok.split('.'); const ok = crypto.createHmac('sha256', SECRET).update(p).digest('base64url') === s; if (!ok) return null; const j = JSON.parse(Buffer.from(p, 'base64url').toString()); if (j.exp < Date.now()) return null; return j; } catch { return null; } };
const hashPwd = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex'); };
const checkPwd = (pw, stored) => { const [salt, h] = String(stored).split(':'); return crypto.scryptSync(pw, salt, 32).toString('hex') === h; };
const json = (res, code, obj) => { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Content-Length': Buffer.byteLength(b) }); res.end(b); };
const readBody = (req) => new Promise((resolve) => { let b = ''; req.on('data', (c) => b += c); req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch { resolve({}); } }); });
const authUser = (req) => { const h = req.headers.authorization || ''; const t = h.startsWith('Bearer ') ? h.slice(7) : null; const j = t ? verify(t) : null; return j ? db.prepare('SELECT id,email,role FROM users WHERE id=?').get(j.uid) : null; };
const activeSub = (uid) => db.prepare('SELECT * FROM subscriptions WHERE user_id=? ORDER BY ends_at DESC LIMIT 1').get(uid);

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;
  const m = req.method;
  try {
    if (m === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,authorization,x-brand', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' }); return res.end(); }
    if (p === '/api/health') return json(res, 200, { ok: true, ts: now(), brands: db.prepare('SELECT COUNT(*) c FROM brands').get().c });

    // 品牌配置（热更新）
    let mm = p.match(/^\/api\/brand\/([a-z0-9\-]+)$/i);
    if (mm && m === 'GET') { const b = db.prepare('SELECT * FROM brands WHERE key=?').get(mm[1]); return b ? json(res, 200, { ok: true, brand: { key: b.key, name: b.name, packageId: b.package_id, theme: JSON.parse(b.theme), copy: JSON.parse(b.copy), cardPrefix: b.card_prefix } }) : json(res, 404, { ok: false, msg: 'brand not found' }); }

    if (p === '/api/auth/register' && m === 'POST') {
      const { email, password } = await readBody(req);
      if (!email || !password) return json(res, 400, { ok: false, msg: 'email/password required' });
      if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return json(res, 409, { ok: false, msg: 'email exists' });
      const info = db.prepare('INSERT INTO users(email,pwd,created_at) VALUES(?,?,?)').run(email, hashPwd(password), now());
      const uid = Number(info.lastInsertRowid);
      return json(res, 200, { ok: true, token: sign({ uid, exp: Date.now() + 7 * 864e5 }), user: { id: uid, email } });
    }
    if (p === '/api/auth/login' && m === 'POST') {
      const { email, password } = await readBody(req);
      const row = db.prepare('SELECT * FROM users WHERE email=?').get(email || '');
      if (!row || !checkPwd(password || '', row.pwd)) return json(res, 401, { ok: false, msg: 'bad credentials' });
      return json(res, 200, { ok: true, token: sign({ uid: row.id, exp: Date.now() + 7 * 864e5 }), user: { id: row.id, email: row.email } });
    }
    if (p === '/api/me' && m === 'GET') {
      const uu = authUser(req); if (!uu) return json(res, 401, { ok: false, msg: 'unauthorized' });
      const sub = activeSub(uu.id);
      return json(res, 200, { ok: true, user: uu, subscription: sub ? { plan: sub.plan_code, endsAt: sub.ends_at, active: new Date(sub.ends_at) > new Date() } : null });
    }

    // 卡密生成（管理用，需 X-Admin: SECRET）
    if (p === '/api/admin/cards' && m === 'POST') {
      if ((req.headers['x-admin'] || '') !== SECRET) return json(res, 403, { ok: false, msg: 'forbidden' });
      const { brand, plan = 'm30', count = 1 } = await readBody(req);
      const out = [];
      const b = brand ? db.prepare('SELECT key,card_prefix FROM brands WHERE key=?').get(brand) : null;
      const pre = b ? b.card_prefix : 'GEN';
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      for (let i = 0; i < Number(count); i++) {
        let raw = ''; for (let k = 0; k < 16; k++) raw += A[crypto.randomInt(A.length)];
        const code = pre + '-' + raw.match(/.{4}/g).join('-');
        db.prepare('INSERT INTO cards(code,plan_code,brand_key,status,created_at) VALUES(?,?,?,?,?)').run(code, plan, brand || null, 'unused', now());
        out.push(code);
      }
      return json(res, 200, { ok: true, cards: out });
    }

    // 兑换卡密
    if (p === '/api/card/redeem' && m === 'POST') {
      const uu = authUser(req); if (!uu) return json(res, 401, { ok: false, msg: 'unauthorized' });
      const { code } = await readBody(req);
      const card = db.prepare('SELECT * FROM cards WHERE code=?').get(code || '');
      if (!card) return json(res, 404, { ok: false, msg: 'card not found' });
      if (card.status !== 'unused') return json(res, 409, { ok: false, msg: 'card used' });
      const plan = db.prepare('SELECT * FROM plans WHERE code=?').get(card.plan_code);
      const cur = activeSub(uu.id);
      const base = cur && new Date(cur.ends_at) > new Date() ? new Date(cur.ends_at) : new Date();
      const ends = new Date(base.getTime() + plan.days * 864e5);
      db.prepare("UPDATE cards SET status='used', used_by=?, used_at=? WHERE code=?").run(uu.id, now(), card.code);
      db.prepare('INSERT INTO subscriptions(user_id,plan_code,card_code,starts_at,ends_at) VALUES(?,?,?,?,?)').run(uu.id, card.plan_code, card.code, now(), ends.toISOString());
      return json(res, 200, { ok: true, plan: plan.code, days: plan.days, endsAt: ends.toISOString() });
    }

    // 客户端更新清单
    if (p === '/api/releases/latest' && m === 'GET') {
      const brand = u.searchParams.get('brand') || '';
      const r1 = db.prepare('SELECT * FROM releases WHERE brand_key=? ORDER BY id DESC LIMIT 1').get(brand);
      return r1 ? json(res, 200, { ok: true, release: r1 }) : json(res, 404, { ok: false, msg: 'no release' });
    }

    return json(res, 404, { ok: false, msg: 'not found: ' + p });
  } catch (e) {
    return json(res, 500, { ok: false, msg: String(e && e.message || e) });
  }
});
server.listen(PORT, () => console.log('tuce server listening on http://127.0.0.1:' + PORT));