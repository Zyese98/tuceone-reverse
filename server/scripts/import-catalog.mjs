// 导入模板目录到 SQLite（templates / groups / catalog_events）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = 'C:/Users/Administrator/Documents/图册/图册模板站/data/templates.js';
const DB = path.join(__dirname, '..', 'data', 'app.db');

const raw = fs.readFileSync(SRC, 'utf8');
const s1 = raw.indexOf('=') + 1;
const s2 = raw.indexOf('window.TUCE_GROUPS');
const tpl = JSON.parse(raw.slice(s1, s2).trim().replace(/[;\s]+$/, ''));
const g2 = raw.indexOf('=', s2) + 1;
const groups = JSON.parse(raw.slice(g2).trim().replace(/[;\s]+$/, ''));
console.log('templates', tpl.length, 'groups', groups.length);

// 9 大类归并规则（先匹配先生效）
const RULES = [
  ['定制模拟', ['定制', '定做']],
  ['证件合成', ['证件', '身份证', '护照', '驾照', '行驶证', '水电', '账单']],
  ['机票 & 酒店', ['机票', '航班', '酒店', '行程', '登机']],
  ['证券 & 股票', ['股票', '证券', '美股', '港股', '富途', '证券账户']],
  ['聊天 & 通知', ['聊天', '抖音', '短信', '邮件', '通知', '消息']],
  ['支付 & App', ['支付宝', '微信', 'Pay', 'PayPal', 'Shakepay', 'Cash App', 'Apple Pay']],
  ['交易所 & 钱包', ['binance', 'okx', 'coinbase', 'kraken', 'bitget', 'trust', '钱包', 'crypto', 'usdt', 'tether', 'imtoken', 'cashapp', '交易所', 'bybit', 'gate', 'kucoin', 'metamask', 'bitpie', 'token pocket', 'tokenpocket', 'mexc', 'bitmart', 'bingx', 'safepal', 'tronlink', 'coincheck', 'bitopro', '火币', '币', 'okb', 'ok币']],
  ['电商 & 其他', ['淘宝', '京东', '拼多多', '美团', '订单', '电商', 'Shopee', 'Amazon', 'Lazada']]
];
function classify(g, t) {
  const s = String(g || '') + ' ' + String(t || '');
  const L = s.toLowerCase();
  for (const [l1, kws] of RULES) for (const k of kws) if (L.indexOf(k.toLowerCase()) >= 0) return l1;
  if (s.indexOf('银行') >= 0 || /^(新-)?[\u4e00-\u9fa5]{2,6}$/.test(String(g || ''))) return '银行';
  return '电商 & 其他';
}

const db = new DatabaseSync(DB);
db.exec(`
CREATE TABLE IF NOT EXISTS templates(id TEXT PRIMARY KEY, title TEXT, grp TEXT, l1 TEXT, l2 TEXT, w REAL, h REAL, bg TEXT, bgc TEXT, n INTEGER, has_sb INTEGER, json TEXT, revision INTEGER);
CREATE TABLE IF NOT EXISTS groups(name TEXT PRIMARY KEY, l1 TEXT, count INTEGER);
CREATE TABLE IF NOT EXISTS catalog_events(revision INTEGER PRIMARY KEY AUTOINCREMENT, op TEXT, template_id TEXT, ts TEXT);
CREATE INDEX IF NOT EXISTS idx_tpl_l1 ON templates(l1);
CREATE INDEX IF NOT EXISTS idx_tpl_grp ON templates(grp);
`);

const cur = db.prepare('SELECT COALESCE(MAX(revision), 0) AS r FROM templates').get().r;
let rev = cur;
db.exec('BEGIN');
db.prepare('DELETE FROM templates').run();
db.prepare('DELETE FROM groups').run();
const insT = db.prepare('INSERT INTO templates(id,title,grp,l1,l2,w,h,bg,bgc,n,has_sb,json,revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
const insG = db.prepare('INSERT INTO groups(name,l1,count) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET count=excluded.count, l1=excluded.l1');
const gcount = new Map();
const l2count = new Map();
for (const x of tpl) {
  const l1 = classify(x.g, x.t);
  rev++;
  insT.run(x.id, x.t || '', x.g || '', l1, l2count.has(x.g) ? l2count.get(x.g) : x.g, x.w || 0, x.h || 0, x.bg || '', x.bgc || '', x.n || (x.f ? x.f.length : 0), x.hasSb ? 1 : 0, JSON.stringify(x), rev);
  gcount.set(x.g, (gcount.get(x.g) || 0) + 1);
}
for (const [name, c] of gcount) insG.run(name, classify(name, ''), c);
db.prepare("INSERT INTO catalog_events(op,template_id,ts) VALUES('bulk','*',?)").run(new Date().toISOString());
db.exec('COMMIT');

const byL1 = db.prepare('SELECT l1, COUNT(*) c FROM templates GROUP BY l1 ORDER BY c DESC').all();
console.log('L1 分布:'); for (const r of byL1) console.log('  ', r.l1, r.c);
console.log('total', db.prepare('SELECT COUNT(*) c FROM templates').get().c, '| groups', db.prepare('SELECT COUNT(*) c FROM groups').get().c, '| rev', rev);
db.close();