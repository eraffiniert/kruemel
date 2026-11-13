import test from 'node:test';import assert from 'node:assert/strict';
import { createState,restoreState } from '../src/core/state.ts';
import { beginAutomaticRest,finishSystemRest,recoverRest,OFFLINE_SETTLE_MS } from '../src/core/rest.ts';
import { DanceDirector,musicStage } from '../src/core/dance.ts';import{Motion}from'../src/core/motion.ts';
import{PROPS,dropProp,placedProp,restoreProps,propPerformance,propApproach}from'../src/core/playground.ts';
import{propGrid}from'../src/shared/living-art.ts';import{emptyMusic}from'../src/core/music.ts';import type{World,PropKind}from'../src/shared/types.ts';
import{greetAfterWake}from'../src/core/clock.ts';
const flags={sleeping:false,focused:false,paused:false,roam:true,busy:true};
function world():World{const dock={id:'dock',kind:'dock' as const,x:30,right:1170,y:850};return{bounds:{x:0,y:0,width:1200,height:960},workArea:{x:0,y:0,width:1200,height:850},surfaces:[dock,{id:'music',kind:'window',windowId:1,x:160,right:760,y:300}],windows:[{id:1,pid:42,app:'Spotify',bundle:'com.spotify.client',frame:{x:160,y:300,width:600,height:400}}],dock,house:{x:950,y:850,surfaceId:'dock'},nativeAvailable:true,dockSource:'window',permissions:{capture:true,accessibility:false},scaleFactor:2,timestamp:1};}
const measured=(now:number)=>({...emptyMusic('playing'),at:now,beatAt:Math.floor(now/500)*500,confidence:.95,energy:.5});

