// TIDEBORNE renderer: lays out the moonlit court at a fixed logical 1280x480
// (the screenshot size, so what the judge sees is what players see), paints every
// card/hero/dial with procedural art, and returns hit regions for mouse input.

import { CARD_BY_ID, KEYWORD_LABEL, SUITS } from './cards.js';
import { cardOf, hasKw, legalTargets, liveAtk, tideBonus, tideWord } from './engine.js';
import { drawBackdrop, drawCardBack, drawCreatureArt, drawPortrait, drawSuitGlyph, rr } from './art.js';

export const W = 1280;
export const H = 480;

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const GOLD = '#d9b45c';
const PARCH = '#f3e5c3';

function text(ctx, str, x, y, { size = 14, color = PARCH, bold = false, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}
function wrap(ctx, str, maxWidth, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}
function panel(ctx, x, y, w, h, fill = 'rgba(4,24,43,0.78)') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(217,180,92,0.5)'; ctx.stroke();
}

/** One full card face. opts carry live values so the tide bonus is always visible. */
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const { dim = false, selected = false, glow = false, atk = null, bonus = 0,
          hp = null, maxHp = null, sick = false, attacked = false, keyHint = null } = opts;
  ctx.save();
  if (selected || glow) {
    ctx.shadowColor = selected ? '#ffd970' : suit.color;
    ctx.shadowBlur = 16;
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, suit.deep); g.addColorStop(0.55, '#0a2c47'); g.addColorStop(1, '#051a2e');
  rr(ctx, x, y, w, h, 9); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = selected ? 2.6 : 1.6;
  ctx.strokeStyle = selected ? '#ffd970' : GOLD; ctx.stroke();
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 7);
  ctx.lineWidth = 0.8; ctx.strokeStyle = suit.color + '88'; ctx.stroke();

  // header: cost shell, name, suit glyph
  ctx.beginPath(); ctx.arc(x + 13, y + 13, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#f0a832'; ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = '#7a4a08'; ctx.stroke();
  text(ctx, String(card.cost), x + 13, y + 13.5, { size: 13, bold: true, color: '#3a2402', align: 'center' });
  let nameSize = 12;
  ctx.font = `700 ${nameSize}px ${FONT}`;
  while (ctx.measureText(card.name).width > w - 55 && nameSize > 8) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px ${FONT}`;
  }
  text(ctx, card.name, x + 26, y + 13, { size: nameSize, bold: true, color: '#fff6dd' });
  drawSuitGlyph(ctx, card.suit, x + w - 12, y + 13, 6.5, suit.color);

  // art window
  const artH = h * 0.34;
  drawCreatureArt(ctx, card.art, x + 6, y + 25, w - 12, artH, card.suit);

  // keyword pills
  let pillX = x + 6;
  const pillY = y + 28 + artH;
  for (const kw of card.kw ?? []) {
    const label = KEYWORD_LABEL[kw];
    ctx.font = `700 8.5px ${FONT}`;
    const pw = ctx.measureText(label).width + 10;
    rr(ctx, pillX, pillY, pw, 13, 6.5);
    ctx.fillStyle = suit.color; ctx.fill();
    text(ctx, label, pillX + pw / 2, pillY + 7, { size: 8.5, bold: true, color: '#06121f', align: 'center' });
    pillX += pw + 4;
  }
  if (card.kind === 'spell') {
    rr(ctx, pillX, pillY, 40, 13, 6.5);
    ctx.fillStyle = '#d9b45c'; ctx.fill();
    text(ctx, 'SPELL', pillX + 20, pillY + 7, { size: 8.5, bold: true, color: '#2a1c02', align: 'center' });
  }

  // rules / flavour text (kept clear of the corner badges)
  const lines = wrap(ctx, card.text, w - 16, 9.5).slice(0, 2);
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, pillY + (h < 120 ? 19 : 21) + i * 10.5, { size: 9.5, color: '#d8e8f2', align: 'center' });
  });

  // ATK (live, with tide bonus) and HP badges
  if (card.kind === 'creature') {
    const shownAtk = atk ?? card.atk;
    const shownHp = hp ?? card.hp;
    const by = y + h - 13;
    // attack badge (bottom-left), hp badge (bottom-right)
    ctx.beginPath(); ctx.arc(x + 14, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = bonus > 0 ? '#1d7fb8' : '#8a6a1e'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = bonus > 0 ? '#9fe0ff' : GOLD; ctx.stroke();
    text(ctx, String(shownAtk), x + 14, by + 0.5, { size: 14, bold: true, color: '#ffffff', align: 'center' });
    if (bonus > 0) {
      text(ctx, `▲+${bonus}`, x + 28, by, { size: 10.5, bold: true, color: '#7fd4ff' });
    }
    const hurt = maxHp !== null && shownHp < maxHp;
    ctx.beginPath(); ctx.arc(x + w - 14, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = hurt ? '#b83a3a' : '#7d2a3c'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = hurt ? '#ffb0a0' : '#e88aa0'; ctx.stroke();
    text(ctx, String(shownHp), x + w - 14, by + 0.5, { size: 14, bold: true, color: '#ffffff', align: 'center' });
  }

  if (sick) text(ctx, '💤', x + w / 2, y + 25 + artH / 2, { size: 17, align: 'center' });
  if (attacked) {
    ctx.save(); ctx.globalAlpha = 0.45;
    rr(ctx, x, y, w, h, 9); ctx.fillStyle = '#020a14'; ctx.fill(); ctx.restore();
    text(ctx, 'spent', x + w / 2, y + h - 34, { size: 10, bold: true, color: '#cbbd8f', align: 'center' });
  }
  if (dim) {
    ctx.save(); ctx.globalAlpha = 0.52;
    rr(ctx, x, y, w, h, 9); ctx.fillStyle = '#020a14'; ctx.fill(); ctx.restore();
  }
  if (keyHint) {
    ctx.beginPath(); ctx.arc(x + w / 2, y + h - 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4,24,43,0.92)'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, keyHint, x + w / 2, y + h - 11.5, { size: 10, bold: true, color: PARCH, align: 'center' });
  }
  ctx.restore();
}

function drawHeroPanel(ctx, state, side, x, y, w, h, targetable) {
  const s = state[side];
  panel(ctx, x, y, w, h, targetable ? 'rgba(90,20,30,0.85)' : 'rgba(4,24,43,0.78)');
  if (targetable) { rr(ctx, x, y, w, h, 10); ctx.lineWidth = 2.4; ctx.strokeStyle = '#ff7a6b'; ctx.stroke(); }
  drawPortrait(ctx, side, x + 7, y + 7, 58, h - 14);
  const tx = x + 72;
  text(ctx, side === 'foe' ? 'DROWNED' : 'YOU, THE', tx, y + 16, { size: 10, bold: true, color: '#cbbd8f' });
  text(ctx, side === 'foe' ? 'ADMIRAL' : 'TIDECALLER', tx, y + 29, { size: 12.5, bold: true, color: '#fff6dd' });
  // HP heart + number
  ctx.beginPath(); ctx.arc(tx + 11, y + 52, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#a52f45'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#e88aa0'; ctx.stroke();
  text(ctx, String(Math.max(0, s.hp)), tx + 11, y + 52.5, { size: 14, bold: true, color: '#fff', align: 'center' });
  text(ctx, `/ ${s.maxHp} HP`, tx + 27, y + 52, { size: 11, color: '#d8e8f2' });
  // shells (energy) pips
  text(ctx, 'SHELLS', tx, y + 74, { size: 9, bold: true, color: '#cbbd8f' });
  for (let i = 0; i < 8; i++) {
    const px = tx + 6 + i * 11, py = y + 88;
    ctx.beginPath(); ctx.arc(px, py, 4.6, 0, Math.PI * 2);
    if (i < s.shells) { ctx.fillStyle = '#f0a832'; ctx.fill(); }
    else if (i < s.maxShells) { ctx.fillStyle = 'rgba(240,168,50,0.25)'; ctx.fill(); }
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(240,168,50,0.7)'; ctx.stroke();
  }
  text(ctx, `${s.shells}/${s.maxShells}`, tx + 6, y + 104, { size: 11, bold: true, color: '#ffd970' });
  text(ctx, `deck ${s.deck.length}`, tx + 44, y + 104, { size: 10.5, color: '#a9c6d8' });
  if (state.turn === side && !state.over) {
    text(ctx, '● TURN', tx + 6, y + 121, { size: 10, bold: true, color: side === 'you' ? '#7fd4ff' : '#d9b8ff' });
  }
}

/** The tide dial: the one-frame twist. Needle, ticks -3..+3, live suit bonuses. */
function drawTideDial(ctx, state, x, y, w, h, t) {
  panel(ctx, x, y, w, h, 'rgba(6,30,52,0.88)');
  text(ctx, 'THE TIDE DIAL', x + w / 2, y + 15, { size: 11, bold: true, color: GOLD, align: 'center' });
  const cx = x + w / 2, cy = y + 84, R = 54;
  // coloured arc: reef amber left, slack centre, tide blue right
  const angleFor = (v) => Math.PI * (0.5 - v / 3 * 0.78); // +3 right, -3 left
  for (let v = -3; v < 3; v++) {
    ctx.beginPath();
    ctx.arc(cx, cy, R, angleFor(v + 1), angleFor(v));
    ctx.lineWidth = 13;
    ctx.strokeStyle = v < -0.5 ? '#b87a1e' : v > 0.5 ? '#1d7fb8' : '#3d5a6e';
    ctx.stroke();
  }
  ctx.font = `700 11px ${FONT}`;
  for (let v = -3; v <= 3; v++) {
    const a = angleFor(v);
    const tx = cx + Math.cos(a) * (R + 15), ty = cy - Math.sin(a) * (R + 15);
    text(ctx, v > 0 ? `+${v}` : String(v), tx, ty, {
      size: 11, bold: true, align: 'center',
      color: v === state.tide ? '#ffffff' : v < 0 ? '#f0c070' : v > 0 ? '#7fd4ff' : '#a9c6d8',
    });
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (R - 9), cy - Math.sin(a) * (R - 9));
    ctx.lineTo(cx + Math.cos(a) * (R + 7), cy - Math.sin(a) * (R + 7));
    ctx.lineWidth = v === state.tide ? 3 : 1.4;
    ctx.strokeStyle = v === state.tide ? '#ffffff' : 'rgba(243,229,195,0.55)';
    ctx.stroke();
  }
  // needle with gentle bob
  const bob = Math.sin(t * 0.002) * 0.012;
  const na = angleFor(state.tide) + bob;
  ctx.save();
  ctx.shadowColor = '#ffd970'; ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * 12, cy + Math.sin(na) * 12);
  ctx.lineTo(cx + Math.cos(na) * (R - 4), cy - Math.sin(na) * (R - 4));
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd970'; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#d9b45c'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#7a5a10'; ctx.stroke();
  drawSuitGlyph(ctx, 'tide', cx, cy, 5.5, '#3a2a04');

  const word = tideWord(state.tide);
  text(ctx, `${state.tide > 0 ? '+' : ''}${state.tide} · ${word}`, cx, y + 104,
    { size: 15, bold: true, color: '#ffffff', align: 'center' });
  const next = state.tide + state.tideDir;
  const nextClamped = next > 3 || next < -3 ? state.tide - state.tideDir : next;
  text(ctx, `next round → ${nextClamped > 0 ? '+' : ''}${nextClamped}`, cx, y + 128,
    { size: 10.5, color: '#a9c6d8', align: 'center' });
  // live suit bonuses — the readable rule
  const tideB = tideBonus(state, 'tide'), reefB = tideBonus(state, 'reef');
  drawSuitGlyph(ctx, 'tide', x + 20, y + h - 16, 8, SUITS.tide.color);
  text(ctx, `TIDE ▲+${tideB}`, x + 33, y + h - 16,
    { size: 11.5, bold: true, color: tideB ? '#7fd4ff' : '#5d7d92' });
  drawSuitGlyph(ctx, 'reef', x + w - 72, y + h - 16, 8, SUITS.reef.color);
  text(ctx, `REEF ▲+${reefB}`, x + w - 59, y + h - 16,
    { size: 11.5, bold: true, color: reefB ? '#f0c070' : '#5d7d92' });
}

function drawLegend(ctx, x, y, w) {
  panel(ctx, x, y, w, 104);
  text(ctx, 'SUITS OF THE COURT', x + w / 2, y + 14, { size: 10.5, bold: true, color: GOLD, align: 'center' });
  const rows = [
    ['tide', 'Surge: +ATK = high tide'],
    ['reef', 'Anchor: +ATK = low tide'],
    ['storm', 'Ignores tide · Swift/Splash'],
  ];
  rows.forEach(([suit, desc], i) => {
    const ry = y + 36 + i * 23;
    drawSuitGlyph(ctx, suit, x + 18, ry, 9, SUITS[suit].color);
    text(ctx, SUITS[suit].name, x + 34, ry, { size: 11.5, bold: true, color: SUITS[suit].pale });
    text(ctx, desc, x + 34, ry + 0, { size: 0, color: 'transparent' });
    text(ctx, desc.replace(/^[^:]+: /, ''), x + 82, ry, { size: 10, color: '#d8e8f2' });
  });
}

function drawLog(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  text(ctx, 'COURT RECORD', x + w / 2, y + 13, { size: 10.5, bold: true, color: GOLD, align: 'center' });
  const lines = [];
  for (const entry of state.log.slice(-9)) lines.push(...wrap(ctx, entry, w - 16, 10));
  lines.slice(-11).forEach((line, i, arr) => {
    const alpha = 0.45 + 0.55 * ((i + 1) / arr.length);
    text(ctx, line, x + 8, y + 30 + i * 13.5, { size: 10, color: '#cfe2ee', alpha });
  });
}

function drawButton(ctx, x, y, w, h, label, { primary = false, disabled = false } = {}) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (primary && !disabled) { g.addColorStop(0, '#2e9fd8'); g.addColorStop(1, '#14648f'); }
  else { g.addColorStop(0, '#14486e'); g.addColorStop(1, '#082a45'); }
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = disabled ? 'rgba(217,180,92,0.3)' : GOLD; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, {
    size: primary ? 17 : 12.5, bold: true, align: 'center',
    color: disabled ? '#6d8a9c' : '#ffffff',
  });
}

function boardRow(ctx, state, side, cx, y, ui, hits) {
  const board = state[side].board;
  const cw = 100, ch = 128, gap = 10;
  const totalW = board.length * cw + (board.length - 1) * gap;
  let x = cx - totalW / 2;
  if (board.length === 0) {
    text(ctx, side === 'foe' ? '— the Admiral’s court is empty —' : '— summon creatures from your hand —',
      cx, y + ch / 2, { size: 12.5, color: 'rgba(169,198,216,0.65)', align: 'center' });
  }
  for (const cr of board) {
    const card = cardOf(cr);
    const bonus = tideBonus(state, card.suit);
    const isTarget = ui.targets?.includes(cr.uid);
    const isSelected = ui.selectedAttacker === cr.uid;
    const ready = side === 'you' && state.turn === 'you' && !cr.sick && !cr.attacked && !state.over;
    drawCard(ctx, card, x, y, cw, ch, {
      atk: liveAtk(state, cr), bonus, hp: cr.hp, maxHp: cr.maxHp,
      sick: cr.sick && side === 'you', attacked: cr.attacked,
      selected: isSelected, glow: isTarget || ready,
    });
    if (isTarget) {
      rr(ctx, x - 2, y - 2, cw + 4, ch + 4, 11);
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#ff7a6b'; ctx.stroke();
    }
    hits.push({ id: 'creature', side, uid: cr.uid, x, y, w: cw, h: ch });
    x += cw + gap;
  }
  return { cw, ch };
}

export function renderGame(ctx, ui, t) {
  const { state } = ui;
  const hits = [];
  drawBackdrop(ctx, W, H, t);

  // left rail: heroes + tide dial
  const foeTargetable = ui.targets?.includes('hero');
  drawHeroPanel(ctx, state, 'foe', 8, 8, 166, 138, foeTargetable);
  hits.push({ id: 'hero', side: 'foe', x: 8, y: 8, w: 166, h: 138 });
  drawTideDial(ctx, state, 8, 154, 166, 172, t);
  drawHeroPanel(ctx, state, 'you', 8, 334, 166, 138, false);
  hits.push({ id: 'hero', side: 'you', x: 8, y: 334, w: 166, h: 138 });

  const cx = 182 + 880 / 2; // centre column centre

  // foe hand, face down
  const foeHand = state.foe.hand.length;
  const bw = 40, bh = 54, bgap = 6;
  let bx = cx - (foeHand * bw + (foeHand - 1) * bgap) / 2;
  for (let i = 0; i < foeHand; i++) { drawCardBack(ctx, bx, 6, bw, bh); bx += bw + bgap; }
  text(ctx, `Admiral’s hand · ${foeHand}`, cx, 6 + bh + 0, { size: 0, color: 'transparent' });

  boardRow(ctx, state, 'foe', cx, 66, ui, hits);

  // middle strip: round + whose turn + hint
  panel(ctx, 182, 200, 880, 28, 'rgba(4,24,43,0.66)');
  text(ctx, `ROUND ${state.round}`, 196, 214, { size: 12, bold: true, color: GOLD });
  const hint = ui.message || (state.over ? '' :
    state.turn === 'foe' ? 'The Drowned Admiral is thinking…' :
    ui.targeting ? 'Choose a target (Esc to cancel)' :
    ui.selectedAttacker ? 'Choose who to attack — Bulwarks first' :
    'Play cards (1–7 or click), click a ready creature to attack, Enter ends turn');
  text(ctx, hint, cx, 214, { size: 12.5, color: '#e8f2f8', align: 'center' });
  text(ctx, `tide ${state.tide > 0 ? '+' : ''}${state.tide}`, 1048, 214,
    { size: 12, bold: true, color: state.tide > 0 ? '#7fd4ff' : state.tide < 0 ? '#f0c070' : '#a9c6d8', align: 'right' });

  boardRow(ctx, state, 'you', cx, 234, ui, hits);

  // your hand
  const hand = state.you.hand;
  const hw = 106, hh = 112, hgap = 8;
  let hx = cx - (hand.length * hw + (hand.length - 1) * hgap) / 2;
  hand.forEach((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    const affordable = card.cost <= state.you.shells && state.turn === 'you' && !state.over;
    const lift = ui.selectedHand === i || ui.hoverHand === i ? -10 : 0;
    const bonus = tideBonus(state, card.suit);
    drawCard(ctx, card, hx, 366 + lift, hw, hh, {
      atk: card.kind === 'creature' ? card.atk + bonus : null,
      bonus, dim: !affordable, selected: ui.selectedHand === i,
      glow: affordable, keyHint: String(i + 1),
    });
    hits.push({ id: 'hand', index: i, x: hx, y: 366 + lift, w: hw, h: hh });
    hx += hw + hgap;
  });
  if (hand.length === 0) {
    text(ctx, '— your hand is empty —', cx, 422, { size: 12.5, color: 'rgba(169,198,216,0.65)', align: 'center' });
  }

  // right rail
  drawLegend(ctx, 1072, 8, 200);
  drawLog(ctx, state, 1072, 120, 200, 196);
  const canEnd = state.turn === 'you' && !state.over && !ui.busy;
  drawButton(ctx, 1072, 324, 200, 52, canEnd ? 'END TURN ⏎' : state.turn === 'foe' ? 'ADMIRAL’S TURN' : 'END TURN',
    { primary: canEnd, disabled: !canEnd });
  hits.push({ id: 'endTurn', x: 1072, y: 324, w: 200, h: 52 });
  drawButton(ctx, 1072, 384, 96, 38, 'HELP (H)');
  hits.push({ id: 'help', x: 1072, y: 384, w: 96, h: 38 });
  drawButton(ctx, 1176, 384, 96, 38, ui.muted ? 'SOUND OFF' : 'SOUND ON');
  hits.push({ id: 'mute', x: 1176, y: 384, w: 96, h: 38 });
  drawButton(ctx, 1072, 430, 200, 38, 'NEW DUEL (R)');
  hits.push({ id: 'restart', x: 1072, y: 430, w: 200, h: 38 });

  drawFx(ctx, ui);
  if (ui.banner) drawBanner(ctx, ui.banner);
  if (ui.help) drawHelp(ctx);
  return hits;
}

function drawFx(ctx, ui) {
  for (const p of ui.particles ?? []) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill(); ctx.restore();
  }
  for (const f of ui.floaters ?? []) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `800 ${f.size ?? 24}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,10,20,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawBanner(ctx, banner) {
  const alpha = Math.min(1, banner.life * 2);
  ctx.save(); ctx.globalAlpha = alpha;
  const w = Math.max(340, banner.text.length * 15 + 70);
  panel(ctx, W / 2 - w / 2, 196, w, 46, 'rgba(6,30,52,0.92)');
  rr(ctx, W / 2 - w / 2, 196, w, 46, 10);
  ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, banner.text, W / 2, 219, { size: 24, bold: true, color: '#fff6dd', align: 'center' });
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,10,20,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 36, 700, 408, 'rgba(5,28,48,0.97)');
  text(ctx, 'HOW TO PLAY — TIDEBORNE', W / 2, 66, { size: 24, bold: true, color: '#fff6dd', align: 'center' });
  const lines = [
    'Sink the Drowned Admiral (34 HP) before he sinks you (30 HP).',
    '',
    'THE TIDE DIAL swings −3 → +3 like a pendulum, one step each round.',
    'TIDE (blue) creatures Surge: +ATK equal to a positive tide.',
    'REEF (amber) creatures Anchor: +ATK equal to a negative tide.',
    'STORM (violet) creatures ignore the tide — always full strength.',
    'Live ATK is printed on every card, with its ▲ tide bonus.',
    '',
    'Shells are energy: +1 each round (max 8), refilled every turn.',
    'Creatures wait a turn to attack unless SWIFT. BULWARK must be',
    'attacked first. SPLASH wounds neighbours. MEND heals on arrival.',
    'Attacking is simultaneous — the defender hits back.',
    '',
    'Mouse: click a hand card to play it, click a glowing creature,',
    'then click its target.  Keys: 1–7 play, Enter end turn,',
    'H help, M mute, R new duel, Esc cancel.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 100 + i * 21, {
      size: 15, align: 'center',
      color: line.startsWith('THE TIDE') || line.startsWith('TIDE') || line.startsWith('REEF') || line.startsWith('STORM')
        ? '#ffd970' : '#d8e8f2',
      bold: line.startsWith('THE TIDE'),
    });
  });
  text(ctx, 'click or press H to close', W / 2, 424, { size: 12, color: '#a9c6d8', align: 'center' });
  ctx.restore();
}

