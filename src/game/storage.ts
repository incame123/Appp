import { AudioSettings, GameSettings, PlayerProgress } from './types';

const PROGRESS_KEY = 'bubble_shooter_progress_v1';
const AUDIO_KEY = 'bubble_shooter_audio_v2';
const SETTINGS_KEY = 'bubble_shooter_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.45,
  sfxVolume: 0.78,
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  vibrationEnabled: true,
  colorblindSymbols: false,
  language: 'en',
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  highestUnlockedLevel: 1,
  coins: 120,
  totalPopped: 0,
  totalLevelsWon: 0,
  bestCombo: 0,
  totalShotsFired: 0,
  perfectLevels: 0,
  levelStars: {},
  levelBestScores: {},
  boosters: {
    aimGuide: 3,
    rainbow: 2,
    fireball: 2,
    extraShots: 1,
  },
  ownedBubbleSkins: ['classic'],
  ownedCannonSkins: ['sky'],
  ownedThemes: ['midnight'],
  equippedBubbleSkin: 'classic',
  equippedCannonSkin: 'sky',
  equippedTheme: 'midnight',
  dailyStreak: 0,
  lastDailyClaimDate: null,
  claimedAchievements: [],
  levelsCompletedSinceInterstitial: 0,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadProgress(): PlayerProgress {
  const loaded = safeRead<PlayerProgress>(PROGRESS_KEY, DEFAULT_PROGRESS);
  return {
    ...DEFAULT_PROGRESS,
    ...loaded,
    boosters: { ...DEFAULT_PROGRESS.boosters, ...(loaded.boosters ?? {}) },
    levelStars: loaded.levelStars ?? {},
    levelBestScores: loaded.levelBestScores ?? {},
    ownedBubbleSkins: loaded.ownedBubbleSkins?.length
      ? loaded.ownedBubbleSkins
      : ['classic'],
    ownedCannonSkins: loaded.ownedCannonSkins?.length
      ? loaded.ownedCannonSkins
      : ['sky'],
    ownedThemes: loaded.ownedThemes?.length ? loaded.ownedThemes : ['midnight'],
    claimedAchievements: loaded.claimedAchievements ?? [],
  };
}

export function saveProgress(progress: PlayerProgress): void {
  safeWrite(PROGRESS_KEY, progress);
}

export function resetProgress(): PlayerProgress {
  const fresh = { ...DEFAULT_PROGRESS, boosters: { ...DEFAULT_PROGRESS.boosters } };
  saveProgress(fresh);
  return fresh;
}

export function loadAudioSettings(): AudioSettings {
  return safeRead<AudioSettings>(AUDIO_KEY, DEFAULT_AUDIO_SETTINGS);
}

export function saveAudioSettings(settings: AudioSettings): void {
  safeWrite(AUDIO_KEY, settings);
}

export function loadGameSettings(): GameSettings {
  return safeRead<GameSettings>(SETTINGS_KEY, DEFAULT_GAME_SETTINGS);
}

export function saveGameSettings(settings: GameSettings): void {
  safeWrite(SETTINGS_KEY, settings);
}

export function getTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyReward(progress: PlayerProgress, now: Date = new Date()): boolean {
  const today = getTodayDateString(now);
  return progress.lastDailyClaimDate !== today;
}

export function getTimeUntilNextMidnight(now: Date = new Date()): string {
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const h = Math.floor(diffMs / 3600000);
  const m = Math.floor((diffMs % 3600000) / 60000);
  const s = Math.floor((diffMs % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
