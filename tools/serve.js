// serve.js — 零依赖静态服务器: node serve.js [port]  (默认 8099, 根目录 = 仓库根)
const http=require('http'), fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'..');
const PORT=Number(process.argv[2]||8099);
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.wasm':'application/wasm','.woff2':'font/woff2','.ttf':'font/ttf'};
http.createServer((req,res)=>{
  try{
    let p=decodeURIComponent(new URL(req.url,'http://x').pathname);
    if(p==='/') p='/webapp/index.html';
    const f=path.join(ROOT,p);
    if(!f.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
    const st=fs.statSync(f);
    if(st.isDirectory()){ res.writeHead(302,{location:p+'/'}); return res.end(); }
    res.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream','cache-control':'no-store'});
    fs.createReadStream(f).pipe(res);
  }catch(e){ res.writeHead(404,{'content-type':'text/plain'}); res.end('not found'); }
}).listen(PORT,()=>console.log('http://127.0.0.1:'+PORT+'/webapp/index.html'));
