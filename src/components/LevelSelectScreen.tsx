import React, { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Lock, Play } from 'lucide-react';
import { PlayerProgress } from '../game/types';
import { CoinIcon, StarIcon } from './GameIcons';
import { UnityTestBanner } from './UnityTestAdOverlay';

interface LevelSelectScreenProps {
  progress: PlayerProgress;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
}

const LEVELS_PER_PAGE = 30;

export function LevelSelectScreen({
  progress,
  onSelectLevel,
  onBack,
}: LevelSelectScreenProps) {
  const currentPageOfUnlocked = Math.floor(
    (progress.highestUnlockedLevel - 1) / LEVELS_PER_PAGE,
  );
  const [page, setPage] = useState(currentPageOfUnlocked);

  const startLevel = page * LEVELS_PER_PAGE + 1;
  const endLevel = startLevel + LEVELS_PER_PAGE - 1;
  const levels = Array.from({ length: LEVELS_PER_PAGE }, (_, i) => startLevel + i);
  const totalStars = Object.values(progress.levelStars).reduce((a, b) => a + b, 0);

  return (
    <div
      className="flex flex-col w-full h-full px-4 pt-3 pb-4"
      data-testid="level-select-screen"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="game-btn-secondary flex items-center justify-center w-11 h-11 rounded-2xl text-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h1 className="font-display text-2xl font-bold tracking-wide text-white hud-text-stroke">
            LEVELS
          </h1>
          <p className="text-[11px] font-semibold text-sky-200/80 tabular-nums">
            {totalStars} Stars · Unlimited Classic Mode
          </p>
        </div>

        <div className="flex items-center gap-1.5 h-10 px-3 rounded-2xl bg-[#0D1A47]/90 border border-amber-400/35">
          <CoinIcon className="w-5 h-5" />
          <span className="font-display text-sm font-bold text-amber-200 tabular-nums">
            {progress.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Quick Continue Current Level Bar */}
      <div className="flex items-center justify-between gap-2 mb-3 px-3.5 py-2.5 rounded-2xl game-panel-inner border border-sky-400/20">
        <div>
          <span className="block text-[11px] font-semibold text-sky-300/85">
            Current Frontier
          </span>
          <span className="font-display text-base font-bold text-white tabular-nums">
            Level {progress.highestUnlockedLevel.toLocaleString()}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSelectLevel(progress.highestUnlockedLevel)}
          className="game-btn-green flex items-center gap-1.5 h-10 px-4 rounded-xl font-display text-sm font-bold text-white cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Continue</span>
        </button>
      </div>

      {/* Scrollable Level Piece Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar py-1">
        <div className="grid grid-cols-5 gap-2.5">
          {levels.map((lvl) => {
            const isUnlocked = lvl <= progress.highestUnlockedLevel;
            const isCurrent = lvl === progress.highestUnlockedLevel;
            const stars = progress.levelStars[lvl] ?? 0;
            const isCompleted = stars > 0;

            return (
              <button
                key={lvl}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectLevel(lvl)}
                aria-label={
                  isUnlocked
                    ? `Play Level ${lvl}${isCompleted ? `, ${stars} stars earned` : ''}`
                    : `Level ${lvl} locked`
                }
                className={`relative flex flex-col items-center justify-center aspect-square rounded-2xl transition-transform ${
                  isCurrent
                    ? 'game-btn-primary text-white scale-[1.03] cursor-pointer ring-2 ring-cyan-200'
                    : isCompleted
                      ? 'game-btn-secondary text-white cursor-pointer border border-emerald-400/40'
                      : isUnlocked
                        ? 'game-btn-secondary text-white cursor-pointer'
                        : 'bg-[#0C173E]/75 border border-sky-900/60 text-sky-300/35 cursor-not-allowed'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <span
                      className={`font-display font-bold tabular-nums leading-none ${
                        lvl >= 1000 ? 'text-xs' : lvl >= 100 ? 'text-sm' : 'text-lg'
                      }`}
                    >
                      {lvl}
                    </span>
                    <div className="flex items-center gap-0.5 mt-1">
                      {[1, 2, 3].map((s) => (
                        <StarIcon
                          key={s}
                          filled={stars >= s}
                          className="w-3 h-3"
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mb-0.5 opacity-60" />
                    <span className="font-display text-[11px] font-semibold tabular-nums">
                      {lvl}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pagination Controls for Unlimited Levels */}
      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-sky-400/15">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          aria-label="Previous 30 levels"
          className="game-btn-secondary flex items-center gap-1 h-10 px-3 rounded-xl text-xs font-bold text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold text-sky-100 tabular-nums">
            {startLevel.toLocaleString()} – {endLevel.toLocaleString()}
          </span>
          {page !== currentPageOfUnlocked && (
            <button
              type="button"
              onClick={() => setPage(currentPageOfUnlocked)}
              className="text-xs font-bold text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
            >
              Current
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          aria-label="Next 30 levels"
          className="game-btn-secondary flex items-center gap-1 h-10 px-3 rounded-xl text-xs font-bold text-white cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-2.5 shrink-0">
        <UnityTestBanner visible={true} />
      </div>
    </div>
  );
}
