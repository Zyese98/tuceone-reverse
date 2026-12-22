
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
function set(id,v){ const el=store[id]; el.value=v; (el._h['change']||[]).forEach(f=>f.call(el)); }
function imgs(){ const h = store['stage'].innerHTML; const m = h.match(/images\/sb\/([a-z0-9_\-]+\.png)/g)||[]; return Array.from(new Set(m)).join(','); }
for (const mdl of ['iphone14','huawei1','xiaomi1']) {
  set('sbModel', mdl);
  console.log(mdl, 'base:', imgs());
  set('sbWifi','2');
  const a = imgs(); console.log('  wifi2:', a);
  set('sbMoshi','3');
  const b = imgs(); console.log('  +moshi3:', b, '| changed:', a !== b, '| has shuimian:', b.indexOf('shuimian') >= 0, '| has wifi2:', b.indexOf('wifi2') >= 0);
  set('sbMoshi','0'); set('sbWifi','1'); set('sbModel','iphone14');
}
