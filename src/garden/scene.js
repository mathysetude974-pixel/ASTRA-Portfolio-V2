// Builds the garden: ground, architecture, plants, stones, koi, petals and grass.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {uniforms,SUN} from './chunks.js';
import {createMaterials,terrainMaterial,skyMaterial} from './materials.js';
import * as L from './layout.js';
const N=385,SIZE=128,CX=3,CZ=8;
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
const matrix=(x,y,z,yaw=0,s=1,tilt=0,sy=s)=>new THREE.Matrix4().compose(P.set(x,y,z),Q.setFromEuler(E.set(tilt,-yaw,0,'YXZ')),S.set(s,sy,s));
const white=g=>{g.setAttribute('aData',new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count*4).fill(255),4,true));return g;};

// Instances of one plant or stone, sorted every frame into near, far and hidden.
class Herd{
 constructor(near,far,items,switchAt,maxAt=1e9){this.items=items;this.switchAt=switchAt;this.maxAt=maxAt;this.scale=1;
  const build=parts=>{if(!parts)return null;const attr=new THREE.InstancedBufferAttribute(new Float32Array(items.length*16),16).setUsage(THREE.DynamicDrawUsage);
   return {attr,meshes:parts.map(({geometry,material,shadow=true})=>{const m=new THREE.InstancedMesh(geometry,material,items.length);m.instanceMatrix=attr;m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true;m.count=0;return m;})};};
  this.near=build(near);this.far=build(far);this.sets=[this.near,this.far].filter(Boolean);}
 get meshes(){return this.sets.flatMap(s=>s.meshes);}
 all(low){if(low&&this.far){this.items.forEach((o,i)=>o.matrix.toArray(this.far.attr.array,i*16));this.far.attr.clearUpdateRanges();this.far.attr.needsUpdate=true;this.far.meshes.forEach(m=>{m.count=this.items.length;m.visible=true;});this.near.meshes.forEach(m=>m.visible=false);return;}
  this.near.attr.clearUpdateRanges();this.near.meshes.forEach(m=>m.visible=true);this.items.forEach((o,i)=>o.matrix.toArray(this.near.attr.array,i*16));this.near.attr.needsUpdate=true;this.near.meshes.forEach(m=>m.count=this.items.length);this.far?.meshes.forEach(m=>m.count=0);}
 sort(x,z,fx,fz,cos){let a=0,b=0;const near2=(this.switchAt*this.scale)**2,max2=(this.maxAt*this.scale)**2;
  for(const o of this.items){const dx=o.x-x,dz=o.z-z,d2=dx*dx+dz*dz;if(d2>max2)continue;
   if(d2>o.radius*o.radius){const f=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);if(f*cos.s-side*cos.c<-o.radius)continue;if(f<-o.radius)continue;}
   if(!this.far||d2<near2)o.matrix.toArray(this.near.attr.array,a++*16);else o.matrix.toArray(this.far.attr.array,b++*16);}
  for(const [set,n] of [[this.near,a],[this.far,b]])if(set){set.attr.clearUpdateRanges();set.attr.addUpdateRange(0,n*16);set.attr.needsUpdate=true;for(const m of set.meshes){m.count=n;m.visible=n>0;}}}
}

