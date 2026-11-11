export type ReactionKind = 'hello' | 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'held';
export type PetCommand = 'pet' | 'feed' | 'play' | 'sleep' | 'wake' | 'focus' | 'recall' | 'pause' | 'resume';
export type Pose = 'idle' | 'walk' | 'happy' | 'eat' | 'sleep' | 'held' | 'sulk' | 'jump';

export interface PetState {
  version: 1;
  fullness: number;
  energy: number;
  joy: number;
  affection: number;
  meals: number;
  games: number;
  sleeping: boolean;
  focused: boolean;
  paused: boolean;
  createdAt: number;
  updatedAt: number;
  reaction: { kind: ReactionKind; text: string; until: number; id: number } | null;
}

export interface Rect { x: number; y: number; width: number; height: number }
export interface World { bounds: Rect; workArea: Rect; scaleFactor: number }
export interface PetRegion extends Rect { held: boolean }

export interface DesktopBridge {
  getState(): Promise<PetState>;
  getWorld(): Promise<World>;
  command(command: PetCommand): void;
  reportRegion(region: PetRegion): void;
  openHome(): void;
  openMenu(): void;
  quit(): void;
  onState(callback: (state: PetState) => void): () => void;
  onWorld(callback: (world: World) => void): () => void;
  onRecall(callback: () => void): () => void;
}

declare global {
  interface Window { kruemel: DesktopBridge }
}
