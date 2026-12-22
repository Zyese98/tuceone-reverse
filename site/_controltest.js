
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

function reload(){ location.hash = '#/t/S08e6d90'; (listeners['hashchange']||[]).forEach(f=>f()); }
function html(){ return store['stage'].innerHTML; }
function setVal(id, v, ev){ const el = store[id]; el.value = v; (el._h[ev||'change']||[]).forEach(f=>f.call(el)); }
function setChk(id, v){ const el = store[id]; el.checked = v; (el._h['change']||[]).forEach(f=>f.call(el)); }
function imgList(){ const m = html().match(/images\/sb\/([a-z0-9_\-]+\.png)/g) || []; return Array.from(new Set(m)).join(','); }
function sig(){ const h = html(); return h.length + '|' + imgList() + '|' + (store['stage'].style.height||'') + '|' + (h.indexOf('sb-white')>=0?'W':'') + '|' + (h.indexOf('color: #fff')>=0?'c':'') + '|' + (h.indexOf('background-color: #000000')>=0?'B':'') + '|' + h.split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7); }

const MODELS = ['iphone14','iphone16','iphone11','iphoneX','iphone7','iPhone17PM','huawei1','huawei2','xiaomi1','xiaomi2','oppo1','vivo1','vivo2','vivo3','iqoo1','iqoo2','chunzhi','hongmo','meizhu','meizhu2','shanxin','shanxin2','sanxingyingwen','rongyao1'];
let fail = 0, total = 0;
const seen = {};
for (const m of MODELS) {
  setVal('sbModel', m);
  const s = sig();
  total++;
  if (seen[s]) { console.log('DUP model output', m, '==', seen[s]); fail++; }
  seen[s] = m;
}
console.log('models distinct outputs:', total - fail, '/', total);

const checks = [
  ['sbSig', ['1','2','3','4']], ['sbDual', ['0','1','2','3','4']], ['sbWifi', ['0','1','2','3']],
   ['sbMoshi', ['0','1','2','3','4','5','6','7','8','9']],
  ['sbFg', ['auto','white','black']], ['sbBgMode', ['none','tpl','white','black']]
];
for (const [id, vals] of checks) {
  reload();
  const outs = new Set();
  for (const v of vals) { setVal(id, v); outs.add(sig()); }
  const ok = outs.size === vals.length;
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + id + ' distinct ' + outs.size + '/' + vals.length);
  if (!ok) fail++;
}
{ reload(); setVal('sbWifi','0'); const outs=new Set(); for (const g of ['0','1','2','3']) { setVal('sbGg', g); outs.add(sig()); } console.log((outs.size===4?'OK  ':'FAIL')+' sbGg(wifi=0) distinct '+outs.size+'/4'); if(outs.size!==4) fail++; }
const bools = ['sbDw','sbChong','sbSheng','sbPush','sbOn'];
for (const id of bools) {
  reload();
  if (id === 'sbDw') setVal('sbModel','huawei1');
  setChk(id, true); const a = sig();
  reload();
  if (id === 'sbDw') setVal('sbModel','huawei1');
  setChk(id, false); const b = sig();
  const ok = a !== b;
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + id + ' on/off differ');
  if (!ok) fail++;
}
setChk('sbOn', true);
reload();
// 文本类
setVal('sbDate', '09:09', 'input');
console.log(html().indexOf('09:09') >= 0 ? 'OK   sbDate -> 文本显示 09:09' : 'FAIL sbDate');
setVal('sbBat', '55', 'input');
console.log(html().indexOf('55') >= 0 ? 'OK   sbBat -> 55 出现' : 'FAIL sbBat');
console.log('TOTAL FAIL:', fail);