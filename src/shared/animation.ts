import type { Pose } from './types.ts';

export const MEAL_SECONDS=2.6;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
export type MealPhase='reach'|'lift'|'bite'|'chew'|'swallow'|'content';
/** The paws, food and mouth share one clock; no frame-dependent game state. */
export function mealSample(elapsed:number){
 const t=Math.max(0,Math.min(MEAL_SECONDS,elapsed));
 const lift=smooth((t-.25)/.42),bites=t>=2.02?3:t>=1.47?2:t>=.78?1:0;
 const phase:MealPhase=t<.25?'reach':t<.68?'lift':t<.85||t>=1.36&&t<1.54?'bite':t<1.97?'chew':t<2.24?'swallow':'content';
 const frame=phase==='reach'?0:phase==='lift'?1+Math.round(lift*2):phase==='bite'?4:phase==='chew'?5:phase==='swallow'?6:7;
 return{phase,frame,bites,visible:t<2.04,x:13-10*lift,y:-2-5.5*lift+((phase==='chew')?Math.sin(t*27)*.25:0)};
}
export function animationSample(pose:Pose,age:number){
 const t=Math.max(0,age),step=Math.sin(t*Math.PI*12),breath=Math.sin(t*Math.PI*.7);
 let frame=Math.floor(t*6)%8,x=1,y=1;
 if(['idle','look','think','happy','love','sad','annoyed','sulk'].includes(pose)){
  frame=t%5.7>5.48?3:0;x=1+breath*.004;y=1-breath*.007;
 }else if(pose==='walk'||pose==='run'){
  frame=Math.floor(t*(pose==='run'?20:14))%8;x=1+Math.abs(step)*.016;y=1-Math.abs(step)*.024;
 }else if(pose==='land'){
  frame=Math.min(7,Math.floor(t/.045));const hit=Math.sin(Math.PI*clamp(t/.32));x=1+hit*.085;y=1-hit*.11;
 }else if(pose==='eat'){
  const m=mealSample(t%MEAL_SECONDS);frame=m.frame;const chew=m.phase==='chew'?Math.sin(t*27):0;x=1+Math.abs(chew)*.018;y=1-Math.abs(chew)*.012;
 }else if(pose==='throw'){
  frame=Math.min(7,Math.floor(t/.09));const pull=Math.sin(Math.PI*clamp(t/.7));x=1-pull*.025;y=1+pull*.018;
 }else if(pose==='sleep'){
  frame=Math.floor(t*.7)%4;x=1+breath*.008;y=1-breath*.018;
 }else if(pose==='read'||pose==='read-seated')frame=Math.floor(t*1.5)%8;
 else if(pose==='recline'){frame=Math.floor(t*1.2)%8;y=1-breath*.006;}
 else if(pose==='perch'||pose==='sit')frame=Math.floor(t*2.5)%8;
 else if(['dance','shuffle','twist','disco','robot'].includes(pose)){frame=Math.floor(t*8)%8;x=1+Math.abs(step)*.025;y=1-Math.abs(step)*.04;}
 return{frame,scaleX:x,scaleY:y};
}
