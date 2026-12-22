// 批量构建 33 个品牌安装包：node scripts/build-brands.mjs [--only <key>] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRANDS = path.join(ROOT, 'brands');
const CLIENT = path.join(ROOT, 'client');
const DIST = path.join(ROOT, 'dist');
const CLI = path.join(CLIENT, 'node_modules', '.bin', 'tauri.cmd');
const VERSION = process.env.VERSION || '0.1.0';
const API = process.env.TUCE_API || 'http://127.0.0.1:8787';
fs.mkdirSync(DIST, { recursive: true });

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const listOnly = args.includes('--list');

const idx = JSON.parse(fs.readFileSync(path.join(BRANDS, '_index.json'), 'utf8'));
const keys = (only ? [only] : idx.map((b) => b.key)).filter(Boolean);
if (listOnly) { console.log(keys.join('\n')); process.exit(0); }

const env = { ...process.env, PATH: process.env.USERPROFILE + '\\.cargo\\bin;' + process.env.PATH };

function run(cmd, argv, cwd) {
  execFileSync(cmd, argv, { cwd, env, stdio: 'inherit', shell: true });
}

for (const key of keys) {
  const bj = JSON.parse(fs.readFileSync(path.join(BRANDS, key, 'brand.json'), 'utf8'));
  console.log('\n=== build', key, bj.name, '===');
  // 1) 品牌皮肤注入前端
  fs.writeFileSync(path.join(CLIENT, 'src', 'brand.js'),
    'window.__BRAND__ = ' + JSON.stringify({ key: bj.key, name: bj.name, api: API, theme: bj.theme, copy: bj.copy }) + ';\n');
  // 2) 图标
  const icon = path.join(BRANDS, key, 'icons', 'icon-1024.png');
  run(CLI, ['icon', '"' + icon + '"'], CLIENT);
  // 3) 品牌覆盖配置
  const conf = {
    productName: bj.exeName || bj.key,
    identifier: bj.packageId,
    version: VERSION,
    app: { windows: [{ title: bj.name, width: 1320, height: 880, minWidth: 1000, minHeight: 660 }] },
    bundle: { active: true, targets: ['nsis'], icon: ['icons/32x32.png', 'icons/128x128.png', 'icons/icon.ico'], createUpdaterArtifacts: true },
    plugins: { updater: { endpoints: [API + '/updater/latest?brand=' + bj.key] } }
  };
  const confPath = path.join(CLIENT, '.brand.conf.json');
  fs.writeFileSync(confPath, JSON.stringify(conf, null, 2));
  // 4) 构建
  run(CLI, ['build', '-c', '".brand.conf.json"'], CLIENT);
  // 5) 收产物
  const setupName = (bj.exeName || bj.key) + '_' + VERSION + '_x64-setup.exe';
  const src = path.join(CLIENT, 'src-tauri', 'target', 'release', 'bundle', 'nsis', setupName);
  const dst = path.join(DIST, key + '_' + VERSION + '_x64-setup.exe');
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    const sig = src + '.sig';
    if (fs.existsSync(sig)) fs.copyFileSync(sig, dst + '.sig');
    console.log('OK  ->', dst, (fs.statSync(dst).size / 1048576).toFixed(2) + ' MB', fs.existsSync(sig) ? '(sig ok)' : '(NO SIG)');
  }
  else console.log('MISS 产物未找到:', src);
}
console.log('\nDONE', keys.length, 'brands');