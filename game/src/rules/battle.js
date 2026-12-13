// The fight on the causeway: initiative, movement, strikes, the four arts, the
// hazards they leave, the tide that eats the road and the bell that ends it. Every
// rule is a plain function over the battle object, so a position can be built by
// hand (the screenshots do exactly that) and played forward by the same code.

import {
  buildBoard,
  distance,
  nearestStandable,
  pathTo,
  reachable,
  ring,
  standable,
  submerged,
} from './board.js';
import { createUnits, statsOf } from './units.js';

export const ROUNDS = 8;
/** Tide at the top of each round, 1-indexed: the low road goes at V, the lanes at VII. */
export const TIDE_BY_ROUND = [0, 1, 1, 2, 2, 3, 3, 4, 4];
export const TIDE_MAX = 4;

export function createBattle() {
  return {
    board: buildBoard(),
    units: createUnits(),
    round: 0,
    tide: 1,
    queue: [],
    queueIndex: -1,
    active: null,
    selected: null,
    mode: 'idle',
    reachableMap: new Map(),
    targets: [],
    abilityTargets: [],
    moved: false,
    acted: false,
    hazards: [],
    fx: [],
    log: [],
    outcome: null,
    reason: '',
    anim: null,
    frozen: false,
    tolls: 0,
  };
}

/* ------------------------------------------------------------------ helpers */

