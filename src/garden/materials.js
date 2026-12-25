import * as THREE from 'three';
import {uniforms,glsl,mist,SUN} from './chunks.js';
import {ZEN,ROCKS} from './layout.js';
const share=(m,extra={},edit)=>{m.fog=true;const key=m.name+JSON.stringify(m.defines||{});m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,extra);edit?.(s);};return m;};
// Flat colours: linear RGB, roughness, metalness.
const FLAT={tuile:[.062,.070,.080,.42,0],papier:[.80,.72,.58,.9,0],laque:[.40,.040,.018,.38,0],laque_noire:[.013,.012,.012,.32,0],corde:[.46,.35,.19,.95,0],bambou_sec:[.40,.32,.15,.5,0],lin:[.05,.055,.09,.95,0],laiton:[.50,.33,.12,.38,1],nenuphar:[.045,.15,.04,.38,0],petale_lotus:[.88,.55,.66,.55,0],coeur_lotus:[.8,.55,.1,.7,0],koi_nageoire:[.9,.62,.42,.35,0],coeur:[.018,.030,.012,1,0],chaume:[.20,.34,.10,.34,0]};
const LEAVES={ // tint, transmission tint, sway, flutter, alphaTest
 feuille_sakura:[[1.10,.98,1.0],[1.30,1.06,1.06],.0009,.035,.34],feuille_erable:[[1.35,.30,.10],[2.5,.55,.16],.0011,.045,.34],feuille_pin:[[.62,.78,.50],[1.0,1.2,.5],.0005,.02,.30],feuille_cedre:[[.40,.55,.40],[.8,1.,.45],.0002,.03,.26],
 feuille_bambou:[[.80,.95,.52],[1.5,1.75,.62],.0011,.05,.34],feuille_feuillu:[[.62,.80,.50],[1.2,1.5,.5],.0002,.04,.32],fougere:[[.8,1.,.6],[1.2,1.5,.6],.02,.02,.4]};
const TEXTURED={bois:[1,1],bois_clair:[1,1],pierre:[1,1.2],granit:[1,1.1],enduit:[1,.8],moellon:[1,1.3],tatami:[1,1],ecorce_sakura:[1,2.0],ecorce_erable:[1,1.3],ecorce_pin:[1,1.4],roche1:[1,1.2],roche2:[1,1.2]};
// Bamboo culm: uv = (turn, height). Node index follows the growth law of bambou() in blender/scripts/flore.py.
const CULM=`float culmDull;{float u=vCulm.x,y=vCulm.y,i=y<2.835?log(1.+max(y+.15,0.)*.5294)/.08618:11.+(y-2.835)/.44,f=fract(i),id=vData.b*40.;
 float fine=clamp(1.-fwidth(u)*60.,0.,1.),fibre=mix(.5,vnoise(vec2(u*34.,y*1.1+id))*.55+vnoise(vec2(u*95.,y*2.6+id))*.45,fine);
 float blot=vnoise(vec2(u*4.,y*1.9)+id)*.65+vnoise(vec2(u*11.,y*6.)+id)*.35,speck=vnoise(vec2(u*23.,y*15.)+id);
 vec3 c=mix(vec3(.105,.185,.048),vec3(.315,.285,.095),smoothstep(.35,1.,fract(vData.b*7.31)*.75+blot*.4)*.8);
 c*=.66+.68*fibre;c=mix(c,vec3(.36,.37,.30),smoothstep(.56,.80,blot)*.42);c*=1.-.45*smoothstep(.70,.86,speck)*fine;
 float bloom=smoothstep(.80,.965,f);c=mix(c,vec3(.44,.47,.40),bloom*.55);c*=1.-.55*smoothstep(.0,.035,f)*(1.-smoothstep(.035,.09,f));
 c*=mix(vec3(.62,.58,.5),vec3(1.),smoothstep(-.05,.55,y));culmDull=clamp(.35+blot*.6+bloom*.5,0.,1.);diffuseColor.rgb=c;}`;
