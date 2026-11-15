import type { PixelGrid } from './pixels.ts';
import type { RoomAction } from './types.ts';
export function intentionGrid(action:RoomAction):PixelGrid{
 action=({collect:'read',fill:'drink',brew:'drink',pour:'drink',dry:'wash',toothbrush:'wash',brush:'rabbit-play',inspect:'mirror',dress:'bed',undress:'bed','vinyl-load':'listen','vinyl-unload':'listen','paint-clean':'wash','bath-fill':'bathe','bath-enter':'bathe','bath-exit':'bathe','bath-drain':'bathe'}as Partial<Record<RoomAction,string>>)[action] as RoomAction??action;
 const g:PixelGrid=Array.from({length:14},()=>Array(16).fill(null)),ink='#52634a',gold='#c3a171',paper='#f0e3c4',blue='#8aa9ae';
 const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]&&i>=0&&i<16)g[j][i]=c;};
 if(action==='read'){b(1,3,14,9,ink);b(2,2,5,9,paper);b(8,2,5,9,'#dfcfaa');b(7,3,1,10,gold);for(const y of[5,8]){b(3,y,3,1,gold);b(9,y,3,1,gold);}}
 else if(action==='bed'){for(let y=1;y<12;y++)for(let x=3;x<13;x++){const moon=(x-8)**2+(y-6)**2<30,cut=(x-11)**2+(y-4)**2<24;if(moon&&!cut)g[y][x]=gold;}b(1,2,1,1,ink);b(13,9,1,1,ink);}
 else if(action==='drink'){b(3,5,8,6,ink);b(4,5,6,4,paper);b(10,5,4,4,ink);b(11,6,2,2,paper);b(2,11,11,1,gold);b(5,1,1,3,gold);b(8,2,1,2,gold);}
 else if(['cook','fetch-food','eat-meal','eat-snack'].includes(action)){b(2,6,12,5,ink);b(3,6,10,3,gold);b(1,5,14,1,ink);b(7,2,2,2,gold);b(3,3,1,2,gold);b(12,2,1,2,gold);}
 else if(['wash','bathe','flush'].includes(action)){for(let i=0;i<3;i++){b(3+i*4,3+i%2,1,5,blue);b(2+i*4,7+i%2,3,2,blue);}b(3,11,10,1,ink);}
 else if(action==='listen'){b(5,2,8,2,ink);b(5,3,1,7,ink);b(12,3,1,7,ink);b(2,9,4,3,gold);b(9,9,4,3,gold);}
 else if(action==='type'){b(2,2,12,8,ink);b(3,3,10,5,blue);b(7,10,2,2,ink);b(4,12,8,1,gold);}
 else if(action==='switch'){b(5,1,6,7,gold);b(4,3,8,4,gold);b(6,9,4,2,ink);b(7,11,2,1,ink);b(1,4,2,1,gold);b(13,4,2,1,gold);}
 else if(action==='play-toy'){b(4,2,8,10,gold);b(3,4,10,6,gold);b(6,3,1,8,ink);b(3,7,10,1,ink);}
 else if(action==='paint'){b(2,5,10,7,paper);b(3,4,8,1,gold);b(3,8,2,2,blue);b(7,6,2,2,'#bd8c79');b(12,1,2,10,ink);b(11,2,3,4,gold);b(12,1,2,3,blue);}
 else if(action==='water'){b(2,5,9,6,blue);b(1,4,3,4,ink);b(3,3,4,2,ink);b(10,6,4,2,blue);b(13,9,1,3,blue);}
 else if(action==='toilet'){b(4,1,7,5,paper);b(2,6,12,4,ink);b(3,7,10,2,paper);b(5,10,6,3,paper);}
 else if(action==='sit'){b(3,1,10,7,gold);b(2,8,12,3,ink);b(4,9,8,1,paper);b(3,11,2,3,gold);b(11,11,2,3,gold);}
 else if(action==='watch-tv'){b(1,4,14,8,ink);b(3,5,9,5,blue);b(4,1,1,3,ink);b(5,2,5,1,ink);b(3,12,2,2,gold);b(11,12,2,2,gold);b(13,6,1,1,gold);}
 else if(action==='feed-fish'){b(3,4,8,6,blue);b(2,5,10,4,blue);b(11,5,3,4,gold);b(5,3,4,1,gold);b(4,6,1,1,ink);b(6,10,3,1,gold);b(1,1,1,2,blue);}
 else if(action==='guitar'){b(9,1,2,8,ink);b(8,0,4,3,gold);b(5,7,6,5,gold);b(3,9,9,4,gold);b(7,8,3,3,ink);b(9,3,1,8,paper);}
 else if(action==='warm'){b(2,11,12,2,ink);b(5,5,7,6,gold);b(7,2,3,9,gold);b(4,7,2,4,'#c28364');b(8,7,2,4,paper);}
 else if(action==='rabbit-feed'){b(5,4,6,7,'#d39c60');b(6,11,3,2,'#d39c60');b(7,1,2,4,ink);b(4,2,4,2,'#8faa70');b(9,1,3,2,'#8faa70');b(6,6,3,1,paper);}
 else if(action==='rabbit-play'){b(4,6,8,6,paper);b(4,1,2,7,paper);b(10,0,2,8,paper);b(5,2,1,4,'#c99689');b(11,1,1,5,'#c99689');b(5,8,1,2,ink);b(10,8,1,2,ink);b(7,11,2,1,gold);}
 else if(action==='stretch'){b(6,1,4,3,gold);b(7,4,2,6,ink);b(2,3,5,2,ink);b(9,3,5,2,ink);b(1,1,2,3,ink);b(13,1,2,3,ink);b(5,9,2,4,ink);b(9,9,2,4,ink);}
 else if(action==='mirror'){b(4,1,8,10,gold);b(3,3,10,6,gold);b(5,2,6,7,blue);b(6,3,1,4,paper);b(7,10,2,3,gold);b(5,12,6,1,ink);}

 return g;
}
export function paintIntention(canvas:HTMLCanvasElement,action:RoomAction){const grid=intentionGrid(action);canvas.width=16;canvas.height=14;const c=canvas.getContext('2d')!;grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){c.fillStyle=color;c.fillRect(x,y,1,1);}}));}

export function hasIntention(action:RoomAction){return !['wander','admire'].includes(action);}
export function intentionLabel(action:RoomAction){return ({read:'Ein Buch lesen',paint:'Ein Bild malen',bed:'Schlafen gehen',switch:'Licht einschalten',type:'Am Computer arbeiten',cook:'Etwas kochen','fetch-food':'Vorräte holen','eat-meal':'Essen','eat-snack':'Einen kleinen Snack essen',wash:'Waschen',bathe:'Baden',toilet:'Zur Toilette gehen',listen:'Musik hören',drink:'Etwas trinken',sit:'Hinsetzen',water:'Pflanzen gießen','feed-fish':'Fische füttern','watch-tv':'Fernsehen',warm:'Am Kamin aufwärmen',guitar:'Gitarre spielen','rabbit-feed':'Möhrchen füttern','rabbit-play':'Mit Möhrchen spielen',stretch:'Sich strecken',mirror:'In den Spiegel schauen',flush:'Spülen'}as Partial<Record<RoomAction,string>>)[action]??'Ein kleines Vorhaben';}
