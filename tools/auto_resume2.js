// auto_resume2.js — 经代理池轮询登录；账号解封后自动续跑模板 + 素材
const fs=require('fs'), path=require('path');
const { execFileSync } = require('child_process');
const ROOT=path.resolve(__dirname,'..');
const pp=require('./proxy_pool.js');
const { makeClient }=require('./tuce_client.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cfgPath=path.join(ROOT,'config.json');
(async()=>{
  const poolFile=path.join(__dirname,'proxies.json');
  let pool=JSON.parse(fs.readFileSync(poolFile,'utf8')).list;
  pp.install(pool);
  console.log(new Date().toISOString(),'proxy pool', pool.length);
  while(true){
    const cfg=JSON.parse(fs.readFileSync(cfgPath,'utf8'));
    let ok=false;
    try{
      const C=await makeClient(cfg.baseUrl);
      const r=await C.rawCall('/auth/login',{username:cfg.username,password:cfg.password});
      console.log(new Date().toISOString(),'login =>', r.success? 'OK' : (r.code||JSON.stringify(r).slice(0,80)));
      if(r.success){ cfg.token=r.data.token; fs.writeFileSync(cfgPath, JSON.stringify(cfg,null,1)); ok=true; }
    }catch(e){ console.log(new Date().toISOString(),'login err', String(e).slice(0,120)); }
    if(ok){
      for(const step of ['templates','assets']){
        try{
          execFileSync(process.execPath,[path.join(__dirname,'crawl.js'),step],{stdio:'inherit',env:Object.assign({},process.env,{USE_PROXY:'1',CONC:'4',PACING_MS:'0'})});
        }catch(e){ console.log('step err',step,String(e).slice(0,200)); }
      }
      try{ execFileSync(process.execPath,[path.join(__dirname,'assets_static.js')],{stdio:'inherit',env:Object.assign({},process.env,{USE_PROXY:'1'})}); }catch(e){}
      break;
    }
    await sleep(300000);
  }
})();