test('A dance cancels stale travel, reaches one safe music roof and remains planted across many beats and roaming decisions',()=>{
 const w=world(),m=new Motion(w,{height:90,footHalfWidth:23},()=>.9),d=new DanceDirector(),settings={...createState().settings,musicDance:true};m.travelTo(w.dock.id,200);
 let seen=false,anchor:{x:number;y:number}|null=null;
 for(let i=0;i<2400;i++){const beat=d.update(measured(10000+i*16),settings,true,m,w,10000+i*16);m.tick(.016,flags);if(beat){seen=true;anchor??={x:m.x,y:m.y};assert.equal(m.x,anchor.x);assert.equal(m.y,anchor.y);assert.equal(m.mode,'idle');assert.equal(m.supportId,'music');assert.equal(m.travelGoal,null);}}
 assert.equal(seen,true);assert.equal(d.stage,'music');d.update({...measured(50000),phase:'listening'},settings,true,m,w,50000);assert.equal(d.engaged,false);
});
test('Music stages respect headroom, grown bodies, exposed roof width, exclusions and a window appearing during music',()=>{
 const w=world(),body={height:150,footHalfWidth:38},settings={...createState().settings,musicDance:true};assert.equal(musicStage(w,body)?.id,'music');assert.equal(musicStage(w,body,['com.spotify.client']),null);
 for(const roof of[{...w.surfaces[1],y:70},{...w.surfaces[1],right:220}])assert.equal(musicStage({...w,surfaces:[w.dock,roof]},body),null);
 const none={...w,surfaces:[w.dock]},m=new Motion(none,body,()=>.9),d=new DanceDirector();m.travelTo('dock',100);const x=m.x;
 assert.ok(d.update(measured(10000),settings,true,m,none,10000));assert.equal(m.travelGoal,null);assert.equal(m.x,x);
 m.setWorld(w);assert.equal(d.update(measured(10100),settings,true,m,w,10100),null);assert.equal(d.stage,'music');
 d.cancel(m);assert.equal(m.travelGoal,null,'A care interruption releases the dance route without canceling safe airborne landing');
});
test('Dance fallback stays on its actual support and a disappearing music roof lands safely',()=>{
 const w=world(),m=new Motion(w,{height:90,footHalfWidth:23},()=>.1),d=new DanceDirector(),settings={...createState().settings,musicDance:true};m.x=400;m.y=300;m.supportId='music';
 assert.ok(d.update(measured(10000),settings,true,m,w,10000));const gone={...w,surfaces:[w.dock],windows:[]};m.setWorld(gone);
 for(let i=0;i<1200;i++){const now=11000+i*16;d.update(measured(now),settings,true,m,gone,now);m.tick(.016,flags);}
 assert.equal(m.supportId,'dock');assert.equal(m.y,w.dock.y);assert.equal(m.mode,'idle');
});
test('A requested home trip retains priority over dancing until the pet has actually entered the house',()=>{
 const w=world(),m=new Motion(w,{height:90,footHalfWidth:23},()=>.5),d=new DanceDirector(),settings={...createState().settings,musicDance:true};m.x=w.dock.x+50;m.y=w.dock.y;m.supportId='dock';m.goHome();
 let arrived=false;for(let i=0;i<2400;i++){const now=10000+i*16;assert.equal(d.update(measured(now),settings,true,m,w,now),null);assert.equal(d.engaged,false);m.tick(.016,{...flags,busy:false});if(m.insideHouse){arrived=true;break;}}
 assert.equal(arrived,true);assert.ok(m.x===w.house.x);assert.ok(m.y===w.house.y);
});
test('Offline time restores only energy, includes real sleep, ignores invalid clocks and is credited exactly once',()=>{
 const s=createState(1000);s.energy=10;s.settings.dayNight=false;s.social.unpettedMs=3000;s.rabbit.hunger=80;
 const after=restoreState(s,1000+2*3_600_000);assert.equal(after.energy,79);for(const key of['fullness','joy','affection','xp','meals','totalActiveMs']as const)assert.equal(after[key],s[key]);assert.deepEqual(after.rabbit,s.rabbit);assert.deepEqual(after.social,s.social);
 assert.equal(restoreState(after,after.updatedAt).energy,after.energy);assert.equal(restoreState(s,1000+OFFLINE_SETTLE_MS-1).energy,10);
 assert.equal(restoreState({...s,sleeping:true},1000+3_600_000).energy,46);
 for(const updatedAt of[Infinity,-10,900000000])assert.equal(restoreState({...s,updatedAt},10000).energy,10);
 const full=restoreState(s,1000+5*3_600_000);assert.equal(full.energy,100);assert.equal(full.sleeping,false);
});
test('System rest survives intervening saves, overlapping lock/suspend begins and app restart without duplicate recovery',()=>{
 const s=createState(1000);s.energy=5;s.settings.dayNight=false;const first=beginAutomaticRest(s,'system',1000),nested=beginAutomaticRest(first,'system',30000);assert.equal(nested,first);
 const later={...nested,updatedAt:1000+30*60_000},wake=finishSystemRest(later,1000+3_600_000);assert.equal(wake.energy,41);assert.equal(finishSystemRest(wake,1000+3_600_000).energy,41);
 const reopened=restoreState(later,1000+3_600_000);assert.equal(reopened.energy,41);assert.equal(reopened.sleeping,false);assert.deepEqual(reopened.rest,{kind:null,since:0});
 const idle=beginAutomaticRest(s,'idle',1000);assert.equal(idle.sleeping,true);assert.equal(beginAutomaticRest({...s,sleeping:true},'idle',2000).rest.kind,null,'A deliberate nap is preserved');
 assert.equal(recoverRest(s,20000,1000).energy,5);assert.equal(recoverRest(s,1000,1000+7*86_400_000).energy,100);
});
test('Returning from a short second rest wakes the pet even while its greeting is on cooldown',()=>{
 const s=createState(100000);s.sleeping=true;s.clock.lastGreetingAt=95000;const wake=greetAfterWake(s,100000);assert.equal(wake.greet,false);assert.equal(wake.state.sleeping,false);assert.equal(wake.state.updatedAt,100000);assert.deepEqual(wake.state.rest,{kind:null,since:0});
});
test('All six optional props persist, follow their supporting window and keep grown pets and apparatus below the screen top',()=>{
 assert.equal(PROPS.length,6);for(const info of PROPS){const p=dropProp({id:info.kind,kind:info.kind,x:0,offset:.5,surfaceId:'dock'},400,200,world(),32,150);assert.equal(restoreProps([p])[0].kind,info.kind);const a=placedProp(p,world(),32,150);assert.ok(a.rect.y>=0);const moved={...world(),surfaces:world().surfaces.map(s=>s.id===a.surfaceId?{...s,x:s.x+20,right:s.right+20,y:s.y+10}:s)},b=placedProp(p,moved,32,150);assert.equal(b.x-a.x,20);assert.equal(b.y-a.y,10);}
 const tall=dropProp({id:'slide',kind:'slide',x:0,offset:.5,surfaceId:'dock'},400,40,{...world(),surfaces:[world().dock,{...world().surfaces[1],y:130}]},38,190);assert.equal(tall.surfaceId,'dock');
});
test('Swing seat, slide trajectory and carousel share bounded physical coordinates and finish on the real floor; interruption lands safely',()=>{
 for(const kind of['swing','slide','carousel']as PropKind[]){const w=world(),p=placedProp({id:kind,kind,x:0,offset:.5,surfaceId:'dock'},w),m=new Motion(w,{height:90,footHalfWidth:23});m.x=propApproach(kind,p.rect);let done=false;
  for(let i=0;i<450;i++){const a=propPerformance(kind,p.rect,i/60);assert.ok(a.x>=p.rect.x&&a.x<=p.rect.x+p.rect.width);assert.ok(a.y<=p.y+.001&&a.y>=90);assert.ok(m.playAt(p.surfaceId,a.x,a.y,a.pose));m.tick(1/60,flags);assert.equal(m.y,a.y);if(a.done){assert.ok(Math.abs(a.y-p.y)<1);done=true;break;}}
  assert.equal(done,true,kind);m.finishPlay();assert.equal(m.supportId,p.surfaceId);
  const mid=propPerformance(kind,p.rect,1.2);m.playAt(p.surfaceId,mid.x,mid.y,mid.pose);m.finishPlay();for(let n=0;n<1200&&!m.supportId;n++)m.tick(1/120,flags);assert.equal(m.supportId,'dock');assert.equal(m.rescued,false);
  const g=propGrid(kind,3);assert.ok(g.flat().filter(Boolean).length>100);
 }
});
test('Swing and resident use the same horizontal and vertical pixel projection for every body size',()=>{
 for(const height of[67,90,150,190,234]){const p=placedProp({id:'swing',kind:'swing',x:0,offset:.5,surfaceId:'dock'},world(),height/4,height);
  for(let frame=0;frame<16;frame++){const a=propPerformance('swing',p.rect,.601+frame*2.4/16),angle=Math.sin(frame*Math.PI/8)*.36;assert.equal(a.frame,frame);assert.ok(Math.abs(a.x-(p.rect.x+(30+Math.sin(angle)*52)*p.rect.width/60))<.0001);assert.ok(Math.abs(a.y-(p.rect.y+(7+Math.cos(angle)*52)*p.rect.height/80))<.0001);}
 }
});
