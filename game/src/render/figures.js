// The figures. Each one is drawn from paths, gradients and a single warm rim light,
// so a saltwatch soldier and a drowned husk are told apart by silhouette alone when
// the sheet is shrunk to a thumbnail. Feet sit at (0, 0); heads reach about -54.

import { PALETTE as P, sideColor } from './palette.js';

const TAU = Math.PI * 2;

function poly(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function shadow(ctx) {
  const g = ctx.createRadialGradient(0, 2, 2, 0, 4, 24);
  g.addColorStop(0, 'rgba(2, 8, 7, 0.62)');
  g.addColorStop(1, 'rgba(2, 8, 7, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 5, 24, 8, 0, 0, TAU);
  ctx.fill();
}

function rim(ctx, color, width = 1.4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/* ------------------------------------------------------------------ saltwatch */

function drawWarden(ctx) {
  // Cape and legs.
  const cloth = ctx.createLinearGradient(-16, -46, 12, -4);
  cloth.addColorStop(0, '#4fb69c');
  cloth.addColorStop(1, '#1a4a3e');
  poly(ctx, [[-15, -6], [-10, -44], [9, -45], [15, -6], [6, 2], [-6, 2]]);
  ctx.fillStyle = cloth;
  ctx.fill();
  rim(ctx, 'rgba(111, 216, 189, 0.35)');

  ctx.fillStyle = '#17231f';
  ctx.fillRect(-9, -10, 7, 12);
  ctx.fillRect(2, -10, 7, 12);

  // Body plate.
  const plate = ctx.createLinearGradient(-12, -44, 14, -18);
  plate.addColorStop(0, '#c8dccd');
  plate.addColorStop(0.5, '#93a99b');
  plate.addColorStop(1, '#455a4f');
  poly(ctx, [[-11, -20], [-9, -40], [7, -41], [12, -22], [9, -14], [-9, -14]]);
  ctx.fillStyle = plate;
  ctx.fill();
  rim(ctx, 'rgba(236, 228, 210, 0.28)');

  // Tower shield, the read at any size.
  const shield = ctx.createLinearGradient(-24, -40, -2, -4);
  shield.addColorStop(0, '#9fb3a6');
  shield.addColorStop(0.45, '#6b8074');
  shield.addColorStop(1, '#33443c');
  poly(ctx, [[-23, -38], [-6, -41], [-5, -8], [-14, 2], [-22, -8]]);
  ctx.fillStyle = shield;
  ctx.fill();
  rim(ctx, PALETTE_EDGE(), 1.6);
  ctx.fillStyle = 'rgba(230, 191, 116, 0.75)';
  ctx.fillRect(-16, -33, 6, 26);
  ctx.fillRect(-21, -27, 16, 6);
  ctx.fillStyle = 'rgba(8, 18, 15, 0.55)';
  ctx.fillRect(-21, -12, 14, 2);

  // Helmet with a crest.
  ctx.fillStyle = '#42524a';
  ctx.beginPath();
  ctx.arc(2, -45, 8, 0, TAU);
  ctx.fill();
  rim(ctx, 'rgba(236, 228, 210, 0.45)', 1.2);
  ctx.fillStyle = '#0b1512';
  ctx.fillRect(-3, -47, 11, 3);
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -53);
  ctx.quadraticCurveTo(9, -58, 12, -49);
  ctx.stroke();

  // Mace at the ready.
  ctx.strokeStyle = '#3c3126';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(18, -34);
  ctx.stroke();
  ctx.fillStyle = '#8d7a5e';
  ctx.beginPath();
  ctx.arc(19, -37, 4.6, 0, TAU);
  ctx.fill();
}

function PALETTE_EDGE() {
  return 'rgba(236, 228, 210, 0.5)';
}

function drawHarpooner(ctx) {
  // Long coat and hood: a narrow, tall shape against the warden's bulk.
  const coat = ctx.createLinearGradient(-12, -46, 12, 0);
  coat.addColorStop(0, '#3f8877');
  coat.addColorStop(1, '#1a3d34');
  poly(ctx, [[-12, -4], [-8, -34], [-4, -44], [7, -43], [10, -30], [13, -4], [4, 1], [-4, 1]]);
  ctx.fillStyle = coat;
  ctx.fill();
  rim(ctx, 'rgba(111, 216, 189, 0.3)');

  // Hood.
  poly(ctx, [[-7, -41], [-2, -52], [8, -51], [11, -42], [3, -38], [-6, -38]]);
  ctx.fillStyle = '#1b3c33';
  ctx.fill();
  ctx.fillStyle = '#06100e';
  ctx.beginPath();
  ctx.ellipse(3, -45, 4.2, 3.4, -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(111, 216, 189, 0.9)';
  ctx.beginPath();
  ctx.arc(4.4, -45.4, 1.2, 0, TAU);
  ctx.fill();

  // The harpoon: a long diagonal that reads as a weapon at thumbnail size.
  ctx.strokeStyle = '#7d6a4c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-20, 2);
  ctx.lineTo(20, -50);
  ctx.stroke();
  ctx.strokeStyle = '#c9b691';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, -44);
  ctx.lineTo(22, -54);
  ctx.stroke();
  poly(ctx, [[22, -54], [18, -50], [24, -48]]);
  ctx.fillStyle = '#dfd2b4';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 191, 116, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(18, -50);
  ctx.lineTo(13, -46);
  ctx.stroke();

  // Coil of line at the hip.
  ctx.strokeStyle = 'rgba(159, 227, 208, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-6, -18, 5, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -18, 2.4, 0, TAU);
  ctx.stroke();
}

function drawTinker(ctx) {
  // Short, wide, and carrying the workshop on his back.
  const keg = ctx.createRadialGradient(-9, -30, 3, -9, -28, 14);
  keg.addColorStop(0, '#6d5136');
  keg.addColorStop(1, '#2d2118');
  ctx.fillStyle = keg;
  ctx.beginPath();
  ctx.arc(-9, -27, 11, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-9, -27, 11, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 176, 87, 0.9)';
  ctx.beginPath();
  ctx.arc(-9, -37, 2.2, 0, TAU);
  ctx.fill();

  const coat = ctx.createLinearGradient(-10, -38, 12, -2);
  coat.addColorStop(0, '#578070');
  coat.addColorStop(1, '#203730');
  poly(ctx, [[-10, -3], [-7, -30], [-2, -36], [9, -35], [12, -18], [11, -3], [3, 1], [-3, 1]]);
  ctx.fillStyle = coat;
  ctx.fill();
  rim(ctx, 'rgba(111, 216, 189, 0.28)');

  // Head and goggles.
  ctx.fillStyle = '#c9a887';
  ctx.beginPath();
  ctx.arc(3, -39, 6.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#20160f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -41);
  ctx.lineTo(9, -41);
  ctx.stroke();
  ctx.fillStyle = '#0d1a17';
  ctx.beginPath();
  ctx.arc(3.2, -41, 2.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(159, 227, 208, 0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(3.2, -41, 2.2, 0, TAU);
  ctx.stroke();

  // Wrench.
  ctx.strokeStyle = '#93a19a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(9, -14);
  ctx.lineTo(18, -26);
  ctx.stroke();
  ctx.strokeStyle = '#c3cfc8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(19, -28, 3, 0.4, 3.6);
  ctx.stroke();

  // Satchel of charges.
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath();
  ctx.ellipse(7, -12, 5.5, 4.4, 0.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawEmber(ctx, now) {
  // A long coat and a staff crowned with cinders.
  const coat = ctx.createLinearGradient(-14, -46, 14, 0);
  coat.addColorStop(0, '#59634f');
  coat.addColorStop(0.6, '#343c2e');
  coat.addColorStop(1, '#1c2118');
  poly(ctx, [[-16, -2], [-9, -32], [-4, -43], [8, -42], [11, -26], [16, -2], [6, 1], [-6, 1]]);
  ctx.fillStyle = coat;
  ctx.fill();
  rim(ctx, 'rgba(255, 176, 87, 0.34)');

  // Hood with a lit face.
  poly(ctx, [[-6, -40], [-1, -50], [9, -49], [11, -40], [2, -36], [-5, -36]]);
  ctx.fillStyle = '#1c211a';
  ctx.fill();
  const face = ctx.createRadialGradient(4, -43, 1, 4, -43, 7);
  face.addColorStop(0, 'rgba(255, 176, 87, 0.75)');
  face.addColorStop(1, 'rgba(255, 140, 70, 0)');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(4, -43, 7, 0, TAU);
  ctx.fill();

  // Staff.
  ctx.strokeStyle = '#4a3b2a';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(13, 2);
  ctx.lineTo(15, -46);
  ctx.stroke();
  const pulse = 0.72 + 0.28 * Math.sin(now / 340);
  const orb = ctx.createRadialGradient(15, -49, 1, 15, -49, 11);
  orb.addColorStop(0, `rgba(255, 236, 190, ${pulse})`);
  orb.addColorStop(0.4, `rgba(255, 176, 87, ${0.85 * pulse})`);
  orb.addColorStop(1, 'rgba(194, 88, 42, 0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(15, -49, 11, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffe9c2';
  ctx.beginPath();
  ctx.arc(15, -49, 2.6, 0, TAU);
  ctx.fill();

  // Embers drifting off the coat.
  ctx.fillStyle = 'rgba(255, 176, 87, 0.6)';
  for (let i = 0; i < 3; i += 1) {
    const t = (now / 900 + i * 0.4) % 1;
    ctx.beginPath();
    ctx.arc(-4 - i * 3, -20 - t * 22, 1.2, 0, TAU);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ drowned */

function drawHusk(ctx) {
  const body = ctx.createLinearGradient(-14, -44, 14, 0);
  body.addColorStop(0, '#8a6b53');
  body.addColorStop(0.5, '#4d3c31');
  body.addColorStop(1, '#241a15');
  poly(ctx, [[-13, -2], [-15, -26], [-8, -42], [6, -44], [13, -30], [12, -2], [3, 2], [-4, 2]]);
  ctx.fillStyle = body;
  ctx.fill();
  rim(ctx, 'rgba(224, 115, 76, 0.6)');

  // Barnacle spikes along the shoulders.
  ctx.fillStyle = '#8a7565';
  for (const [sx, sy, s] of [[-8, -41, 4], [-2, -45, 5], [5, -44, 3.6], [11, -31, 3]]) {
    poly(ctx, [[sx - s, sy + 3], [sx, sy - s * 1.5], [sx + s, sy + 3]]);
    ctx.fill();
  }

  // Long arms and claws.
  ctx.strokeStyle = '#3d3128';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -32);
  ctx.quadraticCurveTo(-22, -22, -20, -6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -30);
  ctx.quadraticCurveTo(22, -20, 21, -2);
  ctx.stroke();
  ctx.strokeStyle = '#a08a76';
  ctx.lineWidth = 1.8;
  for (const hand of [[-20, -6], [21, -2]]) {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(hand[0], hand[1]);
      ctx.lineTo(hand[0] + i * 4, hand[1] + 6);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';

  // Head sunk between the shoulders, two coals for eyes.
  ctx.fillStyle = '#2a211b';
  ctx.beginPath();
  ctx.arc(1, -43, 7.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff8a4a';
  ctx.beginPath();
  ctx.arc(-2.4, -44, 1.7, 0, TAU);
  ctx.arc(3.6, -44, 1.7, 0, TAU);
  ctx.fill();

  // Water running off it.
  ctx.strokeStyle = 'rgba(159, 227, 208, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-9, -18);
  ctx.lineTo(-10, -8);
  ctx.moveTo(7, -14);
  ctx.lineTo(6, -4);
  ctx.stroke();
}

function drawSniper(ctx) {
  const coat = ctx.createLinearGradient(-10, -44, 12, 0);
  coat.addColorStop(0, '#4a3b30');
  coat.addColorStop(1, '#191310');
  poly(ctx, [[-10, -2], [-7, -32], [-2, -42], [8, -41], [11, -24], [12, -2], [4, 1], [-3, 1]]);
  ctx.fillStyle = coat;
  ctx.fill();
  rim(ctx, 'rgba(224, 115, 76, 0.4)');

  // Hood, one eye lit.
  poly(ctx, [[-7, -39], [-2, -49], [8, -47], [10, -38], [2, -34], [-5, -35]]);
  ctx.fillStyle = '#241b15';
  ctx.fill();
  ctx.fillStyle = '#ff9a5c';
  ctx.beginPath();
  ctx.arc(3, -42, 1.6, 0, TAU);
  ctx.fill();

  // The long rifle, laid flat across the body.
  ctx.strokeStyle = '#6a5b48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.lineTo(24, -30);
  ctx.stroke();
  ctx.strokeStyle = '#3a3128';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.lineTo(-14, -25);
  ctx.stroke();
  ctx.strokeStyle = '#b8a88c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, -29);
  ctx.lineTo(26, -31);
  ctx.stroke();
  // Sight.
  ctx.fillStyle = '#c65a34';
  ctx.beginPath();
  ctx.arc(8, -31, 2, 0, TAU);
  ctx.fill();

  // Bandolier.
  ctx.strokeStyle = 'rgba(230, 191, 116, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -38);
  ctx.lineTo(9, -20);
  ctx.stroke();
}

function drawRinger(ctx) {
  // Heavy: a bell-shaped torso, because the drowned warden is what the bell made.
  const body = ctx.createLinearGradient(-20, -50, 20, 0);
  body.addColorStop(0, '#614a3a');
  body.addColorStop(0.55, '#3f2f24');
  body.addColorStop(1, '#1d1510');
  poly(ctx, [[-19, -2], [-16, -34], [-8, -50], [9, -51], [18, -33], [20, -2], [7, 3], [-6, 3]]);
  ctx.fillStyle = body;
  ctx.fill();
  rim(ctx, 'rgba(230, 191, 116, 0.42)', 1.6);

  // Pauldrons.
  ctx.fillStyle = '#584437';
  ctx.beginPath();
  ctx.ellipse(-15, -36, 9, 6, -0.5, 0, TAU);
  ctx.ellipse(14, -36, 9, 6, 0.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 191, 116, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // The bell it carries on its chest.
  const bell = ctx.createLinearGradient(0, -34, 0, -10);
  bell.addColorStop(0, '#c9a05c');
  bell.addColorStop(1, '#6b4c22');
  ctx.fillStyle = bell;
  ctx.beginPath();
  ctx.moveTo(-7, -33);
  ctx.quadraticCurveTo(-8, -16, -11, -12);
  ctx.lineTo(11, -12);
  ctx.quadraticCurveTo(8, -16, 7, -33);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 168, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#2a1b0c';
  ctx.beginPath();
  ctx.arc(0, -11, 2.2, 0, TAU);
  ctx.fill();

  // Horned helm.
  ctx.fillStyle = '#3b2c22';
  ctx.beginPath();
  ctx.arc(0, -54, 8.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8d7a5e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, -59);
  ctx.quadraticCurveTo(-16, -66, -13, -54);
  ctx.moveTo(6, -59);
  ctx.quadraticCurveTo(16, -66, 13, -54);
  ctx.stroke();
  ctx.fillStyle = '#ff8a4a';
  ctx.beginPath();
  ctx.arc(-3, -54, 1.6, 0, TAU);
  ctx.arc(3, -54, 1.6, 0, TAU);
  ctx.fill();

  // Arms like hawsers.
  ctx.strokeStyle = '#3a2c23';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-17, -34);
  ctx.quadraticCurveTo(-27, -24, -24, -6);
  ctx.moveTo(16, -34);
  ctx.quadraticCurveTo(26, -24, 23, -6);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawBell(ctx, now) {
  const swing = Math.sin(now / 1400) * 0.03;
  ctx.save();
  ctx.rotate(swing);

  // Frame.
  ctx.strokeStyle = '#2f2a22';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-26, -78);
  ctx.lineTo(26, -78);
  ctx.moveTo(-19, -78);
  ctx.lineTo(-19, -62);
  ctx.moveTo(19, -78);
  ctx.lineTo(19, -62);
  ctx.stroke();

  // The bell itself: crown, waist, flared rim.
  const metal = ctx.createLinearGradient(-22, -66, 22, -4);
  metal.addColorStop(0, '#f0d49a');
  metal.addColorStop(0.35, '#c9a05c');
  metal.addColorStop(0.72, '#8a652f');
  metal.addColorStop(1, '#4e3a1a');
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.moveTo(-6, -64);
  ctx.quadraticCurveTo(-26, -34, -24, -8);
  ctx.lineTo(24, -8);
  ctx.quadraticCurveTo(26, -34, 6, -64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 236, 190, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Bands and the clapper.
  ctx.strokeStyle = 'rgba(60, 42, 16, 0.55)';
  ctx.lineWidth = 1.6;
  for (const y of [-52, -40, -22]) {
    const width = 6 + ((-8 - y) / 46) * 17;
    ctx.beginPath();
    ctx.moveTo(-width, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b1e0c';
  ctx.beginPath();
  ctx.ellipse(0, -6, 5, 4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e6bf74';
  ctx.beginPath();
  ctx.arc(0, -9, 2.6, 0, TAU);
  ctx.fill();

  // A crack when it is nearly broken.
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(9, -56);
  ctx.lineTo(13, -44);
  ctx.lineTo(9, -34);
  ctx.stroke();

  // Crown loop.
  ctx.strokeStyle = '#c9a05c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -68, 5, 0, TAU);
  ctx.stroke();

  // Ringing: two arcs that breathe out of it.
  const pulse = (now % 2600) / 2600;
  ctx.strokeStyle = `rgba(230, 191, 116, ${0.34 * (1 - pulse)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -34, 30 + pulse * 26, -2.4, -0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -34, 30 + pulse * 26, 0.7, 2.4);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ dispatch */

export function drawFigure(ctx, unit, now) {
  ctx.save();
  ctx.scale(unit.facing === -1 ? -1 : 1, 1);
  switch (unit.art) {
    case 'warden': drawWarden(ctx); break;
    case 'harpooner': drawHarpooner(ctx); break;
    case 'tinker': drawTinker(ctx); break;
    case 'ember': drawEmber(ctx, now); break;
    case 'husk': drawHusk(ctx); break;
    case 'sniper': drawSniper(ctx); break;
    case 'ringer': drawRinger(ctx); break;
    case 'bell': drawBell(ctx, now); break;
    default: break;
  }
  ctx.restore();
}

export function drawBase(ctx, unit, now, active) {
  const color = sideColor(unit.side);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = unit.alive ? 0.85 : 0.25;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 4, 21, 7.4, 0, 0, TAU);
  ctx.stroke();
  if (active) {
    const pulse = 0.5 + 0.5 * Math.sin(now / 300);
    ctx.globalAlpha = 0.35 + pulse * 0.45;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 25 + pulse * 3, 9 + pulse, 0, 0, TAU);
    ctx.stroke();
  }
  if (unit.shield) {
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now / 260);
    ctx.strokeStyle = P.boneDim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -26, 26, Math.PI * 0.15, Math.PI * 0.85, true);
    ctx.stroke();
  }
  ctx.restore();
  shadow(ctx);
}
