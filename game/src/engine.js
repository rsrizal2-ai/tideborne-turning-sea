// TIDEBORNE engine: a pure, deterministic turn-based card-duel state machine.
// No DOM, no timers, no Math.random — a seeded PRNG shuffles, every action returns
// a list of events the renderer turns into banners, floaters and particles, and the
// same module drives the AI-vs-AI balance simulator in Node.

import { CARD_BY_ID, PLAYER_DECK, ADMIRAL_DECK } from './cards.js';

export const BOARD_MAX = 5;
export const HAND_MAX = 7;
export const SHELLS_MAX = 8;
export const TIDE_MIN = -3;
export const TIDE_MAX = 3;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uidCounter = 1;
export function makeCreature(cardId) {
  const c = CARD_BY_ID[cardId];
  return {
    uid: uidCounter++, cardId, atk: c.atk, hp: c.hp, maxHp: c.hp,
    buffAtk: 0, sick: !c.kw.includes('swift'), attacked: false,
  };
}

function shuffled(ids, rng) {
  const deck = [...ids];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(name, title, hp, deckIds, rng) {
  return {
    name, title, hp, maxHp: hp, shells: 0, maxShells: 0,
    deck: shuffled(deckIds, rng), hand: [], board: [], fatigue: 0,
  };
}

export function newGame(seed = 1) {
  uidCounter = 1;
  const rng = mulberry32(seed);
  const state = {
    seed, round: 1, turn: 'you', tide: 1, tideDir: 1,
    you: makeSide('You, the Tidecaller', 'Tidecaller', 30, PLAYER_DECK, rng),
    foe: makeSide('The Drowned Admiral', 'Drowned Admiral', 34, ADMIRAL_DECK, rng),
    log: [], over: false, winner: null,
    stats: { played: 0, foePlayed: 0, damageDealt: 0, damageTaken: 0, kills: 0, foeKills: 0, spells: 0 },
  };
  for (let i = 0; i < 4; i++) { drawCard(state, 'you'); drawCard(state, 'foe'); }
  beginTurn(state, 'you', []);
  log(state, 'The court convenes. The tide is rising — Tide creatures Surge.');
  return state;
}

export function other(side) { return side === 'you' ? 'foe' : 'you'; }
export function cardOf(cr) { return CARD_BY_ID[cr.cardId]; }

/** The tide bonus a suit enjoys right now: the heart of the game. */
export function tideBonus(state, suit) {
  if (suit === 'tide') return Math.max(0, state.tide);
  if (suit === 'reef') return Math.max(0, -state.tide);
  return 0; // storm ignores the dial
}
export function liveAtk(state, cr) {
  return cr.atk + cr.buffAtk + tideBonus(state, cardOf(cr).suit);
}
export function hasKw(cr, kw) { return cardOf(cr).kw.includes(kw); }
export function canAttack(state, side, cr) {
  return state.turn === side && !state.over && !cr.sick && !cr.attacked && liveAtk(state, cr) > 0;
}
/** Legal attack targets: Bulwarks must be attacked first, else anything. */
export function legalTargets(state, side) {
  const foe = state[other(side)];
  const bulwarks = foe.board.filter((cr) => hasKw(cr, 'bulwark'));
  return bulwarks.length ? bulwarks.map((cr) => cr.uid) : [...foe.board.map((cr) => cr.uid), 'hero'];
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function drawCard(state, side) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.hp -= s.fatigue;
    log(state, `${s.title} draws from an empty sea — ${s.fatigue} fatigue.`);
    checkOver(state);
    return null;
  }
  const id = s.deck.pop();
  if (s.hand.length >= HAND_MAX) {
    log(state, `${s.title}'s hand is full — ${CARD_BY_ID[id].name} is lost to the deep.`);
    return null;
  }
  s.hand.push(id);
  return id;
}

function beginTurn(state, side, events) {
  const s = state[side];
  s.maxShells = Math.min(SHELLS_MAX, s.maxShells + 1);
  s.shells = s.maxShells;
  for (const cr of s.board) { cr.sick = false; cr.attacked = false; }
  if (!(side === 'you' && state.round === 1)) drawCard(state, side);
  events.push({ type: 'turn', side });
}

