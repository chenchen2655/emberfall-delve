// main.js — Screen flow and input. One clear job: wire state to the screen.
// All rules live in combat.js / run.js; this file only moves between screens.
import { createCombat, playCard, endTurn, playableCards } from './combat.js';
import { createRun, battleEnemies, applyBattleResult, takeRewardCard, healPlayer, upgradeCard, pickEvent } from './run.js';
import { findNode } from './map.js';
import { renderTitle, renderMap, renderCombat, renderReward, renderRest, renderEvent, renderVictory, renderDefeat, renderDeckModal, renderUpgradePicker } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { CARDS } from './cards.js';

const app = document.getElementById('app');
let run = null;
let selectedUid = null;
let pendingTarget = false;

function seed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function render() {
  if (!run) {
    app.innerHTML = renderTitle();
    return;
  }
  switch (run.screen) {
    case 'title': app.innerHTML = renderTitle(); break;
    case 'map': app.innerHTML = renderMap(run); break;
    case 'combat': app.innerHTML = renderCombat(run, selectedUid); break;
    case 'reward': app.innerHTML = renderReward(run); break;
    case 'rest': app.innerHTML = renderRest(run); break;
    case 'event': app.innerHTML = renderEvent(run); break;
    case 'victory': app.innerHTML = renderVictory(run); break;
    case 'defeat': app.innerHTML = renderDefeat(run); break;
    default: app.innerHTML = renderTitle();
  }
  const soundBtn = document.querySelector('[data-action="toggle-sound"]');
  if (soundBtn) soundBtn.textContent = isMuted() ? '🔇' : '🔊';
}

function newRun() {
  run = createRun(seed());
  run.screen = 'map';
  selectedUid = null;
  sfx.play();
  render();
}

function enterNode(node) {
  const map = run.map;
  node.done = true;
  map.currentId = node.id;
  run.combatNode = node;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const defs = battleEnemies(run, node.type);
    run.combat = createCombat(run, defs, run.rng);
    run.screen = 'combat';
    selectedUid = null;
    sfx.play();
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = pickEvent(run);
    run.screen = 'event';
  }
  render();
}

function finishNode() {
  run.floor += 1;
  run.screen = 'map';
  render();
}

function afterCombat() {
  applyBattleResult(run, run.combat?.victory ?? false);
  if (run.screen === 'victory') sfx.victory();
  else if (run.screen === 'defeat') sfx.defeat();
  else sfx.coin();
  render();
}

function onCardClick(uid) {
  const c = run.combat;
  if (!c || c.over) return;
  const held = c.hand.find((h) => h.uid === uid);
  if (!held) return;
  const card = CARDS[held.entry.id];
  if (card.cost > c.player.energy) return;
  if (selectedUid === uid) {
    selectedUid = null;
    pendingTarget = false;
    render();
    return;
  }
  // Attack cards that hit one enemy need a target; everything else plays now.
  if (card.type === 'attack' && !card.all) {
    const living = c.enemies.filter((e) => e.hp > 0);
    if (living.length === 1) {
      const idx = c.enemies.indexOf(living[0]);
      doPlay(uid, idx);
    } else {
      selectedUid = uid;
      pendingTarget = true;
      render();
    }
    return;
  }
  doPlay(uid, null);
}

function doPlay(uid, targetIdx) {
  const c = run.combat;
  const res = playCard(c, uid, targetIdx);
  selectedUid = null;
  pendingTarget = false;
  if (!res.ok) return;
  sfx.play();
  if (c.over) {
    // Let the player see the final blow, then move on.
    render();
    setTimeout(afterCombat, 900);
    return;
  }
  render();
}

function onEnemyClick(idx) {
  if (!pendingTarget || selectedUid === null) return;
  doPlay(selectedUid, idx);
}

function onEndTurn() {
  const c = run.combat;
  if (!c || c.over) return;
  endTurn(c);
  sfx.click();
  if (c.over) {
    render();
    setTimeout(afterCombat, 900);
    return;
  }
  render();
}

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  switch (action) {
    case 'new-run':
      newRun();
      break;
    case 'toggle-sound':
      setMuted(!isMuted());
      render();
      break;
    case 'view-deck':
      if (!run) break;
      document.body.insertAdjacentHTML('beforeend', renderDeckModal(run));
      break;
    case 'close-modal': {
      const m = document.querySelector('.modal-backdrop');
      if (m) m.remove();
      break;
    }
    case 'map-node': {
      if (!run) break;
      const node = findNode(run.map, el.dataset.id);
      if (node) {
        sfx.click();
        enterNode(node);
      }
      break;
    }
    case 'card': {
      const uid = Number(el.dataset.uid);
      if (run?.screen === 'reward') {
        const id = el.dataset.id;
        takeRewardCard(run, id);
        sfx.coin();
        render();
      } else if (run?.screen === 'combat' && uid) {
        onCardClick(uid);
      }
      break;
    }
    case 'enemy':
      onEnemyClick(Number(el.dataset.idx));
      break;
    case 'end-turn':
      onEndTurn();
      break;
    case 'reward-skip':
      takeRewardCard(run, null);
      sfx.coin();
      render();
      break;
    case 'rest-heal':
      healPlayer(run, Math.round(run.maxHp * 0.35));
      sfx.heal();
      finishNode();
      break;
    case 'rest-upgrade': {
      const picker = document.getElementById('upgrade-picker');
      if (picker) picker.innerHTML = renderUpgradePicker(run);
      break;
    }
    case 'upgrade-pick': {
      const entry = upgradeCard(run, Number(el.dataset.idx));
      if (entry) sfx.heal();
      finishNode();
      break;
    }
    case 'event-choice': {
      const choice = run.event.choices[Number(el.dataset.idx)];
      const result = choice.apply(run);
      const box = document.getElementById('event-result');
      if (box) box.innerHTML = `<p class="event-result-text">${result}</p><button class="big-btn" data-action="event-done">Continue ➜</button>`;
      sfx.coin();
      break;
    }
    case 'event-done':
      run.event = null;
      finishNode();
      break;
    case 'view-discard':
      // Discard pile is shown as a count; nothing to open.
      break;
    default:
      break;
  }
});

document.addEventListener('keydown', (ev) => {
  if (!run || run.screen !== 'combat' || !run.combat || run.combat.over) return;
  if (ev.code === 'Space' || ev.key === 'Enter') {
    ev.preventDefault();
    onEndTurn();
    return;
  }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9) {
    const playable = playableCards(run.combat);
    const held = playable[n - 1];
    if (held) onCardClick(held.uid);
  }
});

// Expose the run for headless play-testing (window.__game).
window.__game = {
  get run() { return run; },
  newRun,
  render,
};

render();
