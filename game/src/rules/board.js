// The causeway itself: an 12 x 8 field of stone laid across a drowning bay. Every
// rule that asks "where can this unit stand" or "what can it reach from there" lives
// here, and nothing in this file draws or listens: it is the board the rest reads.

export const WIDTH = 12;
export const HEIGHT = 8;

/** Ground heights. The tide eats the low stone first, so height is the clock. */
export const LOW = 0;
export const WALK = 1;
export const HIGH = 2;

/** Tide at which each height goes under: low stone at III, walkways at IV, high at V. */
export const SUBMERGE_AT = { 0: 3, 1: 4, 2: 5 };

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * The map, painted once at boot. A landing at the west, two long lanes along the
 * shoulders, a low island of sunken road in the middle of the bay, two channels of
 * open water that only the lanes get you past, and the bell's high steps at the east.
 * Pillars on the island break it into cover worth holding.
 */
export function buildBoard() {
  const tiles = [];
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      tiles.push({
        x,
        y,
        height: LOW,
        kind: 'water',
        blocked: true,
        cover: false,
      });
    }
  }
  const at = (x, y) => tiles[y * WIDTH + x];
  const paint = (x, y, kind, height, extra = {}) => {
    const tile = at(x, y);
    tile.kind = kind;
    tile.height = height;
    tile.blocked = false;
    Object.assign(tile, extra);
  };

  // Two continuous lanes: the only way past the channels, and the first to drown.
  for (let x = 0; x <= 9; x += 1) {
    paint(x, 1, 'walk', WALK);
    paint(x, 6, 'walk', WALK);
  }
  // The landing the saltwatch came ashore on, and the steps up to the bell.
  for (let y = 1; y <= 6; y += 1) {
    paint(0, y, 'walk', WALK);
    paint(1, y, 'walk', WALK);
    paint(10, y, 'high', HIGH);
    paint(11, y, 'high', HIGH);
  }
  // The sunken island in the middle of the bay: the short road, and the first to go.
  for (let x = 4; x <= 7; x += 1) {
    for (let y = 2; y <= 5; y += 1) paint(x, y, 'low', LOW);
  }
  // One stone on the bell side of the eastern channel, so the last approach is a choice.
  paint(9, 3, 'walk', WALK);
  // Two collapsed pillars: cover, and a reason not to walk in a straight line.
  paint(5, 3, 'pillar', WALK, { blocked: true, cover: true });
  paint(6, 4, 'pillar', WALK, { blocked: true, cover: true });

  return {
    width: WIDTH,
    height: HEIGHT,
    tiles,
    at,
    inside: (x, y) => x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT,
    bellTile: { x: 10, y: 3 },
  };
}

/** Is this tile under water at the given tide? Water is always; stone goes by height. */
export function submerged(tile, tide) {
  if (tile.kind === 'water') return true;
  return tide >= SUBMERGE_AT[tile.height];
}

/** Can a unit stand on this tile at this tide? Occupancy is checked separately. */
export function standable(board, tile, tide) {
  if (!tile || tile.blocked) return false;
  return !submerged(tile, tide);
}

export function neighbours(board, tile) {
  const out = [];
  for (const [dx, dy] of DIRS) {
    const x = tile.x + dx;
    const y = tile.y + dy;
    if (board.inside(x, y)) out.push(board.at(x, y));
  }
  return out;
}

export function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Every tile whose manhattan distance from the origin is inside [min, max]. */
export function ring(board, origin, min, max) {
  const out = [];
  for (const tile of board.tiles) {
    const d = distance(origin, tile);
    if (d >= min && d <= max) out.push(tile);
  }
  return out;
}

/**
 * Tiles a unit can walk to with `move` steps, keyed "x,y" -> { tile, cost, from }.
 * Enemies block; allies can be walked through but not stopped on. Sunk stone is
 * a wall, which is what turns the tide from scenery into a deadline.
 */
export function reachable(board, unit, units, tide) {
  const blocked = new Set();
  const allies = new Set();
  for (const other of units) {
    if (!other.alive || other.id === unit.id) continue;
    const key = `${other.x},${other.y}`;
    if (other.side === unit.side) allies.add(key);
    else blocked.add(key);
  }

  const start = board.at(unit.x, unit.y);
  const seen = new Map([[`${unit.x},${unit.y}`, { tile: start, cost: 0, from: null }]]);
  const frontier = [start];
  while (frontier.length > 0) {
    const tile = frontier.shift();
    const here = seen.get(`${tile.x},${tile.y}`);
    if (here.cost >= unit.move) continue;
    for (const next of neighbours(board, tile)) {
      const key = `${next.x},${next.y}`;
      if (seen.has(key)) continue;
      if (!standable(board, next, tide)) continue;
      if (blocked.has(key)) continue;
      seen.set(key, { tile: next, cost: here.cost + 1, from: tile });
      frontier.push(next);
    }
  }
  for (const key of allies) seen.delete(key); // walk through, never stand on
  seen.delete(`${unit.x},${unit.y}`);
  return seen;
}

/**
 * The walk from the unit to `tile`, as steps, from the map reachable() returned.
 * Drawn as the dotted line the cursor follows, and used by the enemy's own legs.
 */
export function pathTo(map, tile) {
  const path = [];
  let key = `${tile.x},${tile.y}`;
  let cursor = map.get(key);
  let guard = 0;
  while (cursor && guard < 64) {
    path.unshift(cursor.tile);
    if (!cursor.from) break;
    key = `${cursor.from.x},${cursor.from.y}`;
    cursor = map.get(key);
    guard += 1;
  }
  return path;
}

/** The closest standable tile to `target` that a unit can actually stand on. */
export function nearestStandable(board, units, target, tide, side) {
  const taken = new Set(units.filter((u) => u.alive).map((u) => `${u.x},${u.y}`));
  const candidates = board.tiles
    .filter((t) => standable(board, t, tide) && !taken.has(`${t.x},${t.y}`))
    .sort((a, b) => distance(a, target) - distance(b, target));
  return candidates[0] ?? board.at(1, 3) ?? target;
}

/** Tiles inside a unit's weapon range. Range is manhattan, so it reads on the grid. */
export function inRange(board, from, target, min, max) {
  const d = distance(from, target);
  return d >= min && d <= max;
}
