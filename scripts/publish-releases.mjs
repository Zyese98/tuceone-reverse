// 把 dist/*.exe 作为客户端发布写入服务端 releases 表
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const API = process.env.TUCE_API || 'http://127.0.0.1:8787';
const KEY = process.env.TUCE_SECRET || 'dev-secret';
const VERSION = process.env.VERSION || '0.1.0';

const files = fs.readdirSync(DIST).filter((f) => f.endsWith('.exe'));
const man = [];
for (const f of files) {
  const parts = f.split('_');
  const key = parts[0];
  const ver = parts[1] || VERSION;
  const buf = fs.readFileSync(path.join(DIST, f));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const sigPath = path.join(DIST, f + '.sig');
  const signature = fs.existsSync(sigPath) ? fs.readFileSync(sigPath, 'utf8').trim() : '';
  man.push({ key, file: f, version: ver, size: buf.length, sha256: sha, signature, url: API + '/dl/' + f });
}
fs.writeFileSync(path.join(DIST, 'MANIFEST.json'), JSON.stringify(man, null, 2));
let ok = 0;
for (const m of man) {
  const r = await fetch(API + '/api/admin/releases', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin': KEY }, body: JSON.stringify({ brands: [m.key], version: m.version, url: m.url, sha256: m.sha256, size: m.size, signature: m.signature, notes: 'init build' }) }).then((x) => x.json());
  if (r.ok) ok++;
}
console.log('published', ok, 'of', man.length);