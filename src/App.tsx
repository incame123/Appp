import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdOverlayState,
  UNITY_ADS_CONFIG,
  unityAdsManager,
} from './ads/UnityAdsManager';
import { audioManager } from './audio/AudioManager';
import { AchievementsScreen } from './components/AchievementsScreen';
import { BubbleCanvasHandle } from './components/BubbleCanvas';
import { FantasyBackdrop } from './components/FantasyBackdrop';
import { GameModals } from './components/GameModals';
import { GameplayScreen } from './components/GameplayScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { ShopScreen } from './components/ShopScreen';
import { SplashScreen } from './components/SplashScreen';
import { UnityTestAdOverlay } from './components/UnityTestAdOverlay';
import { DAILY_REWARDS, GAME_THEMES } from './game/catalog';
import {
  canClaimDailyReward,
  getTodayDateString,
  loadGameSettings,
  loadProgress,
  resetProgress,
  saveGameSettings,
  saveProgress,
} from './game/storage';
import {
  ActivePopup,
  AudioSettings,
  BoosterType,
  BubbleSkinId,
  CannonSkinId,
  GameSettings,
  LevelResultSnapshot,
  PlayerProgress,
  ScreenId,
  ThemeId,
} from './game/types';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [gameSettings, setGameSettings] = useState<GameSettings>(() =>
    loadGameSettings(),
  );
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    audioManager.getSettings(),
  );

  const [screen, setScreen] = useState<ScreenId>(() =>
    autostart ? 'gameplay' : 'splash',
  );
  const [activeLevel, setActiveLevel] = useState<number>(() =>
    Math.max(1, loadProgress().highestUnlockedLevel),
  );
  const [popup, setPopup] = useState<ActivePopup>(null);
  const [result, setResult] = useState<LevelResultSnapshot | null>(null);
  const [adOverlay, setAdOverlay] = useState<AdOverlayState>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const canvasControlRef = useRef<BubbleCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  // Initialize Unity Ads in Test Mode (Game ID 6240405 stored on standby)
  useEffect(() => {
    unityAdsManager.initialize();
  }, []);

  // Subscribe to centralized AudioManager settings
  useEffect(() => {
    return audioManager.subscribe(setAudioSettings);
  }, []);

  // Unlock browser audio on first pointer or keyboard gesture and begin seamless CC0 music
  useEffect(() => {
    const unlock = () => {
      audioManager.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Persist progress changes
  const updateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    [],
  );

  // Mirror game state to document.body.dataset.state & duck music on modals/ads
  useEffect(() => {
    let bodyState: 'title' | 'playing' | 'paused' | 'gameover' = 'title';
    if (screen === 'gameplay') {
      if (popup === 'complete' || popup === 'failed') {
        bodyState = 'gameover';
      } else if (popup !== null || adOverlay !== null) {
        bodyState = 'paused';
      } else {
        bodyState = 'playing';
      }
    }
    document.body.dataset.state = bodyState;
    audioManager.setDucking(
      bodyState === 'paused' || bodyState === 'gameover' || adOverlay !== null,
    );
  }, [screen, popup, adOverlay]);

  const startLevel = useCallback((levelNum: number) => {
    audioManager.unlock();
    audioManager.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setResult(null);
    setPopup(null);
    setActiveLevel(levelNum);
    setScreen('gameplay');
  }, []);

  // Global keyboard shortcuts (Title Enter/Space start, Gameplay Esc/P pause, Modal Esc close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (adOverlay !== null) return;

      if (screen === 'home' && popup === null) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startLevel(progress.highestUnlockedLevel);
        }
        return;
      }

      if (e.code === 'Escape') {
        if (
          popup === 'pause' ||
          popup === 'confirmRestart' ||
          popup === 'confirmHome' ||
          popup === 'settings' ||
          popup === 'daily' ||
          popup === 'profile' ||
          popup === 'adUnavailable'
        ) {
          e.preventDefault();
          audioManager.playMenu(false);
          setPopup(null);
        } else if (screen === 'gameplay' && popup === null) {
          e.preventDefault();
          audioManager.playMenu(true);
          setPopup('pause');
        } else if (
          screen !== 'home' &&
          screen !== 'splash' &&
          screen !== 'gameplay'
        ) {
          e.preventDefault();
          audioManager.playClick();
          setScreen('home');
        }
        return;
      }

      if (e.code === 'KeyP' && screen === 'gameplay') {
        if (popup === null) {
          e.preventDefault();
          audioManager.playMenu(true);
          setPopup('pause');
        } else if (popup === 'pause') {
          e.preventDefault();
          audioManager.playMenu(false);
          setPopup(null);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, popup, adOverlay, progress.highestUnlockedLevel, startLevel]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // ==================== GAMEPLAY CALLBACKS ====================

  const handleStatsIncrement = useCallback(
    (delta: {
      popped: number;
      combo: number;
      shotFired: boolean;
      bonusCoins?: number;
    }) => {
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + (delta.bonusCoins ?? 0),
        totalPopped: prev.totalPopped + delta.popped,
        bestCombo: Math.max(prev.bestCombo, delta.combo),
        totalShotsFired: prev.totalShotsFired + (delta.shotFired ? 1 : 0),
      }));
    },
    [updateProgress],
  );

  const handleLevelComplete = useCallback(
    (snapshot: LevelResultSnapshot) => {
      setResult(snapshot);
      setPopup('complete');
      updateProgress((prev) => {
        const prevStars = prev.levelStars[snapshot.level] ?? 0;
        const prevBest = prev.levelBestScores[snapshot.level] ?? 0;
        return {
          ...prev,
          highestUnlockedLevel: Math.max(
            prev.highestUnlockedLevel,
            snapshot.level + 1,
          ),
          coins: prev.coins + snapshot.coinsEarned,
          totalLevelsWon: prev.totalLevelsWon + 1,
          perfectLevels: prev.perfectLevels + (snapshot.stars === 3 ? 1 : 0),
          levelStars: {
            ...prev.levelStars,
            [snapshot.level]: Math.max(prevStars, snapshot.stars),
          },
          levelBestScores: {
            ...prev.levelBestScores,
            [snapshot.level]: Math.max(prevBest, snapshot.score),
          },
          levelsCompletedSinceInterstitial:
            (prev.levelsCompletedSinceInterstitial + 1) %
            UNITY_ADS_CONFIG.interstitialEveryNLevels,
        };
      });
    },
    [updateProgress],
  );

  const handleLevelFailed = useCallback((snapshot: LevelResultSnapshot) => {
    setResult(snapshot);
    setPopup('failed');
  }, []);

  const handleConsumeBooster = useCallback(
    (type: BoosterType): boolean => {
      if ((progress.boosters[type] ?? 0) <= 0) return false;
      updateProgress((prev) => ({
        ...prev,
        boosters: {
          ...prev.boosters,
          [type]: Math.max(0, (prev.boosters[type] ?? 0) - 1),
        },
      }));
      return true;
    },
    [progress.boosters, updateProgress],
  );

  // ==================== UNITY ADS TEST MODE FLOWS ====================

  const handleWatchAdDoubleCoins = useCallback(() => {
    if (!result || result.doubledCoins) return;
    audioManager.playClick();
    const bonus = result.coinsEarned;

    setAdOverlay({
      kind: 'rewarded',
      placementId: UNITY_ADS_CONFIG.placements.rewarded,
      rewardLabel: `Double Coins Reward (+${bonus} Coins)`,
      secondsLeft: 3,
      totalSeconds: 3,
      onRewardGranted: () => {
        updateProgress((prev) => ({
          ...prev,
          coins: prev.coins + bonus,
        }));
        setResult((prev) =>
          prev
            ? { ...prev, coinsEarned: prev.coinsEarned * 2, doubledCoins: true }
            : null,
        );
        audioManager.playReward();
        showToast(`Reward granted! +${bonus} bonus coins`);
      },
      onAborted: () => {
        showToast('Ad closed early — reward not granted');
      },
    });
  }, [result, updateProgress, showToast]);

  const handleWatchAdExtraShots = useCallback(() => {
    audioManager.playClick();
    setAdOverlay({
      kind: 'rewarded',
      placementId: UNITY_ADS_CONFIG.placements.rewarded,
      rewardLabel: '+5 Extra Shots Continue',
      secondsLeft: 3,
      totalSeconds: 3,
      onRewardGranted: () => {
        setPopup(null);
        setResult(null);
        canvasControlRef.current?.grantExtraShots(5);
        showToast('+5 Extra Shots granted!');
      },
      onAborted: () => {
        showToast('Ad closed early — reward not granted');
      },
    });
  }, [showToast]);

  const handleNextLevel = useCallback(() => {
    const nextLvl = activeLevel + 1;
    if (unityAdsManager.shouldShowInterstitial(progress.totalLevelsWon)) {
      audioManager.playClick();
      setPopup(null);
      setAdOverlay({
        kind: 'interstitial',
        placementId: UNITY_ADS_CONFIG.placements.interstitial,
        secondsLeft: 2,
        onComplete: () => {
          startLevel(nextLvl);
        },
      });
    } else {
      startLevel(nextLvl);
    }
  }, [activeLevel, progress.totalLevelsWon, startLevel]);

  // ==================== DAILY REWARD, SHOP & ACHIEVEMENTS ====================

  const handleClaimDaily = useCallback(() => {
    if (!canClaimDailyReward(progress)) return;
    const rewardIndex = progress.dailyStreak % DAILY_REWARDS.length;
    const reward = DAILY_REWARDS[rewardIndex];
    const today = getTodayDateString();

    updateProgress((prev) => {
      const nextBoosters = { ...prev.boosters };
      if (reward.booster) {
        nextBoosters[reward.booster.type] =
          (nextBoosters[reward.booster.type] ?? 0) + reward.booster.amount;
      }
      return {
        ...prev,
        coins: prev.coins + reward.coins,
        boosters: nextBoosters,
        dailyStreak: prev.dailyStreak + 1,
        lastDailyClaimDate: today,
      };
    });

    audioManager.playReward();
    showToast(`Claimed Day ${reward.day}: +${reward.coins} coins!`);
  }, [progress, updateProgress, showToast]);

  const handleBuyOrEquipBubble = useCallback(
    (id: BubbleSkinId, price: number) => {
      const owned = progress.ownedBubbleSkins.includes(id);
      if (owned) {
        audioManager.playClick();
        updateProgress((prev) => ({ ...prev, equippedBubbleSkin: id }));
        showToast('Bubble skin equipped!');
        return;
      }
      if (progress.coins < price) return;
      audioManager.playReward();
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins - price,
        ownedBubbleSkins: [...prev.ownedBubbleSkins, id],
        equippedBubbleSkin: id,
      }));
      showToast('New bubble skin unlocked & equipped!');
    },
    [progress.ownedBubbleSkins, progress.coins, updateProgress, showToast],
  );

  const handleBuyOrEquipCannon = useCallback(
    (id: CannonSkinId, price: number) => {
      const owned = progress.ownedCannonSkins.includes(id);
      if (owned) {
        audioManager.playClick();
        updateProgress((prev) => ({ ...prev, equippedCannonSkin: id }));
        showToast('Launcher skin equipped!');
        return;
      }
      if (progress.coins < price) return;
      audioManager.playReward();
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins - price,
        ownedCannonSkins: [...prev.ownedCannonSkins, id],
        equippedCannonSkin: id,
      }));
      showToast('New launcher skin unlocked & equipped!');
    },
    [progress.ownedCannonSkins, progress.coins, updateProgress, showToast],
  );

  const handleBuyOrEquipTheme = useCallback(
    (id: ThemeId, price: number) => {
      const owned = progress.ownedThemes.includes(id);
      if (owned) {
        audioManager.playClick();
        updateProgress((prev) => ({ ...prev, equippedTheme: id }));
        showToast('Theme activated!');
        return;
      }
      if (progress.coins < price) return;
      audioManager.playReward();
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins - price,
        ownedThemes: [...prev.ownedThemes, id],
        equippedTheme: id,
      }));
      showToast('New background theme unlocked!');
    },
    [progress.ownedThemes, progress.coins, updateProgress, showToast],
  );

  const handleBuyBooster = useCallback(
    (type: BoosterType, price: number) => {
      if (progress.coins < price) return;
      audioManager.playReward();
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins - price,
        boosters: {
          ...prev.boosters,
          [type]: (prev.boosters[type] ?? 0) + 1,
        },
      }));
      showToast('Booster added to inventory!');
    },
    [progress.coins, updateProgress, showToast],
  );

  const handleClaimAchievement = useCallback(
    (id: string, reward: number) => {
      if (progress.claimedAchievements.includes(id)) return;
      audioManager.playReward();
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        claimedAchievements: [...prev.claimedAchievements, id],
      }));
      showToast(`Achievement reward: +${reward} coins!`);
    },
    [progress.claimedAchievements, updateProgress, showToast],
  );

  const handleUpdateGameSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      audioManager.playClick();
      setGameSettings((prev) => {
        const next = { ...prev, ...patch };
        saveGameSettings(next);
        return next;
      });
    },
    [],
  );

  const handleResetProgress = useCallback(() => {
    audioManager.playMenu(false);
    const fresh = resetProgress();
    setProgress(fresh);
    setActiveLevel(1);
    setPopup(null);
    setScreen('home');
    showToast('Progress has been reset.');
  }, [showToast]);

  const theme = GAME_THEMES[progress.equippedTheme] ?? GAME_THEMES.midnight;

  return (
    <div
      className="relative w-screen h-[100dvh] overflow-hidden flex items-center justify-center"
      style={{
        background: `radial-gradient(circle at 50% 20%, ${theme.bgMid} 0%, ${theme.bgTop} 48%, ${theme.bgBottom} 100%)`,
      }}
    >
      {/* Open Portrait Stage: Edge-to-Edge Fullscreen on Mobile, Clean Frameless Stage on Desktop */}
      <main className="relative z-10 w-full h-full sm:max-w-[440px] sm:h-[min(860px,98dvh)] sm:rounded-[28px] overflow-hidden flex flex-col sm:shadow-[0_24px_80px_rgba(2,6,23,0.85)]">
        {/* Continuous Full-Bleed Fantasy Sky, Clouds, Castle & Foliage */}
        <FantasyBackdrop themeId={progress.equippedTheme} />

        {/* Screen Content Layer */}
        <div className="relative z-10 w-full h-full flex flex-col">
          {screen === 'splash' && (
            <SplashScreen
              onComplete={() => {
                setScreen('home');
              }}
            />
          )}

          {screen === 'home' && (
            <HomeScreen
              progress={progress}
              audioSettings={audioSettings}
              bannerDismissed={bannerDismissed}
              onDismissBanner={() => {
                audioManager.playClick();
                setBannerDismissed(true);
              }}
              onPlay={() => startLevel(progress.highestUnlockedLevel)}
              onOpenLevels={() => {
                audioManager.playClick();
                setScreen('levels');
              }}
              onOpenDaily={() => {
                audioManager.playMenu(true);
                setPopup('daily');
              }}
              onOpenShop={() => {
                audioManager.playClick();
                setScreen('shop');
              }}
              onOpenAchievements={() => {
                audioManager.playClick();
                setScreen('achievements');
              }}
              onOpenSettings={() => {
                audioManager.playMenu(true);
                setPopup('settings');
              }}
              onOpenProfile={() => {
                audioManager.playMenu(true);
                setPopup('profile');
              }}
              onToggleQuickMute={() => audioManager.toggleQuickMute()}
            />
          )}

          {screen === 'levels' && (
            <LevelSelectScreen
              progress={progress}
              onSelectLevel={(lvl) => startLevel(lvl)}
              onBack={() => {
                audioManager.playClick();
                setScreen('home');
              }}
            />
          )}

          {screen === 'shop' && (
            <ShopScreen
              progress={progress}
              onBuyOrEquipBubble={handleBuyOrEquipBubble}
              onBuyOrEquipCannon={handleBuyOrEquipCannon}
              onBuyOrEquipTheme={handleBuyOrEquipTheme}
              onBuyBooster={handleBuyBooster}
              onBack={() => {
                audioManager.playClick();
                setScreen('home');
              }}
            />
          )}

          {screen === 'achievements' && (
            <AchievementsScreen
              progress={progress}
              onClaimAchievement={handleClaimAchievement}
              onBack={() => {
                audioManager.playClick();
                setScreen('home');
              }}
            />
          )}

          {screen === 'gameplay' && (
            <GameplayScreen
              levelNumber={activeLevel}
              progress={progress}
              audioSettings={audioSettings}
              gameSettings={gameSettings}
              paused={popup !== null || adOverlay !== null}
              onPause={() => {
                audioManager.playMenu(true);
                setPopup('pause');
              }}
              onOpenSettings={() => {
                audioManager.playMenu(true);
                setPopup('settings');
              }}
              onToggleQuickMute={() => audioManager.toggleQuickMute()}
              onConsumeBooster={handleConsumeBooster}
              onLevelComplete={handleLevelComplete}
              onLevelFailed={handleLevelFailed}
              onStatsIncrement={handleStatsIncrement}
              controlRef={canvasControlRef}
            />
          )}
        </div>

        {/* Lightweight Non-Blocking Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-2xl bg-[#09153D]/95 border border-cyan-300/50 text-xs font-bold text-cyan-100 shadow-xl whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </main>

      {/* Centralized Layered Modals */}
      <GameModals
        popup={popup}
        progress={progress}
        audioSettings={audioSettings}
        gameSettings={gameSettings}
        result={result}
        onClose={() => {
          audioManager.playMenu(false);
          setPopup(null);
        }}
        onResume={() => {
          audioManager.playMenu(false);
          setPopup(null);
        }}
        onRequestRestart={() => {
          audioManager.playClick();
          setPopup('confirmRestart');
        }}
        onConfirmRestart={() => {
          audioManager.playClick();
          setPopup(null);
          setResult(null);
          canvasControlRef.current?.restartLevel();
        }}
        onRequestHome={() => {
          audioManager.playClick();
          setPopup('confirmHome');
        }}
        onConfirmHome={() => {
          audioManager.playClick();
          setPopup(null);
          setResult(null);
          setScreen('home');
        }}
        onNextLevel={handleNextLevel}
        onRetryLevel={() => {
          audioManager.playClick();
          setPopup(null);
          setResult(null);
          canvasControlRef.current?.restartLevel();
        }}
        onWatchAdDoubleCoins={handleWatchAdDoubleCoins}
        onWatchAdExtraShots={handleWatchAdExtraShots}
        onClaimDaily={handleClaimDaily}
        onToggleMusic={(enabled) => audioManager.setMusicEnabled(enabled)}
        onToggleSfx={(enabled) => audioManager.setSfxEnabled(enabled)}
        onChangeMusicVolume={(vol) => audioManager.setMusicVolume(vol)}
        onChangeSfxVolume={(vol) => audioManager.setSfxVolume(vol)}
        onUpdateGameSettings={handleUpdateGameSettings}
        onResetProgress={handleResetProgress}
      />

      {/* Unity Ads Test Mode Overlay (Rewarded & Interstitial) */}
      <UnityTestAdOverlay
        ad={adOverlay}
        onCloseOverlay={() => setAdOverlay(null)}
      />
    </div>
  );
}