// `breathe` gives the hand back to the page between two parts: the opening keeps playing while the garden is built.
export async function buildScene({models,tex},profile,breathe=()=>{}){
 const scene=new THREE.Scene(),material=createMaterials(tex),herds=[],anim={};scene.fog=new THREE.Fog(0,1,2);
 const get=(file,name)=>models[file].filter(p=>p.name===name);
 // Plant exports carry the material in the object name: species, variant, optional lod, material.
 const plant=(file,key,lod)=>models[file].filter(p=>p.name.startsWith(key+(lod?'_lod_':'_'))&&(lod||!p.name.includes('_lod_'))).map(p=>({geometry:p.geometry,material:material(p.name.slice(key.length+(lod?5:1)))}));
 const herd=(...a)=>{const h=new Herd(...a);herds.push(h);scene.add(...h.meshes);return h;};

 // ---- ground: fine grid inside, coarse skirt to the horizon
 const step=profile.terrainStep,n=(N-1)/step+1,geo=new THREE.PlaneGeometry(SIZE,SIZE,n-1,n-1).rotateX(-Math.PI/2),pos=geo.getAttribute('position');
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)pos.setY(j*n+i,models.heights[j*step*N+i*step]);geo.translate(CX,0,CZ);geo.computeVertexNormals();
 const ground=new THREE.Mesh(white(geo),terrainMaterial(tex,{detail:profile.detail}));ground.receiveShadow=true;ground.castShadow=false;scene.add(ground);
 await breathe();
 {const g=new THREE.BufferGeometry(),v=[],idx=[],R=72,K=20;for(let k=0;k<K;k++)for(let i=0;i<R;i++){const a=i/R*Math.PI*2,q=SIZE/2/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),r=q*.985+(k/K)**2.2*620,x=CX+Math.cos(a)*r,z=CZ+Math.sin(a)*r;
   v.push(x,(k?L.heightAt(x,z)-30*L.smooth(.18,.6,k/K):L.heightAt(x,z)-.4),z);}
  for(let k=0;k<K-1;k++)for(let i=0;i<R;i++){const a=k*R+i,b=k*R+(i+1)%R;idx.push(a,b,a+R,b,b+R,a+R);}g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();scene.add(new THREE.Mesh(white(g),ground.material));}

 await breathe();
 // ---- architecture: every fixed piece merged by material
 const batches=new Map(),place=(parts,m)=>{for(const p of parts){const g=p.geometry.clone().applyMatrix4(m);for(const k of Object.keys(g.attributes))if(!['position','normal','uv','aData'].includes(k))g.deleteAttribute(k);(batches.get(p.material)||batches.set(p.material,[]).get(p.material)).push(g);}};
 const structure=(file,name,b,y=0)=>place(get(file,name),matrix(b.x,y,b.z,b.yaw||0));
 structure('pavillon','pavillon',L.PAVILION);structure('pont','pont',L.BRIDGE);structure('terrasse','terrasse',L.DECK);await breathe();structure('galerie','galerie',L.GALLERY,.06);structure('porte','porte_lune',L.GATE,L.heightAt(L.GATE.x,L.GATE.z)-.06);structure('torii','torii',L.TORII);structure('zen','zen_bordure',L.ZEN,.02);
 place(get('pierres','banc'),matrix(20.3,L.heightAt(20.3,1.0),1.0,Math.PI/2));place(get('pierres','banc'),matrix(-9.4,L.heightAt(-9.4,24.9),24.9,.5));
 place(get('pierres','tsukubai'),matrix(-9.2,L.heightAt(-9.2,-10.9)-.02,-10.9,-.6));
 const shishi=[13.0,3.9];place(get('pierres','shishi_base'),matrix(shishi[0],L.heightAt(...shishi),shishi[1],2.6));
 {const pivot=new THREE.Group();pivot.position.set(shishi[0],L.heightAt(...shishi)+.46,shishi[1]);pivot.rotation.y=-2.6;const arm=new THREE.Group();for(const p of get('pierres','shishi_bras')){const m=new THREE.Mesh(p.geometry,material(p.material));m.castShadow=false;arm.add(m);}pivot.add(arm);scene.add(pivot);anim.shishi=arm;anim.shishiAt=[...shishi];}
 await breathe();
 for(const l of L.LANTERNS)place(get('lanternes',l.k),matrix(l.x,L.heightAt(l.x,l.z)-.03,l.z,l.yaw,l.s||1));
 await breathe();
 for(const [x,z,yaw,k] of L.FENCES)for(let i=0;i<k;i++)place(get('pierres','cloture'),matrix(x+Math.cos(yaw)*1.8*i,L.heightAt(x+Math.cos(yaw)*1.8*i,z+Math.sin(yaw)*1.8*i),z+Math.sin(yaw)*1.8*i,yaw));
 for(const s of L.SIGNS)place(get('pierres','stele'),matrix(s.x,L.heightAt(s.x,s.z),s.z,s.yaw));
 await breathe();for(const [name,list] of batches){await breathe();const m=new THREE.Mesh(mergeGeometries(list),material(name));m.castShadow=name!=='lueur';m.receiveShadow=true;m.name=name;m.frustumCulled=false;scene.add(m);list.forEach(g=>g.dispose());}

 await breathe();
 // ---- plants
 const lodBias=profile.lod;const items=(list,y,radius,tilt=0)=>list.map(t=>({x:t.x,z:t.z,radius:radius*(t.s||1),matrix:matrix(t.x,L.heightAt(t.x,t.z)+y,t.z,t.yaw??(t.x*7.3+t.z*3.1)%6.283,t.s||1,tilt)}));
 for(const [k,variants,sw,radius] of [['cerisier',3,42,6],['erable',2,36,5],['pin',2,40,5]])for(let v=0;v<variants;v++)herd(plant(k,k+v),plant(k,k+v,1),items(L.TREES.filter(t=>t.k===k&&t.v===v),-.12,radius),sw*lodBias);
 for(let v=0;v<3;v++)herd(plant('bambou','bambou'+v),plant('bambou','bambou'+v,1),items(L.BAMBOO.filter(b=>b.v===v),-.05,4),13*lodBias);
 await breathe();
 for(let v=0;v<2;v++)herd(plant('buisson','buisson'+v),plant('buisson','buisson'+v,1),items(L.SHRUBS.filter(b=>b.v===v).map(b=>({...b,s:b.s})),-.05,1.4),17*lodBias);
 await breathe();
 // wooded hills: borrowed scenery
 {const r=L.rng(91),wood={cedre0:[],cedre1:[],feuillu0:[],feuillu1:[]};let tries=0,total=0;while(total<profile.hillTrees&&tries++<9000){const a=r()*6.283,d=r()**1.15*38,c=Math.cos(a),s=Math.sin(a),k=1.09/Math.pow(c**4+s**4,.25),x=3+36*c*k+c*d,z=11+43*s*k+s*d;if(Math.hypot(x-L.GATE.x,z-L.GATE.z)<6.5||z>58&&Math.abs(x)<7)continue;const key=(r()<.62?'cedre':'feuillu')+(r()<.5?0:1);if(wood[key].some(o=>Math.hypot(o.x-x,o.z-z)<2.6))continue;wood[key].push({x,z,s:.8+r()*.65,yaw:r()*6.28});total++;}
  for(let v=0;v<2;v++){const l=[];for(let i=0;i<profile.hillTrees*1.1;i++){const a=r()*6.283,d=r()*22,c=Math.cos(a),s=Math.sin(a),k=1.07/Math.pow(c**4+s**4,.25),x=3+36*c*k+c*d,z=11+43*s*k+s*d;if(Math.hypot(x-L.GATE.x,z-L.GATE.z)<5||z>52&&Math.abs(x)<5)continue;l.push({x,z,s:1.3+r()*1.7,yaw:r()*6.28});}herd(plant('buisson','buisson'+v,1),null,items(l,-.15,2.4),1e3);}
  for(const [key,list] of Object.entries(wood))if(list.length){const sp=key.slice(0,-1);const h=herd(plant(sp,key),plant(sp,key,1),items(list,-.2,7),20*lodBias);h.hills=true;}}
 await breathe();
 // ferns
 {const r=L.rng(12),list=[];for(let i=0;i<4000&&list.length<profile.ferns;i++){const x=-32+r()*66,z=-30+r()*80,p=L.pathSDF(x,z);if(p<.35||p>4||L.pondSDF(x,z)<.5||!L.canStand(x,z)||L.boxSDF(L.ZEN,x,z)<.5)continue;const shade=L.BAMBOO.some(b=>Math.hypot(b.x-x,b.z-z)<1.5)||L.ROCKS.some(b=>Math.hypot(b.x-x,b.z-z)<b.s*.8+.5)||L.TREES.some(b=>Math.hypot(b.x-x,b.z-z)<1.6);if(!shade)continue;list.push({x,z,s:.8+r()*.8,yaw:r()*6.28,v:Math.floor(r()*4)});}
  ['fern_02_a','fern_02_b','fern_02_c','fern_02_d'].forEach((name,v)=>{const l=list.filter(o=>o.v===v);if(l.length)herd(get('fern_02',name).map(p=>({geometry:p.geometry,material:material('fougere'),shadow:false})),null,items(l,-.02,.7),1e3,24*lodBias);});}
 await breathe();
 // stones
 {const all=[...models.rock_moss_set_01.map(p=>({...p,m:'roche1'})),...models.rock_moss_set_02.map(p=>({...p,m:'roche2'}))];
  all.forEach((p,v)=>{p.geometry.computeBoundingBox();const b=p.geometry.boundingBox,w=Math.max(b.max.x-b.min.x,b.max.z-b.min.z),list=L.ROCKS.filter(o=>o.v%all.length===v).map(o=>({x:o.x,z:o.z,radius:o.s,matrix:matrix(o.x,L.heightAt(o.x,o.z)-o.s*(o.shore?.10:.12),o.z,o.yaw,o.s*1.35/w,0,o.s*1.35/w*(o.zen?1.55:1.15))}));if(list.length)herd([{geometry:p.geometry,material:material(p.m)}],null,list,1e3);});}
 for(let v=0;v<4;v++){const l=L.STEPS.filter((_,i)=>i%4===v);herd(get('pierres','pas'+v).map(p=>({geometry:p.geometry,material:material(p.material)})),null,l.map(o=>({x:o.x,z:o.z,radius:.7,matrix:matrix(o.x,L.heightAt(o.x,o.z)-.005,o.z,o.yaw)})),1e3,50);}

 await breathe();
 // ---- pond life
 {const r=L.rng(77),pads=[[],[]],flowers=[];for(const [x,z,rad,k] of [[-1,-3.4,2.3,26],[-13.2,5.6,1.7,18],[10,4.4,1.7,16],[13.6,-10.2,1.6,16],[3.6,6.4,1.3,9]])for(let i=0;i<k*4;i++){const a=r()*6.28,d=Math.sqrt(r())*rad,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,s=.8+r()*.9;if(L.pondSDF(px,pz)>-.45||pads.flat().some(o=>Math.hypot(o.x-px,o.z-pz)<(o.s+s)*.19))continue;(pads[r()<.6?0:1]).push({x:px,z:pz,s,yaw:r()*6.28});if(r()<.13)flowers.push({x:px+.16,z:pz+.05,s:.9+r()*.5,yaw:r()*6});}
  const float=(parts,l,y)=>herd(parts.map(p=>({geometry:p.geometry,material:material(p.material),shadow:false})),null,l.map(o=>({x:o.x,z:o.z,radius:.5,matrix:matrix(o.x,L.WATER+y,o.z,o.yaw,o.s)})),1e3);
  float(get('eau','nenuphar0'),pads[0],.012);float(get('eau','nenuphar1'),pads[1],.012);float(get('eau','lotus'),flowers,.0);}
 anim.koi=koi(scene,get('eau','koi'),material,profile.koi);
 anim.petals=petals(scene,material('feuille_sakura').map,profile.petals);
 await breathe();
 if(profile.grass)anim.grass=grass(scene,models.heights,tex,profile.grass);

 await breathe();
 // ---- light: one low sun, sky for everything else
 const sky=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),skyMaterial(tex,.6123));sky.frustumCulled=false;sky.renderOrder=3;scene.add(sky);
 const sun=new THREE.DirectionalLight(new THREE.Color(1,.74,.46),5.6);sun.position.set(CX+SUN[0]*90,SUN[1]*90,CZ+SUN[2]*90);sun.target.position.set(CX,0,CZ);sun.castShadow=true;
 const c=sun.shadow.camera;c.left=-52;c.right=52;c.top=40;c.bottom=-40;c.near=20;c.far=170;sun.shadow.mapSize.set(profile.shadow,profile.shadow);sun.shadow.radius=2.2;sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
 if(profile.lamps)for(const u of [-2.4,2.4]){const l=new THREE.PointLight(new THREE.Color(1,.52,.22),9,7,1.6);l.position.set(L.PAVILION.x+u,2.35,L.PAVILION.z+1.2);scene.add(l);}
 return {scene,sky,sun,herds,anim,material,ground};
}

