// The ground: the bay, the stone the saltwatch is standing on, the road as it goes
// under, the ranges a chosen unit can walk or shoot, and the marks the arts leave.
// Nothing here knows about turns; it paints what the battle object already says.

import { PALETTE as P } from './palette.js';
import { HEIGHT, WIDTH, submerged } from '../rules/board.js';

export const TILE = 68;
export const ORIGIN_X = 42;
export const ORIGIN_Y = 96;
/** How far a raised stone lifts its top face, in pixels, per height step. */
const LIFT = 11;

export const BOARD_W = WIDTH * TILE;
export const BOARD_H = HEIGHT * TILE;

export function tileX(tile) {
  return ORIGIN_X + tile.x * TILE;
}

/** Top-left of the tile's face, lifted by its height. */
export function tileY(tile) {
  return ORIGIN_Y + tile.y * TILE - tile.height * LIFT;
}

export function tileCenter(tile) {
  return { x: tileX(tile) + TILE / 2, y: tileY(tile) + TILE / 2 - 4 };
}

export function tileFromPoint(px, py) {
  const x = Math.floor((px - ORIGIN_X) / TILE);
  const y = Math.floor((py - ORIGIN_Y + LIFT * 2) / TILE);
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return null;
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ------------------------------------------------------------------ the bay */

function drawSea(ctx, now) {
  const sea = ctx.createLinearGradient(0, ORIGIN_Y - 30, 0, ORIGIN_Y + BOARD_H);
  sea.addColorStop(0, '#0b2027');
  sea.addColorStop(0.55, P.waterTop);
  sea.addColorStop(1, P.waterDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(ORIGIN_X - 16, ORIGIN_Y - 30, BOARD_W + 32, BOARD_H + 46);

  // Moonlight pooling on the water, so the bay reads as a surface and not a void.
  const moon = ctx.createRadialGradient(ORIGIN_X + 150, ORIGIN_Y + 40, 20, ORIGIN_X + 150, ORIGIN_Y + 40, 420);
  moon.addColorStop(0, 'rgba(150, 220, 210, 0.18)');
  moon.addColorStop(0.5, 'rgba(90, 170, 165, 0.07)');
  moon.addColorStop(1, 'rgba(20, 60, 70, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(ORIGIN_X - 16, ORIGIN_Y - 30, BOARD_W + 32, BOARD_H + 46);

  // Long swell lines, spaced so they read as water at a glance and never as texture noise.
  ctx.save();
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 26; i += 1) {
    const y = ORIGIN_Y - 24 + i * 22;
    const phase = (now / 2600) + i * 0.7;
    ctx.beginPath();
    for (let x = ORIGIN_X - 14; x <= ORIGIN_X + BOARD_W + 14; x += 8) {
      const wave = Math.sin(x / 46 + phase) * 2.6 + Math.sin(x / 17 - phase * 1.4) * 0.8;
      if (x === ORIGIN_X - 14) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(180, 240, 220, 0.2)' : 'rgba(120, 200, 200, 0.1)';
    ctx.stroke();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ stone */

function topColors(tile) {
  if (tile.kind === 'high') return { top: P.highTop, side: P.highSide, seam: P.highSeam };
  if (tile.kind === 'walk') return { top: P.walkTop, side: P.walkSide, seam: P.walkSeam };
  return { top: P.lowTop, side: P.lowSide, seam: P.lowSeam };
}

function drawStone(ctx, tile, x, y, colors, lift) {
  const faceY = y - lift;

  // A block sits on the water, so it drops a shadow before it shows a face.
  ctx.fillStyle = 'rgba(2, 9, 8, 0.45)';
  roundRect(ctx, x + 3, faceY + 5, TILE - 2, TILE - 2, 3);
  ctx.fill();

  if (lift > 0) {
    const side = ctx.createLinearGradient(0, faceY + TILE, 0, faceY + TILE + lift);
    side.addColorStop(0, colors.side);
    side.addColorStop(1, 'rgba(3, 10, 9, 0.95)');
    ctx.fillStyle = side;
    ctx.fillRect(x + 2, faceY + TILE - 1, TILE - 4, lift + 1);
    ctx.strokeStyle = 'rgba(214, 238, 224, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 2, faceY + TILE - 0.5);
    ctx.lineTo(x + TILE - 2, faceY + TILE - 0.5);
    ctx.stroke();
  }

  const top = ctx.createLinearGradient(x, faceY, x + TILE, faceY + TILE);
  top.addColorStop(0, colors.top);
  top.addColorStop(0.55, colors.top);
  top.addColorStop(1, colors.side);
  ctx.fillStyle = top;
  roundRect(ctx, x + 0.5, faceY + 0.5, TILE - 1, TILE - 1, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(5, 14, 11, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bevel: lit along the top and left, cut along the bottom and right.
  ctx.save();
  roundRect(ctx, x + 0.5, faceY + 0.5, TILE - 1, TILE - 1, 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(226, 240, 228, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, faceY + 2);
  ctx.lineTo(x + TILE, faceY + 2);
  ctx.moveTo(x + 1, faceY + 1);
  ctx.lineTo(x + 1, faceY + TILE);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(4, 12, 10, 0.35)';
  ctx.beginPath();
  ctx.moveTo(x, faceY + TILE - 1);
  ctx.lineTo(x + TILE, faceY + TILE - 1);
  ctx.stroke();
  // The paving joint, inset, so a slab has a middle.
  ctx.strokeStyle = colors.seam;
  ctx.lineWidth = 1;
  roundRect(ctx, x + 7, faceY + 7, TILE - 14, TILE - 14, 1.5);
  ctx.stroke();
  ctx.restore();

  // Weathering: three specks a slab, placed by the slab's own coordinates so the
  // picture is the same on every run.
  ctx.save();
  roundRect(ctx, x + 1.5, faceY + 1.5, TILE - 3, TILE - 3, 2);
  ctx.clip();
  for (let i = 0; i < 3; i += 1) {
    const seed = (tile.x * 37 + tile.y * 61 + i * 17) % 100;
    const sx = x + 8 + ((seed * 53) % (TILE - 16));
    const sy = faceY + 8 + ((seed * 29) % (TILE - 16));
    ctx.fillStyle = i === 0 ? 'rgba(30, 44, 36, 0.16)' : 'rgba(232, 240, 228, 0.1)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3 + (seed % 4), 2 + (seed % 3), seed, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (tile.kind === 'high') {
    // High stone carries a carved corner mark: it is the ground that outlives the tide.
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 191, 116, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 10, faceY + 16);
    ctx.lineTo(x + 10, faceY + 10);
    ctx.lineTo(x + 16, faceY + 10);
    ctx.moveTo(x + TILE - 10, faceY + TILE - 16);
    ctx.lineTo(x + TILE - 10, faceY + TILE - 10);
    ctx.lineTo(x + TILE - 16, faceY + TILE - 10);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDrownedStone(ctx, tile, tide, now) {
  const x = tileX(tile);
  const y = tileY(tile) + tile.height * LIFT;
  const depth = Math.min(3, tide - (tile.height + 2));
  ctx.save();
  // Seen through the water, not floating on it: soft, blue, and dimmer with depth.
  const glass = ctx.createLinearGradient(x, y, x, y + TILE);
  glass.addColorStop(0, `rgba(120, 178, 168, ${Math.max(0.1, 0.3 - depth * 0.05)})`);
  glass.addColorStop(1, `rgba(40, 92, 96, ${Math.max(0.16, 0.4 - depth * 0.06)})`);
  ctx.fillStyle = glass;
  roundRect(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(159, 227, 208, 0.18)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 2.5, y + 2.5, TILE - 5, TILE - 5, 3);
  ctx.stroke();

  for (let i = 0; i < 2; i += 1) {
    const wy = y + 22 + i * 22;
    const phase = now / 1000 + tile.x * 0.9 + i * 1.7;
    ctx.beginPath();
    for (let px = x + 6; px < x + TILE - 6; px += 4) {
      ctx.lineTo(px, wy + Math.sin(px / 9 + phase) * 1.6);
    }
    ctx.strokeStyle = 'rgba(159, 227, 208, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPillar(ctx, tile) {
  const x = tileX(tile);
  const y = tileY(tile);
  const cx = x + TILE / 2;
  const base = y + TILE - 10;
  ctx.save();
  ctx.fillStyle = 'rgba(3, 10, 9, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, base + 3, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createLinearGradient(x + 12, 0, x + TILE - 12, 0);
  body.addColorStop(0, '#2f3a33');
  body.addColorStop(0.45, '#59655b');
  body.addColorStop(1, '#232c26');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx - 17, base);
  ctx.lineTo(cx - 14, base - 34);
  ctx.lineTo(cx + 13, base - 38);
  ctx.lineTo(cx + 17, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e7a6d';
  ctx.beginPath();
  ctx.ellipse(cx, base - 37, 14, 5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236, 228, 210, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 4, base - 8);
  ctx.lineTo(cx - 2, base - 26);
  ctx.stroke();
  ctx.restore();
}

function drawBellMark(ctx, tile) {
  const x = tileX(tile);
  const y = tileY(tile);
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 191, 116, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + TILE / 2, y + TILE / 2, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 191, 116, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + TILE / 2, y + TILE / 2, 27, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawGround(ctx, battle, now) {
  drawSea(ctx, now);

  // Water tiles are the sea; the stone is painted over it row by row so a raised
  // slab covers the slab behind it.
  for (let row = 0; row < HEIGHT; row += 1) {
    for (let col = 0; col < WIDTH; col += 1) {
      const tile = battle.board.at(col, row);
      if (tile.kind === 'water') continue;
      if (submerged(tile, battle.tide)) {
        drawDrownedStone(ctx, tile, battle.tide, now);
        continue;
      }
      const x = tileX(tile);
      const y = tileY(tile) + tile.height * LIFT;
      drawStone(ctx, tile, x, y, topColors(tile), tile.height * LIFT);
      if (tile.kind === 'pillar') drawPillar(ctx, tile);
      if (tile.x === battle.board.bellTile.x && tile.y === battle.board.bellTile.y) {
        drawBellMark(ctx, tile);
      }
    }
  }
  drawFoam(ctx, battle, now);

  const sun = ctx.createLinearGradient(ORIGIN_X, ORIGIN_Y, ORIGIN_X + BOARD_W, ORIGIN_Y + BOARD_H);
  sun.addColorStop(0, 'rgba(255, 226, 180, 0.09)');
  sun.addColorStop(0.45, 'rgba(255, 226, 180, 0.02)');
  sun.addColorStop(1, 'rgba(10, 40, 45, 0.16)');
  ctx.fillStyle = sun;
  ctx.fillRect(ORIGIN_X - 16, ORIGIN_Y - 30, BOARD_W + 32, BOARD_H + 46);
}

/** Where the sea meets stone, a lit edge: the coast the tide is working on. */
function drawFoam(ctx, battle, now) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const tile of battle.board.tiles) {
    if (tile.kind !== 'water') continue;
    const x = tileX(tile);
    const y = tileY(tile) + TILE;
    const edges = [
      { dx: 0, dy: -1, x1: x, y1: y - TILE, x2: x + TILE, y2: y - TILE },
      { dx: 0, dy: 1, x1: x, y1: y, x2: x + TILE, y2: y },
      { dx: -1, dy: 0, x1: x, y1: y - TILE, x2: x, y2: y },
      { dx: 1, dy: 0, x1: x + TILE, y1: y - TILE, x2: x + TILE, y2: y },
    ];
    for (const edge of edges) {
      const nx = tile.x + edge.dx;
      const ny = tile.y + edge.dy;
      if (!battle.board.inside(nx, ny)) continue;
      const neighbour = battle.board.at(nx, ny);
      if (neighbour.kind === 'water') continue;
      if (submerged(neighbour, battle.tide)) continue;
      const wobble = Math.sin(now / 800 + (tile.x + tile.y) * 0.9) * 1.1;
      ctx.strokeStyle = 'rgba(182, 239, 220, 0.35)';
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1 + wobble);
      ctx.lineTo(edge.x2, edge.y2 + wobble);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(182, 239, 220, 0.1)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1 + wobble);
      ctx.lineTo(edge.x2, edge.y2 + wobble);
      ctx.stroke();
      ctx.lineWidth = 2;
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ ranges */

function fillTile(ctx, tile, fill, edge, dash) {
  const x = tileX(tile) + 2;
  const y = tileY(tile) + 2;
  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, TILE - 4, TILE - 4, 2);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.setLineDash(dash ?? []);
    roundRect(ctx, x + 0.5, y + 0.5, TILE - 5, TILE - 5, 2);
    ctx.stroke();
  }
  ctx.restore();
}

function hatch(ctx, tile, color) {
  const x = tileX(tile) + 4;
  const y = tileY(tile) + 4;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, x, y, TILE - 8, TILE - 8, 2);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = -TILE; i < TILE * 2; i += 9) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + TILE, y + TILE);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRanges(ctx, battle, ui, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now / 420);

  if ((ui.mode === 'move' || ui.showMove) && battle.reachableMap) {
    for (const [, entry] of battle.reachableMap) {
      const { tile, cost } = entry;
      fillTile(ctx, tile, P.moveGlow, P.moveEdge, [5, 4]);
      const x = tileX(tile) + TILE - 15;
      const y = tileY(tile) + TILE - 9;
      ctx.save();
      ctx.font = '600 10px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(180, 240, 226, 0.75)';
      ctx.textAlign = 'right';
      ctx.fillText(String(cost), x, y);
      ctx.restore();
    }
  }

  if (ui.mode === 'target' || ui.mode === 'strike') {
    for (const tile of battle.board.tiles) {
      if (tile.kind === 'water') continue;
      const d = Math.abs(tile.x - (battle.active?.x ?? -9)) + Math.abs(tile.y - (battle.active?.y ?? -9));
      const unit = battle.active;
      if (!unit || d < unit.minRange || d > unit.maxRange) continue;
      hatch(ctx, tile, 'rgba(224, 115, 76, 0.16)');
      fillTile(ctx, tile, P.strikeGlow, P.strikeEdge);
    }
  }

  // Whoever is in reach is ringed in rust in every mode: the board should always say
  // who can be hit from where the chosen figure stands.
  for (const target of battle.targets) {
    if (ui.mode === 'ability' && battle.abilityTargets.some((t) => t.id === target.id || (t.x === target.x && t.y === target.y))) continue;
    const tile = battle.board.at(target.x, target.y);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 130, 88, ${0.35 + pulse * 0.45})`;
    ctx.lineWidth = 2.2;
    roundRect(ctx, tileX(tile) + 3, tileY(tile) + 3, TILE - 6, TILE - 6, 2);
    ctx.stroke();
    ctx.restore();
  }

  if (ui.mode === 'ability') {
    for (const tile of battle.abilityTargets) {
      fillTile(ctx, tile, P.abilityGlow, P.abilityEdge, [3, 3]);
    }
  }

  if (ui.hover && ui.mode === 'move') {
    const entry = battle.reachableMap?.get(`${ui.hover.x},${ui.hover.y}`);
    if (entry) {
      const path = [];
      let cursor = entry;
      let guard = 0;
      while (cursor && guard < 32) {
        path.unshift(cursor.tile);
        if (!cursor.from) break;
        cursor = battle.reachableMap.get(`${cursor.from.x},${cursor.from.y}`);
        guard += 1;
      }
      ctx.save();
      for (const step of path) {
        const c = tileCenter(step);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(111, 216, 189, 0.85)';
        ctx.fill();
      }
      const tile = battle.board.at(ui.hover.x, ui.hover.y);
      ctx.strokeStyle = 'rgba(190, 255, 240, 0.85)';
      ctx.lineWidth = 2;
      roundRect(ctx, tileX(tile) + 1.5, tileY(tile) + 1.5, TILE - 3, TILE - 3, 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ hazards */

export function drawHazards(ctx, battle, now) {
  for (const hazard of battle.hazards) {
    const tile = battle.board.at(hazard.x, hazard.y);
    const c = tileCenter(tile);
    if (hazard.kind === 'charge') {
      ctx.save();
      ctx.fillStyle = '#1a1510';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 8, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4b3a2a';
      roundRect(ctx, c.x - 8, c.y - 6, 16, 16, 3);
      ctx.fill();
      ctx.strokeStyle = '#8a6a45';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = P.ember;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x + 4, c.y - 6);
      ctx.quadraticCurveTo(c.x + 12, c.y - 14, c.x + 8, c.y - 20);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 176, 87, ${0.6 + 0.4 * Math.sin(now / 180)})`;
      ctx.beginPath();
      ctx.arc(c.x + 8, c.y - 21, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Burning stone: a cracked, glowing patch that fades as it cools.
      ctx.save();
      const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 30);
      glow.addColorStop(0, 'rgba(255, 176, 87, 0.42)');
      glow.addColorStop(1, 'rgba(194, 88, 42, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(c.x - 32, c.y - 32, 64, 64);
      ctx.strokeStyle = `rgba(255, 140, 70, ${0.35 + 0.3 * Math.sin(now / 240 + hazard.x)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(c.x - 14, c.y - 10);
      ctx.lineTo(c.x - 4, c.y + 2);
      ctx.lineTo(c.x + 6, c.y - 6);
      ctx.lineTo(c.x + 15, c.y + 8);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ header */

/**
 * The strip above the water: what this place is, how many rounds are left, and the
 * legend for the three colours the board uses. It is drawn on the canvas rather than
 * in the panel so a screenshot explains itself at a glance.
 */
export function drawFrameText(ctx, battle, now) {
  ctx.save();
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(236, 228, 210, 0.92)';
  ctx.font = '600 12px "Iowan Old Style", Palatino, Georgia, serif';
  ctx.fillText('THE DROWNED CAUSEWAY', 26, 36);

  ctx.letterSpacing = '1.2px';
  ctx.font = '600 9.5px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(120, 149, 138, 0.95)';
  const roundsLeft = Math.max(0, 8 - battle.round);
  const waterline = battle.tide >= 4 ? 'high water' : battle.tide >= 3 ? 'the road is under' : 'the road still holds';
  ctx.fillText(`${waterline.toUpperCase()} · ${roundsLeft} ROUND${roundsLeft === 1 ? '' : 'S'} LEFT`, 26, 54);

  const items = [
    ['MOVE', 'rgba(111, 216, 189, 0.9)'],
    ['STRIKE', 'rgba(224, 115, 76, 0.95)'],
    ['ART', 'rgba(230, 191, 116, 0.95)'],
  ];
  let x = 600;
  ctx.textAlign = 'left';
  for (const [label, color] of items) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 30, 9, 9);
    ctx.strokeStyle = 'rgba(6, 16, 13, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, 30.5, 8, 8);
    ctx.fillStyle = 'rgba(185, 179, 164, 0.85)';
    ctx.font = '600 9px ui-monospace, Menlo, monospace';
    ctx.fillText(label, x + 14, 39);
    x += 14 + ctx.measureText(label).width + 18;
  }

  // The tide line itself: five marks along the right edge, filled to the level.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(120, 149, 138, 0.9)';
  ctx.font = '600 9px ui-monospace, Menlo, monospace';
  ctx.fillText('TIDE', ORIGIN_X + BOARD_W + 8, 39);
  for (let i = 0; i < 4; i += 1) {
    const bx = ORIGIN_X + BOARD_W + 8 - 10 - (3 - i) * 13;
    ctx.fillStyle = i < battle.tide ? 'rgba(111, 216, 189, 0.85)' : 'rgba(40, 70, 62, 0.9)';
    ctx.fillRect(bx, 48, 10, 5);
  }
  ctx.restore();
}
