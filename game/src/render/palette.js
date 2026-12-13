// Every colour the board is painted with, in one place, so the canvas and the panel
// cannot drift apart. Rain-washed stone, bronze, salt-green for the living, rust for
// the drowned, and the two ambers that mean fire and bell-metal.

export const PALETTE = {
  night: '#08120f',
  nightSoft: '#0c1a16',
  ink: '#05100d',
  bone: '#ece4d2',
  boneDim: '#b9b3a4',
  muted: '#78958a',

  salt: '#6fd8bd',
  saltDeep: '#2c8f7a',
  saltInk: '#0d2a23',
  rust: '#e0734c',
  rustDeep: '#8e3f2a',
  rustInk: '#2a1109',
  gold: '#e6bf74',
  ember: '#ffb057',
  emberDeep: '#c2582a',

  waterTop: '#0e3540',
  waterDeep: '#051216',
  waterEdge: '#2c7a78',
  foam: '#b6efdc',

  lowTop: '#56655a',
  lowSide: '#28332b',
  lowSeam: '#39463d',
  walkTop: '#7c8b79',
  walkSide: '#3d4a3f',
  walkSeam: '#4f5d51',
  highTop: '#a9b5a0',
  highSide: '#6b7864',
  highSeam: '#6f7d6d',

  moveGlow: 'rgba(64, 196, 170, 0.3)',
  moveEdge: 'rgba(160, 255, 230, 0.92)',
  strikeGlow: 'rgba(224, 115, 76, 0.18)',
  strikeEdge: 'rgba(240, 140, 100, 0.78)',
  abilityGlow: 'rgba(230, 191, 116, 0.2)',
  abilityEdge: 'rgba(240, 205, 135, 0.85)',
};

export const TYPO = {
  serial: '600 11px ui-monospace, "SF Mono", Menlo, monospace',
  label: '600 10px ui-sans-serif, -apple-system, "Segoe UI", Roboto, sans-serif',
  number: '700 17px ui-monospace, "SF Mono", Menlo, monospace',
  name: '600 13px "Iowan Old Style", Palatino, Georgia, serif',
};

/** Team colour, read everywhere a unit's side has to become a colour. */
export function sideColor(side) {
  return side === 'salt' ? PALETTE.salt : side === 'bell' ? PALETTE.gold : PALETTE.rust;
}

export function sideDeep(side) {
  return side === 'salt' ? PALETTE.saltDeep : side === 'bell' ? '#8a6a2c' : PALETTE.rustDeep;
}
