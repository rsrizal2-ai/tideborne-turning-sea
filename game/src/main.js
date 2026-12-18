// TIDEBORNE main: input (mouse + keyboard), turn flow with an animated Admiral,
// event-driven effects (floaters, particles, banners, synth sound), and
// deterministic ?shot= staging of real game states for the screenshots.

import { CARD_BY_ID } from './cards.js';
import {
  attack, canAttack, endTurn, legalTargets, makeCreature, newGame, playCard, tideWord,
} from './engine.js';
import { chooseAction } from './ai.js';
import { H, W, renderEnd, renderGame, renderTitle } from './render.js';
import { initAudio, isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed')) || 20261218;

const ui = {
  screen: 'title', state: null, selectedHand: null, selectedAttacker: null,
  targeting: null, targets: null, hoverHand: null, message: null,
  banner: null, floaters: [], particles: [], help: false, muted: false, busy: false,
};
let hits = [];
let aiTimer = null;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function startGame(seed) {
  clearTimeout(aiTimer);
  ui.state = newGame(seed);
  ui.screen = 'game';
  ui.selectedHand = ui.selectedAttacker = ui.targeting = ui.targets = null;
  ui.message = null; ui.busy = false; ui.floaters = []; ui.particles = [];
  showBanner('THE COURT CONVENES');
  announce('Duel started. Tide rising. Your turn.');
}

function showBanner(text, life = 1.6) { ui.banner = { text, life }; }

function posOf(uid, side) {
  const hit = hits.find((h) => h.id === 'creature' && h.uid === uid);
  if (hit) return { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 };
  return { x: 622, y: side === 'foe' ? 130 : 298 };
}
function heroPos(side) { return { x: 91, y: side === 'foe' ? 77 : 403 }; }

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 0.6 + Math.random() * 2.2;
    ui.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.7,
      r: 1.6 + Math.random() * 2.6, color, life: 0.9,
    });
  }
}
function floater(x, y, text, color, size = 26) {
  ui.floaters.push({ x, y, text, color, size, life: 1.25 });
}

/** Turn engine events into sound, floaters and particles. */
function playEvents(events) {
  for (const ev of events) {
    switch (ev.type) {
      case 'summon': {
        const p = posOf(ev.uid, ev.side);
        burst(p.x, p.y + 30, ev.side === 'you' ? '#7fd4ff' : '#d9b8ff', 14);
        sfx.play();
        break;
      }
      case 'spell': sfx.spell(); break;
      case 'attack': sfx.attack(); break;
      case 'damage': {
        const p = posOf(ev.uid, ev.side);
        floater(p.x, p.y - 34, `−${ev.amount}`, '#ff9a7a');
        burst(p.x, p.y, '#ffb08a', 8);
        break;
      }
      case 'heroDamage': {
        const p = heroPos(ev.side);
        floater(p.x, p.y - 46, `−${ev.amount}`, '#ff7a6b', 32);
        burst(p.x, p.y, '#ff9a7a', 18);
        sfx.heroHit();
        break;
      }
      case 'heal': {
        const p = heroPos(ev.side);
        floater(p.x, p.y - 46, `+${ev.amount}`, '#8affb0', 26);
        sfx.heal();
        break;
      }
      case 'buff': {
        const p = posOf(ev.uid, ev.side);
        floater(p.x, p.y - 34, '+2/+3', '#ffd970', 22);
        burst(p.x, p.y, '#ffd970', 12);
        break;
      }
      case 'death': {
        const p = posOf(ev.uid, ev.side);
        burst(p.x, p.y, '#9fd8f5', 22);
        floater(p.x, p.y - 20, 'sunk', '#a9c6d8', 17);
        sfx.death();
        break;
      }
      case 'tide':
        showBanner(`TIDE ${ev.tide > 0 ? '+' : ''}${ev.tide} · ${tideWord(ev.tide).toUpperCase()}`);
        sfx.tide();
        break;
      case 'over':
        ui.screen = 'end';
        if (ev.winner === 'you') sfx.win(); else sfx.loss();
        announce(ev.winner === 'you' ? 'You win the duel.' : 'The Admiral wins the duel.');
        break;
    }
  }
}

function clearSelection() {
  ui.selectedHand = ui.selectedAttacker = ui.targeting = ui.targets = null;
}

function tryPlayHand(index) {
  const state = ui.state;
  if (!state || state.turn !== 'you' || state.over || ui.busy) return;
  const cardId = state.you.hand[index];
  if (!cardId) return;
  const card = CARD_BY_ID[cardId];
  if (card.cost > state.you.shells) { ui.message = `Not enough shells for ${card.name} (needs ${card.cost}).`; sfx.error(); return; }
  if (card.spell === 'zap' || card.spell === 'aegis') {
    const pool = card.spell === 'zap' ? state.foe.board : state.you.board;
    if (!pool.length) { ui.message = `${card.name} needs a creature to target.`; sfx.error(); return; }
    ui.selectedHand = index;
    ui.targeting = card.spell;
    ui.targets = pool.map((cr) => cr.uid);
    ui.selectedAttacker = null;
    ui.message = card.spell === 'zap' ? 'Riptide Lash: choose an enemy creature.' : 'Coral Aegis: choose a friendly creature.';
    sfx.select();
    return;
  }
  const result = playCard(state, 'you', index);
  if (!result.ok) { ui.message = 'Your court is full (5 creatures).'; sfx.error(); return; }
  clearSelection();
  ui.message = null;
  playEvents(result.events);
}

