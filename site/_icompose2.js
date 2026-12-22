
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir='C:/Users/Administrator/Documents/图册/图册模板站';
function El(id){const e={id:id||'',innerHTML:'',textContent:'',value:'',checked:false,style:{},attrs:{},children:[],_h:{},addEventListener(t,f){(this._h[t]=this._h[t]||[]).push(f);},querySelector(){return null;},querySelectorAll(){return [];},getAttribute(){return null;},setAttribute(k,v){(this.attrs[k]=v);},appendChild(){},click(){},focus(){}};return e;}
const store={},listeners={};
const document={getElementById(id){return store[id]||(store[id]=El(id));},createElement(tag){return El(tag);},addEventListener(t,f){(listeners[t]=listeners[t]||[]).push(f);},querySelector(){return null;},querySelectorAll(){return [];}};
const location={hash:'#/t/S08e6d90',replace(h){this.hash=h;}};
const window={addEventListener(t,f){(listeners[t]=listeners[t]||[]).push(f);},scrollTo(){}};
const ctx={window,document,location,console,JSON,Math,Number,String,Date,Object,Array,Blob:function(){},URL:{createObjectURL(){return 'x';},revokeObjectURL(){}},setTimeout,encodeURIComponent,decodeURIComponent};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'data','templates.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'data','sbmodels.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'data','sbicons.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'js','app.js'),'utf8'),ctx);
function set(id,v){ const el=store[id]; el.value=v; (el._h['change']||[]).forEach(f=>f.call(el)); }
function has(s){ return store['stage'].innerHTML.indexOf(s)>=0; }
set('sbModel','huawei1'); set('sbWifi','2'); set('sbMoshi','1');
console.log('huawei1 wifi2+moshi1 -> zhdong:', has('zhdong'), 'wifi2:', has('2-055e9a9e'));
set('sbMoshi','0'); set('sbWifi','1');
set('sbModel','iPhone17PM'); set('sbDw','1');
const storeEl=store['sbDw']; storeEl.checked=true; (storeEl._h['change']||[]).forEach(f=>f.call(storeEl));
console.log('iPhone17PM dw -> dingwei:', has('dingwei'));
