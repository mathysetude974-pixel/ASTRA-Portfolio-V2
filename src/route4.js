import {smoother} from './route.js';
import {JUPITER,nextTravel} from './route3.js';
export const MARS=[6.5,-.20,-246];
export const MARS_STOP=[MARS[0],MARS[1],-MARS[2]-4.5];
export const MARS_START=.49;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
// Continuous tangent rail: curve around Jupiter before accelerating, then brake.
const knots=[
 [0,nextTravel(1),[0,0,0]],
 [.23,[13.6,1.3,162.8],[14,3,40]],
 [.42,[14.5,1.15,178.6],[-5,-2,125]],
 [.71,[8.3,.30,226],[-12,-2,142]],
 [1,MARS_STOP,[0,0,0]],
];
export function marsTravel(p){p=clamp(p);for(let i=0;i<knots.length-1;i++){const [a,A,V]=knots[i],[b,B,W]=knots[i+1];if(p>b)continue;const d=b-a,u=(p-a)/d,u2=u*u,u3=u2*u;return A.map((v,k)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*V[k]+(-2*u3+3*u2)*B[k]+(u3-u2)*d*W[k]);}return MARS_STOP.slice();}
export function marsSpeed(p){const h=1e-4,a=clamp(p-h),b=clamp(p+h);return Math.hypot(...marsTravel(b).map((v,i)=>(v-marsTravel(a)[i])/(b-a)));}
export function marsAttitude(p,cam){p=clamp(p);const reveal=smoother(p/.16), depart=smoother((p-.13)/.29), settle=smoother((p-.73)/.27);const jd=Math.max(2,-JUPITER[2]-cam[2]);const yawJ=Math.atan2(JUPITER[0]-cam[0],jd)*.40*reveal,pitchJ=Math.atan2(JUPITER[1]-cam[1],Math.hypot(JUPITER[0]-cam[0],jd))*.32*reveal;const md=-MARS[2]-cam[2];const yawM=Math.atan2(MARS[0]-cam[0],md),pitchM=Math.atan2(MARS[1]-cam[1],Math.hypot(MARS[0]-cam[0],md));const bank=.08*smoother(p/.20)*(1-smoother((p-.25)/.27))-.05*smoother((p-.35)/.20)*(1-smoother((p-.65)/.35));return [mix(yawJ,yawM,depart),mix(pitchJ,pitchM,depart),bank,1-.04*smoother((p-.20)/.30)*(1-settle)];}
