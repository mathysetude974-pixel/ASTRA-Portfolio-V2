import assert from 'node:assert/strict';
import {marsTravel,marsAttitude,marsSpeed,MARS,MARS_STOP,MARS_START} from '../src/route4.js';
import {nextTravel,nextAttitude,JUPITER} from '../src/route3.js';
assert.deepEqual(marsTravel(0),nextTravel(1));assert.deepEqual(marsAttitude(0,marsTravel(0)),nextAttitude(1,nextTravel(1)));assert.deepEqual(marsTravel(1),MARS_STOP);assert.deepEqual(marsAttitude(1,MARS_STOP),[0,0,0,1]);
let last=-Infinity,min=Infinity;for(let i=0;i<=10000;i++){const p=i/10000,c=marsTravel(p),v=marsAttitude(p,c);assert.ok(c[2]>=last-1e-9);last=c[2];assert.ok(v.every(Number.isFinite));min=Math.min(min,Math.hypot(c[0]-JUPITER[0],c[1]-JUPITER[1],c[2]+JUPITER[2]));assert.ok(marsSpeed(p)>=0);}
assert.ok(min>2.5);assert.ok(marsTravel(MARS_START)[2]>-JUPITER[2]);assert.ok(MARS_STOP[2]<-MARS[2]);
for(const p of [.13,.16,.20,.23,.25,.35,.42,.50,.52,.55,.65,.71,.73]){const h=1e-6;const f=q=>[...marsTravel(q),...marsAttitude(q,marsTravel(q))];const l=f(p-h),m=f(p),r=f(p+h);assert.ok(Math.hypot(...m.map((v,i)=>(r[i]-2*v+l[i])/h))<.01);}
assert.ok(marsSpeed(0)<.1&&marsSpeed(1)<.1);console.log('10,001 Mars rail samples, Jupiter clearance',min.toFixed(2),'and centered Mars stop.');
