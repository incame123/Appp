import { ALL_BUBBLE_COLORS } from './catalog';
import {
  AimSegment,
  AimTrajectory,
  BubbleColor,
  GridBubble,
  HexCoord,
  LevelConfig,
  Point2D,
  ThreeBubbleQueue,
} from './types';

// Full-screen open 9:16 portrait coordinate space (larger jewel bubbles matching V2 layout)
export const BOARD_COLS_EVEN = 10;
export const BOARD_COLS_ODD = 9;
export const VIRTUAL_WIDTH = 440;
export const VIRTUAL_HEIGHT = 760;
export const BUBBLE_RADIUS = VIRTUAL_WIDTH / (BOARD_COLS_EVEN * 2); // 22px
export const ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3); // ~38.1px
export const BOARD_TOP_Y = 96; // Leaves clean breathing room for floating top HUD + peeking top row
export const CANNON_X = VIRTUAL_WIDTH / 2; // 220px
export const CANNON_Y = 626; // Centered launcher pedestal above slim bottom power-up dock
export const LEFT_RESERVE_POS: Point2D = { x: 118, y: 634 };
export const RIGHT_RESERVE_POS: Point2D = { x: 322, y: 634 };
export const RESERVE_HIT_RADIUS = 30;
export const CANCEL_ZONE_Y = CANNON_Y + 34;

export const DANGER_ROW = 12;
export const DANGER_LINE_Y = BOARD_TOP_Y + DANGER_ROW * ROW_HEIGHT - BUBBLE_RADIUS * 0.55;

export const MIN_AIM_ANGLE = -Math.PI + 0.16;
export const MAX_AIM_ANGLE = -0.16;

export function isRowOdd(row: number, parityOffset = 0): boolean {
  return (((row + parityOffset) % 2) + 2) % 2 === 1;
}

export function getColsForRow(row: number, parityOffset = 0): number {
  return isRowOdd(row, parityOffset) ? BOARD_COLS_ODD : BOARD_COLS_EVEN;
}

export function isValidCell(row: number, col: number, parityOffset = 0): boolean {
  if (row < 0 || row > DANGER_ROW + 2) return false;
  return col >= 0 && col < getColsForRow(row, parityOffset);
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

/**
 * Convert hexagonal (row, col) into virtual canvas pixel coordinates,
 * preserving horizontal alignment across descending row insertions via `parityOffset`.
 */
export function gridToWorld(
  row: number,
  col: number,
  parityOffset = 0,
): Point2D {
  const offsetX = isRowOdd(row, parityOffset) ? BUBBLE_RADIUS : 0;
  return {
    x: BUBBLE_RADIUS + offsetX + col * (BUBBLE_RADIUS * 2),
    y: BOARD_TOP_Y + row * ROW_HEIGHT,
  };
}

/**
 * Get up to 6 adjacent hexagonal cells for a given (row, col) and `parityOffset`.
 */
export function getHexNeighbors(
  row: number,
  col: number,
  parityOffset = 0,
): HexCoord[] {
  const odd = isRowOdd(row, parityOffset);
  const offsets: Array<[number, number]> = odd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const neighbors: HexCoord[] = [];
  for (const [dr, dc] of offsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (isValidCell(nr, nc, parityOffset)) {
      neighbors.push({ row: nr, col: nc });
    }
  }
  return neighbors;
}

export function clampAimAngle(angle: number): number {
  if (angle > 0) {
    return angle < Math.PI / 2 ? MAX_AIM_ANGLE : MIN_AIM_ANGLE;
  }
  return Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, angle));
}

export function isInCancelZone(worldY: number): boolean {
  return worldY >= CANCEL_ZONE_Y;
}

/**
 * Find closest empty hexagonal cell to (x, y), preferring ceiling/neighbor-anchored cells.
 */
