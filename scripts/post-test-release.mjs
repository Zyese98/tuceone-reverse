import fs from 'node:fs';
const sig = fs.readFileSync('C:/Users/Administrator/Documents/图册/repo/dist/hongtu_0.2.0_x64-setup.exe.sig','utf8').trim();
const r = await fetch('http://127.0.0.1:8787/api/admin/releases', { method:'POST', headers:{'content-type':'application/json','x-admin':'dev-secret'}, body: JSON.stringify({ brands:['hongtu'], version:'0.2.0', url:'http://127.0.0.1:8787/dl/hongtu_0.2.0_x64-setup.exe', sha256:'x', size:3028424, signature:sig, notes:'0.2.0 real build' }) }).then(x=>x.json());
console.log('posted', JSON.stringify(r));
