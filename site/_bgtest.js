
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
function sbBg(){ const h = store['stage'].innerHTML; const i = h.indexOf('<div class="sb'); const seg = h.slice(i, i+4000); const m = seg.match(/background-color:[^;"]+/g); const c = seg.match(/color: [^;"]+/g); const st = /data-v-c4ca57e6/.test(seg) ? 'CLONE' : 'HAND'; const sm = (seg.match(/data-v-c4ca57e6=""/g)||[]).length; const img = seg.match(/images\/sb\/([a-z0-9_\-]+)\.png/) ? seg.match(/images\/sb\/([a-z0-9_\-]+)\.png/)[1] : ''; return st + ' | ' + (m||[]).slice(0,2).join(' ; ') + ' | ' + (c||[]).slice(0,2).join(' ; ') + ' | firstimg=' + img; }
console.log('default:', sbBg());
const sel = store['sbBgMode'];
console.log('has change handler:', !!(sel._h.change && sel._h.change.length));
sel.value = 'black';
(sel._h.change||[]).forEach(f=>f.call(sel));
console.log('after black:', sbBg());
sel.value = 'white'; (sel._h.change||[]).forEach(f=>f.call(sel));
console.log('after white:', sbBg());
sel.value = 'none'; (sel._h.change||[]).forEach(f=>f.call(sel));
console.log('after none:', sbBg());