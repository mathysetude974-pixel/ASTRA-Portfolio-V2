// Camera coordinates shared by the galaxy, travel particles and Saturn.
export const TARGET_STAR_INDEX=15060;
export const SATURN_Z=-80;
export const SATURN_CENTER=[2.65,.08,SATURN_Z];
export const SATURN_STOP=[SATURN_CENTER[0],SATURN_CENTER[1],-SATURN_Z-7.5];
export const SATURN_START=.405;
export const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const mix=(a,b,k)=>a+(b-a)*k;
// Match the column-major GLSL mat2(cos(a),-sin(a),sin(a),cos(a)).
const rotate=(x,y,a)=>[Math.cos(a)*x+Math.sin(a)*y,-Math.sin(a)*x+Math.cos(a)*y];
export function galaxyPoint(base,t,mouse){
  let [x,y,z]=base;
  const live=Math.max(t-9,0),rad=Math.hypot(x,z);
  const spin=.19*Math.min(t,9)+.055*live+.135*3*(1-Math.exp(-live/3));
  [x,z]=rotate(x,z,spin+.038*Math.sin(t*.33+rad*7));
  [y,z]=rotate(y,z,1.10+.11*Math.sin(live*.16)+mouse[1]*.14);
  [x,z]=rotate(x,z,mouse[0]*.13);
  [x,y]=rotate(x,y,-.22+.10*Math.sin(live*.11));
  return [x+mouse[0]*.08,y+mouse[1]*.045,z];
}
export function galaxyCamera(t,aspect){
  const live=Math.max(t-9,0);
  const limit=.94*Math.min(1,aspect);
  return 1.95*Math.sqrt(1+(2.5/limit)**2)+.06*(1+Math.cos(live*.12));
}
// Quintic easing: position, velocity and acceleration meet continuously.
export const smoother=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x));};
const sat=x=>Math.max(0,Math.min(1,x));
// An integrated velocity profile, rather than separately eased camera stops.
// The camera picks up speed once, cruises briefly, then brakes once.
const segments=[[0,.18,0,13],[.18,.48,13,185],[.48,.58,185,185],[.58,1,185,0]];
const primitive=u=>u**4*(2.5-3*u+u*u);
function distanceAt(p){let d=0;for(const [a,b,v0,v1] of segments){const u=sat((p-a)/(b-a));d+=(b-a)*(v0*u+(v1-v0)*primitive(u));}return d;}
const length=distanceAt(1), finalZ=SATURN_STOP[2];
export function forwardSpeed(p){for(const [a,b,v0,v1] of segments){if(p<=b)return mix(v0,v1,smoother((p-a)/(b-a)))*finalZ/length;}return 0;}
export function travel(p,target,baseCam){
  p=sat(p);
  if(p===0)return [0,0,0];
  if(p===1)return SATURN_STOP.slice();
  // First make a small lateral dolly towards the actual star. Once inside
  // the galaxy, release tracking gradually into a broad approach arc.
  const lock=smoother(p/.20), depart=smoother((p-.25)/.36), settle=smoother((p-.57)/.43);
  const x=mix(mix(target[0]*lock,3.55,depart),SATURN_STOP[0],settle);
  const y=mix(mix(target[1]*lock,.48,depart),SATURN_STOP[1],settle);
  return [x,y,finalZ*distanceAt(p)/length];
}
export function attitude(p,target,baseCam,cam){
  if(p<=0)return [0,0,0,1];
  // Point of interest moves smoothly from the selected star to Saturn.
  // The target is fully aligned during the plunge; no abrupt yaw reset.
  const lock=smoother(p/.135)*(1-smoother((p-.20)/.055)), handoff=smoother((p-.24)/.22);
  const d=Math.max(1.4,baseCam-target[2]-cam[2]);
  const starYaw=Math.atan2(target[0]-cam[0],d)*lock;
  const starPitch=Math.atan2(target[1]-cam[1],Math.hypot(target[0]-cam[0],d))*lock;
  const aimX=SATURN_CENTER[0],aimY=SATURN_CENTER[1];
  const sd=Math.max(1,-SATURN_Z-cam[2]);
  const planetYaw=Math.atan2(aimX-cam[0],sd);
  const planetPitch=Math.atan2(aimY-cam[1],Math.hypot(aimX-cam[0],sd));
  const bank=.065*smoother(p/.24)*(1-smoother((p-.24)/.25))-.055*smoother((p-.29)/.25)*(1-smoother((p-.62)/.38));
  const lens=1-.055*smoother((p-.20)/.28)*(1-smoother((p-.66)/.34));
  return [mix(starYaw,planetYaw,handoff),mix(starPitch,planetPitch,handoff),bank,lens];
}
// A frame-rate-independent, critically damped scroll motor. Velocity is
// carried from frame to frame, even during reversals, rather than reset.
export function scrollStep(position,velocity,goal,dt){
  const omega=5.6, e=Math.exp(-omega*dt), x=position-goal, b=velocity+omega*x;
  let next=goal+(x+b*dt)*e, speed=(velocity-omega*b*dt)*e;
  if(next<=0){next=0;if(speed<0)speed=0;}if(next>=1){next=1;if(speed>0)speed=0;}
  if(Math.abs(next-goal)<.00005&&Math.abs(speed)<.0003){next=goal;speed=0;}
  return [next,speed];
}