export function findSnapCell(
  x: number,
  y: number,
  grid: Map<string, GridBubble>,
  parityOffset = 0,
): HexCoord {
  const approxRow = Math.max(0, Math.round((y - BOARD_TOP_Y) / ROW_HEIGHT));
  let bestConnected: { coord: HexCoord; distSq: number } | null = null;
  let bestAny: { coord: HexCoord; distSq: number } | null = null;

  for (let r = Math.max(0, approxRow - 2); r <= Math.min(DANGER_ROW + 1, approxRow + 2); r++) {
    const cols = getColsForRow(r, parityOffset);
    for (let c = 0; c < cols; c++) {
      if (grid.has(cellKey(r, c))) continue;
      const pos = gridToWorld(r, c, parityOffset);
      const dx = pos.x - x;
      const dy = pos.y - y;
      const distSq = dx * dx + dy * dy;

      const isAnchored =
        r === 0 ||
        getHexNeighbors(r, c, parityOffset).some((n) =>
          grid.has(cellKey(n.row, n.col)),
        );

      if (isAnchored && (!bestConnected || distSq < bestConnected.distSq)) {
        bestConnected = { coord: { row: r, col: c }, distSq };
      }
      if (!bestAny || distSq < bestAny.distSq) {
        bestAny = { coord: { row: r, col: c }, distSq };
      }
    }
  }

  return bestConnected?.coord ?? bestAny?.coord ?? { row: 0, col: 0 };
}

/**
 * Trace aiming trajectory with wall-bounce reflection up to `maxBounces`.
 */
export function computeAimTrajectory(
  origin: Point2D,
  rawAngle: number,
  grid: Map<string, GridBubble>,
  maxBounces = 1,
  parityOffset = 0,
): AimTrajectory {
  const angle = clampAimAngle(rawAngle);
  let vx = Math.cos(angle);
  let vy = Math.sin(angle);
  let cx = origin.x;
  let cy = origin.y;

  const segments: AimSegment[] = [];
  let segStart: Point2D = { x: cx, y: cy };
  let bounces = 0;

  const stepSize = 5;
  const maxSteps = 440;
  const hitRadiusSq = (BUBBLE_RADIUS * 1.82) ** 2;
  const leftWall = BUBBLE_RADIUS;
  const rightWall = VIRTUAL_WIDTH - BUBBLE_RADIUS;
  const topWall = BOARD_TOP_Y;

  const bubbles = Array.from(grid.values());

  for (let step = 0; step < maxSteps; step++) {
    const nx = cx + vx * stepSize;
    const ny = cy + vy * stepSize;

    if (nx <= leftWall || nx >= rightWall) {
      const wallX = nx <= leftWall ? leftWall : rightWall;
      const t = vx !== 0 ? (wallX - cx) / (nx - cx) : 0;
      const hitY = cy + (ny - cy) * Math.max(0, Math.min(1, t));
      segments.push({ from: segStart, to: { x: wallX, y: hitY } });
      cx = wallX;
      cy = hitY;
      segStart = { x: cx, y: cy };
      vx = -vx;
      bounces += 1;
      if (bounces > maxBounces) {
        return { segments, landingCell: null, landingPoint: { x: cx, y: cy } };
      }
      continue;
    }

    if (ny <= topWall) {
      const landingPoint = { x: nx, y: topWall };
      segments.push({ from: segStart, to: landingPoint });
      const landingCell = findSnapCell(landingPoint.x, landingPoint.y, grid, parityOffset);
      return {
        segments,
        landingCell,
        landingPoint: gridToWorld(landingCell.row, landingCell.col, parityOffset),
      };
    }

    let collided = false;
    for (let i = 0; i < bubbles.length; i++) {
      const bPos = gridToWorld(bubbles[i].row, bubbles[i].col, parityOffset);
      const dx = nx - bPos.x;
      const dy = ny - bPos.y;
      if (dx * dx + dy * dy <= hitRadiusSq) {
        collided = true;
        break;
      }
    }

    if (collided) {
      const landingPoint = { x: cx, y: cy };
      segments.push({ from: segStart, to: landingPoint });
      const landingCell = findSnapCell(cx, cy, grid, parityOffset);
      return {
        segments,
        landingCell,
        landingPoint: gridToWorld(landingCell.row, landingCell.col, parityOffset),
      };
    }

    cx = nx;
    cy = ny;
  }

  segments.push({ from: segStart, to: { x: cx, y: cy } });
  return { segments, landingCell: null, landingPoint: { x: cx, y: cy } };
}

