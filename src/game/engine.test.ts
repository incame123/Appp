import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUBBLE_RADIUS,
  CANCEL_ZONE_Y,
  CANNON_X,
  CANNON_Y,
  DANGER_ROW,
  calculateLevelCoins,
  calculatePopScore,
  calculateStars,
  cellKey,
  computeAimTrajectory,
  consumeCenterBubble,
  cycleThreeQueue,
  evaluateBoardState,
  findFloatingBubbles,
  findMatchingCluster,
  findSnapCell,
  generateLevel,
  getHexNeighbors,
  gridToWorld,
  insertDescendingRow,
  isInCancelZone,
  pickNextBubbleColor,
  swapLeftWithCenter,
  swapRightWithCenter,
  thawAdjacentFrozenBubbles,
} from './engine';
import { GridBubble, ThreeBubbleQueue } from './types';

function makeGrid(
  items: Array<{
    row: number;
    col: number;
    color: GridBubble['color'];
    special?: GridBubble['special'];
  }>,
): Map<string, GridBubble> {
  const map = new Map<string, GridBubble>();
  for (const item of items) {
    map.set(cellKey(item.row, item.col), {
      id: `${item.row}-${item.col}`,
      row: item.row,
      col: item.col,
      color: item.color,
      special: item.special ?? 'normal',
    });
  }
  return map;
}

test('hexagonal neighbor geometry respects parityOffset cleanly', () => {
  assert.equal(getHexNeighbors(2, 3, 0).length, 6);
  assert.equal(getHexNeighbors(1, 3, 0).length, 6);
  assert.equal(getHexNeighbors(0, 0, 0).length, 2);
  assert.equal(getHexNeighbors(0, 0, 1).length, 3); // Odd top row (0,0) touches (0,1), (1,0), (1,1)
});

test('descending row insertion preserves exact X alignment of all existing bubbles', () => {
  const grid = makeGrid([
    { row: 0, col: 2, color: 'red' },
    { row: 1, col: 4, color: 'blue' },
    { row: 2, col: 5, color: 'green' },
  ]);

  const origX0 = gridToWorld(0, 2, 0).x;
  const origX1 = gridToWorld(1, 4, 0).x;
  const origX2 = gridToWorld(2, 5, 0).x;

  const { nextGrid, nextParityOffset } = insertDescendingRow(
    grid,
    0,
    ['red', 'blue', 'green', 'yellow'],
    1,
    () => 0.3,
  );

  assert.equal(nextParityOffset, 1);
  // Existing bubbles moved down by +1 row with IDENTICAL X positions
  assert.equal(nextGrid.get(cellKey(1, 2))?.color, 'red');
  assert.equal(nextGrid.get(cellKey(2, 4))?.color, 'blue');
  assert.equal(nextGrid.get(cellKey(3, 5))?.color, 'green');
  assert.equal(gridToWorld(1, 2, nextParityOffset).x, origX0);
  assert.equal(gridToWorld(2, 4, nextParityOffset).x, origX1);
  assert.equal(gridToWorld(3, 5, nextParityOffset).x, origX2);

  // Brand-new top row (odd parity => 9 bubbles) exists at row 0
  let row0Count = 0;
  for (const b of nextGrid.values()) {
    if (b.row === 0) row0Count += 1;
  }
  assert.equal(row0Count, 9);
});

test('three-bubble launcher swap operations preserve all bubbles without loss or duplication', () => {
  const q: ThreeBubbleQueue = {
    left: 'red',
    center: 'blue',
    centerSpecial: 'normal',
    right: 'green',
  };

  const swappedL = swapLeftWithCenter(q);
  assert.deepEqual(swappedL, {
    left: 'blue',
    center: 'red',
    centerSpecial: 'normal',
    right: 'green',
  });

  const swappedR = swapRightWithCenter(q);
  assert.deepEqual(swappedR, {
    left: 'red',
    center: 'green',
    centerSpecial: 'normal',
    right: 'blue',
  });

  const cycled = cycleThreeQueue(q);
  assert.deepEqual(cycled, {
    left: 'green',
    center: 'red',
    centerSpecial: 'normal',
    right: 'blue',
  });

  const afterShoot = consumeCenterBubble(q, 'yellow');
  assert.deepEqual(afterShoot, {
    left: 'red',
    center: 'green',
    centerSpecial: 'normal',
    right: 'yellow',
  });
});

