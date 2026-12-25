import assert from 'node:assert/strict';
import {landing,orbitDescent,descentView,GARDEN_STOP,LAND_SWITCH} from '../src/route6.js';
import {EARTH_STOP} from '../src/route5.js';
assert.deepEqual(orbitDescent(0),EARTH_STOP);
assert.deepEqual(descentView(0,1),[0,0,0,1]);
assert.deepEqual(landing(1).eye,GARDEN_STOP);
let previous=Infinity;
for(let i=0;i<=10000;i++){
 const p=LAND_SWITCH+(1-LAND_SWITCH)*i/10000,c=landing(p);
 assert.ok(c.eye[1]<=previous+1e-8&&c.eye[1]>=GARDEN_STOP[1]-1e-8);previous=c.eye[1];
 for(const v of [c.right,c.up,c.forward])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-9);
 const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
 assert.ok(Math.abs(dot(c.right,c.up))<1e-9&&Math.abs(dot(c.right,c.forward))<1e-9&&Math.abs(dot(c.up,c.forward))<1e-9);
}
console.log('10001 points de descente : altitude décroissante, repère orthonormal, arrêt sur le chemin.');
