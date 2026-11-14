import type { WeatherReading, Rect } from '../shared/types.ts';
export type WeatherType='clear'|'cloud'|'fog'|'drizzle'|'rain'|'showers'|'freezing'|'snow'|'sleet'|'thunder'|'hail';
export const WEATHER_NAMES:Record<WeatherType,string>={clear:'heiter',cloud:'bewölkt',fog:'Nebel',drizzle:'Nieselregen',rain:'Regen',showers:'Regenschauer',freezing:'gefrierender Niederschlag',snow:'Schnee',sleet:'Schneeregen',thunder:'Gewitter',hail:'Gewitter mit Hagel'};
export interface WeatherProfile {type:WeatherType;rain:number;snow:number;hail:number;cloud:number;fog:number;wind:number;storm:boolean;wet:boolean}
/** Open-Meteo WMO codes, including 97 (heavy thunderstorm); amounts refine intensity. */
export function weatherProfile(w:WeatherReading|null):WeatherProfile{
  if(!w)return{type:'clear',rain:0,snow:0,hail:0,cloud:0,fog:0,wind:0,storm:false,wet:false};
  const c=w.code;let type:WeatherType=c===96||c===99?'hail':c===95||c===97?'thunder':c===45||c===48?'fog':[56,57,66,67].includes(c)?'freezing':[71,73,75,77,85,86].includes(c)?'snow':[51,53,55].includes(c)?'drizzle':[80,81,82].includes(c)?'showers':[61,63,65].includes(c)?'rain':w.cloud>45||c===2||c===3?'cloud':'clear';
  if(!['hail','thunder','fog','freezing'].includes(type)&&w.snow>0)type=w.rain>0?'sleet':'snow';else if(!['hail','thunder','fog','freezing','drizzle','showers'].includes(type)&&w.rain>0)type='rain';
  const rain=type==='drizzle'?.22:type==='freezing'?[57,67].includes(c)?.8:.4:['rain','showers','thunder','hail','sleet'].includes(type)?Math.min(1,Math.max([65,82,97,99].includes(c)?1:[63,81,95,96].includes(c)?.72:.43,Math.sqrt(w.rain/8))):0;
  const snow=type==='snow'||type==='sleet'?Math.min(1,Math.max([75,86].includes(c)?.95:c===73?.65:.4,w.snow/2)):0;
  const horizontal=w.windDirection===undefined?1:Math.sin((w.windDirection+180)*Math.PI/180);
  return{type,rain,snow,hail:type==='hail'?(c===99?1:.55):0,cloud:Math.max(w.cloud/100,['thunder','hail'].includes(type)?.95:type==='cloud'?.4:0),fog:type==='fog'?(c===48?.8:.6):0,wind:Math.max(-1,Math.min(1,w.wind/55))*horizontal,storm:type==='thunder'||type==='hail',wet:rain>0};
}
export const MAX_WEATHER_PARTICLES=320;
/** Constant storage, deterministic motion, no particle history or allocation per drop. */
export class WeatherParticles {
  readonly data=new Float32Array(MAX_WEATHER_PARTICLES*5);count=0;
  fill(profile:WeatherProfile,time:number,r:Rect,power=1){
    const strength=Math.max(profile.rain,profile.snow,profile.hail)*Math.max(0,Math.min(1,power));const area=Math.min(1,Math.sqrt(r.width*r.height/(212*124)));this.count=Math.min(MAX_WEATHER_PARTICLES,Math.round((profile.snow?165:profile.hail?280:290)*strength*area));
    const mod=(v:number,n:number)=>(v%n+n)%n;
    for(let i=0;i<this.count;i++){
      const depth=.35+(i%7)/10,snow=profile.snow>0&&(profile.rain===0||i%3!==0),hail=profile.hail>0&&i%3===0;
      const speed=snow?12+depth*17:hail?90+depth*35:110+depth*130,cycle=r.height+14,t=time*speed+(i*47.719)%cycle;
      this.data[i*5]=r.x+mod(i*37.231+time*profile.wind*(snow?23:47)+Math.sin(time*(snow?.9:.3)+i)*(snow?4:.5),r.width);
      this.data[i*5+1]=r.y+mod(t,cycle)-8;this.data[i*5+2]=depth;this.data[i*5+3]=snow?1:hail?2:0;this.data[i*5+4]=profile.wind;
    }
  }
}
/** One restrained flash per 14–19 seconds, with a smooth decay rather than strobing. */
export function lightningSample(time:number,storm:boolean){const cycle=17,slot=Math.floor(time/cycle),age=time-slot*cycle-3.1-(slot%3)*.6,active=storm&&age>=0&&age<.8;return{slot,age,alpha:active?Math.sin(Math.min(1,age/.12)*Math.PI/2)*Math.exp(-age*6)*.12:0,bolt:active&&age<.24};}
