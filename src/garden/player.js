// Free walk in the garden: acceleration, slopes, collisions, steps. No DOM and no rendering here.
import {EYE,START,GATE,groundAt,footing,step,throughGate,pondSDF} from './layout.js';
const WALK=2.7,RUN=4.8,STRIDE=.78,PITCH=1.2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createPlayer(){
 const s={x:0,z:0,y:0,yaw:0,pitch:0,vx:0,vz:0,push:0,walked:0,bob:0,turn:null};
 const place=(x,z,yaw,pitch=-.03)=>Object.assign(s,{x,z,y:groundAt(x,z),yaw,pitch,vx:0,vz:0,push:0,turn:null});
 place(START.x,START.z,START.yaw);
 return {state:s,place,
  look(dx,dy){s.turn=null;s.yaw+=dx;s.pitch=clamp(s.pitch+dy,-PITCH,PITCH);},
  // Wheel: a short glide along the line of sight.
  glide(metres){s.push=clamp(s.push+metres,-5,5);},
  stop(){s.vx=s.vz=s.push=0;},
  get speed(){return Math.hypot(s.vx,s.vz);},
  // input: forward, side (-1..1), run. Returns what happened during the frame.
  update(dt,{forward=0,side=0,run=false}={}){
   const events={step:null,gate:false},f=[Math.sin(s.yaw),-Math.cos(s.yaw)],r=[Math.cos(s.yaw),Math.sin(s.yaw)];
   let l=Math.hypot(forward,side);if(l>1){forward/=l;side/=l;}
   if(l>.01)s.push=0;else if(Math.abs(s.push)>.02){forward=clamp(s.push*1.1,-1.35,1.35);}else s.push=0;
   const top=run?RUN:WALK,k=1-Math.exp(-dt*(l>.01||s.push?6.5:9));
   s.vx+=((f[0]*forward+r[0]*side)*top-s.vx)*k;s.vz+=((f[1]*forward+r[1]*side)*top-s.vz)*k;
   if(l<=.01&&!s.push&&Math.hypot(s.vx,s.vz)<.02)s.vx=s.vz=0;
   // Short sub-steps: nothing can be crossed, even after a slow frame.
   const n=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vz)*dt/.09));let done=0;
   for(let i=0;i<n;i++){const from={x:s.x,z:s.z},to=step(from,s.vx,s.vz,dt/n),d=Math.hypot(to.x-from.x,to.z-from.z);if(!d){s.vx*=.5;s.vz*=.5;break;}done+=d;s.x=to.x;s.z=to.z;if(throughGate(from,to)){events.gate=true;break;}}
   if(s.push)s.push=Math.sign(s.push)*Math.max(0,Math.abs(s.push)-Math.max(done,dt*.4));
   const before=Math.floor(s.walked/STRIDE);s.walked+=done;if(Math.floor(s.walked/STRIDE)!==before)events.step=footing(s.x,s.z);
   s.y+=(groundAt(s.x,s.z)-s.y)*(1-Math.exp(-dt*11));s.bob+=(Math.min(1,this.speed/WALK)-s.bob)*(1-Math.exp(-dt*6));
   return events;},
  // Where the visitor stands with respect to the moon gate: used to keep the view continuous on the beach.
  gateOffset(){const dx=s.x-GATE.x,dz=s.z-GATE.z;return {side:dx*Math.cos(GATE.yaw)+dz*Math.sin(GATE.yaw),yaw:Math.atan2(Math.sin(s.yaw-GATE.yaw),Math.cos(s.yaw-GATE.yaw)),pitch:s.pitch};},
  nearWater(){return pondSDF(s.x,s.z)<1.2;},
  camera(calm){const a=s.walked/STRIDE*Math.PI,b=calm?0:s.bob,side=.011*Math.sin(a)*b;return view([s.x+Math.cos(s.yaw)*side,s.y+EYE+.017*Math.cos(a*2)*b,s.z+Math.sin(s.yaw)*side],s.yaw,s.pitch,.0016*Math.sin(a)*b);}};
}
export function view(eye,yaw,pitch,roll=0){
 const c=Math.cos(pitch),f=[Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c];let r=[Math.cos(yaw),0,Math.sin(yaw)],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 if(roll){const a=Math.cos(roll),b=Math.sin(roll),q=r.map((v,i)=>v*a+u[i]*b);u=u.map((v,i)=>v*a-r[i]*b);r=q;}
 return {eye,forward:f,right:r,up:u};}
