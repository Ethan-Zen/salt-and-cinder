// Boot, input and the loop. The battle object holds the rules; this file only turns a
// click into a rule, an animation clock into a frame, and the end of a turn into the
// next one. Everything it draws is the game's own state, which is why a screenshot
// can be taken of a position rather than of a mock-up.

import {
  abilityReady,
  begin,
  createBattle,
  moveActiveTo,
  select,
  strike,
  targetsFor,
  useAbility,
  wait,
  advance,
} from './rules/battle.js';
import { readIntents, runEnemyTurn, strikeNow } from './rules/ai.js';
import { renderScene } from './render/scene.js';
import { tileCenter } from './render/terrain.js';
import { initHud, renderHud } from './ui/hud.js';
import { hideOverlay, showResult, showTitle } from './ui/screens.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const VIEW_W = 900;
const VIEW_H = 700;

const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = VIEW_W * dpr;
canvas.height = VIEW_H * dpr;
canvas.style.width = `${VIEW_W}px`;
canvas.style.height = `${VIEW_H}px`;
ctx.scale(dpr, dpr);

const ui = { mode: 'idle', hover: null, pointer: { x: 0, y: 0 } };
let battle = createBattle();
let dirty = true;
let lastFrame = 0;
let resultShown = false;

function markDirty() {
  dirty = true;
}

/** The tile under the pointer, by distance to tile centres: raised slabs still pick true. */
function pickTile(px, py) {
  let best = null;
  let bestDistance = Infinity;
  for (const tile of battle.board.tiles) {
    if (tile.kind === 'water') continue;
    const centre = tileCenter(tile);
    const d = Math.hypot(centre.x - px, centre.y - py);
    if (d < bestDistance) {
      bestDistance = d;
      best = tile;
    }
  }
  return bestDistance <= 36 ? best : null;
}

function unitOn(tile) {
  if (!tile) return null;
  return battle.units.find((u) => u.alive && u.x === tile.x && u.y === tile.y) ?? null;
}

/* ---------------------------------------------------------------- the turn loop */

function finishAnim() {
  const anim = battle.anim;
  battle.anim = null;
  if (!anim) return;

  if (anim.kind === 'intro') {
    if (battle.active?.side === 'drowned') {
      runEnemyTurn(battle);
      markDirty();
    }
    return;
  }

  if (anim.kind === 'walk') {
    if (battle.pending) {
      const attacker = battle.units.find((u) => u.id === battle.pending.attackerId);
      const target = battle.units.find((u) => u.id === battle.pending.targetId);
      battle.pending = null;
      if (attacker && target && target.alive) strikeNow(battle, attacker, target);
      battle.anim = { kind: 'beat', dur: 520, t: 0 };
      markDirty();
      return;
    }
    if (battle.active?.side === 'drowned') {
      battle.anim = { kind: 'beat', dur: 260, t: 0 };
    }
    return;
  }

  if (anim.kind === 'beat') {
    if (battle.outcome) {
      markDirty();
      return;
    }
    advance(battle);
    // The next activation decides the mode, not the one that just ended: an enemy
    // turn leaving the mode on 'idle' used to swallow the player's first click.
    ui.mode = battle.active?.side === 'salt' ? 'move' : 'idle';
    markDirty();
  }
}

