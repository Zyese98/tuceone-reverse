// app.js — 图册One 本地复刻器的渲染与编辑逻辑
const S = 0.5; // 设计稿 1500px -> 显示 750px
let CATALOG = null, AVAIL = null, curMenu = null, curTpl = null, curData = null, fieldDefs = [];

const $ = (id) => document.getElementById(id);

async function init() {
  CATALOG = await (await fetch('/data/catalog.json')).json();
  AVAIL = await (await fetch('/data/available.json')).json();
  $('stats').textContent = '分类 ' + CATALOG.categories.length + ' · 菜单 ' + CATALOG.menus.length +
    ' · 模板 ' + CATALOG.templates.length + ' · 已解封 ' + AVAIL.ids.length;
  renderCats();
  $('menuSearch').addEventListener('input', () => renderCats($('menuSearch').value.trim()));
  $('btnReset').addEventListener('click', () => { if (curTpl) selectTemplate(curTpl, true); });
  $('btnJson').addEventListener('click', exportJson);
  // 默认选第一个「有已解封模板」的菜单
  const firstAvailMenu = CATALOG.menus.find(m => CATALOG.templates.some(t => t.menuKey === m.key && AVAIL.set[t.target]));
  if (firstAvailMenu) selectMenu(firstAvailMenu); else if (CATALOG.menus.length) selectMenu(CATALOG.menus[0]);
}

function renderCats(q) {
  const host = $('cats'); host.innerHTML = '';
  const ql = (q || '').toLowerCase();
  for (const cat of CATALOG.categories) {
    const menus = CATALOG.menus.filter(m => m.categoryCode === cat.code && m.enabled !== false && !m.deleted);
    const shown = menus.filter(m => !ql || (m.title || '').toLowerCase().includes(ql) || (cat.title || '').toLowerCase().includes(ql));
    if (!shown.length) continue;
    const c = document.createElement('div'); c.className = 'cat';
    const t = document.createElement('div'); t.className = 'cattitle'; t.textContent = cat.title + ' (' + shown.length + ')';
    c.appendChild(t);
    for (const m of shown) {
      const el = document.createElement('div'); el.className = 'menu' + (curMenu && curMenu.key === m.key ? ' active' : '');
      if (m.iconFile) { const im = document.createElement('img'); im.src = '/assets/menu/' + encodeURIComponent(m.iconFile); im.loading = 'lazy'; im.onerror = () => im.remove(); el.appendChild(im); }
      const s = document.createElement('span'); s.textContent = m.title || m.key; el.appendChild(s);
      const cnt = document.createElement('span'); cnt.className = 'cnt';
      const list = CATALOG.templates.filter(x => x.menuKey === m.key);
      const ok = list.filter(x => AVAIL.set[x.target]).length;
      cnt.textContent = ok + '/' + list.length;
      el.appendChild(cnt);
      el.addEventListener('click', () => selectMenu(m));
      c.appendChild(el);
    }
    host.appendChild(c);
  }
}

function selectMenu(m) {
  curMenu = m;
  $('menuTitle').textContent = m.title + '  ·  ' + m.key;
  renderCats($('menuSearch').value.trim());
  const host = $('tplList'); host.innerHTML = '';
  const list = CATALOG.templates.filter(x => x.menuKey === m.key).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  for (const t of list) {
    const el = document.createElement('div');
    el.className = 'tplitem' + (curTpl && curTpl.id === t.id ? ' active' : '');
    const l = document.createElement('span'); l.textContent = t.title || t.target;
    const r = document.createElement('small'); r.textContent = AVAIL.set[t.target] ? t.target : '未解封';
    el.appendChild(l); el.appendChild(r);
    if (!AVAIL.set[t.target]) { el.style.opacity = .45; el.title = '该模板正文还未抓取（被封期间）'; }
    el.addEventListener('click', () => selectTemplate(t));
    host.appendChild(el);
  }
  const firstAvail = list.find(x => AVAIL.set[x.target]);
  if (firstAvail && !(curTpl && curTpl.menuKey === m.key)) selectTemplate(firstAvail);
}

async function selectTemplate(t, keepData) {
  curTpl = t;
  if (!AVAIL.set[t.target]) { $('tplMeta').textContent = (t.title || '') + ' · ' + t.target + ' · 模板正文未抓取'; $('canvasWrap').innerHTML = ''; return; }
  const r = await fetch('/data/templates/' + t.target + '.json');
  curData = await r.json();
  $('tplMeta').textContent = (t.title || '') + ' · ' + t.target + ' · imageVersion ' + (curData.imageVersion || '');
  renderCanvas(); renderFields();
  if (!keepData) renderTplListActive();
}
function renderTplListActive() {
  document.querySelectorAll('.tplitem').forEach(el => el.classList.remove('active'));
}

