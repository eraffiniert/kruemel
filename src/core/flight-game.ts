export interface FlightObstacle {id:number;x:number;center:number;gap:number;passed:boolean}
export class FlightGame {
 running=false;playerX=145;playerY=200;vy=0;score=0;lives=1;remaining=90;age=0;obstacles:FlightObstacle[]=[];private spawn=0;private serial=0;private flapAt=-1;
 readonly width:number;readonly height:number;private random:()=>number;
 constructor(width=640,height=400,random=Math.random){this.width=width;this.height=height;this.random=random;}
 start(){this.running=true;this.playerY=200;this.vy=0;this.score=0;this.lives=1;this.remaining=90;this.age=0;this.spawn=0;this.serial=0;this.obstacles=[];this.flapAt=-1;}
 flap(){if(this.running&&this.age-this.flapAt>.1){this.vy=-205;this.flapAt=this.age;}}
 tick(dt:number){const events:{kind:'end'|'point';x?:number;y?:number}[]=[];if(!this.running)return events;dt=Math.max(0,Math.min(.05,dt));this.age+=dt;this.remaining=Math.max(0,this.remaining-dt);
  // A gentle launch gives the player time to find the lift button.
  if(this.age<1.5){this.playerY=200+Math.sin(this.age*3)*4;this.vy=0;}else{this.vy=Math.min(300,this.vy+450*dt);this.playerY+=this.vy*dt;}
  this.spawn+=dt;if(this.age>2.8&&this.spawn>2.1){this.spawn=0;this.obstacles.push({id:++this.serial,x:this.width+32,center:100+this.random()*(this.height-200),gap:Math.max(125,155-this.score*1.2),passed:false});}
  const speed=Math.min(165,110+this.score*1.6);for(const o of this.obstacles){o.x-=speed*dt;if(!o.passed&&o.x+44<this.playerX-20){o.passed=true;this.score++;events.push({kind:'point',x:this.playerX,y:this.playerY});}}
  this.obstacles=this.obstacles.filter(o=>o.x> -60);
  // The small collision box stays well inside the drawn airplane silhouette.
  const hit=this.obstacles.some(o=>this.playerX+18>o.x&&this.playerX-17<o.x+44&&(this.playerY-11<o.center-o.gap/2||this.playerY+10>o.center+o.gap/2));
  if(this.playerY<24||this.playerY>this.height-20||hit||!this.remaining){this.running=false;this.lives=hit||this.playerY<24||this.playerY>this.height-20?0:1;events.push({kind:'end'});}return events;
 }
}