// Koi: slow wanderers inside the pond, body bent in the vertex shader.
function koi(scene,parts,material,count){
 const r=L.rng(31),fish=[];while(fish.length<count){const x=-14+r()*32,z=-12+r()*22;if(L.pondSDF(x,z)<-1.4)fish.push({x,z,a:r()*6.28,s:.8+r()*.75,v:.16+r()*.2,phase:r()*6.28,depth:.16+r()*.42,turn:0});}
 const seed=new THREE.InstancedBufferAttribute(new Float32Array(count*2).map((_,i)=>i%2?fish[i>>1].phase:r()),2),inst=new THREE.InstancedBufferAttribute(new Float32Array(count*16),16).setUsage(THREE.DynamicDrawUsage);
 for(const p of parts){const g=p.geometry.clone();g.setAttribute('aSeed',seed);const base=material(p.material),m=base.clone();m.name='carpe_'+p.material;m.defines={STANDARD:'',...(m.defines||{})};m.customProgramCacheKey=()=>m.name;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSeed;varying vec2 vSeed;varying vec3 vBody;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vSeed=aSeed;vBody=position;float k=(.31-position.x)/.75;transformed.z+=sin(uTime*(2.6+aSeed.x*1.4)-k*4.2+aSeed.y)*k*k*.105;`);
   if(p.material==='koi')s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSeed;varying vec3 vBody;').replace('#include <color_fragment>',`
    float top=smoothstep(-.02,.045,vBody.y);float a=vnoise(vBody.xz*vec2(9.,13.)+vSeed.x*70.),b=vnoise(vBody.xz*vec2(15.,17.)+vSeed.x*31.);
    vec3 white_=vec3(.92,.88,.80),red=vec3(.86,.16,.03),black=vec3(.03,.03,.035);vec3 c=mix(white_,red,smoothstep(.46,.52,a)*top);
    if(vSeed.x>.55)c=mix(c,black,smoothstep(.62,.68,b)*top);if(vSeed.x<.22)c=mix(red*vec3(1.05,1.6,1.),vec3(.95,.55,.12),b*.6);c*=.88+.12*sin(vBody.x*160.)*sin(vBody.y*190.);diffuseColor.rgb=c;`);};
  const mesh=new THREE.InstancedMesh(g,m,count);mesh.instanceMatrix=inst;mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);}
 return {fish,update(dt,player,onSplash){fish.forEach((f,i)=>{
   const ahead=L.pondSDF(f.x+Math.cos(f.a)*1.3,f.z+Math.sin(f.a)*1.3);let want=Math.sin(uniforms.uTime.value*.23+f.phase)*.5;
   if(ahead>-1.0){const l=L.pondSDF(f.x+Math.cos(f.a-.7)*1.3,f.z+Math.sin(f.a-.7)*1.3),q=L.pondSDF(f.x+Math.cos(f.a+.7)*1.3,f.z+Math.sin(f.a+.7)*1.3);want=(l<q?-1:1)*1.9;}
   // They come to look at a visitor standing on the bridge or the terrace.
   else if(player){const dx=player.x-f.x,dz=player.z-f.z,d=Math.hypot(dx,dz);if(d<5.5&&d>1.4){let da=Math.atan2(dz,dx)-f.a;da=Math.atan2(Math.sin(da),Math.cos(da));want=da*.6;}}
   f.turn+=(want-f.turn)*Math.min(1,dt*2);f.a+=f.turn*dt;f.x+=Math.cos(f.a)*f.v*dt;f.z+=Math.sin(f.a)*f.v*dt;
   if(onSplash&&Math.random()<dt*.012)onSplash(f.x,f.z);
   const y=L.WATER-f.depth-.05*Math.sin(uniforms.uTime.value*.3+f.phase);M.compose(P.set(f.x,y,f.z),Q.setFromEuler(E.set(0,-f.a,0)),S.setScalar(f.s)).toArray(inst.array,i*16);});inst.needsUpdate=true;}};
}
// Falling petals (animated on the GPU) and petals already on the moss and the water.
function petals(scene,map,count){
 const shape=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.011, .0075,.0022,.001, 0,0,.012, -.0075,.0022,.001],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(8),2));g.setIndex([0,1,2,0,2,3]);return white(g);};
 const trees=L.TREES.filter(t=>t.k==='cerisier'),r=L.rng(8);
 const mat=(name,extra)=>{const m=new THREE.MeshStandardMaterial({name,color:new THREE.Color(.93,.66,.72),roughness:.6,side:THREE.DoubleSide,fog:true,defines:{STANDARD:'',LEAF:'',LEAF_TINT:'vec3(1.1,.85,.9)',...extra.defines}});m.customProgramCacheKey=()=>name;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);extra.edit?.(s);};return m;};
 if(count){const g=new THREE.InstancedBufferGeometry().copy(shape());const a=new Float32Array(count*4);for(let i=0;i<count;i++){const t=trees[Math.floor(r()*trees.length)],q=r()*6.28,d=Math.sqrt(r())*7;a.set([t.x+Math.cos(q)*d,t.z+Math.sin(q)*d,r(),r()],i*4);}g.setAttribute('aFall',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=count;
  const m=new THREE.Mesh(g,mat('petale_vol',{edit(s){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aFall;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   float life=fract(uTime*(.052+.03*aFall.w)+aFall.z);float spin=uTime*(1.3+aFall.w*2.2)+aFall.z*40.;mat2 r1=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));mat2 r2=mat2(cos(spin*.7),-sin(spin*.7),sin(spin*.7),cos(spin*.7));
   objectNormal.yz=r1*objectNormal.yz;objectNormal.xz=r2*objectNormal.xz;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed*=1.7;transformed.yz=r1*transformed.yz;transformed.xz=r2*transformed.xz;
   float fall=life*5.4;transformed+=vec3(aFall.x+.83*fall*(.5+.6*aFall.w)*uWind+.35*sin(uTime*1.3+aFall.z*30.),4.9-fall+.10*sin(uTime*2.1+aFall.w*20.),aFall.y+.55*fall*(.5+.6*aFall.w)*uWind+.35*cos(uTime*1.1+aFall.w*30.));
   transformed.y=max(transformed.y,-.34);`);}}));m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=6;scene.add(m);}
 const still=Math.round(count*11),list=[];for(let i=0;i<still*3&&list.length<still;i++){const t=trees[Math.floor(r()*trees.length)],q=r()*6.28,d=r()**.7*6.5*t.s,x=t.x+Math.cos(q)*d+.9,z=t.z+Math.sin(q)*d+.6,s=L.pondSDF(x,z);if(s<.35&&s>-.1)continue;if(s<0&&r()<.45)continue;const deck=L.boxSDF(L.DECK,x,z)<0,y=deck?.226:s<0?L.WATER+.008:L.heightAt(x,z)+.012;list.push([x,y,z,r()*6.28,1.4+r()*1.2,(r()-.5)*.6]);}
 const m=new THREE.InstancedMesh(shape(),mat('petale_sol',{}),Math.max(1,list.length));list.forEach(([x,y,z,yaw,s,t],i)=>m.setMatrixAt(i,matrix(x,y,z,yaw,s,y<L.WATER+.1?0:t)));m.count=list.length;m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=6;scene.add(m);return {};
}
// Short grass that follows the visitor: the tufts wrap around the camera, the shader reads relief and masks.
function grass(scene,heights,tex,{count,range}){
 const half=new Uint16Array(N*N);for(let i=0;i<half.length;i++)half[i]=THREE.DataUtils.toHalfFloat(heights[i]);const h=new THREE.DataTexture(half,N,N,THREE.RedFormat,THREE.HalfFloatType);h.minFilter=h.magFilter=THREE.LinearFilter;h.needsUpdate=true;
 const r=L.rng(3),g=new THREE.InstancedBufferGeometry(),pos=[],nor=[],idx=[];for(let b=0;b<6;b++){const a=r()*6.28,x=(r()-.5)*.13,z=(r()-.5)*.13,w=.0042+r()*.003,H=.6+r()*.5,bx=Math.cos(a+1.2)*.035*(1+r()),bz=Math.sin(a+1.2)*.035*(1+r()),i=pos.length/3;
  for(const [t,k] of [[0,1],[.45,.8]])for(const s of[-1,1]){pos.push(x+Math.cos(a)*w*s*k+bx*t*t,t*H,z+Math.sin(a)*w*s*k+bz*t*t);nor.push(0,1,0);}pos.push(x+bx,H,z+bz);nor.push(0,1,0);idx.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4);}
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);white(g);
 const o=new Float32Array(count*3);for(let i=0;i<count;i++){o[i*3]=r()*range*2;o[i*3+1]=r()*range*2;o[i*3+2]=r();}g.setAttribute('aOff',new THREE.InstancedBufferAttribute(o,3));g.instanceCount=count;
 const m=new THREE.MeshStandardMaterial({name:'herbe_brins',roughness:.75,side:THREE.DoubleSide,fog:true,defines:{STANDARD:'',LEAF:'',LEAF_TINT:'vec3(1.5,1.7,.5)'}}),u={tHeight:{value:h},tMask:{value:tex.masques},uCenter:{value:new THREE.Vector2()}};
 m.customProgramCacheKey=()=>'herbe';m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec3 aOff;uniform sampler2D tHeight,tMask;uniform vec2 uCenter;varying vec2 vTuft;`).replace('#include <begin_vertex>',`
   vec2 gp=mod(aOff.xy-uCenter,${(range*2).toFixed(1)})-${range.toFixed(1)}+uCenter;vec2 uv0=(gp-vec2(3.,8.))/128.+.5;vec3 mk=texture2D(tMask,uv0).rgb;float hh=texture2D(tHeight,uv0*${((N-1)/N).toFixed(6)}+${(.5/N).toFixed(6)}).r;
   float path=(.5-mk.r)*4.,pond=(mk.b-.5)*12.;float patchy=vnoise(gp*.55+4.);
   float keep=smoothstep(.02,.22,path+(aOff.z-.5)*.3)*smoothstep(.45,.75,pond)*(1.-smoothstep(.45,.8,mk.g+aOff.z*.3))*step(.30,patchy+aOff.z*.35);
   vec2 zb=abs(gp-vec2(${L.ZEN.x.toFixed(2)},${L.ZEN.z.toFixed(2)}))-vec2(${(L.ZEN.w/2+.25).toFixed(2)},${(L.ZEN.d/2+.25).toFixed(2)});keep*=step(0.,max(zb.x,zb.y));
   vec2 pb=abs(gp-vec2(${L.PAVILION.x.toFixed(2)},${L.PAVILION.z.toFixed(2)}))-vec2(4.4,3.4);keep*=step(0.,max(pb.x,pb.y));
   float dist=length(gp-uCenter);keep*=1.-smoothstep(${(range*.62).toFixed(1)},${(range*.98).toFixed(1)},dist);
   float tall=(.030+.050*patchy*patchy+.022*aOff.z)*keep;float ca=cos(aOff.z*40.),sa=sin(aOff.z*40.);vec3 q=position;q.xz=mat2(ca,-sa,sa,ca)*q.xz;
   float bend=(sin(uTime*1.7+gp.x*.9+gp.y*.6)*.5+sin(uTime*3.3+gp.x*2.3)*.2+.4)*uWind;q.xz+=vec2(.83,.55)*bend*.10*q.y*q.y;
   vec2 away=gp-uPlayerXZ;float near=1.-smoothstep(.12,.5,length(away));q.xz+=away*near*q.y*.9;q.y*=1.-.6*near;
   vec3 transformed=vec3(gp.x+q.x*(.6+keep*.7),hh-.006+q.y*tall,gp.y+q.z*(.6+keep*.7));if(keep<.05)transformed=vec3(0.,-90.,0.);vTuft=vec2(q.y,patchy);`).replace('uniform vec2 uCenter;','uniform vec2 uCenter;uniform vec2 uPlayerXZ;');
  s.uniforms.uPlayerXZ=u.uCenter;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTuft;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(.105,.165,.035),mix(vec3(.20,.31,.065),vec3(.30,.35,.10),vTuft.y),clamp(vTuft.x,0.,1.));').replace('#include <aomap_fragment>','{float ao=.68+.32*clamp(vTuft.x,0.,1.);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=ao;reflectedLight.indirectSpecular*=.25*ao;reflectedLight.directSpecular*=.5*ao;}');};
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.layers.set(1);scene.add(mesh);return {mesh,center:u.uCenter.value};
}
