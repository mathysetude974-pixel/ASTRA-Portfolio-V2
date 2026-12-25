// Saturn, Jupiter, Mars, the Moon and the Earth: one renderer, light data (tools/planets.mjs).
import {ok} from './type.js';
const BASE='planets/';
// Rotations as column-major mat3, applied right to left.
const mul=(a,b)=>Array.from({length:9},(_,i)=>[0,1,2].reduce((s,k)=>s+a[k*3+i%3]*b[(i/3|0)*3+k],0));
const rx=a=>[1,0,0,0,Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a)],ry=a=>[Math.cos(a),0,-Math.sin(a),0,1,0,Math.sin(a),0,Math.cos(a)],rz=a=>[Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a),0,0,0,1];
export const PLANETS={
 saturn:{kind:0,mesh:'saturne',color:'saturne',ring:'saturne_anneau',air:[.95,.72,.42],pose:(t,m)=>[mul(rz(-.34-m[0]*.025),rx(-1.03-Math.sin(t*.12)*.035-m[1]*.035)),rz(-t*.045)]},
 jupiter:{kind:1,mesh:'jupiter',color:'jupiter',air:[.86,.62,.42],pose:(t,m)=>[mul(rz(.12-m[0]*.025),rx(-1.43-Math.sin(t*.10)*.025-m[1]*.035)),rz(-t*.065)]},
 mars:{kind:2,mesh:'mars',color:'mars',normal:'mars_n',air:[1.,.46,.26],shell:1.03,pose:(t,m)=>[mul(rz(-.18+m[0]*.025),rx(-1.34)),rz(t*.075)]},
 moon:{kind:3,color:'lune',radius:.83,pose:t=>[rz(-.09),ry(-1.25+t*.035)]},
 earth:{kind:4,color:'terre',normal:'terre_n',clouds:'nuages',water:'terre_eau',radius:2.1,air:[.28,.52,1.],shell:1.055,pose:t=>[rz(-.25),ry(-1.75+t*.018)]}};
