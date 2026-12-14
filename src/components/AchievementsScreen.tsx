import React from 'react';
import { ArrowLeft, Award, Check } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/catalog';
import { PlayerProgress } from '../game/types';
import { CoinIcon } from './GameIcons';

interface AchievementsScreenProps {
  progress: PlayerProgress;
  onClaimAchievement: (id: string, reward: number) => void;
  onBack: () => void;
}

export function AchievementsScreen({
  progress,
  onClaimAchievement,
  onBack,
}: AchievementsScreenProps) {
  return (
    <div
      className="flex flex-col w-full h-full px-4 pt-3 pb-4"
      data-testid="achievements-screen"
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

        <h1 className="font-display text-2xl font-bold tracking-wide text-white hud-text-stroke">
          AWARDS
        </h1>

        <div className="flex items-center gap-1.5 h-10 px-3 rounded-2xl bg-[#0D1A47]/90 border border-amber-400/35">
          <CoinIcon className="w-5 h-5" />
          <span className="font-display text-sm font-bold text-amber-200 tabular-nums">
            {progress.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Achievement Collectible Cards */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pb-2">
        {ACHIEVEMENTS.map((ach) => {
          const currentVal = ach.metric(progress);
          const pct = Math.min(100, Math.round((currentVal / ach.target) * 100));
          const completed = currentVal >= ach.target;
          const claimed = progress.claimedAchievements.includes(ach.id);

          return (
            <div
              key={ach.id}
              className="game-panel rounded-3xl p-3.5 flex items-center gap-3"
            >
              <div
                className={`flex items-center justify-center w-12 h-12 rounded-2xl shrink-0 ${
                  claimed
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                    : completed
                      ? 'bg-amber-400/25 text-amber-300 border border-amber-400/45'
                      : 'game-panel-inner text-sky-300/65'
                }`}
              >
                <Award className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-white truncate">
                    {ach.title}
                  </h2>
                  <span className="text-xs font-bold text-sky-200/80 tabular-nums shrink-0">
                    {Math.min(currentVal, ach.target)}/{ach.target}
                  </span>
                </div>
                <p className="text-xs text-sky-200/75 truncate">{ach.description}</p>
                <div className="mt-2 h-2.5 w-full rounded-full bg-[#091233] overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      completed ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="shrink-0">
                {claimed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                    <Check className="w-3.5 h-3.5" />
                    Done
                  </span>
                ) : completed ? (
                  <button
                    type="button"
                    onClick={() => onClaimAchievement(ach.id, ach.rewardCoins)}
                    className="game-btn-gold h-10 px-3 rounded-xl font-display text-xs font-bold text-[#2B1600] flex items-center gap-1 cursor-pointer"
                  >
                    <CoinIcon className="w-4 h-4" />
                    <span>+{ach.rewardCoins}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#0B153B]/70 text-amber-200/80 text-xs font-bold tabular-nums">
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span>{ach.rewardCoins}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