export function unitAt(battle, x, y) {
  return battle.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function enemiesOf(battle, side) {
  return battle.units.filter((u) => u.alive && u.side !== side && u.side !== 'bell');
}

export function tileOf(battle, unit) {
  return battle.board.at(unit.x, unit.y);
}

/** Adjacent allies of `side` standing beside `target`: two or more is a flank. */
export function flankCount(battle, target, side) {
  let count = 0;
  for (const unit of battle.units) {
    if (!unit.alive || unit.side !== side) continue;
    if (distance(unit, target) === 1) count += 1;
  }
  return count;
}

/** Damage one unit would do to another from where each stands right now. */
export function damageOf(battle, attacker, defender) {
  const from = tileOf(battle, attacker);
  const to = tileOf(battle, defender);
  let damage = attacker.damage;
  if (from.height > to.height) damage += 1; // the high side of the road hits harder
  if (from.height < to.height) damage -= 1;
  if (defender.side !== 'bell' && flankCount(battle, defender, attacker.side) >= 2) damage += 2;
  damage -= defender.armor + defender.armorBuff;
  return Math.max(1, damage);
}

export function pushFx(battle, entry) {
  battle.fx.push({ born: entry.born ?? null, life: 900, ...entry });
}

export function note(battle, text) {
  battle.log.push(text);
}

/* ------------------------------------------------------------------ targeting */

export function reachableFor(battle, unit) {
  if (!unit) return new Map();
  return reachable(battle.board, unit, battle.units, battle.tide);
}

export function targetsFor(battle, unit) {
  if (!unit) return [];
  const range = statsOf(unit);
  return battle.units.filter((other) => {
    if (!other.alive || other.id === unit.id) return false;
    if (other.side === unit.side) return false;
    if (other.side === 'bell' && unit.side === 'bell') return false;
    const d = distance(unit, other);
    return d >= range.min && d <= range.max;
  });
}

export function abilityTilesFor(battle, unit) {
  if (!unit || !unit.ability) return [];
  const ability = unit.ability;
  if (ability.id === 'brace') return [];
  if (ability.id === 'charge') {
    return battle.board.tiles.filter((tile) => {
      if (distance(unit, tile) > ability.range) return false;
      if (distance(unit, tile) === 0) return false;
      if (!standable(battle.board, tile, battle.tide)) return false;
      return unitAt(battle, tile.x, tile.y) === null;
    });
  }
  if (ability.id === 'hook') {
    return battle.units.filter((u) => u.alive && u.side === 'drowned' && distance(unit, u) <= ability.range && distance(unit, u) >= 1);
  }
  if (ability.id === 'cinderfall') {
    return battle.board.tiles.filter((t) => distance(unit, t) <= ability.range && t.kind !== 'water');
  }
  return [];
}

export function abilityReady(unit) {
  return Boolean(unit && unit.ability && unit.cooldown === 0);
}

/* ------------------------------------------------------------------ the turn */

export function begin(battle) {
  battle.round = 0;
  note(battle, 'The saltwatch lands at the west steps. The bell is already ringing.');
  beginRound(battle);
}

export function beginRound(battle) {
  battle.round += 1;
  battle.tide = TIDE_BY_ROUND[Math.min(battle.round, ROUNDS)];

  // The tide takes the low stone first: anything standing in it is shoved to dry
  // ground and lashed for its trouble.
  for (const unit of battle.units) {
    if (!unit.alive || unit.side === 'bell') continue;
    const tile = tileOf(battle, unit);
    if (!submerged(tile, battle.tide)) continue;
    const safe = nearestStandable(battle.board, battle.units, unit, battle.tide);
    unit.x = safe.x;
    unit.y = safe.y;
    pushFx(battle, { kind: 'tide', x: safe.x, y: safe.y });
    hurt(battle, unit, 4, 'the tide');
    note(battle, `The tide takes ${unit.name} and drags them to higher stone.`);
  }

  for (const unit of battle.units) {
    unit.armorBuff = 0;
    if (unit.cooldown > 0) unit.cooldown -= 1;
    if (unit.side === 'salt') unit.shield = false;
  }

  battle.queue = battle.units
    .filter((u) => u.alive && !u.stationary)
    .sort((a, b) => (b.speed - a.speed) || (a.side === 'salt' ? -1 : 1) || a.id.localeCompare(b.id));
  battle.queueIndex = -1;
  battle.tolls = 0;
  advance(battle);
}

export function advance(battle) {
  if (battle.outcome) return;
  for (;;) {
    battle.queueIndex += 1;
    if (battle.queueIndex >= battle.queue.length) {
      endRound(battle);
      return;
    }
    const unit = battle.queue[battle.queueIndex];
    if (!unit.alive || unit.stationary) continue;
    battle.active = unit;
    battle.moved = false;
    battle.acted = false;
    battle.anim = null;
    if (unit.side === 'salt') {
      select(battle, unit);
      battle.mode = 'move';
      battle.reachableMap = reachableFor(battle, unit);
      battle.targets = targetsFor(battle, unit);
      battle.abilityTargets = abilityReady(unit) ? abilityTilesFor(battle, unit) : [];
    } else {
      battle.selected = null;
      battle.mode = 'enemy';
      battle.reachableMap = new Map();
      battle.targets = [];
      battle.abilityTargets = [];
      battle.anim = { kind: 'intro', dur: 460, t: 0 };
    }
    return;
  }
}

export function endRound(battle) {
  // Charges set by the powderwright go off when the round turns.
  const charges = battle.hazards.filter((h) => h.kind === 'charge');
  for (const charge of charges) {
    pushFx(battle, { kind: 'blast', x: charge.x, y: charge.y });
    for (const unit of battle.units) {
      if (!unit.alive || unit.side !== 'drowned') continue;
      if (distance(unit, charge) > 1) continue;
      hurt(battle, unit, 8, 'the charge');
    }
    note(battle, 'The powder charge takes the stones.');
  }
  battle.hazards = battle.hazards.filter((h) => h.kind !== 'charge');

  // Embers cool one step each round.
  for (const ember of battle.hazards) {
    if (ember.kind === 'ember') ember.life -= 1;
  }
  battle.hazards = battle.hazards.filter((h) => h.kind !== 'ember' || h.life > 0);

  if (checkOutcome(battle)) return;

  const bell = battle.units.find((u) => u.id === 'bell');
  if (bell && bell.alive && (battle.round === 3 || battle.round === 6)) {
    tollBell(battle, bell);
  }

  if (battle.round >= ROUNDS) {
    battle.outcome = 'defeat';
    battle.reason = 'The tide closed the causeway with the bell still ringing.';
    return;
  }
  beginRound(battle);
}

export function tollBell(battle, bell) {
  pushFx(battle, { kind: 'toll', x: bell.x, y: bell.y });
  const spot = battle.board.tiles
    .filter((t) => standable(battle.board, t, battle.tide) && unitAt(battle, t.x, t.y) === null)
    .filter((t) => distance(t, bell) <= 3)
    .sort((a, b) => distance(a, bell) - distance(b, bell))[0];
  if (spot) {
    const husk = battle.units.find((u) => u.id === 'husk-c');
    if (!husk) {
      battle.units.push({
        id: 'husk-c',
        name: 'Bell-sworn Husk',
        role: 'Husk',
        art: 'husk',
        side: 'drowned',
        x: spot.x,
        y: spot.y,
        hp: 12,
        maxHp: 12,
        move: 4,
        minRange: 1,
        maxRange: 1,
        damage: 5,
        armor: 0,
        armorBuff: 0,
        speed: 7,
        cooldown: 0,
        snared: false,
        alive: true,
        facing: -1,
      });
      battle.queue.push(battle.units[battle.units.length - 1]);
      note(battle, 'The bell tolls and something climbs out of the water.');
    }
  }
}

/* ------------------------------------------------------------------ damage */

export function hurt(battle, target, amount, source) {
  if (!target.alive) return 0;
  target.hp = Math.max(0, target.hp - amount);
  pushFx(battle, { kind: 'damage', x: target.x, y: target.y, text: `-${amount}`, source });
  if (target.hp === 0) {
    target.alive = false;
    pushFx(battle, { kind: 'fall', x: target.x, y: target.y });
    note(battle, `${target.name} goes down.`);
  }
  return amount;
}

export function heal(battle, target, amount) {
  target.hp = Math.min(target.maxHp, target.hp + amount);
  pushFx(battle, { kind: 'heal', x: target.x, y: target.y, text: `+${amount}` });
}

/* ------------------------------------------------------------------ actions */

export function select(battle, unit) {
  battle.selected = unit;
  battle.reachableMap = unit.side === 'salt' ? reachableFor(battle, unit) : new Map();
  battle.targets = targetsFor(battle, unit);
  battle.abilityTargets = abilityReady(unit) && unit.side === 'salt' ? abilityTilesFor(battle, unit) : [];
  battle.mode = unit.side === 'salt' && unit.id === battle.active?.id ? 'move' : 'idle';
}

export function moveActiveTo(battle, tile) {
  const unit = battle.active;
  if (!unit || unit.side !== 'salt' || battle.moved) return false;
  const entry = battle.reachableMap.get(`${tile.x},${tile.y}`);
  if (!entry) return false;
  const path = pathTo(battle.reachableMap, tile);
  unit.x = tile.x;
  unit.y = tile.y;
  unit.facing = 1;
  battle.moved = true;
  battle.mode = 'target';
  battle.anim = { kind: 'walk', unitId: unit.id, path, dur: Math.min(420, 90 * Math.max(1, path.length)), t: 0 };
  battle.targets = targetsFor(battle, unit);
  battle.abilityTargets = abilityReady(unit) ? abilityTilesFor(battle, unit) : [];
  return true;
}

export function strike(battle, target) {
  const unit = battle.active;
  if (!unit || battle.acted) return false;
  if (!battle.targets.some((t) => t.id === target.id)) return false;
  const damage = damageOf(battle, unit, target);
  pushFx(battle, { kind: 'strike', from: { x: unit.x, y: unit.y }, to: { x: target.x, y: target.y } });
  hurt(battle, target, damage, unit.name);
  note(battle, `${unit.name} strikes ${target.name} for ${damage}.`);
  battle.acted = true;
  battle.mode = 'done';
  battle.anim = { kind: 'beat', dur: 520, t: 0 };
  checkOutcome(battle);
  return true;
}

export function useAbility(battle, target) {
  const unit = battle.active;
  if (!unit || battle.acted || !abilityReady(unit)) return false;
  const ability = unit.ability;

  if (ability.id === 'brace') {
    unit.armorBuff = 3;
    unit.shield = true;
    pushFx(battle, { kind: 'ward', x: unit.x, y: unit.y });
    for (const ally of battle.units) {
      if (ally.side !== 'salt' || !ally.alive || ally.id === unit.id) continue;
      if (distance(ally, unit) > 1) continue;
      ally.armorBuff = 3;
      ally.shield = true;
      pushFx(battle, { kind: 'ward', x: ally.x, y: ally.y });
    }
    note(battle, `${unit.name} braces the line.`);
  } else if (ability.id === 'hook' && target) {
    if (!abilityTilesFor(battle, unit).some((t) => t.id === target.id)) return false;
    pushFx(battle, { kind: 'hook', from: { x: unit.x, y: unit.y }, to: { x: target.x, y: target.y } });
    hurt(battle, target, 3, 'the hook');
    if (target.alive) {
      for (let step = 0; step < 2; step += 1) {
        const dx = Math.sign(unit.x - target.x);
        const dy = Math.sign(unit.y - target.y);
        const spot = battle.board.at(target.x + dx, target.y + dy);
        if (!spot || !standable(battle.board, spot, battle.tide) || unitAt(battle, spot.x, spot.y)) break;
        target.x = spot.x;
        target.y = spot.y;
      }
      target.snared = true;
      note(battle, `${unit.name} drags ${target.name} two stones closer.`);
    }
  } else if (ability.id === 'charge' && target) {
    if (!abilityTilesFor(battle, unit).some((t) => t.x === target.x && t.y === target.y)) return false;
    battle.hazards.push({ kind: 'charge', x: target.x, y: target.y, life: 1 });
    pushFx(battle, { kind: 'set', x: target.x, y: target.y });
    note(battle, `${unit.name} sets a charge at the stones.`);
  } else if (ability.id === 'cinderfall' && target) {
    if (distance(unit, target) > ability.range) return false;
    pushFx(battle, { kind: 'blast', x: target.x, y: target.y, tint: 'ember' });
    for (const foe of battle.units) {
      if (!foe.alive || foe.side !== 'drowned') continue;
      if (distance(foe, target) > 1) continue;
      hurt(battle, foe, 5, 'cinderfall');
    }
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const tile = battle.board.at(target.x + dx, target.y + dy);
        if (!tile || tile.kind === 'water') continue;
        if (battle.hazards.some((h) => h.x === tile.x && h.y === tile.y && h.kind === 'ember')) continue;
        battle.hazards.push({ kind: 'ember', x: tile.x, y: tile.y, life: 2 });
      }
    }
    note(battle, `${unit.name} drops cinders across the road.`);
  } else {
    return false;
  }

  unit.cooldown = ability.cooldown;
  battle.acted = true;
  battle.mode = 'done';
  battle.anim = { kind: 'beat', dur: 540, t: 0 };
  checkOutcome(battle);
  return true;
}

