import type { DesktopBridge, Rect } from '../shared/types.ts';
import { TOYS } from '../core/toys.ts';
import { PROPS } from '../core/playground.ts';
import { actionLayout } from '../core/actions.ts';
export class PetActions {
  private root=document.createElement('div');private hoveredAt=0;private awayAt=0;private page:'actions'|'toys'|'props'='actions';
  open=false;
  get holding(){return this.open||this.hoveredAt>0;}
  private anchor={x:0,y:0};private bodyHeight=90;private floor:number|undefined;
  constructor(private bridge:DesktopBridge,private changed:()=>void=()=>{}){
    this.root.id='pet-actions';this.root.hidden=true;this.root.setAttribute('role','toolbar');this.root.setAttribute('aria-label','Mit Krümel spielen und kuscheln');document.body.appendChild(this.root);
    this.root.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();});
    this.root.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')this.close();});
  }
  private render(){
    this.root.replaceChildren();
    const choices=this.page==='props'?PROPS.map(p=>({label:p.name,run:()=>{void this.bridge.addProp(p.kind);}})):this.page==='toys'?[...TOYS.map(toy=>({label:toy.name,run:()=>this.bridge.throwToy(toy.kind)})),{label:'Spielplatz',run:()=>{this.page='props';this.render();}}]:[
      {label:'Streicheln',run:()=>this.bridge.command('pet')},{label:'Kitzeln',run:()=>this.bridge.command('tickle')},
      {label:'Frech pieksen',run:()=>this.bridge.command('tease')},{label:'Trösten',run:()=>this.bridge.command('comfort')},
      {label:'Versöhnen',run:()=>this.bridge.command('apologize')},{label:'Spielzeug',run:()=>{this.page='toys';this.render();}},
      {label:'Keks geben',run:()=>this.bridge.command('feed')},{label:'Nach Hause',run:()=>this.bridge.command('home')},
    ];
    const breaks:Record<string,string>={'Sprungreifen':'Sprung\u00adreifen','Sternenfrisbee':'Sternen\u00adfrisbee','Papierflieger':'Papier\u00adflieger','Plüschstern':'Plüsch\u00adstern','Aufziehmaus':'Aufzieh\u00admaus'};
    choices.forEach(choice=>{const button=document.createElement('button');button.type='button';button.textContent=breaks[choice.label]??choice.label;button.setAttribute('aria-label',choice.label);button.addEventListener('click',()=>{const previous=this.page;choice.run();if(this.page===previous)this.close();});this.root.appendChild(button);});
    const close=document.createElement('button');close.className='action-close';close.textContent=this.page==='actions'?'×':'‹';close.setAttribute('aria-label',this.page==='actions'?'Aktionen schließen':'Zurück');close.addEventListener('click',()=>{if(this.page!=='actions'){this.page=this.page==='props'?'toys':'actions';this.render();}else this.close();});this.root.appendChild(close);this.position();this.changed();
  }
  private position(){const buttons=[...this.root.querySelectorAll<HTMLButtonElement>('button:not(.action-close)')],layout=actionLayout(this.anchor,{width:innerWidth,height:innerHeight},buttons.length,this.bodyHeight,this.floor);Object.assign(this.root.style,{left:`${layout.rect.x}px`,top:`${layout.rect.y}px`,width:`${layout.rect.width}px`,height:`${layout.rect.height}px`});this.root.dataset.layout=layout.semi?'semicircle':'circle';buttons.forEach((b,i)=>{b.style.left=`${layout.points[i].x}px`;b.style.top=`${layout.points[i].y}px`;});const close=this.root.querySelector<HTMLButtonElement>('.action-close');if(close){close.style.left=`${layout.close.x}px`;close.style.top=`${layout.close.y}px`;}}
  close(){const wasOpen=this.open;this.open=false;this.root.hidden=true;this.hoveredAt=0;this.awayAt=0;if(wasOpen)this.changed();}
  update(x:number,y:number,overPet:boolean,anchor:{x:number;y:number},allowed:boolean,bodyHeight=90,floor?:number){
    const now=performance.now();
    this.anchor=anchor;this.bodyHeight=bodyHeight;this.floor=floor;
    if(!allowed){this.close();return;}
    if(!this.open){if(overPet){if(!this.hoveredAt)this.hoveredAt=now;if(now-this.hoveredAt>750){this.open=true;this.page='actions';this.root.hidden=false;this.render();}}else this.hoveredAt=0;}
    else{const r=this.root.getBoundingClientRect(),near=x>=r.left-28&&x<=r.right+28&&y>=r.top-28&&y<=r.bottom+28;if(near)this.awayAt=0;else{if(!this.awayAt)this.awayAt=now;if(now-this.awayAt>550)this.close();}}
  }
  regions():Rect[]{if(!this.open)return[];const r=this.root.getBoundingClientRect();return[{x:r.x,y:r.y,width:r.width,height:r.height}];}
}