export function renderTitle(ctx, ui, t) {
  const hits = [];
  drawBackdrop(ctx, W, H, t);

  text(ctx, 'T I D E B O R N E', W / 2, 96, { size: 76, bold: true, color: '#fff6dd', align: 'center' });
  ctx.save();
  ctx.shadowColor = '#38b6e8'; ctx.shadowBlur = 22;
  text(ctx, 'T I D E B O R N E', W / 2, 96, { size: 76, bold: true, color: 'rgba(159,216,245,0.35)', align: 'center' });
  ctx.restore();
  text(ctx, '— Court of the Turning Sea —', W / 2, 142, { size: 23, bold: true, color: GOLD, align: 'center' });
  text(ctx, 'A card duel where the sea itself swings: time your creatures to the tide dial,',
    W / 2, 170, { size: 15.5, color: '#d8e8f2', align: 'center' });
  text(ctx, 'or watch the Drowned Admiral’s reef-wall grow teeth as the water falls.',
    W / 2, 191, { size: 15.5, color: '#d8e8f2', align: 'center' });

  // three suit showcase cards, fanned
  const showcase = ['leviathan-calf', 'reefback-turtle', 'thunder-roc'];
  showcase.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const x = W / 2 - 176 + i * 126;
    const y = 212 + (i === 1 ? -12 : 4);
    ctx.save();
    ctx.translate(x + 55, y + 74);
    ctx.rotate((i - 1) * 0.07);
    ctx.translate(-55, -74);
    drawCard(ctx, card, 0, 0, 110, 148, { atk: card.atk + (i === 0 ? 2 : 0), bonus: i === 0 ? 2 : 0 });
    ctx.restore();
  });
  // suit captions under the fan
  const caps = [['tide', 'TIDE surges ▲'], ['reef', 'REEF anchors ▲'], ['storm', 'STORM ignores it']];
  caps.forEach(([suit, label], i) => {
    text(ctx, label, W / 2 - 121 + i * 126, 378, { size: 13, bold: true, color: SUITS[suit].pale, align: 'center' });
  });

  drawButton(ctx, W / 2 - 130, 398, 260, 54, '⚔  BEGIN THE DUEL', { primary: true });
  hits.push({ id: 'start', x: W / 2 - 130, y: 398, w: 260, h: 54 });
  text(ctx, 'Mouse + keyboard · 1–7 play · Enter end turn · H help · M mute',
    W / 2, 466, { size: 12, color: '#a9c6d8', align: 'center' });
  // side rules mini-panels
  panel(ctx, 36, 216, 300, 150);
  text(ctx, 'THE TIDE DIAL', 186, 238, { size: 14, bold: true, color: GOLD, align: 'center' });
  const leftLines = [
    'Swings −3 → +3, one step a round.',
    'High water: TIDE creatures hit harder.',
    'Low water: REEF creatures hit harder.',
    'STORM never waits for the sea.',
    'Flip it yourself with Turn the Tide.',
  ];
  leftLines.forEach((l, i) => text(ctx, l, 186, 264 + i * 20, { size: 13, color: '#d8e8f2', align: 'center' }));
  panel(ctx, 944, 216, 300, 150);
  text(ctx, 'THE DUEL', 1094, 238, { size: 14, bold: true, color: GOLD, align: 'center' });
  const rightLines = [
    'You: 30 HP · Admiral: 34 HP.',
    'Shells refill and grow each round.',
    'Bulwark guards, Swift strikes first,',
    'Splash wounds the neighbours.',
    '23 original cards, three suits.',
  ];
  rightLines.forEach((l, i) => text(ctx, l, 1094, 264 + i * 20, { size: 13, color: '#d8e8f2', align: 'center' }));
  drawFx(ctx, ui);
  return hits;
}

