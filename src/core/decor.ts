import type { FurnitureKind, FurnitureStyle, WallMaterial, FloorMaterial, Rect } from '../shared/types.ts';
export const STYLES:Record<FurnitureStyle,string>={country:'Landhaus',scandi:'Skandi',arcade:'Arcade',forest:'Wald'};
export const WALLS:Array<{id:WallMaterial;name:string;group:string}>= [
 {id:'linen',name:'Warmes Leinen',group:'Tapeten'},{id:'sage',name:'Salbei',group:'Tapeten'},{id:'night',name:'Abendblau',group:'Tapeten'},
 {id:'botanical',name:'Kleiner Blütengarten',group:'Tapeten'},{id:'stripes',name:'Feine Streifen',group:'Tapeten'},
 {id:'paneling',name:'Honigholz-Paneele',group:'Holz'},{id:'white-tile',name:'Cremefliesen',group:'Fliesen'},{id:'mint-tile',name:'Salbeikeramik',group:'Fliesen'},
 {id:'brick',name:'Warmer Backstein',group:'Stein'},{id:'plaster',name:'Heller Kalkputz',group:'Stein'}];
export const FLOORS:Array<{id:FloorMaterial;name:string;group:string}>=[
 {id:'oak',name:'Eichendielen',group:'Holz'},{id:'walnut',name:'Nussbaum',group:'Holz'},{id:'herringbone',name:'Fischgrätparkett',group:'Holz'},{id:'whitewood',name:'Gekalkte Dielen',group:'Holz'},
 {id:'terracotta',name:'Terrakotta',group:'Fliesen'},{id:'checker',name:'Kleine Schachbrettfliesen',group:'Fliesen'},{id:'mosaic',name:'Blaues Mosaik',group:'Fliesen'},
 {id:'stone',name:'Heller Naturstein',group:'Stein'},{id:'slate',name:'Schiefer',group:'Stein'},{id:'woven',name:'Gewebter Teppich',group:'Textil'}];
export const GROUPS:Record<string,{name:string;kinds:FurnitureKind[]}>= {
 living:{name:'Wohnen',kinds:['bed','chair','sofa','mushroom','table','bookshelf','wardrobe']},
 kitchen:{name:'Küche',kinds:['fridge','counter','stove','sink','tea-set','cookie-jar']},
 bathroom:{name:'Bad',kinds:['toilet','bath','sink','mirror','towel']},
 hobbies:{name:'Hobbys',kinds:['desk','computer','tv','record-player','guitar','toybox']},
 decor:{name:'Deko & Licht',kinds:['plant','lamp','rug','picture','clock','aquarium','fireplace']},
 rabbit:{name:'Möhrchen',kinds:['carrot-bowl','water-bowl','rabbit-bed','tunnel','toybox']}};
/** Anchor to actual visible room bounds. Editor expansion never changes the room scale. */
export function editorPlacement(room:Rect,screen:Rect,height:number,editing:boolean){
 const gap=6,available=room.y-gap-6,maxHeight=Math.min(height,Math.max(100,screen.height-20));
 const sideWidth=Math.min(360,screen.width*.38),right=screen.width-(room.x+room.width);
 if(editing&&available<Math.min(height,260)&&Math.max(room.x,right)>sideWidth+gap+8){const x=right>=room.x?room.x+room.width+gap:room.x-sideWidth-gap;return{x,y:Math.max(6,Math.min(screen.height-maxHeight-6,room.y)),width:sideWidth,maxHeight,side:true};}
 const width=Math.min(screen.width-16,Math.max(editing?320:280,room.width)),x=Math.max(8,Math.min(screen.width-width-8,room.x+(room.width-width)/2));
 // At maximum house size on a laptop there may be no free side or top area.
 // Keep a usable scrollable editor over the roof instead of collapsing its catalog.
 const limit=editing?Math.min(screen.height-20,Math.max(260,available)):Math.max(110,available);
 return{x,y:Math.max(6,room.y-Math.min(height,limit)-gap),width,maxHeight:limit,side:false};
}
