import { GARDEN_WEATHER, gardenSheltered, crossesShelter } from '../core/weather-exposure.ts';
import { Graphics, Sprite } from 'pixi.js';
import { PixelLayer } from './sprite.ts';
import type { PixelGrid } from '../shared/pixels.ts';
import type { HouseZone, Rect, WeatherReading } from '../shared/types.ts';
import { weatherProfile,WeatherParticles,lightningSample,type WeatherProfile } from '../core/weather-effects.ts';
import { windowPanes } from '../shared/household-art.ts';
import type { SoundBank } from './sound.ts';

const W=256,H=144;
const SKY=new Set(['#34475f','#3d5267','#4a6273','#b4d9d5','#c2e0d1','#d2e4cb','#e9e5bc','#cbd7b6','#e8d9a1','#f1d6a0','#edf0d8']);
const DISTANT=new Set(['#7d9c8d','#6c8c80','#8fa78e','#b0c79d','#99b590','#bfd09e']);
const SUN=new Set(['#e8d9a1','#f1d6a0']);
const mod=(v:number,n:number)=>(v%n+n)%n;
export class WeatherScene {
  private layer=new PixelLayer(W,H);readonly sky=new Sprite(this.layer.texture);
  readonly ground=new Graphics();readonly far=new Graphics();readonly front=new Graphics();readonly flash=new Graphics();
  readonly layers=[this.sky,this.ground,this.far,this.front,this.flash];private mask=new Uint8Array(W*H);private field=new WeatherParticles();
  private profile:WeatherProfile=weatherProfile(null);private key='';private bgKey='';private skyAt=-1;private wetness=0;private snowCover=0;private power=0;private lastThunder=-1;private active=false;private flashAlpha=0;private outsideDrops=0;
  constructor(private sound?:SoundBank){this.sky.zIndex=2;this.ground.zIndex=2.5;this.far.zIndex=5;this.front.zIndex=149.2;this.flash.zIndex=149.4;for(const l of this.layers){l.eventMode='none';l.visible=false;}}
  stop(){if(!this.active)return;this.active=false;for(const l of this.layers)l.visible=false;this.sound?.weather(null,0);}
  snapshot(){return{active:this.active,audio:this.sound?.state??'off',ambience:this.sound?.ambiencePlaying??null,type:this.profile.type,particles:this.field.count,wind:this.profile.wind,wetness:this.wetness,snowCover:this.snowCover,flash:this.flashAlpha,outsideDrops:this.outsideDrops};}
  update(w:WeatherReading|null,zone:HouseZone,base:PixelGrid,bgKey:string,time:number,dt:number,night:boolean,lit:boolean,enabled:boolean){
    if(!enabled||!w){this.stop();return;}this.active=true;for(const l of this.layers)l.visible=true;
    const k=[w.code,w.rain,w.snow,w.cloud,w.wind,w.windDirection].join(':');if(k!==this.key){this.key=k;this.profile=weatherProfile(w);this.power=0;}
    const p=this.profile,garden=zone==='garden',panes=garden?[GARDEN_WEATHER]:windowPanes(zone);
    if(bgKey!==this.bgKey){this.bgKey=bgKey;this.mask.fill(0);if(garden){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=base[y]?.[x]??'';this.mask[y*W+x]=SUN.has(c)?3:SKY.has(c)?1:DISTANT.has(c)?2:0;}}else for(const r of panes)for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++)this.mask[y*W+x]=1;this.skyAt=-1;}
    this.power=Math.min(1,this.power+dt*.8);this.wetness+=Math.max(-dt*.05,Math.min(dt*.25,(p.wet?1:0)-this.wetness));this.snowCover+=Math.max(-dt*.04,Math.min(dt*.07,p.snow-this.snowCover));
    if(time-this.skyAt>.12){this.skyAt=time;this.drawSky(time,p,night,garden);}
    this.ground.clear();this.far.clear();this.front.clear();this.flash.clear();this.outsideDrops=0;
    for(const r of panes){this.field.fill(p,time,r,this.power);this.drawParticles(r,garden);}
    if(garden){this.drawGround(time,p,lit);this.drawWind(time,p);if(p.fog){for(let i=0;i<3;i++)for(let j=0;j<5;j++)this.front.ellipse(68+mod(time*3+i*70,135),115+i*6,42+j*5,4+j*2).fill({color:'#d9e0d2',alpha:p.fog*.02});}}
    const lightning=lightningSample(time,p.storm);this.flashAlpha=lightning.alpha;
    if(lightning.alpha){for(const r of panes)this.flash.rect(r.x,r.y,r.width,r.height).fill({color:'#e3eddf',alpha:lightning.alpha});}
    if(lightning.bolt){for(const r of panes){const x=r.x+r.width*(.22+((lightning.slot*37)%60)/100),y=r.y+r.height*.06,s=Math.min(1,r.width/160);const points=[[x,y],[x-5*s,y+12*s],[x+3*s,y+12*s],[x-10*s,y+33*s]];for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let k=0;k<=n;k++){const xx=Math.round(a[0]+(b[0]-a[0])*k/n),yy=Math.round(a[1]+(b[1]-a[1])*k/n),m=this.mask[yy*W+xx];if(!garden||m===1||m===3)this.flash.rect(xx,yy,1,1).fill({color:'#ecf2dc',alpha:.9});}}}}
    if(garden&&p.storm&&lightning.age>1.3&&lightning.age<2&&this.lastThunder!==lightning.slot){this.lastThunder=lightning.slot;this.sound?.thunder();}
    this.sound?.weather(garden?(p.rain?'rain':Math.abs(p.wind)>.25?'wind':null):null,garden?Math.max(p.rain,Math.abs(p.wind)*.5):0);
  }
  private drawSky(time:number,p:WeatherProfile,night:boolean,garden:boolean){
    const pixels=this.layer.pixels;pixels.fill(0);const color=p.storm?[69,85,103]:p.snow?[196,211,209]:night?[113,133,149]:[224,230,208];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      if(!this.mask[y*W+x])continue;let cloud=0;
      for(let i=0;i<4&&p.cloud>.1;i++){const cx=mod(i*79+time*(1.1+p.wind*3),340)-45,cy=25+i%3*12,dx=(x-cx)/(38+i%2*12),dy=(y-cy)/10;cloud=Math.max(cloud,Math.max(0,1-dx*dx-dy*dy));}
      let alpha=cloud*p.cloud*.78+p.cloud*.1+p.fog*(.5+.3*Math.sin(y*.08+time*.22)**2)+(p.storm?.28:0);
      if(this.mask[y*W+x]===2)alpha=p.fog*.5;
      if(this.mask[y*W+x]===3)alpha=Math.max(alpha,p.cloud*.85);
      if(!garden)alpha=Math.max(alpha,p.rain*.18+p.snow*.12);
      if(p.cloud<.15&&!night&&garden&&x>174&&y<68)alpha+=Math.max(0,Math.sin((x-y)*.05+time*.12))*.055;
      const i=(y*W+x)*4;pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];pixels[i+3]=Math.round(Math.min(.82,alpha)*255);
    }
    this.layer.upload();
  }
  private drawParticles(r:Rect,garden:boolean){
    const d=this.field.data;if(garden)for(let i=0;i<this.field.count;i++)if(d[i*5]<34&&d[i*5+1]>=3&&d[i*5+1]<36)this.outsideDrops++;
    for(let layer=0;layer<2;layer++){
      const g=layer?this.front:this.far;
      // Long rain streaks are batched into one path per depth layer.
      for(let i=0;i<this.field.count;i++){const j=i*5,x=d[j],y=d[j+1],depth=d[j+2];if(d[j+3]!==0||+(depth>.65)!==layer||y<r.y||y>=r.y+r.height)continue;const len=(garden?5+depth*8:2+depth*2)*(this.profile.type==='drizzle'?.55:1),xx=Math.max(r.x,Math.min(r.x+r.width-.5,x+d[j+4]*len*.4));this.rainLine(g,x,y,xx,Math.min(r.y+r.height-.2,y+len),garden);}
      g.stroke({color:this.profile.type==='freezing'?'#d1e5e0':'#b3d2db',width:layer?.85:.5,alpha:layer?.77:.42});
      for(let i=0;i<this.field.count;i++){const j=i*5,x=d[j],y=d[j+1],depth=d[j+2],type=d[j+3];if(type===0||garden&&(gardenSheltered(x,y-1)||gardenSheltered(x+3,y+3))||+(depth>.65)!==layer||y<r.y+2||y>=r.y+r.height-3||x>=r.x+r.width-3)continue;
        if(type===1){const size=depth>.75?2:1;g.rect(x,y,size,size).fill({color:'#f1f2df',alpha:layer?.94:.62});if(size===2&&garden)g.rect(x+.5,y-1,1,4).fill({color:'#f1f2df',alpha:.65});}
        else g.rect(x,y,1.5,1.5).fill('#dce9e3');
      }
    }
  }
  private rainLine(g:Graphics,x:number,y:number,xx:number,yy:number,garden:boolean){
    if(!garden||!crossesShelter(x,y,xx,yy)){g.moveTo(x,y).lineTo(xx,yy);return;}
    const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));let pen=false;
    for(let k=0;k<=n;k++){const px=x+(xx-x)*k/n,py=y+(yy-y)*k/n;if(gardenSheltered(px,py)){pen=false;continue;}if(pen)g.lineTo(px,py);else g.moveTo(px,py);pen=true;}
  }
  private drawGround(t:number,p:WeatherProfile,lit:boolean){
    const g=this.ground;
    if(this.wetness>.01)for(let i=0;i<9;i++){const x=52+i*22,y=121+(i*7)%13;g.ellipse(x,y,6+i%3*3,1.2).fill({color:'#8ba5a8',alpha:this.wetness*.38});g.rect(x-2,y,4,1).fill({color:lit?'#efd6a1':'#c3d6cd',alpha:this.wetness*.4});}
    if(p.rain)for(let i=0;i<18;i++){const f=mod(t*(1.8+i%3*.3)+i*.317,1),x=48+(i*37)%193,y=120+(i*7)%16;g.ellipse(x,y,f*4.5+.3,f*1.2+.2).stroke({color:'#b8d5d8',width:.5,alpha:(1-f)*p.rain*.68});if(i%3===0)this.front.moveTo(x-2*f,y-3*Math.sin(f*Math.PI)).lineTo(x-4*f,y).stroke({color:'#c1dcde',width:.6,alpha:(1-f)*p.rain*.7});}
    if(p.hail)for(let i=0;i<16;i++){const f=mod(t*(2+i%3*.4)+i*.27,1),x=50+(i*41)%190,y=132+(i%3)-Math.sin(f*Math.PI)*(3+i%3);this.front.rect(x,y,1.5,1.5).fill({color:'#e3eee8',alpha:p.hail*(1-f*.5)});}
    if(p.type==='freezing')for(let i=0;i<12;i++){const x=53+i*17,y=123+i%3*4;g.rect(x,y,3,1).fill({color:'#c3ded8',alpha:this.wetness*.65});g.rect(x+1,y-1,1,3).fill({color:'#e2ece2',alpha:this.wetness*.4});}
    if(this.snowCover>.01){for(let i=0;i<37;i++){const x=41+i*5.7,y=136+(i%3)*.5;g.rect(x,y,5.2,Math.min(3.5,this.snowCover*4)).fill({color:'#e0e9de',alpha:Math.min(.95,this.snowCover*2)});}for(let x=47;x<252;x+=14)g.rect(x,73,4,1.6).fill({color:'#edf1e3',alpha:Math.min(.9,this.snowCover*2)});}
  }
  private drawWind(t:number,p:WeatherProfile){if(Math.abs(p.wind)<.2)return;for(let i=0;i<14;i++){const x=mod(i*19+t*p.wind*34,253),y=15+mod(i*17+Math.sin(t*1.4+i)*7,112);if(gardenSheltered(x,y))continue;this.front.rect(x,y,2,1).fill({color:'#c9c696',alpha:.5});if(i%4===0)this.front.moveTo(x-6*p.wind,y+1).lineTo(x,y+1).stroke({color:'#c6d5c2',width:.5,alpha:.2});}}
}
