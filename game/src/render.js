// render.js — Turns game state into HTML. One clear job: what the player
// sees. No game rules here; it only reads state and emits markup.
import { resolveCard, CARDS } from './cards.js';
import { availableNodes } from './map.js';

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function cardHtml(entry, opts = {}) {
  const c = resolveCard(entry);
  const uid = opts.uid;
  const playable = opts.playable !== false;
  const selected = opts.selected ? ' selected' : '';
  const cls = `card type-${c.type}${c.upgraded ? ' upgraded' : ''}${playable ? '' : ' unplayable'}${selected}`;
  return `<div class="${cls}" data-action="card" data-uid="${uid ?? ''}" data-id="${c.id}" title="${esc(c.text)}">
    <div class="card-cost">${c.cost}</div>
    <div class="card-name">${esc(c.name)}${c.upgraded ? ' ★' : ''}</div>
    <div class="card-type">${c.type.toUpperCase()}</div>
    <div class="card-text">${esc(c.text)}</div>
  </div>`;
}

function statusBadges(u) {
  const parts = [];
  if (u.block > 0) parts.push(`<span class="badge block">🛡 ${u.block}</span>`);
  if (u.strength > 0) parts.push(`<span class="badge str">▲ ${u.strength} STR</span>`);
  if (u.vuln > 0) parts.push(`<span class="badge vuln">☠ ${u.vuln} Vuln</span>`);
  if (u.burn > 0) parts.push(`<span class="badge burn">🔥 ${u.burn} Burn</span>`);
  if (u.plating > 0) parts.push(`<span class="badge plate">Mantle ${u.plating}</span>`);
  if (u.auraBurn > 0) parts.push(`<span class="badge aura">Soul ${u.auraBurn}</span>`);
  return parts.join(' ');
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

function headerHtml(run, title) {
  return `<header class="topbar">
    <div class="brand">🔥 EMBERFALL DELVE</div>
    <div class="top-stats">
      <span class="stat">❤ ${run.hp}/${run.maxHp}</span>
      <span class="stat">🪙 ${run.gold} gold</span>
      <span class="stat">🗺 Floor ${run.floor} / 9</span>
      <span class="stat">🂠 Deck ${run.deck.length}</span>
      <button class="mini-btn" data-action="view-deck">View deck</button>
      <button class="mini-btn" data-action="toggle-sound">🔊</button>
    </div>
    <div class="top-title">${esc(title)}</div>
  </header>`;
}

export function renderTitle() {
  return `<div class="screen title-screen">
    <h1>🔥 EMBERFALL DELVE</h1>
    <p class="tagline">A roguelike deckbuilder. Descend the Ashen Depths, build your deck,<br>and break the Cinder Matriarch.</p>
    <div class="howto">
      <div><b>⚔ Fight</b> — play cards, spend energy, read enemy intents.</div>
      <div><b>🗺 Choose</b> — pick your path through battles, elites, rest sites and events.</div>
      <div><b>🂠 Build</b> — add cards after every fight, upgrade them at rest sites.</div>
      <div><b>⌨ Keys</b> — 1–9 play cards, Space ends your turn.</div>
    </div>
    <button class="big-btn" data-action="new-run">▶ Begin the Delve</button>
    <p class="fine">Original game · plays offline · no account needed</p>
  </div>`;
}

export function renderMap(run) {
  const map = run.map;
  const avail = availableNodes(map);
  const availIds = new Set(avail.map((n) => n.id));
  const icons = { battle: '⚔', elite: '👹', rest: '🛏', event: '❓', boss: '👑' };
  const names = { battle: 'Battle', elite: 'Elite', rest: 'Rest Site', event: 'Event', boss: 'BOSS' };
  const W = 920, ROW_H = 62, TOP = 30;
  const colX = (row, col, count) => {
    if (count === 1) return W / 2;
    return 140 + (col * (W - 280)) / (count - 1);
  };
  const pos = {};
  map.rows.forEach((rowNodes, r) => {
    rowNodes.forEach((n) => { pos[n.id] = { x: colX(r, n.col, rowNodes.length), y: TOP + r * ROW_H }; });
  });
  let lines = '';
  for (const rowNodes of map.rows) {
    for (const n of rowNodes) {
      for (const link of n.links) {
        const a = pos[n.id], b = pos[link];
        if (!a || !b) continue;
        const cls = n.done ? 'line-done' : availIds.has(link) && (n.done || map.currentId === null || map.currentId === n.id) ? 'line-next' : 'line';
        lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${cls}"/>`;
      }
    }
  }
  let nodes = '';
  map.rows.forEach((rowNodes, r) => {
    rowNodes.forEach((n) => {
      const p = pos[n.id];
      const isAvail = availIds.has(n.id);
      const isDone = n.done;
      const isHere = map.currentId === n.id;
      const cls = `map-node type-${n.type}${isAvail ? ' available' : ''}${isDone ? ' done' : ''}${isHere ? ' here' : ''}`;
      nodes += `<button class="${cls}" style="left:${p.x - 26}px;top:${p.y - 26}px"
        data-action="map-node" data-id="${n.id}" ${isAvail ? '' : 'disabled'}
        title="${names[n.type]} — Floor ${r + 1}">${icons[n.type]}<span>${names[n.type]}</span></button>`;
    });
  });
  return `<div class="screen map-screen">
    ${headerHtml(run, 'Choose your path')}
    <div class="map-wrap">
      <svg class="map-lines" width="${W}" height="${TOP + map.rows.length * ROW_H}" viewBox="0 0 ${W} ${TOP + map.rows.length * ROW_H}">${lines}</svg>
      <div class="map-nodes" style="width:${W}px;height:${TOP + map.rows.length * ROW_H}px">${nodes}</div>
    </div>
    <p class="hint">Click a glowing node to enter it. The road ahead is yours to choose.</p>
  </div>`;
}

export function renderCombat(run, selectedUid) {
  const c = run.combat;
  const p = c.player;
  const enemies = c.enemies.map((e, i) => {
    if (e.hp <= 0) return '';
    const intent = e.intent ? `<div class="intent" title="${esc(e.intent.move.label)}">${esc(e.intent.text)}</div>` : '';
    return `<div class="enemy${e.boss ? ' boss' : ''}${e.elite ? ' elite' : ''}" data-action="enemy" data-idx="${i}">
      ${intent}
      <div class="enemy-emoji">${e.emoji}</div>
      <div class="enemy-name">${esc(e.name)}${e.elite ? ' ★ELITE★' : ''}${e.boss ? ' 👑 BOSS' : ''}</div>
      ${hpBar(e.hp, e.maxHp)}
      <div class="badges">${statusBadges(e)}</div>
    </div>`;
  }).join('');
  const hand = c.hand.map((held) => {
    const card = resolveCard(held.entry);
    return cardHtml(held.entry, {
      uid: held.uid,
      playable: card.cost <= p.energy && !c.over,
      selected: held.uid === selectedUid,
    });
  }).join('');
  const logLines = c.log.slice(-5).map((l) => `<div>${esc(l)}</div>`).join('');
  return `<div class="screen combat-screen">
    ${headerHtml(run, `Floor ${run.floor} — Turn ${c.turn}`)}
    <div class="enemies">${enemies}</div>
    <div class="player-row">
      <div class="player-box">
        <div class="player-name">🧑‍🚀 Cinder Warden</div>
        ${hpBar(p.hp, p.maxHp)}
        <div class="badges">${statusBadges(p)}</div>
      </div>
      <div class="combat-log">${logLines}</div>
    </div>
    <div class="hand-row">
      <div class="pile" data-action="view-discard" title="Discard pile">🗑 Discard<br><b>${c.discardPile.length}</b></div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand.</div>'}</div>
      <div class="controls">
        <div class="energy" title="Energy">🔮 ${p.energy} / ${p.energyMax}</div>
        <button class="big-btn end-turn" data-action="end-turn" ${c.over ? 'disabled' : ''}>End Turn ⏎</button>
      </div>
      <div class="pile" data-action="view-deck" title="Draw pile">🂠 Draw<br><b>${c.drawPile.length}</b></div>
    </div>
    ${c.over ? `<div class="combat-over">${c.victory ? '🏆 Victory!' : '💀 Defeated'}</div>` : ''}
  </div>`;
}

export function renderReward(run) {
  const r = run.reward;
  const cards = r.choices.map((id) => cardHtml({ id, upgraded: false }, { uid: null })).join('');
  return `<div class="screen reward-screen">
    ${headerHtml(run, 'Battle spoils')}
    <h2>🏆 Victory! Choose a card to add to your deck:</h2>
    <div class="reward-cards">${cards}</div>
    <div class="reward-foot">
      <span class="gold-line">🪙 +${r.gold} gold</span>
      ${r.elite ? '<span class="gold-line">★ Elite slain: +6 Max HP, healed 6</span>' : ''}
      <button class="big-btn" data-action="reward-skip">Skip card, take gold</button>
    </div>
    <p class="hint">Click a card to add it — or skip and keep your deck lean.</p>
  </div>`;
}

export function renderRest(run) {
  return `<div class="screen rest-screen">
    ${headerHtml(run, 'Rest Site — catch your breath')}
    <h2>🛏 Rest Site</h2>
    <p class="rest-text">A quiet hollow, safe for a moment. What do you do?</p>
    <div class="rest-choices">
      <button class="big-btn" data-action="rest-heal">💤 Rest — Heal ${Math.round(run.maxHp * 0.35)} HP</button>
      <button class="big-btn" data-action="rest-upgrade">⚒ Upgrade — pick a card to upgrade</button>
    </div>
    <div id="upgrade-picker"></div>
  </div>`;
}

export function renderUpgradePicker(run) {
  const cards = run.deck.map((entry, i) => {
    if (entry.upgraded) return `<div class="card upgraded dim" title="Already upgraded">${esc(CARDS[entry.id].name)} ★</div>`;
    return `<div class="card" data-action="upgrade-pick" data-idx="${i}">${esc(CARDS[entry.id].name)}<div class="card-text">${esc(CARDS[entry.id].text)}</div></div>`;
  }).join('');
  return `<h3>Pick a card to upgrade:</h3><div class="deck-grid">${cards}</div>`;
}

export function renderEvent(run) {
  const ev = run.event;
  const choices = ev.choices.map((ch, i) => `
    <button class="event-choice" data-action="event-choice" data-idx="${i}">
      <b>${esc(ch.label)}</b><span>${esc(ch.desc)}</span>
    </button>`).join('');
  return `<div class="screen event-screen">
    ${headerHtml(run, 'A strange encounter')}
    <h2>${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    <div class="event-choices">${choices}</div>
    <div id="event-result"></div>
  </div>`;
}

export function renderVictory(run) {
  const s = run.stats;
  return `<div class="screen end-screen victory">
    <h1>🏆 THE DELVE IS BROKEN!</h1>
    <p class="tagline">The Cinder Matriarch falls. The Ashen Depths are quiet — for now.</p>
    <div class="stats-grid">
      <div><b>${s.battles}</b><span>battles won</span></div>
      <div><b>${s.elites}</b><span>elites slain</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${s.turns}</b><span>turns fought</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
    </div>
    <button class="big-btn" data-action="new-run">▶ Delve again</button>
  </div>`;
}

export function renderDefeat(run) {
  const s = run.stats;
  return `<div class="screen end-screen defeat">
    <h1>💀 THE EMBERS CLAIM YOU</h1>
    <p class="tagline">The Warden falls on Floor ${run.floor}. The Depths keep their secrets.</p>
    <div class="stats-grid">
      <div><b>${s.battles}</b><span>battles won</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
    </div>
    <button class="big-btn" data-action="new-run">▶ Try again</button>
  </div>`;
}

export function renderDeckModal(run) {
  const cards = run.deck.map((entry) => cardHtml(entry, { uid: null })).join('');
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal" onclick="event.stopPropagation()">
      <h3>Your deck — ${run.deck.length} cards</h3>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn" data-action="close-modal">Close</button>
    </div>
  </div>`;
}
