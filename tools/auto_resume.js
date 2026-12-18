// auto_resume.js — 探测 tuceone.com 解封后自动续爬
const fs=require('fs'), path=require('path');
const { execFileSync } = require('child_process');
const ROOT=path.resolve(__dirname,'..');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
const URL0='https://web.tuceone.com/client-assets/app-images/1-3816d6ab.png';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  while(true){
    try{
      const r=await fetch(URL0,{headers:{'user-agent':UA,'referer':'https://web.tuceone.com/'}});
      const b=Buffer.from(await r.arrayBuffer());
      console.log(new Date().toISOString(),'probe',r.status,b.length);
      if(r.status===200 && b.length>1000){
        console.log('UNBANNED -> run static + templates');
        try{ execFileSync(process.execPath,[path.join(__dirname,'assets_static.js')],{stdio:'inherit'}); }catch(e){ console.log('static err',String(e).slice(0,200)); }
        try{ execFileSync(process.execPath,[path.join(__dirname,'crawl.js'),'templates'],{stdio:'inherit',env:Object.assign({},process.env,{PACING_MS:'1500',CONC:'1'})}); }catch(e){ console.log('tpl err',String(e).slice(0,200)); }
        break;
      }
    }catch(e){ console.log(new Date().toISOString(),'probe err',String(e).slice(0,120)); }
    await sleep(180000);
  }
})();
