import { WALLS, FLOORS, STYLES } from './decor.ts';
import { roomBounds, utilityZone, compactPoint } from './room-layout.ts';
import type { FurnitureKind, Furnishing, HouseState, RoomAction, HouseZone } from '../shared/types.ts';
export const ZONE_NAMES:Record<HouseZone,string>={home:'Wohnstube',attic:'Dachstübchen',garden:'Kleiner Garten',kitchen:'Klecks-Küche',bathroom:'Wohlfühlbad'};
export function defaultZone(zone:HouseZone):Furnishing[]{
 if(zone==='home')return defaultHouse().furniture;
 if(zone==='kitchen')return[{id:'k-fridge',kind:'fridge',x:60,y:112,variant:0},{id:'k-counter',kind:'counter',x:100,y:112,variant:0},{id:'k-stove',kind:'stove',x:135,y:112,variant:0},{id:'k-sink',kind:'sink',x:174,y:112,variant:0},{id:'k-table',kind:'table',design:'bistro',x:139,y:138,variant:0},{id:'k-chair',kind:'chair',design:'stool',x:115,y:137,variant:0},{id:'k-lamp',kind:'lamp',design:'lantern',x:211,y:118,variant:0}].map(f=>compactPoint(f as Furnishing,zone));
 if(zone==='bathroom')return[{id:'b-toilet',kind:'toilet',x:65,y:117,variant:0},{id:'b-sink',kind:'sink',x:111,y:113,variant:1},{id:'b-mirror',kind:'mirror',x:111,y:66,variant:0},{id:'b-bath',kind:'bath',x:177,y:128,variant:0},{id:'b-towel',kind:'towel',x:203,y:78,variant:0},{id:'b-lamp',kind:'lamp',design:'lantern',x:226,y:123,variant:0}].map(f=>compactPoint(f as Furnishing,zone));
 if(zone==='attic')return[{id:'attic-desk',kind:'desk',design:'easel',x:182,y:128,variant:0},{id:'attic-shelf',kind:'bookshelf',design:'low',x:66,y:108,variant:1},{id:'attic-rug',kind:'rug',design:'round',x:128,y:134,variant:0},{id:'attic-lamp',kind:'lamp',design:'lantern',x:148,y:110,variant:0}];
 return[{id:'garden-plant',kind:'plant',design:'bonsai',x:186,y:128,variant:0},{id:'garden-chair',kind:'chair',design:'rocker',x:78,y:128,variant:0},{id:'garden-picnic',kind:'tea-set',design:'picnic',x:124,y:134,variant:0},{id:'garden-bowl',kind:'carrot-bowl',x:208,y:136,variant:0}];
}
export function zoneHouse(house:HouseState,zone:HouseZone):HouseState{const finish=house.surfaces?.[zone];return{...house,...finish,furniture:zone==='home'?house.furniture:house.rooms?.[zone]??defaultZone(zone)};}

