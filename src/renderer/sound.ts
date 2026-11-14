import type { Settings } from '../shared/types.ts';
export type SoundAction = 'jump' | 'land' | 'pet' | 'cookie' | 'eat' | 'drop' | 'tease' | 'sad' | 'clean' | 'rabbit' | 'bonus' | 'hurt' | 'select' | 'sleep'|'squeak'|'step-wood'|'step-stone'|'step-soft';
/** Tiny original synthesized arcade cues. No audio device is opened until enabled. */
export class SoundBank {
  private context: AudioContext | null = null; private last = new Map<string,number>();
  private ambience:AudioBufferSourceNode|null=null;private ambienceGain:GainNode|null=null;private noise:AudioBuffer|null=null;private ambienceKind:string|null=null;
  private settings:()=>Settings; private blocked:()=>boolean;
  constructor(settings:()=>Settings,blocked=()=>false){this.settings=settings;this.blocked=blocked;}
  play(action:SoundAction){
    const settings=this.settings(),now=performance.now();if(!settings.sounds||settings.soundVolume<=0||this.blocked()||now-(this.last.get(action)??-Infinity)<180)return;this.last.set(action,now);
    try {
      const context=this.context??=new AudioContext();void context.resume().catch(()=>{});
      const notes:Record<SoundAction,number[]>={jump:[330,510],land:[145],pet:[520,660,780],cookie:[610,880],eat:[220,280],drop:[340,210],tease:[250,180,130],sad:[240,190],clean:[530,790,1050],rabbit:[760,950],bonus:[520,660,790,1040],hurt:[160,100],select:[440],sleep:[390,330,260],squeak:[720,1150,850],'step-wood':[125],'step-stone':[210],'step-soft':[80]};
      notes[action].forEach((frequency,i)=>{const oscillator=context.createOscillator(),gain=context.createGain(),at=context.currentTime+i*.065;oscillator.type=action==='land'||action==='eat'||action.startsWith('step')?'triangle':'square';oscillator.frequency.setValueAtTime(frequency,at);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(settings.soundVolume*(action.startsWith('step')?.025:.09),at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+.09);oscillator.connect(gain);gain.connect(context.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};oscillator.start(at);oscillator.stop(at+.11);});
    }catch{/* A missing audio output never interrupts the game. */}
  }
  recordNote(beat:number){
    const settings=this.settings();if(!settings.houseMusic||!settings.sounds||this.blocked())return;
    try{const c=this.context??=new AudioContext();void c.resume().catch(()=>{});const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=[261.63,329.63,392,329.63,293.66,349.23,440,349.23][beat%8];g.gain.setValueAtTime(settings.soundVolume*.035,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.35);o.connect(g);g.connect(c.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start();o.stop(c.currentTime+.4);}catch{}
  }
  weather(kind:'rain'|'wind'|null,power:number){
    const settings=this.settings();if(!settings.sounds||settings.soundVolume<=0||this.blocked())kind=null;
    if(!kind){if(this.ambience){this.ambience.stop();this.ambience.disconnect();this.ambienceGain?.disconnect();this.ambience=null;this.ambienceGain=null;this.ambienceKind=null;}return;}
    try{const c=this.context??=new AudioContext();if(!this.noise){this.noise=c.createBuffer(1,16000,16000);const d=this.noise.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=v*.8+(Math.random()-.5)*.2;d[i]=v;}}if(!this.ambience){void c.resume().catch(()=>{});const source=c.createBufferSource(),gain=c.createGain();gain.gain.value=0;source.buffer=this.noise;source.loop=true;source.connect(gain);gain.connect(c.destination);source.start();this.ambience=source;this.ambienceGain=gain;}this.ambienceKind=kind;this.ambienceGain!.gain.setTargetAtTime(settings.soundVolume*power*(kind==='rain'?.09:.045),c.currentTime,.4);}catch{}
  }
  thunder(){
    const s=this.settings();if(!s.sounds||s.soundVolume<=0||this.blocked())return;
    try{const c=this.context??=new AudioContext(),o=c.createOscillator(),gain=c.createGain();o.type='triangle';o.frequency.setValueAtTime(95,c.currentTime);o.frequency.exponentialRampToValueAtTime(34,c.currentTime+1.6);gain.gain.setValueAtTime(.0001,c.currentTime);gain.gain.linearRampToValueAtTime(s.soundVolume*.035,c.currentTime+.16);gain.gain.exponentialRampToValueAtTime(.0001,c.currentTime+2);o.connect(gain);gain.connect(c.destination);o.onended=()=>{o.disconnect();gain.disconnect();};o.start();o.stop(c.currentTime+2.1);}catch{}
  }
  get ambiencePlaying(){return this.ambienceKind;}
  get state(){return this.context?.state??'off';}
}
