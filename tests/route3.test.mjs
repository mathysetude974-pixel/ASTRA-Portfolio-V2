import assert from 'node:assert/strict';
import {nextTravel,nextAttitude,nextSpeed,JUPITER,JUPITER_START} from '../src/route3.js';
import {SATURN_STOP,travel,attitude} from '../src/route.js';
assert.deepEqual(nextTravel(0),SATURN_STOP);
assert.deepEqual(nextTravel(0),travel(1,[1,0,0],5));
assert.deepEqual(nextAttitude(0,nextTravel(0)),attitude(1,[1,0,0],5,SATURN_STOP));assert.deepEqual(nextAttitude(0,nextTravel(0)),[0,0,0,1]);
assert.deepEqual(nextTravel(1),[10.8,.15,157]);assert.deepEqual(nextAttitude(1,nextTravel(1)),[0,0,0,1]);
let min=Infinity;let z=0;for(let i=0;i<=10000;i++){const p=i/10000,c=nextTravel(p),v=nextAttitude(p,c);assert.ok(c[2]>=z-1e-9);z=c[2];assert.ok(v.every(Number.isFinite));min=Math.min(min,Math.hypot(c[0]-2.65,c[1]-.08,c[2]-80));assert.ok(nextSpeed(p)>=0);}
assert.ok(min>2.45,`Saturn clearance ${min}`);assert.ok(nextTravel(JUPITER_START)[2]>85);
for(const p of [.16,.20,.24,.42,.44,.52,.65,.70,.75]){const h=1e-6;const f=q=>[...nextTravel(q),...nextAttitude(q,nextTravel(q))];const l=f(p-h),m=f(p),r=f(p+h);assert.ok(Math.hypot(...m.map((v,i)=>(r[i]-2*v+l[i])/h))<.01);}
assert.ok(nextSpeed(0)<.1&&nextSpeed(1)<.1);console.log('10,001 rail samples: continuous joins, safe Saturn clearance',min.toFixed(2),'and final Jupiter framing.');
