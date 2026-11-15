import type { AlbumArt, AlbumEntry, Pose } from './types.ts';
import type { PixelGrid } from './pixels.ts';
import { characterGrid, houseGrid } from './art.ts';
import { furnitureGrid, rabbitGrid } from './interior-art.ts';
import { planeGrid } from './flight-art.ts';
import { sunglassesGrid } from './accessories.ts';
import { furnitureInfo } from '../core/house.ts';
import { propGrid } from './living-art.ts';
import { hashText } from '../core/journal-keys.ts';

const pastWeather=(entry:AlbumEntry)=>entry.art?.weather??(entry.kind==='weather'?/schnee/i.test(entry.caption+entry.title)?{code:73,rain:0,snow:1}:/hagel|gewitter/i.test(entry.caption+entry.title)?{code:95,rain:4,snow:0}:/regen|tropfen/i.test(entry.caption+entry.title)?{code:63,rain:3,snow:0}:undefined:undefined);
export const ALBUM_WIDTH=192,ALBUM_HEIGHT=120;
/** Original, static illustrations from bounded event facts; never screen captures. */
export function albumPicture(entry:AlbumEntry):PixelGrid{
 const weather=pastWeather(entry),a=entry.art,seed=a?.seed??parseInt(hashText(entry.kind+entry.title+entry.caption),36),night=a?.night??false;
 const look=a?.look??{palette:'biscuit' as const,hat:'leaf' as const,outfit:'none' as const,stage:0};
 const g:PixelGrid=Array.from({length:ALBUM_HEIGHT},()=>Array(ALBUM_WIDTH).fill('#e7dcc1'));
 const ink='#4d493d',wood=a?.house.furniture==='forest'?'#78926e':a?.house.furniture==='scandi'?'#b7a482':'#ac805a',edge='#d8b98b',paper='#efe6ca',blue=night?'#3f566a':weather&&weather.code>=3?'#9eb8b8':'#b3d0c8';
 const b=(x:number,y:number,w:number,h:number,c:string)=>{for(let yy=Math.round(y);yy<Math.round(y+h);yy++)for(let xx=Math.round(x);xx<Math.round(x+w);xx++)if(g[yy]&&xx>=0&&xx<ALBUM_WIDTH)g[yy][xx]=c;};
 const frame=(x:number,y:number,w:number,h:number,c:string)=>{b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,c);};
 const line=(x:number,y:number,xx:number,yy:number,c:string)=>{const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)b(x+(xx-x)*i/n,y+(yy-y)*i/n,1,1,c);};
 const oval=(cx:number,cy:number,rx:number,ry:number,c:string)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)b(x,y,1,1,c);};
 const blit=(grid:PixelGrid,x:number,y:number,s=1,flip=false)=>grid.forEach((row,yy)=>row.forEach((c,xx)=>{if(c)b(x+(flip?row.length-xx-1:xx)*s,y+yy*s,s,s,c);}));
 const avatar=(x:number,foot:number,pose:Pose='happy',s=1.2,flip=false,glasses=false)=>{let grid=characterGrid(pose,seed%8,look);if(glasses)grid=sunglassesGrid(grid,'front');blit(grid,x-24*s,foot-36*s,s,flip);};
 const bunny=(x:number,foot:number,pose:'idle'|'sleep'|'hop'='idle')=>{const q=rabbitGrid(seed%3,pose);blit(q,x-q[0].length/2,foot-q.length*.9,.9);};
 const star=(x:number,y:number,c='#e6c579')=>{b(x,y-3,1,7,c);b(x-3,y,7,1,c);b(x-1,y-1,3,3,c);};
 const floor=(top=83)=>{b(4,top,184,33,a?.house.floor==='stone'?'#b2b6a6':a?.house.floor==='walnut'?'#b78b68':'#cfad7e');for(let y=top+6;y<116;y+=7){b(4,y,184,1,'#ad8f6b');for(let x=9+(y%3)*13;x<187;x+=31){b(x,y-5,1,5,'#b99c75');b(x+4,y-3,9,1,'#ddbd8e');}}b(4,top,184,2,wood);};
 const window=(x=127,y=21)=>{frame(x,y,45,40,wood);frame(x+3,y+3,39,32,blue);if(night){b(x+29,y+7,5,5,'#ece0ae');b(x+31,y+5,5,5,blue);for(let i=0;i<5;i++)b(x+7+(i*13)%30,y+6+(i*7)%21,1,1,'#dce5cf');}else{if(!weather||weather.code<3)oval(x+31,y+10,4,4,'#efd093');b(x+5,y+25,34,7,'#9eb58b');b(x+13,y+22,12,6,'#abc29a');}
  const w=pastWeather(entry);if(w&&([51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,97,99].includes(w.code)||w.rain||w.snow))for(let i=0;i<15;i++){const xx=x+5+(i*13+seed%7)%33,yy=y+5+(i*7)%25;b(xx,yy,w.snow?2:1,w.snow?1:3,'#dbe8dd');}
  b(x+21,y+3,2,32,wood);b(x+3,y+18,39,2,wood);b(x-2,y+37,49,4,edge);for(const xx of[x-3,x+40]){b(xx,y-1,6,33,'#bc9780');b(xx+1,y,1,30,'#e6c8a0');b(xx,y+29,6,2,edge);}};
 const room=()=>{b(4,4,184,80,a?.house.wall==='sage'?'#cbd5b0':a?.house.wall==='night'?'#b6c2ca':'#e9d9b4');for(let x=10;x<187;x+=11){b(x,7,1,75,'#ccbc98');for(let y=14;y<78;y+=16){b(x+4,y,2,2,'#f7e8c1');b(x+5,y-1,1,1,'#c6b08c');}}b(4,5,184,3,wood);b(6,6,180,1,edge);floor();window();};
 const garden=()=>{b(4,4,184,82,blue);for(let i=0;i<3;i++){const x=15+(i*57+seed%19)%147,y=14+i%2*9;b(x,y,28,3,night?'#768c93':'#eef0d6');b(x+6,y-3,15,3,night?'#768c93':'#eef0d6');}if(night){b(166,13,6,6,'#e6dbad');b(169,11,6,6,blue);}else if(!weather||weather.code<3)oval(170,17,5,5,'#efd095');
  for(let x=8;x<188;x+=17){oval(x+8,65+(x%3)*2,14,17,night?'#749788':'#a5bf8c');b(x+7,65,2,21,'#8c9e73');}b(4,84,184,32,'#b6b091');for(let x=7;x<185;x+=13){frame(x,66,5,29,'#b89b74');b(x+1,64,3,4,edge);b(x+1,69,1,23,'#e4cca4');}for(const y of[78,91]){b(5,y,182,3,wood);b(6,y,180,1,edge);}for(let y=99;y<116;y+=7)for(let x=5+(y%3)*7;x<187;x+=19){b(x,y,18,1,'#d2c6a2');b(x,y,1,5,'#998f75');}for(let x=11;x<183;x+=53){blit(furnitureGrid('plant',seed%3,0,false,12,0,'forest','bonsai'),x-5,83,.8);}};
 const object=(kind:Parameters<typeof furnitureGrid>[0],x:number,foot:number,design?:string,s=1)=>{const q=furnitureGrid(kind,seed%3,0,night,12,0,a?.house.furniture??'country',design);blit(q,x-q[0].length*s/2,foot-q.length*s,s);};
 const activity=a?.activity??(entry.kind==='project'?'note':entry.kind==='weather'?'weather':entry.kind==='meal'?'cook':'');
 if(entry.kind==='daily'){
  if(activity==='plant-care'&&a?.zone==='garden')garden();else room();
  if(activity==='tea-reading'){object('sofa',88,113,'armchair',1.2);avatar(88,105,'read-seated',1.25);object('table',137,112,'tea-cart');frame(125,83,8,6,paper);b(133,84,3,3,wood);for(let i=0;i<2;i++)b(127+i*3,73-i*3,1,6,'#e4dbc0');object('bookshelf',29,104,'low');}
  else if(activity==='painting'){object('desk',133,112,'easel',1.2);frame(118,64,29,30,paper);if(a?.subject==='nature'){line(132,88,132,70,'#7c9769');oval(126,75,5,2,'#98af7d');oval(137,80,5,3,'#9cb782');}else{oval(132,82,7,5,'#b59a79');b(127,70,3,8,'#b59a79');b(135,69,3,9,'#b59a79');}avatar(84,110,'paint',1.2);object('plant',34,108,'flowers');}
  else if(activity==='plant-care'){for(const [x,d]of [[33,'bonsai'],[133,'flowers'],[165,'cactus']]as const)object('plant',x,110,d);avatar(86,109,'pour',1.2);frame(99,93,10,7,'#8cafaa');line(108,94,118,98,'#9fbfb0');for(let i=0;i<3;i++)b(119+i*2,99+i*2,1,2,'#a7caca');}
  else if(activity==='rabbit-care'){object('rabbit-bed',145,111,'pillow');object('carrot-bowl',38,111);object('water-bowl',60,112);avatar(93,109,'brush',1.2);bunny(114,111);b(112,100,3,6,'#d8a064');b(112,98,4,2,'#8fa777');}
  else if(activity==='record-night'){object('record-player',139,111,'console');object('bookshelf',31,99,'low');avatar(86,109,'disco',1.2,false,true);for(const[x,y]of[[48,42],[106,28],[160,61]]){b(x,y,1,7,ink);b(x,y,5,1,ink);oval(x-2,y+7,2,1,'#b8a06c');}frame(155,89,12,14,'#c2aa85');oval(161,96,4,4,'#47554b');}
  else{object('bed',81,112);object('lamp',140,109);avatar(81,102,'read-seated',1.2);bunny(115,112,'sleep');b(76,97,12,10,'#a6a1bf');b(77,98,10,2,'#d2c5ce');star(38,32);}
 }else if(entry.kind==='flight'||a?.game==='flight'){

  b(4,4,184,112,'#afcfcc');for(let i=0;i<5;i++){const x=8+(i*43+seed%17)%159,y=14+(i*19)%70;b(x,y,25,4,'#edf0d9');b(x+6,y-3,12,4,'#edf0d9');}for(const x of[29,157]){frame(x,5,12,35+(seed%9),'#92aa82');b(x-3,39+seed%9,18,5,'#c1cc9c');}blit(planeGrid(0,'back'),51,52,1.8);avatar(93,82,'happy',1.25);blit(planeGrid(0,'front'),51,52,1.8);
 }else if(entry.kind==='game'||entry.kind==='jump'){
  if(activity==='fetch'){
   b(4,4,184,112,blue);frame(16,38,111,48,paper);b(17,39,109,6,'#adc0af');for(let i=0;i<3;i++)b(21+i*5,41,2,2,['#c4917f','#d3b37b','#93ab87'][i]);b(23,53,53,2,'#c0c8b2');b(23,59,84,1,'#d5d8c4');b(23,65,67,1,'#d5d8c4');b(4,112,184,4,wood);for(let i=0;i<11;i++)frame(13+i*15,106,9,8,['#c9b389','#abc3ae','#c6b7a3'][i%3]);avatar(105,38,'throw',1.05);const tx=150,ty=82;if(a?.toy==='frisbee'){oval(tx,ty,8,2,'#d9b270');oval(tx,ty-1,5,1,'#efcc8a');}else if(a?.toy==='plane'){line(tx-7,ty+4,tx+8,ty-2,'#e9e2c6');line(tx+8,ty-2,tx-2,ty-4,'#d1c6a7');}else{oval(tx,ty,5,5,'#c58c70');line(tx-3,ty-3,tx+3,ty+3,'#edc798');line(tx-3,ty+3,tx+3,ty-3,'#edc798');}for(let i=0;i<5;i++){const t=i/5;b(128+t*20,46+t*38-Math.sin(t*Math.PI)*14,1,2,'#718a80');}
  }else if(activity==='music'){room();object('record-player',136,106);b(127,81,15,1,'#d1c79c');oval(133,84,6,2,'#444d45');avatar(88,108,'dance',1.2,false,true);for(const[x,y]of[[44,38],[107,28],[157,70]]){b(x,y,1,7,ink);b(x,y,5,1,ink);oval(x-2,y+7,2,1,'#b49b61');}}
  else{b(4,4,184,112,night?'#607b87':'#b7d4ce');for(let i=0;i<4;i++){const x=13+(i*46+seed%19)%150,y=17+i%3*13;b(x,y,28,4,'#eef1dd');b(x+7,y-4,12,4,'#eef1dd');}for(const[x,y]of[[14,84],[73,65],[136,42]]){frame(x,y,35,6,'#99b99e');b(x+2,y,31,1,'#d5dfad');b(x+4,y+5,3,2,'#6d8e79');}avatar(90,67,'jump',1.15);if(a?.game==='catch'||entry.kind==='game'){for(const[x,y]of[[35,31],[147,75],[170,24]]){oval(x,y,5,4,'#c69a62');b(x-2,y-1,1,1,ink);b(x+2,y+2,1,1,ink);}frame(72,104,40,7,wood);b(75,102,34,4,'#e4c594');}}
 }else if(['home','house-upgrade','welcome'].includes(entry.kind)&&activity!=='arrange'&&activity!=='first-visit'){
  garden();const h=a?.house;blit(houseGrid(h?.color??'terracotta',false,false,h?.style??'cottage',h?.tier??0),91,43,1.2);blit(houseGrid(h?.color??'terracotta',true,false,h?.style??'cottage',h?.tier??0),91,43,1.2);avatar(53,110,'wave',1.1);bunny(78,111);if(entry.kind==='house-upgrade')for(const[x,y]of[[26,22],[166,30],[79,51]])star(x,y);
 }else if(entry.kind==='parcours'){
  garden();const kind=(['swing','slide','carousel','trampoline','seesaw','hoop'].includes(activity)?activity:'swing') as Parameters<typeof propGrid>[0],q=propGrid(kind,seed%3),x=103,y=111-q.length*.9;blit(q,x-q[0].length*.45,y,.9);avatar(kind==='swing'?103:58,kind==='swing'?y+57:109,kind==='slide'?'wave':'happy',1.05);bunny(158,112);
 }else if(entry.kind==='weather'){
  if(a?.zone==='garden'){garden();frame(8,34,31,79,wood);b(11,37,25,74,'#c9ad7d');b(8,31,34,5,edge);}else room();const w=pastWeather(entry);
  if(a?.zone==='garden'&&w)for(let i=0;i<59;i++){const x=42+(i*31+seed%17)%140,y=9+(i*23)%99;if(w.snow||[71,73,75,77,85,86].includes(w.code))b(x,y,2,1,'#edf1df');else if(w.rain||w.code>=51)b(x,y,1,5,'#cce0df');}avatar(81,109,'look',1.15);bunny(114,111);object('tea-set',141,110,'picnic',.9);
 }else{
  if(a?.zone==='garden')garden();else room();
  if(entry.kind==='home'){
   const pieces=a?.pieces?.length?a.pieces:a?.zone==='kitchen'?[{kind:'fridge' as const,variant:0},{kind:'counter' as const,variant:0},{kind:'stove' as const,variant:0}]:a?.zone==='bathroom'?[{kind:'sink' as const,variant:1},{kind:'bath' as const,variant:0}]:a?.zone==='attic'?[{kind:'desk' as const,design:'easel',variant:0},{kind:'bookshelf' as const,variant:1}]:a?.zone==='garden'?[{kind:'plant' as const,design:'bonsai',variant:0},{kind:'chair' as const,design:'rocker',variant:0}]:[{kind:'bed' as const,variant:0},{kind:'sofa' as const,variant:0},{kind:'bookshelf' as const,variant:0}];
   pieces.slice(0,4).forEach((p,i)=>{const q=furnitureGrid(p.kind,p.variant,0,night,12,0,p.style??a?.house.furniture??'country',p.design),wall=furnitureInfo(p.kind,p.design).wall,x=[30,137,164,104][i],foot=wall?56:108;blit(q,x-q[0].length*.45,foot-q.length*.9,.9);});avatar(75,110,activity==='first-visit'?'wave':'happy',1.2);bunny(108,112);
  }else if(entry.kind==='meal'){
   if(a?.dish==='snack'||activity==='fridge'){object('fridge',39,108);avatar(88,108,'eat',1.2,true);oval(76,94,4,3,'#bc8e58');b(75,93,1,1,ink);object('table',141,110,'bistro');}
   else{object('counter',36,106);object('stove',136,106);avatar(88,108,'eat',1.2);object('table',88,111,'bistro');frame(77,101,24,4,'#e9dfbf');if(a?.dish==='soup'){oval(89,100,7,2,'#6b8a80');b(84,98,10,2,'#ceac6b');}else{b(82,99,13,2,a?.dish==='pancake'?'#dfba73':'#b98b54');b(84,98,9,1,'#efd398');}for(let i=0;i<3;i++)b(85+i*4,84-i%2*3,1,7,'#efe7c9');}
  }else if(entry.kind==='rabbit'){
   object('rabbit-bed',145,112,'pillow');object('carrot-bowl',37,110);avatar(88,109,activity==='chase'?'run':activity==='cuddle'?'sit':'wave',1.15);bunny(activity==='cuddle'?104:126,111,activity==='chase'?'hop':'idle');
   if(['brush','feed','seat'].includes(activity)){b(112,99,3,7,'#d8a164');b(112,97,4,3,'#91aa72');}if(activity==='slippers'){b(130,107,9,3,'#839d99');b(132,105,5,3,'#becdba');}if(activity==='brush'){line(123,99,133,93,wood);b(131,91,4,4,'#91ab75');}if(activity==='cuddle'){b(101,76,3,2,'#ce978b');b(104,76,3,2,'#ce978b');b(102,78,4,3,'#ce978b');}
  }else if(activity==='paint'){
   object('bookshelf',30,98,'low',.9);object('desk',130,111,'easel',1.1);frame(116,64,26,29,paper);if(a?.subject==='nature'){line(130,86,130,69,'#819b70');oval(124,74,4,2,'#92aa77');oval(135,78,4,3,'#a8bf88');}else{oval(126,75,5,4,'#caa77e');b(123,68,2,6,'#caa77e');b(129,67,2,7,'#caa77e');b(121,84,17,2,'#9ab295');}avatar(86,110,'paint',1.2);
  }else if(entry.kind==='discovery'){
   object('plant',39,109,'bonsai');avatar(85,110,a?.subject==='nature'?'wave':'look',1.2);frame(115,67,47,32,paper);const subject=a?.subject??(/natur|pflanz/i.test(entry.title)?'nature':/tier/i.test(entry.title)?'animal':'art');
   if(subject==='animal'){oval(139,87,6,4,'#a68d6c');for(const[x,y]of[[131,79],[137,76],[144,77],[149,81]])oval(x,y,2,3,'#a68d6c');}else if(subject==='nature'){line(139,92,139,72,'#79966c');for(const[x,y]of[[133,79],[145,75],[145,86]])oval(x,y,5,2,'#94ac78');}else{b(121,73,33,19,'#adc2b5');oval(147,77,3,3,'#e2c07e');for(let x=122;x<154;x++)b(x,87-Math.round(Math.sin(x*.2)*4),1,7,'#90a37a');}b(119,95,39,1,edge);
  }else if(entry.kind==='project'){
   object('desk',112,111,'writing',1.35);avatar(70,110,'read',1.2);frame(101,86,24,17,paper);b(112,87,1,14,wood);for(let y=90;y<100;y+=4){b(104,y,6,1,'#baa27c');b(116,y,6,1,'#baa27c');}line(130,83,126,100,wood);b(129,82,2,5,'#92ac77');if(a?.subject==='nature')object('plant',151,91,'bonsai',.8);if(a?.subject==='animal'){oval(145,88,3,2,'#bca277');for(const[x,y]of[[141,84],[145,82],[149,84]])oval(x,y,1,2,'#bca277');}if(a?.subject==='art'){b(147,82,8,7,'#c79b8a');b(147,82,2,7,'#b4c5a0');}frame(20,25,30,28,edge);b(25,31,19,1,'#f1e6c6');b(26,35,15,1,'#f1e6c6');
  }else if(entry.kind==='progress'){
   object('desk',122,111);object('computer',122,91);avatar(75,110,'proud',1.2);line(116,77,121,82,'#bad19b');line(121,82,132,68,'#bad19b');star(41,47);bunny(158,112);
  }else{object('sofa',88,112);object('bookshelf',31,96,'low');object('lamp',151,106);avatar(88,103,'read-seated',1.2);bunny(124,112);}
 }
 if(a?.score!==undefined){const digits:Record<string,string[]>={'0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111']},text=String(a.score);frame(9,9,15+text.length*5,13,'#f1e3bc');b(13,13,2,5,'#b89a61');for(let i=0;i<text.length;i++)digits[text[i]].forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='1')b(20+i*5+x,13+y,1,1,ink);}));if(a.record)star(47+text.length*5,15);}
 // Paper frame, corner mounts, one quiet identifying print mark.
 for(const[x,y]of[[2,2],[183,2],[2,111],[183,111]]){b(x,y,7,1,'#c6b68f');b(x,y,1,7,'#c6b68f');}
 for(let x=5;x<187;x+=6)b(x,117,3,1,'#cdbb95');b(176,109,1,5,wood);b(179,109,1,1,wood);b(178,111,1,1,wood);b(179,113,1,1,wood);
 return g;
}
export const albumImageKey=(entry:AlbumEntry)=>'journal:'+entry.id+':'+(entry.art?hashText(JSON.stringify(entry.art)):hashText(entry.title+entry.caption));
