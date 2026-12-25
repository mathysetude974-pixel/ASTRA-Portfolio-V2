// Titles and framed works floating beside Jupiter, Mars, the Moon and the Earth.
// Positions are fixed in space: only the camera moves. A frame with no image becomes a small name plate, or disappears if it has no title.
import {JUPITER} from './route3.js';
import {MARS} from './route4.js';
import {MOON,EARTH} from './route5.js';
import {saturnSectionView as project} from './saturnSection.js';
export const EXHIBITS={
 jupiter:{at:JUPITER,reach:4.5,folder:'photos',size:[1.27,.88],image:[1.235,.845,0],edge:[.58,.42,.23],fill:[.045,.05,.075],line:null,
  lines:[{key:'label',y:1.99,z:.15,scale:.083,tint:[.76,.53,.37]},{key:'title',y:1.65,z:.15,scale:.29,tint:[.94,.87,.79]},{key:'tagline',y:-1.85,z:.15,scale:.13,tint:[.78,.71,.64]}],
  frames:[{id:1,x:-2.04,y:.61,z:.02,angle:-.13},{id:2,x:2.04,y:.61,z:-.16,angle:.13},{id:3,x:-2.04,y:-.61,z:-.28,angle:-.13},{id:4,x:2.04,y:-.61,z:.02,angle:.13}]},
 mars:{at:MARS,reach:3.1,folder:'design',size:[1.16,1.70],image:[1.04,.91,.10],edge:[.54,.35,.23],fill:[.040,.036,.046],line:[.73,.49,.30],text:[.075,.046],plate:.50,titleTint:[.98,.91,.77],descTint:[.83,.78,.73],
  lines:[{key:'label',y:1.59,z:-.20,scale:.073,tint:[.86,.44,.31]},{key:'title',y:1.29,z:-.20,scale:.26,tint:[.98,.86,.76]},{key:'tagline',y:-1.42,z:-.20,scale:.13,tint:[.86,.69,.58]}],
  frames:[{id:1,x:-1.73,y:0,z:-.18,angle:-.11,title:'graphic',desc:'desc1'},{id:2,x:1.73,y:0,z:-.36,angle:.11,title:'ui',desc:'desc2'}]},
 moon:{at:MOON,reach:2.7,folder:'web',size:[1.26,1.00],image:[1.14,.56,.125],edge:[.40,.48,.58],fill:[.030,.040,.060],line:[.65,.77,.91],text:[.092,.054],plate:.48,titleTint:[.94,.94,.90],descTint:[.75,.82,.90],
  lines:[{key:'label',y:1.62,z:-.18,scale:.071,tint:[.65,.76,.89]},{key:'title',x:-.12,y:1.35,z:-.18,scale:.235,tint:[.91,.95,1.]},{key:'tagline',y:-1.38,z:-.18,scale:.122,tint:[.74,.82,.91]}],
  frames:[{id:1,x:-1.57,y:.40,z:-.10,angle:-.08,title:'graphic',desc:'desc1'},{id:2,x:-1.57,y:-.40,z:-.25,angle:.08,title:'ui',desc:'desc2'}]},
 earth:{at:EARTH,reach:2.0+3.1,folder:'creative',size:[.48,.66],image:[.445,.40,.09],edge:[.25,.42,.39],fill:[.026,.050,.054],line:[.60,.83,.72],text:[.032,.0225],plate:.21,titleTint:[.94,.96,.90],descTint:[.75,.87,.82],
  lines:[{key:'label',tall:[1.86,.062],x:-1.42,y:.745,z:3.1,scale:.030,tint:[.65,.81,.76]},{key:'title',tall:[1.67,.150],x:-1.42,y:.640,z:3.1,scale:.070,tint:[.90,.97,.94]},{key:'tagline',tall:[1.47,.105],x:-1.42,y:.545,z:3.1,scale:.050,tint:[.72,.85,.81]}],
  frames:[{id:1,x:-1.48,y:.02,z:3.1,angle:.05,title:'graphic',desc:'desc1'},{id:2,x:1.48,y:.02,z:3.1,angle:-.05,title:'ui',desc:'desc2'}]}};
