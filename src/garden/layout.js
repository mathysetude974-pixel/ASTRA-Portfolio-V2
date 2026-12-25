// The garden's single source of truth: relief, pond, paths, obstacles and points of interest.
// Metres, y up, visitor enters from the south (+z) looking north (-z). yaw 0 = north.
export const EYE=1.62,WATER=-.36,HALF=60;
import {LIMBS} from './branches.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}

// ---- Pond: smooth union of three lobes, minus a pine island. Negative inside the water.
const LOBES=[[-7,4,8.5],[4,1,9],[14,-7,6.5]];
export const ISLAND={x:-8.6,z:3.2,r:2.1};
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};
export function pondSDF(x,z){
 let d=1e9;for(const [a,b,r] of LOBES)d=smin(d,Math.hypot(x-a,z-b)-r,2.6);
 d+=(noise(x*.35+7,z*.35)-.5)*1.1;
 return Math.max(d,ISLAND.r-Math.hypot((x-ISLAND.x)*.85,z-ISLAND.z)+(noise(x*.9,z*.9)-.5)*.5);
}

// ---- Paths: Catmull-Rom splines sampled every ~0.5 m.
const PATH_POINTS=[
 {w:1.25,p:[[0,54],[0,46],[0,40],[-.6,33],[.8,27],[0,22]]},
 {w:1.0,p:[[0,22],[-1.6,18],[-2,14.6],[-2,12]]},
 {w:1.0,p:[[0,22],[-7,20.4],[-14,18.4],[-19.6,12.5],[-21,4],[-19.4,-4],[-20.4,-10],[-17.5,-16],[-12,-17.6],[-9.6,-13],[-7.4,-9.9]]},
 {w:1.0,p:[[-7.4,-9.9],[-2,-8.9],[3,-9.9],[6.6,-8.7]]},
 {w:1.0,p:[[13.8,.7],[16,3.2],[19,2.6],[22,-3.4],[23.2,-9],[23.6,-15],[26,-20.5],[28,-25.4],[29.4,-29]]},
 {w:.9,p:[[3,-9.9],[9.5,-15.6],[17,-17.4],[23.6,-15]]},
 {w:1.0,p:[[16,3.2],[17,9.6],[13.4,16.6],[7,21.2],[0,22]]}];
export const PATHS=PATH_POINTS.map(({w,p})=>{const out=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.5);
 for(let k=0;k<n;k++){const t=k/n;out.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)));}}out.push(p.at(-1));return {w,pts:out};});
// Signed distance to the nearest path edge (negative on the path).
export function pathSDF(x,z){let best=1e9;for(const {w,pts} of PATHS)for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)),d=Math.hypot(x-ax-dx*t,z-az-dz*t)-w;if(d<best)best=d;}return best;}

// ---- Oriented rectangles: built structures.
const box=(x,z,w,d,yaw=0)=>({x,z,w,d,c:Math.cos(yaw),s:Math.sin(yaw),yaw});
export const local=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return [dx*b.c+dz*b.s,-dx*b.s+dz*b.c];};
const inside=(b,x,z,m=0)=>{const [u,v]=local(b,x,z);return Math.abs(u)<b.w/2+m&&Math.abs(v)<b.d/2+m;};
export const boxSDF=(b,x,z)=>{const [u,v]=local(b,x,z),a=Math.abs(u)-b.w/2,c=Math.abs(v)-b.d/2;return Math.hypot(Math.max(a,0),Math.max(c,0))+Math.min(Math.max(a,c),0);};
export const ZEN=box(27.2,2.6,11,8.6);
export const PAVILION=box(-4,-15.4,8.4,6.4);
export const DECK=box(-2,10.2,6.4,5.2);
export const GALLERY=box(-13.6,23.4,9.4,1.5,.16);
export const BRIDGE={...box(10.19,-3.95,2.0,12.4,-Math.atan2(.625,.781)),rise:1.35};
export const GATE={x:28.6,z:-27,yaw:.42,r:1.45};
export const TORII={x:0,z:41};
const FLATS=[[ZEN,.05,2],[PAVILION,.12,2.2],[GALLERY,.1,2],[box(TORII.x,TORII.z,7,4),0,3]];

