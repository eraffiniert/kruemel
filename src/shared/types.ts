export type ReactionKind = 'hello' | 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'held' | 'wish' | 'ai' | 'evolve' | 'chat' | 'autonomy' | 'tease' | 'comfort' | 'mischief' | 'rabbit';
export type PetCommand = 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'recall' | 'pause' | 'resume' | 'home' | 'explore' | 'trick' | 'wish' | 'later' | 'clear-chat' | 'open-house' | 'close-house' | 'stay-awake' | 'tease' | 'tickle' | 'comfort' | 'apologize' | 'hang' | 'rabbit-feed' | 'rabbit-play';
export type Pose = 'wash' | 'dry' | 'toothbrush' | 'bathe' | 'toilet' | 'flush' | 'carry' | 'pour' | 'brush' | 'vinyl' | 'robot' | 'cook' | 'knead' | 'reach' | 'shuffle' | 'twist' | 'disco' | 'idle' | 'walk' | 'run' | 'happy' | 'eat' | 'sleep' | 'held' | 'sulk' | 'jump' | 'fall' | 'land' | 'wave' | 'dance' | 'stretch' | 'roll' | 'sneeze' | 'look' | 'think' | 'yawn' | 'proud' | 'climb' | 'sit' | 'perch' | 'hang' | 'glide' | 'read' | 'read-seated' | 'recline' | 'throw' | 'sad' | 'annoyed' | 'love' | 'drink' | 'type' | 'guitar' | 'paint';
export type PaletteName = 'biscuit' | 'mint' | 'peach' | 'lavender' | 'midnight';
export type HatName = 'leaf' | 'cowboy' | 'beanie' | 'crown' | 'none' | 'wizard' | 'beret' | 'headphones' | 'flower' | 'cap' | 'frog' | 'detective';
export type OutfitName = 'none' | 'scarf' | 'overalls' | 'raincoat' | 'pajamas' | 'cape' | 'sweater';
export type MoodName = 'curious' | 'happy' | 'playful' | 'loving' | 'sad' | 'annoyed' | 'withdrawn' | 'tired';
export interface SocialState { unpettedMs: number; annoyance: number; comfort: number; lastTeasedAt: number; lastMischiefAt: number; teaseStreak: number }
export interface RabbitState { name: string; hunger: number; joy: number; bond: number; fed: number; played: number; lastCareAt: number; lastFedAt?: number; lastPlayedAt?: number }
export type Need = 'food' | 'play' | 'sleep' | 'company';
export type LookDirection = 'front' | 'quarter' | 'side' | 'back';
export type Subject = 'animal' | 'food' | 'nature' | 'art' | 'code' | 'text' | 'video' | 'error' | 'success' | 'other';
export type Emotion = 'curious' | 'amused' | 'surprised' | 'calm' | 'puzzled';
export type AIIntent = 'watch' | 'approach' | 'sit' | 'celebrate' | 'rest' | 'ignore';
export interface ScreenScene {
  category: 'document' | 'coding' | 'social' | 'video' | 'game' | 'creative' | 'other' | 'unclear';
  subject: Subject; description: string; focus: { x: number; y: number; label: string };
  confidence: number; emotion: Emotion; intent: AIIntent; comment: string; statusEvidence?:'error'|'success';
}
export interface Attention {
  at: number; until: number; phase: 'noticed' | 'thinking' | 'ready'; windowId: number;
  window: Rect; point: { x: number; y: number }; label: string; subject: Subject;
  emotion: Emotion; intent: AIIntent; fromModel: boolean;
}
export interface MemoryRecord { id: string; kind: 'observation' | 'preference' | 'shared'; text: string; at: number; lastAt: number; count: number; subject?: Subject; bundle?: string; statusVerified?:true }
export type Souvenir = 'cat' | 'flower' | 'star' | 'code';
export interface MemoryState { records: MemoryRecord[]; interests: Partial<Record<Subject, number>>; souvenirs: Souvenir[]; contextSince: number; dismissed?:Record<string,number> }
export type FurnitureKind = 'bed' | 'table' | 'chair' | 'bookshelf' | 'plant' | 'lamp' | 'rug' | 'picture' | 'aquarium' | 'cookie-jar' | 'mushroom' | 'clock' | 'sofa' | 'desk' | 'computer' | 'tv' | 'record-player' | 'fireplace' | 'tea-set' | 'wardrobe' | 'carrot-bowl' | 'water-bowl' | 'rabbit-bed' | 'tunnel' | 'guitar' | 'toybox' | 'fridge' | 'counter' | 'stove' | 'sink' | 'toilet' | 'mirror' | 'bath' | 'towel';
export type FurnitureStyle = 'country' | 'scandi' | 'arcade' | 'forest';
export type WallMaterial = 'linen' | 'sage' | 'night' | 'botanical' | 'stripes' | 'paneling' | 'white-tile' | 'mint-tile' | 'brick' | 'plaster';
export type FloorMaterial = 'oak' | 'walnut' | 'stone' | 'herringbone' | 'whitewood' | 'terracotta' | 'checker' | 'mosaic' | 'slate' | 'woven';
export type DailyRoutine = 'tea-reading' | 'painting' | 'plant-care' | 'rabbit-care' | 'record-night' | 'bedtime';
export interface Furnishing { id: string; kind: FurnitureKind; x: number; y: number; variant: number; design?:string; supportId?:string; style?:FurnitureStyle }
export interface HouseState { wallpaper: WallMaterial; floor: FloorMaterial; surfaces?:Partial<Record<HouseZone,{wallpaper:WallMaterial;floor:FloorMaterial}>>; artwork?:{subject:Subject;seed:number;at:number;itemId?:string}; furniture: Furnishing[]; rooms?:Partial<Record<Exclude<HouseZone,'home'>,Furnishing[]>>; furnitureScale?: number; furnitureStyle?: FurnitureStyle; lights?: 'auto' | 'on' | 'off'; layoutVersion?: number; roomLights?:Partial<Record<HouseZone,'auto'|'on'|'off'>>; lampStates?:Record<string,boolean>; preferences?:Record<string,number> }
export type RoomAction = 'collect' | 'fill' | 'brew' | 'pour' | 'dry' | 'toothbrush' | 'brush' | 'inspect' | 'dress' | 'undress' | 'vinyl-load' | 'vinyl-unload' | 'paint-clean' | 'bath-fill' | 'bath-enter' | 'bath-exit' | 'bath-drain' | 'eat-snack' | 'wander' | 'bed' | 'read' | 'admire' | 'water' | 'sit' | 'drink' | 'feed-fish' | 'type' | 'watch-tv' | 'listen' | 'warm' | 'guitar' | 'rabbit-feed' | 'rabbit-play' | 'paint' | 'play-toy' | 'stretch' | 'fetch-food' | 'cook' | 'eat-meal' | 'wash' | 'toilet' | 'bathe' | 'mirror' | 'switch' | 'flush';
export interface RoomState { inside: boolean; x: number; action: RoomAction; zone?:HouseZone;routine?:DailyRoutine|'morning' }
export interface ClockStatus { time: string; phase: 'morning' | 'day' | 'evening' | 'night'; night: boolean; sleeping: boolean; awakeUntil: number; zone: string; dark?: boolean }
export type ToyKind = 'ball' | 'frisbee' | 'plane' | 'plush' | 'mouse';
export type HumorStyle = 'dry' | 'gentle' | 'absurd';
export type HouseZone = 'home' | 'attic' | 'garden' | 'kitchen' | 'bathroom';
export type PropKind = 'trampoline' | 'seesaw' | 'hoop' | 'swing' | 'slide' | 'carousel';
export interface PlaygroundProp { id:string; kind:PropKind; x:number; surfaceId:string; windowId?:number; offset:number }
export type AlbumKind = 'daily' | 'welcome' | 'game' | 'jump' | 'home' | 'project' | 'discovery' | 'progress' | 'rabbit' | 'parcours' | 'meal' | 'weather' | 'flight' | 'house-upgrade';
export interface AlbumArt {
 v:1;seed:number;zone:HouseZone|'desktop';night:boolean;
 look:{palette:PaletteName;hat:HatName;outfit:OutfitName;stage:number};
 house:{color:Settings['houseColor'];style:Settings['houseStyle'];tier:number;wall:HouseState['wallpaper'];floor:HouseState['floor'];furniture:NonNullable<HouseState['furnitureStyle']>};
 pieces?:Array<Pick<Furnishing,'kind'|'variant'|'design'|'style'>>;subject?:Subject;activity?:string;toy?:ToyKind;game?:'catch'|'jump'|'flight';score?:number;record?:boolean;
 dish?:'toast'|'soup'|'pancake'|'snack';weather?:{code:number;rain:number;snow:number};
}
export interface AlbumEntry { id:string; kind:AlbumKind; title:string; caption:string; at:number; lastAt?:number;count:number;memoryId?:string;family?:string;art?:AlbumArt }
export interface LifeState { album:AlbumEntry[]; humor:{dry:number;gentle:number;absurd:number;seen:number[]}; framed:string|null; routines:Record<string,number>; playgroundRuns:number; daily?:Partial<Record<DailyRoutine,{count:number;at:number;place?:string}>> }
export interface CookieDrop { id: string; x: number; y: number; at: number; surfaceId?: string | null; kind?: ToyKind }
export interface CookiePosition { id: string; x: number; y: number; surfaceId: string | null; held: boolean }
export interface Mess { id: string; x: number; y: number; surfaceId: string; windowId?: number; at: number }
export interface Settings {
  palette: PaletteName; hat: HatName; size: number; outfit: OutfitName;
  houseColor: 'terracotta' | 'sage' | 'blue'; housePosition: number; houseSize: number; houseStyle: 'cottage' | 'forest' | 'stone';
  talkativeness: 'quiet' | 'normal' | 'chatty' | 'custom'; roam: boolean; windows: boolean; insideApps:boolean; showEdges: boolean;
  dockSetupDismissed: boolean;
  aiEnabled: boolean; screenEnabled: boolean; allowedApps: string[]; screenMode: 'desktop' | 'selected'; excludedApps: string[];
  sounds: boolean; soundVolume: number; musicDance:boolean;
  memoryEnabled: boolean; aiAgency: boolean; visionInterval: number; commentInterval: number; visionQuality: 'fast' | 'balanced' | 'detailed';
  dayNight: boolean; sleepTime: number; wakeTime: number;
  physicalHumor:boolean; stories:boolean; humorStyle:HumorStyle; houseTier:number; weatherEnabled:boolean; weatherPlace:string; weatherLatitude:number; weatherLongitude:number; weatherSource:'city'|'location'; houseMusic:boolean;
}
export interface Message { role: 'pet' | 'you'; text: string; at: number; source: 'local' | 'model' }
export interface PetState {
  version: 4; fullness: number; energy: number; joy: number; affection: number;
  meals: number; games: number; highScore: number; xp: number; totalActiveMs: number;
  sleeping: boolean; focused: boolean; paused: boolean; createdAt: number; updatedAt: number;
  lastSpokeAt: number; lastWishAt: number; lastXp: Record<string, number>;
  settings: Settings; history: Message[];
  memory: MemoryState; house: HouseState; room: RoomState; social: SocialState; rabbit: RabbitState; messes: Mess[]; jumpHighScore: number; flightHighScore:number; weather:WeatherReading|null;
  life:LifeState; playground:PlaygroundProp[];
  clock: { awakeUntil: number; nightSleeping: boolean; lastGreetingAt: number };
  rest: { kind: 'idle' | 'system' | null; since: number };
  reaction: { kind: ReactionKind; text: string; until: number; id: number; wish?: Need; source: 'local' | 'model'; event?:string; detail?:string } | null;
}
export interface Rect { x: number; y: number; width: number; height: number }
export interface Surface { id: string; kind: 'dock' | 'window' | 'edge' | 'content'; x: number; right: number; y: number; windowId?: number; app?: string; frame?: Rect }
export interface AppLayout {occluders?:Rect[];complete:boolean;at:number;windowId:number;windowFrame:Rect;nodes:{key:string;role:string;frame:Rect;solid:boolean;platform:boolean}[]}
export interface NativeFrame {
  appLayout?:AppLayout|null;
  screens: { id: number; frame: Rect; visible: Rect; scaleFactor: number }[];
  windows: { id: number; pid: number; app: string; bundle: string; frame: Rect }[];
  dock: { frame: Rect; source: 'accessibility' | 'window' | 'reserved' | 'hidden'; orientation: string } | null;
  activeApp: { name: string; bundle: string };
  permissions: { accessibility: boolean; capture: boolean }; timestamp: number;
}
export interface World {
  bounds: Rect; workArea: Rect; scaleFactor: number; surfaces: Surface[]; dock: Surface;
  house: { x: number; y: number; surfaceId: string; scale?: number }; dockSource: string;
  permissions: { accessibility: boolean; capture: boolean }; nativeAvailable: boolean; timestamp: number; locked?: boolean;
  windows?: NativeFrame['windows']; hangEdges?: Surface[]; displayId?: number; dark?: boolean;
}
export interface HitReport { regions: Rect[]; dragging: boolean }
export interface PetRegion extends Rect { held: boolean }
export interface Activity { mode: string; pose: Pose; routine?:DailyRoutine|'morning'; routineStep?:number; surfaceId: string | null; x: number; y: number; insideHouse: boolean; roomX?: number; roomAction?: RoomAction; roomZone?:HouseZone; view?: LookDirection; attentionLabel?: string; cookie?: string; windowId?: number; mood?: MoodName }
export interface AIStatus {
  phase: 'off' | 'starting' | 'ready' | 'thinking' | 'downloading' | 'error';
  message: string; progress: number; model: string; available: boolean; screenAllowed: boolean;
  lastContext: string; lastLatencyMs: number; activeApp: string;
  lastSeenAt?: number; targetLabel?: string; nextLookAt?: number;
}
export interface MusicFrame { phase:'off'|'permission'|'waiting'|'listening'|'playing'|'paused'|'unavailable'; at:number; beatAt:number; period:number; confidence:number; energy:number; source:string; audibleAt?:number }
export type GameKind = 'catch' | 'jump' | 'flight';
export interface WeatherPlace { name:string; latitude:number; longitude:number; country:string }
export interface WeatherReading { windDirection?:number; at:number; observedAt:number; latitude:number; longitude:number; temperature:number; code:number; cloud:number; wind:number; rain:number; snow:number; sunrise:number; sunset:number; isDay:boolean }
export interface WeatherStatus { phase:'off'|'loading'|'ready'|'cached'|'error'; message:string; reading:WeatherReading|null }
export interface GameTicket { id: string; duration: number; kind?: GameKind }
export interface GameResult { id: string; score: number; origin?: Rect }
export type AvatarPlace = 'desktop' | 'game' | 'wardrobe';
export interface AvatarPresence { place: AvatarPlace; phase: 'desktop' | 'departing' | 'mounted' | 'returning'; token: string; point?: {x:number;y:number}; savedGameId?:string }
export interface DesktopBridge {
  addProp(kind:PropKind):Promise<void>; moveProp(prop:PlaygroundProp):void; removeProp(id:string):void; removeToy(id:string):void;
  lifeEvent(kind:string,detail?:string):void; humorFeedback(id:number,kind:'more'|'silly'):Promise<void>; frameMemory(id:string|null):Promise<void>;
  forgetAlbum(id?:string):Promise<void>;
  recallAlbum(id:string):Promise<string>;
  searchPlaces(query:string):Promise<WeatherPlace[]>; configureLocation():Promise<WeatherPlace>; refreshWeather():Promise<WeatherStatus>; getWeather():Promise<WeatherStatus>; onWeather(callback:(status:WeatherStatus)=>void):()=>void;
  getState(): Promise<PetState>; getWorld(): Promise<World>; getAIStatus(): Promise<AIStatus>; getMusic():Promise<MusicFrame>; onMusic(callback:(frame:MusicFrame)=>void):()=>void;
  getApps(): Promise<{ name: string; bundle: string }[]>; getActivity(): Promise<Activity>;
  getAttention(): Promise<Attention | null>; getHouseView(): Promise<boolean>; getClock(): Promise<ClockStatus>;
  command(command: PetCommand): void; setSettings(settings: Partial<Settings>): Promise<Settings>;
  reportRegion(region: HitReport): void; reportActivity(activity: Activity): void;
  openHome(tab?: string): void; openMenu(): void; quit(): void;
  requestPermission(kind: 'accessibility' | 'capture'): Promise<boolean>;
  prepareAI(): Promise<void>; lookNow(): Promise<void>; chat(text: string): Promise<string>;
  setHouse(house: HouseState): Promise<HouseState>; forgetMemory(id?: string): Promise<void>; eatCookie(id: string): void;
  moveCookie(position: CookiePosition): void; cleanMess(id: string, x: number, y: number): void; careRabbit(action: 'feed' | 'play'): void;
  throwToy(kind: ToyKind): void; clearToys(): void;
  getAvatar(): Promise<AvatarPresence>; mountAvatar(place: 'wardrobe', rect: Rect): Promise<void>; unmountAvatar(place: 'game'|'wardrobe', origin?: Rect, keepGame?:boolean): void; avatarArrived(token: string): void;
  onAvatar(callback: (presence: AvatarPresence) => void): () => void;
  startGame(kind?: GameKind, rect?: Rect, resumeId?:string): Promise<GameTicket>; finishGame(result: GameResult): Promise<{ score: number; xp: number; highScore: number }>;
  onState(callback: (state: PetState) => void): () => void;
  onWorld(callback: (world: World) => void): () => void;
  onAIStatus(callback: (status: AIStatus) => void): () => void;
  onActivity(callback: (activity: Activity) => void): () => void;
  onIntent(callback: (intent: string) => void): () => void;
  onTab(callback: (tab: string) => void): () => void;
  onRecall(callback: () => void): () => void;
  onAttention(callback: (attention: Attention | null) => void): () => void;
  onHouseView(callback: (expanded: boolean) => void): () => void;
  onCookie(callback: (cookie: CookieDrop) => void): () => void;
  onClock(callback: (clock: ClockStatus) => void): () => void;
}
declare global { interface Window { kruemel: DesktopBridge } }
