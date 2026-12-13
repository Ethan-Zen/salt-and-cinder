// One frame of the board: the water, the stone, the ranges the chosen unit is
// showing, then every figure sorted by the row it stands in so the near ones
// overlap the far ones, then the numbers and rings that explain what just happened.

import { PALETTE as P, TYPO, sideColor } from './palette.js';
import { drawFrameText, drawGround, drawHazards, drawRanges, tileCenter, tileX, tileY, TILE } from './terrain.js';
import { drawBase, drawFigure } from './figures.js';
import { drawFx, shakeOf } from './effects.js';

function healthBar(ctx, unit) {
  const width = 42;
  const x = -width / 2;
  const y = unit.art === 'bell' ? -88 : -58;
  const ratio = Math.max(0, unit.hp / unit.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 10, 0.8)';
  ctx.fillRect(x - 1, y - 1, width + 2, 6);
  ctx.fillStyle = 'rgba(40, 60, 54, 0.9)';
  ctx.fillRect(x, y, width, 4);
  const color = unit.side === 'salt' ? P.salt : unit.side === 'bell' ? P.gold : P.rust;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * ratio, 4);
  ctx.strokeStyle = 'rgba(236, 228, 210, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 3);

  const armor = unit.armor + unit.armorBuff;
  ctx.font = '600 9px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(236, 228, 210, 0.62)';
  ctx.fillText(`${unit.hp}`, 0, y - 4);
  if (armor > 0) {
    for (let i = 0; i < Math.min(4, armor); i += 1) {
      ctx.fillStyle = 'rgba(230, 191, 116, 0.85)';
      ctx.fillRect(x + width + 3 + i * 5, y + 1, 3, 3);
    }
  }
  if (unit.snared) {
    ctx.fillStyle = P.boneDim;
    ctx.beginPath();
    ctx.arc(x - 6, y + 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function intentBadge(ctx, unit, plan, now) {
  if (!plan) return;
  const y = -72;
  const strike = plan.target != null;
  ctx.save();
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(now / 500);
  ctx.fillStyle = strike ? 'rgba(224, 115, 76, 0.92)' : 'rgba(224, 115, 76, 0.5)';
  ctx.beginPath();
  ctx.arc(0, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 18, 15, 0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = '#1b0f0a';
  ctx.lineWidth = 2;
  if (strike) {
    ctx.beginPath();
    ctx.moveTo(-4, y - 4);
    ctx.lineTo(4, y + 4);
    ctx.moveTo(4, y - 4);
    ctx.lineTo(-4, y + 4);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, y - 3);
    ctx.lineTo(1, y);
    ctx.lineTo(-4, y + 3);
    ctx.moveTo(1, y - 3);
    ctx.lineTo(6, y);
    ctx.lineTo(1, y + 3);
    ctx.stroke();
  }
  ctx.restore();
}

function walkPosition(battle, unit, now) {
  const anim = battle.anim;
  if (!anim || anim.kind !== 'walk' || anim.unitId !== unit.id) {
    return tileCenter(battle.board.at(unit.x, unit.y));
  }
  const t = Math.min(1, anim.t / anim.dur);
  const steps = anim.path.length;
  if (steps === 0) return tileCenter(battle.board.at(unit.x, unit.y));
  const along = t * steps;
  const index = Math.min(steps - 1, Math.floor(along));
  const frac = along - index;
  const a = tileCenter(anim.path[index]);
  const b = tileCenter(anim.path[Math.min(steps - 1, index + 1)]);
  const bob = Math.sin(frac * Math.PI) * 4;
  return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac - bob };
}

export function renderScene(ctx, battle, ui, now) {
  ctx.clearRect(0, 0, 900, 700);
  const shake = battle.frozen ? 0 : shakeOf(battle, now);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.sin(now / 20) * shake) / 2, (Math.cos(now / 17) * shake) / 2);
  }

  drawGround(ctx, battle, now);
  drawRanges(ctx, battle, ui, now);
  drawHazards(ctx, battle, now);

  const units = battle.units
    .filter((unit) => unit.alive || unit.art === 'bell')
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x);

  for (const unit of units) {
    const pos = walkPosition(battle, unit, now);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    drawBase(ctx, unit, now, battle.active?.id === unit.id);
    ctx.scale(1.04, 1.04);
    if (!unit.alive) {
      ctx.globalAlpha = 0.18;
      drawFigure(ctx, unit, now);
      ctx.globalAlpha = 1;
    } else {
      const halo = ctx.createRadialGradient(0, -22, 4, 0, -22, 40);
      halo.addColorStop(0, 'rgba(3, 10, 8, 0.42)');
      halo.addColorStop(1, 'rgba(3, 10, 8, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -22, 40, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(0, -26, 6, 0, -26, 40);
      glow.addColorStop(0, `${sideColor(unit.side)}44`);
      glow.addColorStop(1, `${sideColor(unit.side)}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -26, 40, 0, Math.PI * 2);
      ctx.fill();
      drawFigure(ctx, unit, now);
      healthBar(ctx, unit);
      if (unit.side === 'drowned') intentBadge(ctx, unit, battle.intents?.[unit.id], now);
    }
    ctx.restore();
  }

  drawFx(ctx, battle, now);

  // Fog of the place itself: a dark edge so the eye stays on the stone.
  const vignette = ctx.createRadialGradient(450, 360, 320, 450, 360, 600);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(3, 9, 8, 0.24)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 900, 700);

  drawFrameText(ctx, battle, now);
  ctx.restore();
  return { tileX, tileY, TILE, tileCenter };
}

export { TYPO, sideColor };
