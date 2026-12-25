// Three.js shader chunks shared by every garden material: packed maps, wind, translucent leaves,
// water absorption with caustics, and low mist lit by the sun.
import {ShaderChunk} from 'three';
import {WATER} from './layout.js';
const azimuth=-.82,elevation=.50;
export const SUN=[Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),-Math.cos(azimuth)*Math.cos(elevation)];
const vec=v=>`vec3(${v.map(x=>x.toFixed(5)).join(',')})`;
export const uniforms={uTime:{value:0},uWind:{value:1},uPlayer:{value:[0,0,0]}};
export const glsl=`
#define WATER_Y ${WATER.toFixed(3)}
const vec3 SUN=${vec(SUN)};
uniform float uTime,uWind;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
`;
export const mist=`
vec3 skyMist(vec3 v){float s=max(dot(v,SUN),0.);return mix(vec3(.30,.37,.47),vec3(1.25,.80,.46),.22+.78*pow(s,3.))*(.52+.5*pow(s,8.));}
float mistAmount(vec3 o,vec3 v,float d){float k=.17,b=.0052;float dy=v.y*d;float t=abs(dy*k)<.001?1.:(1.-exp(-dy*k))/(dy*k);return 1.-exp(-(b*exp(-max(o.y,-1.)*k)*t+.0011)*max(d-2.,0.));}
float caustic(vec2 p,float t){vec2 q=mod(p*2.6,6.2831853)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float a=t*(1.-3.5/float(n+1));i=q+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(q.x/(sin(i.x+a)/.005),q.y/(cos(i.y+a)/.005)));}c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
`;
const C=ShaderChunk;
C.project_vertex=`
vec4 gWorld=vec4(transformed,1.);
#ifdef USE_INSTANCING
 gWorld=instanceMatrix*gWorld;
 vec3 gBase=instanceMatrix[3].xyz;
#else
 vec3 gBase=vec3(0.);
#endif
gWorld=modelMatrix*gWorld;
#ifdef WIND
{
 float gust=.55+.45*sin(uTime*.37+gBase.x*.06-gBase.z*.045)+.25*sin(uTime*.83+gBase.x*.11);
 float hgt=max(gWorld.y-gBase.y,0.);
 float sway=sin(uTime*1.05+gBase.x*.7+gBase.z*.9)*.6+sin(uTime*1.9+gBase.x*1.7)*.25+.55;
 vec2 dir=vec2(.83,.55);
 gWorld.xz+=dir*sway*gust*hgt*hgt*WIND*uWind;
 float f=aData.g*uWind*FLUTTER;vec3 p=gWorld.xyz;
 gWorld.xyz+=f*gust*vec3(sin(uTime*3.1+p.x*2.3+p.y*1.7),.7*sin(uTime*4.3+p.z*2.9+p.x),cos(uTime*3.6+p.z*2.1+p.y*2.2));
}
#endif
#ifndef DRY
if(gWorld.y<WATER_Y)gWorld.y=WATER_Y+(gWorld.y-WATER_Y)*.74;
#endif
vec4 mvPosition=viewMatrix*gWorld;
gl_Position=projectionMatrix*mvPosition;
`;
C.fog_pars_vertex=`\n#ifdef USE_FOG\n varying vec3 vWorld;\n#endif\n`;
C.fog_vertex=`\n#ifdef USE_FOG\n vWorld=gWorld.xyz;\n#endif\n`;
C.fog_pars_fragment=`\n#ifdef USE_FOG\n varying vec3 vWorld;\n${mist}\n#endif\n`;
C.fog_fragment=`
#ifdef USE_FOG
{
 vec3 v=vWorld-cameraPosition;float d=length(v);v/=d;
 #ifndef DRY
 if(vWorld.y<WATER_Y){
  float depth=(WATER_Y-vWorld.y)/.74,path=min(depth/max(-v.y,.22)*.72+depth*1.1,9.);
  gl_FragColor.rgb*=1.+caustic(vWorld.xz,uTime*.55)*1.5*exp(-depth*1.4)*smoothstep(.0,.12,depth);
  vec3 tr=exp(-vec3(.92,.50,.60)*path);
  gl_FragColor.rgb=gl_FragColor.rgb*tr*.96+vec3(.018,.044,.034)*(1.-tr);
 }
 #endif
 float a=mistAmount(cameraPosition,v,d);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,skyMist(v),a);
}
#endif
`;
// Packed surface map: xy normal, z roughness, w cavity occlusion.
// The package ships its chunks without blank lines or comments: match on tokens, and fail loudly.
const swap=(name,from,to)=>{const out=C[name].replace(from,to);if(out===C[name])throw Error('Shader Three.js inattendu : '+name);C[name]=out;};
swap('normal_fragment_begin',/#ifdef DOUBLE_SIDED(\s*normal \*= faceDirection;)/,'#if defined(DOUBLE_SIDED)&&!defined(LEAF)$1');
C.normal_fragment_maps=`
float gCavity=1.;
#ifdef USE_NORMALMAP_TANGENTSPACE
 vec4 gSurf=texture2D(normalMap,vNormalMapUv);vec3 mapN=vec3(gSurf.xy*2.-1.,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=normalize(tbn*mapN);
 #ifndef LEAF
 roughnessFactor=clamp(roughnessFactor*gSurf.z,.05,1.);gCavity=gSurf.w;
 #endif
#endif
`;
C.map_pars_fragment+=`
#ifdef USE_FOG
varying vec4 vData;
#endif
`;
C.uv_pars_vertex+=`
attribute vec4 aData;varying vec4 vData;
`;
C.uv_vertex+=`
vData=aData;
#if defined(USE_INSTANCING)
vData.b=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
#endif
`;
swap('map_fragment','texture2D( map, vMapUv )','texture2D( map, vMapUv, MAP_BIAS )');
swap('map_fragment','diffuseColor *= sampledDiffuseColor;',`
 #ifdef LEAF
 {vec2 q=vMapUv*2048.;float lod=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))));sampledDiffuseColor.a*=1.+max(0.,lod-1.4)*.13;}
 #endif
 diffuseColor*=sampledDiffuseColor;`);
swap('lights_fragment_begin',/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;\s*#endif\s*)(RE_Direct\([^;]+;)/,`$1
 #ifdef LEAF
 {float back=clamp(.42-.58*dot(geometryNormal,directLight.direction),0.,1.);float toward=pow(clamp(dot(-geometryViewDir,directLight.direction),0.,1.),5.);
 reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*LEAF_TINT*(back*(.30+1.15*toward))*RECIPROCAL_PI*vData.r;}
 #endif
 $2`);
C.aomap_fragment=`
{float ao=vData.r*gCavity;
reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;
#ifndef LEAF
reflectedLight.directDiffuse*=mix(1.,gCavity,.6);reflectedLight.directSpecular*=gCavity;
#endif
}
`;
C.common=C.common+glsl+'\n#ifdef LEAF\n#define MAP_BIAS -1.4\n#else\n#define MAP_BIAS -.4\n#endif\n';
