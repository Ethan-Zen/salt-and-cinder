// The two moments that are not the board: the card that opens the crossing and the
// one that says how it ended. Both are the same overlay element, so the game never
// has a second place for text to live.

const overlay = () => document.getElementById('overlay');
const kicker = () => document.getElementById('overlayKicker');
const title = () => document.getElementById('overlayTitle');
const body = () => document.getElementById('overlayBody');
const button = () => document.getElementById('overlayBtn');

export function showTitle(onStart) {
  kicker().textContent = 'make.fun · turn-based tactics';
  title().textContent = 'Salt & Cinder';
  body().innerHTML = `
    The bell on the drowned causeway has been ringing for eleven years, and the tide has been
    rising for all of them. You have <b>four</b> of the saltwatch and one low road across the bay.
    <br><br>
    Break the bell before the water takes the stone. Every unit moves, then strikes — the drowned
    show what they mean to do before they do it. The low road goes under at tide <b>III</b>, the
    raised lanes at <b>IV</b>. Eight rounds, and the sea is patient.
    <br><br>
    <span style="color:#78958a;font-size:11.5px">Click a figure, click blue stone to walk, click a foe to strike.
    <b>Space</b> holds the turn, <b>Esc</b> cancels, <b>R</b> restarts.</span>`;
  button().textContent = 'Take the causeway';
  button().onclick = () => {
    overlay().hidden = true;
    onStart();
  };
  overlay().hidden = false;
}

export function showResult(battle, onRestart) {
  const won = battle.outcome === 'victory';
  const bell = battle.units.find((u) => u.id === 'bell');
  const standing = battle.units.filter((u) => u.alive && u.side === 'salt');
  kicker().textContent = won ? 'the crossing is held' : 'the crossing is lost';
  title().textContent = won ? 'The bell is broken' : 'High water';
  body().innerHTML = `
    ${battle.reason}
    <br><br>
    Rounds taken: <b>${battle.round}</b> of 8 · Squad standing: <b>${standing.length}</b> of 4 ·
    Bell: <b>${bell ? bell.hp : 0}</b> of 30.
    <br><br>
    <span style="color:#78958a;font-size:11.5px">The causeway reshuffles every run: walk the lanes
    the tide leaves you, and the bell is reachable by round five.</span>`;
  button().textContent = 'Cross again';
  button().onclick = () => {
    overlay().hidden = true;
    onRestart();
  };
  overlay().hidden = false;
}

export function hideOverlay() {
  overlay().hidden = true;
}
