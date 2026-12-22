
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
function sig(){ const h=store['stage'].innerHTML; return h.length+'|'+(h.match(/images\/sb\/[a-z0-9_\-\.]+/g)||[]).join(','); }
console.log('before:', store['stage'].innerHTML.length, store['stage'].innerHTML.indexOf('class="sb"')>=0);
set('sbIcon','1');
console.log('handlers:', (store['sbIcon']._h['change']||[]).length);
console.log('after :', store['stage'].innerHTML.length, store['stage'].innerHTML.indexOf('class="sb"')>=0, store['stage'].innerHTML.slice(0,260).replace(/\s+/g,' '));
set('sbIcon','0');
for (const v of ['0','1','2','3']) { set('sbIcon', v); const s=sig(); console.log('icon', v, 'yunshanfu:', s.indexOf('yunshanfu')>=0, 'xianyu:', s.indexOf('xianyu')>=0, 'baidu:', s.indexOf('baidu')>=0, '| len', s.length); }