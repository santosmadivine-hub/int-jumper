export interface GameStats {
  score: number;
  highScore: number;
  obstaclesDodged: number;
  speedMultiplier: number;
  gameState: 'idle' | 'playing' | 'gameover';
}

export type GameAction = 'jump' | 'crouch' | 'none';

export interface ModelClassMapping {
  className: string;
  mappedAction: GameAction;
}

export interface ModelConfig {
  modelUrl: string;
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  classes: string[];
  mappings: ModelClassMapping[];
  confidenceThreshold: number; // 0 to 1
  isActive: boolean;
}

export interface PredictionResult {
  className: string;
  probability: number;
}