export const ROOM_WIDTH = 256, ROOM_HEIGHT = 144, ROOM_FLOOR = 132, ROOM_WALL_FOOT = 90, MAX_FURNITURE = 40;
export const ROOM_LAYOUT_VERSION = 4, ROOM_DOOR_X = 24, ROOM_LADDER_X = 235;
export const FURNITURE_SCALE=.8;
/** Keep furniture at its actual pixel size; expand the old arrangement into the new room. */
export function roomPoint(x:number,y:number,layout=ROOM_LAYOUT_VERSION,wall=false){
 if(layout>=3)return{x,y};
 if(layout<2){x*=4/3;y*=7/6;}
 return{x:40+(x-15)*(ROOM_WIDTH-80)/162,y:wall?y*1.2:94+(y-73)*4/3};
}
export const FURNITURE: { kind: FurnitureKind; name: string; width: number; height: number; wall?: boolean }[] = [
  { kind: 'bed', name: 'Kuschelbett', width: 40, height: 30 }, { kind: 'table', name: 'Holztisch', width: 26, height: 24 },
  { kind: 'chair', name: 'Lieblingsstuhl', width: 16, height: 25 }, { kind: 'bookshelf', name: 'Bücherregal', width: 26, height: 39 },
  { kind: 'plant', name: 'Zimmerpflanze', width: 19, height: 29 }, { kind: 'lamp', name: 'Leselampe', width: 19, height: 34 },
  { kind: 'rug', name: 'Kuscheliger Teppich', width: 42, height: 12 }, { kind: 'picture', name: 'Hasenbild', width: 22, height: 22, wall: true },
  { kind: 'aquarium', name: 'Mini-Aquarium', width: 29, height: 29 }, { kind: 'cookie-jar', name: 'Vorratsdose', width: 17, height: 21 },
  { kind: 'mushroom', name: 'Pilzhocker', width: 20, height: 20 }, { kind: 'clock', name: 'Wanduhr', width: 18, height: 23, wall: true },
  { kind: 'sofa', name: 'Lesesofa', width: 38, height: 24 }, { kind: 'desk', name: 'Schreibtisch', width: 35, height: 29 },
  { kind: 'computer', name: 'Pixel-Rechner', width: 27, height: 22 }, { kind: 'tv', name: 'Röhrenfernseher', width: 28, height: 28 },
  { kind: 'record-player', name: 'Plattenspieler', width: 27, height: 28 }, { kind: 'fireplace', name: 'Kleiner Kamin', width: 31, height: 34 },
  { kind: 'tea-set', name: 'Teestündchen', width: 25, height: 22 }, { kind: 'wardrobe', name: 'Kleiderschrank', width: 27, height: 42 },
  { kind: 'carrot-bowl', name: 'Möhrchenschale', width: 17, height: 12 }, { kind: 'water-bowl', name: 'Wasserschale', width: 17, height: 10 },
  { kind: 'rabbit-bed', name: 'Hasenkörbchen', width: 25, height: 15 }, { kind: 'tunnel', name: 'Hasentunnel', width: 29, height: 20 },
  { kind: 'guitar', name: 'Klecks-Gitarre', width: 17, height: 34 }, { kind: 'toybox', name: 'Spielzeugkiste', width: 27, height: 23 },
  {kind:'fridge',name:'Vorratskühlschrank',width:25,height:43},{kind:'counter',name:'Küchenzeile',width:36,height:28},{kind:'stove',name:'Kleiner Herd',width:29,height:30},{kind:'sink',name:'Waschbecken',width:26,height:29},{kind:'toilet',name:'Porzellanthron',width:24,height:29},{kind:'mirror',name:'Wandspiegel',width:23,height:28,wall:true},{kind:'bath',name:'Schaumbad',width:47,height:29},{kind:'towel',name:'Handtuchhalter',width:19,height:23,wall:true},
];
export interface FurnitureDesign {id:string;name:string;width:number;height:number;action?:RoomAction}
export const DESIGNS:Partial<Record<FurnitureKind,FurnitureDesign[]>>={
  fridge:[{id:'retro',name:'Runder Retro-Kühlschrank',width:27,height:43,action:'fetch-food'}],
  counter:[{id:'wall-cabinet',name:'Hängeschrank mit Vorräten',width:32,height:27,action:'admire'},{id:'island',name:'Kochinsel',width:46,height:28,action:'cook'}],
  stove:[{id:'hearth',name:'Landhausherd',width:33,height:34,action:'cook'}],
  sink:[{id:'vanity',name:'Waschtisch mit Zahnputzbecher',width:35,height:31,action:'wash'},{id:'basin',name:'Keramikschüssel',width:23,height:25,action:'wash'}],
  bath:[{id:'clawfoot',name:'Wanne mit Löwenfüßen',width:43,height:31,action:'bathe'},{id:'shower',name:'Regendusche',width:29,height:47,action:'bathe'}],
  toilet:[{id:'vintage',name:'Nostalgie-Thron',width:25,height:34,action:'toilet'}],
  mirror:[{id:'medicine',name:'Kleines Spiegelschränkchen',width:29,height:30,action:'mirror'},{id:'round',name:'Runder Spiegel',width:25,height:25,action:'mirror'}],
  towel:[{id:'rack',name:'Handtuchregal',width:25,height:26,action:'wash'}],
  bed:[{id:'cot',name:'Kleines Feldbett',width:30,height:22},{id:'canopy',name:'Himmelbett',width:44,height:44}],
  chair:[{id:'bench',name:'Kleine Küchenbank',width:33,height:24,action:'sit'},{id:'stool',name:'Küchenhocker',width:14,height:16,action:'sit'},{id:'rocker',name:'Schaukelstuhl',width:23,height:29,action:'sit'}],
  table:[{id:'tea-cart',name:'Kleiner Teewagen',width:27,height:29,action:'drink'},{id:'bistro',name:'Runder Bistrotisch',width:23,height:25,action:'drink'},{id:'boardgame',name:'Spieletisch',width:34,height:24,action:'play-toy'}],
  bookshelf:[{id:'low',name:'Kleines Leseregal',width:34,height:22,action:'read'},{id:'library',name:'Hohe Bibliothek',width:24,height:47,action:'read'}],
  plant:[{id:'flowers',name:'Blühender Balkonkasten',width:31,height:22,action:'water'},{id:'cactus',name:'Minikaktus',width:14,height:18,action:'water'},{id:'bonsai',name:'Kleiner Bonsai',width:27,height:25,action:'water'}],
  lamp:[{id:'desk-lamp',name:'Tischleselampe',width:17,height:21,action:'read'},{id:'lantern',name:'Gemütliche Laterne',width:15,height:25,action:'warm'}],
  rug:[{id:'round',name:'Runder Sitzteppich',width:28,height:20,action:'sit'},{id:'yoga',name:'Kleine Turnmatte',width:34,height:14,action:'stretch'}],
  sofa:[{id:'armchair',name:'Gemütlicher Lesesessel',width:26,height:29,action:'read'},{id:'chaise',name:'Lange Ruheliege',width:48,height:24,action:'stretch'}],
  desk:[{id:'writing',name:'Kleines Schreibpult',width:29,height:27,action:'read'},{id:'easel',name:'Malerstaffelei',width:27,height:40,action:'paint'}],
  tv:[{id:'tiny',name:'Mini-Fernseher',width:19,height:21,action:'watch-tv'},{id:'cinema',name:'Kleines Heimkino',width:44,height:38,action:'watch-tv'}],
  aquarium:[{id:'bowl',name:'Rundes Fischglas',width:21,height:24,action:'feed-fish'},{id:'pond',name:'Kleiner Zimmerteich',width:39,height:19,action:'feed-fish'}],
  toybox:[{id:'ball-basket',name:'Korb voller Spielzeug',width:22,height:21,action:'play-toy'},{id:'blocks',name:'Bunte Bauklötze',width:33,height:19,action:'play-toy'}],
  'rabbit-bed':[{id:'burrow',name:'Möhrchens Höhle',width:30,height:25,action:'rabbit-play'},{id:'pillow',name:'Hasenkissen',width:24,height:10,action:'rabbit-play'}],
  'record-player':[{id:'console',name:'Plattentruhe',width:39,height:32,action:'listen'}],
  'tea-set':[{id:'kettle',name:'Emaillekessel & Tasse',width:28,height:25,action:'drink'},{id:'teacup',name:'Kleiner Tassenhocker',width:17,height:19,action:'drink'},{id:'picnic',name:'Picknickdecke',width:32,height:14,action:'drink'}],
};
export const furnitureDesigns=(kind:FurnitureKind):FurnitureDesign[]=>{const base=FURNITURE.find(i=>i.kind===kind)!;return[{id:'classic',name:base.name,width:base.width,height:base.height},...(DESIGNS[kind]??[])];};
export function furnitureInfo(item:FurnitureKind|Furnishing,design?:string){const kind=typeof item==='string'?item:item.kind,id=typeof item==='string'?design:item.design,base=FURNITURE.find(i=>i.kind===kind)!,extra=DESIGNS[kind]?.find(d=>d.id===id);return{...base,...(extra??{}),...(id==='wall-cabinet'?{wall:true}:{}),design:extra?.id??'classic'};}
export const furnitureAction=(item:Furnishing):RoomAction|undefined=>item.kind==='lamp'?'switch':furnitureInfo(item).action??ROOM_INTERACTIONS[item.kind];
/** Surface under the pet's body, in room coordinates, matching each actual cushion. */
export function furnitureSeat(item:Furnishing){
 const info=furnitureInfo(item);let row:number;
 if(item.kind==='chair')row=info.design==='classic'?14:info.design==='bench'?13:info.height-11;
 else if(item.kind==='sofa')row=13;
 else if(item.kind==='mushroom')row=10;
 else return null;
 const compressed=(item.kind==='chair'||item.kind==='sofa') ? .92 : 1;
 return{x:item.x,y:item.y-(info.height-row)*FURNITURE_SCALE*compressed};
}
export const defaultHouse = (): HouseState => ({ layoutVersion: ROOM_LAYOUT_VERSION, wallpaper: 'linen', floor: 'oak', furnitureScale: .8, furnitureStyle: 'country', lights: 'auto', rooms:{attic:defaultZone('attic'),garden:defaultZone('garden'),kitchen:defaultZone('kitchen'),bathroom:defaultZone('bathroom')}, furniture: [
  { id: 'bed', kind: 'bed', x: 66, y: 132, variant: 0 }, { id: 'rug', kind: 'rug', x: 130, y: 136, variant: 0 },
  { id: 'shelf', kind: 'bookshelf', x: 56, y: 100, variant: 0 }, { id: 'plant', kind: 'plant', x: 204, y: 124, variant: 0 },
  { id: 'lamp', kind: 'lamp', x: 106, y: 112, variant: 0 }, { id: 'picture', kind: 'picture', x: 56, y: 60, variant: 0 },
  { id: 'sofa', kind: 'sofa', x: 132, y: 122, variant: 0 }, { id: 'bowl', kind: 'carrot-bowl', x: 180, y: 136, variant: 0 },
  { id: 'rabbit-bed', kind: 'rabbit-bed', x: 212, y: 136, variant: 0 },
] });
export function clampFurniture(item: Furnishing, _legacyScale = FURNITURE_SCALE): Furnishing {
  const design=furnitureDesigns(item.kind).find(d=>d.id===item.design)?.id;
  const{design:_oldDesign,...plain}=item;item=design&&design!=='classic'?{...plain,design}:plain;
  const scale=FURNITURE_SCALE,info = furnitureInfo(item), half = info.width * scale / 2;
  return { ...item, x: Math.round(Math.max(7 + half, Math.min(ROOM_WIDTH - 7 - half, item.x)) / 2) * 2,
    y: Math.round(Math.max(info.wall ? 28 + info.height * scale : ROOM_WALL_FOOT+4, Math.min(info.wall ? ROOM_WALL_FOOT-8 : ROOM_HEIGHT - 6, item.y)) / 2) * 2,
    variant: Math.max(0, Math.min(2, Math.round(item.variant))) };
}
export function sanitizeHouse(value: unknown, base: HouseState = defaultHouse()): HouseState {
  const next = { ...base, furnitureScale:FURNITURE_SCALE, furniture: base.furniture.map(item => ({ ...item })) };
  if (!value || typeof value !== 'object') return next;
  const data = value as Record<string, unknown>;
  if (WALLS.some(w=>w.id===data.wallpaper)) next.wallpaper = data.wallpaper as HouseState['wallpaper'];
  if (FLOORS.some(f=>f.id===data.floor)) next.floor = data.floor as HouseState['floor'];
  if (['country', 'scandi', 'arcade', 'forest'].includes(String(data.furnitureStyle))) next.furnitureStyle = data.furnitureStyle as HouseState['furnitureStyle'];
  next.lights='auto';
  if (Array.isArray(data.furniture)) {
    const used = new Set<string>(), layout = Number(data.layoutVersion)>=3?3:data.layoutVersion===2?2:1;
    next.furniture = data.furniture.slice(0, MAX_FURNITURE).flatMap(raw => {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !/^[\w-]{1,60}$/.test(raw.id) || used.has(raw.id) || !FURNITURE.some(info => info.kind === raw.kind) || ![raw.x, raw.y, raw.variant].every(Number.isFinite)) return [];
      used.add(raw.id); const point=roomPoint(raw.x,raw.y,layout,!!furnitureInfo(raw.kind).wall);return [clampFurniture({ id: raw.id, kind: raw.kind, ...point, variant: raw.variant,...(typeof raw.design==='string'?{design:raw.design}:{}),...(typeof raw.supportId==='string'?{supportId:raw.supportId}:{}),...(typeof raw.style==='string'&&Object.hasOwn(STYLES,raw.style)?{style:raw.style as NonNullable<Furnishing['style']>}:next.furnitureStyle&&next.furnitureStyle!=='country'?{style:next.furnitureStyle}:{}) }, next.furnitureScale)];
    });
    if (!next.furniture.some(item => item.kind === 'bed')) { const bed = { ...defaultHouse().furniture[0] }; let suffix = 0; while (used.has(bed.id)) bed.id = `bed-required-${++suffix}`; next.furniture = [bed, ...next.furniture.slice(0, MAX_FURNITURE - 1)]; }
  }
  if(base.rooms!==undefined&&(data.rooms===undefined||!(data.rooms as Record<string,unknown>).kitchen))next.furniture=next.furniture.map(f=>furnitureInfo(f).wall&&f.x>=80&&f.x<=157?{...f,x:56,y:60}:f);
  next.furniture=resolveSupports(next).furniture;
  const rooms:NonNullable<HouseState['rooms']>={};
  for(const zone of ['attic','garden','kitchen','bathroom']as const){const own=data.rooms&&typeof data.rooms==='object'?(data.rooms as Record<string,unknown>)[zone]:undefined,candidate=own??base.rooms?.[zone];if(Array.isArray(candidate)){const sanitized=sanitizeHouse({layoutVersion:own?data.layoutVersion??2:3,furniture:candidate,furnitureStyle:next.furnitureStyle},{...defaultHouse(),rooms:undefined});rooms[zone]=sanitized.furniture.filter(f=>f.kind!=='bed'||candidate.some(raw=>raw&&raw.kind==='bed'&&raw.id===f.id)).map(f=>clampZoneFurniture(own&&Number(data.layoutVersion??2)<4?compactPoint(f,zone):f,zone));}}
  if(Object.keys(rooms).length)next.rooms=rooms;
  next.roomLights={};
  next.surfaces={};for(const zone of ['home','attic','garden','kitchen','bathroom']as const){const v=(data.surfaces as HouseState['surfaces'])?.[zone];if(v&&WALLS.some(w=>w.id===v.wallpaper)&&FLOORS.some(f=>f.id===v.floor))next.surfaces[zone]={wallpaper:v.wallpaper,floor:v.floor};}
  if(!Object.keys(next.surfaces).length)delete next.surfaces;
  const a=data.artwork as HouseState['artwork'];if(a&&['nature','animal','art','food','other'].includes(a.subject)&&Number.isFinite(a.seed)&&Number.isFinite(a.at))next.artwork={subject:a.subject,seed:Math.max(0,Math.floor(a.seed))%4294967296,at:Math.max(0,a.at),...(typeof a.itemId==='string'&&/^[\w-]{1,60}$/.test(a.itemId)?{itemId:a.itemId}:{})};
  next.lampStates={};const ids=new Set([next.furniture,...Object.values(next.rooms??{})].flat().map(f=>f.id));if(data.lampStates&&typeof data.lampStates==='object')for(const [id,on]of Object.entries(data.lampStates))if(ids.has(id)&&typeof on==='boolean')next.lampStates[id]=on;
  next.preferences={};if(data.preferences&&typeof data.preferences==='object')for(const[id,count]of Object.entries(data.preferences).slice(0,40))if(ids.has(id)&&typeof count==='number'&&Number.isFinite(count))next.preferences[id]=Math.max(0,Math.min(20,count));
  next.layoutVersion = ROOM_LAYOUT_VERSION; return next;
}
export const ROOM_INTERACTIONS: Partial<Record<FurnitureKind, RoomAction>> = { fridge:'fetch-food',counter:'cook',stove:'cook',sink:'wash',toilet:'toilet',mirror:'mirror',bath:'bathe',towel:'wash',bed:'bed', bookshelf: 'read', plant: 'water', picture: 'admire', clock: 'admire', chair: 'sit', sofa: 'sit', mushroom: 'sit', aquarium: 'feed-fish', table: 'drink', 'tea-set': 'drink', desk: 'read', computer: 'type', tv: 'watch-tv', 'record-player': 'listen', fireplace: 'warm', guitar: 'guitar', 'carrot-bowl': 'rabbit-feed', 'water-bowl': 'rabbit-feed', 'rabbit-bed': 'rabbit-play', tunnel: 'rabbit-play', toybox: 'rabbit-play', wardrobe: 'admire' };
export { RoomLife } from './room-life.ts';