/**
 * Flood-fill matching bubbles for normal, star, rainbow, and bomb shots.
 * Frozen bubbles and stone bubbles do not color-match directly (bomb clears them; adjacent pops thaw frozen bubbles).
 */
export function findMatchingCluster(
  grid: Map<string, GridBubble>,
  startCoord: HexCoord,
  targetColor: BubbleColor,
  parityOffset = 0,
): GridBubble[] {
  const startBubble = grid.get(cellKey(startCoord.row, startCoord.col));
  if (!startBubble) return [];

  if (startBubble.special === 'bomb') {
    const blasted: GridBubble[] = [startBubble];
    const seen = new Set<string>([cellKey(startBubble.row, startBubble.col)]);
    for (const n1 of getHexNeighbors(startBubble.row, startBubble.col, parityOffset)) {
      const k1 = cellKey(n1.row, n1.col);
      const b1 = grid.get(k1);
      if (b1 && !seen.has(k1)) {
        seen.add(k1);
        blasted.push(b1);
      }
      for (const n2 of getHexNeighbors(n1.row, n1.col, parityOffset)) {
        const k2 = cellKey(n2.row, n2.col);
        const b2 = grid.get(k2);
        if (b2 && !seen.has(k2)) {
          seen.add(k2);
          blasted.push(b2);
        }
      }
    }
    return blasted;
  }

  if (startBubble.special === 'rainbow') {
    const poppedMap = new Map<string, GridBubble>();
    poppedMap.set(cellKey(startBubble.row, startBubble.col), startBubble);
    const neighborColors = new Set<BubbleColor>();
    for (const n of getHexNeighbors(startBubble.row, startBubble.col, parityOffset)) {
      const nb = grid.get(cellKey(n.row, n.col));
      if (nb && (nb.special === 'normal' || nb.special === 'star')) {
        neighborColors.add(nb.color);
      }
    }
    for (const col of neighborColors) {
      const cluster = floodFillColor(grid, startCoord, col, true, parityOffset);
      if (cluster.length >= 2) {
        for (const b of cluster) {
          poppedMap.set(cellKey(b.row, b.col), b);
        }
      }
    }
    return poppedMap.size >= 2 ? Array.from(poppedMap.values()) : [startBubble];
  }

  return floodFillColor(grid, startCoord, targetColor, false, parityOffset);
}

function floodFillColor(
  grid: Map<string, GridBubble>,
  startCoord: HexCoord,
  targetColor: BubbleColor,
  includeStartAsWild: boolean,
  parityOffset: number,
): GridBubble[] {
  const visited = new Set<string>();
  const queue: HexCoord[] = [startCoord];
  const cluster: GridBubble[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const key = cellKey(curr.row, curr.col);
    if (visited.has(key)) continue;
    visited.add(key);

    const bubble = grid.get(key);
    if (!bubble) continue;
    const isStart = curr.row === startCoord.row && curr.col === startCoord.col;
    const colorMatchable = bubble.special === 'normal' || bubble.special === 'star';
    const matches =
      (isStart && includeStartAsWild) ||
      (colorMatchable && bubble.color === targetColor) ||
      bubble.special === 'rainbow';

    if (!matches) continue;
    cluster.push(bubble);

    for (const n of getHexNeighbors(curr.row, curr.col, parityOffset)) {
      const nk = cellKey(n.row, n.col);
      if (!visited.has(nk)) {
        queue.push(n);
      }
    }
  }
  return cluster;
}

/**
 * Thaw any frozen bubbles directly adjacent to popped bubbles into normal bubbles.
 */
export function thawAdjacentFrozenBubbles(
  grid: Map<string, GridBubble>,
  popped: GridBubble[],
  parityOffset = 0,
): GridBubble[] {
  const thawed: GridBubble[] = [];
  const seen = new Set<string>();
  for (const pb of popped) {
    for (const n of getHexNeighbors(pb.row, pb.col, parityOffset)) {
      const k = cellKey(n.row, n.col);
      if (seen.has(k)) continue;
      const nb = grid.get(k);
      if (nb && nb.special === 'frozen') {
        seen.add(k);
        nb.special = 'normal';
        nb.jiggle = 1;
        thawed.push(nb);
      }
    }
  }
  return thawed;
}

/**
 * Find all bubbles disconnected from row 0 (ceiling).
 */
