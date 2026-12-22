
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = String.raw`C:\Users\Administrator\Documents\图册\图册模板站`;
function El(id) {
  const e = {
    id: id || '', innerHTML: '', textContent: '', value: '', checked: false,
    style: {}, dataset: {}, children: [], _h: {},
    addEventListener(t, f) { (this._h[t] = this._h[t] || []).push(f); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getAttribute() { return null; },
    setAttribute() {}, appendChild() {}, click() {}, focus() {},
  };
  return e;
}
const store = {};
const listeners = {};
const document = {
  getElementById(id) { return store[id] || (store[id] = El(id)); },
  createElement(tag) { const e = El(tag); if (tag === 'a') e.click = () => { clicked = e; }; return e; },
  addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); },
  querySelector() { return null; }, querySelectorAll() { return []; },
};
let clicked = null;
const location = { hash: '#/', replace(h) { this.hash = h; } };
const window = { addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, scrollTo() {} };
const ctx = { window, document, location, console, JSON, Math, Number, String, Date, Object, Array,
  Blob: function Blob(parts) { this.parts = parts; }, URL: { createObjectURL() { return 'blob:x'; }, revokeObjectURL() {} }, setTimeout, encodeURIComponent, decodeURIComponent };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'data', 'templates.js'), 'utf8'), ctx);
console.log('templates:', ctx.window.TUCE_TEMPLATES.length, 'groups:', ctx.window.TUCE_GROUPS.length);
vm.runInContext(fs.readFileSync(path.join(dir, 'js', 'app.js'), 'utf8'), ctx);
const home = store['app'].innerHTML;
console.log('home len:', home.length, '| has 分类总览:', home.includes('分类总览'), '| gcards:', (home.match(/gcard/g) || []).length);
// 分类页
location.hash = '#/g/Coinbase';
(listeners['hashchange'] || []).forEach(f => f());
const g = store['app'].innerHTML;
console.log('group page: cards=', (g.match(/tcard/g) || []).length, '| head has 27:', g.includes('27 套模板'));
// 详情页
location.hash = '#/t/0fnz3bx5';
(listeners['hashchange'] || []).forEach(f => f());
const d = store['app'].innerHTML;
console.log('detail: has 状态栏=', d.includes('状态栏'), 'has 通知栏=', d.includes('通知栏'), 'has 随机填充=', d.includes('随机填充'));
const stage = store['stage'].innerHTML;
console.log('stage len:', stage.length, '| has sb:', stage.includes('class="sb"'), '| fields:', (stage.match(/class="f"/g) || []).length);
