import React from 'react';
import {
  Award,
  Gift,
  Grid2x2,
  Play,
  Plus,
  Settings,
  ShoppingBag,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioSettings, PlayerProgress } from '../game/types';
import { canClaimDailyReward } from '../game/storage';
import { BubblePreviewSvg, CoinIcon, GameLogoSvg } from './GameIcons';
import { UnityTestBanner } from './UnityTestAdOverlay';

interface HomeScreenProps {
  progress: PlayerProgress;
  audioSettings: AudioSettings;
  bannerDismissed: boolean;
  onDismissBanner: () => void;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenDaily: () => void;
  onOpenShop: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onToggleQuickMute: () => void;
}

export function HomeScreen({
  progress,
  audioSettings,
  bannerDismissed,
  onDismissBanner,
  onPlay,
  onOpenLevels,
  onOpenDaily,
  onOpenShop,
  onOpenAchievements,
  onOpenSettings,
  onOpenProfile,
  onToggleQuickMute,
}: HomeScreenProps) {
  const dailyAvailable = canClaimDailyReward(progress);
  const totalStars = Object.values(progress.levelStars).reduce((a, b) => a + b, 0);
  const hasSavedProgress = progress.highestUnlockedLevel > 1 || progress.totalPopped > 0;
  const isMuted = !audioSettings.musicEnabled && !audioSettings.sfxEnabled;

  return (
    <div
      className="relative flex flex-col justify-between w-full h-full px-4 pt-3 pb-3 sm:px-5"
      data-testid="home-screen"
    >
      {/* Top Game Bar */}
      <div className="flex items-center justify-between gap-2 z-10">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Player Profile"
          className="game-btn-secondary flex items-center gap-2.5 h-11 pl-2 pr-3.5 rounded-2xl text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-sky-500/25 border border-sky-300/40 text-sky-200">
            <User className="w-4 h-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-[11px] font-bold text-sky-200/80 whitespace-nowrap">
              Classic Rank
            </span>
            <span className="block text-xs font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
              {totalStars} Stars
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          {/* Coin Counter */}
          <button
            type="button"
            onClick={onOpenShop}
            aria-label={`Coin balance ${progress.coins}, open shop`}
            className="flex items-center gap-1.5 h-11 pl-2.5 pr-1.5 rounded-2xl bg-[#0D1A47]/90 border border-amber-400/35 shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)] cursor-pointer hover:brightness-110 transition focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <CoinIcon className="w-6 h-6 shrink-0" />
            <span
              className="font-display text-base font-bold text-amber-200 tabular-nums px-1"
              data-testid="home-coins"
            >
              {progress.coins.toLocaleString()}
            </span>
            <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-emerald-500 text-white shadow-[0_2px_0_#15803d]">
              <Plus className="w-4 h-4 stroke-[3]" />
            </span>
          </button>

          {/* Audio Quick Mute */}
          <button
            type="button"
            onClick={onToggleQuickMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="game-btn-secondary flex items-center justify-center w-11 h-11 rounded-2xl text-sky-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-rose-300" /> : <Volume2 className="w-5 h-5 text-sky-200" />}
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="game-btn-secondary flex items-center justify-center w-11 h-11 rounded-2xl text-sky-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Central Hero Area: Logo + Dominant Play Button */}
      <div className="relative flex-1 flex flex-col items-center justify-center py-2 z-10 min-h-0">
        {/* Soft Atmospheric Halo behind Logo */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.55) 0%, rgba(56, 189, 248, 0) 70%)',
          }}
          aria-hidden="true"
        />

        <div className="animate-gentle-bob mb-3 sm:mb-5 relative">
          <GameLogoSvg className="w-64 sm:w-76 h-auto" />
        </div>

        {/* Decorative Bubble Cluster flanking Play button */}
        <div className="relative flex flex-col items-center w-full max-w-[300px]">
          <div className="pointer-events-none absolute -left-5 -top-3 opacity-85">
            <BubblePreviewSvg color="red" skin={progress.equippedBubbleSkin} size={34} />
          </div>
          <div className="pointer-events-none absolute -right-5 -top-1 opacity-85">
            <BubblePreviewSvg color="yellow" skin={progress.equippedBubbleSkin} size={30} />
          </div>
          <div className="pointer-events-none absolute -left-2 bottom-2 opacity-75">
            <BubblePreviewSvg color="green" skin={progress.equippedBubbleSkin} size={24} />
          </div>
          <div className="pointer-events-none absolute -right-3 bottom-4 opacity-80">
            <BubblePreviewSvg color="purple" skin={progress.equippedBubbleSkin} size={28} />
          </div>

          {/* Current Level Readout */}
          <div className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wide text-sky-100 hud-text-stroke">
            <span className="font-display text-lg text-amber-300 tabular-nums">
              LEVEL {progress.highestUnlockedLevel.toLocaleString()}
            </span>
            {hasSavedProgress && (
              <>
                <span aria-hidden="true" className="text-sky-300/60">·</span>
                <span className="text-xs uppercase tracking-wider text-sky-200">
                  Continue
                </span>
              </>
            )}
          </div>

          {/* Dominant Tactile Play CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="game-btn-green relative w-full max-w-[250px] h-16 rounded-3xl flex items-center justify-center gap-3 font-display text-2xl font-bold tracking-wider text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <Play className="w-7 h-7 fill-white shrink-0" />
            <span className="hud-text-stroke whitespace-nowrap">PLAY</span>
          </button>
        </div>
      </div>

      {/* Secondary Game Action Dock + Control Hint + Collapsible Music/Banner Slot */}
      <div className="flex flex-col gap-2.5 z-10">
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={onOpenLevels}
            className="game-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            <Grid2x2 className="w-5 h-5 text-sky-300" />
            <span className="text-xs font-bold text-white whitespace-nowrap">Levels</span>
          </button>

          <button
            type="button"
            onClick={onOpenDaily}
            className="game-btn-secondary relative flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Gift className="w-5 h-5 text-amber-300" />
            <span className="text-xs font-bold text-white whitespace-nowrap">Daily</span>
            {dailyAvailable && (
              <span
                className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-[#1e326e]"
                aria-label="Daily reward ready"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="game-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            <ShoppingBag className="w-5 h-5 text-emerald-300" />
            <span className="text-xs font-bold text-white whitespace-nowrap">Shop</span>
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="game-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Award className="w-5 h-5 text-purple-300" />
            <span className="text-xs font-bold text-white whitespace-nowrap">Awards</span>
          </button>
        </div>

        {/* Clean Single-Line Control Hint */}
        <p className="text-center text-[11px] font-medium text-sky-200/75 truncate">
          Drag to Aim · Drag Down to Cancel · Tap Reserve or Q/E/S to Swap
        </p>

        {/* Non-Intrusive Unity Test Banner (Home & Levels only) */}
        <UnityTestBanner visible={!bannerDismissed} onDismiss={onDismissBanner} />
      </div>
    </div>
  );
}
