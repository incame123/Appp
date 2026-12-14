import React, { useEffect, useState } from 'react';
import {
  Film,
  Home,
  Music,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { UNITY_ADS_CONFIG } from '../ads/UnityAdsManager';
import { DAILY_REWARDS, MAIN_MUSIC_TRACK } from '../game/catalog';
import { canClaimDailyReward, getTimeUntilNextMidnight } from '../game/storage';
import {
  ActivePopup,
  AudioSettings,
  GameSettings,
  LevelResultSnapshot,
  PlayerProgress,
} from '../game/types';
import { BoosterIcon, CoinIcon, StarIcon } from './GameIcons';

interface GameModalsProps {
  popup: ActivePopup;
  progress: PlayerProgress;
  audioSettings: AudioSettings;
  gameSettings: GameSettings;
  result: LevelResultSnapshot | null;
  onClose: () => void;
  onResume: () => void;
  onRequestRestart: () => void;
  onConfirmRestart: () => void;
  onRequestHome: () => void;
  onConfirmHome: () => void;
  onNextLevel: () => void;
  onRetryLevel: () => void;
  onWatchAdDoubleCoins: () => void;
  onWatchAdExtraShots: () => void;
  onClaimDaily: () => void;
  onToggleMusic: (enabled: boolean) => void;
  onToggleSfx: (enabled: boolean) => void;
  onChangeMusicVolume: (vol: number) => void;
  onChangeSfxVolume: (vol: number) => void;
  onUpdateGameSettings: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer shrink-0 ${
        checked
          ? 'bg-emerald-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)]'
          : 'bg-[#091233] shadow-[inset_0_2px_5px_rgba(0,0,0,0.65)]'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow-md transition-transform ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function AnimatedCount({ target }: { target: number }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const duration = 550;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target]);
  return <span className="tabular-nums">{val.toLocaleString()}</span>;
}

export function GameModals({
  popup,
  progress,
  audioSettings,
  gameSettings,
  result,
  onClose,
  onResume,
  onRequestRestart,
  onConfirmRestart,
  onRequestHome,
  onConfirmHome,
  onNextLevel,
  onRetryLevel,
  onWatchAdDoubleCoins,
  onWatchAdExtraShots,
  onClaimDaily,
  onToggleMusic,
  onToggleSfx,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onUpdateGameSettings,
  onResetProgress,
}: GameModalsProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [countdown, setCountdown] = useState(() => getTimeUntilNextMidnight());

  useEffect(() => {
    setConfirmReset(false);
  }, [popup]);

  useEffect(() => {
    if (popup !== 'daily') return;
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilNextMidnight());
    }, 1000);
    return () => window.clearInterval(id);
  }, [popup]);

  if (!popup) return null;

  const canCloseOnBackdrop =
    popup === 'settings' || popup === 'daily' || popup === 'profile' || popup === 'adUnavailable';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04091D]/78"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && canCloseOnBackdrop) {
          onClose();
        }
      }}
    >
      {/* PAUSE POPUP */}
      {popup === 'pause' && (
        <div
          className="game-panel relative w-full max-w-[340px] rounded-[28px] p-5 text-center"
          data-testid="pause-modal"
        >
          <h2 className="font-display text-3xl font-bold tracking-wide text-white hud-text-stroke mb-4">
            PAUSED
          </h2>

          {/* Quick Audio Controls right inside Pause Menu */}
          <div className="game-panel-inner rounded-2xl p-3.5 mb-4 space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-bold text-sky-100">
                <Music className="w-4 h-4 text-sky-300" />
                Music
              </span>
              <ToggleSwitch
                checked={audioSettings.musicEnabled}
                onChange={onToggleMusic}
                label="Toggle background music"
              />
            </div>
            {audioSettings.musicEnabled && (
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                aria-label="Music volume"
                className="game-slider w-full"
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <span className="flex items-center gap-2 text-sm font-bold text-sky-100">
                <Volume2 className="w-4 h-4 text-emerald-300" />
                Sound FX
              </span>
              <ToggleSwitch
                checked={audioSettings.sfxEnabled}
                onChange={onToggleSfx}
                label="Toggle sound effects"
              />
            </div>
            {audioSettings.sfxEnabled && (
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.sfxVolume * 100)}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                aria-label="Sound effects volume"
                className="game-slider w-full"
              />
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onResume}
              className="game-btn-green w-full h-13 rounded-2xl font-display text-xl font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>RESUME</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRequestRestart}
                className="game-btn-primary h-12 rounded-2xl font-display text-base font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={onRequestHome}
                className="game-btn-secondary h-12 rounded-2xl font-display text-base font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM RESTART / HOME POPUP */}
      {(popup === 'confirmRestart' || popup === 'confirmHome') && (
        <div className="game-panel relative w-full max-w-[320px] rounded-[28px] p-5 text-center">
          <h2 className="font-display text-2xl font-bold text-white hud-text-stroke mb-2">
            {popup === 'confirmRestart' ? 'Restart Level?' : 'Leave Level?'}
          </h2>
          <p className="text-sm text-sky-200/85 mb-5">
            {popup === 'confirmRestart'
              ? 'Your current score on this level will be reset.'
              : 'Current progress on this level will not be saved.'}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="game-btn-secondary h-12 rounded-2xl font-display text-base font-bold text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={popup === 'confirmRestart' ? onConfirmRestart : onConfirmHome}
              className="game-btn-coral h-12 rounded-2xl font-display text-base font-bold text-white cursor-pointer"
            >
              {popup === 'confirmRestart' ? 'Restart' : 'Leave'}
            </button>
          </div>
        </div>
      )}

      {/* LEVEL COMPLETE POPUP */}
      {popup === 'complete' && result && (
        <div
          className="game-panel relative w-full max-w-[350px] rounded-[30px] p-5 text-center"
          data-testid="complete-modal"
        >
          <h2 className="font-display text-3xl font-bold tracking-wide text-amber-300 hud-text-stroke">
            LEVEL COMPLETE!
          </h2>
          <p className="text-xs font-bold text-sky-200/80 mt-0.5">
            Level {result.level} Cleared
          </p>

          {/* 3-Star Rating Display */}
          <div className="flex items-center justify-center gap-3 my-4">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={s === 2 ? '-mt-3 scale-115' : ''}
              >
                <StarIcon
                  filled={result.stars >= s}
                  className="w-12 h-12 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
                />
              </div>
            ))}
          </div>

          {/* Score & Rewards Summary */}
          <div className="game-panel-inner rounded-2xl p-3.5 mb-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-sky-200/80 font-semibold">Final Score</span>
              <span className="font-display text-xl font-bold text-white">
                <AnimatedCount target={result.score} />
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-sky-200/75">Best Score</span>
              <span className="font-bold text-amber-200 tabular-nums">
                {result.bestScore.toLocaleString()}
                {result.isNewBest ? ' · NEW!' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-sky-200/75">Shots Bonus ({result.shotsRemaining})</span>
              <span className="font-bold text-emerald-300 tabular-nums">
                +{result.shotsBonus.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="text-sm font-bold text-amber-200">Coins Earned</span>
              <span className="flex items-center gap-1.5 font-display text-lg font-bold text-amber-300 tabular-nums">
                <CoinIcon className="w-5 h-5" />
                +{result.coinsEarned}
              </span>
            </div>
          </div>

          {/* Optional Rewarded Ad 2x Coins */}
          {!result.doubledCoins && (
            <button
              type="button"
              onClick={onWatchAdDoubleCoins}
              className="game-btn-gold w-full h-11 rounded-2xl font-display text-sm font-bold text-[#2B1600] flex items-center justify-center gap-2 mb-3 cursor-pointer"
            >
              <Film className="w-4 h-4" />
              <span>WATCH AD · 2× COINS (+{result.coinsEarned})</span>
            </button>
          )}

          {/* Primary & Secondary Actions */}
          <button
            type="button"
            data-start="true"
            onClick={onNextLevel}
            className="game-btn-green w-full h-14 rounded-2xl font-display text-xl font-bold text-white flex items-center justify-center gap-2 mb-2.5 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>NEXT LEVEL</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRetryLevel}
              className="game-btn-secondary h-11 rounded-2xl font-display text-sm font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onConfirmHome}
              className="game-btn-secondary h-11 rounded-2xl font-display text-sm font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
          </div>
        </div>
      )}

      {/* LEVEL FAILED POPUP */}
      {popup === 'failed' && result && (
        <div
          className="game-panel relative w-full max-w-[345px] rounded-[30px] p-5 text-center"
          data-testid="failed-modal"
        >
          <h2 className="font-display text-3xl font-bold tracking-wide text-sky-100 hud-text-stroke">
            TRY AGAIN
          </h2>
          <p className="text-sm text-sky-200/80 mt-1 mb-4">
            {result.failReason === 'dangerLine'
              ? `Bubbles reached the danger line on Level ${result.level}!`
              : `Out of shots on Level ${result.level}! Keep popping!`}
          </p>

          <div className="game-panel-inner rounded-2xl p-3.5 mb-4 space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-sky-200/80">Score</span>
              <span className="font-display text-lg font-bold text-white tabular-nums">
                {result.score.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-sky-200/75">Best Score</span>
              <span className="font-bold text-amber-200 tabular-nums">
                {result.bestScore.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Optional Rewarded Continue (+5 Extra Shots) */}
          <button
            type="button"
            onClick={onWatchAdExtraShots}
            className="game-btn-gold w-full h-12 rounded-2xl font-display text-sm font-bold text-[#2B1600] flex items-center justify-center gap-2 mb-3 cursor-pointer"
          >
            <Film className="w-4 h-4" />
            <span>WATCH AD · GET 5 EXTRA SHOTS</span>
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onRetryLevel}
            className="game-btn-primary w-full h-13 rounded-2xl font-display text-xl font-bold text-white flex items-center justify-center gap-2 mb-2.5 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>RETRY</span>
          </button>

          <button
            type="button"
            onClick={onConfirmHome}
            className="game-btn-secondary w-full h-11 rounded-2xl font-display text-sm font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>
        </div>
      )}

      {/* SETTINGS POPUP */}
      {popup === 'settings' && (
        <div
          className="game-panel relative w-full max-w-[360px] max-h-[88dvh] overflow-y-auto no-scrollbar rounded-[28px] p-5"
          data-testid="settings-modal"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-bold text-white hud-text-stroke">
              SETTINGS
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Settings"
              className="game-btn-secondary w-10 h-10 rounded-xl flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Audio Section */}
          <div className="game-panel-inner rounded-2xl p-3.5 space-y-3.5 mb-3.5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-2 text-sm font-bold text-white">
                  <Music className="w-4 h-4 text-sky-300" />
                  Background Music
                </span>
                <ToggleSwitch
                  checked={audioSettings.musicEnabled}
                  onChange={onToggleMusic}
                  label="Background Music"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-semibold text-sky-200/75 w-14">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!audioSettings.musicEnabled}
                  value={Math.round(audioSettings.musicVolume * 100)}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                  aria-label="Music volume slider"
                  className="game-slider flex-1 disabled:opacity-40"
                />
                <span className="text-xs font-bold text-sky-200 tabular-nums w-9 text-right">
                  {Math.round(audioSettings.musicVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Single Soft Relaxing CC0 Soundtrack */}
            <div className="pt-2.5 border-t border-white/10">
              <div className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-300/30 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-white truncate">
                    ♪ {MAIN_MUSIC_TRACK.title}
                  </span>
                  <span className="block text-[10px] text-sky-200/80 truncate">
                    {MAIN_MUSIC_TRACK.artist} · {MAIN_MUSIC_TRACK.license}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-200 shrink-0">
                  {audioSettings.musicEnabled ? 'Looping' : 'Muted'}
                </span>
              </div>
            </div>

            {/* Sound Effects */}
            <div className="pt-2.5 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-2 text-sm font-bold text-white">
                  <Volume2 className="w-4 h-4 text-emerald-300" />
                  Sound Effects
                </span>
                <ToggleSwitch
                  checked={audioSettings.sfxEnabled}
                  onChange={onToggleSfx}
                  label="Sound Effects"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-semibold text-sky-200/75 w-14">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!audioSettings.sfxEnabled}
                  value={Math.round(audioSettings.sfxVolume * 100)}
                  onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                  aria-label="Sound effects volume slider"
                  className="game-slider flex-1 disabled:opacity-40"
                />
                <span className="text-xs font-bold text-sky-200 tabular-nums w-9 text-right">
                  {Math.round(audioSettings.sfxVolume * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Gameplay Accessibility Settings */}
          <div className="game-panel-inner rounded-2xl p-3.5 space-y-3 mb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-sm font-bold text-white">
                  Bubble Symbols
                </span>
                <span className="block text-[11px] text-sky-200/70">
                  Colorblind-friendly inner icons
                </span>
              </div>
              <ToggleSwitch
                checked={gameSettings.colorblindSymbols}
                onChange={(v) => onUpdateGameSettings({ colorblindSymbols: v })}
                label="Colorblind bubble symbols"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <span className="text-sm font-bold text-white">Vibration</span>
              <ToggleSwitch
                checked={gameSettings.vibrationEnabled}
                onChange={(v) => onUpdateGameSettings({ vibrationEnabled: v })}
                label="Vibration"
              />
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-sky-200/70 flex items-center justify-between gap-2">
              <span>Unity Ads Mode</span>
              <span className="font-semibold text-amber-300">
                {UNITY_ADS_CONFIG.testMode
                  ? `Test Ads (ID ${UNITY_ADS_CONFIG.productionGameId} standby)`
                  : `Live (${UNITY_ADS_CONFIG.productionGameId})`}
              </span>
            </div>
          </div>

          {/* Safe 2-step Reset */}
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full h-10 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-rose-500/25"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Saved Progress</span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-rose-950/70 border border-rose-400/40 text-center">
              <p className="text-xs font-semibold text-rose-100 mb-2">
                Reset all levels, coins, and unlocked skins?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="game-btn-secondary h-9 rounded-xl text-xs font-bold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="game-btn-coral h-9 rounded-xl text-xs font-bold text-white cursor-pointer"
                >
                  Yes, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* DAILY REWARD POPUP */}
      {popup === 'daily' && (
        <div
          className="game-panel relative w-full max-w-[360px] rounded-[28px] p-5 text-center"
          data-testid="daily-modal"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-2xl font-bold text-amber-300 hud-text-stroke">
              DAILY REWARD
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Daily Reward"
              className="game-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 mb-4">
            {DAILY_REWARDS.map((item, idx) => {
              const streakIdx = progress.dailyStreak % 7;
              const claimable = canClaimDailyReward(progress);
              const isClaimed = idx < streakIdx || (!claimable && idx === streakIdx - 1);
              const isCurrent = claimable && idx === streakIdx;

              return (
                <div
                  key={item.day}
                  className={`rounded-2xl p-2 flex flex-col items-center justify-center text-center ${
                    item.day === 7 ? 'col-span-2' : ''
                  } ${
                    isCurrent
                      ? 'bg-amber-400/25 border-2 border-amber-300'
                      : isClaimed
                        ? 'bg-emerald-500/20 border border-emerald-400/35 opacity-80'
                        : 'game-panel-inner border border-sky-400/15'
                  }`}
                >
                  <span className="text-[10px] font-bold text-sky-200/80">
                    Day {item.day}
                  </span>
                  <div className="my-1 flex items-center justify-center gap-1">
                    <CoinIcon className="w-5 h-5" />
                    {item.booster && (
                      <BoosterIcon type={item.booster.type} className="w-5 h-5" />
                    )}
                  </div>
                  <span className="font-display text-xs font-bold text-amber-200 tabular-nums">
                    +{item.coins}
                  </span>
                </div>
              );
            })}
          </div>

          {canClaimDailyReward(progress) ? (
            <button
              type="button"
              onClick={onClaimDaily}
              className="game-btn-gold w-full h-13 rounded-2xl font-display text-lg font-bold text-[#2B1600] cursor-pointer"
            >
              CLAIM REWARD
            </button>
          ) : (
            <div className="game-panel-inner rounded-2xl py-3 px-4">
              <span className="block font-display text-sm font-bold text-emerald-300">
                CLAIMED FOR TODAY
              </span>
              <span className="block text-xs text-sky-200/75 mt-0.5 tabular-nums">
                Next reward in {countdown}
              </span>
            </div>
          )}
        </div>
      )}

      {/* PROFILE SUMMARY POPUP */}
      {popup === 'profile' && (
        <div className="game-panel relative w-full max-w-[330px] rounded-[28px] p-5 text-center">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-2xl font-bold text-white hud-text-stroke">
              PLAYER STATS
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Profile"
              className="game-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-left">
            <div className="game-panel-inner rounded-2xl p-3">
              <span className="block text-[11px] text-sky-300/80">Highest Level</span>
              <span className="font-display text-xl font-bold text-white tabular-nums">
                {progress.highestUnlockedLevel}
              </span>
            </div>
            <div className="game-panel-inner rounded-2xl p-3">
              <span className="block text-[11px] text-sky-300/80">Bubbles Popped</span>
              <span className="font-display text-xl font-bold text-cyan-300 tabular-nums">
                {progress.totalPopped.toLocaleString()}
              </span>
            </div>
            <div className="game-panel-inner rounded-2xl p-3">
              <span className="block text-[11px] text-sky-300/80">Best Shot Combo</span>
              <span className="font-display text-xl font-bold text-amber-300 tabular-nums">
                {progress.bestCombo}
              </span>
            </div>
            <div className="game-panel-inner rounded-2xl p-3">
              <span className="block text-[11px] text-sky-300/80">Levels Cleared</span>
              <span className="font-display text-xl font-bold text-emerald-300 tabular-nums">
                {progress.totalLevelsWon}
              </span>
            </div>
          </div>
        </div>
      )}


      {/* AD UNAVAILABLE NOTICE */}
      {popup === 'adUnavailable' && (
        <div className="game-panel w-full max-w-[310px] rounded-[28px] p-5 text-center">
          <h2 className="font-display text-xl font-bold text-white mb-2">
            Ad Unavailable
          </h2>
          <p className="text-sm text-sky-200/80 mb-4">
            No rewarded video is ready right now. You can keep playing normally!
          </p>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-primary w-full h-11 rounded-2xl font-display text-base font-bold text-white cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}