function checkOver(state) {
  if (state.over) return;
  if (state.foe.hp <= 0 && state.you.hp > 0) finish(state, 'you');
  else if (state.you.hp <= 0) finish(state, 'foe');
}
function finish(state, winner) {
  state.over = true;
  state.winner = winner;
  log(state, winner === 'you'
    ? 'The Admiral salutes, and sinks. The court is yours.'
    : 'The sea closes over you. The Admiral keeps his court.');
}

/** Advance the pendulum one step; bounce at the ends. Returns the new tide. */
export function stepTide(state) {
  let next = state.tide + state.tideDir;
  if (next > TIDE_MAX || next < TIDE_MIN) {
    state.tideDir = -state.tideDir;
    next = state.tide + state.tideDir;
  }
  state.tide = next;
  return next;
}

export function tideWord(tide) {
  return { '-3': 'Dead Low', '-2': 'Low Water', '-1': 'Ebbing', 0: 'Slack Water',
           1: 'Rising', 2: 'High Water', 3: 'King Tide' }[tide];
}

/**
 * Play hand[index] for `side`. targetUid is required for zap/aegis spells.
 * Returns { ok, events } — events describe everything that happened, in order.
 */
export function playCard(state, side, index, targetUid = null) {
  const s = state[side];
  const foe = state[other(side)];
  const events = [];
  if (state.over || state.turn !== side) return { ok: false, events };
  const cardId = s.hand[index];
  if (!cardId) return { ok: false, events };
  const card = CARD_BY_ID[cardId];
  if (card.cost > s.shells) return { ok: false, events };
  if (card.kind === 'creature' && s.board.length >= BOARD_MAX) return { ok: false, events };
  if (card.spell === 'zap' && !foe.board.some((cr) => cr.uid === targetUid)) return { ok: false, events };
  if (card.spell === 'aegis' && !s.board.some((cr) => cr.uid === targetUid)) return { ok: false, events };

  s.hand.splice(index, 1);
  s.shells -= card.cost;
  if (side === 'you') state.stats.played++; else state.stats.foePlayed++;
  events.push({ type: 'play', side, cardId });

  if (card.kind === 'creature') {
    const cr = makeCreature(cardId);
    s.board.push(cr);
    log(state, `${s.title} summons ${card.name} (${liveAtk(state, cr)}/${cr.hp}).`);
    const mend = card.kw.includes('mend3') ? 3 : card.kw.includes('mend2') ? 2 : 0;
    if (mend && s.hp < s.maxHp) {
      const healed = Math.min(mend, s.maxHp - s.hp);
      s.hp += healed;
      events.push({ type: 'heal', side, amount: healed });
      log(state, `${card.name} mends ${s.title} for ${healed}.`);
    }
    events.push({ type: 'summon', side, uid: cr.uid });
  } else {
    if (side === 'you') state.stats.spells++;
    castSpell(state, side, card, targetUid, events);
  }
  sweepDead(state, events);
  checkOver(state);
  return { ok: true, events };
}

function castSpell(state, side, card, targetUid, events) {
  const s = state[side];
  const foe = state[other(side)];
  log(state, `${s.title} casts ${card.name}.`);
  events.push({ type: 'spell', side, cardId: card.id });
  switch (card.spell) {
    case 'reverse': {
      state.tide = -state.tide;
      state.tideDir = -state.tideDir;
      log(state, `The tide mirrors to ${state.tide > 0 ? '+' : ''}${state.tide} (${tideWord(state.tide)}).`);
      events.push({ type: 'tide', tide: state.tide });
      break;
    }
    case 'zap': {
      const target = foe.board.find((cr) => cr.uid === targetUid);
      damageCreature(state, other(side), target, card.amount, events);
      break;
    }
    case 'blessing': {
      const healed = Math.min(card.amount, s.maxHp - s.hp);
      s.hp += healed;
      events.push({ type: 'heal', side, amount: healed });
      drawCard(state, side);
      log(state, `${s.title} heals ${healed} and draws.`);
      break;
    }
    case 'aegis': {
      const target = s.board.find((cr) => cr.uid === targetUid);
      target.buffAtk += 2; target.hp += 3; target.maxHp += 3;
      events.push({ type: 'buff', side, uid: target.uid });
      log(state, `${cardOf(target).name} gains +2/+3.`);
      break;
    }
    case 'surge': {
      for (const cr of [...foe.board]) damageCreature(state, other(side), cr, card.amount, events);
      break;
    }
  }
}

