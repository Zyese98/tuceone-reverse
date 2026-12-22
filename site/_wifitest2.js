
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = String.raw`C:\Users\Administrator\Documents\图册\图册模板站`;
function El(id){const e={id:id||'',innerHTML:'',textContent:'',value:'',checked:false,style:{},attrs:{},children:[],_h:{},addEventListener(t,f){(this._h[t]=this._h[t]||[]).push(f);},querySelector(){return null;},querySelectorAll(){return [];},getAttribute(){return null;},setAttribute(k,v){(this.attrs[k]=v);},appendChild(){},click(){},focus(){}};return e;}
const store={},listeners={};
const document={getElementById(id){return store[id]||(store[id]=El(id));},createElement(tag){return El(tag);},addEventListener(t,f){(listeners[t]=listeners[t]||[]).push(f);},querySelector(){return null;},querySelectorAll(){return [];}};
const location={hash:'#/t/S08e6d90',replace(h){this.hash=h;}};
const window={addEventListener(t,f){(listeners[t]=listeners[t]||[]).push(f);},scrollTo(){}};
const ctx={window,document,location,console,JSON,Math,Number,String,Date,Object,Array,Blob:function(){},URL:{createObjectURL(){return 'x';},revokeObjectURL(){}},setTimeout,encodeURIComponent,decodeURIComponent};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'data','templates.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'data','sbmodels.js'),'utf8'),ctx);
ctx.window.TUCE_SB_MODELS = new Proxy(ctx.window.TUCE_SB_MODELS, { get(t,k){ if (typeof k === 'string') console.log('  [lookup]', k, !!t[k]); return t[k]; } });
vm.runInContext(fs.readFileSync(path.join(dir,'js','app.js'),'utf8'),ctx);
function h(){ return store['stage'].innerHTML; }
function set(id,v){ const el=store[id]; el.value=v; (el._h['change']||[]).forEach(f=>f.call(el)); }
console.log('base len', h().length, 'wifi?', h().indexOf('wifi'));
set('sbWifi','2');
console.log('after w2 len', h().length, 'wifi?', h().indexOf('wifi'), 'wifi2?', h().indexOf('wifi2'));
console.log('has handler on sbWifi:', !!(store['sbWifi']._h['change']||[]).length);
const hh = h(); const i = hh.indexOf('congdian'); console.log('ctx:', hh.slice(Math.max(0,i-700), i+120));