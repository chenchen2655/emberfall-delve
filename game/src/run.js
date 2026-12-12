// run.js — The run: HP, gold, deck, map position and rewards. One clear job:
// everything that persists between fights.
import { STARTER_DECK, rewardChoices } from './cards.js';
import { generateMap } from './map.js';
import { FLOOR_TABLE } from './enemies.js';
import { makeRng } from './rng.js';

export function createRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp: 75,
    maxHp: 75,
    gold: 0,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    floor: 1,
    map: generateMap(rng),
    screen: 'title',
    combat: null,
    combatNode: null,
    reward: null,
    event: null,
    restChoice: null,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, turns: 0 },
  };
}

// Enemy line-up for a map node.
export function battleEnemies(run, type) {
  const floor = run.floor;
  if (type === 'boss') return [{ id: 'cinder_matriarch' }];
  if (type === 'elite') return [{ id: 'ashen_brute', hpBonus: (floor - 1) * 1 }];
  const table = FLOOR_TABLE[Math.min(floor, FLOOR_TABLE.length - 1)];
  const first = run.rng.pick(table);
  const list = [{ id: first, hpBonus: (floor - 1) * 1 }];
  if (floor >= 3 && run.rng.chance(0.25)) {
    const second = run.rng.pick(table.filter((x) => x !== first));
    list.push({ id: second, hpBonus: 0 });
  }
  return list;
}

export function buildReward(run, type) {
  const isElite = type === 'elite';
  const gold = run.rng.int(isElite ? 25 : 12, isElite ? 40 : 22);
  return {
    choices: rewardChoices(run.rng),
    gold,
    elite: isElite,
  };
}

export function applyBattleResult(run, victory) {
  if (!run.combat) return;
  const summary = run.combat.stats;
  run.stats.cardsPlayed += summary.cardsPlayed;
  run.stats.damageDealt += summary.damageDealt;
  run.stats.turns += run.combat.turn;
  if (victory) {
    run.stats.battles += 1;
    if (run.combatNode?.type === 'elite') run.stats.elites += 1;
    run.hp = run.combat.player.hp;
    run.reward = buildReward(run, run.combatNode?.type || 'battle');
    if (run.combatNode?.type === 'elite') {
      run.maxHp += 6;
      run.hp = Math.min(run.maxHp, run.hp + 6);
    }
    run.combat = null;
    run.screen = run.combatNode?.type === 'boss' ? 'victory' : 'reward';
  } else {
    run.combat = null;
    run.screen = 'defeat';
  }
}

export function takeRewardCard(run, cardId) {
  if (cardId) run.deck.push({ id: cardId, upgraded: false });
  run.gold += run.reward.gold;
  run.reward = null;
  run.floor += 1;
  run.screen = 'map';
}

export function healPlayer(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function upgradeCard(run, deckIndex) {
  const entry = run.deck[deckIndex];
  if (entry && !entry.upgraded) entry.upgraded = true;
  return entry;
}

// ---- Events ----
const EVENTS = [
  {
    id: 'shrine',
    title: 'Ember Shrine',
    text: 'A small shrine glows in the ash. An ember spirit offers a bargain.',
    choices: [
      { label: 'Offer 8 HP', desc: 'Gain a random card and 25 gold.', apply: (run) => {
        run.hp = Math.max(1, run.hp - 8);
        const id = run.rng.pick(rewardChoices(run.rng));
        run.deck.push({ id, upgraded: false });
        run.gold += 25;
        return `The spirit takes your offering. You gain ${id} and 25 gold.`;
      } },
      { label: 'Pray', desc: 'Heal 10 HP.', apply: (run) => {
        healPlayer(run, 10);
        return 'Warm light washes over you. Healed 10 HP.';
      } },
      { label: 'Leave', desc: 'Walk on.', apply: () => 'You leave the shrine behind.' },
    ],
  },
  {
    id: 'smith',
    title: 'Wandering Smith',
    text: 'A soot-covered smith tends a portable forge. "Cards, sharpened. Cheap."',
    choices: [
      { label: 'Sharpen a card', desc: 'Upgrade a random card, free.', apply: (run) => {
        const idx = run.rng.int(0, run.deck.length - 1);
        const entry = upgradeCard(run, idx);
        return `The smith sharpens your ${entry?.id || 'card'}. It is upgraded.`;
      } },
      { label: 'Pay 30 gold', desc: 'Upgrade two random cards.', apply: (run) => {
        if (run.gold < 30) return 'Not enough gold. The smith shrugs.';
        run.gold -= 30;
        const idxs = run.rng.shuffle(run.deck.map((_, i) => i)).slice(0, 2);
        idxs.forEach((i) => upgradeCard(run, i));
        return 'Two cards sharpened to a fine edge.';
      } },
      { label: 'Leave', desc: 'Walk on.', apply: () => 'You leave the forge behind.' },
    ],
  },
  {
    id: 'peddler',
    title: 'Ashen Peddler',
    text: 'A peddler with a cart of oddities waves you over.',
    choices: [
      { label: 'Buy a card (25 gold)', desc: 'Gain a random card.', apply: (run) => {
        if (run.gold < 25) return 'Not enough gold.';
        run.gold -= 25;
        const id = run.rng.pick(rewardChoices(run.rng));
        run.deck.push({ id, upgraded: false });
        return `You buy ${id}.`;
      } },
      { label: 'Buy vitality (40 gold)', desc: '+6 Max HP.', apply: (run) => {
        if (run.gold < 40) return 'Not enough gold.';
        run.gold -= 40;
        run.maxHp += 6;
        run.hp += 6;
        return 'Max HP +6. You feel sturdier.';
      } },
      { label: 'Leave', desc: 'Walk on.', apply: () => 'You leave the cart behind.' },
    ],
  },
];

export function pickEvent(run) {
  return run.rng.pick(EVENTS);
}
