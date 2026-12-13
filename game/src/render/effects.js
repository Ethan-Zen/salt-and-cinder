// The half-second after something happens: the arc of a strike, the number that
// lands and floats, the ring of a blast, the toll that rolls across the water.
// Every effect is timed from the moment the battle stamped on it, so a played turn
// and a staged screenshot show the same shapes.

import { PALETTE as P } from './palette.js';
import { tileCenter, tileX, tileY } from './terrain.js';
import { distance } from '../rules/board.js';

function elapsed(fx, now) {
  if (typeof fx.age === 'number') return fx.age;
  if (fx.born == null) return 0;
  return now - fx.born;
}

function easeOut(t) {
  return 1 - (1 - t) * (1 - t);
}

function centerOf(battle, x, y) {
  return tileCenter(battle.board.at(x, y));
}

function label(ctx, text, x, y, size, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px ui-monospace, "SF Mono", Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4, 12, 10, 0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawFx(ctx, battle, now) {
  for (const fx of battle.fx) {
    const age = elapsed(fx, now);
    if (age > fx.life) continue;
    const t = Math.min(1, age / fx.life);
    const c = centerOf(battle, fx.x ?? 0, fx.y ?? 0);

    if (fx.kind === 'damage') {
      const rise = easeOut(Math.min(1, age / 700)) * 30;
      const fade = age < 520 ? 1 : 1 - (age - 520) / (fx.life - 520);
      const scale = age < 120 ? 0.7 + (age / 120) * 0.45 : 1.15 - Math.min(0.15, (age - 120) / 900);
      ctx.save();
      ctx.translate(c.x, c.y - 26 - rise);
      ctx.scale(scale, scale);
      label(ctx, fx.text, 0, 0, 21, fx.source?.includes('tide') ? '#9fe3d0' : '#ffd9a8', Math.max(0, fade));
      ctx.restore();
    } else if (fx.kind === 'strike') {
      const from = centerOf(battle, fx.from.x, fx.from.y);
      const to = centerOf(battle, fx.to.x, fx.to.y);
      const head = {
        x: from.x + (to.x - from.x) * Math.min(1, t * 2.1),
        y: from.y + (to.y - from.y) * Math.min(1, t * 2.1) - 16,
      };
      ctx.save();
      ctx.globalAlpha = 1 - t * 0.9;
      const grad = ctx.createLinearGradient(from.x, from.y - 16, to.x, to.y - 16);
      grad.addColorStop(0, 'rgba(255, 236, 190, 0.1)');
      grad.addColorStop(0.6, 'rgba(255, 210, 150, 0.95)');
      grad.addColorStop(1, 'rgba(255, 140, 80, 0.2)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4 - t * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y - 16);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
      if (t > 0.35) {
        ctx.translate(to.x, to.y - 18);
        ctx.rotate(t * 1.2);
        ctx.strokeStyle = 'rgba(255, 220, 170, 0.9)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i += 1) {
          const angle = (i / 6) * Math.PI * 2;
          const r = 8 + t * 16;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * 5, Math.sin(angle) * 5);
          ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (fx.kind === 'blast') {
      const r = 14 + easeOut(t) * 58;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = fx.tint === 'ember' ? 'rgba(255, 176, 87, 0.95)' : 'rgba(255, 214, 160, 0.95)';
      ctx.lineWidth = 5 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.stroke();
      const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, r);
      glow.addColorStop(0, 'rgba(255, 176, 87, 0.55)');
      glow.addColorStop(1, 'rgba(194, 88, 42, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (fx.kind === 'toll' || fx.kind === 'tide') {
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.7;
      ctx.strokeStyle = fx.kind === 'toll' ? 'rgba(230, 191, 116, 0.9)' : 'rgba(159, 227, 208, 0.85)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i += 1) {
        const rt = Math.max(0, t - i * 0.18);
        if (rt <= 0) continue;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 20 + easeOut(rt) * 70, 14 + easeOut(rt) * 46, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx.kind === 'heal' || fx.kind === 'set') {
      const rise = easeOut(t) * 22;
      label(ctx, fx.text ?? '·', c.x, c.y - 34 - rise, 18, fx.kind === 'heal' ? '#9be8c8' : '#e6bf74', 1 - t * 0.85);
    } else if (fx.kind === 'ward') {
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = 'rgba(236, 228, 210, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(c.x, c.y - 26, 26 + t * 6, Math.PI * 0.15, Math.PI * 0.85, true);
      ctx.stroke();
      ctx.restore();
    } else if (fx.kind === 'fall') {
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.7;
      ctx.fillStyle = 'rgba(6, 14, 12, 0.55)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 4, 20 + t * 8, 8 + t * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (fx.kind === 'hook') {
      const from = centerOf(battle, fx.from.x, fx.from.y);
      const to = centerOf(battle, fx.to.x, fx.to.y);
      ctx.save();
      ctx.globalAlpha = 1 - t * 0.8;
      ctx.strokeStyle = 'rgba(236, 228, 210, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y - 18);
      ctx.lineTo(to.x, to.y - 18);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** A short shake for blasts and tolls, in pixels, faded by how long ago it fired. */
export function shakeOf(battle, now) {
  let shake = 0;
  for (const fx of battle.fx) {
    if (fx.kind !== 'blast' && fx.kind !== 'toll') continue;
    const age = elapsed(fx, now);
    if (age > 320) continue;
    shake = Math.max(shake, 4 * (1 - age / 320));
  }
  return shake;
}

export { tileX, tileY };
