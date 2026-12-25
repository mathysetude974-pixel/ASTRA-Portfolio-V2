// Light planets from the original GLB files (CC BY 4.0, see ATTRIBUTIONS.md): body meshes and textures only.
// node tools/planets.mjs <folder with the original .glb files>
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const sharp=createRequire(process.env.SHARP_FROM||'C:/AstraStudioGames/Skills/package.json')('sharp');
const root=path.resolve(import.meta.dirname,'../..'),SRC=root+'/sources/planetes',OUT=root+'/site/public/planets',GLB=process.argv[2]||root+'/site/public/models';
fs.mkdirSync(OUT,{recursive:true});
// Layout: u32 vertices, u32 indices, float32 xyz + uv per vertex, u32 indices.
function extract(file,meshIndex,out,scale,sphere){
 const fd=fs.openSync(`${GLB}/${file}.glb`),h=Buffer.alloc(20);fs.readSync(fd,h,0,20,0);const len=h.readUInt32LE(12),jb=Buffer.alloc(len);fs.readSync(fd,jb,0,len,20);const j=JSON.parse(jb);
 const read=(id)=>{const a=j.accessors[id],v=j.bufferViews[a.bufferView],n=a.type==='SCALAR'?1:+a.type.slice(-1),size=a.componentType===5126||a.componentType===5125?4:2,st=v.byteStride||n*size,b=Buffer.alloc(a.count*st);fs.readSync(fd,b,0,b.length,len+28+(v.byteOffset||0)+(a.byteOffset||0));return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>{const o=i*st+k*size;return a.componentType===5126?b.readFloatLE(o):a.componentType===5125?b.readUInt32LE(o):b.readUInt16LE(o);}));};
 const p=j.meshes[meshIndex].primitives[0];let V=read(p.attributes.POSITION).map((q,i)=>q.map(x=>x/scale)),U=read(p.attributes.TEXCOORD_0),I=read(p.indices).flat();
 // Coarse globes get rounder silhouettes: every edge is split and pushed back onto the sphere.
 for(let s=0;s<(sphere||0);s++){const mid=new Map(),J=[];const m=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;if(!mid.has(k)){const q=V[a].map((x,i)=>(x+V[b][i])/2),r=Math.hypot(...q);V.push(q.map(x=>x/r));U.push(U[a].map((x,i)=>(x+U[b][i])/2));mid.set(k,V.length-1);}return mid.get(k);};
  for(let i=0;i<I.length;i+=3){const [a,b,c]=I.slice(i,i+3),d=m(a,b),e=m(b,c),f=m(c,a);J.push(a,d,f,d,b,e,f,e,c,d,e,f);}I=J;}
 const buf=Buffer.alloc(8+V.length*20+I.length*4);buf.writeUInt32LE(V.length,0);buf.writeUInt32LE(I.length,4);V.forEach((q,i)=>[...q,...U[i]].forEach((x,k)=>buf.writeFloatLE(x,8+i*20+k*4)));I.forEach((x,i)=>buf.writeUInt32LE(x,8+V.length*20+i*4));fs.writeFileSync(`${OUT}/${out}.bin`,buf);console.log(out,V.length,I.length/3,(buf.length/1024|0)+' Ko');}
extract('saturn',0,'saturne',60230);extract('jupiter',0,'jupiter',715);extract('mars',0,'mars',50,2);
// The two equirectangular sets are stored south-up in the source files.
const tex=(f,name,w,h,o={})=>{let s=sharp(`${SRC}/${f}`).resize(w,h);if(o.flip)s=s.flip();if(o.flat)s=s.removeAlpha();return s.webp({quality:o.q||86,alphaQuality:90,smartSubsample:true,effort:5}).toFile(`${OUT}/${name}.webp`);};
await Promise.all([tex('saturn/0.png','saturne',2048,2048,{flat:1}),tex('saturn/2.png','saturne_anneau',4,1024,{q:95}),tex('jupiter/0.png','jupiter',2048,2048,{flat:1}),tex('mars/0.png','mars',2048,2048,{flat:1}),tex('mars/2.png','mars_n',2048,2048,{q:88}),tex('moon/0.jpeg','lune',4096,2048,{q:78,flip:1}),tex('terre/1.jpeg','terre',4096,2048,{flip:1}),tex('terre/3.jpeg','terre_n',2048,1024,{q:88,flip:1}),tex('terre/0.jpeg','nuages',2048,1024,{flip:1})]);
// Ocean mask: the roughness map is dark over water.
const s=await sharp(`${SRC}/terre/2.png`).stats();console.log('terre/2',s.channels.map(c=>c.mean.toFixed(0)+'±'+c.stdev.toFixed(0)).join(' '));
await sharp(`${SRC}/terre/2.png`).extractChannel(1).flip().resize(1024,512).webp({quality:80}).toFile(OUT+'/terre_eau.webp');
console.log(fs.readdirSync(OUT).map(f=>f+' '+(fs.statSync(OUT+'/'+f).size/1024|0)).join('\n'));
