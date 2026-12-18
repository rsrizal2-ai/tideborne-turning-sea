// TIDEBORNE art: every pixel is procedural canvas painting — a moonlit sea table,
// gilded card frames, vector creature silhouettes, suit glyphs. No image files.

import { SUITS } from './cards.js';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function seeded(n) { // tiny deterministic jitter for stars/plankton
  let a = n * 2654435761 % 4294967296;
  return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
}

/** The moonlit court: deep-sea gradient, god-rays, plankton, caustic ripples. */
export function drawBackdrop(ctx, w, h, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0a2e4a'); g.addColorStop(0.45, '#072238');
  g.addColorStop(0.8, '#04182b'); g.addColorStop(1, '#030f1d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  // moon + halo, top centre
  const mx = w * 0.5, my = -h * 0.16;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, h * 1.15);
  halo.addColorStop(0, 'rgba(190,230,255,0.34)');
  halo.addColorStop(0.35, 'rgba(120,190,235,0.13)');
  halo.addColorStop(1, 'rgba(120,190,235,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
  ctx.beginPath(); ctx.arc(mx, my, h * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = '#eaf6ff'; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - h * 0.045, my + h * 0.02, h * 0.028, 0, Math.PI * 2);
  ctx.arc(mx + h * 0.06, my + h * 0.055, h * 0.02, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(160,195,220,0.55)'; ctx.fill();

  // god-rays fanning from the moon
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = -3; i <= 3; i++) {
    const sway = Math.sin(t * 0.00016 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(mx + i * 34, 0);
    ctx.lineTo(mx + i * 190 + sway - 60, h);
    ctx.lineTo(mx + i * 190 + sway + 60, h);
    ctx.closePath();
    ctx.fillStyle = `rgba(130,200,240,${0.028 + (3 - Math.abs(i)) * 0.012})`;
    ctx.fill();
  }
  ctx.restore();

  // plankton motes
  const rnd = seeded(7);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * w, y = rnd() * h, r = rnd() * 1.7 + 0.4;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.001 + i * 2.3));
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(170,225,255,${(tw * 0.5).toFixed(3)})`; ctx.fill();
  }

  // caustic ripple arcs along the floor of the court
  ctx.save(); ctx.strokeStyle = 'rgba(110,190,235,0.10)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    const y = h * 0.55 + i * h * 0.055;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin(x * 0.012 + i * 2.1 + t * 0.0006) * 5;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // vignette
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,10,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

/** Suit glyphs: wave (tide), shell (reef), bolt (storm). Centred at x,y, radius r. */
export function drawSuitGlyph(ctx, suit, x, y, r, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = color; ctx.strokeStyle = color;
  if (suit === 'tide') {
    ctx.lineWidth = r * 0.34; ctx.lineCap = 'round';
    for (const dy of [-r * 0.42, r * 0.3]) {
      ctx.beginPath();
      ctx.moveTo(-r, dy);
      ctx.bezierCurveTo(-r * 0.45, dy - r * 0.62, -r * 0.1, dy + r * 0.4, r * 0.35, dy - r * 0.18);
      ctx.bezierCurveTo(r * 0.62, dy - r * 0.5, r * 0.85, dy - r * 0.3, r, dy);
      ctx.stroke();
    }
  } else if (suit === 'reef') {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.95);
    ctx.bezierCurveTo(-r * 1.05, r * 0.35, -r * 0.95, -r * 0.75, 0, -r * 0.95);
    ctx.bezierCurveTo(r * 0.95, -r * 0.75, r * 1.05, r * 0.35, 0, r * 0.95);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,0,0.45)'; ctx.lineWidth = r * 0.13;
    for (const a of [-0.75, -0.38, 0, 0.38, 0.75]) {
      ctx.beginPath(); ctx.moveTo(0, r * 0.9);
      ctx.lineTo(Math.sin(a) * r * 0.88, -Math.cos(a) * r * 0.88); ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(r * 0.28, -r);
    ctx.lineTo(-r * 0.55, r * 0.18); ctx.lineTo(-r * 0.02, r * 0.18);
    ctx.lineTo(-r * 0.28, r); ctx.lineTo(r * 0.55, -r * 0.18); ctx.lineTo(r * 0.02, -r * 0.18);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** A gilded card back with the court's wave-shell-bolt crest. */
export function drawCardBack(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#14486e'); g.addColorStop(1, '#082a45');
  rr(ctx, x, y, w, h, 7); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#d9b45c'; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 5);
  ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(217,180,92,0.55)'; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(217,180,92,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
  drawSuitGlyph(ctx, 'tide', x + w / 2, y + h / 2, Math.min(w, h) * 0.19, '#9fd8f5');
  ctx.restore();
}

// ---- creature silhouettes ---------------------------------------------------
// Each painter draws inside the box (x,y,w,h) in a deep silhouette with a pale
// rim-light and one glowing eye/accent, so cards read at a glance in screenshots.

function silhouette(ctx, suit, draw) {
  const s = SUITS[suit];
  ctx.save();
  ctx.fillStyle = '#0b2233';
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = s.color; ctx.shadowBlur = 7;
  draw(ctx);
  ctx.restore();
}
function eye(ctx, x, y, r, color) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 6; ctx.fill();
  ctx.restore();
}
function fin(ctx, x, y, w, h, flip = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + flip * w * 0.7, y - h, x + flip * w, y - h * 0.15);
  ctx.quadraticCurveTo(x + flip * w * 0.55, y + h * 0.25, x, y + h * 0.3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

const PAINTERS = {
  sprite(ctx, x, y, w, h, suit) { // kelp sprite: leafy wisp
    silhouette(ctx, suit, () => {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + w / 2 + i * w * 0.13, y + h * 0.95);
        ctx.bezierCurveTo(x + w / 2 + i * w * 0.3, y + h * 0.55,
          x + w / 2 - i * w * 0.22, y + h * 0.3, x + w / 2 + i * w * 0.17, y + h * (0.08 + Math.abs(i) * 0.09));
        ctx.lineWidth = w * 0.09; ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.42, w * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    eye(ctx, x + w * 0.44, y + h * 0.4, 2.2, '#bfe9fb'); eye(ctx, x + w * 0.56, y + h * 0.4, 2.2, '#bfe9fb');
  },
  lanternfish(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.beginPath(); ctx.ellipse(x + w * 0.46, y + h * 0.58, w * 0.34, h * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      fin(ctx, x + w * 0.78, y + h * 0.55, w * 0.24, h * 0.34, 1);
      ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.32);
      ctx.quadraticCurveTo(x + w * 0.16, y + h * 0.05, x + w * 0.34, y + h * 0.1);
      ctx.lineWidth = 2; ctx.stroke();
    });
    eye(ctx, x + w * 0.34, y + h * 0.12, 4.5, '#ffe9a8');
    eye(ctx, x + w * 0.3, y + h * 0.52, 2.4, '#bfe9fb');
  },
  jelly(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h * 0.42, w * 0.36, Math.PI, 0);
      ctx.quadraticCurveTo(x + w / 2, y + h * 0.58, x + w * 0.14, y + h * 0.42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const tx = x + w * (0.24 + i * 0.13);
        ctx.beginPath(); ctx.moveTo(tx, y + h * 0.5);
        ctx.bezierCurveTo(tx - 5, y + h * 0.68, tx + 5, y + h * 0.8, tx - 2, y + h * 0.96);
        ctx.lineWidth = 2.2; ctx.stroke();
      }
    });
    eye(ctx, x + w * 0.44, y + h * 0.36, 2.2, '#eaf6ff'); eye(ctx, x + w * 0.56, y + h * 0.36, 2.2, '#eaf6ff');
  },
  duelist(ctx, x, y, w, h, suit) { // silverfin: sleek fish with blade fin
    silhouette(ctx, suit, () => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.06, y + h * 0.55);
      ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.22, x + w * 0.82, y + h * 0.48);
      ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.8, x + w * 0.06, y + h * 0.55);
      ctx.fill(); ctx.stroke();
      fin(ctx, x + w * 0.8, y + h * 0.5, w * 0.2, h * 0.4, 1);
      ctx.beginPath(); // blade fin
      ctx.moveTo(x + w * 0.42, y + h * 0.34); ctx.lineTo(x + w * 0.62, y + h * 0.02);
      ctx.lineTo(x + w * 0.56, y + h * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    eye(ctx, x + w * 0.2, y + h * 0.48, 2.4, '#eaf6ff');
  },
  knight(ctx, x, y, w, h, suit) { // drowned knight: helm + plume + spear
    silhouette(ctx, suit, () => {
      ctx.beginPath(); // helm dome
      ctx.arc(x + w * 0.46, y + h * 0.4, w * 0.24, Math.PI, 0);
      ctx.lineTo(x + w * 0.7, y + h * 0.72); ctx.lineTo(x + w * 0.22, y + h * 0.72);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); // plume
      ctx.moveTo(x + w * 0.46, y + h * 0.16);
      ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.02, x + w * 0.86, y + h * 0.3);
      ctx.quadraticCurveTo(x + w * 0.64, y + h * 0.2, x + w * 0.52, y + h * 0.26);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); // shoulders
      ctx.moveTo(x + w * 0.14, y + h * 0.98);
      ctx.quadraticCurveTo(x + w * 0.46, y + h * 0.66, x + w * 0.78, y + h * 0.98);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); // spear
      ctx.moveTo(x + w * 0.84, y + h * 0.98); ctx.lineTo(x + w * 0.84, y + h * 0.14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * 0.84, y + h * 0.02);
      ctx.lineTo(x + w * 0.9, y + h * 0.16); ctx.lineTo(x + w * 0.78, y + h * 0.16);
      ctx.closePath(); ctx.fill();
    });
    ctx.save(); ctx.fillStyle = '#9fe0ff'; ctx.shadowColor = '#38b6e8'; ctx.shadowBlur = 7;
    rr(ctx, x + w * 0.32, y + h * 0.44, w * 0.28, 3.4, 1.7); ctx.fill(); ctx.restore();
  },
  whale(ctx, x, y, w, h, suit) { PAINTERS._whale(ctx, x, y, w, h, suit, false); },
  'whale-king'(ctx, x, y, w, h, suit) { PAINTERS._whale(ctx, x, y, w, h, suit, true); },
  _whale(ctx, x, y, w, h, suit, crowned) {
    silhouette(ctx, suit, () => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.04, y + h * 0.52);
      ctx.bezierCurveTo(x + w * 0.2, y + h * 0.2, x + w * 0.66, y + h * 0.18, x + w * 0.8, y + h * 0.44);
      ctx.bezierCurveTo(x + w * 0.66, y + h * 0.74, x + w * 0.24, y + h * 0.82, x + w * 0.04, y + h * 0.52);
      ctx.fill(); ctx.stroke();
      fin(ctx, x + w * 0.78, y + h * 0.42, w * 0.22, h * 0.42, 1);
      fin(ctx, x + w * 0.42, y + h * 0.72, w * 0.2, h * 0.3, 1);
      if (crowned) {
        ctx.beginPath();
        const cx = x + w * 0.3, cy = y + h * 0.2;
        ctx.moveTo(cx - 12, cy); ctx.lineTo(cx - 12, cy - 13); ctx.lineTo(cx - 4, cy - 5);
        ctx.lineTo(cx, cy - 16); ctx.lineTo(cx + 5, cy - 5); ctx.lineTo(cx + 12, cy - 13);
        ctx.lineTo(cx + 12, cy); ctx.closePath();
        ctx.fillStyle = '#d9b45c'; ctx.fill(); ctx.stroke();
      }
    });
    eye(ctx, x + w * 0.18, y + h * 0.46, 2.6, '#eaf6ff');
  },
  barnacle(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      for (const [cx, cy, r] of [[0.34, 0.66, 0.26], [0.62, 0.58, 0.32], [0.48, 0.34, 0.2]]) {
        ctx.beginPath();
        ctx.moveTo(x + w * (cx - r), y + h * 0.96);
        ctx.lineTo(x + w * (cx - r * 0.45), y + h * (cy - r * 0.7));
        ctx.lineTo(x + w * (cx + r * 0.45), y + h * (cy - r * 0.7));
        ctx.lineTo(x + w * (cx + r), y + h * 0.96);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + w * cx, y + h * (cy - r * 0.7), w * r * 0.45, h * 0.05, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    eye(ctx, x + w * 0.62, y + h * 0.6, 2.4, '#ffe3ae');
  },
  anemone(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y + h * 0.98); ctx.lineTo(x + w * 0.36, y + h * 0.55);
      ctx.lineTo(x + w * 0.64, y + h * 0.55); ctx.lineTo(x + w * 0.7, y + h * 0.98);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round'; ctx.lineWidth = w * 0.07;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.12 + i * 0.127);
        ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.55);
        ctx.quadraticCurveTo(x + w / 2 + Math.cos(a) * w * 0.3, y + h * 0.55 - Math.sin(a) * h * 0.3,
          x + w / 2 + Math.cos(a) * w * 0.42, y + h * 0.55 - Math.sin(a) * h * 0.46);
        ctx.stroke();
      }
    });
    eye(ctx, x + w / 2, y + h * 0.52, 3.2, '#ffe3ae');
  },
  golem(ctx, x, y, w, h, suit) { // coral golem: bulky humanoid
    silhouette(ctx, suit, () => {
      rr(ctx, x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.42, 9); ctx.fill(); ctx.stroke(); // torso
      ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.2, w * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // head
      for (const sgn of [-1, 1]) { // arms
        ctx.beginPath();
        ctx.moveTo(x + w / 2 + sgn * w * 0.2, y + h * 0.36);
        ctx.lineTo(x + w / 2 + sgn * w * 0.44, y + h * 0.72);
        ctx.lineWidth = w * 0.15; ctx.lineCap = 'round'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x + w / 2 + sgn * w * 0.45, y + h * 0.76, w * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      for (const sgn of [-1, 1]) { // legs
        ctx.beginPath(); ctx.moveTo(x + w / 2 + sgn * w * 0.11, y + h * 0.72);
        ctx.lineTo(x + w / 2 + sgn * w * 0.14, y + h * 0.97);
        ctx.lineWidth = w * 0.13; ctx.stroke();
      }
      // coral branches on shoulders
      ctx.lineWidth = 2.4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(x + w / 2 + sgn * w * 0.22, y + h * 0.32);
        ctx.lineTo(x + w / 2 + sgn * w * 0.34, y + h * 0.12);
        ctx.moveTo(x + w / 2 + sgn * w * 0.28, y + h * 0.22);
        ctx.lineTo(x + w / 2 + sgn * w * 0.4, y + h * 0.2); ctx.stroke();
      }
    });
    eye(ctx, x + w * 0.45, y + h * 0.2, 2.2, '#ffe3ae'); eye(ctx, x + w * 0.55, y + h * 0.2, 2.2, '#ffe3ae');
  },
  hermit(ctx, x, y, w, h, suit) { // hermit colossus: spiral shell + claws
    silhouette(ctx, suit, () => {
      ctx.beginPath(); ctx.arc(x + w * 0.44, y + h * 0.48, w * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.44, y + h * 0.48, w * 0.22, 0.4, Math.PI * 1.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.44, y + h * 0.48, w * 0.11, 0.4, Math.PI * 1.9); ctx.stroke();
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.arc(x + w * (0.5 + sgn * 0.34), y + h * 0.82, w * 0.13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + w * (0.5 + sgn * 0.34), y + h * 0.72);
        ctx.lineTo(x + w * (0.5 + sgn * 0.4), y + h * 0.6); ctx.lineWidth = 3; ctx.stroke();
      }
    });
    eye(ctx, x + w * 0.68, y + h * 0.62, 2.4, '#ffe3ae');
  },
  turtle(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.beginPath();
      ctx.arc(x + w * 0.46, y + h * 0.62, w * 0.36, Math.PI, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.46, y + h * 0.62, w * 0.24, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.88, y + h * 0.56, w * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // head
      fin(ctx, x + w * 0.2, y + h * 0.68, w * 0.2, h * 0.26, -1);
      fin(ctx, x + w * 0.66, y + h * 0.68, w * 0.2, h * 0.26, 1);
      // tiny reef on its back
      ctx.lineWidth = 2.2; ctx.beginPath();
      ctx.moveTo(x + w * 0.4, y + h * 0.3); ctx.lineTo(x + w * 0.36, y + h * 0.12);
      ctx.moveTo(x + w * 0.5, y + h * 0.28); ctx.lineTo(x + w * 0.54, y + h * 0.1); ctx.stroke();
    });
    eye(ctx, x + w * 0.9, y + h * 0.53, 2.2, '#ffe3ae');
  },
  idol(ctx, x, y, w, h, suit) { // sunken idol: stone head
    silhouette(ctx, suit, () => {
      rr(ctx, x + w * 0.26, y + h * 0.12, w * 0.48, h * 0.72, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); // brow
      ctx.moveTo(x + w * 0.3, y + h * 0.4); ctx.lineTo(x + w * 0.7, y + h * 0.4);
      ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); // mouth
      ctx.moveTo(x + w * 0.38, y + h * 0.68); ctx.lineTo(x + w * 0.62, y + h * 0.68); ctx.stroke();
      ctx.beginPath(); // nose
      ctx.moveTo(x + w / 2, y + h * 0.42); ctx.lineTo(x + w * 0.45, y + h * 0.58);
      ctx.lineTo(x + w * 0.55, y + h * 0.58); ctx.lineWidth = 2.4; ctx.stroke();
      rr(ctx, x + w * 0.18, y + h * 0.84, w * 0.64, h * 0.12, 4); ctx.fill(); ctx.stroke();
    });
    eye(ctx, x + w * 0.4, y + h * 0.48, 2.6, '#ffb84d'); eye(ctx, x + w * 0.6, y + h * 0.48, 2.6, '#ffb84d');
  },
  gull(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.beginPath(); ctx.ellipse(x + w * 0.48, y + h * 0.58, w * 0.3, h * 0.2, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); // swept wing
      ctx.moveTo(x + w * 0.42, y + h * 0.5);
      ctx.quadraticCurveTo(x + w * 0.2, y + h * 0.05, x + w * 0.02, y + h * 0.08);
      ctx.quadraticCurveTo(x + w * 0.28, y + h * 0.34, x + w * 0.5, y + h * 0.62);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.76, y + h * 0.42, w * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * 0.86, y + h * 0.42);
      ctx.lineTo(x + w * 0.99, y + h * 0.48); ctx.lineTo(x + w * 0.85, y + h * 0.5);
      ctx.closePath(); ctx.fillStyle = '#f0a832'; ctx.fill();
    });
    eye(ctx, x + w * 0.78, y + h * 0.4, 2.2, '#ecd9ff');
  },
  eel(ctx, x, y, w, h, suit) {
    silhouette(ctx, suit, () => {
      ctx.lineCap = 'round'; ctx.lineWidth = h * 0.17;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.06, y + h * 0.78);
      ctx.bezierCurveTo(x + w * 0.34, y + h * 0.3, x + w * 0.52, y + h * 0.92, x + w * 0.78, y + h * 0.42);
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + w * 0.84, y + h * 0.38, w * 0.13, h * 0.13, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    eye(ctx, x + w * 0.87, y + h * 0.34, 2.4, '#ecd9ff');
    drawSuitGlyph(ctx, 'storm', x + w * 0.3, y + h * 0.22, 7, '#d9b8ff');
  },
  herald(ctx, x, y, w, h, suit) { // storm herald: cloaked figure, raised hand
    silhouette(ctx, suit, () => {
      ctx.beginPath(); // cloak
      ctx.moveTo(x + w * 0.5, y + h * 0.22);
      ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.55, x + w * 0.72, y + h * 0.98);
      ctx.lineTo(x + w * 0.28, y + h * 0.98);
      ctx.quadraticCurveTo(x + w * 0.24, y + h * 0.55, x + w * 0.5, y + h * 0.22);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.2, w * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // hood
      ctx.lineWidth = w * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); // raised arm
      ctx.moveTo(x + w * 0.62, y + h * 0.42); ctx.lineTo(x + w * 0.86, y + h * 0.16); ctx.stroke();
    });
    eye(ctx, x + w * 0.46, y + h * 0.2, 2.2, '#ecd9ff'); eye(ctx, x + w * 0.55, y + h * 0.2, 2.2, '#ecd9ff');
    drawSuitGlyph(ctx, 'storm', x + w * 0.88, y + h * 0.1, 8, '#d9b8ff');
  },
  roc(ctx, x, y, w, h, suit) { // thunder roc: great bird, wings up
    silhouette(ctx, suit, () => {
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y + h * 0.55);
        ctx.quadraticCurveTo(x + w / 2 + sgn * w * 0.42, y + h * 0.34, x + w / 2 + sgn * w * 0.48, y + h * 0.04);
        ctx.quadraticCurveTo(x + w / 2 + sgn * w * 0.26, y + h * 0.3, x + w / 2 + sgn * w * 0.3, y + h * 0.52);
        ctx.quadraticCurveTo(x + w / 2 + sgn * w * 0.14, y + h * 0.62, x + w / 2, y + h * 0.68);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.62, w * 0.15, h * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.34, w * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * 0.46, y + h * 0.4);
      ctx.lineTo(x + w / 2, y + h * 0.5); ctx.lineTo(x + w * 0.54, y + h * 0.4);
      ctx.closePath(); ctx.fillStyle = '#f0a832'; ctx.fill();
    });
    eye(ctx, x + w * 0.47, y + h * 0.32, 2.2, '#ecd9ff'); eye(ctx, x + w * 0.53, y + h * 0.32, 2.2, '#ecd9ff');
  },
  serpent(ctx, x, y, w, h, suit) { // maelstrom serpent: coiled S
    silhouette(ctx, suit, () => {
      ctx.lineCap = 'round'; ctx.lineWidth = h * 0.16;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.12, y + h * 0.88);
      ctx.bezierCurveTo(x + w * 0.85, y + h * 0.8, x + w * 0.1, y + h * 0.42, x + w * 0.62, y + h * 0.3);
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + w * 0.72, y + h * 0.26, w * 0.16, h * 0.14, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) fin(ctx, x + w * (0.3 + i * 0.13), y + h * (0.72 - i * 0.11), w * 0.12, h * 0.2, -1);
    });
    eye(ctx, x + w * 0.76, y + h * 0.22, 2.6, '#ecd9ff');
  },
};

export function drawCreatureArt(ctx, artKey, x, y, w, h, suit) {
  // art window: deep gradient + suit glow + bubbles
  const s = SUITS[suit];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.deep); g.addColorStop(1, '#04182b');
  rr(ctx, x, y, w, h, 5); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 5); ctx.clip();
  const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.42, 4, x + w / 2, y + h * 0.42, w * 0.72);
  glow.addColorStop(0, s.color + '55'); glow.addColorStop(1, s.color + '00');
  ctx.fillStyle = glow; ctx.fillRect(x, y, w, h);
  const rnd = seeded(artKey.length * 31 + w);
  ctx.fillStyle = 'rgba(220,245,255,0.35)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(x + rnd() * w, y + rnd() * h, rnd() * 2 + 0.7, 0, Math.PI * 2); ctx.fill();
  }
  const painter = PAINTERS[artKey];
  if (painter) painter(ctx, x + w * 0.06, y + h * 0.05, w * 0.88, h * 0.9, suit);
  else drawSuitGlyph(ctx, suit, x + w / 2, y + h / 2, Math.min(w, h) * 0.3, s.pale);
  ctx.restore();
  rr(ctx, x, y, w, h, 5);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(217,180,92,0.65)'; ctx.stroke();
}

/** Hero portraits: you (hooded tidecaller) vs the Drowned Admiral (bicorne ghost). */
export function drawPortrait(ctx, who, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (who === 'foe') { g.addColorStop(0, '#2c1a44'); g.addColorStop(1, '#120826'); }
  else { g.addColorStop(0, '#0e4a6e'); g.addColorStop(1, '#06263d'); }
  rr(ctx, x, y, w, h, 8); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  const cx = x + w / 2;
  if (who === 'foe') {
    // ghostly admiral: bicorne hat, pale face, epaulettes, beard of kelp
    ctx.fillStyle = '#17102b'; ctx.strokeStyle = '#b678f0'; ctx.lineWidth = 1.6;
    ctx.beginPath(); // coat shoulders
    ctx.moveTo(x + w * 0.08, y + h); ctx.quadraticCurveTo(cx, y + h * 0.58, x + w * 0.92, y + h);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sgn of [-1, 1]) { // epaulettes
      ctx.beginPath(); ctx.ellipse(cx + sgn * w * 0.34, y + h * 0.78, w * 0.15, h * 0.07, sgn * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#d9b45c'; ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(cx, y + h * 0.44, w * 0.2, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#cfe3d8'; ctx.fill(); ctx.strokeStyle = '#7fae9d'; ctx.stroke();
    ctx.strokeStyle = '#3f7d63'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { // kelp beard
      ctx.beginPath(); ctx.moveTo(cx + i * w * 0.07, y + h * 0.58);
      ctx.bezierCurveTo(cx + i * w * 0.1, y + h * 0.72, cx + i * w * 0.05, y + h * 0.8, cx + i * w * 0.09, y + h * 0.92);
      ctx.stroke();
    }
    ctx.fillStyle = '#120826'; ctx.strokeStyle = '#d9b45c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); // bicorne
    ctx.moveTo(cx - w * 0.42, y + h * 0.3);
    ctx.quadraticCurveTo(cx, y - h * 0.08, cx + w * 0.42, y + h * 0.3);
    ctx.quadraticCurveTo(cx, y + h * 0.16, cx - w * 0.42, y + h * 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    drawSuitGlyph(ctx, 'storm', cx, y + h * 0.16, w * 0.07, '#d9b8ff');
    eye(ctx, cx - w * 0.08, y + h * 0.42, 2.6, '#b678f0');
    eye(ctx, cx + w * 0.08, y + h * 0.42, 2.6, '#b678f0');
  } else {
    // tidecaller: hood, circlet with wave gem, cloak
    ctx.fillStyle = '#0b2f47'; ctx.strokeStyle = '#38b6e8'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.06, y + h); ctx.quadraticCurveTo(cx, y + h * 0.6, x + w * 0.94, y + h);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); // hood
    ctx.arc(cx, y + h * 0.42, w * 0.3, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(cx + w * 0.3, y + h * 0.78, cx, y + h * 0.8);
    ctx.quadraticCurveTo(cx - w * 0.3, y + h * 0.78, cx - w * 0.3, y + h * 0.42);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, y + h * 0.46, w * 0.18, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c39a'; ctx.fill();
    ctx.strokeStyle = '#d9b45c'; ctx.lineWidth = 2.4; ctx.beginPath(); // circlet
    ctx.arc(cx, y + h * 0.38, w * 0.19, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    eye(ctx, cx, y + h * 0.27, 3.4, '#38b6e8');
    eye(ctx, cx - w * 0.07, y + h * 0.45, 2.2, '#123a52');
    eye(ctx, cx + w * 0.07, y + h * 0.45, 2.2, '#123a52');
    ctx.strokeStyle = '#9a6a44'; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.arc(cx, y + h * 0.55, w * 0.06, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    drawSuitGlyph(ctx, 'tide', cx, y + h * 0.88, w * 0.09, '#9fd8f5');
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 8);
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#d9b45c'; ctx.stroke();
}
