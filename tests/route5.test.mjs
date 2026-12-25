import assert from 'node:assert/strict';
import {moonTravel,earthTravel,moonAttitude,earthAttitude,moonSpeed,earthSpeed,MOON,EARTH,MOON_STOP,EARTH_STOP} from '../src/route5.js';
import {marsTravel,marsAttitude,MARS} from '../src/route4.js';
assert.deepEqual(moonTravel(0),marsTravel(1));assert.deepEqual(moonAttitude(0,moonTravel(0)),marsAttitude(1,marsTravel(1)));assert.deepEqual(moonTravel(1),MOON_STOP);assert.deepEqual(earthTravel(0),MOON_STOP);assert.deepEqual(earthAttitude(0,MOON_STOP),moonAttitude(1,MOON_STOP));assert.deepEqual(earthTravel(1),EARTH_STOP);assert.deepEqual(earthAttitude(1,EARTH_STOP),[0,0,0,1]);
for(const [f,a,s,body,min,knots] of [[moonTravel,moonAttitude,moonSpeed,MARS,2.5,[.23,.42,.72]],[earthTravel,earthAttitude,earthSpeed,MOON,1.1,[.42]]]){let last=-Infinity;for(let i=0;i<=10000;i++){const p=i/10000,c=f(p);assert.ok(c[2]>=last-1e-9);last=c[2];assert.ok(a(p,c).every(Number.isFinite));assert.ok(Math.hypot(c[0]-body[0],c[1]-body[1],c[2]+body[2])>min);assert.ok(s(p)>=0);}assert.ok(s(0)<.1&&s(1)<.1);for(const p of knots){const h=1e-6,l=f(p-h),m=f(p),r=f(p+h);assert.ok(Math.hypot(...m.map((v,i)=>(r[i]-2*v+l[i])/h))<.01);}}
// Project Earth bounding sphere from Moon stop at 16:9 and ensure separation and frame margins.
const dx=EARTH[0]-MOON_STOP[0],dy=EARTH[1]-MOON_STOP[1],d=-EARTH[2]-MOON_STOP[2],r=2.1*1.012,aspect=16/9;
assert.ok(2.5*(dx+r)/(d-r)/aspect<1);assert.ok(2.5*(dy+r)/(d-r)<1);assert.ok(Math.hypot(dx,dy)>r+.83);
console.log('20,002 rail samples, continuous stops, centered Moon and Earth, pair framing.');
