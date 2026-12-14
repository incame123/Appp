import { MAIN_MUSIC_TRACK } from '../game/catalog';
import { loadAudioSettings, saveAudioSettings } from '../game/storage';
import { AudioSettings } from '../game/types';

type Listener = (settings: AudioSettings) => void;

class CentralizedAudioManager {
  private settings: AudioSettings;
  private ctx: AudioContext | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private isUnlocked = false;
  private isDucked = false;
  private fadeTimer: number | null = null;
  private listeners = new Set<Listener>();
  private lastPopTime = 0;

  constructor() {
    this.settings =
      typeof window !== 'undefined'
        ? loadAudioSettings()
        : {
            musicEnabled: true,
            sfxEnabled: true,
            musicVolume: 0.45,
            sfxVolume: 0.78,
          };
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSettings();
    for (const l of this.listeners) {
      l(snap);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    this.isUnlocked = true;
    this.ensureContext();
    if (this.settings.musicEnabled) {
      this.ensureMusicPlaying();
    }
  }

  private resolveMainTrackUrl(): string {
    if (typeof document !== 'undefined') {
      const probe = document.createElement('audio');
      if (probe.canPlayType('audio/ogg; codecs="vorbis"') !== '') {
        return MAIN_MUSIC_TRACK.oggUrl;
      }
    }
    return MAIN_MUSIC_TRACK.mp3Url;
  }

  private targetMusicVolume(): number {
    if (!this.settings.musicEnabled) return 0;
    const base = Math.max(0, Math.min(1, this.settings.musicVolume));
    return this.isDucked ? base * 0.25 : base;
  }

  private fadeMusicTo(target: number, durationMs = 260, pauseAtZero = false): void {
    if (!this.musicEl) return;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    const el = this.musicEl;
    const startVol = el.volume;
    const diff = target - startVol;
    if (Math.abs(diff) < 0.01) {
      el.volume = Math.max(0, Math.min(1, target));
      if (pauseAtZero && target <= 0.005) el.pause();
      return;
    }

    const steps = 12;
    const stepMs = Math.max(15, Math.floor(durationMs / steps));
    let i = 0;

    this.fadeTimer = window.setInterval(() => {
      i += 1;
      el.volume = Math.max(0, Math.min(1, startVol + diff * (i / steps)));
      if (i >= steps) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        el.volume = Math.max(0, Math.min(1, target));
        if (pauseAtZero && target <= 0.005) el.pause();
      }
    }, stepMs);
  }

  public ensureMusicPlaying(): void {
    if (typeof window === 'undefined' || !this.settings.musicEnabled) return;

    if (!this.musicEl) {
      this.musicEl = new Audio(this.resolveMainTrackUrl());
      this.musicEl.loop = true;
      this.musicEl.preload = 'auto';
      this.musicEl.volume = 0;
    }

    if (this.musicEl.paused) {
      this.musicEl.volume = 0;
      const playPromise = this.musicEl.play();
      if (playPromise) {
        playPromise
          .then(() => {
            this.fadeMusicTo(this.targetMusicVolume(), 400, false);
          })
          .catch(() => {});
      }
    } else {
      this.fadeMusicTo(this.targetMusicVolume(), 240, false);
    }
  }

  public setDucking(ducked: boolean): void {
    this.isDucked = ducked;
    if (this.musicEl && !this.musicEl.paused) {
      this.fadeMusicTo(this.targetMusicVolume(), 220, false);
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.settings = { ...this.settings, musicEnabled: enabled };
    saveAudioSettings(this.settings);
    this.emit();

    if (enabled) {
      if (this.isUnlocked) this.ensureMusicPlaying();
    } else if (this.musicEl) {
      this.fadeMusicTo(0, 220, true);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.settings = { ...this.settings, sfxEnabled: enabled };
    saveAudioSettings(this.settings);
    this.emit();
    if (enabled) this.playClick();
  }

  public setMusicVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.settings = { ...this.settings, musicVolume: clamped };
    saveAudioSettings(this.settings);
    this.emit();
    if (this.musicEl && this.settings.musicEnabled && !this.musicEl.paused) {
      this.musicEl.volume = this.targetMusicVolume();
    }
  }

  public setSfxVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.settings = { ...this.settings, sfxVolume: clamped };
    saveAudioSettings(this.settings);
    this.emit();
  }

