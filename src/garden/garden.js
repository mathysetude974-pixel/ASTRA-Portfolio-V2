// Facade of the garden: loading, camera, frame. Shares its WebGL context with the cosmos and the beach.
import * as THREE from 'three';
import {loadAssets} from './assets.js';
import {buildScene} from './scene.js';
import {createWater} from './water.js';
import {createPost} from './post.js';
import {createSigns} from './signs.js';
import {createPassage} from './passage.js';
import {uniforms} from './chunks.js';
export const FOCAL=1.8,NEAR=.12,FAR=900;
// beach: textures of the beach, shown through the moon gate. quiet: false while the page must not lose a single frame.
export async function loadGarden(canvas,gl,profile,onProgress=()=>{},beach=null,quiet=()=>true){
 const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true});renderer.autoClear=false;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
 const assets=await loadAssets({sizeCap:profile.texture,anisotropy:Math.min(profile.anisotropy,renderer.capabilities.getMaxAnisotropy()),onProgress:p=>onProgress(p*.92)});renderer.resetState();
 const breathe=async()=>{do await new Promise(r=>document.hidden?setTimeout(r):requestAnimationFrame(()=>setTimeout(r)));while(!quiet());};await breathe();
 const built=await buildScene(assets,profile,breathe),{scene,herds,anim,sun,sky}=built,water=createWater(assets.tex);scene.add(water.mesh);if(typeof document!=='undefined'&&document.querySelector('#projects'))scene.add(await createSigns(Math.min(8,profile.anisotropy)));renderer.resetState();
 const wrap=t=>new THREE.ExternalTexture(t),gate=beach&&createPassage({tSable:{value:wrap(beach.sable)},tRoche:{value:wrap(beach.roche)},tEcorce:{value:wrap(beach.ecorce)},tBruit:{value:wrap(beach.bruit)},uDetail:{value:0},uZero:{value:0}});if(gate)scene.add(gate);
 let post=createPost(renderer,profile);const camera=new THREE.PerspectiveCamera(58,1,NEAR,FAR);camera.matrixAutoUpdate=false;camera.layers.enable(1);
 // Sky light: the dome itself, prefiltered once.
 {await breathe();renderer.resetState();const pm=new THREE.PMREMGenerator(renderer),env=new THREE.Scene(),dome=sky.clone();sky.material.uniforms.uEnv.value=1;env.add(dome);await renderer.compileAsync(env,camera);await breathe();renderer.resetState();const rt=pm.fromScene(env,0,.1,50);scene.environment=rt.texture;scene.environmentIntensity=1.0;sky.material.uniforms.uEnv.value=0;pm.dispose();}
 herds.forEach(h=>h.all());renderer.shadowMap.needsUpdate=true;
 const setCamera=(c,w,h)=>{camera.aspect=w/h;camera.projectionMatrix.set(FOCAL*h/w,0,0,0,0,FOCAL,0,0,0,0,-(FAR+NEAR)/(FAR-NEAR),-2*FAR*NEAR/(FAR-NEAR),0,0,-1,0);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();const {right:r,up:u,forward:f,eye:e}=c;camera.matrixWorld.set(r[0],u[0],-f[0],e[0],r[1],u[1],-f[1],e[1],r[2],u[2],-f[2],e[2],0,0,0,1);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();camera.position.set(...e);};
 camera.matrixWorldAutoUpdate=false;
 let frame=0,last=0,lastSort=null;
 const api={gate,renderer,scene,anim,water,camera,built,profile,ready:false,postAO:v=>post.final.uniforms.uAO.value=v,
  // Compiles every program and uploads every texture before the first visible frame.
  async warm(){renderer.resetState();setCamera({eye:[0,1.6,49.5],right:[1,0,0],up:[0,1,0],forward:[0,0,-1]},16,9);// Object by object, texture by texture: no visible stall.
   const parts=[];scene.traverse(o=>{if(o.isMesh&&!parts.some(q=>q.material===o.material&&q.isInstancedMesh===o.isInstancedMesh))parts.push(o);});for(const o of parts){renderer.resetState();renderer.compile(o,camera,scene);await breathe();}
   renderer.resetState();await renderer.compileAsync(scene,camera);for(const t of Object.values(assets.tex))if(t.image&&t.version){renderer.resetState();renderer.initTexture(t);renderer.resetState();await breathe();}
   renderer.resetState();renderer.resetState();onProgress(1);api.ready=true;},
  render(w,h,cam,t,{fade=0,fadeColor=null,player=null,external=false}={}){
   const dt=Math.min(.1,Math.max(0,t-last));last=t;uniforms.uTime.value=t;renderer.resetState();renderer.info.reset();
   renderer.setViewport(0,0,w,h);setCamera(cam,w,h);
   const f=cam.forward,l=Math.hypot(f[0],f[2]),high=cam.eye[1]>12||l<.35,half=Math.atan(w/h/FOCAL)+.06,cos={c:Math.cos(half),s:Math.sin(half)};
   if(renderer.shadowMap.needsUpdate)herds.forEach(x=>x.all());else for(const x of herds)high?x.all(true):x.sort(cam.eye[0],cam.eye[2],f[0]/l,f[2]/l,cos);
   anim.koi.update(dt,player,(x,z)=>water.drop(x,z,.05));if(anim.grass){anim.grass.center.set(cam.eye[0],cam.eye[2]);anim.grass.mesh.visible=!high;}
   if(anim.shishi){const c=(t*.125)%1;anim.shishi.rotation.x=c<.80?-.20:c<.86?-.20+.62*((c-.80)/.06):.42-.62*Math.min(1,(c-.86)/.05);}
   post.resize(w,h);
   const near=cam.eye[1]<14&&Math.hypot(cam.eye[0]-3,cam.eye[2]+1)<46;water.material.uniforms.uFlat.value=profile.reflection&&near?0:1;
   if(profile.reflection&&near&&(frame%profile.reflectEvery===0||frame<2)){const s=profile.reflection;water.render(renderer,scene,camera,Math.round(w*s),Math.round(h*s));}
   renderer.setRenderTarget(post.main);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);
   post.final.uniforms.uFade.value=fade;if(fadeColor)post.final.uniforms.uFadeColor.value.set(...fadeColor);
   post.render(camera,sun);if(!external)renderer.setRenderTarget(null);renderer.resetState();frame++;},
  dispose(){renderer.resetState();scene.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[]))m.dispose();});for(const t of Object.values(assets.tex))t.dispose();scene.environment?.dispose();water.dispose();post.dispose();sun.shadow.map?.dispose();renderer.dispose();}};
 await api.warm();return api;
}
