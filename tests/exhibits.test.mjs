import test from 'node:test';import assert from 'node:assert/strict';
import {tallZoom,TALL,EXHIBITS,exhibitItems,exhibitVisible,basicMeshes} from '../src/exhibits.js';
import {saturnSectionView as project} from '../src/saturnSection.js';
import {nextTravel,nextAttitude} from '../src/route3.js';import {marsTravel,marsAttitude} from '../src/route4.js';import {moonTravel,moonAttitude,earthTravel,earthAttitude,EARTH} from '../src/route5.js';import {orbitDescent,descentView} from '../src/route6.js';
import {letters,extruded,sets} from './aide.mjs';
const legs={2:[nextTravel,nextAttitude],3:[marsTravel,marsAttitude],4:[moonTravel,moonAttitude],5:[earthTravel,earthAttitude]};
const at=j=>{const n=Math.ceil(j),[t,a]=legs[n],q=j-n+1,cam=t(q);return {cam,view:a(q,cam)};};
const basic=Object.fromEntries(Object.entries(basicMeshes()).map(([k,a])=>[k,Array.from({length:a.length/6},(_,i)=>a.slice(i*6,i*6+6))]));
const corners=(name,o)=>(basic[o.key]||letters(name,o.key)).map(p=>{const [x,y,z]=[0,1,2].map(k=>p[k]*o.scale[k]),c=Math.cos(o.angle),s=Math.sin(o.angle);return [o.origin[0]+x*c+z*s,o.origin[1]+y,o.origin[2]-x*s+z*c];});
const stops={jupiter:2,mars:3,moon:4,earth:5};
for(const name of Object.keys(EXHIBITS))test(name+' : titres extrudés, tout tient dans l’image en 4:3, avec ou sans visuels',()=>{
 const {cam,view}=at(stops[name]);for(const key of Object.keys(sets[name]))assert.ok(extruded(letters(name,key)),key);
 for(const images of [[],[1,2,3,4]]){const items=exhibitItems(name,images);assert.equal(items.filter(o=>o.photo).length,images.length?EXHIBITS[name].frames.length:0);
  for(const o of items)for(const p of corners(name,o)){const [x,y,d]=project(p,cam,view);assert.ok(d>.15);assert.ok(Math.abs(x*2.5*view[3]/d/(4/3))<.99&&Math.abs(y*2.5*view[3]/d)<.99,`${name} hors cadre : ${o.key}`);if(name==='earth')assert.ok(Math.hypot(x,y)/d>2.1/Math.sqrt(6.5**2-2.1**2),'la Terre reste dégagée : '+o.key);}}
 assert.ok(exhibitVisible(name,cam,view));});
test('téléphone et tablette debout : chaque titre tient dans la largeur, sous le menu et hors de la planète',()=>{for(const a of [.46,.56,.75])for(const name of Object.keys(EXHIBITS)){const {cam,view}=at(stops[name]),z=view[3]*tallZoom(stops[name],a),items=exhibitItems(name,[1,2],true);assert.equal(items.length,3);
 for(const o of items)for(const p of corners(name,o)){const [x,y,d]=project(p,cam,view);assert.ok(Math.abs(x*2.5*z/d/a)<.99,`${name} ${o.key} largeur ${a}`);assert.ok(Math.abs(y*2.5*z/d)<.75,`${name} ${o.key} hauteur ${a} ${(y*2.5*z/d).toFixed(3)}`);}}
 for(let j=0;j<5;j+=.01)assert.ok(Math.abs(tallZoom(j+.01,.46)-tallZoom(j,.46))<.02);assert.ok(TALL<4/3);});
test('aucun cadre vide : sans visuel ni titre, rien n’est affiché',()=>{assert.equal(exhibitItems('jupiter',[]).filter(o=>o.id).length,0);assert.equal(exhibitItems('jupiter',[2]).filter(o=>o.photo).length,1);});
test('la caméra dépasse chaque panneau',()=>{assert.ok(!exhibitVisible('jupiter',at(2.45).cam,at(2.45).view));assert.ok(!exhibitVisible('mars',at(3.45).cam,at(3.45).view));for(const o of exhibitItems('earth',[1,2]))assert.ok(project(o.origin,orbitDescent(.46),descentView(.46,1))[2]<0);assert.ok(project(EARTH,at(4).cam,at(4).view)[0]>0);});
