// Downloads and prepares the garden files. Everything comes from public/garden (see tools/garden_assets.mjs).
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const BASE='garden/';
const MODELS=['bambou','buisson','cedre','cerisier','erable','feuillu','pin','fern_02','rock_moss_set_01','rock_moss_set_02','eau','galerie','lanternes','pavillon','pierres','pont','porte','terrasse','torii','zen'];
const TEXTURES=['mousse','herbe','gravier','galets','terre','ecorce_sakura','ecorce_erable','ecorce_pin','bois','bois_clair','pierre','granit','enduit','moellon','tatami','roche1','roche2','fougere','feuille_sakura','feuille_erable','feuille_pin','feuille_bambou','feuille_feuillu'];
async function get(url,tries=3){for(let i=1;;i++){try{const r=await fetch(url);if(!r.ok)throw Error(`${url} : ${r.status}`);return r;}catch(e){if(i>=tries)throw e;await new Promise(f=>setTimeout(f,400*i));}}}
// sizeCap (2048, 1024 or 512) keeps memory and download low on modest devices. The sizes are made beforehand: Firefox drops the alpha channel when createImageBitmap resizes.
export async function loadAssets({sizeCap=2048,anisotropy=8,onProgress=()=>{}}={}){
 const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models={},tex={};let done=0;
 const files=[...TEXTURES.flatMap(n=>n==='granit'?[n+'_c']:[n+'_c',n+'_n']),'masques','contact','ciel'],total=files.length+MODELS.length+1;
 const tick=()=>onProgress(++done/total);
 const texture=async name=>{
  const file=name==='masques'||name==='contact'?name+'.png':name+'.webp',blob=await(await get(BASE+(sizeCap<2048&&name!=='ciel'?`tex/${sizeCap}/`:'tex/')+file)).blob();
  const image=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const t=new THREE.Texture(image);t.flipY=false;t.name=name;t.anisotropy=anisotropy;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(name.endsWith('_c'))t.colorSpace=THREE.SRGBColorSpace;
  if(name==='masques'||name==='contact')t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
  if(name==='ciel'){t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}
  t.onUpdate=()=>{image.close();t.onUpdate=null;};t.needsUpdate=true;tex[name]=t;tick();
 };
 const model=async name=>{const buffer=await(await get(BASE+'models/'+name+'.glb')).arrayBuffer(),g=await gltf.parseAsync(buffer,'');g.scene.updateMatrixWorld(true);const parts=[];
  g.scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry;geometry.applyMatrix4(o.matrixWorld);let n=o;while(n&&!n.name)n=n.parent;
   const c=geometry.getAttribute('color'),count=geometry.getAttribute('position').count,data=new Uint8Array(count*4).fill(255);
   if(c)for(let i=0;i<count;i++){data[i*4]=c.getX(i)*255;data[i*4+1]=c.getY(i)*255;data[i*4+2]=c.getZ(i)*255;}
   geometry.deleteAttribute('color');geometry.setAttribute('aData',new THREE.BufferAttribute(data,4,true));
   // Meshes of a multi-material node are named node_1, node_2… by the loader: the parent holds the real name.
   const owner=o.parent&&o.parent!==g.scene&&o.parent.name&&!o.parent.isScene?o.parent.name:o.name;parts.push({name:owner,material:o.material.name,geometry});});
  models[name]=parts;tick();};
 const terrain=async()=>{const b=await(await get(BASE+'terrain.bin')).arrayBuffer(),raw=new Uint16Array(b),h=new Float32Array(raw.length);for(let i=0;i<h.length;i++)h[i]=-3+raw[i]/65535*35;models.heights=h;tick();};
 const queue=[terrain,...MODELS.map(n=>()=>model(n)),...files.map(n=>()=>texture(n))];
 await Promise.all(Array.from({length:6},async()=>{while(queue.length)await queue.shift()();}));
 tex.granit_n=tex.pierre_n;
 return {models,tex};
}