export function findFloatingBubbles(
  grid: Map<string, GridBubble>,
  parityOffset = 0,
): GridBubble[] {
  const anchored = new Set<string>();
  const queue: HexCoord[] = [];

  for (const bubble of grid.values()) {
    if (bubble.row === 0) {
      const k = cellKey(bubble.row, bubble.col);
      anchored.add(k);
      queue.push({ row: bubble.row, col: bubble.col });
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const n of getHexNeighbors(curr.row, curr.col, parityOffset)) {
      const nk = cellKey(n.row, n.col);
      if (!anchored.has(nk) && grid.has(nk)) {
        anchored.add(nk);
        queue.push(n);
      }
    }
  }

  const floating: GridBubble[] = [];
  for (const bubble of grid.values()) {
    if (!anchored.has(cellKey(bubble.row, bubble.col))) {
      floating.push(bubble);
    }
  }
  return floating;
}

/**
 * Insert a new full hexagonal bubble row at row 0 and shift every existing bubble down by +1 row.
 * Toggles `parityOffset` so existing bubbles retain 100% identical horizontal X alignment with zero overlap!
 */
export function insertDescendingRow(
  grid: Map<string, GridBubble>,
  currentParityOffset: number,
  palette: BubbleColor[],
  rowSeedId: number,
  rng: () => number = Math.random,
): { nextGrid: Map<string, GridBubble>; nextParityOffset: number } {
  const nextParityOffset = (currentParityOffset + 1) % 2;
  const nextGrid = new Map<string, GridBubble>();

  // Shift all existing bubbles down by +1 row
  for (const b of grid.values()) {
    const shifted: GridBubble = {
      ...b,
      row: b.row + 1,
    };
    nextGrid.set(cellKey(shifted.row, shifted.col), shifted);
  }

  // Pick colors biased toward colors still present on the board so it stays fair & matchable
  const activeColors = new Set<BubbleColor>();
  for (const b of grid.values()) {
    if (b.special !== 'stone') activeColors.add(b.color);
  }
  const pool = activeColors.size >= 2 ? Array.from(activeColors) : palette;

  const newCols = getColsForRow(0, nextParityOffset);
  let prevColor: BubbleColor | null = null;
  for (let c = 0; c < newCols; c++) {
    const usePrev: boolean = prevColor !== null && rng() < 0.42;
    const color: BubbleColor =
      usePrev && prevColor !== null
        ? prevColor
        : (pool[Math.floor(rng() * pool.length)] ?? palette[0] ?? 'blue');
    prevColor = color;
    nextGrid.set(cellKey(0, c), {
      id: `desc-${rowSeedId}-${c}`,
      row: 0,
      col: c,
      color,
      special: 'normal',
      jiggle: 0,
    });
  }

  return { nextGrid, nextParityOffset };
}

/**
 * Generate a preview row of colors for the subtle translucent top peek row.
 */
export function generatePeekRowColors(
  parityOffset: number,
  palette: BubbleColor[],
  seed: number,
): BubbleColor[] {
  const nextParity = (parityOffset + 1) % 2;
  const cols = getColsForRow(0, nextParity);
  const rng = createSeededRng(seed * 7919 + 31);
  return Array.from({ length: cols }, () => palette[Math.floor(rng() * palette.length)] ?? 'blue');
}

// ==================== THREE-BUBBLE LAUNCHER QUEUE OPERATIONS ====================

export function swapLeftWithCenter(queue: ThreeBubbleQueue): ThreeBubbleQueue {
  if (queue.centerSpecial !== 'normal') return queue;
  return {
    ...queue,
    left: queue.center,
    center: queue.left,
  };
}

export function swapRightWithCenter(queue: ThreeBubbleQueue): ThreeBubbleQueue {
  if (queue.centerSpecial !== 'normal') return queue;
  return {
    ...queue,
    right: queue.center,
    center: queue.right,
  };
}

export function cycleThreeQueue(queue: ThreeBubbleQueue): ThreeBubbleQueue {
  if (queue.centerSpecial !== 'normal') return queue;
  return {
    ...queue,
    left: queue.right,
    center: queue.left,
    right: queue.center,
  };
}

