import React, { useState } from 'react';
import {
  Pause,
  RefreshCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BOOSTERS } from '../game/catalog';
import {
  AudioSettings,
  BoosterType,
  GameSettings,
  LevelResultSnapshot,
  PlayerProgress,
} from '../game/types';
import {
  BubbleCanvas,
  BubbleCanvasHandle,
  HudSnapshot,
} from './BubbleCanvas';
import { BoosterIcon, StarIcon } from './GameIcons';

interface GameplayScreenProps {
  levelNumber: number;
  progress: PlayerProgress;
  audioSettings: AudioSettings;
  gameSettings: GameSettings;
  paused: boolean;
  onPause: () => void;
  onOpenSettings: () => void;
  onToggleQuickMute: () => void;
  onConsumeBooster: (type: BoosterType) => boolean;
  onLevelComplete: (result: LevelResultSnapshot) => void;
  onLevelFailed: (result: LevelResultSnapshot) => void;
  onStatsIncrement: (delta: {
    popped: number;
    combo: number;
    shotFired: boolean;
    bonusCoins?: number;
  }) => void;
  controlRef: React.MutableRefObject<BubbleCanvasHandle | null>;
}

export function GameplayScreen({
  levelNumber,
  progress,
  audioSettings,
  gameSettings,
  paused,
  onPause,
  onOpenSettings,
  onToggleQuickMute,
  onConsumeBooster,
  onLevelComplete,
  onLevelFailed,
  onStatsIncrement,
  controlRef,
}: GameplayScreenProps) {
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    starThresholds: [1200, 2400, 3600],
    shotsRemaining: 28,
    maxShots: 28,
    bubblesLeft: 32,
    totalBubbles: 32,
    queue: {
      left: 'red',
      center: 'blue',
      centerSpecial: 'normal',
      right: 'green',
    },
    comboStreak: 0,
    aimGuideShots: 0,
    missesUntilDescent: 5,
    missesPerDescent: 5,
    isCancelling: false,
  });
  const [pendingBooster, setPendingBooster] = useState<BoosterType | null>(null);

  const isLowShots = hud.shotsRemaining <= 5;
  const isMuted = !audioSettings.musicEnabled && !audioSettings.sfxEnabled;

  // Star progress bar fill percentage relative to the 3-star threshold
  const maxThreshold = Math.max(1, hud.starThresholds[2]);
  const starBarPercent = Math.max(
    0,
    Math.min(100, (hud.score / maxThreshold) * 100),
  );
  const starsEarned =
    hud.score >= hud.starThresholds[2]
      ? 3
      : hud.score >= hud.starThresholds[1]
        ? 2
        : hud.score >= hud.starThresholds[0]
          ? 1
          : 0;

  const handleBoosterClick = (type: BoosterType) => {
    const qty = progress.boosters[type] ?? 0;
    if (qty <= 0) return;

    // Require explicit second tap so players never waste a booster accidentally
    if (pendingBooster === type) {
      const applied = controlRef.current?.activateBooster(type) ?? false;
      if (applied) {
        onConsumeBooster(type);
      }
      setPendingBooster(null);
    } else {
      setPendingBooster(type);
    }
  };

  return (
    <div
      className="relative flex flex-col w-full h-full overflow-hidden"
      data-testid="gameplay-screen"
    >
      {/* SLIM FLOATING TOP HUD — NO rectangular box behind it */}
      <header className="relative z-20 shrink-0 px-3 pt-2.5 pb-1">
        <div className="flex items-center justify-between gap-1.5">
          {/* Left Circular Glossy Pause Button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPendingBooster(null);
              onPause();
            }}
            aria-label="Pause game"
            className="game-orb-btn flex items-center justify-center w-11 h-11 rounded-full text-white cursor-pointer shrink-0"
          >
            <Pause className="w-5 h-5 fill-white stroke-[2.5]" />
          </button>

          {/* Thin Vertical Separator */}
          <span className="w-px h-7 bg-sky-300/35 shrink-0" aria-hidden="true" />

          {/* Floating Level Readout */}
          <div className="flex flex-col items-center justify-center min-w-[50px]">
            <span className="text-[11px] font-bold tracking-wide text-white/95 leading-none drop-shadow">
              Level
            </span>
            <span
              className="font-display text-xl font-bold text-[#FACC15] tabular-nums leading-tight hud-text-stroke"
              data-testid="hud-level"
            >
              {levelNumber}
            </span>
          </div>

          {/* Thin Vertical Separator */}
          <span className="w-px h-7 bg-sky-300/35 shrink-0" aria-hidden="true" />

          {/* Floating Score + Slim 3-Star Progress Bar */}
          <div className="flex-1 min-w-[118px] max-w-[170px] flex flex-col items-center">
            <span className="text-[11px] font-bold tracking-wide text-white/95 leading-none drop-shadow">
              Score
            </span>
            <span
              className="font-display text-xl font-bold text-[#FACC15] tabular-nums leading-tight hud-text-stroke"
              data-testid="hud-score"
            >
              {hud.score.toLocaleString()}
            </span>

            {/* Slim 3-Star Progress Meter directly beneath Score */}
            <div
              className="relative mt-0.5 w-full max-w-[136px] h-3.5 flex items-center"
              aria-label={`Score progress: ${starsEarned} of 3 stars`}
            >
              <div className="w-full h-1.5 rounded-full bg-[#09184A]/85 border border-sky-400/30 overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 transition-[width] duration-200"
                  style={{ width: `${starBarPercent}%` }}
                />
              </div>
              {/* 3 Star Milestones sitting along the slim bar */}
              {[33, 66, 94].map((pos, idx) => (
                <div
                  key={pos}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                  style={{ left: `${pos}%` }}
                >
                  <StarIcon
                    filled={starsEarned >= idx + 1}
                    className="w-3.5 h-3.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Thin Vertical Separator */}
          <span className="w-px h-7 bg-sky-300/35 shrink-0" aria-hidden="true" />

          {/* Floating Shots Readout */}
          <div className="flex flex-col items-center justify-center min-w-[50px]">
            <span className="text-[11px] font-bold tracking-wide text-white/95 leading-none drop-shadow">
              Shots
            </span>
            <span
              className={`font-display text-xl font-bold tabular-nums leading-tight hud-text-stroke ${
                isLowShots ? 'text-rose-400 animate-pulse' : 'text-[#FACC15]'
              }`}
              data-testid="hud-shots"
            >
              {hud.shotsRemaining}
            </span>
          </div>

          {/* Thin Vertical Separator */}
          <span className="w-px h-7 bg-sky-300/35 shrink-0" aria-hidden="true" />

          {/* Right Circular Glossy Sound Button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleQuickMute();
            }}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="game-orb-btn flex items-center justify-center w-11 h-11 rounded-full text-white cursor-pointer shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-5 h-5 text-rose-200" />
            ) : (
              <Volume2 className="w-5 h-5 text-white" />
            )}
          </button>
        </div>
      </header>

      {/* OPEN, FRAMELESS FULL-SCREEN GAMEPLAY CANVAS — NO rectangular box or borders */}
      <div
        className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center"
        onPointerDown={() => {
          if (pendingBooster !== null) {
            setPendingBooster(null);
          }
        }}
      >
        <BubbleCanvas
          levelNumber={levelNumber}
          bestScoreForLevel={progress.levelBestScores[levelNumber] ?? 0}
          paused={paused}
          bubbleSkin={progress.equippedBubbleSkin}
          cannonSkin={progress.equippedCannonSkin}
          colorblindSymbols={gameSettings.colorblindSymbols}
          vibrationEnabled={gameSettings.vibrationEnabled}
          onHudChange={setHud}
          onLevelComplete={onLevelComplete}
          onLevelFailed={onLevelFailed}
          onStatsIncrement={onStatsIncrement}
          controlRef={controlRef}
        />

        {/* Subtle Cancel Zone Hint only while dragging down to cancel */}
        {hud.isCancelling && (
          <div
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-rose-950/85 border border-rose-400/60 text-[11px] font-bold text-rose-100 shadow-lg"
            role="status"
          >
            Release to cancel shot
          </div>
        )}
      </div>

      {/* SLIM BOTTOM CIRCULAR POWER-UP BAR (6 glossy sapphire orb buttons matching V2 reference) */}
      <footer
        className="relative z-20 shrink-0 px-3 pt-1.5 pb-3"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 16, 48, 0) 0%, rgba(5, 14, 46, 0.58) 55%, rgba(4, 11, 38, 0.82) 100%)',
        }}
      >
        {/* Tiny non-intrusive booster confirmation caption when confirming a spend */}
        {pendingBooster && (
          <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-400 text-[#2B1600] text-[10px] font-extrabold tracking-wide shadow-md whitespace-nowrap">
            Tap {BOOSTERS[pendingBooster].name} again to activate
          </div>
        )}

        <div className="flex items-center justify-between gap-2 max-w-[400px] mx-auto">
          {/* 1. Cycle / Swap 3-Bubble Queue (Free & Unlimited) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPendingBooster(null);
              controlRef.current?.cycleQueue();
            }}
            aria-label="Swap active bubble with reserve"
            title="Swap active bubble (S, Q, or E)"
            className="game-orb-btn relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full text-white cursor-pointer shrink-0"
          >
            <RefreshCw className="w-6 h-6 stroke-[2.6] drop-shadow" />
          </button>

          {/* 2–5. Boosters: Aim Assist, Rainbow Wild, Bomb Blast, +5 Extra Shots */}
          {(['aimGuide', 'rainbow', 'fireball', 'extraShots'] as BoosterType[]).map(
            (type) => {
              const meta = BOOSTERS[type];
              const qty = progress.boosters[type] ?? 0;
              const isConfirming = pendingBooster === type;
              const isAimActive = type === 'aimGuide' && hud.aimGuideShots > 0;
              const isLoadedSpecial =
                (type === 'rainbow' && hud.queue.centerSpecial === 'rainbow') ||
                (type === 'fireball' && hud.queue.centerSpecial === 'bomb');

              return (
                <button
                  key={type}
                  type="button"
                  tabIndex={-1}
                  disabled={qty <= 0}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleBoosterClick(type);
                  }}
                  aria-label={
                    isConfirming
                      ? `Confirm use ${meta.name}`
                      : `${meta.name}, ${qty} left`
                  }
                  title={meta.description}
                  className={`relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full text-white cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    isConfirming
                      ? 'game-orb-btn-confirm scale-108'
                      : isAimActive || isLoadedSpecial
                        ? 'game-orb-btn game-orb-btn-active'
                        : 'game-orb-btn'
                  }`}
                >
                  {type === 'extraShots' ? (
                    <span className="font-display text-lg font-extrabold tracking-tight text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
                      +5
                    </span>
                  ) : (
                    <BoosterIcon type={type} className="w-7 h-7 drop-shadow" />
                  )}

                  {/* Purple Circular Quantity Badge matching reference image */}
                  <span
                    className="booster-badge absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-full text-[11px] font-extrabold text-white flex items-center justify-center tabular-nums leading-none"
                    data-testid={`booster-qty-${type}`}
                  >
                    {qty}
                  </span>
                </button>
              );
            },
          )}

          {/* 6. Settings Gear Button (matches reference bottom-right circular icon) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPendingBooster(null);
              onOpenSettings();
            }}
            aria-label="Open Settings"
            title="Audio & Gameplay Settings"
            className="game-orb-btn relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full text-white cursor-pointer shrink-0"
          >
            <Settings className="w-6 h-6 stroke-[2.3] drop-shadow" />
          </button>
        </div>
      </footer>
    </div>
  );
}