// Upright screens: half-width each stop needs, from the galaxy to the Earth, and the zoom that fits it (.82: clear of the two-line menu).
export const TALL=1.25,WIDTHS=[0,1.0,.53,.58,.80,1.16];
export function tallZoom(journey,aspect){const k=i=>i?Math.min(i>4?.54:.82,aspect/WIDTHS[i]):1,i=Math.min(4,Math.floor(journey)),q=Math.min(1,journey-i),e=q*q*(3-2*q);return k(i)+(k(i+1)-k(i))*e;}
export const exhibitVisible=(name,cam,view,mouse=[0,0])=>project(EXHIBITS[name].at,cam,view,mouse)[2]+EXHIBITS[name].reach>=.15;
// tall: upright screen. Side frames have no room there (the sheets hold the same content) and side titles move above the planet.
export function exhibitItems(name,images=[],tall=false){
 const e=EXHIBITS[name],at=(x,y,z)=>[e.at[0]+x,e.at[1]+y,e.at[2]+z],items=e.lines.map(l=>{const up=tall&&l.tall,k=up?up[1]:l.scale;return {key:l.key,tint:l.tint,origin:up?at(0,up[0],l.z):at(l.x||0,l.y,l.z),scale:[k,k,k],angle:0};});if(tall)return items;
 for(const f of e.frames){const photo=images.includes(f.id);if(!photo&&!f.title)continue;const c=Math.cos(f.angle),s=Math.sin(f.angle),[W,full]=e.size,H=photo?full:e.plate,k=W*.9;
  const add=(key,x,y,z,scale,tint,id=0)=>items.push({key,origin:at(f.x+x*c+z*s,f.y+y,f.z-x*s+z*c),scale,angle:f.angle,tint,photo:id,id:f.id});
  const d=W*.08;add('box',0,0,-d*.4,[W,H,d],e.edge);add('box',0,0,W*.013,[W-d*.5,H-d*.5,W*.02],e.fill);
  if(e.line)for(const q of [-1,1])add('box',0,q*(H/2-W*.055),W*.03,[k,W*.007,W*.012],e.line);
  if(photo)add('plane',0,e.image[2],W*.027,[e.image[0],e.image[1],1],[1,1,1],f.id);
  if(f.title){const [a,b]=e.text,y=photo?-full/2+W*.27:H*.10;add(f.title,0,y,W*.036,[a,a,a],e.titleTint);add(f.desc,0,y-a*1.75,W*.036,[b,b,b],e.descTint);}}
 return items;}
export function basicMeshes(){const face=(out,a,b,c,d,n)=>{for(const v of [a,b,c,a,c,d])out.push(...v,...n);},box=[],plane=[],q=(x,y,z)=>[x/2,y/2,z/2];
 for(const s of [-1,1]){face(box,q(-s,-1,s),q(s,-1,s),q(s,1,s),q(-s,1,s),[0,0,s]);face(box,q(s,-1,s),q(s,-1,-s),q(s,1,-s),q(s,1,s),[s,0,0]);face(box,q(-1,s,s),q(1,s,s),q(1,s,-s),q(-1,s,-s),[0,s,0]);}
 face(plane,q(-1,-1,0),q(1,-1,0),q(1,1,0),q(-1,1,0),[0,0,1]);return {box,plane};}
