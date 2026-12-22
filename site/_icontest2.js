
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
vm.runInContext(fs.readFileSync(path.join(dir,'js','app.js'),'utf8'),ctx);
function set(id,v){ const el=store[id]; el.value=v; (el._h['change']||[]).forEach(f=>f.call(el)); }
function has(s){ return store['stage'].innerHTML.indexOf(s)>=0; }
const MODELS=['iphone14','iphone16','iphone11','iphoneX','iphone7','iPhone17PM','huawei1','huawei2','xiaomi1','xiaomi2','oppo1','vivo1','vivo2','vivo3','iqoo1','iqoo2','chunzhi','hongmo','meizhu','meizhu2','shanxin','shanxin2','sanxingyingwen','rongyao1'];
let bad=[];
for (const m of MODELS) {
  set('sbModel', m); set('sbIcon','2');
  if (!has('yunshanfu') || !has('xianyu')) bad.push(m);
  set('sbIcon','0');
}
console.log('iconList 24 机型失败:', bad.length, bad.join(','));