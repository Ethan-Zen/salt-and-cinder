// The drowned do not think, they remember: walk to the nearest living thing, hit it,
// and never stand on burning stone if the road offers anywhere else. The same plan
// that moves them is what the intent badge over their head is drawn from, so the
// player is never told a lie about the next turn.

import { distance, reachable, pathTo, standable } from './board.js';
import { damageOf, hurt, note, pushFx } from './battle.js';

function saltwatch(battle) {
  return battle.units.filter((u) => u.alive && u.side === 'salt');
}

function hazardAt(battle, x, y) {
  return battle.hazards.some((h) => h.x === x && h.y === y);
}

/** Where this drowned unit would go and who it would hit, from where everything stands. */
export function planFor(battle, unit) {
  if (!unit.alive) return null;
  const prey = saltwatch(battle);
  if (prey.length === 0) return null;

  const reach = reachable(battle.board, unit, battle.units, battle.tide);
  const spots = [{ tile: battle.board.at(unit.x, unit.y), cost: 0 }];
  for (const [, entry] of reach) spots.push(entry);

  let best = null;
  for (const spot of spots) {
    const tile = spot.tile;
    const standPenalty = hazardAt(battle, tile.x, tile.y) ? 6 : 0;
    for (const target of prey) {
      const d = Math.abs(tile.x - target.x) + Math.abs(tile.y - target.y);
      if (d < unit.minRange || d > unit.maxRange) continue;
      const damage = damageOf(battle, unit, target);
      const kill = target.hp <= damage ? 40 : 0;
      const score = kill + (unit.maxRange > 1 ? 8 : 0) - target.hp * 0.7 - damage - standPenalty - spot.cost * 0.2;
      if (!best || score > best.score) {
        best = { score, tile, target, damage, move: spot.cost > 0 };
      }
    }
  }
  if (best) return best;

  // Nothing in reach: close the distance, staying off the fire.
  let closest = null;
  for (const spot of spots) {
    const tile = spot.tile;
    const near = prey.reduce((min, target) => Math.min(min, distance(tile, target)), 99);
    const score = -near * 10 - spot.cost * 0.4 - (hazardAt(battle, tile.x, tile.y) ? 12 : 0);
    if (!closest || score > closest.score) closest = { score, tile, target: null, move: spot.cost > 0 };
  }
  return closest;
}

/** Every drowned unit's plan, keyed by id, for the badges and for the enemy turn. */
export function readIntents(battle) {
  const intents = {};
  for (const unit of battle.units) {
    if (!unit.alive || unit.side !== 'drowned' || unit.stationary) continue;
    const plan = planFor(battle, unit);
    if (!plan) continue;
    intents[unit.id] = {
      target: plan.target ? plan.target.id : null,
      damage: plan.damage ?? 0,
      willMove: Boolean(plan.move),
    };
  }
  return intents;
}

/**
 * Run one drowned activation: walk the plan's path, then hit what it planned to hit.
 * Movement is left to the caller's animation (the unit's position is set at once, the
 * frame follows the path), so the beat between walk and strike is the loop's job.
 */
export function runEnemyTurn(battle) {
  const unit = battle.active;
  const plan = planFor(battle, unit);
  if (!plan) {
    battle.anim = { kind: 'beat', dur: 300, t: 0 };
    return { moved: false, struck: false };
  }

  const moved = plan.move && plan.tile && (plan.tile.x !== unit.x || plan.tile.y !== unit.y);
  if (moved) {
    const map = reachable(battle.board, unit, battle.units, battle.tide);
    const entry = map.get(`${plan.tile.x},${plan.tile.y}`);
    const path = entry ? pathTo(map, plan.tile) : [plan.tile];
    unit.x = plan.tile.x;
    unit.y = plan.tile.y;
    unit.facing = -1;
    battle.anim = { kind: 'walk', unitId: unit.id, path, dur: Math.min(380, 80 * Math.max(1, path.length)), t: 0 };
    battle.pending = plan.target ? { attackerId: unit.id, targetId: plan.target.id } : null;
  } else if (plan.target) {
    strikeNow(battle, unit, plan.target);
  } else {
    battle.anim = { kind: 'beat', dur: 300, t: 0 };
  }

  // A snare is spent once its turn comes round.
  unit.snared = false;
  return { moved, struck: Boolean(plan.target) };
}

export function strikeNow(battle, attacker, target) {
  const damage = damageOf(battle, attacker, target);
  pushFx(battle, { kind: 'strike', from: { x: attacker.x, y: attacker.y }, to: { x: target.x, y: target.y }, life: 420 });
  hurt(battle, target, damage, attacker.name);
  note(battle, `${attacker.name} hits ${target.name} for ${damage}.`);
  return damage;
}

export { standable };
