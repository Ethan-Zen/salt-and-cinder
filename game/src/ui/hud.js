// The panel: what the objective is, how long the stone has, whose turn it is and in
// what order the rest come, the card of whoever is chosen, and the three things a
// body can do. It only reads the battle; the buttons hand their clicks back.

import { abilityReady, damageOf, ROUNDS, TIDE_BY_ROUND } from '../rules/battle.js';
import { statsOf } from '../rules/units.js';
import { submerged } from '../rules/board.js';

const ROMAN = ['—', 'I', 'II', 'III', 'IV', 'V'];

const els = {};
function grab(id) {
  if (!els[id]) els[id] = document.getElementById(id);
  return els[id];
}

export function initHud() {
  for (const id of [
    'roundValue', 'tideValue', 'tideNote', 'bellValue', 'bellNote', 'squadValue', 'squadNote',
    'objectiveBody', 'tideMeter', 'tideBody', 'queueList', 'unitName', 'unitBody',
    'btnAct', 'btnAbility', 'btnWait', 'hintHead', 'hintText', 'unitCard', 'bellStat', 'live',
  ]) grab(id);
}

const GLYPH = {
  warden: '<svg viewBox="0 0 24 24" fill="none" stroke="#6fd8bd" stroke-width="1.6"><path d="M12 3l7 2v7c0 4-3 7-7 9-4-2-7-5-7-9V5z"/><path d="M12 8v6"/></svg>',
  harpooner: '<svg viewBox="0 0 24 24" fill="none" stroke="#6fd8bd" stroke-width="1.6"><path d="M4 20L18 6"/><path d="M14 4l6 2-2 6"/><path d="M7 15l3 3"/></svg>',
  tinker: '<svg viewBox="0 0 24 24" fill="none" stroke="#e6bf74" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/></svg>',
  ember: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffb057" stroke-width="1.6"><path d="M12 21c4 0 6-2.5 6-6 0-4-4-6-4-10-3 2-5 5-5 8 0 1 .3 2 .8 2.6C9 15 8 16 8 17.5 8 19.5 9.7 21 12 21z"/></svg>',
  husk: '<svg viewBox="0 0 24 24" fill="none" stroke="#e0734c" stroke-width="1.6"><path d="M5 19c0-5 2-9 7-9s7 4 7 9"/><path d="M9 8l1-4 2 3 2-3 1 4"/><circle cx="10" cy="12" r="1"/><circle cx="14" cy="12" r="1"/></svg>',
  sniper: '<svg viewBox="0 0 24 24" fill="none" stroke="#e0734c" stroke-width="1.6"><path d="M3 14h18"/><path d="M6 14v4M14 14v3"/><circle cx="10" cy="10" r="3"/></svg>',
  ringer: '<svg viewBox="0 0 24 24" fill="none" stroke="#e0734c" stroke-width="1.6"><path d="M8 16c0-6 1-9 4-9s4 3 4 9z"/><path d="M6 16h12"/><circle cx="12" cy="18" r="1.6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="#e6bf74" stroke-width="1.6"><path d="M7 16c0-6 1.5-9 5-9s5 3 5 9z"/><path d="M5 16h14"/><circle cx="12" cy="19" r="1.5"/></svg>',
};

function renderObjective(battle) {
  const bell = battle.units.find((u) => u.id === 'bell');
  const ratio = bell ? Math.max(0, bell.hp / bell.maxHp) : 0;
  const foes = battle.units.filter((u) => u.alive && u.side === 'drowned' && u.id !== 'bell');
  const pips = foes.length + Math.max(0, 4 - foes.length);
  els.objectiveBody.innerHTML = `
    <div style="flex:1">
      <div style="display:flex;align-items:center;gap:8px">
        <div class="bar"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div>
        <span class="num">${bell ? bell.hp : 0}<small style="color:#78958a;font-size:11px">/${bell ? bell.maxHp : 30}</small></span>
      </div>
      <div class="enemies">
        ${Array.from({ length: 4 }, (_, i) => `<span class="pip${i >= foes.length ? ' gone' : ''}"></span>`).join('')}
        <span class="sub" style="margin:0 0 0 4px">${foes.length} drowned standing · bell armour 3</span>
      </div>
      <div class="sub">Break the bell before round ${ROUNDS}. The drowned hold the east steps.</div>
    </div>`;
}

