import { weatherProfile, WEATHER_NAMES } from './weather-effects.ts';
import type { Settings, WeatherReading } from '../shared/types.ts';
export const coarse=(n:number)=>Math.round(n*10)/10;
export function restoreWeather(value:unknown,now=Date.now()):WeatherReading|null{
 const v=value as WeatherReading;if(!v||typeof v!=='object'||!['at','observedAt','latitude','longitude','temperature','code','cloud','wind','rain','snow','sunrise','sunset'].every(k=>Number.isFinite(v[k as keyof WeatherReading]))||v.at>now+60_000||now-v.at>7*86400_000||Math.abs(v.latitude)>90||Math.abs(v.longitude)>180||Math.abs(v.temperature)>100||v.cloud<0||v.cloud>100||v.wind<0||v.wind>500||v.rain<0||v.snow<0)return null;
 return{...(typeof v.windDirection==='number'&&Number.isFinite(v.windDirection)&&v.windDirection>=0&&v.windDirection<=360?{windDirection:v.windDirection}:{}),at:v.at,observedAt:v.observedAt,latitude:coarse(v.latitude),longitude:coarse(v.longitude),temperature:v.temperature,code:Math.round(v.code),cloud:v.cloud,wind:v.wind,rain:v.rain,snow:v.snow,sunrise:v.sunrise,sunset:v.sunset,isDay:v.isDay===true};
}
export function weatherKind(w:WeatherReading|null){if(!w)return'clear';if(w.snow>0||[71,73,75,77,85,86].includes(w.code))return'snow';if(w.rain>0||w.code>=51&&w.code<=99)return'rain';return w.cloud>50?'cloud':'clear';}
export function activeWeather(settings:Settings,weather:WeatherReading|null){return settings.weatherEnabled&&settings.weatherPlace&&weather&&coarse(weather.latitude)===coarse(settings.weatherLatitude)&&coarse(weather.longitude)===coarse(settings.weatherLongitude)?weather:null;}
export function daylight(w:WeatherReading|null,fallbackNight:boolean,now=Date.now()){
 if(w&&now-w.at<36*3600_000&&(!w.sunrise||!w.sunset))return w.isDay?Math.max(.5,1-w.cloud*.0025):.1;
 if(!w||now-w.at>36*3600_000){const d=new Date(now),hour=d.getHours()+d.getMinutes()/60;return fallbackNight||hour<6||hour>=20?.12:hour>=18?.4:hour<7?.65:1;}
 // Cached sun times are advanced by whole days, never used as a sleep schedule.
 const shift=Math.floor((now-w.sunrise)/86400_000)*86400_000,previousRise=w.sunrise+shift,previousSet=w.sunset+shift;
 const rise=now>previousSet+6*3600_000?previousRise+86400_000:previousRise,set=now>previousSet+6*3600_000?previousSet+86400_000:previousSet;
 const edge=30*60_000,light=Math.max(0,Math.min(1,(now-rise+edge)/(edge*2),(set-now+edge)/(edge*2)));
 return .1+light*(.9-w.cloud*.0025);
}
export const weatherLabel=(w:WeatherReading|null)=>w?`${Math.round(w.temperature)} °C · ${WEATHER_NAMES[weatherProfile(w).type]} · Wind ${Math.round(w.wind)} km/h`:'Noch keine Wetterdaten';