function damageCreature(state, ownerSide, cr, amount, events) {
  cr.hp -= amount;
  events.push({ type: 'damage', side: ownerSide, uid: cr.uid, amount });
  log(state, `${cardOf(cr).name} takes ${amount} damage.`);
}

function sweepDead(state, events) {
  for (const side of ['you', 'foe']) {
    const dead = state[side].board.filter((cr) => cr.hp <= 0);
    for (const cr of dead) {
      events.push({ type: 'death', side, uid: cr.uid, cardId: cr.cardId });
      log(state, `${cardOf(cr).name} sinks beneath the court.`);
      if (side === 'foe') state.stats.kills++; else state.stats.foeKills++;
    }
    state[side].board = state[side].board.filter((cr) => cr.hp > 0);
  }
}

/** Attack with creature uid at targetUid (or 'hero'). Simultaneous damage. */
export function attack(state, side, uid, targetUid) {
  const events = [];
  if (state.over || state.turn !== side) return { ok: false, events };
  const s = state[side];
  const foeSide = other(side);
  const foe = state[foeSide];
  const attacker = s.board.find((cr) => cr.uid === uid);
  if (!attacker || !canAttack(state, side, attacker)) return { ok: false, events };
  if (!legalTargets(state, side).includes(targetUid)) return { ok: false, events };

  attacker.attacked = true;
  const atk = liveAtk(state, attacker);
  events.push({ type: 'attack', side, uid, targetUid, amount: atk });

  if (targetUid === 'hero') {
    foe.hp -= atk;
    if (side === 'you') state.stats.damageDealt += atk; else state.stats.damageTaken += atk;
    events.push({ type: 'heroDamage', side: foeSide, amount: atk });
    log(state, `${cardOf(attacker).name} strikes ${foe.title} for ${atk}.`);
  } else {
    const target = foe.board.find((cr) => cr.uid === targetUid);
    const back = liveAtk(state, target);
    log(state, `${cardOf(attacker).name} (${atk}) clashes with ${cardOf(target).name} (${back}).`);
    damageCreature(state, foeSide, target, atk, events);
    if (back > 0) damageCreature(state, side, attacker, back, events);
    if (hasKw(attacker, 'splash')) {
      const idx = foe.board.indexOf(target);
      for (const nb of [foe.board[idx - 1], foe.board[idx + 1]]) {
        if (nb) { damageCreature(state, foeSide, nb, 1, events); log(state, `Splash catches ${cardOf(nb).name}.`); }
      }
    }
  }
  sweepDead(state, events);
  checkOver(state);
  if (state.over) events.push({ type: 'over', winner: state.winner });
  return { ok: true, events };
}

/** End `side`'s turn: hand over, and at the round boundary swing the tide. */
export function endTurn(state, side) {
  const events = [];
  if (state.over || state.turn !== side) return { ok: false, events };
  if (side === 'foe') {
    state.round += 1;
    const before = state.tide;
    stepTide(state);
    events.push({ type: 'tide', tide: state.tide });
    log(state, `Round ${state.round}: the tide swings ${before > 0 ? '+' : ''}${before} → ${state.tide > 0 ? '+' : ''}${state.tide} (${tideWord(state.tide)}).`);
    state.turn = 'you';
    beginTurn(state, 'you', events);
  } else {
    state.turn = 'foe';
    beginTurn(state, 'foe', events);
  }
  checkOver(state);
  if (state.over) events.push({ type: 'over', winner: state.winner });
  return { ok: true, events };
}
