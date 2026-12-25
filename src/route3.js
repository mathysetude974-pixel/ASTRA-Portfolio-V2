import {smoother,SATURN_STOP,SATURN_CENTER} from './route.js';
export const JUPITER=[10.8,.15,-163];
export const JUPITER_START=.48;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
// One cubic Hermite rail. Shared tangents at each knot give continuous
// velocity; the first/last tangents are zero to join the validated stop.
const knots=[
 [0,SATURN_STOP,[0,0,0]],
 [.24,[5.65,1.45,77.2],[16,3.5,33]],
 [.42,[8.1,1.62,88],[9,-1.5,110]],
 [.70,[10.2,.55,134],[4,-2.5,165]],
 [1,[10.8,.15,157],[0,0,0]],
];
export function nextTravel(p){p=clamp(p);for(let i=0;i<knots.length-1;i++){const [a,A,V]=knots[i],[b,B,W]=knots[i+1];if(p>b)continue;const d=b-a,u=(p-a)/d,u2=u*u,u3=u2*u;return A.map((v,k)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*V[k]+(-2*u3+3*u2)*B[k]+(u3-u2)*d*W[k]);}return knots.at(-1)[1].slice();}
export function nextSpeed(p){const h=1e-4,a=clamp(p-h),b=clamp(p+h);return Math.hypot(...nextTravel(b).map((v,i)=>(v-nextTravel(a)[i])/(b-a)));}
export function nextAttitude(p,cam){p=clamp(p);const reveal=smoother(p/.16),depart=smoother((p-.16)/.28),settle=smoother((p-.75)/.25);const sd=Math.max(2,80-cam[2]);const yawSat=Math.atan2(SATURN_CENTER[0]-cam[0],sd)*.48*reveal;const pitchSat=Math.atan2(SATURN_CENTER[1]-cam[1],Math.hypot(SATURN_CENTER[0]-cam[0],sd))*.38*reveal;const jd=-JUPITER[2]-cam[2];const yawJ=Math.atan2(JUPITER[0]-cam[0],jd);const pitchJ=Math.atan2(JUPITER[1]-cam[1],Math.hypot(JUPITER[0]-cam[0],jd));const bank=.09*smoother(p/.20)*(1-smoother((p-.24)/.28))-.045*smoother((p-.33)/.20)*(1-smoother((p-.65)/.35));return [mix(yawSat,yawJ,depart),mix(pitchSat,pitchJ,depart),bank,1-.04*smoother((p-.20)/.30)*(1-settle)];}
