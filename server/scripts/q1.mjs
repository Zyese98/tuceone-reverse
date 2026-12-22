import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('C:/Users/Administrator/Documents/图册/repo/server/data/app.db');
const rows = db.prepare('SELECT l1, name, count FROM groups ORDER BY l1, count DESC').all();
const by = {};
for (const r of rows) { (by[r.l1] = by[r.l1] || []).push(r.name + '(' + r.count + ')'); }
for (const k of Object.keys(by)) console.log('\n##', k, by[k].length, '组 ::', by[k].slice(0, 25).join(' '));