function tryAttackWith(uid) {
  const state = ui.state;
  const cr = state.you.board.find((c) => c.uid === uid);
  if (!cr || !canAttack(state, 'you', cr)) {
    if (cr?.sick) ui.message = 'That creature just arrived — it attacks next turn (unless Swift).';
    else if (cr?.attacked) ui.message = 'That creature has already attacked.';
    sfx.error();
    return;
  }
  ui.selectedAttacker = uid;
  ui.targeting = 'attack';
  ui.targets = legalTargets(state, 'you');
  ui.selectedHand = null;
  ui.message = ui.targets.includes('hero')
    ? 'Choose a target — the Admiral himself is open.'
    : 'A Bulwark guards the Admiral — it must fall first.';
  sfx.select();
}

function resolveTarget(hit) {
  const state = ui.state;
  if (ui.targeting === 'attack' && ui.selectedAttacker) {
    const targetUid = hit.id === 'hero' ? 'hero' : hit.uid;
    if (!ui.targets.includes(targetUid)) { ui.message = 'That target is guarded by a Bulwark.'; sfx.error(); return; }
    const result = attack(state, 'you', ui.selectedAttacker, targetUid);
    clearSelection(); ui.message = null;
    if (result.ok) playEvents(result.events);
    return;
  }
  if ((ui.targeting === 'zap' || ui.targeting === 'aegis') && ui.selectedHand !== null) {
    if (hit.id !== 'creature' || !ui.targets.includes(hit.uid)) { sfx.error(); return; }
    const result = playCard(state, 'you', ui.selectedHand, hit.uid);
    clearSelection(); ui.message = null;
    if (result.ok) playEvents(result.events);
  }
}

function endPlayerTurn() {
  const state = ui.state;
  if (!state || state.turn !== 'you' || state.over || ui.busy) return;
  clearSelection(); ui.message = null;
  const result = endTurn(state, 'you');
  if (!result.ok) return;
  playEvents(result.events);
  if (state.over) return;
  ui.busy = true;
  showBanner('THE ADMIRAL MOVES', 1.1);
  aiTimer = setTimeout(aiStep, 780);
}

function aiStep() {
  const state = ui.state;
  if (!state || state.over || state.turn !== 'foe') { ui.busy = false; return; }
  const action = chooseAction(state, 'foe');
  if (action.kind === 'end') {
    const result = endTurn(state, 'foe');
    ui.busy = false;
    playEvents(result.events);
    if (!state.over) {
      showBanner(`ROUND ${state.round} · TIDE ${state.tide > 0 ? '+' : ''}${state.tide}`, 1.3);
      announce(`Round ${state.round}. Tide ${state.tide}. Your turn.`);
    }
    return;
  }
  const result = action.kind === 'play'
    ? playCard(state, 'foe', action.index, action.targetUid)
    : attack(state, 'foe', action.uid, action.targetUid);
  if (result.ok) playEvents(result.events);
  if (state.over) { ui.busy = false; return; }
  aiTimer = setTimeout(aiStep, result.ok ? 820 : 60);
}

// ---- input -------------------------------------------------------------------

function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}
function hitAt(x, y) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

canvas.addEventListener('pointerdown', (ev) => {
  initAudio();
  const { x, y } = toLogical(ev);
  const hit = hitAt(x, y);
  if (ui.help) { ui.help = false; return; }
  if (!hit) { if (ui.targeting) { clearSelection(); ui.message = null; } return; }
  switch (hit.id) {
    case 'start': startGame(seedParam + Math.floor(Math.random() * 100000)); break;
    case 'restart': startGame(seedParam + Math.floor(Math.random() * 100000)); break;
    case 'help': ui.help = true; break;
    case 'mute': ui.muted = setMuted(!isMuted()); break;
    case 'endTurn': endPlayerTurn(); break;
    case 'hand': tryPlayHand(hit.index); break;
    case 'creature':
      if (ui.targeting) resolveTarget(hit);
      else if (hit.side === 'you' && ui.state.turn === 'you' && !ui.busy) tryAttackWith(hit.uid);
      break;
    case 'hero':
      if (ui.targeting === 'attack' && hit.side === 'foe') resolveTarget(hit);
      break;
  }
});
canvas.addEventListener('pointermove', (ev) => {
  const { x, y } = toLogical(ev);
  const hit = hitAt(x, y);
  ui.hoverHand = hit?.id === 'hand' ? hit.index : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});