export function createMaterials(tex,{leaves=true}={}){
 const cache=new Map();
 return name=>{
  if(cache.has(name))return cache.get(name);let m;
  if(LEAVES[name]){const [c,t,sway,flutter,cut]=LEAVES[name],src=name==='feuille_cedre'?'feuille_pin':name;
   m=share(new THREE.MeshStandardMaterial({name,map:tex[src+'_c'],normalMap:leaves?tex[src+'_n']:null,normalScale:new THREE.Vector2(.45,-.45),color:new THREE.Color(...c),roughness:.62,side:THREE.DoubleSide,alphaTest:cut,alphaToCoverage:true,envMapIntensity:.9,defines:{STANDARD:'',LEAF:'',WIND:sway.toFixed(5),FLUTTER:flutter.toFixed(4),LEAF_TINT:`vec3(${t.map(x=>x.toFixed(3)).join(',')})`}}),{},s=>{
    // Every plant and every spray gets its own shade.
    // A spray that touches the eye dissolves instead of filling the screen.
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`diffuseColor.a*=smoothstep(.35,1.5,distance(vWorld,cameraPosition));diffuseColor.rgb*=mix(vec3(.80,.84,.80),vec3(1.16,1.10,1.06),vData.b);${name==='feuille_erable'?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,2.3,.9),smoothstep(.62,.9,vData.b));':''}`);
    if(name==='feuille_feuillu')s.vertexShader=s.vertexShader.replace('vData=aData;','vData=aData;\n#ifdef USE_INSTANCING\nif(fract(dot(instanceMatrix[3].xz,vec2(3.17,5.71)))>.30)vMapUv.y=mod(vMapUv.y,.5);\n#endif\n');});
  }else if(TEXTURED[name]){const [tint,bump]=TEXTURED[name];
   m=share(new THREE.MeshStandardMaterial({name,map:tex[name+'_c'],normalMap:tex[name+'_n'],normalScale:new THREE.Vector2(bump,-bump),roughness:1,color:new THREE.Color(tint,tint,tint)}),{},s=>{
    if(name.startsWith('ecorce'))s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','{float q=distance(vWorld,cameraPosition);if(q<.9&&h21(gl_FragCoord.xy)>smoothstep(.3,.9,q))discard;}');
    if(/roche|pierre|granit/.test(name))s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
     {float up=clamp(inverseTransformDirection(normalize(vNormal),viewMatrix).y,0.,1.);float m=smoothstep(.35,.95,up+vnoise(vWorld.xz*3.1)*.5-.35)*${name==='granit'?'.35':'.72'};diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.98,.34)*1.15,m);
     float wet=1.-smoothstep(WATER_Y+.02,WATER_Y+.16,vWorld.y);diffuseColor.rgb*=1.-.45*wet;}`);});
  }else if(name==='lueur')m=share(new THREE.MeshStandardMaterial({name,color:0,emissive:new THREE.Color(1,.52,.20),emissiveIntensity:3.2,roughness:1}));
  else if(name==='koi')m=share(new THREE.MeshStandardMaterial({name,roughness:.28,color:0xffffff}));
  else{const [r,g,b,rough,metal]=FLAT[name]||(console.warn('matière inconnue',name),[.5,.5,.5,.8,0]);m=share(new THREE.MeshStandardMaterial({name,color:new THREE.Color(r,g,b),roughness:rough,metalness:metal,side:['papier','nenuphar','petale_lotus','koi_nageoire'].includes(name)?THREE.DoubleSide:THREE.FrontSide,...(name==='chaume'?{defines:{STANDARD:'',WIND:'.0011',FLUTTER:'0.'}}:{})}),{},s=>{
    if(name==='tuile')s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','{float n=vnoise(vWorld.xz*5.+vWorld.y*3.),q=vnoise(vWorld.xz*.9);diffuseColor.rgb*=.72+.6*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.095,.045),smoothstep(.62,.9,q)*.55);}');
    if(name==='papier')s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.10;'); // light through the sheet
    if(name==='chaume'){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCulm;').replace('#include <uv_vertex>','#include <uv_vertex>\nvCulm=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vCulm;').replace('#include <color_fragment>',CULM).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.30,.72,culmDull);');}});}
  cache.set(name,m);return m;};
}
// ---------------------------------------------------------------- ground
const MASK=`vec2 mUv=(vWorld.xz-vec2(3.,8.))/128.+.5;`;
export function terrainMaterial(tex,{detail=true}={}){
 const u={};for(const n of ['mousse','herbe','gravier','galets','terre'])for(const k of ['c','n'])u[`t_${n}_${k}`]={value:tex[`${n}_${k}`]};u.tMask={value:tex.masques};u.tContact={value:tex.contact};
 u.uZen={value:ROCKS.filter(r=>r.zen).map(r=>new THREE.Vector3(r.x,r.z,r.s*.62))};
 return share(new THREE.MeshStandardMaterial({name:'sol',roughness:1,defines:{STANDARD:'',...(detail?{DETAIL:''}:{})}}),u,s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
   uniform sampler2D t_mousse_c,t_mousse_n,t_herbe_c,t_herbe_n,t_gravier_c,t_gravier_n,t_galets_c,t_galets_n,t_terre_c,t_terre_n,tMask,tContact;uniform vec3 uZen[7];
   vec3 gN;float gR,gA;`)
  .replace('#include <map_fragment>',`
   ${MASK}
   vec3 mask=texture2D(tMask,mUv).rgb;float contact=texture2D(tContact,mUv).r;
   vec2 inside=step(abs(mUv-.5),vec2(.499));if(inside.x*inside.y<.5){mask=vec3(0.,.0,1.);contact=1.;}
   float pathD=(.5-mask.r)*4.,pond=(mask.b-.5)*12.;
   float n1=vnoise(vWorld.xz*.21),n2=vnoise(vWorld.xz*.83+7.),n3=vnoise(vWorld.xz*3.7);
   vec2 p=vWorld.xz;float pw=length(fwidth(p));vec2 p2=mat2(.80,.60,-.60,.80)*p*.37;
   // moss
   vec4 mossN=texture2D(t_mousse_n,p*.52);vec3 moss=texture2D(t_mousse_c,p*.52).rgb;
   #ifdef DETAIL
   moss=mix(moss,texture2D(t_mousse_c,p2).rgb,.45);
   vec3 grass=texture2D(t_herbe_c,p*.61).rgb;vec4 grassN=texture2D(t_herbe_n,p*.61);float g=smoothstep(.42,.62,n1*.6+n2*.4);moss=mix(moss,grass,g*.75);mossN=mix(mossN,grassN,g*.75);
   #endif
   float lum=dot(moss,vec3(.3,.6,.1));moss=mix(moss,lum*vec3(.64,1.0,.30),.66)*mix(vec3(.78,.86,.80),vec3(1.28,1.20,.92),n1*.6+n2*.4)*1.12;
   vec3 c=moss;vec4 N=mossN;
   // litter under trees and bamboo
   vec3 soil=texture2D(t_terre_c,p*.55).rgb*vec3(.80,.62,.42);float litter=smoothstep(.30,.85,mask.g+(n2-.5)*.55+(n3-.5)*.3);c=mix(c,soil,litter*.72);N=mix(N,texture2D(t_terre_n,p*.55),litter*.72);
   // gravel paths: moss creeps in from the edges
   vec3 gravel=texture2D(t_gravier_c,p*.85).rgb;vec4 gravelN=texture2D(t_gravier_n,p*.85);float edge=pathD+(n3-.5)*.34+(n2-.5)*.22;float onPath=1.-smoothstep(-.16,.05,edge);
   c=mix(c,gravel*mix(vec3(.80,.74,.64),vec3(1.02,.95,.84),n2),onPath);N=mix(N,gravelN,onPath);c*=1.-.32*exp(-edge*edge*60.);
   // pebble shore and pond bed
   float shore=1.-smoothstep(.10,.62,pond+(n2-.5)*.5);vec3 peb=texture2D(t_galets_c,p*.46).rgb;c=mix(c,peb*1.05,shore);N=mix(N,texture2D(t_galets_n,p*.46),shore);
   float bed=1.-smoothstep(-2.6,-.4,pond);c=mix(c,c*vec3(.55,.60,.42),bed*.8);
   float damp=1.-smoothstep(WATER_Y+.03,WATER_Y+.22,vWorld.y);c*=1.-.5*damp*step(pond,1.);
   // dry garden: raked lines that circle the stones
   vec2 zq=p-vec2(${ZEN.x.toFixed(2)},${ZEN.z.toFixed(2)});float zen=smoothstep(.0,.03,min(${(ZEN.w/2).toFixed(2)}-abs(zq.x),${(ZEN.d/2).toFixed(2)}-abs(zq.y)));vec2 slope=vec2(0.);
   if(zen>0.){float best=9.;vec2 dir=vec2(0.);for(int i=0;i<7;i++){vec2 q=p-uZen[i].xy;float d=length(q)-uZen[i].z*1.25;if(d<best){best=d;dir=q/max(length(q),.01);}}
    float k=6.2831853/.115,ring=1.-smoothstep(.72,.80,best);float ph=mix(zq.y*k,best*k,ring);vec2 gdir=mix(vec2(0.,1.),dir,ring);float fade=1.-smoothstep(.25,1.2,pw*k*.5);
    slope=gdir*cos(ph)*.85*fade;float sl=sin(ph);
    vec3 sand=texture2D(t_gravier_c,p*1.35).rgb;c=mix(c,(sand*.45+.42)*vec3(1.0,.97,.91)*(.84+.16*sl*fade+.02),zen);N=mix(N,texture2D(t_gravier_n,p*1.35),zen);}
   {float e=pow(pow(abs((p.x-3.)/36.),4.)+pow(abs((p.y-11.)/43.),4.),.25);float wood=smoothstep(1.0,1.12,e+(n2-.5)*.12);c=mix(c,mix(soil*.62,moss*.55,smoothstep(.35,.7,n2*.6+n3*.4)),wood*.85);c=mix(c,vec3(.040,.062,.026)*(.7+.6*n1+.4*n3),smoothstep(1.5,2.2,e));}
   gN=vec3(N.xy*2.-1.,0.);gN.y=-gN.y;gN.xy+=slope*zen;gR=mix(N.z,.95,.35)*(1.-.45*damp*step(pond,1.));gA=N.w*mix(.42,1.,contact);
   c*=mix(.62,1.,contact);diffuseColor.rgb=c;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.15,1.);')
  .replace('#include <normal_fragment_maps>',`float gCavity=gA;{vec3 wn=inverseTransformDirection(normal,viewMatrix);wn=normalize(wn+vec3(gN.x,0.,gN.y)*1.15);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
 });
}
// ---------------------------------------------------------------- sky
export function skyMaterial(tex,sunU){
 const m=new THREE.ShaderMaterial({name:'ciel',side:THREE.BackSide,depthWrite:false,uniforms:{...uniforms,tSky:{value:tex.ciel},uEnv:{value:0}},
 vertexShader:`varying vec3 vDir;uniform float uEnv;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=uEnv>.5?p:p.xyww;}`,
 fragmentShader:`${glsl}${mist}
 varying vec3 vDir;uniform sampler2D tSky;uniform float uEnv;
 float ridge(float a,float s,float f){return s*(.45*vnoise(vec2(a*f,s*91.))+.3*vnoise(vec2(a*f*2.3,s*17.))+.16*vnoise(vec2(a*f*5.1,3.))+.09*vnoise(vec2(a*f*13.,8.)));}
 void main(){vec3 v=normalize(vDir);float u=atan(v.x,-v.z)/6.2831853+.5+${(sunU-(Math.atan2(SUN[0],-SUN[2])/(2*Math.PI)+.5)).toFixed(5)};
  float y=max(v.y,.004);vec3 s=texture2D(tSky,vec2(u,acos(y)/3.14159265/.53)).rgb;s*=s;s=s/(1.004-s);
  s=mix(vec3(dot(s,vec3(.33))),s,1.12)*1.10;
  float d=max(dot(v,SUN),0.);s+=vec3(1.,.62,.32)*(.22*pow(d,9.)+.5*pow(d,90.));
  // borrowed scenery: three hazy ridges behind the garden
  float a=atan(v.x,-v.z);vec3 hz=skyMist(normalize(vec3(v.x,max(v.y,.02),v.z)));
  s=mix(hz*1.05,s,smoothstep(-.02,.20,v.y));
  float r1=.085+ridge(a,.26,2.1),r2=.06+ridge(a+2.,.20,3.7),r3=.035+ridge(a+5.,.15,6.1);
  s=mix(s,hz*vec3(.80,.88,1.02),smoothstep(.0035,-.0035,v.y-r1)*.62);s=mix(s,hz*vec3(.62,.76,.86),smoothstep(.003,-.003,v.y-r2)*.75);s=mix(s,hz*vec3(.42,.56,.54),smoothstep(.002,-.002,v.y-r3)*.85);
  if(uEnv>.5)s=mix(s,vec3(dot(s,vec3(.3,.5,.2)))*vec3(1.06,1.,.93),.55);
  if(uEnv>.5&&v.y<0.)s=mix(s,vec3(.075,.095,.045)*1.4,smoothstep(0.,-.12,v.y));
  gl_FragColor=vec4(max(s,0.),1.);}`});
 return m;
}
