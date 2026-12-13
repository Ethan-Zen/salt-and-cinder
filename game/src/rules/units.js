// Who is on the causeway. Four saltwatch and the drowned that hold the bell, each
// one a row of numbers and one art; the rules never branch on a name, only on these.

/** The four the player commands, in the order they came ashore. */
export const SALTWATCH = [
  {
    id: 'vess',
    name: 'Vess',
    role: 'Bulwark',
    art: 'warden',
    hp: 24,
    move: 4,
    minRange: 1,
    maxRange: 1,
    damage: 6,
    armor: 2,
    speed: 7,
    ability: {
      id: 'brace',
      name: 'Bulwark',
      blurb: 'Vess and every ally beside her gain +3 armour until the tide turns.',
      range: 0,
      cooldown: 3,
    },
  },
  {
    id: 'cael',
    name: 'Cael',
    role: 'Harpooner',
    art: 'harpooner',
    hp: 16,
    move: 4,
    minRange: 2,
    maxRange: 4,
    damage: 5,
    armor: 0,
    speed: 9,
    ability: {
      id: 'hook',
      name: 'Barbed Hook',
      blurb: 'Deal 3 to a foe up to 4 away and drag it two tiles closer, snared.',
      range: 4,
      cooldown: 3,
    },
  },
  {
    id: 'bram',
    name: 'Bram',
    role: 'Powderwright',
    art: 'tinker',
    hp: 14,
    move: 4,
    minRange: 1,
    maxRange: 1,
    damage: 4,
    armor: 1,
    speed: 8,
    ability: {
      id: 'charge',
      name: 'Powder Charge',
      blurb: 'Set a charge up to 2 tiles off. When the round ends it hits every foe within one tile for 8.',
      range: 2,
      cooldown: 3,
    },
  },
  {
    id: 'ilde',
    name: 'Ilde',
    role: 'Cinder-caster',
    art: 'ember',
    hp: 13,
    move: 3,
    minRange: 1,
    maxRange: 3,
    damage: 5,
    armor: 0,
    speed: 6,
    ability: {
      id: 'cinderfall',
      name: 'Cinderfall',
      blurb: 'Scorch a 3x3 up to 3 tiles off: 5 to every foe, and the stones burn for two rounds.',
      range: 3,
      cooldown: 4,
    },
  },
];

/** The drowned garrison. `bell` is the objective: it never takes a turn, it tolls. */
export const DROWNED = [
  {
    id: 'husk-a',
    name: 'Drowned Husk',
    role: 'Husk',
    art: 'husk',
    hp: 13,
    move: 4,
    minRange: 1,
    maxRange: 1,
    damage: 5,
    armor: 0,
    speed: 8,
    x: 6,
    y: 2,
  },
  {
    id: 'husk-b',
    name: 'Drowned Husk',
    role: 'Husk',
    art: 'husk',
    hp: 13,
    move: 4,
    minRange: 1,
    maxRange: 1,
    damage: 5,
    armor: 0,
    speed: 8,
    x: 7,
    y: 4,
  },
  {
    id: 'sniper',
    name: 'Rust Sniper',
    role: 'Sniper',
    art: 'sniper',
    hp: 10,
    move: 3,
    minRange: 2,
    maxRange: 4,
    damage: 5,
    armor: 0,
    speed: 5,
    x: 10,
    y: 5,
  },
  {
    id: 'ringer',
    name: 'Bell Warden',
    role: 'Warden',
    art: 'ringer',
    hp: 18,
    move: 3,
    minRange: 1,
    maxRange: 1,
    damage: 8,
    armor: 2,
    speed: 4,
    x: 9,
    y: 3,
  },
  {
    id: 'bell',
    name: 'The Drowned Bell',
    role: 'Objective',
    art: 'bell',
    hp: 26,
    move: 0,
    minRange: 0,
    maxRange: 0,
    damage: 0,
    armor: 1,
    speed: 0,
    stationary: true,
    x: 10,
    y: 3,
  },
];

/** Where the saltwatch starts, on the landing at the west end. */
export const DEPLOY = [
  { id: 'vess', x: 1, y: 3 },
  { id: 'cael', x: 1, y: 2 },
  { id: 'bram', x: 1, y: 4 },
  { id: 'ilde', x: 0, y: 3 },
];

function makeUnit(spec, side, x, y) {
  return {
    ...spec,
    side,
    x,
    y,
    maxHp: spec.hp,
    alive: true,
    armorBuff: 0,
    cooldown: 0,
    snared: false,
    shield: false,
    facing: side === 'salt' ? 1 : -1,
  };
}

export function createUnits() {
  const salt = DEPLOY.map((spot) => {
    const spec = SALTWATCH.find((s) => s.id === spot.id);
    return makeUnit(spec, 'salt', spot.x, spot.y);
  });
  const drowned = DROWNED.map((spec) => makeUnit(spec, 'drowned', spec.x, spec.y));
  return [...salt, ...drowned];
}

export function unitById(units, id) {
  return units.find((u) => u.id === id);
}

/** The stats a card shows, already including what the tide and buffs do to a unit. */
export function statsOf(unit) {
  return {
    move: unit.snared ? 0 : unit.move,
    min: unit.minRange,
    max: unit.maxRange,
    damage: unit.damage,
    armor: unit.armor + unit.armorBuff,
    speed: unit.speed,
  };
}
