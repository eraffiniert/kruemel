import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('The real native beat detector follows 90/120/150 BPM, tempo changes and silence without mistaking isolated noises for music',{skip:process.platform!=='darwin'},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'kruemel-rhythm-')),cache=path.resolve('../../work/swift-native-cache');await mkdir(cache,{recursive:true});
 try{
  await writeFile(dir+'/main.swift',`import Foundation
let rate=16000.0
func feed(_ d:RhythmDetector,_ start:Double,_ seconds:Double,_ bpm:Double) {
 for i in 0..<Int(seconds*rate) {
  let t=Double(i)/rate, phase=t.truncatingRemainder(dividingBy:60/bpm)
  let pulse=phase<0.075 ? sin(2*Double.pi*90*phase)*exp(-phase*50)*0.2 : 0
  _=d.consume(Float(pulse),at:start+t,rate:rate)
 }
}
var results=[[String:Any]]()
for bpm in [90.0,120.0,150.0] {
 let d=RhythmDetector();feed(d,100,8,bpm);let r=d.reading(at:107.99)
 precondition(r.active,"Regular beat was not detected")
 precondition(abs(60/r.period-bpm)<bpm*0.03,"Wrong tempo")
 results.append(["bpm":bpm,"detected":60/r.period,"confidence":r.confidence])
 for i in 0..<16000 { _=d.consume(0,at:108+Double(i)/rate,rate:rate) }
 precondition(!d.reading(at:108.99).active,"Silence must stop the dance")
}
let changing=RhythmDetector();feed(changing,200,8,120);feed(changing,208,8,90)
precondition(abs(60/changing.reading(at:215.99).period-90)<3,"Tempo change was not followed")
let sparse=RhythmDetector()
for i in 0..<Int(rate*8) {let t=Double(i)/rate;_=sparse.consume(Float(t<0.08 ? sin(t*600)*0.2 : 0),at:300+t,rate:rate)}
precondition(!sparse.reading(at:307.99).active,"One notification is not a song")
let jitter=RhythmDetector()
for i in 0..<Int(rate*12) {
 let t=Double(i)/rate,beat=Int(t/0.5),scheduled=Double(beat)*0.5+sin(Double(beat)*1.7)*0.006,phase=t-scheduled
 let pulse=phase>=0 && phase<0.075 ? sin(2*Double.pi*90*phase)*exp(-phase*50)*0.2 : 0
 let ghost=t-3.82,extra=ghost>=0 && ghost<0.045 ? sin(2*Double.pi*100*ghost)*exp(-ghost*60)*0.16 : 0
 _=jitter.consume(Float(pulse+extra),at:400+t,rate:rate)
 if beat>=6 && i%8000==640 {
  let r=jitter.reading(at:400+t),error=abs((r.beatAt-(400+Double(beat)*0.5)).truncatingRemainder(dividingBy:r.period))
  precondition(r.active,"A stray off-beat should not interrupt an established groove")
  precondition(min(error,r.period-error)<0.055,"The phase must follow the measured beat, not restart at off-beats")
 }
}
let data=try JSONSerialization.data(withJSONObject:results);print(String(data:data,encoding:.utf8)!)
`);
  execFileSync('/usr/bin/swiftc',['-O','-module-cache-path',cache,path.resolve('native/Rhythm.swift'),dir+'/main.swift','-o',dir+'/rhythm'],{stdio:'pipe'});
  const result=JSON.parse(execFileSync(dir+'/rhythm',[],{encoding:'utf8'}));assert.equal(result.length,3);assert.ok(result.every((r:{bpm:number;detected:number})=>Math.abs(r.bpm-r.detected)<3));
 }finally{await rm(dir,{recursive:true,force:true});}
});
