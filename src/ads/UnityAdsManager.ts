/**
 * Centralized Unity Ads Manager (Android Game ID configured, Test Mode enabled by default).
 *
 * IMPORTANT:
 * - `PRODUCTION_GAME_ID` is stored cleanly (`6240405`), while `testMode` defaults to `true`
 *   so Test Ads are used first until you explicitly request switching to live production ads.
 * - Automatically bridges to a native Android/Godot Unity Ads JS interface (`window.UnityAdsBridge`)
 *   when packaged into an Android app, and runs Unity Test Mode simulation in web preview.
 */

export const UNITY_ADS_CONFIG = {
  /** Stored production Unity Ads Android Game ID — inactive while testMode === true */
  productionGameId: '6240405',
  /** Always start with Test Ads enabled per user instructions */
  testMode: true,
  placements: {
    banner: 'Banner_Android',
    interstitial: 'Interstitial_Android',
    rewarded: 'Rewarded_Android',
  },
  /** Interstitial frequency rule: show at natural transitions after every 3 successful level clears */
  interstitialEveryNLevels: 3,
} as const;

export type AdOverlayState =
  | null
  | {
      kind: 'interstitial';
      placementId: string;
      secondsLeft: number;
      onComplete: () => void;
    }
  | {
      kind: 'rewarded';
      placementId: string;
      rewardLabel: string;
      secondsLeft: number;
      totalSeconds: number;
      onRewardGranted: () => void;
      onAborted: () => void;
    };

interface NativeUnityAdsBridge {
  initialize?: (gameId: string, testMode: boolean) => void;
  showInterstitial?: (placementId: string) => void;
  showRewarded?: (placementId: string) => void;
}

declare global {
  interface Window {
    UnityAdsBridge?: NativeUnityAdsBridge;
  }
}

class UnityAdsService {
  private initialized = false;
  private lastInterstitialTime = 0;

  public getConfig() {
    return UNITY_ADS_CONFIG;
  }

  public isTestMode(): boolean {
    return UNITY_ADS_CONFIG.testMode;
  }

  public getActiveDisplayId(): string {
    return UNITY_ADS_CONFIG.testMode
      ? 'TEST_MODE'
      : UNITY_ADS_CONFIG.productionGameId;
  }

  public initialize(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // If running inside an Android WebView/Godot wrapper with Unity Ads SDK attached, initialize in Test Mode
    const bridge = window.UnityAdsBridge;
    if (bridge?.initialize) {
      const idToPass = UNITY_ADS_CONFIG.testMode
        ? '0000000'
        : UNITY_ADS_CONFIG.productionGameId;
      bridge.initialize(idToPass, UNITY_ADS_CONFIG.testMode);
    }
  }

  /**
   * Interstitial frequency gate: only trigger on every 3rd successful level clear,
   * with a minimum 45-second cooldown so quick button taps never spam ads.
   */
  public shouldShowInterstitial(completedWinsCount: number): boolean {
    if (completedWinsCount <= 0) return false;
    if (completedWinsCount % UNITY_ADS_CONFIG.interstitialEveryNLevels !== 0) {
      return false;
    }
    const now = Date.now();
    if (now - this.lastInterstitialTime < 45_000) {
      return false;
    }
    this.lastInterstitialTime = now;
    return true;
  }
}

export const unityAdsManager = new UnityAdsService();