export function consumeCenterBubble(
  queue: ThreeBubbleQueue,
  freshRightColor: BubbleColor,
): ThreeBubbleQueue {
  return {
    left: queue.left,
    center: queue.right,
    centerSpecial: 'normal',
    right: freshRightColor,
  };
}

/**
 * Evaluate board state after pops/drops/descents finish.
 */
export function evaluateBoardState(
  grid: Map<string, GridBubble>,
  shotsRemaining: number,
): { status: 'playing' | 'won' | 'lost'; reason?: 'shots' | 'dangerLine' } {
  let remainingPoppable = 0;
  let breachedDanger = false;

  for (const bubble of grid.values()) {
    if (bubble.special !== 'stone') {
      remainingPoppable += 1;
    }
    if (bubble.row >= DANGER_ROW) {
      breachedDanger = true;
    }
  }

  if (remainingPoppable === 0 || grid.size === 0) {
    return { status: 'won' };
  }
  if (breachedDanger) {
    return { status: 'lost', reason: 'dangerLine' };
  }
  if (shotsRemaining <= 0) {
    return { status: 'lost', reason: 'shots' };
  }
  return { status: 'playing' };
}

export function pickNextBubbleColor(
  grid: Map<string, GridBubble>,
  fallbackColors: BubbleColor[],
  rng: () => number = Math.random,
): BubbleColor {
  const present = new Set<BubbleColor>();
  for (const b of grid.values()) {
    if (b.special !== 'stone') {
      present.add(b.color);
    }
  }
  const pool = present.size > 0 ? Array.from(present) : fallbackColors;
  const idx = Math.floor(rng() * pool.length);
  return pool[Math.max(0, Math.min(pool.length - 1, idx))] ?? 'blue';
}

