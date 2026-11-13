import type { Message, PetState } from '../shared/types.ts';
import { levelInfo } from './state.ts';
/** Only plain dialogue belongs in speech bubbles and saved conversations. */
export function cleanSpeech(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi,'').replace(/```[\s\S]*?```/g,'')
    .replace(/<[^>]*>/g,'').replace(/\([^)]*\)/g,'').replace(/\b\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:T[\d:]+Z)?\b/g,'')
    .replace(/[–—−]/g,', ').replace(/[\p{S}\uFE0F\u200D{}\[\]<>*_`#^~|\\=•]/gu,'')
    .replace(/(^|\s)[+-](?=\s)/g,'$1').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ')
    .replace(/\s+([,.!?;:])/g,'$1').replace(/[,;:](?:\s*[,;:])+/g,',').trim().slice(0,240);
}
export function cleanModelSpeech(text:string,maxWords=22):string{
  const clean=cleanSpeech(text);if(!clean)return'';
  const sentences=Array.from(new Intl.Segmenter('de',{granularity:'sentence'}).segment(clean)).map(s=>s.segment.trim());
  const together=sentences.slice(0,2).join(' '),sentence=together.split(/\s+/).length<=maxWords?together:sentences[0]??clean;
  const words=sentence.split(/\s+/);return words.length<=maxWords?sentence:words.slice(0,maxWords-2).join(' ').replace(/[,;:]$/,'')+'…';
}
export function modelReplyText(raw:string,maxWords=22):string{
  const text=raw.replace(/^```(?:json)?\s*|\s*```$/g,'').trim();
  if(text.startsWith('{')){
    try{const value=JSON.parse(text);return typeof value.reply==='string'?cleanModelSpeech(value.reply,maxWords):'';}catch{
      // A token limit may cut off a structured answer. Recover only the text
      // field, never show its JSON wrapper or a model's unfinished plan.
      const match=/"reply"\s*:\s*"/.exec(text);if(!match)return'';
      const rest=text.slice(match.index+match[0].length);let value='',escaped=false;
      for(const char of rest){if(!escaped&&char==='"')break;if(!escaped&&char==='\\'){escaped=true;continue;}value+=escaped&&char==='n'?' ':char;escaped=false;}
      return cleanModelSpeech(value,maxWords);
    }
  }
  return cleanModelSpeech(text.replace(/^(?:Krümel|Antwort)\s*:\s*/i,''),maxWords);
}
export function speechFacts(r:NonNullable<PetState['reaction']>,state:PetState):string{
  const event=r.event??r.kind;
  const facts:Record<string,string>={
    pet:'Ich streichle dir gerade sanft über den Kopf. Was sagst du mir dazu?',tickle:'Ich kitzle dich gerade. Du bist kitzelig. Antworte mir lachend.',tease:'Ich habe dich gerade frech gepiekst. Reagiere auf mich spielerisch beleidigt.',
    comfort:'Ich tröste dich gerade und bin lieb zu dir. Sag mir, wie du dich fühlst.',apologize:'Ich entschuldige mich bei dir nach dem Ärgern. Was möchtest du mir sagen?',
    feed:'Du hast gerade den hingeworfenen Keks gefunden und aufgegessen.',play:'Ihr macht gerade ein kleines gemeinsames Spiel.',
    sleep:'Du gehst jetzt müde in dein Bett in der Hütte. Wünsche mir kurz gute Nacht.',wake:'Du wachst gerade auf und streckst dich. Begrüße mich als deinen Menschen.',home:'Du möchtest jetzt kurz in deine Hütte gehen. Sag mir kurz Bescheid.',
    'open-house':'Dein Mensch besucht dich gerade in deiner Hütte.',recall:'Dein Mensch hat dich zu sich gerufen. Du bist wieder direkt bei ihm.',
    explore:'Du machst dich neugierig zu einer anderen Fensterkante auf.',trick:'Du führst gerade einen kleinen lustigen Bewegungstrick vor.',
    hang:'Du hängst dich mit deinen Händen an eine Fensterunterkante.',later:'Dein Mensch hat gerade keine Zeit. Du beschäftigst dich freundlich selbst.',
    'stay-awake':'Dein Mensch möchte mit dir noch eine Stunde wach bleiben.',
    'rabbit-feed':'Du hast deinem Hasen Möhrchen gerade eine Karotte in den Futternapf gelegt. Erzähle mir kurz davon.','rabbit-play':'Du spielst gerade mit deinem Hasen Möhrchen. Erzähle mir kurz davon.',
    mischief:'Nach wiederholtem Ärgern hast du aus Trotz ein winziges Häufchen gemacht.',
    clean:'Dein Mensch hat dein kleines Missgeschick in den Mülleimer geräumt. Du bist dankbar.',
    hello:'Begrüße deinen Menschen kurz und freundlich.',
  };
  if(event==='evolve')return`Du hast dich gerade weiterentwickelt: Form ${levelInfo(state.xp).name}, Level ${levelInfo(state.xp).level}. ${state.settings.houseTier<0?'Dein Haus hat dabei seine neue passende Architektur erhalten.':'Eine weitere Hausarchitektur wurde dabei freigeschaltet.'}`;
  if(event==='toy')return`Du hast gerade dein Spielzeug ${r.detail??''} geholt und damit gespielt.`;
  if(event==='toy-return')return`Du hast dein Spielzeug ${r.detail??''} abgeholt und damit gespielt. Jetzt holst du aus und wirfst es gleich zu deinem Menschen zurück. Lade ihn kurz zum Fangen ein.`;
  if(event==='game-catch'||event==='game-jump'||event==='game-flight')return`Ihr habt gerade gemeinsam ${event==='game-flight'?'Krümels Flugschule':event==='game-jump'?'Wolkenhüpfer':'Keks-Fänger'} gespielt. Dein Ergebnis: ${r.detail??''} Punkte.`;
  if(event==='wish')return`Du möchtest gerade ${r.wish==='food'?'etwas zu essen':r.wish==='play'?'mit deinem Menschen spielen':r.wish==='sleep'?'in deiner Hütte schlafen':'ein bisschen Zuwendung'}. Bitte kurz darum.`;
  if(event==='focus')return state.focused?'Dein Mensch möchte jetzt konzentriert arbeiten. Du hältst leise Wache.':'Die konzentrierte Arbeitszeit ist vorbei. Du darfst wieder spielen.';
  return facts[event]??'Du verbringst gerade einen freundlichen kleinen Moment mit deinem Menschen.';
}
const key=(m:Message)=>`${m.role}:${m.at}:${m.source}:${m.text}`;
export class SpeechRouter {
  private known=new Set<string>();private reactions=new Set<number>();
  seed(state:PetState){this.known=new Set(state.history.map(key));if(state.reaction)this.reactions.add(state.reaction.id);}
  route(state:PetState):{state:PetState;request:NonNullable<PetState['reaction']>|null}{
    const r=state.reaction,request=state.settings.aiEnabled&&r?.source==='local'&&!this.reactions.has(r.id)?r:null;
    if(r)this.reactions.add(r.id);
    const history=state.settings.aiEnabled?state.history.filter(m=>m.source!=='local'||this.known.has(key(m))):state.history;
    for(const m of history)this.known.add(key(m));
    if(this.known.size>300)this.known=new Set(history.map(key));
    if(this.reactions.size>300)this.reactions=new Set(r?[r.id]:[]);
    return{state:request||history.length!==state.history.length?{...state,history,reaction:request?null:state.reaction}:state,request};
  }
}
