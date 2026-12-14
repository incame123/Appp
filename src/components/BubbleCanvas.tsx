import React, { useEffect, useRef } from 'react';
import { audioManager } from '../audio/AudioManager';
import { BUBBLE_COLORS, CANNON_SKINS } from '../game/catalog';
import {
  BOARD_TOP_Y,
  BUBBLE_RADIUS,
  CANNON_X,
  CANNON_Y,
  DANGER_LINE_Y,
  LEFT_RESERVE_POS,
  RESERVE_HIT_RADIUS,
  RIGHT_RESERVE_POS,
  ROW_HEIGHT,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  calculateLevelCoins,
  calculatePopScore,
  calculateStars,
  cellKey,
  clampAimAngle,
  computeAimTrajectory,
  consumeCenterBubble,
  cycleThreeQueue,
  evaluateBoardState,
  findFloatingBubbles,
  findMatchingCluster,
  findSnapCell,
  generateLevel,
  generatePeekRowColors,
  getHexNeighbors,
  gridToWorld,
  insertDescendingRow,
  isInCancelZone,
  isRowOdd,
  pickNextBubbleColor,
  swapLeftWithCenter,
  swapRightWithCenter,
  thawAdjacentFrozenBubbles,
} from '../game/engine';
import {
  AimTrajectory,
  BoosterType,
  BubbleColor,
  BubbleSkinId,
  CannonSkinId,
  GridBubble,
  LevelConfig,
  LevelResultSnapshot,
  SpecialBubbleType,
  ThreeBubbleQueue,
} from '../game/types';

export interface HudSnapshot {
  score: number;
  starThresholds: [number, number, number];
  shotsRemaining: number;
  maxShots: number;
  bubblesLeft: number;
  totalBubbles: number;
  queue: ThreeBubbleQueue;
  comboStreak: number;
  aimGuideShots: number;
  missesUntilDescent: number;
  missesPerDescent: number;
  isCancelling: boolean;
}

export interface BubbleCanvasHandle {
  swapLeft: () => void;
  swapRight: () => void;
  cycleQueue: () => void;
  activateBooster: (type: BoosterType) => boolean;
  grantExtraShots: (amount: number) => void;
  restartLevel: () => void;
}

interface BubbleCanvasProps {
  levelNumber: number;
  bestScoreForLevel: number;
  paused: boolean;
  bubbleSkin: BubbleSkinId;
  cannonSkin: CannonSkinId;
  colorblindSymbols: boolean;
  vibrationEnabled: boolean;
  onHudChange: (hud: HudSnapshot) => void;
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

interface ActiveProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
  special: SpecialBubbleType;
  trailTick: number;
}

interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
  special: SpecialBubbleType;
  rot: number;
  vrot: number;
}

interface PopRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
}

interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface SwapAnim {
  kind: 'left' | 'right' | 'cycle';
  fromLeft: BubbleColor;
  fromCenter: BubbleColor;
  fromRight: BubbleColor;
  progress: number; // 0 -> 1
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

const PARTICLE_POOL_SIZE = 160;
const PROJECTILE_SPEED = 980;
const SPRITE_SCALE = 2;
const SPRITE_PAD = 4;

const spriteCache = new Map<string, HTMLCanvasElement>();

function drawBubbleSymbol(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: BubbleColor,
) {
  const sym = BUBBLE_COLORS[color].symbol;
  c.save();
  c.translate(x, y + 1);
  c.fillStyle = 'rgba(255, 255, 255, 0.36)';
  c.strokeStyle = 'rgba(10, 18, 45, 0.32)';
  c.lineWidth = 1;
  const s = r * 0.36;

  c.beginPath();
  if (sym === 'diamond') {
    c.moveTo(0, -s);
    c.lineTo(s, 0);
    c.lineTo(0, s);
    c.lineTo(-s, 0);
    c.closePath();
  } else if (sym === 'droplet') {
    c.moveTo(0, -s);
    c.quadraticCurveTo(s * 1.1, s * 0.2, 0, s);
    c.quadraticCurveTo(-s * 1.1, s * 0.2, 0, -s);
    c.closePath();
  } else if (sym === 'star') {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? s : s * 0.45;
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  } else if (sym === 'clover') {
    c.arc(0, -s * 0.45, s * 0.45, 0, Math.PI * 2);
    c.arc(-s * 0.48, s * 0.32, s * 0.45, 0, Math.PI * 2);
    c.arc(s * 0.48, s * 0.32, s * 0.45, 0, Math.PI * 2);
  } else if (sym === 'crescent') {
    c.arc(0, 0, s * 0.9, 0.4, Math.PI * 2 - 0.4);
    c.arc(s * 0.38, 0, s * 0.68, Math.PI * 2 - 0.7, 0.7, true);
    c.closePath();
  } else {
    c.moveTo(0, -s);
    c.lineTo(s * 0.92, s * 0.78);
    c.lineTo(-s * 0.92, s * 0.78);
    c.closePath();
  }
  c.fill();
  c.stroke();
  c.restore();
}

function getBubbleSprite(
  color: BubbleColor,
  special: SpecialBubbleType,
  skin: BubbleSkinId,
  showSymbol: boolean,
): HTMLCanvasElement {
  const key =
    special === 'stone'
      ? 'stone'
      : `${color}-${special}-${skin}-${showSymbol ? 1 : 0}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const r = BUBBLE_RADIUS;
  const dim = (r + SPRITE_PAD) * 2;
  const off = document.createElement('canvas');
  off.width = Math.ceil(dim * SPRITE_SCALE);
  off.height = Math.ceil(dim * SPRITE_SCALE);
  const c = off.getContext('2d');
  if (!c) return off;

  c.scale(SPRITE_SCALE, SPRITE_SCALE);
  const cx = dim / 2;
  const cy = dim / 2;

  // Soft depth drop shadow
  c.beginPath();
  c.arc(cx, cy + 2.4, r * 0.94, 0, Math.PI * 2);
  c.fillStyle = 'rgba(3, 8, 30, 0.44)';
  c.fill();

  if (special === 'stone') {
    const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#CBD5E1');
    g.addColorStop(0.55, '#64748B');
    g.addColorStop(1, '#334155');
    c.beginPath();
    c.arc(cx, cy, r - 0.8, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#94A3B8';
    c.stroke();
    c.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(cx - r * 0.35, cy - r * 0.35);
    c.lineTo(cx + r * 0.35, cy + r * 0.35);
    c.moveTo(cx + r * 0.35, cy - r * 0.35);
    c.lineTo(cx - r * 0.35, cy + r * 0.35);
    c.stroke();
  } else {
    const spec = BUBBLE_COLORS[color];
    const g = c.createRadialGradient(
      cx - r * 0.32,
      cy - r * 0.34,
      r * 0.08,
      cx,
      cy,
      r,
    );
    g.addColorStop(0, skin === 'candy' ? '#FFFFFF' : spec.light);
    g.addColorStop(0.42, spec.base);
    g.addColorStop(0.88, spec.dark);
    g.addColorStop(1, spec.base); // Subtle bouncy rim light like reference image!

    c.beginPath();
    c.arc(cx, cy, r - 0.7, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();

    // Crisp jewel rim
    c.lineWidth = skin === 'crystal' ? 1.8 : 1.2;
    c.strokeStyle = spec.rim;
    c.globalAlpha = skin === 'crystal' ? 0.68 : 0.45;
    c.stroke();
    c.globalAlpha = 1;

    if (skin === 'crystal') {
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + Math.cos(a) * r * 0.68;
        const py = cy + Math.sin(a) * r * 0.68;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.strokeStyle = 'rgba(255,255,255,0.42)';
      c.lineWidth = 1.2;
      c.stroke();
    } else if (skin === 'starlight') {
      c.beginPath();
      c.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fill();
    }

    if (showSymbol) {
      drawBubbleSymbol(c, cx, cy, r, color);
    }

    // Star Bonus Crest
    if (special === 'star') {
      c.save();
      c.translate(cx, cy + 0.5);
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 0.48 : r * 0.22;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fillStyle = '#FEF08A';
      c.strokeStyle = '#B45309';
      c.lineWidth = 1.4;
      c.fill();
      c.stroke();
      c.restore();
    }

    // Glossy upper-left jelly highlight
    c.beginPath();
    c.ellipse(cx - r * 0.32, cy - r * 0.36, r * 0.34, r * 0.18, -0.55, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.82)';
    c.fill();

    // Lower reflected bounce gleam
    c.beginPath();
    c.arc(cx + r * 0.24, cy + r * 0.34, r * 0.14, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.24)';
    c.fill();

    // Frozen crystal frost overlay
    if (special === 'frozen') {
      c.beginPath();
      c.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
      c.fillStyle = 'rgba(186, 230, 253, 0.36)';
      c.fill();
      c.lineWidth = 2.4;
      c.strokeStyle = '#E0F2FE';
      c.stroke();
      c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(cx - r * 0.45, cy - r * 0.2);
      c.lineTo(cx, cy + r * 0.1);
      c.lineTo(cx + r * 0.48, cy - r * 0.28);
      c.moveTo(cx, cy + r * 0.1);
      c.lineTo(cx - r * 0.12, cy + r * 0.52);
      c.stroke();
    }
  }

  spriteCache.set(key, off);
  return off;
}

function drawSwapArrowGlyph(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#BAE6FD';
  c.fillStyle = '#BAE6FD';
  c.lineWidth = 2.2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Top right-pointing arrow
  c.beginPath();
  c.moveTo(-8, -4);
  c.lineTo(6, -4);
  c.stroke();
  c.beginPath();
  c.moveTo(3, -8);
  c.lineTo(8, -4);
  c.lineTo(3, 0);
  c.closePath();
  c.fill();
  // Bottom left-pointing arrow
  c.beginPath();
  c.moveTo(8, 4);
  c.lineTo(-6, 4);
  c.stroke();
  c.beginPath();
  c.moveTo(-3, 0);
  c.lineTo(-8, 4);
  c.lineTo(-3, 8);
  c.closePath();
  c.fill();
  c.restore();
}

export function BubbleCanvas({
  levelNumber,
  bestScoreForLevel,
  paused,
  bubbleSkin,
  cannonSkin,
  colorblindSymbols,
  vibrationEnabled,
  onHudChange,
  onLevelComplete,
  onLevelFailed,
  onStatsIncrement,
  controlRef,
}: BubbleCanvasProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    paused,
    bubbleSkin,
    cannonSkin,
    colorblindSymbols,
    vibrationEnabled,
    bestScoreForLevel,
    onHudChange,
    onLevelComplete,
    onLevelFailed,
    onStatsIncrement,
  });
  propsRef.current = {
    paused,
    bubbleSkin,
    cannonSkin,
    colorblindSymbols,
    vibrationEnabled,
    bestScoreForLevel,
    onHudChange,
    onLevelComplete,
    onLevelFailed,
    onStatsIncrement,
  };

  const simRef = useRef<{
    config: LevelConfig;
    grid: Map<string, GridBubble>;
    parityOffset: number;
    descentCount: number;
    peekColors: BubbleColor[];
    gridVersion: number;
    initialBubbleCount: number;
    score: number;
    shotsRemaining: number;
    maxShots: number;
    missesSinceDescent: number;
    bubblesPoppedTotal: number;
    comboStreak: number;
    maxComboRun: number;
    aimAngle: number;
    isCancelling: boolean;
    cachedTrajKey: string;
    cachedTraj: AimTrajectory | null;
    queue: ThreeBubbleQueue;
    swapAnim: SwapAnim | null;
    aimGuideShots: number;
    rowSlideY: number; // Smoothly eases from negative -> 0 on level start and each descending row
    projectile: ActiveProjectile | null;
    falling: FallingBubble[];
    rings: PopRing[];
    floaters: FloatingScore[];
    particles: PooledParticle[];
    particleCursor: number;
    hitstop: number;
    shakeTrauma: number;
    cannonRecoil: number;
    phase: 'playing' | 'resolving_win' | 'resolving_loss' | 'ended';
    failReason?: 'shots' | 'dangerLine';
    endDelay: number;
    pointerDown: boolean;
    keysHeld: Set<string>;
    time: number;
  } | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!outer || !frame || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const createParticles = (): PooledParticle[] =>
      Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#ffffff',
        life: 0,
        maxLife: 0.4,
        gravity: 240,
      }));

    const emitHud = () => {
      const s = simRef.current;
      if (!s) return;
      propsRef.current.onHudChange({
        score: s.score,
        starThresholds: s.config.starThresholds,
        shotsRemaining: s.shotsRemaining,
        maxShots: s.maxShots,
        bubblesLeft: s.grid.size,
        totalBubbles: s.initialBubbleCount,
        queue: { ...s.queue },
        comboStreak: s.comboStreak,
        aimGuideShots: s.aimGuideShots,
        missesUntilDescent: Math.max(0, s.config.missesPerDescent - s.missesSinceDescent),
        missesPerDescent: s.config.missesPerDescent,
        isCancelling: s.isCancelling,
      });
    };

    const initLevel = (lvlNum: number) => {
      const config = generateLevel(lvlNum);
      const grid = new Map<string, GridBubble>();
      for (const b of config.bubbles) {
        grid.set(cellKey(b.row, b.col), { ...b, jiggle: 0 });
      }

      const center = pickNextBubbleColor(grid, config.colors);
      const left = pickNextBubbleColor(grid, config.colors);
      const right = pickNextBubbleColor(grid, config.colors);

      simRef.current = {
        config,
        grid,
        parityOffset: 0,
        descentCount: 0,
        peekColors: generatePeekRowColors(0, config.colors, lvlNum * 13 + 1),
        gridVersion: 1,
        initialBubbleCount: grid.size,
        score: 0,
        shotsRemaining: config.shots,
        maxShots: config.shots,
        missesSinceDescent: 0,
        bubblesPoppedTotal: 0,
        comboStreak: 0,
        maxComboRun: 0,
        aimAngle: -Math.PI / 2,
        isCancelling: false,
        cachedTrajKey: '',
        cachedTraj: null,
        queue: {
          left,
          center,
          centerSpecial: 'normal',
          right,
        },
        swapAnim: null,
        aimGuideShots: 0,
        // Initial formation smoothly slides down from top!
        rowSlideY: -Math.min(220, config.rows * ROW_HEIGHT),
        projectile: null,
        falling: [],
        rings: [],
        floaters: [],
        particles: createParticles(),
        particleCursor: 0,
        hitstop: 0,
        shakeTrauma: 0,
        cannonRecoil: 0,
        phase: 'playing',
        failReason: undefined,
        endDelay: 0,
        pointerDown: false,
        keysHeld: new Set<string>(),
        time: 0,
      };
      audioManager.playRowDescend();
      emitHud();
    };

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 180,
      gravity = 260,
    ) => {
      const s = simRef.current;
      if (!s) return;
      for (let i = 0; i < count; i++) {
        const p = s.particles[s.particleCursor];
        s.particleCursor = (s.particleCursor + 1) % PARTICLE_POOL_SIZE;
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.75);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * spd;
        p.vy = Math.sin(a) * spd - 30;
        p.size = 3 + Math.random() * 4.5;
        p.color = color;
        p.life = 0;
        p.maxLife = 0.34 + Math.random() * 0.26;
        p.gravity = gravity;
      }
    };

    const triggerSwap = (kind: 'left' | 'right' | 'cycle') => {
      const s = simRef.current;
      if (!s || propsRef.current.paused || s.phase !== 'playing') return;
      if (s.projectile || s.swapAnim || s.queue.centerSpecial !== 'normal') return;

      const prev = { ...s.queue };
      s.queue =
        kind === 'left'
          ? swapLeftWithCenter(s.queue)
          : kind === 'right'
            ? swapRightWithCenter(s.queue)
            : cycleThreeQueue(s.queue);
      s.swapAnim = {
        kind,
        fromLeft: prev.left,
        fromCenter: prev.center,
        fromRight: prev.right,
        progress: 0,
      };
      audioManager.unlock();
      audioManager.playSwap();
      emitHud();
    };

    const fireProjectile = () => {
      const s = simRef.current;
      if (!s || propsRef.current.paused) return;
      if (
        s.phase !== 'playing' ||
        s.projectile ||
        s.shotsRemaining <= 0 ||
        Math.abs(s.rowSlideY) > 10
      ) {
        return;
      }

      audioManager.unlock();
      audioManager.playShoot();
      audioManager.vibrate(12, propsRef.current.vibrationEnabled);

      const angle = clampAimAngle(s.aimAngle);
      s.projectile = {
        x: CANNON_X + Math.cos(angle) * 28,
        y: CANNON_Y + Math.sin(angle) * 28,
        vx: Math.cos(angle) * PROJECTILE_SPEED,
        vy: Math.sin(angle) * PROJECTILE_SPEED,
        color: s.queue.center,
        special: s.queue.centerSpecial,
        trailTick: 0,
      };
      s.shotsRemaining -= 1;
      s.cannonRecoil = 1;
      if (s.aimGuideShots > 0) s.aimGuideShots -= 1;

      const freshRight = pickNextBubbleColor(s.grid, s.config.colors);
      s.queue = consumeCenterBubble(s.queue, freshRight);

      propsRef.current.onStatsIncrement({ popped: 0, combo: 0, shotFired: true });
      emitHud();
    };

    const activateBooster = (type: BoosterType): boolean => {
      const s = simRef.current;
      if (!s || s.phase !== 'playing' || s.projectile) return false;
      audioManager.unlock();
      if (type === 'aimGuide') {
        s.aimGuideShots += 3;
        audioManager.playBooster();
        emitHud();
        return true;
      }
      if (type === 'rainbow') {
        if (s.queue.centerSpecial === 'rainbow') return false;
        s.queue = { ...s.queue, centerSpecial: 'rainbow' };
        audioManager.playBooster();
        emitHud();
        return true;
      }
      if (type === 'fireball') {
        if (s.queue.centerSpecial === 'bomb') return false;
        s.queue = { ...s.queue, centerSpecial: 'bomb' };
        audioManager.playBooster();
        emitHud();
        return true;
      }
      if (type === 'extraShots') {
        s.shotsRemaining += 5;
        s.maxShots += 5;
        s.floaters.push({
          x: CANNON_X,
          y: CANNON_Y - 56,
          text: '+5 SHOTS!',
          color: '#4ADE80',
          life: 0,
          maxLife: 1.0,
          scale: 1.15,
        });
        audioManager.playBooster();
        emitHud();
        return true;
      }
      return false;
    };

    const grantExtraShots = (amount: number) => {
      const s = simRef.current;
      if (!s) return;
      s.shotsRemaining += amount;
      s.maxShots += amount;
      // If player lost due to danger line, clear the bottom-most row cleanly so continue is fair!
      if (s.failReason === 'dangerLine') {
        for (const [k, b] of Array.from(s.grid.entries())) {
          if (b.row >= 10) {
            s.grid.delete(k);
            const pos = gridToWorld(b.row, b.col, s.parityOffset);
            spawnBurst(pos.x, pos.y, BUBBLE_COLORS[b.color].light, 6, 150, 200);
          }
        }
        s.gridVersion += 1;
      }
      s.failReason = undefined;
      s.phase = 'playing';
      s.endDelay = 0;
      s.floaters.push({
        x: CANNON_X,
        y: CANNON_Y - 58,
        text: `+${amount} SHOTS!`,
        color: '#4ADE80',
        life: 0,
        maxLife: 1.1,
        scale: 1.2,
      });
      audioManager.playReward();
      emitHud();
    };

    controlRef.current = {
      swapLeft: () => triggerSwap('left'),
      swapRight: () => triggerSwap('right'),
      cycleQueue: () => triggerSwap('cycle'),
      activateBooster,
      grantExtraShots,
      restartLevel: () => initLevel(levelNumber),
    };

    initLevel(levelNumber);

    // Uniform 1:1 scaling so bubbles stay perfect circles without any rectangular box frame
    const syncCanvasSize = () => {
      const rect = outer.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scale = Math.min(rect.width / VIRTUAL_WIDTH, rect.height / VIRTUAL_HEIGHT);
      const cssW = Math.max(180, Math.floor(VIRTUAL_WIDTH * scale));
      const cssH = Math.max(300, Math.floor(VIRTUAL_HEIGHT * scale));
      frame.style.width = `${cssW}px`;
      frame.style.height = `${cssH}px`;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(
        (cssW * dpr) / VIRTUAL_WIDTH,
        0,
        0,
        (cssH * dpr) / VIRTUAL_HEIGHT,
        0,
        0,
      );
    };
    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(outer);

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * VIRTUAL_WIDTH,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * VIRTUAL_HEIGHT,
      };
    };

    const isHitReserve = (pt: { x: number; y: number }): 'left' | 'right' | null => {
      const dL = Math.hypot(pt.x - LEFT_RESERVE_POS.x, pt.y - LEFT_RESERVE_POS.y);
      if (dL <= RESERVE_HIT_RADIUS + 8) return 'left';
      // Also allow tapping the swap arrows between Left and Center
      if (Math.hypot(pt.x - 165, pt.y - 634) <= 22) return 'left';

      const dR = Math.hypot(pt.x - RIGHT_RESERVE_POS.x, pt.y - RIGHT_RESERVE_POS.y);
      if (dR <= RESERVE_HIT_RADIUS + 8) return 'right';
      if (Math.hypot(pt.x - 275, pt.y - 634) <= 22) return 'right';

      return null;
    };

    const updateAimFromPoint = (pt: { x: number; y: number }) => {
      const s = simRef.current;
      if (!s || propsRef.current.paused || s.phase !== 'playing') return;
      const cancelling = isInCancelZone(pt.y);
      if (cancelling !== s.isCancelling) {
        s.isCancelling = cancelling;
        emitHud();
      }
      if (!cancelling) {
        const angle = Math.atan2(pt.y - CANNON_Y, pt.x - CANNON_X);
        s.aimAngle = clampAimAngle(angle);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        e.preventDefault();
        triggerSwap('cycle');
        return;
      }
      const s = simRef.current;
      if (!s || propsRef.current.paused || s.phase !== 'playing') return;
      audioManager.unlock();

      const pt = screenToWorld(e.clientX, e.clientY);

      // Reserve bubble tap swaps WITHOUT shooting or consuming a shot!
      const reserveHit = isHitReserve(pt);
      if (reserveHit) {
        e.preventDefault();
        triggerSwap(reserveHit);
        return;
      }

      // Ignore taps below the cancel line that didn't start on the aiming field
      if (isInCancelZone(pt.y)) return;

      s.pointerDown = true;
      updateAimFromPoint(pt);
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s || propsRef.current.paused || s.phase !== 'playing') return;
      const pt = screenToWorld(e.clientX, e.clientY);
      if (s.pointerDown) {
        updateAimFromPoint(pt);
      } else if (!isInCancelZone(pt.y) && !isHitReserve(pt)) {
        const angle = Math.atan2(pt.y - CANNON_Y, pt.x - CANNON_X);
        s.aimAngle = clampAimAngle(angle);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) return;
      const s = simRef.current;
      if (!s || !s.pointerDown) return;
      s.pointerDown = false;
      const pt = screenToWorld(e.clientX, e.clientY);

      if (isInCancelZone(pt.y) || s.isCancelling) {
        s.isCancelling = false;
        audioManager.playCancel();
        emitHud();
        return;
      }

      updateAimFromPoint(pt);
      fireProjectile();
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onKeyDown = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (!s || propsRef.current.paused || s.phase !== 'playing') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        s.keysHeld.add('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        s.keysHeld.add('right');
      } else if (
        (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') &&
        !e.repeat
      ) {
        e.preventDefault();
        fireProjectile();
      } else if (e.code === 'KeyQ' && !e.repeat) {
        e.preventDefault();
        triggerSwap('left');
      } else if (e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        triggerSwap('right');
      } else if (e.code === 'KeyS' && !e.repeat) {
        e.preventDefault();
        triggerSwap('cycle');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (!s) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') s.keysHeld.delete('left');
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') s.keysHeld.delete('right');
    };

    const clearHeld = () => {
      const s = simRef.current;
      if (!s) return;
      s.keysHeld.clear();
      s.pointerDown = false;
      if (s.isCancelling) {
        s.isCancelling = false;
        emitHud();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    const resolveSnap = (proj: ActiveProjectile) => {
      const s = simRef.current;
      if (!s) return;

      const snap = findSnapCell(proj.x, proj.y, s.grid, s.parityOffset);
      const placed: GridBubble = {
        id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        row: snap.row,
        col: snap.col,
        color: proj.color,
        special: proj.special,
        jiggle: 1,
      };
      s.grid.set(cellKey(snap.row, snap.col), placed);
      s.gridVersion += 1;
      s.projectile = null;

      for (const n of getHexNeighbors(snap.row, snap.col, s.parityOffset)) {
        const nb = s.grid.get(cellKey(n.row, n.col));
        if (nb) nb.jiggle = 0.72;
      }

      const cluster = findMatchingCluster(s.grid, snap, proj.color, s.parityOffset);
      const shouldPop =
        proj.special === 'bomb' ||
        (proj.special === 'rainbow' && cluster.length >= 2) ||
        cluster.length >= 3;

      let poppedCount = 0;
      let droppedCount = 0;
      let starBonusCount = 0;

      if (shouldPop) {
        s.comboStreak += 1;
        s.missesSinceDescent = 0; // Popping resets the descending row pressure counter!

        // Thaw any frozen neighbors before deleting popped cluster
        const thawed = thawAdjacentFrozenBubbles(s.grid, cluster, s.parityOffset);
        if (thawed.length > 0) {
          audioManager.playIceCrack();
          for (const tb of thawed) {
            const tp = gridToWorld(tb.row, tb.col, s.parityOffset);
            spawnBurst(tp.x, tp.y, '#BAE6FD', 7, 150, 180);
          }
        }

        for (const b of cluster) {
          if (b.special === 'star') starBonusCount += 1;
          s.grid.delete(cellKey(b.row, b.col));
          const pos = gridToWorld(b.row, b.col, s.parityOffset);
          const colHex =
            b.special === 'bomb'
              ? '#FB923C'
              : b.special === 'rainbow'
                ? '#E879F9'
                : BUBBLE_COLORS[b.color].base;
          spawnBurst(pos.x, pos.y, colHex, 8, 200, 220);
          s.rings.push({
            x: pos.x,
            y: pos.y,
            r: BUBBLE_RADIUS * 0.65,
            maxR: BUBBLE_RADIUS * 2.15,
            color: colHex,
            alpha: 0.92,
          });
        }
        poppedCount = cluster.length;

        const floating = findFloatingBubbles(s.grid, s.parityOffset);
        for (const fb of floating) {
          if (fb.special === 'star') starBonusCount += 1;
          s.grid.delete(cellKey(fb.row, fb.col));
          const pos = gridToWorld(fb.row, fb.col, s.parityOffset);
          s.falling.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 140,
            vy: -70 - Math.random() * 80,
            color: fb.color,
            special: fb.special,
            rot: 0,
            vrot: (Math.random() - 0.5) * 6,
          });
        }
        droppedCount = floating.length;
        s.gridVersion += 1;

        const totalCleared = poppedCount + droppedCount;
        s.bubblesPoppedTotal += totalCleared;
        s.maxComboRun = Math.max(s.maxComboRun, totalCleared);

        const pts = calculatePopScore(
          poppedCount,
          droppedCount,
          s.comboStreak,
          starBonusCount,
        );
        s.score += pts;

        const snapPos = gridToWorld(snap.row, snap.col, s.parityOffset);
        s.floaters.push({
          x: Math.max(62, Math.min(VIRTUAL_WIDTH - 62, snapPos.x)),
          y: Math.max(82, snapPos.y - 10),
          text:
            starBonusCount > 0
              ? `STAR +${pts}`
              : totalCleared >= 6
                ? `SUPER +${pts}`
                : s.comboStreak >= 2
                  ? `${s.comboStreak}× +${pts}`
                  : `+${pts}`,
          color: starBonusCount > 0 || totalCleared >= 6 ? '#FDE047' : '#7DD3FC',
          life: 0,
          maxLife: 0.95,
          scale: totalCleared >= 6 || starBonusCount > 0 ? 1.25 : 1.0,
        });

        if (poppedCount >= 4 || droppedCount >= 3 || proj.special === 'bomb') {
          audioManager.playComboPop(totalCleared);
          s.hitstop = 0.042;
          s.shakeTrauma = Math.min(1, 0.35 + totalCleared * 0.05);
          audioManager.vibrate([18, 25, 22], propsRef.current.vibrationEnabled);
        } else {
          audioManager.playPop(s.comboStreak - 1);
          audioManager.vibrate(15, propsRef.current.vibrationEnabled);
        }

        if (droppedCount > 0) audioManager.playDrop(droppedCount);
        if (starBonusCount > 0) audioManager.playReward();

        propsRef.current.onStatsIncrement({
          popped: totalCleared,
          combo: totalCleared,
          shotFired: false,
          bonusCoins: starBonusCount * 10,
        });
      } else {
        s.comboStreak = 0;
        s.missesSinceDescent += 1;
        audioManager.playSnap();

        // Trigger smooth descending row from top when miss threshold is reached!
        if (s.missesSinceDescent >= s.config.missesPerDescent && s.grid.size > 0) {
          s.missesSinceDescent = 0;
          s.descentCount += 1;
          const { nextGrid, nextParityOffset } = insertDescendingRow(
            s.grid,
            s.parityOffset,
            s.config.colors,
            s.descentCount,
          );
          s.grid = nextGrid;
          s.parityOffset = nextParityOffset;
          s.peekColors = generatePeekRowColors(
            nextParityOffset,
            s.config.colors,
            s.config.level * 13 + s.descentCount + 1,
          );
          s.rowSlideY = -ROW_HEIGHT;
          s.gridVersion += 1;
          audioManager.playRowDescend();
        }
      }

      // Refresh any queued colors no longer present on the board
      if (s.grid.size > 0) {
        const present = new Set<BubbleColor>();
        for (const b of s.grid.values()) {
          if (b.special !== 'stone') present.add(b.color);
        }
        if (present.size > 0) {
          const q = { ...s.queue };
          if (q.centerSpecial === 'normal' && !present.has(q.center)) {
            q.center = pickNextBubbleColor(s.grid, s.config.colors);
          }
          if (!present.has(q.left)) {
            q.left = pickNextBubbleColor(s.grid, s.config.colors);
          }
          if (!present.has(q.right)) {
            q.right = pickNextBubbleColor(s.grid, s.config.colors);
          }
          s.queue = q;
        }
      }

      const evalRes = evaluateBoardState(s.grid, s.shotsRemaining);
      if (evalRes.status === 'won') {
        s.phase = 'resolving_win';
        s.endDelay = 0.55;
        for (const b of s.grid.values()) {
          const pos = gridToWorld(b.row, b.col, s.parityOffset);
          s.falling.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 160,
            vy: -120,
            color: b.color,
            special: b.special,
            rot: 0,
            vrot: 4,
          });
        }
        s.grid.clear();
        audioManager.playVictory();
      } else if (evalRes.status === 'lost') {
        s.phase = 'resolving_loss';
        s.failReason = evalRes.reason;
        s.endDelay = 0.55;
        audioManager.playGameOver();
      }

      emitHud();
    };

    const drawBubbleFast = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      color: BubbleColor,
      special: SpecialBubbleType,
      time: number,
      alpha = 1,
    ) => {
      c.save();
      if (alpha < 1) c.globalAlpha = alpha;

      if (special === 'rainbow') {
        const hueShift = (time * 90) % 360;
        const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
        g.addColorStop(0, `hsl(${hueShift}, 94%, 62%)`);
        g.addColorStop(0.5, `hsl(${(hueShift + 120) % 360}, 94%, 60%)`);
        g.addColorStop(1, `hsl(${(hueShift + 240) % 360}, 94%, 62%)`);
        c.beginPath();
        c.arc(x, y, r - 0.6, 0, Math.PI * 2);
        c.fillStyle = g;
        c.fill();
        c.lineWidth = 2.4;
        c.strokeStyle = '#FFFFFF';
        c.stroke();
        c.beginPath();
        c.ellipse(x - r * 0.3, y - r * 0.34, r * 0.34, r * 0.18, -0.5, 0, Math.PI * 2);
        c.fillStyle = 'rgba(255,255,255,0.88)';
        c.fill();
        c.restore();
        return;
      }

      if (special === 'bomb') {
        const pulse = 1 + Math.sin(time * 12) * 0.05;
        const g = c.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.1, x, y, r * pulse);
        g.addColorStop(0, '#64748B');
        g.addColorStop(0.45, '#1E293B');
        g.addColorStop(1, '#020617');
        c.beginPath();
        c.arc(x, y, (r - 0.5) * pulse, 0, Math.PI * 2);
        c.fillStyle = g;
        c.fill();
        c.lineWidth = 2.2;
        c.strokeStyle = '#FB923C';
        c.stroke();
        // Glowing fuse spark on top
        c.beginPath();
        c.arc(x + r * 0.45, y - r * 0.58, 5.5, 0, Math.PI * 2);
        c.fillStyle = '#FEF08A';
        c.fill();
        c.beginPath();
        c.arc(x + r * 0.45, y - r * 0.58, 2.8, 0, Math.PI * 2);
        c.fillStyle = '#F97316';
        c.fill();
        c.restore();
        return;
      }

      const sprite = getBubbleSprite(
        color,
        special,
        propsRef.current.bubbleSkin,
        propsRef.current.colorblindSymbols,
      );
      const scaleRatio = r / BUBBLE_RADIUS;
      const drawDim = (BUBBLE_RADIUS + SPRITE_PAD) * 2 * scaleRatio;
      c.drawImage(sprite, x - drawDim / 2, y - drawDim / 2, drawDim, drawDim);
      c.restore();
    };

    const drawGlowingReticle = (c: CanvasRenderingContext2D, x: number, y: number, time: number) => {
      const pulse = 1 + Math.sin(time * 7) * 0.06;
      const rad = 18 * pulse;
      c.save();
      c.translate(x, y);
      // Outer soft cyan glow
      c.beginPath();
      c.arc(0, 0, rad + 4, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      c.lineWidth = 5;
      c.stroke();

      // Main crisp crosshair circle
      c.beginPath();
      c.arc(0, 0, rad, 0, Math.PI * 2);
      c.strokeStyle = '#7DD3FC';
      c.lineWidth = 2.5;
      c.stroke();

      // 4 cardinal crosshair ticks
      const tickIn = rad - 4;
      const tickOut = rad + 6;
      c.strokeStyle = '#E0F2FE';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        c.beginPath();
        c.moveTo(Math.cos(a) * tickIn, Math.sin(a) * tickIn);
        c.lineTo(Math.cos(a) * tickOut, Math.sin(a) * tickOut);
        c.stroke();
      }

      // Center pinpoint dot
      c.beginPath();
      c.arc(0, 0, 3.6, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();
      c.restore();
    };

    const drawLauncherPedestal = (
      c: CanvasRenderingContext2D,
      recoil: number,
      missesRemaining: number,
      missesPerDescent: number,
      time: number,
    ) => {
      const skin =
        CANNON_SKINS.find((sk) => sk.id === propsRef.current.cannonSkin) ?? CANNON_SKINS[0];

      c.save();
      c.translate(CANNON_X, CANNON_Y);

      // Radiant light burst beams behind golden launcher cradle (matching V2 reference!)
      const glow = c.createRadialGradient(0, -6, 10, 0, -6, 78);
      glow.addColorStop(0, 'rgba(125, 211, 252, 0.45)');
      glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, -6, 78, 0, Math.PI * 2);
      c.fill();

      // Ornate Royal Pedestal Base beneath center orb
      const baseY = 26 + recoil * 3;
      const baseGrad = c.createLinearGradient(-46, baseY, 46, baseY);
      baseGrad.addColorStop(0, '#0C2D8C');
      baseGrad.addColorStop(0.3, '#2563EB');
      baseGrad.addColorStop(0.5, '#60A5FA');
      baseGrad.addColorStop(0.7, '#2563EB');
      baseGrad.addColorStop(1, '#0C2D8C');

      // Base shadow
      c.fillStyle = 'rgba(4, 12, 42, 0.65)';
      c.beginPath();
      c.ellipse(0, baseY + 22, 54, 10, 0, 0, Math.PI * 2);
      c.fill();

      // Tapered pedestal body
      c.beginPath();
      c.moveTo(-36, baseY - 2);
      c.lineTo(36, baseY - 2);
      c.lineTo(48, baseY + 18);
      c.lineTo(-48, baseY + 18);
      c.closePath();
      c.fillStyle = baseGrad;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#081B5E';
      c.stroke();

      // Golden side wing accents & collar band
      const goldGrad = c.createLinearGradient(-44, 0, 44, 0);
      goldGrad.addColorStop(0, '#B45309');
      goldGrad.addColorStop(0.35, skin.primary);
      goldGrad.addColorStop(0.5, skin.accent);
      goldGrad.addColorStop(0.65, skin.primary);
      goldGrad.addColorStop(1, '#B45309');

      c.fillStyle = goldGrad;
      c.beginPath();
      c.roundRect(-38, baseY - 6, 76, 8, 4);
      c.fill();

      // Golden cradle ring around center shooting bubble
      const ringScale = 1 + recoil * 0.08;
      c.save();
      c.scale(ringScale, 1 - recoil * 0.05);
      c.beginPath();
      c.arc(0, 0, 31, 0, Math.PI * 2);
      c.fillStyle = 'rgba(7, 24, 78, 0.68)';
      c.fill();
      c.lineWidth = 4.5;
      c.strokeStyle = goldGrad;
      c.stroke();

      c.beginPath();
      c.arc(0, 0, 34, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();

      // Subtle Row-Descent Pressure Pips on pedestal front
      const pipSpacing = 12;
      const startX = -((missesPerDescent - 1) * pipSpacing) / 2;
      for (let i = 0; i < missesPerDescent; i++) {
        const filled = i < missesRemaining;
        const urgent = missesRemaining === 1;
        c.beginPath();
        c.arc(startX + i * pipSpacing, baseY + 10, 3.2, 0, Math.PI * 2);
        c.fillStyle = filled
          ? urgent
            ? `rgba(251, 113, 133, ${0.7 + Math.sin(time * 10) * 0.3})`
            : '#7DD3FC'
          : 'rgba(15, 23, 42, 0.65)';
        c.fill();
      }

      c.restore();
    };

    const drawReserveSocket = (c: CanvasRenderingContext2D, x: number, y: number) => {
      c.save();
      // Subtle sapphire outer halo
      c.beginPath();
      c.arc(x, y, 27, 0, Math.PI * 2);
      c.fillStyle = 'rgba(8, 28, 92, 0.62)';
      c.fill();
      c.lineWidth = 2.6;
      c.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      c.stroke();

      c.beginPath();
      c.arc(x, y, 31, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      c.lineWidth = 3;
      c.stroke();
      c.restore();
    };

    let rafId = 0;
    let lastTs = performance.now();

    const frameLoop = (now: number) => {
      rafId = window.requestAnimationFrame(frameLoop);
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const s = simRef.current;
      if (!s) return;

      s.time += dt;
      if (s.shakeTrauma > 0) s.shakeTrauma = Math.max(0, s.shakeTrauma - dt * 2.4);
      if (s.cannonRecoil > 0) s.cannonRecoil = Math.max(0, s.cannonRecoil - dt * 6.5);

      // Smoothly ease descending row offset -> 0
      if (Math.abs(s.rowSlideY) > 0.4) {
        s.rowSlideY *= Math.pow(0.0015, dt);
        if (Math.abs(s.rowSlideY) <= 0.4) s.rowSlideY = 0;
      }

      // Smooth 3-bubble swap arc animation (~180ms)
      if (s.swapAnim) {
        s.swapAnim.progress += dt / 0.18;
        if (s.swapAnim.progress >= 1) s.swapAnim = null;
      }

      const simActive = !propsRef.current.paused;
      if (simActive) {
        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt);
        } else {
          const aimSpeed = 1.65;
          if (s.keysHeld.has('left')) {
            s.aimAngle = clampAimAngle(s.aimAngle - aimSpeed * dt);
          }
          if (s.keysHeld.has('right')) {
            s.aimAngle = clampAimAngle(s.aimAngle + aimSpeed * dt);
          }

          for (const b of s.grid.values()) {
            if (b.jiggle && b.jiggle > 0.01) b.jiggle *= Math.pow(0.05, dt);
            else b.jiggle = 0;
          }

          if (s.projectile) {
            const subSteps = 4;
            const subDt = dt / subSteps;
            for (let step = 0; step < subSteps; step++) {
              const p = s.projectile;
              if (!p) break;

              p.x += p.vx * subDt;
              p.y += p.vy * subDt;

              if (p.x <= BUBBLE_RADIUS) {
                p.x = BUBBLE_RADIUS;
                p.vx = Math.abs(p.vx);
                audioManager.playBounce();
                spawnBurst(p.x, p.y, '#E0F2FE', 5, 110, 80);
              } else if (p.x >= VIRTUAL_WIDTH - BUBBLE_RADIUS) {
                p.x = VIRTUAL_WIDTH - BUBBLE_RADIUS;
                p.vx = -Math.abs(p.vx);
                audioManager.playBounce();
                spawnBurst(p.x, p.y, '#E0F2FE', 5, 110, 80);
              }

              p.trailTick += subDt;
              if (p.trailTick >= 0.024) {
                p.trailTick = 0;
                const trailCol =
                  p.special === 'bomb'
                    ? '#FDE047'
                    : p.special === 'rainbow'
                      ? '#E879F9'
                      : BUBBLE_COLORS[p.color].light;
                spawnBurst(p.x, p.y, trailCol, 1, 30, 10);
              }

              if (p.y <= BOARD_TOP_Y) {
                p.y = BOARD_TOP_Y;
                resolveSnap(p);
                break;
              }

              const hitDistSq = (BUBBLE_RADIUS * 1.84) ** 2;
              let collided = false;
              for (const b of s.grid.values()) {
                const pos = gridToWorld(b.row, b.col, s.parityOffset);
                const dx = p.x - pos.x;
                const dy = p.y - pos.y;
                if (dx * dx + dy * dy <= hitDistSq) {
                  collided = true;
                  break;
                }
              }
              if (collided) {
                resolveSnap(p);
                break;
              }
            }
          }

          if (s.phase === 'resolving_win' || s.phase === 'resolving_loss') {
            s.endDelay -= dt;
            if (s.endDelay <= 0) {
              const won = s.phase === 'resolving_win';
              s.phase = 'ended';
              const shotsBonus = won ? s.shotsRemaining * 150 : 0;
              const finalScore = s.score + shotsBonus;
              s.score = finalScore;
              const stars = won
                ? calculateStars(finalScore, s.config.starThresholds)
                : 0;
              const coinsEarned = won
                ? calculateLevelCoins(stars, s.shotsRemaining, s.config.level)
                : 0;
              const bestPrev = propsRef.current.bestScoreForLevel;
              const result: LevelResultSnapshot = {
                level: s.config.level,
                score: finalScore,
                bestScore: Math.max(bestPrev, finalScore),
                isNewBest: won && finalScore > bestPrev,
                stars,
                shotsRemaining: s.shotsRemaining,
                shotsBonus,
                coinsEarned,
                bubblesPopped: s.bubblesPoppedTotal,
                maxCombo: s.maxComboRun,
                doubledCoins: false,
                won,
                failReason: s.failReason,
              };
              emitHud();
              if (won) propsRef.current.onLevelComplete(result);
              else propsRef.current.onLevelFailed(result);
            }
          }
        }
      }

      // Tick purely visual FX
      for (let i = s.falling.length - 1; i >= 0; i--) {
        const fb = s.falling[i];
        fb.vy += 940 * dt;
        fb.x += fb.vx * dt;
        fb.y += fb.vy * dt;
        fb.rot += fb.vrot * dt;
        if (fb.y > VIRTUAL_HEIGHT + 30) {
          spawnBurst(fb.x, VIRTUAL_HEIGHT - 8, BUBBLE_COLORS[fb.color].light, 4, 90, 120);
          s.falling.splice(i, 1);
        }
      }

      for (let i = s.rings.length - 1; i >= 0; i--) {
        const ring = s.rings[i];
        ring.r += (ring.maxR - ring.r) * Math.min(1, dt * 11);
        ring.alpha -= dt * 3.1;
        if (ring.alpha <= 0.02) s.rings.splice(i, 1);
      }

      for (let i = s.floaters.length - 1; i >= 0; i--) {
        const fl = s.floaters[i];
        fl.life += dt;
        fl.y -= 48 * dt;
        if (fl.life >= fl.maxLife) s.floaters.splice(i, 1);
      }

      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = s.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // ==================== RENDER TRANSPARENT OPEN PLAYFIELD ====================
      ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      ctx.save();

      if (s.shakeTrauma > 0) {
        const mag = s.shakeTrauma * s.shakeTrauma * 7;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // Danger line warning ONLY shown subtly when bubbles approach danger area!
      let lowestRow = 0;
      for (const b of s.grid.values()) {
        if (b.row > lowestRow) lowestRow = b.row;
      }
      if (lowestRow >= 8) {
        const urgency = Math.min(1, (lowestRow - 7) / 4);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.28 + urgency * 0.45 + Math.sin(s.time * 7) * 0.14})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(16, DANGER_LINE_Y);
        ctx.lineTo(VIRTUAL_WIDTH - 16, DANGER_LINE_Y);
        ctx.stroke();
        ctx.restore();
      }

      // Clip top bubble area cleanly below floating HUD so sliding rows emerge smoothly!
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 34, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 34);
      ctx.clip();

      // Translucent top peek row (incoming next row, matching reference image!)
      const peekParity = (s.parityOffset + 1) % 2;
      const peekOdd = isRowOdd(0, peekParity);
      const peekOffsetX = peekOdd ? BUBBLE_RADIUS : 0;
      const peekY = BOARD_TOP_Y - ROW_HEIGHT + s.rowSlideY;
      for (let c = 0; c < s.peekColors.length; c++) {
        const px = BUBBLE_RADIUS + peekOffsetX + c * (BUBBLE_RADIUS * 2);
        drawBubbleFast(ctx, px, peekY, BUBBLE_RADIUS, s.peekColors[c], 'normal', s.time, 0.34);
      }

      // Active board bubbles (with smooth initial & descending slide offset!)
      for (const b of s.grid.values()) {
        const pos = gridToWorld(b.row, b.col, s.parityOffset);
        const jig = b.jiggle ? Math.sin(s.time * 45) * b.jiggle * 2.5 : 0;
        drawBubbleFast(
          ctx,
          pos.x,
          pos.y + s.rowSlideY + jig,
          BUBBLE_RADIUS,
          b.color,
          b.special,
          s.time,
        );
      }
      ctx.restore();

      // Aim trajectory glowing cyan pearls + crosshair target reticle
      if (
        s.phase === 'playing' &&
        !s.projectile &&
        !propsRef.current.paused &&
        !s.isCancelling &&
        Math.abs(s.rowSlideY) < 12
      ) {
        const bounces = s.aimGuideShots > 0 ? 2 : 1;
        const trajKey = `${s.gridVersion}:${s.parityOffset}:${bounces}:${s.aimAngle.toFixed(3)}`;
        if (s.cachedTrajKey !== trajKey || !s.cachedTraj) {
          s.cachedTrajKey = trajKey;
          s.cachedTraj = computeAimTrajectory(
            { x: CANNON_X, y: CANNON_Y },
            s.aimAngle,
            s.grid,
            bounces,
            s.parityOffset,
          );
        }
        const traj = s.cachedTraj;
        ctx.save();
        const dotSpacing = 18;
        const dashScroll = (s.time * 44) % dotSpacing;

        for (let segIdx = 0; segIdx < traj.segments.length; segIdx++) {
          const seg = traj.segments[segIdx];
          const dx = seg.to.x - seg.from.x;
          const dy = seg.to.y - seg.from.y;
          const len = Math.hypot(dx, dy);
          if (len < 6) continue;
          const ux = dx / len;
          const uy = dy / len;
          const startDist = segIdx === 0 ? 44 + dashScroll : dashScroll;

          for (let d = startDist; d < len - 18; d += dotSpacing) {
            const px = seg.from.x + ux * d;
            const py = seg.from.y + uy * d;
            // Outer cyan halo
            ctx.beginPath();
            ctx.arc(px, py, segIdx === 0 ? 6.2 : 4.8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
            ctx.fill();
            // Bright pearl core
            ctx.beginPath();
            ctx.arc(px, py, segIdx === 0 ? 3.5 : 2.8, 0, Math.PI * 2);
            ctx.fillStyle = '#E0F7FF';
            ctx.fill();
          }
        }

        if (traj.landingPoint) {
          drawGlowingReticle(ctx, traj.landingPoint.x, traj.landingPoint.y, s.time);
        }
        ctx.restore();
      }

      // Drag-to-cancel subtle visual cue
      if (s.isCancelling) {
        ctx.save();
        ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(253, 164, 175, 0.95)';
        ctx.fillText('Release to Cancel Shot', CANNON_X, CANNON_Y - 56);
        ctx.restore();
      }

      // Falling detached bubbles
      for (const fb of s.falling) {
        drawBubbleFast(ctx, fb.x, fb.y, BUBBLE_RADIUS, fb.color, fb.special, s.time);
      }

      // Pop rings
      for (const ring of s.rings) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Pooled burst particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = s.particles[i];
        if (!p.active) continue;
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // ==================== THREE-BUBBLE LAUNCHER SYSTEM ====================
      // Left & Right reserve sockets + directional swap arrows
      drawReserveSocket(ctx, LEFT_RESERVE_POS.x, LEFT_RESERVE_POS.y);
      drawReserveSocket(ctx, RIGHT_RESERVE_POS.x, RIGHT_RESERVE_POS.y);
      drawSwapArrowGlyph(ctx, 165, 634);
      drawSwapArrowGlyph(ctx, 275, 634);

      // Center ornate golden launcher pedestal
      drawLauncherPedestal(
        ctx,
        s.cannonRecoil,
        Math.max(0, s.config.missesPerDescent - s.missesSinceDescent),
        s.config.missesPerDescent,
        s.time,
      );

      // Render 3 bubbles (with smooth arc swap animation when swapping!)
      if (s.phase === 'playing' && s.shotsRemaining > 0) {
        if (s.swapAnim) {
          const t = Math.min(1, s.swapAnim.progress);
          const ease = 1 - Math.pow(1 - t, 3);
          const arc = Math.sin(ease * Math.PI) * 24;
          const lerp = (a: number, b: number) => a + (b - a) * ease;

          if (s.swapAnim.kind === 'left') {
            // Left -> Center (arc up), Center -> Left (arc down), Right stays
            drawBubbleFast(
              ctx,
              lerp(LEFT_RESERVE_POS.x, CANNON_X),
              lerp(LEFT_RESERVE_POS.y, CANNON_Y) - arc,
              lerp(18, 25),
              s.swapAnim.fromLeft,
              'normal',
              s.time,
            );
            drawBubbleFast(
              ctx,
              lerp(CANNON_X, LEFT_RESERVE_POS.x),
              lerp(CANNON_Y, LEFT_RESERVE_POS.y) + arc * 0.65,
              lerp(25, 18),
              s.swapAnim.fromCenter,
              'normal',
              s.time,
            );
            drawBubbleFast(ctx, RIGHT_RESERVE_POS.x, RIGHT_RESERVE_POS.y, 18, s.queue.right, 'normal', s.time);
          } else if (s.swapAnim.kind === 'right') {
            drawBubbleFast(ctx, LEFT_RESERVE_POS.x, LEFT_RESERVE_POS.y, 18, s.queue.left, 'normal', s.time);
            drawBubbleFast(
              ctx,
              lerp(RIGHT_RESERVE_POS.x, CANNON_X),
              lerp(RIGHT_RESERVE_POS.y, CANNON_Y) - arc,
              lerp(18, 25),
              s.swapAnim.fromRight,
              'normal',
              s.time,
            );
            drawBubbleFast(
              ctx,
              lerp(CANNON_X, RIGHT_RESERVE_POS.x),
              lerp(CANNON_Y, RIGHT_RESERVE_POS.y) + arc * 0.65,
              lerp(25, 18),
              s.swapAnim.fromCenter,
              'normal',
              s.time,
            );
          } else {
            // Cycle: Left -> Center, Center -> Right, Right -> Left
            drawBubbleFast(
              ctx,
              lerp(LEFT_RESERVE_POS.x, CANNON_X),
              lerp(LEFT_RESERVE_POS.y, CANNON_Y) - arc,
              lerp(18, 25),
              s.swapAnim.fromLeft,
              'normal',
              s.time,
            );
            drawBubbleFast(
              ctx,
              lerp(CANNON_X, RIGHT_RESERVE_POS.x),
              lerp(CANNON_Y, RIGHT_RESERVE_POS.y) - arc * 0.5,
              lerp(25, 18),
              s.swapAnim.fromCenter,
              'normal',
              s.time,
            );
            drawBubbleFast(
              ctx,
              lerp(RIGHT_RESERVE_POS.x, LEFT_RESERVE_POS.x),
              lerp(RIGHT_RESERVE_POS.y, LEFT_RESERVE_POS.y) + arc,
              18,
              s.swapAnim.fromRight,
              'normal',
              s.time,
            );
          }
        } else {
          // Left reserve
          drawBubbleFast(
            ctx,
            LEFT_RESERVE_POS.x,
            LEFT_RESERVE_POS.y,
            18.5,
            s.queue.left,
            'normal',
            s.time,
          );
          // Right reserve
          drawBubbleFast(
            ctx,
            RIGHT_RESERVE_POS.x,
            RIGHT_RESERVE_POS.y,
            18.5,
            s.queue.right,
            'normal',
            s.time,
          );
          // Center active shooting orb inside golden launcher cradle
          if (!s.projectile) {
            drawBubbleFast(
              ctx,
              CANNON_X,
              CANNON_Y,
              25.5,
              s.queue.center,
              s.queue.centerSpecial,
              s.time,
            );
          }
        }
      }

      // Flying projectile
      if (s.projectile) {
        drawBubbleFast(
          ctx,
          s.projectile.x,
          s.projectile.y,
          BUBBLE_RADIUS,
          s.projectile.color,
          s.projectile.special,
          s.time,
        );
      }

      // Floating score callouts
      for (const fl of s.floaters) {
        const t = fl.life / fl.maxLife;
        const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `700 ${Math.round(22 * fl.scale)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#040F33';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(frameLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [levelNumber, controlRef]);

  return (
    <div ref={outerRef} className="w-full h-full flex items-center justify-center">
      <div ref={frameRef} className="relative">
        <canvas
          ref={canvasRef}
          data-testid="bubble-canvas"
          aria-label="Bubble Shooter Playfield"
          className="block w-full h-full cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
}