// ---- Boundary: superellipse; beyond it the hills rise and close the view.
export const edge=(x,z)=>Math.pow(((x-3)/36)**4+((z-11)/43)**4,.25);
export function heightAt(x,z){
 const e=edge(x,z);
 let h=(noise(x*.09+3,z*.09)-.5)*.9+(noise(x*.24,z*.24+9)-.5)*.22;
 h+=1.5*Math.exp(-((x+27)**2+(z-8)**2)/60)+1.7*Math.exp(-((x+24)**2+(z+17)**2)/90)+1.7*Math.exp(-((x-30)**2+(z+25)**2)/130)+1.3*Math.exp(-((x-9)**2+(z-30)**2)/46)+1.1*Math.exp(-((x+10)**2+(z-32)**2)/40);
 const onPath=smooth(2.4,-.3,pathSDF(x,z));h=mix(h,h*.55,onPath)-.05*onPath;
 for(const [b,y,m] of FLATS)h=mix(h,y,smooth(m,0,boxSDF(b,x,z)));
 const hill=smooth(.97,2.1,e);h+=hill*(17+9*noise(x*.03+1,z*.03+5))+smooth(.93,1.15,e)*1.3;
 const s=pondSDF(x,z);if(s<2.6){h=mix(h,-.12,smooth(2.6,.2,s));if(s<.35)h=mix(-.12,WATER-1.25+.25*noise(x*.5,z*.5),smooth(.35,-4.2,s)**.75);}
 return h;
}
export const bridgeHeight=v=>{const t=v/(BRIDGE.d/2);return .06+BRIDGE.rise*(1-t*t);};
// Walkable man-made surfaces, highest first.
export const SURFACES=[
 {id:'pont',box:BRIDGE,y:(u,v)=>bridgeHeight(v),kind:'bois'},
 {id:'terrasse',box:DECK,y:()=>.22,kind:'bois'},
 {id:'pavillon',box:PAVILION,y:()=>.62,kind:'bois'},
 {id:'marche',box:box(-4,-11.7,3.4,1.0),y:()=>.34,kind:'pierre'}];
const surfaceAt=(x,z)=>SURFACES.find(s=>inside(s.box,x,z,-.12));
export function groundAt(x,z){const s=surfaceAt(x,z);return s?s.box&&s.y(...local(s.box,x,z)):heightAt(x,z);}
export function footing(x,z){const s=surfaceAt(x,z);return s?s.kind:pathSDF(x,z)<0?'pierre':'mousse';}

// ---- Trees and large objects placed by hand for composition. s = scale, r = trunk obstacle.
export const TREES=[
 // Cherry garden: a loose arc west of the pond, some leaning over the water.
 ...[[-16.2,8.6,1.05],[-17.6,1.2,1.15],[-24.6,9.4,1.2],[-25,1.4,.95],[-15.4,14.2,.9],[-22.6,17.6,1.1],[-15.6,-4.6,.95],[-8.6,27.4,1.05],[-19.6,24,1.0],[-28.5,-3.6,1.05]].map(([x,z,s],i)=>({k:'cerisier',x,z,s,v:i%3})),
 ...[[4.6,14.2,.9],[4.4,29.2,1.1],[17.6,-14.4,.85],[21,16.8,1.0]].map(([x,z,s],i)=>({k:'cerisier',x,z,s,v:(i+1)%3})),
 // Maples: accents near the pavilion, the bridge and the lantern path.
 ...[[2.8,-13.6,1.0],[-10.6,-9.4,.85],[16.8,-1.6,.8],[20.4,9.4,.95],[10.6,12.8,.9],[33.6,-4.6,1.1],[26,-12.6,.9],[-6.2,34,1.0],[34.4,9.6,1.0]].map(([x,z,s],i)=>({k:'erable',x,z,s,v:i%2})),
 // Cloud-pruned pines.
 ...[[ISLAND.x-.2,ISLAND.z,.62],[5.4,34,.95],[-5.2,40.6,.9],[6.4,45,1.0],[8.2,-11.8,.8],[30.6,8.6,.8],[20.2,-21,1.0],[-11.6,-22.6,1.0],[33.2,-21.6,1.05],[-7,12.9,.7]].map(([x,z,s],i)=>({k:'pin',x,z,s,v:i%2}))];
