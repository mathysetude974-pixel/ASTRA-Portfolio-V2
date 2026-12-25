import {nextSpeed} from './route3.js';
import {createTravelAudio} from './travelAudio.js';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function jupiterTravelMix(time,journey,velocity){
 if(time<14||!Number.isFinite(journey)||!Number.isFinite(velocity)||journey<=1||journey>=2)return {rush:0,harmonic:0,rate:1};
 const p=journey-1,speed=Math.abs(velocity*nextSpeed(p));
 const motion=ease(Math.abs(velocity)/.12),edge=ease(p/.065)*(1-ease((p-.94)/.06));
 const intensity=ease(speed/105);
 return {rush:edge*motion*(.20+.60*intensity),harmonic:edge*motion*(.12+.56*ease((p-.18)/.46)),rate:.86+.30*intensity};
}
export function createJupiterTravelAudio(options={}){return createTravelAudio({...options,prefix:'jupiter-travel',mix:jupiterTravelMix});}
