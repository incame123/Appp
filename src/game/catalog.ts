import {
  BoosterType,
  BubbleColor,
  BubbleSkinId,
  CannonSkinId,
  PlayerProgress,
  ThemeId,
} from './types';

export interface BubbleVisualSpec {
  id: BubbleColor;
  label: string;
  base: string;
  light: string;
  dark: string;
  rim: string;
  glow: string;
  symbol: 'diamond' | 'droplet' | 'star' | 'clover' | 'crescent' | 'flame';
}

export const BUBBLE_COLORS: Record<BubbleColor, BubbleVisualSpec> = {
  red: {
    id: 'red',
    label: 'Ruby Red',
    base: '#F42A3A',
    light: '#FF9EA6',
    dark: '#990C1C',
    rim: '#FFE4E6',
    glow: 'rgba(244, 42, 58, 0.55)',
    symbol: 'diamond',
  },
  blue: {
    id: 'blue',
    label: 'Sapphire Blue',
    base: '#0E9AF5',
    light: '#93E2FF',
    dark: '#064E96',
    rim: '#E0F2FE',
    glow: 'rgba(14, 154, 245, 0.58)',
    symbol: 'droplet',
  },
  yellow: {
    id: 'yellow',
    label: 'Sunburst Gold',
    base: '#FACC15',
    light: '#FFF5A8',
    dark: '#B46906',
    rim: '#FEF9C3',
    glow: 'rgba(250, 204, 21, 0.58)',
    symbol: 'star',
  },
  green: {
    id: 'green',
    label: 'Emerald Green',
    base: '#3BD81E',
    light: '#B2FF94',
    dark: '#147A0C',
    rim: '#DCFCE7',
    glow: 'rgba(59, 216, 30, 0.55)',
    symbol: 'clover',
  },
  purple: {
    id: 'purple',
    label: 'Amethyst Purple',
    base: '#B834F5',
    light: '#F0B6FF',
    dark: '#670E9E',
    rim: '#F3E8FF',
    glow: 'rgba(184, 52, 245, 0.56)',
    symbol: 'crescent',
  },
  orange: {
    id: 'orange',
    label: 'Tangerine Orange',
    base: '#FA7916',
    light: '#FFD09C',
    dark: '#9E3806',
    rim: '#FFEDD5',
    glow: 'rgba(250, 121, 22, 0.55)',
    symbol: 'flame',
  },
};

export const ALL_BUBBLE_COLORS: BubbleColor[] = [
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'orange',
];

export const MAIN_MUSIC_TRACK = {
  id: 'peaceful_days',
  title: 'Peaceful Days',
  artist: 'Juhani Junkala',
  mood: 'Soft & Relaxing Casual Loop',
  oggUrl: '/audio/music/peaceful_days.ogg',
  mp3Url: '/audio/music/peaceful_days.mp3',
  license: 'CC0 1.0 Public Domain',
};

export interface ShopBubbleSkin {
  id: BubbleSkinId;
  name: string;
  description: string;
  price: number;
  previewStyle: 'classic' | 'crystal' | 'candy' | 'starlight';
}

export const BUBBLE_SKINS: ShopBubbleSkin[] = [
  {
    id: 'classic',
    name: 'Classic Gloss',
    description: 'Signature glossy jewel bubbles',
    price: 0,
    previewStyle: 'classic',
  },
  {
    id: 'crystal',
    name: 'Crystal Facets',
    description: 'Cut-gem brilliance with crisp edges',
    price: 180,
    previewStyle: 'crystal',
  },
  {
    id: 'candy',
    name: 'Pearl Drops',
    description: 'Soft iridescent pastel sheen',
    price: 320,
    previewStyle: 'candy',
  },
  {
    id: 'starlight',
    name: 'Starlight Orbs',
    description: 'Inner luminous star core glow',
    price: 500,
    previewStyle: 'starlight',
  },
];

export interface ShopCannonSkin {
  id: CannonSkinId;
  name: string;
  description: string;
  price: number;
  primary: string;
  secondary: string;
  accent: string;
}

export const CANNON_SKINS: ShopCannonSkin[] = [
  {
    id: 'sky',
    name: 'Royal Gold',
    description: 'Sapphire pedestal with golden crest',
    price: 0,
    primary: '#FACC15',
    secondary: '#1D4ED8',
    accent: '#FEF08A',
  },
  {
    id: 'gold',
    name: 'Sun Crown',
    description: 'Polished sunburst gold cradle',
    price: 220,
    primary: '#FDE047',
    secondary: '#B45309',
    accent: '#FEF9C3',
  },
  {
    id: 'emerald',
    name: 'Lagoon Mint',
    description: 'Fresh emerald & seafoam trim',
    price: 350,
    primary: '#34D399',
    secondary: '#047857',
    accent: '#D1FAE5',
  },
  {
    id: 'amethyst',
    name: 'Starlight Nova',
    description: 'Twilight violet & rose chrome',
    price: 480,
    primary: '#C084FC',
    secondary: '#6B21A8',
    accent: '#F5D0FE',
  },
];

