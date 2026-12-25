// Builds public/garden from the Blender exports and the Poly Haven sources.
// node tools/garden_assets.mjs [models|textures|terrain|sky ...]
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import * as L from '../src/garden/layout.js';
const root=path.resolve(import.meta.dirname,'../..'),SRC=root+'/sources/polyhaven',OUT=root+'/site/public/garden';
const need=(name,from)=>createRequire(from)(name);
const sharp=need('sharp',process.env.SHARP_FROM||'C:/AstraStudioGames/Skills/package.json');
const GLTFPACK=process.env.GLTFPACK||'C:/AstraStudioGames/Toolchain/bin/gltfpack.exe';
const only=process.argv.slice(2),run=n=>!only.length||only.includes(n);
for(const d of ['tex','models'])fs.mkdirSync(`${OUT}/${d}`,{recursive:true});

const pack=(input,name,extra=[])=>execFileSync(GLTFPACK,['-i',input,'-o',`${OUT}/models/${name}.glb`,'-cc','-ce','ext','-kn','-km','-kv','-vpf','-vtf','-vn','10',...extra]);
if(run('models')){
 for(const f of fs.readdirSync(root+'/blender/export'))pack(`${root}/blender/export/${f}`,f.slice(0,-4));
 // Poly Haven meshes: textures are handled separately, only the geometry is kept.
 for(const [dir,ratio,err] of [['rock_moss_set_01',.17,.02],['rock_moss_set_02',.2,.02],['fern_02',1,.01]]){
  const base=`${SRC}/models/${dir}`,j=JSON.parse(fs.readFileSync(`${base}/${dir}.gltf`));
  j.materials=j.materials.map(m=>({name:m.name}));delete j.textures;delete j.images;delete j.samplers;
  for(const n of j.nodes)delete n.translation;
  const tmp=`${base}/_geo.gltf`;fs.writeFileSync(tmp,JSON.stringify(j));pack(tmp,dir,ratio<1?['-si',String(ratio),'-se',String(err)]:[]);fs.unlinkSync(tmp);
 }
}
// _c = colour (alpha: cut-out), _n = normal.xy + roughness, alpha = cavity AO.
const color=(input,name,size,opt={})=>{let s=sharp(input).resize(size,size,{kernel:'lanczos3'});if(opt.rot)s=sharp(input).rotate(90).resize(size,size);if(opt.mod)s=s.modulate(opt.mod);if(opt.lin)s=s.linear(...opt.lin);return s.webp({quality:opt.q||84,alphaQuality:95,smartSubsample:true,effort:5}).toFile(`${OUT}/tex/${name}_c.webp`);};
const surface=async(nor,arm,name,size,roughOnly,rot)=>{
 const raw=async(f)=>{const {data,info}=await sharp(f).rotate(rot?90:0).resize(size,size).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});return {data,ch:info.channels};};
 const n=await raw(nor),a=arm?await raw(arm):null,out=Buffer.alloc(size*size*4);
 for(let i=0;i<size*size;i++){const nx=n.data[i*n.ch],ny=n.data[i*n.ch+1];out[i*4]=rot?ny:nx;out[i*4+1]=rot?255-nx:ny;out[i*4+2]=a?a.data[i*a.ch+(roughOnly?0:1)]:200;out[i*4+3]=a&&!roughOnly?Math.max(1,a.data[i*a.ch]):255;}
 return sharp(out,{raw:{width:size,height:size,channels:4}}).webp({quality:72,alphaQuality:60,smartSubsample:true,effort:5}).toFile(`${OUT}/tex/${name}_n.webp`);
};
if(run('textures')){
 const T={ // name:[source,size,colour treatment]
  mousse:['forrest_ground_01',1024],herbe:['leafy_grass',1024],gravier:['gravel_floor_02',1024],galets:['ganges_river_pebbles',1024],terre:['grass_path_3',1024],
  ecorce_sakura:['sakura_bark',1024],ecorce_erable:['trident_maple_bark',512],ecorce_pin:['pine_bark',1024],
  bois:['weathered_planks',1024],bois_clair:['hinoki_planks',1024,{rot:1,mod:{saturation:.72,brightness:.92}}],pierre:['mossy_rock',1024],granit:['mossy_rock',1024,{mod:{saturation:.34,brightness:1.18}}],
  enduit:['white_plaster_rough_01',1024,{mod:{saturation:.55,brightness:1.5}}],moellon:['japanese_stone_wall',1024],tatami:['tatami_mat',1024]};
 for(const [name,[src,size,opt]] of Object.entries(T)){const d=`${SRC}/tex/${src}/`;await color(d+'diff.jpg',name,size,opt);if(name!=='granit')await surface(d+'nor.jpg',d+'arm.jpg',name,size,false,opt?.rot);}
 for(const [name,m,arm] of [['roche1','rock_moss_set_01','rough'],['roche2','rock_moss_set_02','rough'],['fougere','fern_02','arm']]){const d=`${SRC}/models/${m}/textures/${m}_`;
  await color(d+'diff_2k.jpg',name,name==='fougere'?1024:2048,{q:80});await surface(d+'nor_gl_2k.jpg',`${d}${arm}_2k.jpg`,name,name==='fougere'?512:1024,arm==='rough');}
 for(const n of ['sakura','erable','pin','bambou','feuillu']){await color(`${root}/blender/cartes/${n}.png`,'feuille_'+n,2048,{q:80});await surface(`${root}/blender/cartes/${n}_n.png`,null,'feuille_'+n,1024);}
}
// Heights (Uint16) and masks: R path, G litter, B pond distance, A tree and rock proximity.
if(run('terrain')){
 const N=385,S=128,cx=3,cz=8,h=new Uint16Array(N*N),lo=-3,hi=32;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)h[j*N+i]=Math.round((L.heightAt(cx+(i/(N-1)-.5)*S,cz+(j/(N-1)-.5)*S)-lo)/(hi-lo)*65535);
 fs.writeFileSync(`${OUT}/terrain.bin`,Buffer.from(h.buffer));
 const M=1024,px=Buffer.alloc(M*M*4),near=(list,rad)=>{const g=new Map();for(const o of list)for(let i=Math.floor((o.x-rad(o))/4);i<=(o.x+rad(o))/4;i++)for(let j=Math.floor((o.z-rad(o))/4);j<=(o.z+rad(o))/4;j++){const k=i*999+j;(g.get(k)||g.set(k,[]).get(k)).push(o);}return (x,z)=>{let v=0;for(const o of g.get(Math.floor(x/4)*999+Math.floor(z/4))||[])v=Math.max(v,1-Math.hypot(o.x-x,o.z-z)/rad(o));return v;};};
 const litter=near([...L.BAMBOO.map(b=>({...b,r:1.6})),...L.TREES.map(t=>({...t,r:(t.k==='erable'?2.6:t.k==='cerisier'?3.6:2)*t.s}))],o=>o.r),
  contact=near([...L.TREES.map(t=>({...t,r:.95*t.s})),...L.ROCKS.map(o=>({...o,r:o.s*1.0+.12})),...L.SHRUBS.map(o=>({...o,r:o.s*.72})),...L.LANTERNS.map(o=>({...o,r:.75})),...L.BAMBOO.map(o=>({...o,r:.25}))],o=>o.r);
 const c=x=>Math.max(0,Math.min(255,Math.round(x*255)));
 for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=cx+((i+.5)/M-.5)*S,z=cz+((j+.5)/M-.5)*S,k=(j*M+i)*4;px[k]=c(.5-L.pathSDF(x,z)/4);px[k+1]=c(litter(x,z));px[k+2]=c(.5+L.pondSDF(x,z)/12);px[k+3]=c(1-.999*L.smooth(0,.75,contact(x,z)));}
 // Two opaque files: canvas decoding would otherwise premultiply the masks.
 const rgb=Buffer.alloc(M*M*3),a=Buffer.alloc(M*M);for(let i=0;i<M*M;i++){rgb[i*3]=px[i*4];rgb[i*3+1]=px[i*4+1];rgb[i*3+2]=px[i*4+2];a[i]=px[i*4+3];}
 await sharp(rgb,{raw:{width:M,height:M,channels:3}}).png({compressionLevel:9}).toFile(`${OUT}/tex/masques.png`);await sharp(a,{raw:{width:M,height:M,channels:1}}).png({compressionLevel:9}).toFile(`${OUT}/tex/contact.png`);
}
// Sky: upper hemisphere, c/(1+c) then gamma 2 so that 8 bits keep the highlights.
if(run('sky')){
 const {decodeHDR}=await import('../src/beachAssets.js');const b=fs.readFileSync(`${SRC}/hdri/kloppenheim_4k.hdr`),a=decodeHDR(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
 const H=Math.round(a.height*.53),o=Buffer.alloc(a.width*H*3);for(let i=0;i<a.width*H;i++){const s=2**(a.pixels[i*4+3]-136);for(let k=0;k<3;k++){const v=a.pixels[i*4+k]*s;o[i*3+k]=Math.round(255*Math.sqrt(v/(1+v)));}}
 await sharp(o,{raw:{width:a.width,height:H,channels:3}}).webp({quality:88,smartSubsample:true,effort:5}).toFile(`${OUT}/tex/ciel.webp`);
}
const size=d=>fs.readdirSync(d).reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0);
console.log('models',(size(OUT+'/models')/1e6).toFixed(2),'MB, textures',(size(OUT+'/tex')/1e6).toFixed(2),'MB');
if(run('beach')){const O=root+'/site/public/beach';fs.mkdirSync(O,{recursive:true});await Promise.all([['aerial_beach_01','sable',1024],['dark_rock','roche',1024],['pine_bark','ecorce',512]].map(([s,n,size])=>sharp(`${SRC}/tex/${s}/diff.jpg`).resize(size,size).webp({quality:82,effort:5}).toFile(`${O}/${n}.webp`)));}
// Smaller sets for the Moyen (1024) and Faible (512) profiles, always rebuilt from the full one.
if(run('sizes')||only.some(n=>['textures','terrain'].includes(n)))for(const size of [1024,512]){fs.mkdirSync(`${OUT}/tex/${size}`,{recursive:true});await Promise.all(fs.readdirSync(OUT+'/tex').filter(f=>/\.(webp|png)$/.test(f)&&!f.startsWith('ciel')).map(async f=>{const from=`${OUT}/tex/${f}`;if((await sharp(from).metadata()).width<=size)return fs.copyFileSync(from,`${OUT}/tex/${size}/${f}`);const s=sharp(from).resize(size,size,{kernel:'lanczos3'});return (f.endsWith('png')?s.png({compressionLevel:9}):s.webp({quality:f.includes('_n')?74:82,alphaQuality:f.includes('_n')?62:95,smartSubsample:true,effort:5})).toFile(`${OUT}/tex/${size}/${f}`);}));}