const trunk={cerisier:.42,erable:.3,pin:.34};
export const LANTERNS=[
 {k:'kasuga',x:-2.5,z:36.4},{k:'kasuga',x:2.2,z:35.8},{k:'yukimi',x:-5.4,z:14.2},{k:'yukimi',x:6.6,z:-10.9},{k:'kasuga',x:-10.6,z:-13.2},{k:'yukimi',x:ISLAND.x+1.0,z:ISLAND.z+.9,s:.75},{k:'kasuga',x:25.7,z:-22.9},
 {k:'kasuga',x:18.9,z:8.1,step:0},{k:'kasuga',x:16.9,z:14,step:1},{k:'kasuga',x:11.2,z:20,step:2}];
// Two of the six sides are stone: turn the lit windows towards the path (for the steps, towards the arrival point of the lantern walk).
for(const l of LANTERNS){const e=.05,g=l.z>30?[-l.x,44-l.z]:l.step==null?[pathSDF(l.x-e,l.z)-pathSDF(l.x+e,l.z),pathSDF(l.x,l.z-e)-pathSDF(l.x,l.z+e)]:[8.6-l.x,20.6-l.z];l.yaw=l.k==='kasuga'?-Math.atan2(-g[1],g[0])-Math.PI/4:(l.x*3)%6;}
export const ROCKS=[];
{const r=rng(41);
 // Shore stones: a broken line, larger near the bridge, never uniform.
 for(let a=0;a<7000&&ROCKS.length<150;a++){const x=-18+r()*42,z=-16+r()*32,s=pondSDF(x,z);if(Math.abs(s+.12)>.32||inside(DECK,x,z,.5)||inside(BRIDGE,x,z,.3)||ROCKS.some(o=>Math.hypot(o.x-x,o.z-z)<.58))continue;ROCKS.push({x,z,s:.35+.9*r()**2,yaw:r()*6.28,v:Math.floor(r()*12),shore:true});}
 // Zen composition: three groups (7, 5, 3 in tradition, reduced to 3, 2, 2 here).
 for(const [x,z,s] of [[24.6,1.2,1.25],[25.7,2.0,.75],[24.2,2.4,.5],[29.2,4.4,1.05],[30.1,3.7,.6],[29.6,.2,.9],[30.4,.6,.45]])ROCKS.push({x,z,s,yaw:r()*6.28,v:Math.floor(r()*12),zen:true});
 for(const [x,z,s] of [[-3.8,30,1.3],[-4.7,30.8,.8],[5.8,24.6,1.2],[-23.4,-6.4,1.3],[-17.4,20.4,.9],[1.4,-12.2,.9],[19.8,-10.8,1.4],[20.6,-10,.8],[25.2,-24.6,1.2],[31.8,-25.8,1.35],[13.6,21.4,1.2],[-12.4,-11.6,1.0],[3.2,46.2,1.1],[-3.4,47,1.25]])ROCKS.push({x,z,s,yaw:r()*6.28,v:Math.floor(r()*12)});}