/** A tabletop device follows its actual supporting instance; deletion puts it safely on the floor. */
export function resolveSupports(house:HouseState):HouseState{
 const furniture=house.furniture.map(item=>{if(!item.supportId)return item;const {supportId,...plain}=item,support=house.furniture.find(f=>f.id===supportId&&f.id!==item.id&&['desk','table','counter'].includes(f.kind));if(!support||!['computer','tea-set','cookie-jar'].includes(item.kind))return{...plain,y:ROOM_FLOOR};return{...item,x:support.x,y:furnitureTop(support)};});return{...house,furniture};
}

export function furnitureTop(item:Furnishing){const info=furnitureInfo(item),row=item.kind==='counter'?2:item.kind==='desk'?(item.design==='writing'?9:info.height-12):item.design==='bistro'?3:item.design==='boardgame'?4:5;return Math.round(item.y-(info.height-row)*FURNITURE_SCALE);}

export function clampZoneFurniture(item:Furnishing,zone:HouseZone):Furnishing{const f=clampFurniture(item);if(!utilityZone(zone))return f;const b=roomBounds(zone),info=furnitureInfo(f),half=info.width*FURNITURE_SCALE/2;return{...f,x:Math.max(Math.ceil((b.x+6+half)/2)*2,Math.min(Math.floor((b.x+b.width-6-half)/2)*2,f.x)),y:Math.max(Math.ceil((info.wall?b.y+5+info.height*FURNITURE_SCALE:104)/2)*2,Math.min(info.wall?88:138,f.y))}}