  public toggleQuickMute(): void {
    const anyOn = this.settings.musicEnabled || this.settings.sfxEnabled;
    if (anyOn) {
      this.settings = { ...this.settings, musicEnabled: false, sfxEnabled: false };
      saveAudioSettings(this.settings);
      this.emit();
      if (this.musicEl) this.fadeMusicTo(0, 160, true);
    } else {
      this.settings = { ...this.settings, musicEnabled: true, sfxEnabled: true };
      saveAudioSettings(this.settings);
      this.emit();
      this.unlock();
      this.playClick();
    }
  }

  // ==================== PROCEDURAL WEB AUDIO SFX ====================

  private getSfxGain(): number {
    if (!this.settings.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.sfxVolume));
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volumeMul = 0.25,
    delaySec = 0,
  ): void {
    const vol = this.getSfxGain() * volumeMul;
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + duration,
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playShoot(): void {
    const j = 0.94 + Math.random() * 0.12;
    this.playTone(230 * j, 590 * j, 0.11, 'sine', 0.24);
    this.playTone(340 * j, 780 * j, 0.08, 'triangle', 0.12, 0.014);
  }

  public playBounce(): void {
    const j = 0.95 + Math.random() * 0.1;
    this.playTone(470 * j, 650 * j, 0.075, 'sine', 0.18);
  }

  public playSnap(): void {
    this.playTone(260, 180, 0.065, 'sine', 0.17);
  }

  public playPop(pitchStep = 0): void {
    const nowMs = performance.now();
    if (nowMs - this.lastPopTime < 22) return;
    this.lastPopTime = nowMs;
    const scale = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2.0];
    const mult = scale[Math.min(scale.length - 1, Math.max(0, pitchStep))];
    this.playTone(380 * mult, 880 * mult, 0.095, 'sine', 0.26);
    this.playTone(540 * mult, 1140 * mult, 0.06, 'triangle', 0.12, 0.01);
  }

  public playComboPop(count: number): void {
    const pops = Math.min(count, 8);
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    for (let i = 0; i < pops; i++) {
      const base = pentatonic[i % pentatonic.length];
      const delay = i * 0.045;
      this.playTone(base * 0.85, base * 1.35, 0.11, 'sine', 0.24, delay);
      this.playTone(base * 1.5, base * 2.0, 0.06, 'triangle', 0.09, delay + 0.01);
    }
  }

  public playDrop(count: number): void {
    const drops = Math.min(count, 6);
    for (let i = 0; i < drops; i++) {
      const f = 660 + i * 90;
      this.playTone(f, f * 0.72, 0.11, 'sine', 0.16, 0.08 + i * 0.055);
    }
  }

  /** Smooth sliding whoosh when initial or new bubble rows descend */
  public playRowDescend(): void {
    this.playTone(320, 150, 0.22, 'sine', 0.2);
    this.playTone(210, 110, 0.18, 'triangle', 0.12, 0.05);
  }

  /** Tactile booster activation chime */
  public playBooster(): void {
    this.playTone(523.25, 783.99, 0.12, 'triangle', 0.22, 0);
    this.playTone(783.99, 1046.5, 0.18, 'sine', 0.22, 0.06);
  }

  /** Soft crystal crack when frozen bubble thaws */
  public playIceCrack(): void {
    this.playTone(1240, 820, 0.08, 'triangle', 0.18, 0);
    this.playTone(1580, 960, 0.07, 'sine', 0.14, 0.03);
  }

  /** Soft descending tick when dragging shot into cancel zone */
  public playCancel(): void {
    this.playTone(360, 220, 0.08, 'sine', 0.14);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      const d = idx * 0.085;
      this.playTone(n, n * 1.01, idx === notes.length - 1 ? 0.45 : 0.18, 'triangle', 0.24, d);
      this.playTone(n * 0.5, n * 0.5, 0.2, 'sine', 0.12, d);
    });
  }

  public playGameOver(): void {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.24, 'sine', 0.2, idx * 0.13);
    });
  }

  public playClick(): void {
    this.playTone(540, 720, 0.055, 'sine', 0.16);
  }

  public playMenu(opening = true): void {
    if (opening) {
      this.playTone(360, 560, 0.085, 'sine', 0.15);
    } else {
      this.playTone(500, 310, 0.08, 'sine', 0.14);
    }
  }

  public playSwap(): void {
    this.playTone(340, 580, 0.085, 'triangle', 0.18);
  }

  public playReward(): void {
    this.playTone(880, 1174.66, 0.12, 'sine', 0.2, 0);
    this.playTone(1174.66, 1567.98, 0.2, 'triangle', 0.2, 0.08);
  }

  public vibrate(pattern: number | number[], enabled: boolean): void {
    if (!enabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported devices
      }
    }
  }
}

export const audioManager = new CentralizedAudioManager();
