import {SATURN_CENTER,smooth} from './route.js';
// The section is a stationary group of extruded meshes, with the same
// projection and depth range as the original Saturn GLB. No travel opacity.
export const SECTION_Z=-79.38;
export const SATURN_LINES=Object.freeze([
 {key:'aboutLabel',x:0,y:2.40,scale:.093,angle:.025,tint:[.80,.64,.43]},
 {key:'aboutName',x:0,y:1.91,scale:.46,angle:.045,tint:[.97,.89,.74]},
 {key:'aboutLine1',x:0,y:-1.94,scale:.145,angle:.025,tint:[.79,.75,.66]},
 {key:'aboutLine2',x:0,y:-2.19,scale:.145,angle:.025,tint:[.79,.75,.66]},
 {key:'aboutLine3',x:0,y:-2.44,scale:.145,angle:.025,tint:[.79,.75,.66]}
].map(Object.freeze));
export function saturnSectionView(p,cam,view,mouse=[0,0]){
 let x=p[0]-cam[0]+mouse[0]*.065,y=p[1]-cam[1]+mouse[1]*.045,d=-p[2]-cam[2];
 let a=view[0],vx=x*Math.cos(a)-d*Math.sin(a);d=x*Math.sin(a)+d*Math.cos(a);x=vx;
 a=view[1];let vy=y*Math.cos(a)-d*Math.sin(a);d=y*Math.sin(a)+d*Math.cos(a);y=vy;
 a=view[2];return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),d];
}
export const saturnSectionLens=(journey,view)=>[view[0],view[1],view[2],view[3]*(1.15-.27*smooth((journey-.20)/.38))];
// Conservative bounding sphere. Cull only when every vertex is behind near plane.
export const saturnSectionVisible=(cam,view,mouse)=>saturnSectionView([SATURN_CENTER[0],SATURN_CENTER[1],SECTION_Z],cam,view,mouse)[2]+4.5>=.15;
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
uniform vec3 origin,cameraOffset;uniform vec2 res,parallax;uniform vec4 view;uniform float scale,angle;
out vec3 n;
void main(){float c=cos(angle),s=sin(angle);vec3 q=pos*scale;q.xz=mat2(c,-s,s,c)*q.xz;n=normal;n.xz=mat2(c,-s,s,c)*n.xz;
q+=origin;q.xy+=parallax; q.xy-=cameraOffset.xy;q.z+=cameraOffset.z;
float d=-q.z;float vx=q.x*cos(view.x)-d*sin(view.x);d=q.x*sin(view.x)+d*cos(view.x);q.x=vx;
float vy=q.y*cos(view.y)-d*sin(view.y);d=q.y*sin(view.y)+d*cos(view.y);q.y=vy;
q.xy=vec2(cos(view.z)*q.x-sin(view.z)*q.y,sin(view.z)*q.x+cos(view.z)*q.y);
const float near=.15,far=400.;gl_Position=vec4(q.x*2.5*view.w*res.y/res.x,q.y*2.5*view.w,((far+near)/(far-near))*d-2.*far*near/(far-near),d);}`;
const fragment=`#version 300 es
precision highp float;in vec3 n;uniform vec3 tint;out vec4 outColor;
void main(){vec3 N=normalize(n),H=normalize(vec3(-.30,.36,.88));float lit=.44+.62*max(dot(N,normalize(vec3(-.55,.62,.62))),0.);outColor=vec4(tint*lit+pow(max(dot(N,H),0.),26.)*.30*(tint+.12),1.);}`;
export function createSaturnSection(gl,compile,type){
 const p=compile(vertex,fragment),u=Object.fromEntries(['origin','cameraOffset','res','parallax','view','scale','angle','tint'].map(n=>[n,gl.getUniformLocation(p,n)]));
 return {draw(w,h,cam,view,mouse,planetDrawn){if(!saturnSectionVisible(cam,view,mouse))return;
  gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  // Keep Saturn's own depth. Before the planet appears there is no usable depth, so clear it.
  if(!planetDrawn)gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(u.res,w,h);gl.uniform3fv(u.cameraOffset,cam);gl.uniform4fv(u.view,view);gl.uniform2f(u.parallax,mouse[0]*.065,mouse[1]*.045);
  for(const l of SATURN_LINES){const m=type[l.key];gl.uniform3fv(u.origin,[SATURN_CENTER[0]+l.x,SATURN_CENTER[1]+l.y,SECTION_Z]);gl.uniform1f(u.scale,l.scale*m.unit);gl.uniform1f(u.angle,l.angle);gl.uniform3fv(u.tint,l.tint);m.draw();}
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
 }};
}
