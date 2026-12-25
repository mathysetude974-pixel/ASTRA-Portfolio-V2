import {smoother} from './route.js';
import {EARTH_STOP} from './route5.js';
import {EYE,START,groundAt} from './garden/layout.js';
import {view} from './garden/player.js';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.max(0,Math.min(1,x));
// Orbital and ground frames have different scales. The switch occurs inside the optically thick cloud bank.
export const LAND_SWITCH=.48;
export const GARDEN_STOP=[START.x,groundAt(START.x,START.z)+EYE,START.z];
export function orbitDescent(p){const q=smoother(p/.46);return [EARTH_STOP[0]+.24*q,EARTH_STOP[1]-.14*q,EARTH_STOP[2]+4.08*q];}
export function descentView(p,base){if(p<=0)return [0,0,0,base];const q=smoother(p/.46);return [.07*q,-.04*q,.045*Math.sin(Math.PI*q),mix(base,base*.94,q)];}
// Comes down over the entrance of the garden, already facing the torii, and ends exactly where the walk begins.
export function landing(p){p=clamp(p);const q=smoother((p-.48)/.52),alt=95*Math.pow(1-q,1.75),drift=1-smoother((p-.48)/.44),yaw=START.yaw+.34*drift,pitch=mix(-1.25,-.03,smoother((p-.56)/.38));
 return view([GARDEN_STOP[0]+10*drift,GARDEN_STOP[1]+alt,GARDEN_STOP[2]+16*drift],yaw,pitch);}
