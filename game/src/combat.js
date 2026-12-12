// combat.js — Turn-based combat, DOM-free so Node can test it. One clear
// job: the rules of a fight. render.js only reads this state.
import { resolveCard } from './cards.js';
import { chooseIntent, makeEnemy } from './enemies.js';

let uidCounter = 1;

export function createCombat(player, enemyDefs, rng) {
  const state = {
    rng,
    player: {
      hp: player.hp, maxHp: player.maxHp,
      block: 0, energy: 3, energyMax: 3,
      strength: 0, vuln: 0, burn: 0,
      plating: 0, auraBurn: 0, nextAttackBonus: 0,
    },
    enemies: enemyDefs.map((def) => makeEnemy(def.id, rng, def.hpBonus || 0)),
    drawPile: rng.shuffle(player.deck.map((entry) => ({ entry, uid: uidCounter++ }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    turn: 0,
    log: [],
    over: false,
    victory: false,
    stats: { cardsPlayed: 0, damageDealt: 0 },
  };
  for (const e of state.enemies) chooseIntent(e, rng);
  startTurn(state);
  return state;
}

function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 40) state.log.shift();
}

// Block absorbs damage first; the rest hits HP.
export function dealDamage(state, target, amount, source) {
  let dmg = Math.max(0, Math.round(amount));
  if (target.vuln > 0) dmg = Math.ceil(dmg * 1.5);
  const blocked = Math.min(target.block, dmg);
  target.block -= blocked;
  const hpLoss = dmg - blocked;
  target.hp -= hpLoss;
  if (source === 'player') state.stats.damageDealt += hpLoss;
  return { dealt: hpLoss, blocked };
}

function applyBurnTick(state, creature, who) {
  if (creature.burn > 0) {
    const dmg = creature.burn;
    creature.hp -= dmg;
    log(state, `${creature.name || 'You'} take ${dmg} Burn damage.`);
    creature.burn = Math.max(0, creature.burn - 1);
    if (who === 'player' && creature.hp <= 0) return true;
  }
  return false;
}

function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = state.rng.shuffle(state.discardPile);
      state.discardPile = [];
      log(state, 'Reshuffled the discard pile into the deck.');
    }
    state.hand.push(state.drawPile.pop());
  }
}

function startTurn(state) {
  const p = state.player;
  state.turn += 1;
  p.energy = p.energyMax;
  p.block = 0;
  if (p.plating > 0) {
    p.block += p.plating;
    log(state, `Ashen Mantle grants ${p.plating} Block.`);
  }
  if (p.auraBurn > 0) {
    for (const e of state.enemies) {
      if (e.hp > 0) e.burn += p.auraBurn;
    }
    log(state, `Burning Soul applies ${p.auraBurn} Burn to all enemies.`);
  }
  if (applyBurnTick(state, p, 'player')) {
    endCombat(state, false);
    return;
  }
  p.nextAttackBonus = 0;
  drawCards(state, 5);
  log(state, `— Turn ${state.turn} —`);
}

export function playableCards(state) {
  return state.hand.filter((c) => resolveCard(c.entry).cost <= state.player.energy);
}

// Play a card from hand onto an enemy (targetIdx) or self (null).
export function playCard(state, uid, targetIdx = null) {
  if (state.over) return { ok: false, reason: 'Combat is over.' };
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return { ok: false, reason: 'Card not in hand.' };
  const held = state.hand[idx];
  const card = resolveCard(held.entry);
  const p = state.player;
  if (card.cost > p.energy) return { ok: false, reason: 'Not enough energy.' };

  const alive = state.enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return { ok: false, reason: 'No enemies left.' };
  let targets = [];
  if (card.type === 'attack') {
    if (card.all) targets = alive;
    else {
      const t = state.enemies[targetIdx ?? 0];
      if (!t || t.hp <= 0) return { ok: false, reason: 'Pick a living enemy.' };
      targets = [t];
    }
  }

  p.energy -= card.cost;
  state.hand.splice(idx, 1);
  state.stats.cardsPlayed += 1;

  // --- Apply the card's effects ---
  if (card.damage) {
    for (const t of targets) {
      let dmg = card.damage + p.strength + (p.nextAttackBonus || 0);
      if (card.burnBonus && t.burn > 0) dmg += card.burnBonus;
      const r = dealDamage(state, t, dmg, 'player');
      log(state, `${card.name} hits ${t.name} for ${r.dealt}${r.blocked ? ` (${r.blocked} blocked)` : ''}.`);
    }
    p.nextAttackBonus = 0;
  }
  if (card.block) {
    p.block += card.block;
    log(state, `${card.name}: +${card.block} Block.`);
  }
  if (card.burn) {
    for (const t of (card.all ? alive : targets)) t.burn += card.burn;
    log(state, `${card.name}: ${card.burn} Burn applied.`);
  }
  if (card.vuln) {
    for (const t of targets) t.vuln += card.vuln;
    log(state, `${card.name}: ${card.vuln} Vulnerable applied.`);
  }
  if (card.strength) {
    p.strength += card.strength;
    log(state, `${card.name}: +${card.strength} Strength.`);
  }
  if (card.plating) {
    p.plating += card.plating;
    log(state, `${card.name}: Ashen Mantle active.`);
  }
  if (card.auraBurn) {
    p.auraBurn += card.auraBurn;
    log(state, `${card.name}: Burning Soul active.`);
  }
  if (card.nextAttackBonus) {
    p.nextAttackBonus += card.nextAttackBonus;
    log(state, `${card.name}: next Attack +${card.nextAttackBonus}.`);
  }
  if (card.energy) {
    p.energy += card.energy;
    log(state, `${card.name}: +${card.energy} Energy.`);
  }
  if (card.draw) drawCards(state, card.draw);
  if (card.heal) {
    const healed = Math.min(card.heal, p.maxHp - p.hp);
    p.hp += healed;
    log(state, `${card.name}: healed ${healed} HP.`);
  }
  if (card.selfDamage) {
    p.hp -= card.selfDamage;
    log(state, `${card.name}: you take ${card.selfDamage} damage.`);
  }

  if (card.exhaust) state.exhaustPile.push(held);
  else state.discardPile.push(held);

  // Deaths and victory check. Slaying the boss ends the fight at once —
  // her summoned imps scatter with her.
  for (const e of state.enemies) {
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      log(state, `${e.name} is defeated!`);
    }
  }
  if (state.enemies.some((e) => e.boss && e.hp <= 0) || state.enemies.every((e) => e.hp <= 0)) {
    endCombat(state, true);
    return { ok: true };
  }
  if (p.hp <= 0) {
    endCombat(state, false);
    return { ok: true };
  }
  return { ok: true };
}