export const BAMBOO=[];
{const r=rng(7);for(let i=0;i<2600&&BAMBOO.length<330;i++){const x=-31+r()*24,z=-30+r()*28,p=pathSDF(x,z);const grove=smooth(13,7,Math.hypot((x+20)*.85,z+14));if(p<.55||r()>grove||edge(x,z)>1.06||inside(PAVILION,x,z,3)||Math.hypot(x+11.6,z+22.6)<2||BAMBOO.some(b=>Math.hypot(b.x-x,b.z-z)<.42))continue;BAMBOO.push({x,z,s:.75+r()*.5,yaw:r()*6.28,v:Math.floor(r()*3)});}}
export const SHRUBS=[];
{const r=rng(23);const put=(x,z,s)=>{const p=pathSDF(x,z);if(p<s*.62+.15||pondSDF(x,z)<s*.5||[ZEN,PAVILION,DECK,GALLERY,BRIDGE].some(b=>inside(b,x,z,s*.6+.3))||TREES.some(t=>Math.hypot(t.x-x,t.z-z)<.6)||LANTERNS.some(t=>Math.hypot(t.x-x,t.z-z)<s*.6+.4)||Math.hypot(x-GATE.x,z-GATE.z)<3.4||SHRUBS.some(o=>Math.hypot(o.x-x,o.z-z)<(o.s+s)*.42)||BAMBOO.some(b=>Math.hypot(b.x-x,b.z-z)<s*.4))return;SHRUBS.push({x,z,s,yaw:r()*6.28,v:Math.floor(r()*2),bloom:r()});};
 // Karikomi: clipped masses that hide the next view at each bend.
 for(const [x,z,n,sp] of [[-3.6,43.6,5,1.7],[3.8,43.4,5,1.7],[-4,25.6,6,2.2],[3.8,20,5,1.6],[-10.6,15.6,5,1.6],[-24,13,5,2],[-16.6,-1.6,4,1.4],[-8.2,-11.9,3,1],[1.8,-10.9,4,1.2],[18.2,-4.6,4,1.2],[20,5.8,4,1.2],[14.6,11.4,5,1.7],[19.4,13,5,1.7],[25.4,-17,5,1.8],[30.8,-20.8,5,1.7],[7.6,24.6,6,2.2],[14.6,-19.6,6,2],[33.6,3,5,1.6],[27.4,9.6,6,1.8],[27.6,-4.2,5,1.6],[-11.4,20.8,3,1]])for(let i=0;i<n*3;i++){const a=r()*6.28,d=Math.sqrt(r())*sp;put(x+Math.cos(a)*d,z+Math.sin(a)*d,.8+r()*1.0);}
 for(let a=0;a<6.283;a+=.021){const c=Math.cos(a),s=Math.sin(a),k=(.93+.05*r())/Math.pow(c**4+s**4,.25);put(3+36*c*k,11+43*s*k,1.3+r()*1.2);}}

// ---- Dressing: no effect on where the visitor can stand, except what is already in OBSTACLES.
// Low bamboo fences: x, z, heading, number of 1.8 m modules.
export const FENCES=[[-2.35,51.4,-1.52,5],[2.35,51.4,-1.62,5],[-16.9,-19.2,.62,3],[23.9,-19.6,-1.02,2]];
// Wooden name boards, facing the visitor (yaw: board normal towards +z when 0).
export const SIGNS=[{id:'accueil',x:2.55,z:44.9,yaw:.62},{id:'e0',x:19.9,z:7.1,yaw:.71},{id:'e1',x:17.9,z:15.1,yaw:1.31},{id:'e2',x:12.4,z:21.2,yaw:1.73}];

// ---- Obstacles.
const OBSTACLES=[...LIMBS.map(([x,z])=>({x,z,r:.34})),
 ...TREES.map(t=>({x:t.x,z:t.z,r:trunk[t.k]*t.s+.28})),...LANTERNS.map(l=>({x:l.x,z:l.z,r:l.k==='kasuga'?.55:.6})),
 ...ROCKS.filter(o=>o.s>.55&&!o.zen).map(o=>({x:o.x,z:o.z,r:o.s*.62+.2})),...BAMBOO.map(b=>({x:b.x,z:b.z,r:.3})),...SHRUBS.map(s=>({x:s.x,z:s.z,r:s.s*.44+.22})),
 ...SIGNS.map(s=>({x:s.x,z:s.z,r:.5})),...FENCES.flatMap(([x,z,a,k])=>Array.from({length:k*3},(_,i)=>({x:x+Math.cos(a)*(i*.6-.6),z:z+Math.sin(a)*(i*.6-.6),r:.38}))),
 {x:TORII.x-2.05,z:TORII.z,r:.55},{x:TORII.x+2.05,z:TORII.z,r:.55}];
const at=(b,u,v)=>[b.x+u*b.c-v*b.s,b.z+u*b.s+v*b.c];
const sub=(b,u,v,w,d)=>box(...at(b,u,v),w,d,b.yaw);
const gate=box(GATE.x,GATE.z,1,1,GATE.yaw);
export const WALLS=[ZEN,GALLERY,sub(PAVILION,0,-3.1,8.4,.35),sub(PAVILION,4.1,-1.2,.35,4.1),sub(PAVILION,-4.1,-2.2,.35,2.1),sub(PAVILION,0,-1.5,1.7,.9),...[-3.9,3.9].map(u=>sub(PAVILION,u,2.9,.3,.3)),
 sub(gate,-3.1,0,3.3,.7),sub(gate,3.1,0,3.3,.7),sub(DECK,0,-2.55,6.4,.2)];
