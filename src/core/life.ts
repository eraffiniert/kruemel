import type { AlbumEntry, AlbumKind, HumorStyle, LifeState, PetState } from '../shared/types.ts';
export const ALBUM_LIMIT=24;
export const createLife=():LifeState=>({album:[],humor:{dry:0,gentle:0,absurd:0,seen:[]},framed:null,routines:{},playgroundRuns:0});
const clean=(v:unknown,n:number)=>typeof v==='string'?v.replace(/[<>\u0000-\u001f]/g,'').slice(0,n):'';
const bounded=(v:unknown,n=100)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(n,v)):0;
export function restoreLife(value:unknown,now=Date.now()):LifeState{
 const life=createLife();if(!value||typeof value!=='object')return life;const v=value as Record<string,any>;
 const kinds:AlbumKind[]=['welcome','game','jump','home','project','discovery','progress','rabbit','parcours','meal','weather','flight','house-upgrade'];
 if(Array.isArray(v.album)){const ids=new Set<string>();for(const a of v.album.slice(-ALBUM_LIMIT)){if(!a||!kinds.includes(a.kind)||typeof a.id!=='string'||!/^[\w-]{1,100}$/.test(a.id)||ids.has(a.id))continue;ids.add(a.id);life.album.push({id:a.id,kind:a.kind,title:clean(a.title,64),caption:clean(a.caption,180),at:bounded(a.at,now),count:Math.max(1,Math.round(bounded(a.count,9999))),...(typeof a.memoryId==='string'?{memoryId:clean(a.memoryId,100)}:{})});}}
 if(v.humor&&typeof v.humor==='object'){for(const k of ['dry','gentle','absurd']as const)life.humor[k]=bounded(v.humor[k],20);life.humor.seen=Array.isArray(v.humor.seen)?v.humor.seen.filter(Number.isFinite).slice(-48):[];}
 life.framed=typeof v.framed==='string'&&life.album.some(a=>a.id===v.framed)?v.framed:null;
 if(v.routines&&typeof v.routines==='object')for(const[k,at]of Object.entries(v.routines).slice(-12))if(/^[\w-]{1,32}$/.test(k))life.routines[k]=bounded(at,now);
 life.playgroundRuns=Math.floor(bounded(v.playgroundRuns,99999));return life;
}
export function albumEntry(state:PetState,kind:AlbumKind,title:string,caption:string,now=Date.now(),memoryId?:string):PetState{
 if(!state.settings.memoryEnabled)return state;
 const day=new Date(now);const id=`${kind}-${day.getFullYear()}-${day.getMonth()+1}-${day.getDate()}${memoryId?'-'+memoryId:''}`,old=state.life.album.find(a=>a.id===id);
 if(old&&now-old.at<60_000)return state;
 const entry:AlbumEntry={id,kind,title:clean(title,64),caption:clean(caption,180),at:now,count:(old?.count??0)+1,...(memoryId?{memoryId}:{})};
 const album=[...state.life.album.filter(a=>a.id!==id),entry].slice(-ALBUM_LIMIT);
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