test('match-3+ flood fill, frozen thaw, and bomb blast behave accurately', () => {
  const grid = makeGrid([
    { row: 0, col: 2, color: 'red' },
    { row: 0, col: 3, color: 'red', special: 'star' },
    { row: 1, col: 2, color: 'red' },
    { row: 1, col: 3, color: 'blue', special: 'frozen' },
    { row: 0, col: 4, color: 'red', special: 'stone' },
  ]);

  const cluster = findMatchingCluster(grid, { row: 1, col: 2 }, 'red', 0);
  assert.equal(cluster.length, 3); // 2 normal red + 1 star red

  // Thaw adjacent frozen bubble
  const thawed = thawAdjacentFrozenBubbles(grid, cluster, 0);
  assert.equal(thawed.length, 1);
  assert.equal(grid.get(cellKey(1, 3))?.special, 'normal');

  // Bomb clears surrounding bubbles including stone
  grid.set(cellKey(1, 4), {
    id: 'bomb-1',
    row: 1,
    col: 4,
    color: 'red',
    special: 'bomb',
  });
  const blasted = findMatchingCluster(grid, { row: 1, col: 4 }, 'red', 0);
  assert.ok(blasted.some((b) => b.special === 'stone'));
});

test('floating bubble BFS identifies detached clusters cleanly', () => {
  const grid = makeGrid([
    { row: 0, col: 0, color: 'blue' },
    { row: 1, col: 0, color: 'green' },
    { row: 3, col: 4, color: 'red' },
    { row: 4, col: 4, color: 'yellow' },
  ]);

  const floating = findFloatingBubbles(grid, 0);
  assert.equal(floating.length, 2);
});

test('aim trajectory bounces off walls and detects cancel zone accurately', () => {
  const grid = makeGrid([
    { row: 0, col: 0, color: 'red' },
    { row: 0, col: 1, color: 'red' },
    { row: 0, col: 2, color: 'blue' },
  ]);

  const singleBounce = computeAimTrajectory({ x: CANNON_X, y: CANNON_Y }, -Math.PI + 0.95, grid, 1, 0);
  assert.equal(singleBounce.segments.length, 2);
  assert.ok(singleBounce.landingCell !== null);

  const doubleBounce = computeAimTrajectory({ x: CANNON_X, y: CANNON_Y }, -Math.PI + 0.58, grid, 2, 0);
  assert.ok(doubleBounce.segments.length >= 3);
  assert.ok(doubleBounce.landingCell !== null);

  assert.equal(isInCancelZone(CANCEL_ZONE_Y + 10), true);
  assert.equal(isInCancelZone(CANNON_Y - 100), false);
});

test('unlimited deterministic level generator produces valid levels 1..10000', () => {
  for (const lvlNum of [1, 2, 5, 12, 100, 1250, 10000]) {
    const a = generateLevel(lvlNum);
    const b = generateLevel(lvlNum);
    assert.equal(a.level, lvlNum);
    assert.ok(a.bubbles.length >= 14);
    assert.ok(a.shots >= 20);
    assert.deepEqual(a.bubbles.map((x) => x.color), b.bubbles.map((x) => x.color));
    const map = new Map(a.bubbles.map((bub) => [cellKey(bub.row, bub.col), bub]));
    assert.equal(findFloatingBubbles(map, 0).length, 0);
  }
});

test('snap cell, danger line, shot loss, next color picker, and scoring', () => {
  const grid = makeGrid([{ row: 0, col: 5, color: 'blue' }]);
  const anchorPos = gridToWorld(0, 5, 0);
  const snap = findSnapCell(anchorPos.x, anchorPos.y + BUBBLE_RADIUS * 1.9, grid, 0);
  assert.equal(snap.row, 1);

  assert.equal(evaluateBoardState(new Map(), 5).status, 'won');
  assert.equal(evaluateBoardState(grid, 0).reason, 'shots');
  assert.equal(
    evaluateBoardState(makeGrid([{ row: DANGER_ROW, col: 2, color: 'red' }]), 10).reason,
    'dangerLine',
  );

  const picked = pickNextBubbleColor(grid, ['red']);
  assert.equal(picked, 'blue');

  const withStar = calculatePopScore(3, 0, 1, 1);
  const withoutStar = calculatePopScore(3, 0, 1, 0);
  assert.equal(withStar - withoutStar, 350);
  assert.equal(calculateStars(2500, [1000, 2000, 3000]), 2);
  assert.ok(calculateLevelCoins(3, 10, 5) > 60);
});