const vertex=`#version 300 es
precision highp float;layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
uniform vec3 origin,cameraOffset,scale;uniform vec2 res,parallax;uniform vec4 view;uniform float angle;out vec3 n,w;out vec2 uv;
void main(){float c=cos(angle),s=sin(angle);vec3 q=pos*scale;q.xz=vec2(c*q.x+s*q.z,-s*q.x+c*q.z);n=normal;n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);uv=vec2(pos.x+.5,.5-pos.y);
q+=origin;q.xy+=parallax-cameraOffset.xy;q.z+=cameraOffset.z;w=q;
float d=-q.z;float vx=q.x*cos(view.x)-d*sin(view.x);d=q.x*sin(view.x)+d*cos(view.x);q.x=vx;float vy=q.y*cos(view.y)-d*sin(view.y);d=q.y*sin(view.y)+d*cos(view.y);q.y=vy;q.xy=vec2(cos(view.z)*q.x-sin(view.z)*q.y,sin(view.z)*q.x+cos(view.z)*q.y);
const float near=.15,far=600.;gl_Position=vec4(q.x*2.5*view.w*res.y/res.x,q.y*2.5*view.w,((far+near)/(far-near))*d-2.*far*near/(far-near),d);}`;
const fragment=`#version 300 es
precision highp float;in vec3 n,w;in vec2 uv;uniform vec3 tint;uniform float alpha;uniform int usePhoto;uniform sampler2D photo;uniform vec2 fit;out vec4 outColor;
void main(){if(usePhoto==1){vec2 p=(uv-.5)*fit+.5;outColor=vec4(texture(photo,p).rgb,alpha);return;}vec3 N=normalize(n),V=normalize(-w),L=normalize(vec3(-.55,.62,.62));float lit=.44+.62*max(dot(N,L),0.),edge=pow(max(dot(N,normalize(L+V)),0.),26.);outColor=vec4(tint*lit+edge*.30*(tint+.12),alpha);}`;
export function createExhibits(gl,compile,type,images={}){
 const p=compile(vertex,fragment),u=Object.fromEntries(['origin','cameraOffset','res','parallax','view','scale','angle','tint','usePhoto','photo','fit','alpha'].map(k=>[k,gl.getUniformLocation(p,k)]));
 const basic=Object.fromEntries(Object.entries(basicMeshes()).map(([k,a])=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);}return [k,{unit:1,draw(){gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,a.length/6);}}];}));
 const photos={},sections=Object.fromEntries(Object.keys(EXHIBITS).map(n=>[n,[false,true].map(tall=>exhibitItems(n,images[EXHIBITS[n].folder],tall))]));
 // Works are cropped to fill their frame.
 const ready=Promise.all(Object.values(EXHIBITS).flatMap(e=>(images[e.folder]||[]).map(async id=>{const r=await fetch(`/${e.folder}/0${id}.jpg`);if(!r.ok)return;const im=await createImageBitmap(await r.blob()),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);const a=im.width/im.height/(e.image[0]/e.image[1]);photos[e.folder+id]={t,fit:[Math.min(1,1/a),Math.min(1,a)]};im.close();})));
 return {ready,draw(name,w,h,cam,view,mouse,planetDrawn,alpha=1){if(alpha<=0||!exhibitVisible(name,cam,view,mouse))return;gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);if(alpha<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}else gl.disable(gl.BLEND);if(!planetDrawn)gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(u.res,w,h);gl.uniform3fv(u.cameraOffset,cam);gl.uniform4fv(u.view,view);gl.uniform2f(u.parallax,mouse[0]*.065,mouse[1]*.045);gl.uniform1i(u.photo,0);gl.uniform1f(u.alpha,alpha);gl.activeTexture(gl.TEXTURE0);
  for(const o of sections[name][+(w/h<TALL)]){const m=basic[o.key]||type[name][o.key],photo=photos[EXHIBITS[name].folder+o.photo];if(o.photo&&!photo)continue;gl.uniform3fv(u.origin,o.origin);gl.uniform3f(u.scale,o.scale[0]*m.unit,o.scale[1]*m.unit,o.scale[2]*m.unit);gl.uniform1f(u.angle,o.angle);gl.uniform3fv(u.tint,o.tint);gl.uniform1i(u.usePhoto,+!!photo);if(photo){gl.bindTexture(gl.TEXTURE_2D,photo.t);gl.uniform2fv(u.fit,photo.fit);}m.draw();}
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);}};
}
