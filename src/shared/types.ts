export type ReactionKind = 'hello' | 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'held' | 'wish' | 'ai' | 'evolve' | 'chat' | 'autonomy';
export type PetCommand = 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'recall' | 'pause' | 'resume' | 'home' | 'explore' | 'trick' | 'wish' | 'later' | 'clear-chat';
export type Pose = 'idle' | 'walk' | 'run' | 'happy' | 'eat' | 'sleep' | 'held' | 'sulk' | 'jump' | 'fall' | 'land' | 'wave' | 'dance' | 'stretch' | 'roll' | 'sneeze' | 'look' | 'think' | 'yawn' | 'proud' | 'climb' | 'sit';
export type PaletteName = 'biscuit' | 'mint' | 'peach' | 'lavender' | 'midnight';
export type HatName = 'leaf' | 'cowboy' | 'beanie' | 'crown' | 'none';
export type Need = 'food' | 'play' | 'sleep' | 'company';
export interface Settings {
  palette: PaletteName; hat: HatName; size: number;
  houseColor: 'terracotta' | 'sage' | 'blue'; housePosition: number;
  talkativeness: 'quiet' | 'normal' | 'chatty'; roam: boolean; windows: boolean; showEdges: boolean;
  dockSetupDismissed: boolean;
  aiEnabled: boolean; screenEnabled: boolean; allowedApps: string[];
}
export interface Message { role: 'pet' | 'you'; text: string; at: number; source: 'local' | 'model' }
export interface PetState {
  version: 2; fullness: number; energy: number; joy: number; affection: number;
  meals: number; games: number; highScore: number; xp: number; totalActiveMs: number;
  sleeping: boolean; focused: boolean; paused: boolean; createdAt: number; updatedAt: number;
  lastSpokeAt: number; lastWishAt: number; lastXp: Record<string, number>;
  settings: Settings; history: Message[];
  reaction: { kind: ReactionKind; text: string; until: number; id: number; wish?: Need; source: 'local' | 'model' } | null;
}
export interface Rect { x: number; y: number; width: number; height: number }
export interface Surface { id: string; kind: 'dock' | 'window' | 'edge'; x: number; right: number; y: number; windowId?: number; app?: string; frame?: Rect }
export interface NativeFrame {
  screens: { id: number; frame: Rect; visible: Rect; scaleFactor: number }[];
  windows: { id: number; pid: number; app: string; bundle: string; frame: Rect }[];
  dock: { frame: Rect; source: 'accessibility' | 'window' | 'reserved' | 'hidden'; orientation: string } | null;
  activeApp: { name: string; bundle: string };
  permissions: { accessibility: boolean; capture: boolean }; timestamp: number;
}
export interface World {
  bounds: Rect; workArea: Rect; scaleFactor: number; surfaces: Surface[]; dock: Surface;
  house: { x: number; y: number; surfaceId: string }; dockSource: string;
  permissions: { accessibility: boolean; capture: boolean }; nativeAvailable: boolean; timestamp: number; locked?: boolean;
}
export interface HitReport { regions: Rect[]; dragging: boolean }
export interface PetRegion extends Rect { held: boolean }
export interface Activity { mode: string; pose: Pose; surfaceId: string | null; x: number; y: number; insideHouse: boolean }
export interface AIStatus {
  phase: 'off' | 'starting' | 'ready' | 'thinking' | 'downloading' | 'error';
  message: string; progress: number; model: string; available: boolean; screenAllowed: boolean;
  lastContext: string; lastLatencyMs: number; activeApp: string;
}
export interface GameTicket { id: string; duration: number }
export interface GameResult { id: string; score: number }
export interface DesktopBridge {
  getState(): Promise<PetState>; getWorld(): Promise<World>; getAIStatus(): Promise<AIStatus>;
  getApps(): Promise<{ name: string; bundle: string }[]>; getActivity(): Promise<Activity>;
  command(command: PetCommand): void; setSettings(settings: Partial<Settings>): Promise<Settings>;
  reportRegion(region: HitReport): void; reportActivity(activity: Activity): void;
  openHome(tab?: string): void; openMenu(): void; quit(): void;
  requestPermission(kind: 'accessibility' | 'capture'): Promise<boolean>;
  prepareAI(): Promise<void>; lookNow(): Promise<void>; chat(text: string): Promise<string>;
  startGame(): Promise<GameTicket>; finishGame(result: GameResult): Promise<{ score: number; xp: number; highScore: number }>;
  onState(callback: (state: PetState) => void): () => void;
  onWorld(callback: (world: World) => void): () => void;
  onAIStatus(callback: (status: AIStatus) => void): () => void;
  onActivity(callback: (activity: Activity) => void): () => void;
  onIntent(callback: (intent: string) => void): () => void;
  onTab(callback: (tab: string) => void): () => void;
  onRecall(callback: () => void): () => void;
}
declare global { interface Window { kruemel: DesktopBridge } }
