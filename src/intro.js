import {galaxyCamera,smooth} from './route.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
// Revelation depends on time only. Travel never changes opacity.
export const introAlpha=t=>ease((t-12.35)/1.45);
export const IDENTITY_Z=galaxyCamera(14,16/9)-4;
export const IDENTITY_LINES=Object.freeze([
 Object.freeze({key:'title',scale:.34,y:1.09,angle:.015,tint:[.94,.96,1.]}),
 Object.freeze({key:'tagline',scale:.085,y:-.96,angle:.015,tint:[.83,.86,.92]}),
 Object.freeze({key:'fields',scale:.035,y:-1.14,angle:.055*.45,tint:[.66,.72,.82]}),
 Object.freeze({key:'scroll',scale:.028,y:-1.44,angle:0,tint:[.78,.67,.49]})
]);
// Identical view-space rotation order to particleVertex.
export function identityViewPoint(p,cam,baseCam,view){
 let x=p[0]-cam[0],y=p[1]-cam[1],d=baseCam-p[2]-cam[2];
 let a=view[0],vx=x*Math.cos(a)-d*Math.sin(a);d=x*Math.sin(a)+d*Math.cos(a);x=vx;
 a=view[1];let vy=y*Math.cos(a)-d*Math.sin(a);d=y*Math.sin(a)+d*Math.cos(a);y=vy;
 a=view[2];return [Math.cos(a)*x-Math.sin(a)*y,Math.sin(a)*x+Math.cos(a)*y,d];
}
export const identityZoom=j=>(1.15-.15*smooth((j-.20)/.38))/1.15;
// All four meshes are bounded by a sphere of radius 2.6 about the fixed origin.
// Cull only once this entire sphere is behind the near plane.
export const identityCanBeVisible=(cam,baseCam,view)=>identityViewPoint([0,0,IDENTITY_Z],cam,baseCam,view)[2]+2.6>=.10;
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
uniform vec2 res,shift;uniform float scale,angle,depth;uniform vec2 center;
uniform int worldMode;uniform vec3 cameraOffset;uniform vec4 cameraView;uniform float galaxyDepth,anchorZ,flightZoom;
out vec3 n,p;
void main(){float c=cos(angle),s=sin(angle);vec3 v=pos*scale;v.xz=mat2(c,-s,s,c)*v.xz;n=normal;n.xz=mat2(c,-s,s,c)*n.xz;p=pos;v.xy+=center+shift;float d=depth-v.z;
if(worldMode==1){
 v.xy-=cameraOffset.xy;d=galaxyDepth-(v.z+anchorZ)-cameraOffset.z;
 float vx=v.x*cos(cameraView.x)-d*sin(cameraView.x);d=v.x*sin(cameraView.x)+d*cos(cameraView.x);v.x=vx;
 float vy=v.y*cos(cameraView.y)-d*sin(cameraView.y);d=v.y*sin(cameraView.y)+d*cos(cameraView.y);v.y=vy;
 v.xy=vec2(cos(cameraView.z)*v.x-sin(cameraView.z)*v.y,sin(cameraView.z)*v.x+cos(cameraView.z)*v.y);
 float k=2.5*flightZoom*cameraView.w;
 const float near=.10,far=650.;gl_Position=vec4(v.x*k*res.y/res.x,v.y*k, (far+near)/(far-near)*d-2.*far*near/(far-near),d);
}else{gl_Position=vec4(v.x*2.5*res.y/res.x,v.y*2.5,1.002*d-.201,d);}}`;
const fragment=`#version 300 es
precision highp float;in vec3 n,p;uniform int kind;uniform float clock,hover,alpha;uniform vec3 tint;out vec4 outColor;
float noise(vec3 q){return sin(q.x*13.+sin(q.y*8.2)+clock*.55)*sin(q.y*17.+sin(q.z*12.1)-clock*.43)*sin(q.z*11.+sin(q.x*10.));}
void main(){vec3 N=normalize(n);vec3 color;if(kind==0){float f=pow(1.-max(N.z,0.),2.);float flow=noise(p*1.15)+.35*noise(p*2.7);float fil=pow(max(0.,1.-abs(flow)*2.),6.);float bright=.35+.45*pow(max(N.z,0.),1.7)+.40*fil; color=mix(vec3(.62,.17,.035),vec3(1.,.85,.51),clamp(bright,0.,1.));color+=f*vec3(.95,.38,.085)+fil*.26; color*=1.+hover*.28;}else{float lit=.44+.62*max(dot(N,normalize(vec3(-.55,.62,.62))),0.);color=tint*lit+pow(max(dot(N,normalize(vec3(-.30,.36,.88))),0.),26.)*.30*(tint+.12);}outColor=vec4(color,alpha);}`;
const haloV=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const haloF=`#version 300 es
precision highp float;uniform vec2 res;uniform float clock,hover;out vec4 outColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 uv=(gl_FragCoord.xy-res*.5)/res.y;float r=length(uv);float a=atan(uv.y,uv.x);float pulse=1.+.08*sin(clock*2.3);float corona=exp(-r/(.044*pulse))*(.32+.17*hover);float rim=exp(-pow((r-.089*pulse)/.027,2.))*.18;float rays=pow(.5+.5*sin(a*31.+sin(a*13.-clock*.16)*2.),11.)*exp(-r*17.)*.20*smoothstep(.06,.13,r);vec3 col=vec3(.002,.003,.008)+vec3(1.,.39,.07)*(corona+rim+rays);vec2 grid=uv*vec2(225.);vec2 cell=floor(grid);float h=hash(cell);float star=exp(-dot(fract(grid)-.5,fract(grid)-.5)*38.)*step(.991,h)*(.18+.12*sin(clock*.7+h*90.));col+=star*vec3(.55,.66,.92);outColor=vec4(col,1.);}`;
const orbitV=`#version 300 es
precision highp float;uniform vec2 res;uniform float clock,hover;out float a;
void main(){float i=float(gl_VertexID);float q=fract(sin(i*73.137+1.5)*43758.5453);float theta=i*2.399963+clock*(.35+.8*q);float r=.30+.44*q;float tilt=fract(i*.618)*6.283;vec3 p=vec3(cos(theta)*r,sin(theta)*r*.32,sin(theta)*r*.75);p.xy=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p.xy;float d=4.-p.z;gl_Position=vec4(p.x*2.5*res.y/res.x,p.y*2.5,1.002*d-.201,d);gl_PointSize=(1.2+2.6*pow(q,7.))*res.y/850.;a=(.20+.60*q)*(.8+.2*sin(theta*2.))+hover*.15;}`;
const orbitF=`#version 300 es
precision highp float;in float a;out vec4 outColor;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;outColor=vec4(1.,.65,.28,a*exp(-d*d*4.));}`;
function sphere(){const v=[];const point=(i,j)=>{const a=i/32*Math.PI,b=j/64*Math.PI*2;return [Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];};for(let i=0;i<32;i++)for(let j=0;j<64;j++){const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);for(const p of [a,b,c,a,c,d])v.push(...p,...p);}return new Float32Array(v);}
export function createIntro(gl,compile,type){
 const main=compile(vertex,fragment),halo=compile(haloV,haloF),orbit=compile(orbitV,orbitF),empty=gl.createVertexArray();
 const uniforms=(p,n)=>Object.fromEntries(n.map(k=>[k,gl.getUniformLocation(p,k)]));
 const u=uniforms(main,['res','shift','scale','angle','depth','center','kind','clock','hover','alpha','tint','worldMode','cameraOffset','cameraView','galaxyDepth','anchorZ','flightZoom']),h=uniforms(halo,['res','clock','hover']),o=uniforms(orbit,['res','clock','hover']);
 function upload(arr,width){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);return {width,unit:1,draw(){gl.bindVertexArray(v);gl.drawArrays(gl.TRIANGLES,0,arr.length/6);}};}
 const orb=upload(sphere(),2),text=type;
 function prepare(w,hgt,clock,hover){gl.useProgram(main);gl.uniform1i(u.worldMode,0);gl.uniform2f(u.res,w,hgt);gl.uniform1f(u.clock,clock);gl.uniform1f(u.hover,hover);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);}
 function draw(m,kind,scale,x,y,angle,shift,alpha,tint){gl.uniform1i(u.kind,kind);gl.uniform1f(u.scale,scale*m.unit);gl.uniform2f(u.center,x,y);gl.uniform2f(u.shift,...shift);gl.uniform1f(u.depth,4);gl.uniform1f(u.angle,angle);gl.uniform1f(u.alpha,alpha);gl.uniform3fv(u.tint,tint);m.draw();}
 function line(key,w,hgt,scale,y,angle,shift,alpha,tint){const m=text[key];const fit=Math.min(scale,2.82*(w/hgt)/m.width);draw(m,1,fit,0,y,angle,shift,alpha,tint);}
 function finish(){gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(null);}
 return {waiting(w,hgt,t,hover,mouse){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(halo);gl.uniform2f(h.res,w,hgt);gl.uniform1f(h.clock,t);gl.uniform1f(h.hover,hover);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);
 prepare(w,hgt,t,hover);draw(orb,0,.28*(1+.025*Math.sin(t*2.3)+hover*.07),0,0,t*.23,[0,0],1,[1,1,1]);
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.useProgram(orbit);gl.uniform2f(o.res,w,hgt);gl.uniform1f(o.clock,t);gl.uniform1f(o.hover,hover);gl.bindVertexArray(empty);gl.drawArrays(gl.POINTS,0,220);
 gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(main);gl.clear(gl.DEPTH_BUFFER_BIT);line('prompt',w,hgt,.083,-.66,mouse[0]*.025,[0,0],1,[.96,.91,.82]);line('click',w,hgt,.038,-.84,0,[0,0],1,[.66,.65,.64]);finish();},
 identity(w,hgt,t,j,cam,view,baseCam){const a=introAlpha(t);if(a<=0||!identityCanBeVisible(cam,baseCam,view))return;
 prepare(w,hgt,t,0);gl.uniform1i(u.worldMode,1);gl.uniform3fv(u.cameraOffset,cam);gl.uniform4fv(u.cameraView,view);gl.uniform1f(u.galaxyDepth,baseCam);gl.uniform1f(u.anchorZ,IDENTITY_Z);gl.uniform1f(u.flightZoom,identityZoom(j));
 // Opacity is used solely for the original introduction reveal, never for travel.
 if(a<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
 for(const l of IDENTITY_LINES)line(l.key,w,hgt,l.scale,l.y,l.angle,[0,0],a,l.tint);
 finish();}};
}
