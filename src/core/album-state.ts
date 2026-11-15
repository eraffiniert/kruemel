import { WALLS, FLOORS, STYLES } from './decor.ts';
import type { AlbumArt, AlbumEntry, PetState } from '../shared/types.ts';
import { FURNITURE, furnitureDesigns } from './house.ts';
import { levelInfo } from './state.ts';
import { activeWeather, daylight, weatherKind } from './weather.ts';
import { hashText, noteKey } from './journal-keys.ts';

export type AlbumDetails=Partial<Pick<AlbumArt,'subject'|'activity'|'game'|'score'|'record'|'dish'|'zone'|'toy'|'pieces'>>;
const inList=<T extends string>(value:unknown,values:readonly T[],fallback:T):T=>values.includes(value as T)?value as T:fallback;
const bounded=(v:unknown,max:number,min=0)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):min;
export function restoreAlbumArt(value:unknown):AlbumArt|undefined{
 if(!value||typeof value!=='object')return;const a=value as AlbumArt;if(a.v!==1||!a.look||!a.house)return;
 const art:AlbumArt={v:1,seed:Math.floor(bounded(a.seed,0xffffffff)),zone:inList(a.zone,['home','attic','garden','kitchen','bathroom','desktop'],'desktop'),night:a.night===true,
  look:{palette:inList(a.look.palette,['biscuit','mint','peach','lavender','midnight'],'biscuit'),hat:inList(a.look.hat,['leaf','cowboy','beanie','crown','none','wizard','beret','headphones','flower','cap','frog','detective'],'leaf'),outfit:inList(a.look.outfit,['none','scarf','overalls','raincoat','pajamas','cape','sweater'],'none'),stage:Math.floor(bounded(a.look.stage,5))},
  house:{color:inList(a.house.color,['terracotta','sage','blue'],'terracotta'),style:inList(a.house.style,['cottage','forest','stone'],'cottage'),tier:Math.floor(bounded(a.house.tier,5)),wall:inList(a.house.wall,WALLS.map(w=>w.id),'linen'),floor:inList(a.house.floor,FLOORS.map(f=>f.id),'oak'),furniture:inList(a.house.furniture,['country','scandi','arcade','forest'],'country')}};
 if(Array.isArray(a.pieces))art.pieces=a.pieces.slice(0,4).filter(p=>p&&FURNITURE.some(f=>f.kind===p.kind)).map(p=>({kind:p.kind,variant:Math.floor(bounded(p.variant,2)),...(furnitureDesigns(p.kind).some(d=>d.id===p.design)?{design:p.design}:{}),...(typeof p.style==='string'&&Object.hasOwn(STYLES,p.style)?{style:p.style}:{})}));
 if(['animal','food','nature','art','code','text','video','error','success','other'].includes(a.subject??''))art.subject=a.subject;
 if(typeof a.activity==='string'&&/^[a-z-]{1,24}$/.test(a.activity))art.activity=a.activity;
 if(['ball','frisbee','plane','plush','mouse'].includes(a.toy??''))art.toy=a.toy;
 if(['catch','jump','flight'].includes(a.game??''))art.game=a.game;
 if(a.score!==undefined)art.score=Math.floor(bounded(a.score,99999));if(a.record===true)art.record=true;
 if(['toast','soup','pancake','snack'].includes(a.dish??''))art.dish=a.dish;
 if(a.weather&&Number.isFinite(a.weather.code))art.weather={code:Math.round(bounded(a.weather.code,99)),rain:bounded(a.weather.rain,500),snow:bounded(a.weather.snow,500)};
 return art;
}
export function captureAlbumArt(state:PetState,key:string,now:number,details:AlbumDetails={}):AlbumArt{
 const stage=levelInfo(state.xp).stage,w=activeWeather(state.settings,state.weather),hour=new Date(now).getHours();
 const zone=details.zone??(state.room.inside?state.room.zone??'home':'desktop'),look={palette:state.settings.palette,hat:state.settings.hat,outfit:zone==='garden'&&weatherKind(w)==='rain'&&state.settings.outfit==='none'?'raincoat' as const:state.settings.outfit,stage};
 const art:AlbumArt={v:1,seed:parseInt(hashText(key+JSON.stringify(look)+Math.floor(now/86400_000)),36),zone,night:daylight(w,hour<6||hour>=20,now)<.45,look,
  house:{color:state.settings.houseColor,style:state.settings.houseStyle,tier:state.settings.houseTier<0?stage:Math.min(stage,state.settings.houseTier),wall:state.house.surfaces?.[zone==='desktop'?'home':zone]?.wallpaper??state.house.wallpaper,floor:state.house.surfaces?.[zone==='desktop'?'home':zone]?.floor??state.house.floor,furniture:state.house.furnitureStyle??'country'},
  ...(w?{weather:{code:w.code,rain:w.rain,snow:w.snow}}:{}),...details};return restoreAlbumArt(art)!;
}
/** Exact repeat moments are one card, even across days and old daily IDs. */
export function albumKey(entry:Pick<AlbumEntry,'kind'|'title'|'caption'|'family'>){
 if(entry.family)return entry.kind+':'+entry.family;
 if(entry.title==='Gemeinsam gespielt'&&entry.caption.startsWith('Ein gemeinsames Spiel geschafft.'))return entry.kind+':legacy-games';
 return entry.kind+':'+noteKey(entry.title+':'+entry.caption);
}
export function mergeAlbum(entries:AlbumEntry[],framed:string|null,limit=24){
 const groups=new Map<string,AlbumEntry>();
 for(const e of entries){const key=albumKey(e),old=groups.get(key);if(!old){groups.set(key,e);continue;}
  const latest=(e.lastAt??e.at)>=(old.lastAt??old.at)?e:old;
  groups.set(key,{...latest,id:old.id===framed?old.id:e.id===framed?e.id:old.id,at:Math.min(old.at,e.at),lastAt:Math.max(old.lastAt??old.at,e.lastAt??e.at),count:Math.min(9999,old.count+e.count)});
 }
 return[...groups.values()].sort((a,b)=>(a.lastAt??a.at)-(b.lastAt??b.at)).slice(-limit);
}
