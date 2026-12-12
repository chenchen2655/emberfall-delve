// cards.js — The card pool. One clear job: every card's numbers and text.
// A card is data only; combat.js applies the fields. `up` is the upgraded
// version (rest sites upgrade cards). No card copies a commercial game.
export const CARD_POOL = [
  // ---- Attacks ----
  { id: 'ember_slash', name: 'Ember Slash', type: 'attack', cost: 1, damage: 7,
    text: 'Deal 7 damage.', up: { damage: 10, text: 'Deal 10 damage.' } },
  { id: 'spark_burst', name: 'Spark Burst', type: 'attack', cost: 2, damage: 10,
    text: 'Deal 10 damage.', up: { damage: 14, text: 'Deal 14 damage.' } },
  { id: 'flame_lash', name: 'Flame Lash', type: 'attack', cost: 1, damage: 4, burn: 2,
    text: 'Deal 4 damage. Apply 2 Burn.', up: { damage: 6, burn: 3, text: 'Deal 6 damage. Apply 3 Burn.' } },
  { id: 'cinder_spike', name: 'Cinder Spike', type: 'attack', cost: 0, damage: 3,
    text: 'Deal 3 damage.', up: { damage: 5, text: 'Deal 5 damage.' } },
  { id: 'wildfire', name: 'Wildfire', type: 'attack', cost: 2, damage: 5, all: true,
    text: 'Deal 5 damage to ALL enemies.', up: { damage: 8, text: 'Deal 8 damage to ALL enemies.' } },
  { id: 'detonate', name: 'Detonate', type: 'attack', cost: 2, damage: 8, burnBonus: 6,
    text: 'Deal 8 damage. +6 if the target is Burning.', up: { damage: 11, burnBonus: 8, text: 'Deal 11 damage. +8 if the target is Burning.' } },
  { id: 'backdraft', name: 'Backdraft', type: 'attack', cost: 1, damage: 10, selfDamage: 2,
    text: 'Deal 10 damage. Take 2 damage.', up: { damage: 14, selfDamage: 2, text: 'Deal 14 damage. Take 2 damage.' } },
  { id: 'flash_point', name: 'Flash Point', type: 'attack', cost: 1, damage: 5, draw: 1,
    text: 'Deal 5 damage. Draw 1 card.', up: { damage: 7, draw: 1, text: 'Deal 7 damage. Draw 1 card.' } },
  // ---- Skills ----
  { id: 'ashen_guard', name: 'Ashen Guard', type: 'skill', cost: 1, block: 5,
    text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  { id: 'cinder_wall', name: 'Cinder Wall', type: 'skill', cost: 2, block: 11,
    text: 'Gain 11 Block.', up: { block: 15, text: 'Gain 15 Block.' } },
  { id: 'smoke_veil', name: 'Smoke Veil', type: 'skill', cost: 1, block: 4, draw: 1,
    text: 'Gain 4 Block. Draw 1 card.', up: { block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' } },
  { id: 'kindle', name: 'Kindle', type: 'skill', cost: 0, energy: 2, exhaust: true,
    text: 'Gain 2 Energy. Exhaust.', up: { energy: 3, text: 'Gain 3 Energy. Exhaust.' } },
  { id: 'smolder', name: 'Smolder', type: 'skill', cost: 1, burn: 3, all: true,
    text: 'Apply 3 Burn to ALL enemies.', up: { burn: 5, text: 'Apply 5 Burn to ALL enemies.' } },
  { id: 'ember_feast', name: 'Ember Feast', type: 'skill', cost: 2, heal: 6, exhaust: true,
    text: 'Heal 6 HP. Exhaust.', up: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  { id: 'stoking', name: 'Stoking', type: 'skill', cost: 1, nextAttackBonus: 5,
    text: 'Your next Attack this turn deals +5 damage.', up: { nextAttackBonus: 8, text: 'Your next Attack this turn deals +8 damage.' } },
  // ---- Powers ----
  { id: 'pyre_heart', name: 'Pyre Heart', type: 'power', cost: 2, strength: 3,
    text: 'Gain 3 Strength.', up: { strength: 5, text: 'Gain 5 Strength.' } },
  { id: 'ashen_mantle', name: 'Ashen Mantle', type: 'power', cost: 2, plating: 4,
    text: 'At the start of each turn, gain 4 Block.', up: { plating: 6, text: 'At the start of each turn, gain 6 Block.' } },
  { id: 'burning_soul', name: 'Burning Soul', type: 'power', cost: 1, auraBurn: 2,
    text: 'At the start of each turn, apply 2 Burn to ALL enemies.', up: { auraBurn: 3, text: 'At the start of each turn, apply 3 Burn to ALL enemies.' } },
];

export const CARDS = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

// Starting deck: 5 Ember Slash, 4 Ashen Guard, 1 Spark Burst.
export const STARTER_DECK = [
  'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash',
  'ashen_guard', 'ashen_guard', 'ashen_guard', 'ashen_guard',
  'spark_burst',
];

// A deck entry is { id, upgraded }. Resolve it to the card's effective stats.
export function resolveCard(entry) {
  const base = CARDS[entry.id];
  if (!base) throw new Error(`unknown card ${entry.id}`);
  if (!entry.upgraded || !base.up) return { ...base, upgraded: !!entry.upgraded };
  return { ...base, ...base.up, upgraded: true };
}

// Reward picks: 3 random distinct cards from the pool (weighted to attacks).
export function rewardChoices(rng) {
  const pool = CARD_POOL.filter((c) => !STARTER_DECK.includes(c.id) || c.id === 'spark_burst');
  const shuffled = rng.shuffle(pool);
  const picks = [];
  const seen = new Set();
  for (const c of shuffled) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    picks.push(c.id);
    if (picks.length === 3) break;
  }
  return picks;
}