function renderTide(battle, ui) {
  const tide = battle.tide;
  els.tideMeter.innerHTML = [1, 2, 3, 4]
    .map((level) => `<span class="notch${level <= tide ? ' on' : ''}${level >= 3 ? ' danger' : ''}"></span>`)
    .join('');

  const nextRise = TIDE_BY_ROUND.findIndex((level, index) => index > battle.round && level > tide);
  const stranded = battle.units.filter((u) => {
    if (!u.alive || u.side !== 'salt') return false;
    const tile = battle.board.at(u.x, u.y);
    return !submerged(tile, tide) && submerged(tile, Math.min(4, tide + 1));
  });

  let body = `Tide <b>${ROMAN[tide]}</b>: the low road goes under at <b>III</b>, the raised lanes at <b>IV</b>.`;
  if (nextRise > 0) body += ` Next rise on round <b>${nextRise}</b>.`;
  if (stranded.length > 0) {
    body += ` <span style="color:#e0734c">${stranded.map((u) => u.name).join(', ')} ${stranded.length > 1 ? 'stand' : 'stands'} on stone that drowns next round.</span>`;
  }
  if (ui.mode === 'move' && battle.active) {
    const low = battle.units.filter((u) => u.alive && u.side === 'salt' && battle.board.at(u.x, u.y).height === 0).length;
    if (low > 0) body += ` <span style="color:#b9b3a4">${low} of yours ${low > 1 ? 'are' : 'is'} on low stone.</span>`;
  }
  els.tideBody.innerHTML = body;
}

function renderQueue(battle) {
  const rows = [];
  const size = battle.queue.length;
  if (size === 0) {
    els.queueList.innerHTML = '<li class="round-mark">the causeway is empty</li>';
    return;
  }
  for (let offset = 0; offset < Math.min(6, size + 1); offset += 1) {
    const index = battle.queueIndex + offset;
    const wrapped = index < 0 ? 0 : index % size;
    const unit = battle.queue[wrapped];
    if (!unit) continue;
    const now = index === battle.queueIndex;
    const cls = [unit.side === 'salt' ? 'salt' : 'foe', now ? 'now' : '', unit.alive ? '' : 'dead'].filter(Boolean).join(' ');
    rows.push(
      `<li class="${cls}"><span class="sq"></span><span>${unit.name}${now ? ' <em style="font-style:normal;color:#78958a;font-size:9px">acting</em>' : ''}</span><span class="hp">${unit.hp}</span></li>`,
    );
    if (wrapped === size - 1 && offset < Math.min(4, size)) {
      rows.push(`<li class="round-mark">round ${battle.round + 1}</li>`);
    }
  }
  els.queueList.innerHTML = rows.join('');
}

function renderUnitCard(battle, ui) {
  const unit = battle.selected ?? battle.active;
  const card = els.unitCard;
  if (!unit) {
    card.classList.remove('foe');
    els.unitName.textContent = 'No unit chosen';
    els.unitBody.innerHTML = '<div class="role" style="grid-column:1/-1;color:#78958a">Click a figure on the grid.</div>';
    return;
  }
  const isFoe = unit.side !== 'salt';
  card.classList.toggle('foe', isFoe);
  els.unitName.textContent = unit.name;
  const s = statsOf(unit);
  const intent = battle.intents?.[unit.id];
  const target = intent?.target ? battle.units.find((u) => u.id === intent.target) : null;
  const abilityLine = isFoe
    ? `<div class="art">Intent: <b>${intent?.target ? `strike ${target?.name ?? '?'} for ${intent.damage}` : 'close the distance'}</b>${unit.snared ? ' · snared' : ''}</div>`
    : `<div class="art"><b>${unit.ability.name}</b> · ${unit.cooldown > 0 ? `ready in ${unit.cooldown}` : 'ready'} — ${unit.ability.blurb}</div>`;

  els.unitBody.innerHTML = `
    <div class="glyph">${GLYPH[unit.art] ?? ''}</div>
    <div>
      <div class="role">${unit.role}${isFoe ? ' · drowned' : ''}</div>
      <div class="stats">
        <span>MOV <b>${s.move}</b></span>
        <span>RNG <b>${s.min === s.max ? s.max : `${s.min}–${s.max}`}</b></span>
        <span>DMG <b>${s.damage}</b></span>
        <span>ARM <b>${s.armor}</b></span>
      </div>
      <div class="hpbar"><i style="width:${(unit.hp / unit.maxHp) * 100}%"></i></div>
    </div>
    ${abilityLine}`;
}

