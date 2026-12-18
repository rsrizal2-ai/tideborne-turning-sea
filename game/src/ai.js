// The Drowned Admiral: a tide-aware heuristic opponent. He values creatures by
// their LIVE attack (so he knows exactly when the dial favours him), spends removal
// on your biggest threat, trades up where he can, flips the tide when it hurts him,
// and always checks for lethal first. chooseAction returns ONE action at a time so
// the UI can animate his turn step by step; the simulator just loops it.

import { CARD_BY_ID } from './cards.js';
import {
  BOARD_MAX, canAttack, cardOf, hasKw, legalTargets, liveAtk, other, tideBonus,
} from './engine.js';

/** How much a creature on the board is worth right now, tide included. */
export function creatureValue(state, cr) {
  const card = cardOf(cr);
  let v = liveAtk(state, cr) * 1.15 + cr.hp * 0.85;
  if (hasKw(cr, 'bulwark')) v += 1.2;
  if (hasKw(cr, 'splash')) v += 1.0;
  if (hasKw(cr, 'swift')) v += 0.6;
  v += card.cost * 0.25;
  return v;
}

/** Would the tide, mirrored, favour `side`'s board more than the current one? */
function tideFlipGain(state, side) {
  const gain = (tide) => {
    let g = 0;
    for (const cr of state[side].board) {
      const suit = cardOf(cr).suit;
      g += suit === 'tide' ? Math.max(0, tide) : suit === 'reef' ? Math.max(0, -tide) : 0;
    }
    for (const cr of state[other(side)].board) {
      const suit = cardOf(cr).suit;
      g -= suit === 'tide' ? Math.max(0, tide) : suit === 'reef' ? Math.max(0, -tide) : 0;
    }
    return g;
  };
  return gain(-state.tide) - gain(state.tide);
}

/**
 * Pick the next action for `side`:
 *   { kind: 'play', index, targetUid } | { kind: 'attack', uid, targetUid } | { kind: 'end' }
 */
export function chooseAction(state, side) {
  const s = state[side];
  const foe = state[other(side)];
  const ready = s.board.filter((cr) => canAttack(state, side, cr));
  const targets = legalTargets(state, side);
  const heroOpen = targets.includes('hero');

  // 1) Lethal: every ready attacker (plus a zap-free board) straight at the hero.
  if (heroOpen) {
    const total = ready.reduce((sum, cr) => sum + liveAtk(state, cr), 0);
    if (total >= foe.hp && ready.length) {
      const best = ready.sort((a, b) => liveAtk(state, b) - liveAtk(state, a))[0];
      return { kind: 'attack', uid: best.uid, targetUid: 'hero' };
    }
  }

  // 2) Play cards: best value first, tide-aware. Spells get judged on effect.
  let bestPlay = null;
  s.hand.forEach((cardId, index) => {
    const card = CARD_BY_ID[cardId];
    if (card.cost > s.shells) return;
    let score = -Infinity;
    let targetUid = null;
    if (card.kind === 'creature') {
      if (s.board.length >= BOARD_MAX) return;
      const bonus = tideBonus(state, card.suit);
      score = (card.atk + bonus) * 1.15 + card.hp * 0.85 - card.cost * 0.55;
      if (card.kw.includes('bulwark')) score += foe.board.length ? 1.4 : 0.7;
      if (card.kw.includes('swift')) score += heroOpen ? 1.1 : 0.4;
      if (card.kw.includes('splash')) score += foe.board.length >= 2 ? 1.0 : 0.2;
      if (card.kw.includes('mend2') || card.kw.includes('mend3')) {
        score += s.hp <= s.maxHp - 6 ? 1.2 : 0.1;
      }
      // Hold a big Surge/Anchor body one round if the dial is about to favour it
      // and nothing is pressing — but never hold cheap cards.
      if (card.cost >= 5 && bonus === 0 && s.hp > 12) score -= 1.6;
    } else if (card.spell === 'zap') {
      const threats = foe.board.filter((cr) => cr.hp <= card.amount)
        .sort((a, b) => creatureValue(state, b) - creatureValue(state, a));
      if (threats.length && creatureValue(state, threats[0]) >= 4.2) {
        score = creatureValue(state, threats[0]) * 0.9;
        targetUid = threats[0].uid;
      }
    } else if (card.spell === 'surge') {
      const hits = foe.board.filter((cr) => cr.hp <= card.amount).length;
      if (foe.board.length >= 3 || hits >= 2) score = 2.2 + hits * 1.8;
    } else if (card.spell === 'reverse') {
      const gain = tideFlipGain(state, side);
      if (gain >= 3) score = gain * 0.9;
    } else if (card.spell === 'blessing') {
      if (s.hp <= s.maxHp - 7 || s.hand.length <= 2) score = 2.6;
    } else if (card.spell === 'aegis') {
      const mine = [...s.board].sort((a, b) => creatureValue(state, b) - creatureValue(state, a));
      if (mine.length && liveAtk(state, mine[0]) >= 3) { score = 3.0; targetUid = mine[0].uid; }
    }
    if (score > 0.4 && (!bestPlay || score > bestPlay.score)) {
      bestPlay = { kind: 'play', index, targetUid, score };
    }
  });
  // Cheap plays before attacks (a Swift summon may join the attack); expensive
  // plays after favourable trades have cleared the way.
  if (bestPlay && CARD_BY_ID[s.hand[bestPlay.index]].cost <= 3) return bestPlay;

  // 3) Attacks: take winning trades, clear Bulwarks, else go face when ahead.
  let bestAttack = null;
  for (const cr of ready) {
    const atk = liveAtk(state, cr);
    for (const t of targets) {
      let score = -Infinity;
      if (t === 'hero') {
        const myBoard = s.board.reduce((sum, c) => sum + creatureValue(state, c), 0);
        const foeBoard = foe.board.reduce((sum, c) => sum + creatureValue(state, c), 0);
        score = atk * 0.95 + (myBoard >= foeBoard ? 0.8 : -1.2) + (foe.hp <= 12 ? 1.5 : 0);
        if (foe.board.length === 0) score += 1.0;
      } else {
        const target = foe.board.find((c) => c.uid === t);
        const kills = atk >= target.hp;
        const dies = liveAtk(state, target) >= cr.hp;
        const splashBonus = hasKw(cr, 'splash') ? 0.7 : 0;
        if (kills && !dies) score = creatureValue(state, target) + splashBonus;          // free kill
        else if (kills && dies) score = creatureValue(state, target) - creatureValue(state, cr) + 1.6 + splashBonus;
        else if (!dies) score = atk * 0.35 + splashBonus;                                 // chip safely
        else score = atk * 0.2 - creatureValue(state, cr) * 0.5;                          // bad trade
        if (hasKw(target, 'bulwark') && kills) score += 1.3;                              // open the gate
      }
      if (!bestAttack || score > bestAttack.score) {
        bestAttack = { kind: 'attack', uid: cr.uid, targetUid: t, score };
      }
    }
  }
  if (bestAttack && bestAttack.score > 0.55) return bestAttack;
  if (bestPlay) return bestPlay;
  if (bestAttack && bestAttack.score > -0.5) return bestAttack;
  return { kind: 'end' };
}
