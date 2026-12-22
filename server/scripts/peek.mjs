import fs from 'node:fs';
const t = fs.readFileSync('C:/Users/Administrator/Documents/图册/图册模板站/data/templates.js','utf8');
const i = t.indexOf('=') + 1, j = t.indexOf(';\nwindow.TUCE_GROUPS');
const a = JSON.parse(t.slice(i, j));
console.log('count', a.length);
console.log('keys', Object.keys(a[0]));
console.log(JSON.stringify(a[0]).slice(0, 700));
const g = JSON.parse(t.slice(t.indexOf('window.TUCE_GROUPS=') + 19).replace(/;\s*$/, ''));
console.log('groups', g.length, JSON.stringify(g[0]).slice(0, 300));