function hintFor(battle, ui) {
  const active = battle.active;
  if (battle.outcome) return { head: battle.outcome === 'victory' ? 'The bell is down' : 'The causeway is lost', text: battle.reason };
  if (!active) return { head: 'The tide turns', text: 'Wait for the next round.' };
  if (active.side === 'drowned') {
    const intent = battle.intents?.[active.id];
    const target = intent?.target ? battle.units.find((u) => u.id === intent.target) : null;
    return {
      head: `${active.name} moves`,
      text: target ? `It is coming for ${target.name} — ${intent.damage} damage if it lands.` : 'It is looking for a way through.',
    };
  }
  const mode = ui.mode === 'idle' || ui.mode === 'inspect' || ui.mode === 'enemy' ? battle.mode : ui.mode;
  if (mode === 'move') {
    const count = battle.reachableMap.size;
    return {
      head: `${active.name} · move`,
      text: count > 0
        ? `Click any blue stone to walk (${count} reachable), or strike a foe already in range. Space to hold position.`
        : 'No stone left to walk to. Strike if a foe is in range, or wait.',
    };
  }
  if (mode === 'target' || mode === 'strike') {
    return {
      head: `${active.name} · act`,
      text: battle.targets.length > 0
        ? 'Click a foe inside the red band to strike, or use an Art. Attacking ends the turn.'
        : 'Nothing in reach from here. Use an Art, or wait for the next turn.',
    };
  }
  if (mode === 'ability') {
    return { head: `${active.name} · ${active.ability.name}`, text: active.ability.blurb };
  }
  return { head: `${active.name} is done`, text: 'The turn passes.' };
}

export function renderHud(battle, ui) {
  els.roundValue.textContent = String(Math.max(1, battle.round));
  els.tideValue.textContent = ROMAN[battle.tide];
  const bell = battle.units.find((u) => u.id === 'bell');
  els.bellValue.textContent = String(bell ? bell.hp : 0);
  els.bellStat.classList.toggle('wounded', Boolean(bell && bell.hp <= 15));
  els.squadValue.textContent = String(battle.units.filter((u) => u.alive && u.side === 'salt').length);
  els.tideNote.textContent = battle.tide >= 4 ? 'high water' : battle.tide >= 3 ? 'eating the road' : 'rising';
  els.squadNote.textContent = battle.units.filter((u) => u.alive && u.side === 'salt').length === 1 ? 'left' : 'standing';
  els.bellNote.textContent = bell && bell.hp <= 0 ? 'broken' : bell && bell.hp <= 15 ? 'cracking' : 'rings';

  renderObjective(battle);
  renderTide(battle, ui);
  renderQueue(battle);
  renderUnitCard(battle, ui);

  const active = battle.active;
  const mine = active && active.side === 'salt' && !battle.outcome;
  els.btnAct.disabled = !mine || battle.acted || battle.targets.length === 0;
  els.btnAbility.disabled = !mine || battle.acted || !abilityReady(active) || battle.abilityTargets.length === 0;
  els.btnWait.disabled = !mine;
  els.btnAct.classList.toggle('armed', ui.mode === 'strike');
  els.btnAbility.classList.toggle('armed', ui.mode === 'ability');
  els.btnAct.textContent = battle.acted ? 'Spent' : 'Strike';
  els.btnAbility.textContent = active && active.cooldown > 0 ? `Art · ${active.cooldown}` : 'Art';

  const hint = hintFor(battle, ui);
  els.hintHead.textContent = hint.head;
  els.hintText.textContent = hint.text;
  els.live.textContent = `${hint.head}. ${hint.text}`;
  return hint;
}

export { ROMAN, damageOf };
