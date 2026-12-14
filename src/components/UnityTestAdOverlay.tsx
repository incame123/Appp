import React, { useEffect, useState } from 'react';
import { Film, ShieldCheck, X } from 'lucide-react';
import { AdOverlayState, UNITY_ADS_CONFIG } from '../ads/UnityAdsManager';

interface UnityTestBannerProps {
  visible: boolean;
  onDismiss?: () => void;
}

/**
 * Non-intrusive reserved Unity Test Banner for Home Screen & Level Selection ONLY.
 * Never rendered during active gameplay.
 */
export function UnityTestBanner({ visible, onDismiss }: UnityTestBannerProps) {
  if (!visible) return null;

  return (
    <div
      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#07143D]/85 border border-sky-400/25 text-[11px] text-sky-100/85"
      data-testid="unity-test-banner"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold text-[10px] shrink-0">
          TEST AD
        </span>
        <span className="truncate">
          Unity Ads · {UNITY_ADS_CONFIG.placements.banner}
        </span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide test banner"
          className="text-sky-300/80 hover:text-white font-bold px-1.5 py-0.5 rounded cursor-pointer shrink-0"
        >
          ×
        </button>
      )}
    </div>
  );
}

interface UnityTestAdOverlayProps {
  ad: AdOverlayState;
  onCloseOverlay: () => void;
}

/**
 * Unity Ads Test Mode Overlay for Rewarded Video & Interstitial placements.
 * Enforces real Rewarded completion: closing early cancels the reward cleanly.
 */
export function UnityTestAdOverlay({ ad, onCloseOverlay }: UnityTestAdOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!ad) return;
    setSecondsLeft(ad.secondsLeft);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ad]);

  if (!ad) return null;

  const isCompleted = secondsLeft <= 0;

  const handleClose = () => {
    if (ad.kind === 'interstitial') {
      if (!isCompleted) return;
      ad.onComplete();
      onCloseOverlay();
      return;
    }

    if (isCompleted) {
      ad.onRewardGranted();
    } else {
      ad.onAborted();
    }
    onCloseOverlay();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#020617]/92"
      role="dialog"
      aria-modal="true"
      aria-label="Unity Test Ad"
      data-testid="unity-test-ad-overlay"
    >
      <div className="game-panel relative w-full max-w-[350px] rounded-[28px] p-5 text-center border border-sky-400/35">
        {/* Top Ad Controls */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
            <ShieldCheck className="w-4 h-4" />
            UNITY TEST MODE
          </span>

          {ad.kind === 'interstitial' ? (
            <button
              type="button"
              disabled={!isCompleted}
              onClick={handleClose}
              className="h-8 px-3 rounded-xl bg-sky-500/25 border border-sky-300/40 text-xs font-bold text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {isCompleted ? 'Skip / Close ×' : `Wait ${secondsLeft}s`}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              aria-label={isCompleted ? 'Claim Reward and Close Ad' : 'Close Ad Early'}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Visual Test Ad Stage */}
        <div className="game-panel-inner rounded-2xl p-6 mb-4 flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/25 border border-sky-300/40 flex items-center justify-center text-sky-300 mb-3">
            <Film className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {ad.kind === 'rewarded' ? 'Unity Test Rewarded Ad' : 'Unity Test Interstitial'}
          </h2>
          <p className="text-xs text-sky-200/80 mt-1">
            Placement: <span className="font-semibold text-cyan-200">{ad.placementId}</span>
          </p>
          {ad.kind === 'rewarded' && (
            <p className="mt-2 text-sm font-bold text-amber-300">{ad.rewardLabel}</p>
          )}
          <p className="mt-3 text-[11px] text-sky-300/70">
            Test Mode Active · Production Game ID ({UNITY_ADS_CONFIG.productionGameId}) standby
          </p>
        </div>

        {/* Completion Progress & Action */}
        {ad.kind === 'rewarded' ? (
          isCompleted ? (
            <button
              type="button"
              onClick={handleClose}
              className="game-btn-gold w-full h-12 rounded-2xl font-display text-base font-bold text-[#2B1600] cursor-pointer"
            >
              REWARD READY · CLAIM NOW
            </button>
          ) : (
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full bg-[#07102E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-[width] duration-700"
                  style={{
                    width: `${Math.round(((ad.totalSeconds - secondsLeft) / ad.totalSeconds) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-xs font-semibold text-sky-200/80 tabular-nums">
                Reward granted in {secondsLeft}s...
              </p>
            </div>
          )
        ) : (
          <button
            type="button"
            disabled={!isCompleted}
            onClick={handleClose}
            className="game-btn-primary w-full h-11 rounded-2xl font-display text-base font-bold text-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            {isCompleted ? 'Continue Game' : `Resuming in ${secondsLeft}s...`}
          </button>
        )}
      </div>
    </div>
  );
}