const project=`vec4 place(vec3 q){float d=-q.z;float vx=q.x*cos(view.x)-d*sin(view.x);d=q.x*sin(view.x)+d*cos(view.x);q.x=vx;float vy=q.y*cos(view.y)-d*sin(view.y);d=q.y*sin(view.y)+d*cos(view.y);q.y=vy;q.xy=vec2(cos(view.z)*q.x-sin(view.z)*q.y,sin(view.z)*q.x+cos(view.z)*q.y);const float near=.15,far=600.;return vec4(q.x*2.5*view.w*res.y/res.x,q.y*2.5*view.w,((far+near)/(far-near))*d-2.*far*near/(far-near),d);}`;
const vertex=`#version 300 es
precision highp float;precision highp int;layout(location=0) in vec3 position;layout(location=1) in vec2 uv;
uniform vec4 view;uniform vec3 center;uniform vec2 res;uniform mat3 tilt,spin;uniform float radius;uniform int part;
out vec3 P,N;out vec2 tex;${project}
void main(){vec3 p=position;if(part!=2)p=spin*p;N=tilt*normalize(p);P=tilt*p*radius;tex=uv;gl_Position=place(P+center);}`;
const fragment=`#version 300 es
precision highp float;precision highp int;in vec3 P,N;in vec2 tex;out vec4 outColor;
uniform sampler2D colorMap,normalMap,cloudMap,waterMap,ringMap;uniform vec3 center,air;uniform mat3 tilt;uniform float reveal,radius,shell,clock;uniform int kind,part;
const vec3 L=normalize(vec3(-.74,.57,.43));
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 film(vec3 c){c=c*(1.+c*.16)/(1.+c*.62);return pow(max(c,0.),vec3(1./2.2));}
float hash(float x){return fract(sin(x*91.17)*43758.5453);}
float grain(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.),f*f*(3.-2.*f));}
vec4 ringAt(float r){float v=(r-1.245)/1.131;if(v<0.||v>1.)return vec4(0.);vec4 c=texture(ringMap,vec2(.5,v));float fine=grain(v*420.)*.5+grain(v*1100.)*.5;c.a*=.80+.34*fine*c.a;c.rgb*=.86+.26*fine;return c;}
// Tangent frame from the texture gradients: no tangents to download.
vec3 bump(vec3 n,vec3 map){vec3 a=dFdx(P),b=dFdy(P);vec2 u=dFdx(tex),v=dFdy(tex);vec3 p=cross(b,n),q=cross(n,a),T=p*u.x+q*v.x,B=p*u.y+q*v.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(mat3(T*k,B*k,n)*map);}
void main(){vec3 V=normalize(-(P+center)),n=normalize(N);
 if(part==1){ // atmosphere: brightness follows the closest approach of the line of sight
  float along=dot(P,-V);vec3 near=P+V*along;float b=length(near)/radius,h=(b-1.)/(shell-1.);float lit=smoothstep(-.35,.75,dot(normalize(near),L));
  float g=b>1.?pow(1.-clamp(h,0.,1.),2.6):pow(b,14.)*.75;outColor=vec4(air*g*lit*reveal*(kind==4?.95:.42),0.);return;}
 if(part==2){vec4 c=ringAt(length(P)/radius);if(c.a<.01)discard;vec3 up=tilt*vec3(0.,0.,1.);float k=dot(P,L),s=length(P-L*k)/radius,shadow=(1.-smoothstep(.93,1.02,s))*(1.-smoothstep(-.05,.05,k));
  float same=dot(up,L)*dot(up,V);float e=(same>0.?.95:.36+.5*(1.-c.a))*(.62+.5*abs(dot(up,L)));e+=pow(max(dot(-V,L),0.),6.)*.5;outColor=vec4(film(lin(c.rgb)*e*1.75*(1.-.965*shadow)),c.a*reveal);return;}
 vec3 base=lin(texture(colorMap,tex).rgb),m=n;float nl=dot(n,L),nv=max(dot(n,V),0.);vec3 c;
 if(kind<=1){ // gas giants: soft terminator, limb darkening
  float l=dot(base,vec3(.3,.6,.1));base=mix(vec3(l),base,kind==0?1.22:1.16);float day=smoothstep(-.10,1.,nl);c=base*(.012+1.75*day*pow(nv+.02,.34));
  if(kind==0){vec3 up=tilt*vec3(0.,0.,1.);float t=-dot(P,up)/dot(L,up);if(t>0.){float a=ringAt(length(P+L*t)/radius).a;c*=1.-.88*a;}c+=base*vec3(1.,.8,.5)*.03*(1.-day);}
  c+=air*pow(1.-nv,3.5)*max(nl,0.)*.16;
 }else if(kind==2){m=bump(n,(texture(normalMap,tex).xyz*2.-1.)*vec3(1.5,1.5,1.));float d=max(dot(m,L),0.)*smoothstep(-.02,.16,nl);c=base*(.010+1.72*d)*vec3(1.05,1.,.95);c=mix(c,air*.34*max(nl,0.),pow(1.-nv,3.)*.42);
 }else if(kind==3){ // the dusty Moon barely darkens towards its edge; relief comes from the map's own craters
  vec2 px=vec2(1./4096.,1./2048.)*1.4;float h=texture(colorMap,tex).g;vec3 g=vec3((h-texture(colorMap,tex+vec2(px.x,0.)).g)*2.6,(texture(colorMap,tex+vec2(0.,px.y)).g-h)*2.6,1.);m=bump(n,normalize(vec3(g.x,-g.y,1.)));
  float d=max(dot(m,L),0.)*smoothstep(-.01,.09,nl);c=base*(.006+1.62*pow(d,.72));
 }else{m=bump(n,(texture(normalMap,tex).xyz*2.-1.)*vec3(1.3,-1.3,1.));float sea=1.-smoothstep(.25,.6,texture(waterMap,tex).r),day=smoothstep(-.10,.34,nl);vec2 q=tex+vec2(clock*.00035,0.);
  float cloud=smoothstep(.24,.86,texture(cloudMap,q).r),shade=smoothstep(.24,.86,texture(cloudMap,q+vec2(.0035,-.002)).r);base=mix(base,mix(base,vec3(.006,.030,.085),.62),sea);
  c=base*(.010+1.75*max(dot(m,L),0.))*(1.-.55*shade);vec3 H=normalize(L+V);c+=vec3(1.,.86,.62)*sea*(1.-cloud)*(pow(max(dot(n,H),0.),210.)*.50+pow(max(dot(n,H),0.),34.)*.10)*day;
  vec3 warm=mix(vec3(1.,.52,.28),vec3(1.),smoothstep(0.,.35,nl));c=mix(c,vec3(1.35)*warm*max(nl*.94+.06,.012),cloud*.93);c=mix(c,vec3(.16,.36,.85)*day,pow(1.-nv,2.4)*.72);}
 outColor=vec4(film(c*1.35),reveal);}`;
