import type { DesktopBridge, Rect } from '../shared/types.ts';
import { TOYS } from '../core/toys.ts';
export class PetActions {
  private root=document.createElement('div');private hoveredAt=0;private awayAt=0;private toyPage=false;
  open=false;
  constructor(private bridge:DesktopBridge,private changed:()=>void=()=>{}){
    this.root.id='pet-actions';this.root.hidden=true;this.root.setAttribute('role','toolbar');this.root.setAttribute('aria-label','Mit Krümel spielen und kuscheln');document.body.appendChild(this.root);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')this.close();});
  }
  private render(){
    this.root.replaceChildren();
    const choices=this.toyPage?TOYS.map(toy=>({label:toy.name,run:()=>this.bridge.throwToy(toy.kind)})):[
      {label:'Streicheln',run:()=>this.bridge.command('pet')},{label:'Kitzeln',run:()=>this.bridge.command('tickle')},
      {label:'Frech pieksen',run:()=>this.bridge.command('tease')},{label:'Trösten',run:()=>this.bridge.command('comfort')},
      {label:'Versöhnen',run:()=>this.bridge.command('apologize')},{label:'Spielzeug',run:()=>{this.toyPage=true;this.render();}},
      {label:'Keks geben',run:()=>this.bridge.command('feed')},{label:'Nach Hause',run:()=>this.bridge.command('home')},
    ];
    choices.forEach((choice,i)=>{const angle=-Math.PI/2+i*Math.PI*2/choices.length,button=document.createElement('button');button.type='button';button.textContent=choice.label;button.style.left=`${170+Math.cos(angle)*110}px`;button.style.top=`${140+Math.sin(angle)*100}px`;button.addEventListener('click',()=>{const wasToys=this.toyPage;choice.run();if(choice.label!=='Spielzeug'||wasToys)this.close();});this.root.appendChild(button);});
    const close=document.createElement('button');close.className='action-close';close.textContent=this.toyPage?'Zurück':'×';close.setAttribute('aria-label',this.toyPage?'Zurück zu Krümels Aktionen':'Aktionen schließen');close.addEventListener('click',()=>{if(this.toyPage){this.toyPage=false;this.render();}else this.close();});this.root.appendChild(close);
  }
  close(){const wasOpen=this.open;this.open=false;this.root.hidden=true;this.hoveredAt=0;this.awayAt=0;if(wasOpen)this.changed();}
  update(x:number,y:number,overPet:boolean,anchor:{x:number;y:number},allowed:boolean){
    const now=performance.now();
    if(!allowed){this.close();return;}
    if(!this.open){if(overPet){if(!this.hoveredAt)this.hoveredAt=now;if(now-this.hoveredAt>750){this.open=true;this.toyPage=false;this.render();this.root.hidden=false;this.root.style.left=`${Math.max(6,Math.min(innerWidth-346,anchor.x-170))}px`;this.root.style.top=`${Math.max(6,Math.min(innerHeight-286,anchor.y-190))}px`;this.changed();}}else this.hoveredAt=0;}
    else{const r=this.root.getBoundingClientRect(),near=x>=r.left-28&&x<=r.right+28&&y>=r.top-28&&y<=r.bottom+28;if(near)this.awayAt=0;else{if(!this.awayAt)this.awayAt=now;if(now-this.awayAt>550)this.close();}}
  }
  regions():Rect[]{if(!this.open)return[];const r=this.root.getBoundingClientRect();return[{x:r.x,y:r.y,width:r.width,height:r.height}];}
}
