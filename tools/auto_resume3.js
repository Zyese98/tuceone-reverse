// auto_resume3.js — IP 已解封，直连每 5 分钟试一次登录；解封后慢速续爬模板
const fs=require('fs'), path=require('path');
const { execFileSync } = require('child_process');
const ROOT=path.resolve(__dirname,'..');
const { login } = require('./tuce_client.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cfgPath=path.join(ROOT,'config.json');
(async()=>{
  while(true){
    const cfg=JSON.parse(fs.readFileSync(cfgPath,'utf8'));
    let ok=false;
    try{
      const C=await login(cfg.baseUrl, cfg.username, cfg.password);
      console.log(new Date().toISOString(),'LOGIN OK token', C.token.slice(0,12));
      cfg.token=C.token; fs.writeFileSync(cfgPath, JSON.stringify(cfg,null,1)); ok=true;
    }catch(e){ console.log(new Date().toISOString(),'login:', String(e).slice(0,120)); }
    if(ok){
      try{ execFileSync(process.execPath,[path.join(__dirname,'crawl.js'),'templates'],{stdio:'inherit',env:Object.assign({},process.env,{CONC:'1',PACING_MS:'1200'})}); }catch(e){}
      try{ execFileSync(process.execPath,[path.join(__dirname,'assets_static.js')],{stdio:'inherit',env:Object.assign({},process.env,{CONC:'2',PACE:'300'})}); }catch(e){}
      break;
    }
    await sleep(300000);
  }
})();