window.addEventListener('keydown', (ev) => {
  initAudio();
  const key = ev.key.toLowerCase();
  if (key === 'h') { ui.help = !ui.help; return; }
  if (key === 'm') { ui.muted = setMuted(!isMuted()); return; }
  if (key === 'escape') { clearSelection(); ui.message = null; ui.help = false; return; }
  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { startGame(seedParam); return; }
  if (key === 'r' && ui.screen !== 'title') { startGame(seedParam + Math.floor(Math.random() * 100000)); return; }
  if (ui.screen !== 'game') return;
  if (key === 'enter') { endPlayerTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 7) tryPlayHand(n - 1);
});

// ---- deterministic screenshot staging (real states, real engine) -------------

function stageCreature(state, side, cardId, { hp = null, sick = false, attacked = false, buffAtk = 0 } = {}) {
  const cr = makeCreature(cardId);
  if (hp !== null) cr.hp = hp;
  cr.sick = sick; cr.attacked = attacked; cr.buffAtk = buffAtk;
  state[side].board.push(cr);
  return cr;
}

function stageShot(name) {
  const state = newGame(20261218);
  ui.state = state;
  if (name === 'title') { ui.screen = 'title'; return; }
  state.round = 6;
  state.tide = 2; state.tideDir = 1;
  state.you.hp = 21; state.you.shells = 5; state.you.maxShells = 6;
  state.foe.hp = 18; state.foe.shells = 2; state.foe.maxShells = 6;
  state.you.board = []; state.foe.board = [];
  stageCreature(state, 'you', 'moonjelly');
  stageCreature(state, 'you', 'silverfin', { hp: 2 });
  const leviathan = stageCreature(state, 'you', 'leviathan-calf');
  stageCreature(state, 'you', 'tempest-eel');
  stageCreature(state, 'foe', 'coral-golem');
  stageCreature(state, 'foe', 'hermit-colossus', { hp: 5 });
  stageCreature(state, 'foe', 'gullwing-raider');
  stageCreature(state, 'foe', 'drowned-knight', { hp: 3 });
  state.you.hand = ['turn-the-tide', 'storm-herald', 'brine-blessing', 'reefback-turtle', 'kelp-sprite'];
  state.foe.hand = ['riptidelash', 'sunken-idol', 'anemone-warden', 'storm-surge'];
  state.you.deck = state.you.deck.slice(0, 11);
  state.foe.deck = state.foe.deck.slice(0, 10);
  state.log = [
    'Round 6: the tide swings +1 → +2 (High Water).',
    'Drowned Admiral summons Drowned Knight (6/4).',
    'Silverfin Duelist (5) clashes with Hermit Colossus (3).',
    'Hermit Colossus takes 5 damage.',
    'Your Tide creatures Surge at +2 — strike while the water is high.',
  ];
  state.stats = { played: 9, foePlayed: 10, damageDealt: 16, damageTaken: 9, kills: 4, foeKills: 3, spells: 2 };

  if (name === 'play') {
    ui.screen = 'game';
    ui.selectedAttacker = leviathan.uid;
    ui.targeting = 'attack';
    ui.targets = legalTargets(state, 'you');
    ui.message = 'Leviathan Calf Surges to 7 ATK — a Bulwark guards the Admiral.';
    return;
  }
  if (name === 'win') {
    state.foe.hp = 6;
    state.foe.board = state.foe.board.filter((cr) => cr.cardId !== 'coral-golem');
    ui.screen = 'game';
    const result = attack(state, 'you', leviathan.uid, 'hero');
    if (result.ok) { ui.screen = 'end'; }
    return;
  }
  if (name === 'loss') {
    state.you.hp = 5;
    state.you.board = state.you.board.filter((cr) => cr.cardId !== 'moonjelly');
    state.turn = 'foe';
    const roc = stageCreature(state, 'foe', 'thunder-roc');
    ui.screen = 'game';
    const result = attack(state, 'foe', roc.uid, 'hero');
    if (result.ok) { ui.screen = 'end'; }
  }
}

// ---- frame loop ----------------------------------------------------------------

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) stageShot(shot);
else { ui.state = newGame(seedParam); ui.screen = 'title'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (ui.banner) { ui.banner.life -= dt; if (ui.banner.life <= 0) ui.banner = null; }
    for (const f of ui.floaters) { f.y -= dt * 42; f.life -= dt; }
    ui.floaters = ui.floaters.filter((f) => f.life > 0);
    for (const p of ui.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += dt * 1.4; p.life -= dt * 1.1;
    }
    ui.particles = ui.particles.filter((p) => p.life > 0);
  }
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  const t = shot ? 1200 : now;
  if (ui.screen === 'title') hits = renderTitle(ctx, ui, t);
  else if (ui.screen === 'end') hits = renderEnd(ctx, ui, t);
  else hits = renderGame(ctx, ui, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
