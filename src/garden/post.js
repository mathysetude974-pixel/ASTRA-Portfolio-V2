// Image finishing for the garden: contact shading, sun shafts through the leaves, bloom, film curve.
import * as THREE from 'three';
import {SUN,mist,glsl,uniforms} from './chunks.js';
import {filmGLSL} from '../film.js';
const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createPost(renderer,profile){
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad);
 const pass=(fragmentShader,u={},defines={})=>new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms:u,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
 const draw=(m,target)=>{quad.material=m;renderer.setRenderTarget(target);renderer.render(scene,camera);};
 const half={type:THREE.HalfFloatType,depthBuffer:false};
 const main=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:profile.msaa,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
 const small={type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false};
 const ao=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,small)),rays=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,half)),bloom=Array.from({length:5},()=>new THREE.WebGLRenderTarget(4,4,half)),up=Array.from({length:4},()=>new THREE.WebGLRenderTarget(4,4,half));
 const D={tDepth:{value:main.depthTexture},uProj:{value:new THREE.Vector4()},uNF:{value:new THREE.Vector2()},uTexel:{value:new THREE.Vector2()}};
 const depthGLSL='uniform sampler2D tDepth;uniform vec4 uProj;uniform vec2 uNF,uTexel;varying vec2 vUv;float lin(vec2 uv){float z=texture2D(tDepth,uv).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}vec3 at(vec2 uv){float z=lin(uv);return vec3((uv*2.-1.)*uProj.xy*z,-z);}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
 const aoPass=pass(`${depthGLSL}
 void main(){vec3 p=at(vUv);if(-p.z>70.){gl_FragColor=vec4(1.);return;}
  vec3 r=at(vUv+vec2(uTexel.x,0.))-p,l=p-at(vUv-vec2(uTexel.x,0.)),u=at(vUv+vec2(0.,uTexel.y))-p,d=p-at(vUv-vec2(0.,uTexel.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
  float R=.55,px=clamp(R/(uProj.y*-p.z)*.5,.004,.12),a=0.,phi=ign(gl_FragCoord.xy)*6.2831853;
  for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS),t=f*TURNS+phi;vec2 o=vec2(cos(t)*uProj.y/uProj.x,sin(t))*px*f;vec3 v=at(vUv+o)-p;float vv=dot(v,v),vn=dot(v,n)-.012*-p.z*.12-.012;a+=max(0.,vn)/(vv+.02)*max(0.,1.-vv/(R*R*2.2))*sqrt(vv+.0001)*1.9;}
  float v=clamp(1.-a/float(TAPS)*1.55,0.,1.);gl_FragColor=vec4(v,clamp(-p.z/80.,0.,1.),0.,1.);}`,D,{TAPS:profile.ao||8,TURNS:'20.1'});
 const blur=pass(`uniform sampler2D tIn;uniform vec2 uDir;varying vec2 vUv;void main(){vec4 c=texture2D(tIn,vUv);float w=1.;vec3 s=c.rgb;for(int i=1;i<4;i++)for(int k=-1;k<=1;k+=2){vec4 q=texture2D(tIn,vUv+uDir*float(i*k)*1.35);float g=exp(-float(i*i)*.16)*KEEP;s+=q.rgb*g;w+=g;}gl_FragColor=vec4(s/w,c.a);}`.replace('KEEP','(DEPTH>0?exp(-abs(q.g-c.g)*140.):1.)'),{tIn:{value:null},uDir:{value:new THREE.Vector2()}},{DEPTH:1});
 const blurRays=blur.clone();blurRays.defines={DEPTH:0};blurRays.uniforms={tIn:{value:null},uDir:{value:new THREE.Vector2()}};
 const S={...D,tShadow:{value:null},uShadow:{value:new THREE.Matrix4()},uInv:{value:new THREE.Matrix4()},uEye:{value:new THREE.Vector3()},...uniforms};
 const rayPass=pass(`${depthGLSL}${glsl}uniform highp sampler2DShadow tShadow;uniform mat4 uShadow,uInv;uniform vec3 uEye;
 void main(){vec3 p=at(vUv);float far=min(length(p),46.);vec3 v=normalize(mat3(uInv)*normalize(p));float j=ign(gl_FragCoord.xy),s=0.,dt=far/float(STEPS);
  for(int i=0;i<STEPS;i++){vec3 w=uEye+v*dt*(float(i)+j);vec4 c=uShadow*vec4(w,1.);float lit=(c.x<0.||c.x>1.||c.y<0.||c.y>1.)?.55:texture(tShadow,vec3(c.xy,c.z-.0008));s+=lit*exp(-max(w.y,0.)*.11)*(.65+.7*vnoise(w.xz*.33+w.y*.4+uTime*.09));}
  float d=max(dot(v,SUN),0.);float phase=.09+.5*pow(d,4.)+1.5*pow(d,18.);gl_FragColor=vec4(vec3(1.,.70,.42)*s*dt*.0098*phase,1.);}`,S,{STEPS:profile.rays||12});
 const down=pass(`uniform sampler2D tIn;uniform vec2 uTexel;uniform float uFirst;varying vec2 vUv;vec3 g(float x,float y){vec3 c=min(texture2D(tIn,vUv+vec2(x,y)*uTexel).rgb,vec3(24.));if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.85,2.6,l);c/=1.+l*.10;}return c;}void main(){gl_FragColor=vec4((g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.))*.125+(g(-2.,-2.)+g(2.,-2.)+g(-2.,2.)+g(2.,2.))*.03125+(g(0.,-2.)+g(-2.,0.)+g(2.,0.)+g(0.,2.))*.0625+g(0.,0.)*.125,1.);}`,{tIn:{value:null},uTexel:{value:new THREE.Vector2()},uFirst:{value:0}});
 const rise=pass(`uniform sampler2D tIn,tBase;uniform vec2 uTexel;varying vec2 vUv;void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(tIn,vUv+vec2(x,y)*uTexel).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(texture2D(tBase,vUv).rgb+s*.92,1.);}`,{tIn:{value:null},tBase:{value:null},uTexel:{value:new THREE.Vector2()}});
 const final=pass(`uniform sampler2D tColor,tAO,tRays,tBloom;uniform float uAO,uRays,uBloom,uExposure,uTime,uFade,uAspect;uniform vec3 uFadeColor;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 ${filmGLSL}
 void main(){vec3 c=texture2D(tColor,vUv).rgb;
  if(uAO>0.){float a=texture2D(tAO,vUv).r;float l=dot(c,vec3(.3,.6,.1));c*=mix(1.,a,uAO*(1.-.55*smoothstep(.6,2.2,l)));}
  if(uRays>0.)c+=texture2D(tRays,vUv).rgb*uRays;
  if(uBloom>0.)c+=texture2D(tBloom,vUv).rgb*uBloom;
  vec2 q=(vUv-.5)*vec2(min(uAspect,1.9),1.);c*=1.-.30*smoothstep(.35,1.15,length(q));
  c=film(c*uExposure);
  c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.013;
  c=mix(c,uFadeColor,uFade);gl_FragColor=vec4(c,1.);}`,{tColor:{value:main.texture},tAO:{value:ao[0].texture},tRays:{value:rays[0].texture},tBloom:{value:up[0].texture},uAO:{value:profile.ao?.9:0},uRays:{value:profile.rays?.72:0},uBloom:{value:profile.bloom?.055:0},uExposure:{value:1.0},uTime:uniforms.uTime,uFade:{value:0},uFadeColor:{value:new THREE.Vector3(1,.8,.55)},uAspect:{value:1}});
 let W=0,H=0;
 function resize(w,h){if(w===W&&h===H)return;W=w;H=h;main.setSize(w,h);const s=(t,d)=>t.setSize(Math.max(2,Math.ceil(w/d)),Math.max(2,Math.ceil(h/d)));ao.forEach(t=>s(t,2));rays.forEach(t=>s(t,4));bloom.forEach((t,i)=>s(t,2<<i));up.forEach((t,i)=>s(t,2<<i));}
 return {main,final,resize,
  render(view,sun){
   const e=view.projectionMatrix.elements;D.uProj.value.set(1/e[0],1/e[5],0,0);D.uNF.value.set(view.near,view.far);D.uTexel.value.set(1/W,1/H);renderer.autoClear=false;
   if(profile.ao){draw(aoPass,ao[0]);blur.uniforms.tIn.value=ao[0].texture;blur.uniforms.uDir.value.set(2/W,0);draw(blur,ao[1]);blur.uniforms.tIn.value=ao[1].texture;blur.uniforms.uDir.value.set(0,2/H);draw(blur,ao[0]);}
   if(profile.rays&&sun.shadow.map){S.tShadow.value=sun.shadow.map.depthTexture;S.uShadow.value.copy(sun.shadow.matrix);S.uInv.value.copy(view.matrixWorld);S.uEye.value.setFromMatrixPosition(view.matrixWorld);draw(rayPass,rays[0]);for(let i=0;i<2;i++){const u=blurRays.uniforms;u.tIn.value=rays[0].texture;u.uDir.value.set(4/W,0);draw(blurRays,rays[1]);u.tIn.value=rays[1].texture;u.uDir.value.set(0,4/H);draw(blurRays,rays[0]);}}
   if(profile.bloom){let from=main;bloom.forEach((t,i)=>{down.uniforms.tIn.value=from.texture;down.uniforms.uTexel.value.set(1/from.width,1/from.height);down.uniforms.uFirst.value=i?0:1;draw(down,t);from=t;});for(let i=3;i>=0;i--){const src=i===3?bloom[4]:up[i+1];rise.uniforms.tIn.value=src.texture;rise.uniforms.tBase.value=bloom[i].texture;rise.uniforms.uTexel.value.set(1/src.width,1/src.height);draw(rise,up[i]);}}
   final.uniforms.uAspect.value=W/H;draw(final,null);},
  dispose(){[main,...ao,...rays,...bloom,...up].forEach(t=>t.dispose());main.depthTexture.dispose();[aoPass,blur,blurRays,rayPass,down,rise,final].forEach(m=>m.dispose());quad.geometry.dispose();}};
}
