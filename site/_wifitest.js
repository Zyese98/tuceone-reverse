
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
vm.runInContext(fs.readFileSync(path.join(dir,'js','app.js'),'utf8'),ctx);
function imgs(){ const h = store['stage'].innerHTML; const m = h.match(/images\/sb\/([a-z0-9_\-]+\.png)/g)||[]; return Array.from(new Set(m)).join(','); }
function set(id,v){ const el=store[id]; el.value=v; (el._h['change']||[]).forEach(f=>f.call(el)); }
console.log('baseline', imgs());
for (const w of ['0','1','2','3']) { set('sbWifi', w); console.log('wifi', w, '->', imgs()); }
const keys = Object.keys(ctx.window.TUCE_SB_MODELS).filter(k=>k.startsWith('iphone14|1|w'));
console.log('sample keys:', keys.slice(0,6));
console.log('has w2-s4-d2:', !!ctx.window.TUCE_SB_MODELS['iphone14|1|w2-s4-d2']);