function enemyAct(state, enemy) {
  const p = state.player;
  const move = enemy.intent.move;
  if (applyBurnTick(state, enemy, 'enemy')) {
    log(state, `${enemy.name} burns out!`);
    return;
  }
  switch (move.kind) {
    case 'attack': {
      const dmg = (move.damage || 0) + (enemy.strength || 0);
      const r = dealDamage(state, p, dmg, 'enemy');
      log(state, `${enemy.name} uses ${move.label}: ${r.dealt} damage${r.blocked ? ` (${r.blocked} blocked)` : ''}.`);
      if (move.burn) {
        p.burn += move.burn;
        log(state, `You gain ${move.burn} Burn.`);
      }
      if (move.vuln) {
        p.vuln += move.vuln;
        log(state, `You gain ${move.vuln} Vulnerable.`);
      }
      if (move.heal) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
        log(state, `${enemy.name} heals ${move.heal} HP.`);
      }
      break;
    }
    case 'block':
      enemy.block += move.block;
      log(state, `${enemy.name} gains ${move.block} Block.`);
      break;
    case 'buff':
      enemy.strength += move.strength;
      log(state, `${enemy.name} gains ${move.strength} Strength.`);
      break;
    case 'debuff':
      if (move.vuln) {
        p.vuln += move.vuln;
        log(state, `You gain ${move.vuln} Vulnerable.`);
      }
      if (move.burn) {
        p.burn += move.burn;
        log(state, `You gain ${move.burn} Burn.`);
      }
      break;
    case 'summon': {
      const living = state.enemies.filter((e) => e.hp > 0).length;
      if (living < 3) {
        const imp = makeEnemy('ash_imp', state.rng, 0);
        chooseIntent(imp, state.rng);
        state.enemies.push(imp);
        log(state, `${enemy.name} summons an Ash Imp!`);
      } else {
        const r = dealDamage(state, p, 6, 'enemy');
        log(state, `${enemy.name} lashes out for ${r.dealt} damage.`);
      }
      break;
    }
    default:
      break;
  }
}

export function endTurn(state) {
  if (state.over) return { ok: false, reason: 'Combat is over.' };
  // Discard the hand, then each living enemy acts.
  state.discardPile.push(...state.hand);
  state.hand = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    enemyAct(state, e);
    if (state.player.hp <= 0) {
      endCombat(state, false);
      return { ok: true };
    }
    if (state.enemies.some((x) => x.boss && x.hp <= 0) || state.enemies.every((x) => x.hp <= 0)) {
      endCombat(state, true);
      return { ok: true };
    }
  }
  // Enemies pick their next intent; block resets at the start of their turn
  // is handled by clearing it here, after they acted.
  for (const e of state.enemies) {
    if (e.hp > 0) {
      e.block = 0;
      chooseIntent(e, state.rng);
    }
  }
  state.player.vuln = Math.max(0, state.player.vuln - 1);
  if (state.player.hp <= 0) {
    endCombat(state, false);
    return { ok: true };
  }
  startTurn(state);
  return { ok: true };
}

function endCombat(state, victory) {
  state.over = true;
  state.victory = victory;
  log(state, victory ? 'Victory!' : 'You fall...');
}

export function combatSummary(state) {
  return {
    turns: state.turn,
    cardsPlayed: state.stats.cardsPlayed,
    damageDealt: state.stats.damageDealt,
  };
}
