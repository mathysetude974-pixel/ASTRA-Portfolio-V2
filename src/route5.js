import {smoother} from './route.js';
import {MARS,MARS_STOP} from './route4.js';
export const MOON=[4.2,.05,-319];
export const MOON_STOP=[MOON[0],MOON[1],-MOON[2]-4.5];
export const EARTH=[8.6,1.05,-327];
export const EARTH_STOP=[EARTH[0],EARTH[1],-EARTH[2]-6.5];
export const MOON_START=.48;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
function rail(knots,p){p=clamp(p);for(let i=0;i<knots.length-1;i++){const [a,A,V]=knots[i],[b,B,W]=knots[i+1];if(p>b)continue;const d=b-a,u=(p-a)/d,u2=u*u,u3=u2*u;return A.map((v,k)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*d*V[k]+(-2*u3+3*u2)*B[k]+(u3-u2)*d*W[k]);}return knots.at(-1)[1].slice();}
const moonKnots=[[0,MARS_STOP,[0,0,0]],[.23,[9.1,1,245],[10,3,37]],[.42,[9.6,1.35,260],[-5,-1,105]],[.72,[5.7,.48,301],[-10,-2,103]],[1,MOON_STOP,[0,0,0]]];
const earthKnots=[[0,MOON_STOP,[0,0,0]],[.42,[6.5,.65,317.3],[6,2,7]],[1,EARTH_STOP,[0,0,0]]];
export const moonTravel=p=>rail(moonKnots,p);
export const earthTravel=p=>rail(earthKnots,p);
function speed(f,p){const a=clamp(p-1e-4),b=clamp(p+1e-4);return Math.hypot(...f(b).map((v,i)=>(v-f(a)[i])/(b-a)));}
export const moonSpeed=p=>speed(moonTravel,p);
export const earthSpeed=p=>speed(earthTravel,p);
function look(body,cam){const d=Math.max(.8,-body[2]-cam[2]);return [Math.atan2(body[0]-cam[0],d),Math.atan2(body[1]-cam[1],Math.hypot(body[0]-cam[0],d))];}
export function moonAttitude(p,cam){p=clamp(p);const a=look(MARS,cam),b=look(MOON,cam),q=smoother((p-.14)/.30),r=smoother(p/.16);return [mix(a[0]*.4*r,b[0],q),mix(a[1]*.32*r,b[1],q),.075*smoother(p/.22)*(1-smoother((p-.26)/.3))-.04*smoother((p-.4)/.22)*(1-smoother((p-.7)/.3)),1-.04*smoother((p-.22)/.30)*(1-smoother((p-.73)/.27))];}
export function earthAttitude(p,cam){p=clamp(p);const b=look(EARTH,cam),q=smoother(p/.6);return [b[0]*q,b[1]*q,.04*smoother(p/.3)*(1-smoother((p-.45)/.55)),1];}
