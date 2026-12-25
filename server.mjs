// Serves the built site locally: node server.mjs [port]. For a double click: LANCER_LE_PORTFOLIO.bat
import http from 'node:http';
import {createReadStream,promises as fs} from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
const root=path.join(import.meta.dirname,'dist'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.woff':'font/woff'};
const server=http.createServer(async(req,res)=>{let file;
 try{file=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!file.startsWith(root+path.sep))throw 0;const s=await fs.stat(file);if(!s.isFile())throw 0;
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':s.size,'X-Content-Type-Options':'nosniff'});req.method==='HEAD'?res.end():createReadStream(file).pipe(res);
 }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Introuvable');}});
server.listen(+process.argv[2]||0,'127.0.0.1',()=>{const url=`http://127.0.0.1:${server.address().port}/`;console.log('ASTRA : '+url);if(process.env.ASTRA_OUVRIR)spawn('cmd',['/c','start','',url],{detached:true,stdio:'ignore'});});