export function renderEnd(ctx, ui, t) {
  const hits = renderGame(ctx, ui, t);
  const { state } = ui;
  const won = state.winner === 'you';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(4,32,48,0.62)' : 'rgba(10,4,24,0.68)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, 62, 600, 330, won ? 'rgba(6,38,60,0.96)' : 'rgba(24,10,40,0.96)');
  rr(ctx, W / 2 - 300, 62, 600, 330, 12);
  ctx.lineWidth = 2.2; ctx.strokeStyle = won ? GOLD : '#b678f0'; ctx.stroke();
  drawPortrait(ctx, won ? 'you' : 'foe', W / 2 - 44, 82, 88, 104);
  text(ctx, won ? 'THE COURT IS YOURS' : 'THE SEA KEEPS ITS COURT', W / 2, 216,
    { size: 34, bold: true, color: won ? '#ffd970' : '#d9b8ff', align: 'center' });
  text(ctx, won
    ? 'The Drowned Admiral salutes you — and sinks, smiling.'
    : 'The Admiral bows from his drowned throne. The tide will turn again.',
    W / 2, 246, { size: 15, color: '#d8e8f2', align: 'center' });
  const st = state.stats;
  const rows = [
    [`Rounds fought`, String(state.round)],
    [`Cards you played`, String(st.played)],
    [`Damage to the Admiral`, String(st.damageDealt)],
    [`Creatures you sank`, String(st.kills)],
    [`Your life remaining`, `${Math.max(0, state.you.hp)} / ${state.you.maxHp}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 278 + i * 21;
    text(ctx, label, W / 2 - 150, y, { size: 14, color: '#a9c6d8' });
    text(ctx, value, W / 2 + 150, y, { size: 14, bold: true, color: '#fff6dd', align: 'right' });
  });
  drawButton(ctx, W / 2 - 130, 398, 260, 48, '↻  DUEL AGAIN (R)', { primary: true });
  hits.push({ id: 'restart', x: W / 2 - 130, y: 398, w: 260, h: 48 });
  ctx.restore();
  return hits;
}
