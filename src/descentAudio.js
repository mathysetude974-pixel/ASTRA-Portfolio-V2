import {createTravelAudio} from './travelAudio.js';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// The visual cloud bank is thickest at .35–.62. Sound follows progress, not a fixed timer.
export function descentMix(time,journey,velocity){
 if(time<14||!Number.isFinite(journey)||!Number.isFinite(velocity)||journey<=5||journey>=6)return {rush:0,harmonic:0,rate:1};
 const p=journey-5,motion=ease(Math.abs(velocity)/.13);
 const air=ease(p/.24)*(1-ease((p-.65)/.35));
 const cloud=ease((p-.16)/.25)*(1-ease((p-.55)/.30));
 return {rush:air*motion*(.38+.43*cloud),harmonic:.40*ease(p/.17)*(1-ease((p-.67)/.33)),rate:.87+.23*cloud*motion};
}
export const createDescentAudio=(options={})=>createTravelAudio({...options,mix:descentMix,prefix:'descent'});
