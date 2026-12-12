// enemies.js — Enemy definitions and their intents. One clear job: what the
// player fights. Intents are shown before the enemy acts, so the player can
// plan. All names, art and moves are original.
export const ENEMIES = {
  ash_imp: {
    id: 'ash_imp', name: 'Ash Imp', emoji: '👺',
    hp: [18, 24],
    moves: [
      { kind: 'attack', damage: 5, label: 'Scratch' },
      { kind: 'attack', damage: 4, burn: 2, label: 'Ember Spit' },
      { kind: 'debuff', vuln: 2, label: 'Cackle' },
    ],
    pattern: 'random',
  },
  ember_wisp: {
    id: 'ember_wisp', name: 'Ember Wisp', emoji: '🔥',
    hp: [14, 18],
    moves: [
      { kind: 'attack', damage: 3, heal: 3, label: 'Drain' },
      { kind: 'block', block: 6, label: 'Flicker' },
      { kind: 'attack', damage: 7, label: 'Flare' },
    ],
    pattern: 'random',
  },
  coal_golem: {
    id: 'coal_golem', name: 'Coal Golem', emoji: '🗿',
    hp: [30, 38],
    moves: [
      { kind: 'attack', damage: 8, label: 'Slam' },
      { kind: 'block', block: 8, label: 'Harden' },
      { kind: 'attack', damage: 6, label: 'Quake' },
    ],
    pattern: 'cycle',
  },
  magma_hound: {
    id: 'magma_hound', name: 'Magma Hound', emoji: '🐺',
    hp: [26, 32],
    moves: [
      { kind: 'attack', damage: 7, label: 'Bite' },
      { kind: 'buff', strength: 3, label: 'Howl' },
      { kind: 'attack', damage: 5, burn: 3, label: 'Lava Splash' },
    ],
    pattern: 'cycle',
  },
  cinder_cultist: {
    id: 'cinder_cultist', name: 'Cinder Cultist', emoji: '🧙',
    hp: [22, 28],
    moves: [
      { kind: 'debuff', vuln: 3, burn: 2, label: 'Curse' },
      { kind: 'attack', damage: 6, label: 'Hex Bolt' },
    ],
    pattern: 'cycle',
  },
  ashen_brute: {
    id: 'ashen_brute', name: 'Ashen Brute', emoji: '👹', elite: true,
    hp: [50, 58],
    moves: [
      { kind: 'attack', damage: 10, label: 'Crushing Blow' },
      { kind: 'buff', strength: 5, label: 'Roar' },
      { kind: 'attack', damage: 9, vuln: 2, label: 'Stomp' },
    ],
    pattern: 'cycle',
  },
  cinder_matriarch: {
    id: 'cinder_matriarch', name: 'Cinder Matriarch', emoji: '👸', boss: true,
    hp: [85, 85],
    moves: [
      { kind: 'attack', damage: 12, label: 'Inferno' },
      { kind: 'summon', label: 'Call the Ash' },
      { kind: 'block', block: 15, label: 'Molten Shield' },
      { kind: 'attack', damage: 8, burn: 3, label: 'Cinder Rain' },
    ],
    pattern: 'cycle',
  },
};

// Which enemies can appear on a floor (1-8). Elites and the boss are separate.
export const FLOOR_TABLE = [
  null,
  ['ash_imp', 'ember_wisp'],
  ['ash_imp', 'ember_wisp', 'coal_golem'],
  ['ash_imp', 'coal_golem', 'ember_wisp'],
  ['coal_golem', 'magma_hound', 'cinder_cultist'],
  ['magma_hound', 'cinder_cultist', 'coal_golem'],
  ['magma_hound', 'cinder_cultist', 'ash_imp'],
  ['coal_golem', 'magma_hound', 'cinder_cultist'],
  ['magma_hound', 'cinder_cultist'],
];

export function makeEnemy(id, rng, hpBonus = 0) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + hpBonus;
  return {
    id: def.id, name: def.name, emoji: def.emoji, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0, vuln: 0, burn: 0,
    moves: def.moves, pattern: def.pattern, moveIndex: 0, intent: null,
  };
}

// Pick the next intent for an enemy. Cycle walks the move list; random avoids
// repeating the same move twice in a row when there is a choice.
export function chooseIntent(enemy, rng) {
  let move;
  if (enemy.pattern === 'cycle') {
    move = enemy.moves[enemy.moveIndex % enemy.moves.length];
    enemy.moveIndex += 1;
  } else {
    const options = enemy.moves.filter((m) => m !== enemy.intent?.move);
    move = rng.pick(options.length ? options : enemy.moves);
  }
  enemy.intent = { move, text: intentText(enemy, move) };
  return enemy.intent;
}

// Human-readable intent line, shown above the enemy before it acts.
export function intentText(enemy, move) {
  const dmg = (move.damage || 0) + (enemy.strength || 0);
  switch (move.kind) {
    case 'attack': {
      let s = `⚔ ${dmg}`;
      if (move.burn) s += ` + ${move.burn} Burn`;
      if (move.vuln) s += ` + ${move.vuln} Vuln`;
      if (move.heal) s += ` (heals ${move.heal})`;
      return s;
    }
    case 'block': return `🛡 Block ${move.block}`;
    case 'buff': return `▲ +${move.strength} Strength`;
    case 'debuff': {
      const parts = [];
      if (move.vuln) parts.push(`${move.vuln} Vulnerable`);
      if (move.burn) parts.push(`${move.burn} Burn`);
      return `☠ ${parts.join(' + ')}`;
    }
    case 'summon': return '✦ Summon an Ash Imp';
    default: return '?';
  }
}