export function wait(battle) {
  if (!battle.active || battle.active.side !== 'salt') return;
  battle.mode = 'done';
  battle.anim = { kind: 'beat', dur: 260, t: 0 };
}

/** A unit that walked onto burning stone pays for it, and the fire is spent. */
export function burnIfEmber(battle, unit) {
  if (!unit || !unit.alive) return;
  const ember = battle.hazards.find((h) => h.kind === 'ember' && h.x === unit.x && h.y === unit.y);
  if (!ember) return;
  hurt(battle, unit, 3, 'cinders');
  ember.life = 0;
  battle.hazards = battle.hazards.filter((h) => h !== ember);
}

export function checkOutcome(battle) {
  if (battle.outcome) return true;
  const bell = battle.units.find((u) => u.id === 'bell');
  if (bell && bell.hp <= 0) {
    battle.outcome = 'victory';
    battle.reason = 'The bell cracks and the ringing stops. The causeway is yours.';
    return true;
  }
  const standing = battle.units.filter((u) => u.side === 'salt' && u.alive);
  if (standing.length === 0) {
    battle.outcome = 'defeat';
    battle.reason = 'The saltwatch is in the water. The bell rings on.';
    return true;
  }
  return false;
}

/** Everything the panel and the hint line need to describe the situation. */
export function readBoard(battle) {
  const active = battle.active;
  const alive = (u) => u.alive;
  const bell = battle.units.find((u) => u.id === 'bell');
  return {
    round: battle.round,
    tide: battle.tide,
    active,
    selected: battle.selected,
    bellHp: bell ? bell.hp : 0,
    bellMax: bell ? bell.maxHp : 30,
    squad: battle.units.filter((u) => u.side === 'salt' && alive(u)).length,
    foes: battle.units.filter((u) => u.side === 'drowned' && alive(u)).length,
    nextFlood: TIDE_BY_ROUND.find((level, index) => index > battle.round && level > battle.tide) ?? null,
  };
}

export { distance, ring, standable, submerged, statsOf };
