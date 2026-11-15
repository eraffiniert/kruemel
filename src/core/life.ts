import { DAILY_KINDS } from './daily-life.ts';
import { zoneHouse } from './house.ts';
import { albumKey, captureAlbumArt, mergeAlbum, restoreAlbumArt, type AlbumDetails } from './album-state.ts';
import { hashText } from './journal-keys.ts';
import type { AlbumEntry, AlbumKind, HumorStyle, LifeState, PetState } from '../shared/types.ts';
export const ALBUM_LIMIT=24;
export const createLife=():LifeState=>({album:[],humor:{dry:0,gentle:0,absurd:0,seen:[]},framed:null,routines:{},playgroundRuns:0});
const clean=(v:unknown,n:number)=>typeof v==='string'?v.replace(/<\/?[A-Za-z][^<>]*>/g,'').replace(/[\u0000-\u001f]/g,'').slice(0,n):'';
const bounded=(v:unknown,n=100)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(n,v)):0;
export function restoreLife(value:unknown,now=Date.now()):LifeState{
 const life=createLife();if(!value||typeof value!=='object')return life;const v=value as Record<string,any>;
 const kinds:AlbumKind[]=['daily','welcome','game','jump','home','project','discovery','progress','rabbit','parcours','meal','weather','flight','house-upgrade'];
 if(Array.isArray(v.album)){const ids=new Set<string>();for(const a of v.album.slice(-128)){if(!a||!kinds.includes(a.kind)||typeof a.id!=='string'||!/^[\w-]{1,100}$/.test(a.id)||ids.has(a.id))continue;ids.add(a.id);life.album.push({id:a.id,kind:a.kind,title:clean(a.title,64),caption:clean(a.caption,180),at:bounded(a.at,now),count:Math.max(1,Math.round(bounded(a.count,9999))),...(typeof a.memoryId==='string'?{memoryId:clean(a.memoryId,100)}:{}),...(Number.isFinite(a.lastAt)?{lastAt:Math.max(bounded(a.at,now),bounded(a.lastAt,now))}:{}),...(typeof a.family==='string'&&/^[a-z0-9:-]{1,96}$/.test(a.family)?{family:a.family}:{}),...(restoreAlbumArt(a.art)?{art:restoreAlbumArt(a.art)}:{})});}}
 if(v.humor&&typeof v.humor==='object'){for(const k of ['dry','gentle','absurd']as const)life.humor[k]=bounded(v.humor[k],20);life.humor.seen=Array.isArray(v.humor.seen)?v.humor.seen.filter(Number.isFinite).slice(-48):[];}
 life.album=mergeAlbum(life.album,typeof v.framed==='string'?v.framed:null,ALBUM_LIMIT);
 life.framed=typeof v.framed==='string'&&life.album.some(a=>a.id===v.framed)?v.framed:null;
 if(v.routines&&typeof v.routines==='object')for(const[k,at]of Object.entries(v.routines).slice(-12))if(/^[\w-]{1,32}$/.test(k))life.routines[k]=bounded(at,now);
 if(v.daily&&typeof v.daily==='object'){life.daily={};for(const k of DAILY_KINDS){const n=v.daily[k];if(n&&Number.isFinite(n.at)&&Number.isFinite(n.count))life.daily[k]={count:Math.floor(bounded(n.count,9999)),at:bounded(n.at,now),...(typeof n.place==='string'&&/^[\w-]{1,60}$/.test(n.place)?{place:n.place}:{})};}}
 life.playgroundRuns=Math.floor(bounded(v.playgroundRuns,99999));return life;
}
export function albumEntry(state:PetState,kind:AlbumKind,title:string,caption:string,now=Date.now(),memoryId?:string,details:AlbumDetails&{family?:string;replace?:boolean}={}):PetState{
 if(!state.settings.memoryEnabled)return state;
 const {family,replace,...artDetails}=details,base={kind,title:clean(title,64),caption:clean(caption,180),...(family?{family}:{})},key=albumKey(base),old=state.life.album.find(a=>albumKey(a)===key);
 const close=!!old&&now-(old.lastAt??old.at)<60_000;if(close&&!replace&&!(artDetails.record&&(artDetails.score??0)>(old?.art?.score??-1)))return state;
 const art=captureAlbumArt(state,key,now,{...(kind==='home'?{pieces:zoneHouse(state.house,artDetails.zone&&artDetails.zone!=='desktop'?artDetails.zone:state.room.zone??'home').furniture.filter(f=>f.kind!=='rug').slice(0,4).map(({kind,variant,design,style})=>({kind,variant,...(design?{design}:{}),...(style?{style}:{})}))}:{}),...artDetails});
 if(close&&replace&&old?.caption===base.caption&&old.title===base.title&&JSON.stringify(old.art)===JSON.stringify(art))return state;
 const entry:AlbumEntry={...base,id:old?.id??`${kind}-${hashText(key)}`,at:old?.at??now,lastAt:now,count:Math.min(9999,(old?.count??0)+(close?0:1)),...(memoryId?{memoryId}:old?.memoryId?{memoryId:old.memoryId}:{}),art};
 const album=[...state.life.album.filter(a=>a.id!==entry.id),entry].slice(-ALBUM_LIMIT);
 return{...state,life:{...state.life,album,framed:album.some(a=>a.id===state.life.framed)?state.life.framed:null}};
}
export function forgetAlbum(state:PetState,id?:string):PetState{
 const album=id===undefined?[]:state.life.album.filter(a=>a.id!==id);
 return{...state,life:{...state.life,album,framed:album.some(a=>a.id===state.life.framed)?state.life.framed:null}};
}
export function humorStyle(state:PetState):HumorStyle{
 if(!state.settings.memoryEnabled)return state.settings.humorStyle;
 const base=state.settings.humorStyle,score=state.life.humor;return(['dry','gentle','absurd']as const).reduce((best,k)=>score[k]+(k===base?3:0)>score[best]+(best===base?3:0)?k:best,base);
}
export function humorFeedback(state:PetState,id:number,kind:'more'|'silly'):PetState{
 if(!state.settings.memoryEnabled||!state.reaction||state.reaction.id!==id||state.life.humor.seen.includes(id))return state;
 const h={...state.life.humor,seen:[...state.life.humor.seen,id].slice(-48)};
 if(kind==='more'){const style=humorStyle(state);h[style]=Math.min(20,h[style]+2);}else{h.absurd=Math.max(0,h.absurd-4);h.dry=Math.min(20,h.dry+3);h.gentle=Math.min(20,h.gentle+1);}
 return{...state,life:{...state.life,humor:h}};
}
export const HUMOR_LABELS:Record<HumorStyle,string>={dry:'trocken und warmherzig',gentle:'sanft und liebevoll',absurd:'verspielt und leicht absurd'};
