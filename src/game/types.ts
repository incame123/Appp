export type BubbleColor = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';

export type SpecialBubbleType =
  | 'normal'
  | 'stone'
  | 'frozen'
  | 'star'
  | 'rainbow'
  | 'bomb';

export interface GridBubble {
  id: string;
  row: number;
  col: number;
  color: BubbleColor;
  special: SpecialBubbleType;
  jiggle?: number;
}

export interface HexCoord {
  row: number;
  col: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface AimSegment {
  from: Point2D;
  to: Point2D;
}

export interface AimTrajectory {
  segments: AimSegment[];
  landingCell: HexCoord | null;
  landingPoint: Point2D | null;
}

export interface ThreeBubbleQueue {
  left: BubbleColor;
  center: BubbleColor;
  centerSpecial: SpecialBubbleType;
  right: BubbleColor;
}

export interface LevelConfig {
  level: number;
  patternName: string;
  rows: number;
  shots: number;
  missesPerDescent: number;
  colors: BubbleColor[];
  bubbles: GridBubble[];
  starThresholds: [number, number, number];
}

export type BoosterType = 'aimGuide' | 'rainbow' | 'fireball' | 'extraShots';

export type BubbleSkinId = 'classic' | 'crystal' | 'candy' | 'starlight';
export type CannonSkinId = 'sky' | 'gold' | 'emerald' | 'amethyst';
export type ThemeId = 'midnight' | 'aurora' | 'coral' | 'twilight';

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0 to 1
  sfxVolume: number;   // 0 to 1
}

export interface GameSettings {
  vibrationEnabled: boolean;
  colorblindSymbols: boolean;
  language: 'en' | 'bn';
}

export interface PlayerProgress {
  highestUnlockedLevel: number;
  coins: number;
  totalPopped: number;
  totalLevelsWon: number;
  bestCombo: number;
  totalShotsFired: number;
  perfectLevels: number;
  levelStars: Record<number, number>;
  levelBestScores: Record<number, number>;
  boosters: Record<BoosterType, number>;
  ownedBubbleSkins: BubbleSkinId[];
  ownedCannonSkins: CannonSkinId[];
  ownedThemes: ThemeId[];
  equippedBubbleSkin: BubbleSkinId;
  equippedCannonSkin: CannonSkinId;
  equippedTheme: ThemeId;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  claimedAchievements: string[];
  levelsCompletedSinceInterstitial: number;
}

export type ScreenId =
  | 'splash'
  | 'home'
  | 'levels'
  | 'gameplay'
  | 'shop'
  | 'achievements';

export type ActivePopup =
  | null
  | 'pause'
  | 'settings'
  | 'daily'
  | 'complete'
  | 'failed'
  | 'confirmRestart'
  | 'confirmHome'
  | 'adUnavailable'
  | 'profile';

export interface LevelResultSnapshot {
  level: number;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  stars: number;
  shotsRemaining: number;
  shotsBonus: number;
  coinsEarned: number;
  bubblesPopped: number;
  maxCombo: number;
  doubledCoins: boolean;
  won: boolean;
  failReason?: 'shots' | 'dangerLine';
}
