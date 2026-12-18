
// legacy_new.js — 从 图册New (www.tuceenew.com) 抓旧版 /images/pages/*.json 模板
const fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'..');
const OUT=path.join(ROOT,'data','legacy-templates');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const main=fs.readFileSync(path.join(ROOT,'..','work','tuceenew_main.js'),'utf8');
let ids=[...new Set((main.match(/\/images\/pages\/[A-Za-z0-9_\-]+(?:\/[A-Za-z0-9_\-]+)?/g)||[]).map(s=>s.replace(/\/(index|page)$/,'')))];
console.log('unique page ids', ids.length);
(async()=>{
  let ok=0, miss=0, i=0;
  const workers=Array.from({length:6}, async()=>{
    while(true){
      const j=i++; if(j>=ids.length) break;
      const id=ids[j];
      const rel=id.replace(/^\/images\/pages\//,'');
      const out=path.join(OUT, rel+'.json');
      if(fs.existsSync(out) && fs.statSync(out).size>10){ ok++; continue; }
      try{
        const r=await fetch('https://www.tuceenew.com'+id+'.json',{headers:{'user-agent':UA,'referer':'https://www.tuceenew.com/'}});
        if(!r.ok){ miss++; continue; }
        const b=Buffer.from(await r.arrayBuffer());
        if(!b.length){ miss++; continue; }
        fs.mkdirSync(path.dirname(out),{recursive:true});
        fs.writeFileSync(out,b); ok++;
      }catch(e){ miss++; }
    }
  });
  await Promise.all(workers);
  console.log('legacy-new done ok',ok,'miss',miss);
  process.exit(0);
})();
