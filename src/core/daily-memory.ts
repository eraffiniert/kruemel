import type { DailyRoutine, PetState, Subject, HouseZone, RoomAction } from '../shared/types.ts';
import { DAILY_NAMES } from './daily-life.ts';
import { albumEntry } from './life.ts';
import { remember } from './memory.ts';
export const DAILY_FACTS:Record<DailyRoutine,string>={
 'tea-reading':'Krümel hat Tee zubereitet, mit einem Buch eine Lesepause gemacht und danach die Tasse gespült.',
 painting:'Krümel hat an seiner Staffelei ein eigenes Bild gemalt, es betrachtet und die Pinsel ausgewaschen.',
 'plant-care':'Krümel hat seine Pflanzen geprüft, Wasser geholt und die passenden Pflanzen gegossen.',
 'rabbit-care':'Krümel hat Möhrchen versorgt, gebürstet und mit ihm gespielt.',
 'record-night':'Krümel hat eine Platte aufgelegt, dazu getanzt und sie wieder in ihre Hülle geräumt.',
 bedtime:'Krümel hat aufgeräumt, Zähne geputzt, seinen Schlafanzug angezogen und sich mit einem Buch auf die Nachtruhe vorbereitet.'};
export function dailyFact(kind:DailyRoutine,actions?:readonly RoomAction[]){
 if(kind!=='bedtime'||!actions)return DAILY_FACTS[kind];const parts=[actions.includes('collect')?'aufgeräumt':'',actions.includes('toothbrush')?'Zähne geputzt':'',actions.includes('dress')?'seinen Schlafanzug angezogen':'',actions.includes('read')?'im Bett gelesen':''].filter(Boolean);return 'Krümel hat '+parts.join(', ')+' und seine Nachtruhe vorbereitet.';
}
/** Called once, after the main process validates a completion receipt. */
export function finishDaily(state:PetState,kind:DailyRoutine,options:{subject?:Subject;seed?:number;place?:string;paintItem?:string;zone?:HouseZone;actions?:readonly RoomAction[]}={},now=Date.now()):PetState{
 const previous=state.life.daily?.[kind];if(previous&&now-previous.at<30000)return state;
 const daily={...state.life.daily,[kind]:{at:now,count:Math.min(9999,(previous?.count??0)+1),...(options.place?{place:options.place}:{})}};
 let next:PetState={...state,life:{...state.life,daily},joy:Math.min(100,state.joy+(kind==='bedtime'?1:3)),affection:Math.min(100,state.affection+.3)};
 if(options.place){next={...next,house:{...next.house,preferences:{...next.house.preferences,[options.place]:Math.min(20,(next.house.preferences?.[options.place]??0)+1)}}};}
 if(kind==='painting')next={...next,house:{...next.house,artwork:{subject:options.subject??'nature',seed:options.seed??0,at:now,...(options.paintItem?{itemId:options.paintItem}:{})}}};
 if(kind==='rabbit-care')next={...next,rabbit:{...next.rabbit,hunger:Math.min(100,next.rabbit.hunger+20),joy:Math.min(100,next.rabbit.joy+15),bond:Math.min(100,next.rabbit.bond+2),fed:next.rabbit.fed+1,played:next.rabbit.played+1,lastCareAt:now,lastFedAt:now,lastPlayedAt:now}};
 const caption=dailyFact(kind,options.actions);next={...next,memory:remember(next.memory,'shared',caption,now)};
 const result=albumEntry(next,'daily',DAILY_NAMES[kind],caption,now,undefined,{activity:kind,subject:options.subject??(kind==='rabbit-care'?'animal':kind==='plant-care'?'nature':'other'),zone:options.zone??(kind==='tea-reading'||kind==='bedtime'?'home':state.room.zone??'home'),family:'daily:'+kind});
 if(kind==='bedtime')return{...result,life:{...result.life,album:result.life.album.map(card=>card.family==='daily:bedtime'&&card.art?{...card,art:{...card.art,look:{...card.art.look,hat:'none',outfit:'pajamas'}}}:card)}};return result;
}