function renderCanvas() {
  const tpl = curData.template || {};
  const page = tpl.page || {};
  const W = (page.width || 1500) * S, H = (page.height || 2000) * S;
  const wrap = $('canvasWrap'); wrap.innerHTML = '';
  const cv = document.createElement('div'); cv.id = 'canvas';
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.style.background = page.backgroundColor || '#ffffff';
  if (page.bgImage && page.bgImage.startsWith('tuce-asset://')) {
    const file = page.bgImage.slice('tuce-asset://'.length);
    const img = new Image();
    img.onload = () => { cv.style.backgroundImage = 'url(' + img.src + ')'; cv.style.backgroundSize = '100% ' + H + 'px'; cv.style.backgroundRepeat = 'no-repeat'; };
    img.src = '/assets/template/' + file;
  }
  const items = (page.config || []).slice().sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  const byId = new Map(items.map(i => [i.id, i]));
  const childrenOf = new Map();
  const roots = [];
  for (const it of items) {
    const pid = it.pids;
    if (pid && byId.has(pid)) { if (!childrenOf.has(pid)) childrenOf.set(pid, []); childrenOf.get(pid).push(it); }
    else roots.push(it);
  }
  const renderItem = (it, parent, ox, oy) => {
    const el = document.createElement('div'); el.className = 'item';
    const x = ox + (it.left || 0), y = oy + (it.top || 0);
    el.style.left = x * S + 'px'; el.style.top = y * S + 'px';
    if (it.width) el.style.width = it.width * S + 'px';
    el.style.zIndex = it.zIndex || 1;
    el.style.overflow = 'visible';
    if (it.backgroundColor) el.style.background = it.backgroundColor;
    if (it.borderRadius) el.style.borderRadius = it.borderRadius * S + 'px';
    if (it.type === 'cred' || it.type === 'box') {
      el.style.pointerEvents = 'none';
      if (it.height) el.style.height = it.height * S + 'px';
    }
    const fc = it.fieldConfig || {};
    const fs = (it.fontSize || 30) * S;
    el.style.fontSize = fs + 'px';
    el.style.color = it.color || '#000';
    el.style.textAlign = it.textAlign || 'left';
    if (it.fontWeight) el.style.fontWeight = it.fontWeight;
    if (it.fontStyle) el.style.fontStyle = 'italic';
    if (it.fontFamily) el.style.fontFamily = '"' + it.fontFamily + '", -apple-system, "Microsoft YaHei", sans-serif';
    const ls = it.letterSpacing != null ? it.letterSpacing : (fc.cssConfigLetterSpacing || 0);
    if (ls) el.style.letterSpacing = (ls * S) + 'px';
    if (it.lineHeight) el.style.lineHeight = it.lineHeight;
    if (fc.type === 'list' && Array.isArray(fc.itme)) {
      el.innerHTML = fc.itme.map(x2 => '<div>' + escapeHtml(String(x2.value == null ? '' : x2.value)) + '</div>').join('');
    } else if (typeof fc.value === 'string') {
      el.textContent = fc.value;
    } else if (typeof fc.value === 'number') {
      el.textContent = String(fc.value);
    } else if (it.title && !fc.value) {
      if (it.type === 'cred' || it.type === 'box') el.textContent = '';
      else el.textContent = '';
    }
    parent.appendChild(el);
    const kids = childrenOf.get(it.id);
    if (kids) for (const k of kids) renderItem(k, el, 0, 0);
  };
  for (const r of roots) renderItem(r, cv, 0, 0);
  wrap.appendChild(cv);
}

function escapeHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function renderFields() {
  const host = $('fields'); host.innerHTML = '<h3>字段编辑（改完实时重绘）</h3>';
  const tpl = curData.template || {};
  const items = (tpl.page && tpl.page.config) || [];
  fieldDefs = [];
  for (const it of items) {
    const fc = it.fieldConfig; if (!fc) continue;
    if (Array.isArray(fc.itme)) {
      for (const k of fc.itme) { if (typeof k.value === 'string') fieldDefs.push({ title: k.title || k.field, get: () => k.value, set: v => { k.value = v; } }); }
    } else if (typeof fc.value === 'string') {
      fieldDefs.push({ title: fc.title || it.title || fc.field || it.id, get: () => fc.value, set: v => { fc.value = v; } });
    }
  }
  fieldDefs.forEach((f, i) => {
    const d = document.createElement('div'); d.className = 'field';
    const lab = document.createElement('label'); lab.textContent = (i + 1) + '. ' + f.title;
    const inp = document.createElement('input'); inp.value = f.get();
    inp.addEventListener('input', () => { f.set(inp.value); renderCanvas(); });
    d.appendChild(lab); d.appendChild(inp); host.appendChild(d);
  });
}

function exportJson() {
  if (!curData) return;
  const blob = new Blob([JSON.stringify(curData, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = curTpl.target + '.edited.json'; a.click();
}

init();

