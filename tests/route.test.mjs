import assert from 'node:assert/strict';
import {galaxyPoint,galaxyCamera,travel,attitude,SATURN_START,SATURN_Z,SATURN_STOP,SATURN_CENTER,forwardSpeed,scrollStep} from '../src/route.js';
const base=[1.040216466,-.008446659,.145786146];
function project(x,y,d,[yaw,pitch,bank,lens]){
 [x,d]=[x*Math.cos(yaw)-d*Math.sin(yaw),x*Math.sin(yaw)+d*Math.cos(yaw)];
 [y,d]=[y*Math.cos(pitch)-d*Math.sin(pitch),y*Math.sin(pitch)+d*Math.cos(pitch)];
 return [(x*Math.cos(bank)-y*Math.sin(bank))*lens/d,(x*Math.sin(bank)+y*Math.cos(bank))*lens/d,d];
}
let n=0; const norm=v=>Math.hypot(...v);
for(const t of [14,20,30,60,120,250])for(const a of [.5,.75,1,1.777,2.4])for(const mouse of [[0,0],[-1,1],[1,-1]]){
 const target=galaxyPoint(base,t,mouse),cam=galaxyCamera(t,a);
 assert.deepEqual(travel(0,target,cam),[0,0,0]);
 assert.deepEqual(attitude(0,target,cam,[0,0,0]),[0,0,0,1]);
 for(const p of [.20,.22,.24]){
  const pos=travel(p,target,cam),view=attitude(p,target,cam,pos),pr=project(target[0]-pos[0],target[1]-pos[1],cam-target[2]-pos[2],view);
  assert.ok(Math.abs(pr[0])<1e-9&&Math.abs(pr[1])<1e-9&&pr[2]>0);
 }
 assert.ok(cam-travel(SATURN_START,target,cam)[2]<-1.95);
 assert.ok(travel(1,target,cam).every((v,i)=>Math.abs(v-SATURN_STOP[i])<1e-9));
 assert.ok(norm(attitude(1,target,cam,SATURN_STOP).slice(0,3))<1e-9);
 const stop=travel(1,target,cam), pr=project(SATURN_CENTER[0]-stop[0],SATURN_CENTER[1]-stop[1],-SATURN_Z-stop[2],attitude(1,target,cam,stop));
 assert.ok(Math.hypot(pr[0],pr[1])<1e-9);
 let prior=0;for(let i=0;i<=1000;i++){const p=i/1000,pos=travel(p,target,cam);assert.ok(pos[2]>=prior-1e-9);assert.ok(attitude(p,target,cam,pos).every(Number.isFinite));prior=pos[2];}
 // Verify velocity continuity across all internal joins and the camera's
 // position/angle derivatives at the handoffs (fixed model time).
 const h=1e-5;
 for(const p of [.135,.18,.20,.24,.25,.46,.48,.57,.58,.61,.62,.76,.90]){
  const sample=q=>{const pos=travel(q,target,cam);return [...pos,...attitude(q,target,cam,pos)];};
  const l=sample(p-h),m=sample(p),r=sample(p+h);
  assert.ok(norm(m.map((v,i)=>(r[i]-2*v+l[i])/h))<.03);
 }
 n++;
}
let last=0;for(let i=0;i<=1000;i++){const p=i/1000,v=forwardSpeed(p);assert.ok(v>=0);if(p<=.58)assert.ok(v>=last-1e-9);else assert.ok(v<=last+1e-9);last=v;}
assert.equal(forwardSpeed(0),0);assert.equal(forwardSpeed(1),0);
for(const fps of [30,60,120,144]){let pos=0,v=0;for(let i=0;i<fps*2;i++){[pos,v]=scrollStep(pos,v,1,1/fps);assert.ok(pos>=0&&pos<=1);}assert.ok(pos>.999);for(let i=0;i<fps*2;i++){[pos,v]=scrollStep(pos,v,0,1/fps);assert.ok(pos>=0&&pos<=1);}assert.ok(pos<.001);}
let [pos,v]=scrollStep(0,0,1,.15);const before=v;[pos,v]=scrollStep(pos,v,0,1/120);assert.ok(v>0&&v<before); // no velocity jump on reversal
console.log(`${n} configurations: optical lock, separated Saturn, continuous camera derivatives and monotone acceleration; scroll motor tested at 30/60/120/144 Hz`);
