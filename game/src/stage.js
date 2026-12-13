// The four frames the entry is judged on. Each one is a position the rules can be
// in — units where they can stand, tide where it can be, hazards and numbers the
// arts actually leave — laid into a real battle object and drawn by the same
// renderer the player sees. Nothing here is drawn for the camera; it is set up.

import { abilityTilesFor, abilityReady, reachableFor, targetsFor } from './rules/battle.js';
import { readIntents } from './rules/ai.js';

const SHOTS = {
  // The cover: Vess on the sunken island with her reach lit, a husk in her face, the
  // bell's steps across the eastern channel.
  crossing: {
    round: 4,
    tide: 2,
    active: 'vess',
    uiMode: 'move',
    showMove: true,
    placed: {
      vess: [4, 2, 18],
      cael: [3, 1, 14],
      bram: [4, 4, 12],
      ilde: [1, 2, 13],
      'husk-a': [5, 2, 7],
      'husk-b': [7, 3, 13],
      sniper: [10, 5, 10],
      ringer: [9, 3, 22],
    },
    queue: ['vess', 'sniper', 'cael', 'husk-a', 'bram', 'husk-b', 'ilde', 'ringer'],
    hazards: [
      { kind: 'charge', x: 6, y: 3, life: 1 },
      { kind: 'ember', x: 5, y: 4, life: 2 },
      { kind: 'ember', x: 6, y: 2, life: 2 },
    ],
    fx: [
      { kind: 'damage', x: 5, y: 2, text: '-6', source: 'Vess', age: 300, life: 900 },
      { kind: 'damage', x: 4, y: 4, text: '-3', source: 'cinders', age: 640, life: 900 },
    ],
  },

  // Cael's hook, with two drowned inside the art's reach and the card naming it.
  hook: {
    round: 3,
    tide: 2,
    active: 'cael',
    uiMode: 'ability',
    placed: {
      vess: [4, 2, 24],
      cael: [5, 1, 16],
      bram: [4, 4, 14],
      ilde: [2, 1, 13],
      'husk-a': [6, 2, 10],
      'husk-b': [7, 3, 13],
      sniper: [10, 4, 10],
      ringer: [9, 3, 22],
    },
    queue: ['cael', 'husk-a', 'vess', 'sniper', 'bram', 'husk-b', 'ilde', 'ringer'],
    hazards: [{ kind: 'ember', x: 6, y: 3, life: 1 }],
    fx: [{ kind: 'damage', x: 6, y: 2, text: '-3', source: 'the hook', age: 200, life: 900 }],
  },

  // High water: the island is gone, the lanes drown next round, nobody is safe.
  "high-water": {
    round: 5,
    tide: 3,
    active: 'vess',
    uiMode: 'move',
    showMove: true,
    placed: {
      vess: [5, 1, 19],
      cael: [3, 1, 12],
      bram: [6, 6, 11],
      ilde: [2, 6, 13],
      'husk-a': [7, 1, 13],
      'husk-b': [8, 6, 9],
      sniper: [10, 2, 10],
      ringer: [9, 3, 16],
    },
    queue: ['vess', 'husk-b', 'cael', 'ringer', 'bram', 'husk-a', 'ilde', 'sniper'],
    hazards: [],
    fx: [
      { kind: 'tide', x: 5, y: 4, age: 260, life: 900 },
      { kind: 'tide', x: 6, y: 3, age: 480, life: 900 },
      { kind: 'damage', x: 6, y: 6, text: '-4', source: 'the tide', age: 260, life: 900 },
    ],
  },

  // The steps: the sea is at the platform and the bell is nearly broken.
  steps: {
    round: 6,
    tide: 3,
    active: 'ilde',
    uiMode: 'target',
    placed: {
      vess: [10, 2, 11],
      cael: [11, 3, 8],
      bram: [11, 5, 9],
      ilde: [9, 1, 13],
      'husk-a': [1, 3, 0],
      'husk-b': [1, 5, 0],
      sniper: [0, 5, 0],
      ringer: [9, 3, 8],
    },
    queue: ['ilde', 'vess', 'ringer', 'cael', 'bram'],
    bellHp: 12,
    hazards: [{ kind: 'ember', x: 10, y: 5, life: 2 }],
    fx: [
      { kind: 'damage', x: 10, y: 3, text: '-8', source: 'Vess', age: 240, life: 1100 },
      { kind: 'damage', x: 11, y: 3, text: '-5', source: 'Cael', age: 640, life: 900 },
      { kind: 'strike', from: { x: 10, y: 2 }, to: { x: 10, y: 3 }, age: 220, life: 460 },
    ],
  },
};

export function applyShot(battle, name, ui) {
  const shot = SHOTS[name] ?? SHOTS.crossing;
  battle.round = shot.round;
  battle.tide = shot.tide;
  battle.outcome = null;
  battle.reason = '';
  battle.frozen = true;
  battle.anim = null;
  battle.pending = null;

  for (const unit of battle.units) {
    if (unit.id === 'bell') continue;
    const spot = shot.placed[unit.id];
    if (!spot) {
      unit.alive = false;
      unit.hp = 0;
      continue;
    }
    unit.x = spot[0];
    unit.y = spot[1];
    unit.hp = spot[2];
    unit.alive = spot[2] > 0;
    unit.armorBuff = 0;
    unit.cooldown = 0;
    unit.shield = false;
    unit.snared = false;
    unit.facing = unit.side === 'salt' ? 1 : -1;
  }

  const bell = battle.units.find((u) => u.id === 'bell');
  if (bell && shot.bellHp != null) {
    bell.hp = shot.bellHp;
    bell.alive = shot.bellHp > 0;
  }

  const active = battle.units.find((u) => u.id === shot.active);
  battle.active = active ?? null;
  battle.selected = active ?? null;
  battle.moved = shot.uiMode !== 'move';
  battle.acted = false;
  battle.queue = shot.queue
    .map((id) => battle.units.find((u) => u.id === id))
    .filter((unit) => Boolean(unit) && !unit.stationary);
  battle.queueIndex = 0;

  battle.reachableMap = active ? reachableFor(battle, active) : new Map();
  battle.targets = active ? targetsFor(battle, active) : [];
  battle.abilityTargets = active && abilityReady(active) ? abilityTilesFor(battle, active) : [];
  battle.hazards = shot.hazards.map((h) => ({ ...h }));
  battle.fx = shot.fx.map((entry) => ({ ...entry }));
  battle.intents = readIntents(battle);

  if (ui) {
    ui.mode = shot.uiMode;
    ui.showMove = Boolean(shot.showMove);
    ui.hover = null;
  }
  return shot;
}

export { SHOTS };