export interface ShopTheme {
  id: ThemeId;
  name: string;
  description: string;
  price: number;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  castleGlow: string;
  accentHex: string;
}

export const GAME_THEMES: Record<ThemeId, ShopTheme> = {
  midnight: {
    id: 'midnight',
    name: 'Starlit Castle',
    description: 'Royal sapphire fantasy sky & castle',
    price: 0,
    bgTop: '#041242',
    bgMid: '#0D2E8A',
    bgBottom: '#06164D',
    castleGlow: '#FDE047',
    accentHex: '#38BDF8',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Borealis',
    description: 'Teal & indigo sky shimmer',
    price: 240,
    bgTop: '#052238',
    bgMid: '#0E4863',
    bgBottom: '#061A2E',
    castleGlow: '#5EEAD4',
    accentHex: '#2DD4BF',
  },
  coral: {
    id: 'coral',
    name: 'Twilight Kingdom',
    description: 'Deep violet & enchanted dusk',
    price: 360,
    bgTop: '#1D0F42',
    bgMid: '#371E72',
    bgBottom: '#13092C',
    castleGlow: '#FDE047',
    accentHex: '#F472B6',
  },
  twilight: {
    id: 'twilight',
    name: 'Emerald Grove',
    description: 'Starlit forest evening sky',
    price: 450,
    bgTop: '#062426',
    bgMid: '#0E4542',
    bgBottom: '#041819',
    castleGlow: '#BEF264',
    accentHex: '#4ADE80',
  },
};

export const THEME_LIST: ShopTheme[] = Object.values(GAME_THEMES);

export interface BoosterMeta {
  id: BoosterType;
  name: string;
  shortName: string;
  description: string;
  price: number;
  color: string;
}

export const BOOSTERS: Record<BoosterType, BoosterMeta> = {
  aimGuide: {
    id: 'aimGuide',
    name: 'Aim Assist',
    shortName: 'Aim',
    description: 'Double-bounce precision laser for 3 shots',
    price: 60,
    color: '#38BDF8',
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Orb',
    shortName: 'Wild',
    description: 'Matches every touching bubble color',
    price: 80,
    color: '#E879F9',
  },
  fireball: {
    id: 'fireball',
    name: 'Bomb Blast',
    shortName: 'Bomb',
    description: 'Blasts a surrounding cluster on impact',
    price: 110,
    color: '#FB923C',
  },
  extraShots: {
    id: 'extraShots',
    name: '+5 Shots',
    shortName: '+5',
    description: 'Adds 5 extra shots to the current level',
    price: 90,
    color: '#4ADE80',
  },
};

export interface DailyRewardDay {
  day: number;
  label: string;
  coins: number;
  booster?: { type: BoosterType; amount: number };
}

export const DAILY_REWARDS: DailyRewardDay[] = [
  { day: 1, label: '60 Coins', coins: 60 },
  { day: 2, label: '90 Coins', coins: 90 },
  { day: 3, label: '1× Rainbow', coins: 40, booster: { type: 'rainbow', amount: 1 } },
  { day: 4, label: '130 Coins', coins: 130 },
  { day: 5, label: '1× Bomb', coins: 60, booster: { type: 'fireball', amount: 1 } },
  { day: 6, label: '180 Coins', coins: 180 },
  { day: 7, label: '300 Coins + 2 Wild', coins: 300, booster: { type: 'rainbow', amount: 2 } },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  metric: (p: PlayerProgress) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_pop',
    title: 'First Splash',
    description: 'Pop your first 10 bubbles',
    target: 10,
    rewardCoins: 40,
    metric: (p) => p.totalPopped,
  },
  {
    id: 'beginner_clear',
    title: 'Rising Shooter',
    description: 'Complete 3 classic levels',
    target: 3,
    rewardCoins: 75,
    metric: (p) => p.totalLevelsWon,
  },
  {
    id: 'combo_ace',
    title: 'Chain Reaction',
    description: 'Pop or drop 8+ bubbles in a single shot',
    target: 8,
    rewardCoins: 100,
    metric: (p) => p.bestCombo,
  },
  {
    id: 'ten_levels',
    title: 'Puzzle Explorer',
    description: 'Complete 10 classic levels',
    target: 10,
    rewardCoins: 160,
    metric: (p) => p.totalLevelsWon,
  },
  {
    id: 'bubble_master',
    title: 'Bubble Master',
    description: 'Pop 500 bubbles in total',
    target: 500,
    rewardCoins: 250,
    metric: (p) => p.totalPopped,
  },
  {
    id: 'perfect_star',
    title: 'Three-Star Ace',
    description: 'Earn 3 stars on 5 different levels',
    target: 5,
    rewardCoins: 180,
    metric: (p) => Object.values(p.levelStars).filter((s) => s >= 3).length,
  },
];
