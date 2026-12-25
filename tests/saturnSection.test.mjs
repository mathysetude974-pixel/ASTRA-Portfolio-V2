import assert from 'node:assert/strict';
import {SATURN_LINES,SECTION_Z,saturnSectionView,saturnSectionLens,saturnSectionVisible} from '../src/saturnSection.js';
import {tallZoom} from '../src/exhibits.js';
import {letters,extruded,sets} from './aide.mjs';
import {SATURN_CENTER,SATURN_STOP,travel,attitude,galaxyCamera} from '../src/route.js';
import {nextTravel,nextAttitude} from '../src/route3.js';
const base=galaxyCamera(18,16/9),target=[.3,.2,0],origin=[SATURN_CENTER[0],SATURN_CENTER[1],SECTION_Z];
const at=j=>{const cam=j<=1?travel(j,target,base):nextTravel(j-1);const view=saturnSectionLens(j,j<=1?attitude(j,target,base,cam):nextAttitude(j-1,cam));return {cam,view};};
for(const l of SATURN_LINES){const v=letters('saturn',l.key);assert.ok(v.length>0&&extruded(v),'extruded surfaces');for(const p of v)assert.ok(Math.hypot(p[0]*l.scale+l.x,p[1]*l.scale+l.y,p[2]*l.scale)<4.5);}
for(const aspect of [16/9,16/10,4/3])for(const l of SATURN_LINES){const {cam,view}=at(1);const width=sets.saturn[l.key].width*l.scale;for(const x of [-width/2,width/2])for(const y of [-l.scale/2,l.scale/2]){const [vx,vy,d]=saturnSectionView([origin[0]+l.x+x,origin[1]+l.y+y,origin[2]],cam,view);assert.ok(Math.abs(vx*2.5*view[3]/d/aspect)<.99&&Math.abs(vy*2.5*view[3]/d)<.99,`frame ${l.key} ${aspect}`);}}
for(const aspect of [.46,.75])for(const l of SATURN_LINES){const {cam,view}=at(1),z=view[3]*tallZoom(1,aspect);for(const p of letters('saturn',l.key)){const [vx,vy,d]=saturnSectionView([origin[0]+l.x+p[0]*l.scale,origin[1]+l.y+p[1]*l.scale,origin[2]],cam,view);assert.ok(Math.abs(vx*2.5*z/d/aspect)<.99,`debout ${l.key} ${aspect} : ${vx*2.5*z/d/aspect}`);assert.ok(Math.abs(vy*2.5*z/d)<.9);}}
const depth=j=>{const {cam,view}=at(j);return saturnSectionView(origin,cam,view)[2];};
assert.ok(depth(.85)>depth(1));assert.ok(depth(1)>depth(1.25));assert.ok(depth(1.4)<0);assert.equal(saturnSectionVisible(at(1.48).cam,at(1.48).view,[0,0]),false);assert.ok(saturnSectionVisible(at(1).cam,at(1).view,[0,0]));
assert.deepEqual(at(1).cam,SATURN_STOP);
console.log('Saturne : 5 maillages extrudés, cadrage 4:3 à 16:9, ancrage, rapprochement et franchissement de la caméra vérifiés.');