const CELL=4,grid=new Map();for(const o of OBSTACLES)for(let i=Math.floor((o.x-o.r)/CELL);i<=Math.floor((o.x+o.r)/CELL);i++)for(let j=Math.floor((o.z-o.r)/CELL);j<=Math.floor((o.z+o.r)/CELL);j++){const k=i*1000+j;(grid.get(k)??grid.set(k,[]).get(k)).push(o);}
export function canStand(x,z){
 if(!(edge(x,z)<.925||Math.hypot(x-GATE.x,z-GATE.z)<3.5))return false;
 if(pondSDF(x,z)<.42&&!surfaceAt(x,z))return false;
 for(const w of WALLS)if(inside(w,x,z,.3))return false;
 for(const o of grid.get(Math.floor(x/CELL)*1000+Math.floor(z/CELL))||[])if((x-o.x)**2+(z-o.z)**2<o.r*o.r)return false;
 return true;
}
// One movement step: go straight if free, otherwise slide along the obstacle.
export function step(p,vx,vz,dt){
 const len=Math.hypot(vx,vz)*dt;if(len<1e-6)return p;const a=Math.atan2(vz,vx),y=groundAt(p.x,p.z);
 for(const t of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4]){const l=len*Math.cos(t),x=p.x+Math.cos(a+t)*l,z=p.z+Math.sin(a+t)*l;if(canStand(x,z)&&Math.abs(groundAt(x,z)-y)<.42)return {x,z};}
 return p;
}
// Crossing the moon gate, from the garden side.
export const throughGate=(a,b)=>{const p=local(gate,a.x,a.z),q=local(gate,b.x,b.z);return p[1]>0&&q[1]<=0&&Math.abs(q[0])<GATE.r;};

export const START={x:0,z:49.5,yaw:0};
// view = where the visitor stands when jumping there; look = heading that frames the place.
export const POIS=[
 {id:'about',title:'À propos',place:'Pavillon',x:-4,z:-14,r:4.4,view:[-4.6,-8.4],look:[-4,-15.4]},
 {id:'skills',title:'Compétences',place:'Jardin sec',x:20.4,z:2.6,r:3,view:[20,2.4],look:[27.2,2.6]},
 {id:'projects',title:'Projets',place:'Galerie',x:-13.2,z:20.6,r:3.4,view:[-12.8,18.4],look:[-13.6,23.4]},
 {id:'experience',title:'Parcours',place:'Sentier des lanternes',x:15,z:13.4,r:5.2,view:[8.6,20.6],look:[14.2,16.4]},
 {id:'contact',title:'Contact',place:'Terrasse sur l’eau',x:-2,z:10.6,r:3.1,view:[-2,11.8],look:[-1,-6]}
].map(p=>({...p,yaw:Math.atan2(p.look[0]-p.view[0],-(p.look[1]-p.view[1]))}));
export const poiAt=(x,z)=>{let best=null,d=1;for(const p of POIS){const q=Math.min(Math.hypot(x-p.x,z-p.z)/p.r,Math.hypot(x-p.view[0],z-p.view[1])/1.6);if(q<d){d=q;best=p;}}return best;};

// Stepping stones laid on the narrower paths.
export const STEPS=[];
{const r=rng(17);for(const [a,b,k,w] of [[[0,21.4],[-2,13.4],13,.1],[[3.6,-10.6],[16.6,-17.2],22,.12],[[-9.6,-12.6],[-7.4,-9.9],5,.08],[[-13.2,20.2],[-13.4,21.8],3,.2]])for(let i=0;i<k;i++){const t=(i+.5)/k,x=mix(a[0],b[0],t),z=mix(a[1],b[1],t);
 // Snap to the path centre so the stones follow its curve.
 let bx=x,bz=z,best=1e9;for(let u=-16;u<=16;u++)for(let v=-16;v<=16;v++){const px=x+u*.12,pz=z+v*.12,d=pathSDF(px,pz)+Math.hypot(u,v)*.004;if(d<best){best=d;bx=px;bz=pz;}}
 if(STEPS.some(s=>Math.hypot(s.x-bx,s.z-bz)<.55))continue;STEPS.push({x:bx+(r()-.5)*w*2,z:bz+(r()-.5)*w*2,yaw:r()*6.28});}}
