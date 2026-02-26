export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  EDITOR = 'EDITOR',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE'
}

export enum ObstacleType {
  ROCK = 'ROCK',
  BIRD = 'BIRD',
  CRATE = 'CRATE'
}

export interface Entity {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type?: ObstacleType;
  collected?: boolean; // for coins
  collectedTime?: number; // timestamp when collected
}

export interface GroundSegment {
  id: number;
  x: number;
  width: number;
  isGap: boolean;
}

export interface Cloud {
  id: number;
  x: number;
  y: number;
  scale: number;
  speed: number;
}

export interface LevelData {
    name: string;
    segments: GroundSegment[];
    obstacles: Entity[];
    coins: Entity[];
    clouds: Cloud[];
    goalX: number;
}