import type { Settings, WeatherReading, WeatherStatus, WeatherPlace } from '../shared/types.ts';
import { activeWeather, coarse, restoreWeather, weatherLabel } from '../core/weather.ts';
const INTERVAL=45*60_000;
async function json(url:URL,fetcher=fetch){const response=await fetcher(url,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error('Wetterdienst nicht erreichbar.');const text=await response.text();if(text.length>256_000)throw new Error('Wetterantwort zu groß.');return JSON.parse(text);}
export async function searchPlaces(query:string,fetcher=fetch):Promise<WeatherPlace[]>{
 if(query.trim().length<2)return[];const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.search=new URLSearchParams({name:query.trim().slice(0,100),count:'6',language:'de',format:'json'}).toString();
 const data=await json(url,fetcher);return (Array.isArray(data.results)?data.results:[]).slice(0,6).flatMap((r:Record<string,unknown>)=>typeof r.name==='string'&&typeof r.latitude==='number'&&typeof r.longitude==='number'?[{name:[r.name,r.admin1].filter(Boolean).join(', ').slice(0,100),country:String(r.country??'').slice(0,60),latitude:coarse(r.latitude),longitude:coarse(r.longitude)}]:[]);
}
export class WeatherService {
 status:WeatherStatus={phase:'off',message:'Wetter ist ausgeschaltet.',reading:null};private pending:Promise<WeatherStatus>|null=null;private key='';private next=0;private generation=0;
 private settings:()=>Settings;private cached:()=>WeatherReading|null;private publish:(status:WeatherStatus)=>void;private fetcher:typeof fetch;
 constructor(settings:()=>Settings,cached:()=>WeatherReading|null,publish:(status:WeatherStatus)=>void,fetcher=fetch){this.settings=settings;this.cached=cached;this.publish=publish;this.fetcher=fetcher;}
 tick(now=Date.now()){const s=this.settings(),key=JSON.stringify([s.weatherEnabled,s.weatherPlace,coarse(s.weatherLatitude),coarse(s.weatherLongitude)]);if(key!==this.key){this.key=key;this.next=0;this.generation++;const cache=activeWeather(s,this.cached());if(cache&&now-cache.at<INTERVAL){this.next=cache.at+INTERVAL;this.status={phase:'cached',message:'Gespeicherter Wetterstand · nächster Abruf nach 45 Minuten.',reading:cache};this.publish(this.status);}}if(!s.weatherEnabled||!s.weatherPlace){if(this.status.phase!=='off'){this.status={phase:'off',message:'Wetter ist ausgeschaltet.',reading:null};this.publish(this.status);}return;}if(now>=this.next&&!this.pending)void this.refresh(now);}
 refresh(now=Date.now()):Promise<WeatherStatus>{
  const s={...this.settings()};if(!s.weatherEnabled||!s.weatherPlace)return Promise.resolve(this.status);
  if(this.pending)return this.pending;const generation=this.generation;this.next=now+INTERVAL;
  const cache=activeWeather(s,this.cached());this.status={phase:'loading',message:'Wetter wird aktualisiert …',reading:cache};this.publish(this.status);
  this.pending=(async()=>{try{
   const url=new URL('https://api.open-meteo.com/v1/forecast');url.search=new URLSearchParams({latitude:String(coarse(s.weatherLatitude)),longitude:String(coarse(s.weatherLongitude)),current:'temperature_2m,is_day,rain,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',daily:'sunrise,sunset',timezone:'auto',timeformat:'unixtime',forecast_days:'1'}).toString();
   const data=await json(url,this.fetcher),c=data.current,d=data.daily,reading=restoreWeather({at:now,observedAt:c?.time*1000,latitude:coarse(s.weatherLatitude),longitude:coarse(s.weatherLongitude),temperature:c?.temperature_2m,code:c?.weather_code,cloud:c?.cloud_cover,wind:c?.wind_speed_10m,windDirection:c?.wind_direction_10m,rain:c?.rain,snow:c?.snowfall,sunrise:d?.sunrise?.[0]*1000,sunset:d?.sunset?.[0]*1000,isDay:c?.is_day===1},now);
   if(!reading)throw new Error('Wetterdaten waren unvollständig.');if(generation===this.generation)this.status={phase:'ready',message:weatherLabel(reading),reading};
  }catch{if(generation===this.generation){this.next=now+5*60_000;this.status={phase:cache?'cached':'error',reading:cache,message:cache?'Offline · letzter Wetterstand bleibt sichtbar.':'Wetter gerade nicht erreichbar. Wir versuchen es später erneut.'};}}
  finally{this.pending=null;if(generation===this.generation)this.publish(this.status);}return this.status;})();return this.pending;
 }
}