function frame(now) {
  const dt = lastFrame ? Math.min(60, now - lastFrame) : 16;
  lastFrame = now;

  if (battle.anim && !battle.frozen) {
    battle.anim.t += dt;
    if (battle.anim.t >= battle.anim.dur) finishAnim();
  }

  renderScene(ctx, battle, ui, battle.frozen ? 0 : now);

  if (dirty) {
    battle.intents = readIntents(battle);
    renderHud(battle, ui);
    dirty = false;
  }

  if (battle.outcome && !resultShown && !battle.anim) {
    resultShown = true;
    showResult(battle, restart);
  }

  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------- input */

function toLocal(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function click(event) {
  if (battle.frozen || battle.anim || battle.outcome) return;
  const point = toLocal(event);
  const tile = pickTile(point.x, point.y);
  if (!tile) return;
  const unit = unitOn(tile);
  const active = battle.active;

  if (!active || active.side !== 'salt') return;

  if (ui.mode === 'ability') {
    const valid = battle.abilityTargets.some((t) => (t.x === tile.x && t.y === tile.y) || t.id === unit?.id);
    if (valid) {
      useAbility(battle, unit && unit.side === 'drowned' ? unit : tile);
      ui.mode = 'done';
      markDirty();
      return;
    }
    ui.mode = 'target';
    markDirty();
    return;
  }

  if (unit && unit.side === 'drowned') {
    if (battle.targets.some((t) => t.id === unit.id)) {
      strike(battle, unit);
      ui.mode = 'done';
      markDirty();
      return;
    }
    // Inspect: the card shows what it means to do, and the ranges go away.
    battle.selected = unit;
    ui.mode = 'inspect';
    markDirty();
    return;
  }

  if (unit && unit.id === active.id) {
    select(battle, active);
    ui.mode = 'move';
    markDirty();
    return;
  }

  if (ui.mode === 'move' && battle.reachableMap.has(`${tile.x},${tile.y}`)) {
    if (moveActiveTo(battle, tile)) {
      ui.mode = 'target';
      markDirty();
    }
  }
}

function key(event) {
  if (event.key === 'r' || event.key === 'R') {
    restart();
    return;
  }
  if (battle.frozen || battle.outcome) return;
  if (event.key === ' ') {
    event.preventDefault();
    if (battle.active?.side === 'salt' && !battle.anim) {
      wait(battle);
      ui.mode = 'done';
      markDirty();
    }
  }
  if (event.key === 'Escape' && battle.active?.side === 'salt') {
    ui.mode = battle.moved ? 'target' : 'move';
    battle.selected = battle.active;
    markDirty();
  }
}

/* ---------------------------------------------------------------- boot */

function restart() {
  hideOverlay();
  battle = createBattle();
  resultShown = false;
  ui.mode = 'move';
  ui.hover = null;
  begin(battle);
  markDirty();
}

function start() {
  restart();
}

initHud();
canvas.addEventListener('mousemove', (event) => {
  if (battle.frozen) return;
  const point = toLocal(event);
  const tile = pickTile(point.x, point.y);
  if ((tile?.x ?? null) !== (ui.hover?.x ?? null) || (tile?.y ?? null) !== (ui.hover?.y ?? null)) {
    ui.hover = tile;
    markDirty();
  }
});
canvas.addEventListener('click', click);
document.getElementById('btnAct').addEventListener('click', () => {
  if (battle.anim || battle.acted) return;
  const target = battle.targets.slice().sort((a, b) => a.hp - b.hp)[0];
  if (target) {
    strike(battle, target);
    ui.mode = 'done';
    markDirty();
  }
});
document.getElementById('btnAbility').addEventListener('click', () => {
  const active = battle.active;
  if (!active || active.side !== 'salt' || battle.acted || !abilityReady(active) || battle.anim) return;
  if (active.ability.id === 'brace') {
    useAbility(battle, null);
    ui.mode = 'done';
    markDirty();
    return;
  }
  ui.mode = 'ability';
  markDirty();
});
document.getElementById('btnWait').addEventListener('click', () => {
  if (battle.active?.side === 'salt' && !battle.anim && !battle.acted) {
    wait(battle);
    ui.mode = 'done';
    markDirty();
  }
});
window.addEventListener('keydown', key);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  // A screenshot is a real position: the staging module puts the battle into it and
  // the same renderer draws it, frozen at one instant so the frame is reproducible.
  import('./stage.js').then(({ applyShot }) => {
    applyShot(battle, shot, ui);
    battle.frozen = true;
    dirty = true;
    document.getElementById('overlay').hidden = true;
    requestAnimationFrame(frame);
  });
} else {
  requestAnimationFrame(frame);
  showTitle(start);
}

export { battle };