function globe(){const A=192,B=96,v=[],ix=[];for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const u=i/A,w=j/B,a=u*Math.PI*2,b=w*Math.PI;v.push(-Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b),u,w);}for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;ix.push(a,b,a+1,a+1,b,b+1);}return [new Float32Array(v),new Uint32Array(ix)];}
const disc=()=>{const v=[],ix=[],n=256;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;for(const r of [1.24,2.385])v.push(Math.cos(a)*r,Math.sin(a)*r,0,0,0);if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);}return [new Float32Array(v),new Uint32Array(ix)];};
export async function loadPlanets(gl,compile,onProgress=()=>{}){
 const p=compile(vertex,fragment),u=Object.fromEntries(['view','center','res','tilt','spin','radius','part','colorMap','normalMap','cloudMap','waterMap','ringMap','air','reveal','shell','clock','kind'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const ext=gl.getExtension('EXT_texture_filter_anisotropic'),max=ext?Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
 const upload=([v,ix])=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);for(const [t,d] of [[gl.ARRAY_BUFFER,v],[gl.ELEMENT_ARRAY_BUFFER,ix]]){const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);}gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);gl.bindVertexArray(null);return {vao,count:ix.length};};
 const sphere=upload(globe()),ring=upload(disc()),tex={},mesh={};
 const names=[...new Set(Object.values(PLANETS).flatMap(k=>[k.color,k.normal,k.clouds,k.water,k.ring]))].filter(Boolean),meshes=Object.values(PLANETS).map(k=>k.mesh).filter(Boolean);let done=0;const tick=()=>onProgress(++done/(names.length+meshes.length));
 await Promise.all([...names.map(async n=>{const image=await createImageBitmap(await ok(await fetch(BASE+n+'.webp')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=tex[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);image.close();
   const ringed=n==='saturne_anneau';gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,n==='jupiter'?gl.REPEAT:gl.CLAMP_TO_EDGE);if(ext&&!ringed)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,max);gl.generateMipmap(gl.TEXTURE_2D);tick();}),
  ...meshes.map(async n=>{const b=await ok(await fetch(BASE+n+'.bin')).arrayBuffer(),h=new DataView(b),v=h.getUint32(0,true),i=h.getUint32(4,true);mesh[n]=upload([new Float32Array(b,8,v*5),new Uint32Array(b,8+v*20,i)]);tick();})]);
 const units={colorMap:'color',normalMap:'normal',cloudMap:'clouds',waterMap:'water',ringMap:'ring'};
 const draw=(name,w,h,center,t,mouse,reveal,view)=>{const k=PLANETS[name],[tilt,spin]=k.pose(t,mouse),r=k.radius||1;
  gl.useProgram(p);gl.uniform2f(u.res,w,h);gl.uniform3fv(u.center,center);gl.uniform4fv(u.view,view);gl.uniformMatrix3fv(u.tilt,false,tilt);gl.uniformMatrix3fv(u.spin,false,spin);gl.uniform1f(u.reveal,reveal);gl.uniform1f(u.clock,t);gl.uniform1i(u.kind,k.kind);gl.uniform3fv(u.air,k.air||[0,0,0]);gl.uniform1f(u.shell,k.shell||1.01);
  Object.entries(units).forEach(([n,key],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[k[key]]||tex[k.color]);gl.uniform1i(u[n],i);});
  const part=(id,m,radius)=>{gl.uniform1i(u.part,id);gl.uniform1f(u.radius,radius);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0);};
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(k.mesh?gl.CCW:gl.CCW);
  if(!k.mesh)gl.disable(gl.CULL_FACE);
  if(reveal<.999){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}else gl.disable(gl.BLEND);
  part(0,k.mesh?mesh[k.mesh]:sphere,r);gl.depthMask(false);gl.enable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(k.shell){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1f(u.shell,k.shell);gl.uniform1i(u.part,1);gl.uniform1f(u.radius,r);shellPart(k,r);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);}
  if(k.ring){gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);part(2,ring,r);}
  gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);};
 // The shell reuses the globe, enlarged through the spin matrix so the shader keeps the planet's own radius.
 const shellPart=(k,r)=>{const s=k.shell;gl.uniformMatrix3fv(u.spin,false,[s,0,0,0,s,0,0,0,s]);gl.uniform1f(u.radius,r);gl.bindVertexArray(sphere.vao);gl.drawElements(gl.TRIANGLES,sphere.count,gl.UNSIGNED_INT,0);};
 return Object.fromEntries(Object.keys(PLANETS).map(n=>[n,{draw:(...a)=>draw(n,...a)}]));
}
