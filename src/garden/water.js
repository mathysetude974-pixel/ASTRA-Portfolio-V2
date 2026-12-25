// Pond surface: planar reflection, Fresnel transparency over the lit bed, sun glitter and rain-like ripples.
import * as THREE from 'three';
import {uniforms,glsl,mist} from './chunks.js';
import {WATER,rng} from './layout.js';
function rippleTexture(size=256){ // Tileable normals: a sum of waves that all repeat on the tile.
 const r=rng(5),waves=Array.from({length:46},()=>{const a=r()*Math.PI*2,k=2+Math.floor(r()**1.6*22);return [Math.round(Math.cos(a)*k),Math.round(Math.sin(a)*k),r()*6.283,1/(1+k*.55)];});
 const sin=new Float32Array(4096);for(let i=0;i<4096;i++)sin[i]=Math.cos(i/4096*Math.PI*2);const out=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let dx=0,dy=0;for(const [a,b,p,w] of waves){const c=sin[((a*x+b*y)*16+Math.floor(p*652))&4095]*w;dx+=c*a;dy+=c*b;}const i=(y*size+x)*4;out[i]=127.5+dx*2.6;out[i+1]=127.5+dy*2.6;out[i+2]=255;out[i+3]=255;}
 const t=new THREE.DataTexture(out,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
export function createWater(tex){
 const reflection=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:0});
 const drops=Array.from({length:6},()=>new THREE.Vector4(0,0,-99,0));
 const material=new THREE.ShaderMaterial({name:'eau',transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 uniforms:{...uniforms,tReflect:{value:reflection.texture},tRipple:{value:rippleTexture()},tMask:{value:tex.masques},uMatrix:{value:new THREE.Matrix4()},uFlat:{value:0},uDrops:{value:drops}},
 vertexShader:`varying vec3 vWorld;varying vec4 vRef;uniform mat4 uMatrix;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vRef=uMatrix*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`${glsl}${mist}
 varying vec3 vWorld;varying vec4 vRef;uniform sampler2D tReflect,tRipple,tMask;uniform float uFlat;uniform vec4 uDrops[6];
 void main(){
  float pond=(texture2D(tMask,(vWorld.xz-vec2(3.,8.))/128.+.5).b-.5)*12.;if(pond>.45)discard;
  vec3 v=vWorld-cameraPosition;float d=length(v);v/=d;vec2 p=vWorld.xz;
  float calm=.35+.65*vnoise(p*.13+uTime*.03);
  vec2 n=(texture2D(tRipple,p*.085+uTime*vec2(.006,.004)).rg-.5)*.9+(texture2D(tRipple,p*.23-uTime*vec2(.011,.015)).rg-.5)*.6+(texture2D(tRipple,p.yx*.61+uTime*vec2(.02,-.017)).rg-.5)*.28;
  n*=.105*calm;
  for(int i=0;i<6;i++){vec2 q=p-uDrops[i].xy;float age=uTime-uDrops[i].z,r=length(q),w=r-age*.42;n+=q/max(r,.02)*sin(w*24.)*exp(-w*w*26.)*exp(-age*.75)*uDrops[i].w*step(0.,age);}
  vec3 N=normalize(vec3(n.x,1.,n.y));
  vec2 uv=vRef.xy/vRef.w;vec2 off=n*vec2(.55,.9)*clamp(3.2/max(d*.25,1.),.35,1.);
  vec3 R=uFlat>.5?skyMist(reflect(v,N))*1.15:texture2D(tReflect,clamp(uv+off,.002,.998)).rgb;
  float F=.02+.98*pow(1.-clamp(dot(-v,N),0.,1.),5.);F=clamp(F*1.12,0.,.94);
  vec3 H=normalize(SUN-v);float nh=clamp(dot(N,H),0.,1.);vec3 spec=vec3(1.,.72,.45)*pow(nh,900.)*26.*F;
  float a=F*smoothstep(.42,.12,pond);
  // thin bright line where the water meets the stones
  vec3 c=R*a+spec;float m=mistAmount(cameraPosition,v,d);c=mix(c,skyMist(v)*a,m);
  gl_FragColor=vec4(c,a);}`});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(46,36).rotateX(-Math.PI/2),material);mesh.position.set(3,WATER,-1);mesh.renderOrder=5;
 const mirror=new THREE.PerspectiveCamera(),q=new THREE.Vector4(),plane=new THREE.Plane(),clip=new THREE.Vector4(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),flip=new THREE.Matrix4().makeScale(1,-1,1).setPosition(0,2*WATER,0);
 let next=0;
 return {mesh,material,reflection,
  drop(x,z,force=.05){drops[next=(next+1)%6].set(x,z,uniforms.uTime.value,force);},
  // Mirrored view with an oblique near plane, so nothing under the surface is reflected.
  render(renderer,scene,camera,width,height){
   if(reflection.width!==width||reflection.height!==height)reflection.setSize(width,height);
   mirror.matrixAutoUpdate=false;mirror.matrixWorldAutoUpdate=false;mirror.layers.set(0);
   // Reflect the camera; negating its own y axis keeps the winding order.
   mirror.matrixWorld.multiplyMatrices(flip,camera.matrixWorld).multiply(new THREE.Matrix4().makeScale(1,-1,1));mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
   mirror.projectionMatrix.copy(camera.projectionMatrix);
   material.uniforms.uMatrix.value.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
   plane.set(new THREE.Vector3(0,1,0),-WATER+.01).applyMatrix4(mirror.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   const P=mirror.projectionMatrix,e=P.elements;q.x=(Math.sign(clip.x)+e[8])/e[0];q.y=(Math.sign(clip.y)+e[9])/e[5];q.z=-1;q.w=(1+e[10])/e[14];clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
   mirror.projectionMatrixInverse.copy(P).invert();
   mesh.visible=false;renderer.setRenderTarget(reflection);renderer.clear();renderer.render(scene,mirror);mesh.visible=true;renderer.setRenderTarget(null);},
  dispose(){reflection.dispose();material.dispose();}};
}