export function createSeededRng(seed: number): () => number {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PATTERN_NAMES = [
  'Starlit Canopy',
  'Twin Arches',
  'Diamond Vault',
  'Chevron Cascade',
  'Honeycomb Crown',
  'Castle Pillars',
  'Royal Cluster',
  'Sky Fortress',
];

/**
 * Deterministic unlimited classic level generator (Level 1..infinity).
 */
export function generateLevel(levelNumber: number): LevelConfig {
  const level = Math.max(1, Math.floor(levelNumber));
  const rng = createSeededRng(level * 2654435761 + 17);

  const colorCount =
    level <= 1 ? 4 : level <= 4 ? 5 : 6;
  const colors = ALL_BUBBLE_COLORS.slice(0, colorCount);

  const rows = Math.min(7, 5 + Math.floor((level - 1) / 4));
  const patternIndex = (level - 1) % PATTERN_NAMES.length;
  const patternName = PATTERN_NAMES[patternIndex];

  const allowFrozen = level >= 4;
  const allowStars = level >= 2;
  const allowStones = level >= 9;

  const bubbles: GridBubble[] = [];
  const tempMap = new Map<string, BubbleColor>();

  for (let r = 0; r < rows; r++) {
    const cols = getColsForRow(r, 0);
    const center = (cols - 1) / 2;

    for (let c = 0; c < cols; c++) {
      let include = true;

      if (level === 1) {
        // Inviting jewel formation reminiscent of the V2 reference layout
        include =
          r === 0 ||
          (r === 1 && c >= 0 && c < cols) ||
          (r === 2 && Math.abs(c - center) <= 3.6) ||
          (r === 3 && Math.abs(c - center) <= 3.6) ||
          (r === 4 && Math.abs(c - center) <= 3.2);
      } else {
        switch (patternIndex) {
          case 0:
            include = r === 0 || Math.abs(c - center) <= cols / 2 - (r > 3 ? (r - 3) * 0.85 : 0);
            break;
          case 1:
            include = r <= 1 || Math.abs(c - center) > 0.65;
            break;
          case 2:
            include = r === 0 || Math.abs(c - center) + Math.abs(r - rows / 2) <= rows * 0.85;
            break;
          case 3:
            include = r === 0 || (r + Math.round(Math.abs(c - center))) % 4 !== 3;
            break;
          case 4:
            include = r === 0 || !(r >= 2 && r <= rows - 2 && c > 2 && c < cols - 3 && (r + c) % 2 === 0);
            break;
          case 5:
            include = r === 0 || c % 3 !== 1 || r < 3;
            break;
          case 6:
            include = r === 0 || Math.hypot(c - center, r - 1.5) <= rows * 0.78;
            break;
          case 7:
          default:
            include = r === 0 || r < rows - 1 || c % 2 === 0;
            break;
        }
      }

      if (!include) continue;

      if (r > 0) {
        const hasUpperAnchor = getHexNeighbors(r, c, 0).some(
          (n) => n.row < r && tempMap.has(cellKey(n.row, n.col)),
        );
        if (!hasUpperAnchor && r > 1) continue;
      }

      let chosenColor: BubbleColor;
      const leftColor = tempMap.get(cellKey(r, c - 1));
      const upNeighbors = getHexNeighbors(r, c, 0)
        .filter((n) => n.row < r)
        .map((n) => tempMap.get(cellKey(n.row, n.col)))
        .filter((v): v is BubbleColor => Boolean(v));

      const clusterBias = level <= 3 ? 0.6 : Math.max(0.38, 0.56 - Math.min(0.16, level * 0.004));
      const roll = rng();

      if (leftColor && roll < clusterBias * 0.56) {
        chosenColor = leftColor;
      } else if (upNeighbors.length > 0 && roll < clusterBias) {
        chosenColor = upNeighbors[Math.floor(rng() * upNeighbors.length)];
      } else {
        chosenColor = colors[Math.floor(rng() * colors.length)];
      }

      let special: GridBubble['special'] = 'normal';
      if (allowStones && r >= 2 && r <= rows - 2 && c > 1 && c < cols - 2 && rng() < 0.055) {
        special = 'stone';
      } else if (allowFrozen && r >= 2 && r <= rows - 1 && rng() < 0.08) {
        special = 'frozen';
      } else if (allowStars && r >= 1 && r <= rows - 1 && rng() < 0.065) {
        special = 'star';
      }

      tempMap.set(cellKey(r, c), chosenColor);
      bubbles.push({
        id: `L${level}-${r}-${c}`,
        row: r,
        col: c,
        color: chosenColor,
        special,
      });
    }
  }

  if (bubbles.length < 14) {
    for (let c = 0; c < BOARD_COLS_EVEN; c++) {
      if (!tempMap.has(cellKey(0, c))) {
        const color = colors[c % colors.length];
        tempMap.set(cellKey(0, c), color);
        bubbles.push({
          id: `L${level}-0-${c}`,
          row: 0,
          col: c,
          color,
          special: 'normal',
        });
      }
    }
  }

  const baseShots = Math.ceil(bubbles.length * 0.62) + (level <= 3 ? 10 : 7);
  const shots = Math.max(20, Math.min(48, baseShots - Math.min(6, Math.floor(level / 12))));
  const missesPerDescent = level <= 2 ? 5 : level <= 8 ? 4 : 3;

  const maxEstScore = bubbles.length * 145 + shots * 110;
  const starThresholds: [number, number, number] = [
    Math.round(maxEstScore * 0.25),
    Math.round(maxEstScore * 0.5),
    Math.round(maxEstScore * 0.74),
  ];

  return {
    level,
    patternName,
    rows,
    shots,
    missesPerDescent,
    colors,
    bubbles,
    starThresholds,
  };
}

export function calculatePopScore(
  poppedCount: number,
  droppedCount: number,
  comboStreak: number,
  starBonusCount = 0,
): number {
  const streakMultiplier = 1 + Math.min(comboStreak - 1, 5) * 0.2;
  const popPoints = poppedCount * 100 + (poppedCount > 3 ? (poppedCount - 3) * 45 : 0);
  const dropPoints = droppedCount * 180;
  const starPoints = starBonusCount * 350;
  return Math.round((popPoints + dropPoints) * streakMultiplier) + starPoints;
}

export function calculateStars(
  score: number,
  thresholds: [number, number, number],
): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  return 1;
}

export function calculateLevelCoins(
  stars: number,
  shotsRemaining: number,
  level: number,
): number {
  const base = 25 + stars * 15 + Math.min(shotsRemaining, 20) * 2;
  const milestoneBonus = level % 5 === 0 ? 25 : 0;
  return base + milestoneBonus;
}
