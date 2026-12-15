// 드래곤플라이 — 게임 엔진 (스토리 모드 · 대전 모드 공용)
import { DRAGONS, TIERS, CHAPTERS, BOSSES } from './data.js';
import META from '../assets/sprites/meta.js';

export const W = 540, H = 960, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export function mulberry(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 스프라이트 ---------- */
const IMG = {};
export function sprite(id) { if (!IMG[id]) { const im = new Image(); im.src = `assets/sprites/${id}.webp`; IMG[id] = im; } return IMG[id]; }
export function drawDragon(c, id, x, y, w, ms, rot = 0, alpha = 1) {
  const m = META[id], im = sprite(id); if (!m || !im.complete || !im.naturalWidth) return;
  const f = Math.floor(ms / m.dur) % m.n, h = (w * m.fh) / m.fw;
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (alpha !== 1) c.globalAlpha = alpha;
  c.drawImage(im, (f % m.cols) * m.fw, Math.floor(f / m.cols) * m.fh, m.fw, m.fh, -w / 2, -h / 2, w, h); c.restore();
}

/* ---------- 소리 ---------- */
export const SFX = {
  ctx: null, on: true,
  unlock() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, d, t = 'square', v = .04, f2) {
    if (!this.on || !this.ctx) return;
    try { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), n = this.ctx.currentTime; o.type = t; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(this.ctx.destination); o.start(n); o.stop(n + d); } catch (e) {}
  },
  noise(len, v, cut) {
    if (!this.on || !this.ctx) return;
    try { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.buffer = b; g.gain.value = v; s.connect(f).connect(g).connect(c.destination); s.start(); } catch (e) {}
  },
  shot(st) { const f = { fire: 220, rock: 160, bolt: 1200, star: 990, shard: 1400, bubble: 600, prism: 1600, void: 300, dark: 260 }[st] || 880; this.tone(f, .05, 'triangle', .018, f / 2); },
  boom(big) { this.noise(big ? .7 : .25, big ? .32 : .12, big ? 600 : 1400); },
  sp() { this.tone(180, .6, 'sawtooth', .06, 1200); this.tone(660, .5, 'triangle', .05, 1320); },
  hurt() { this.tone(160, .35, 'sawtooth', .07, 60); },
  pick() { this.tone(660, .15, 'sine', .05, 1320); }
};

/* ---------- 파티클 ---------- */
class FX {
  constructor() { this.p = []; }
  part(x, y, c, n, s, l, r) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * s; this.p.push({ k: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, l: l * rnd(.6, 1), ml: l, r: r * rnd(.6, 1.2) }); } }
  ring(x, y, c, r1, l, w = 4) { this.p.push({ k: 1, x, y, c, r: 4, r1, l, ml: l, w, vx: 0, vy: 0 }); }
  line(x, y, x2, y2, c, l, w = 3) { this.p.push({ k: 2, x, y, x2, y2, c, l, ml: l, w, vx: 0, vy: 0 }); }
  glow(x, y, c, r, l) { this.p.push({ k: 3, x, y, c, r, l, ml: l, vx: 0, vy: 0 }); }
  bolt(x, y, x2, y2, c, l) { let px = x, py = y; for (let k = 1; k <= 6; k++) { const nx = k === 6 ? x2 : x + (x2 - x) * k / 6 + rnd(-18, 18), ny = k === 6 ? y2 : y + (y2 - y) * k / 6; this.line(px, py, nx, ny, c, l, 4); this.line(px, py, nx, ny, '#ffffff', l * .7, 1.5); px = nx; py = ny; } }
  update() { for (const p of this.p) { p.x += p.vx; p.y += p.vy; p.vx *= .94; p.vy *= .94; p.l--; if (p.k === 1) p.r += (p.r1 - p.r) * .16; } this.p = this.p.filter(p => p.l > 0); if (this.p.length > 900) this.p.splice(0, this.p.length - 900); }
  draw(c) {
    c.globalCompositeOperation = 'lighter';
    for (const p of this.p) {
      const a = p.l / p.ml; c.globalAlpha = a;
      if (p.k === 0) { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (.4 + a * .6), 0, TAU); c.fill(); }
      else if (p.k === 1) { c.strokeStyle = p.c; c.lineWidth = p.w; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.stroke(); }
      else if (p.k === 2) { c.strokeStyle = p.c; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x2, p.y2); c.stroke(); }
      else { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, p.c); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
}

/* ---------- 탄 ---------- */
export function volley(D, x, y, dir, lv, rng, owner, idp, mult = 1) {
  const w = D.w, m = TIERS[D.tier].m * mult, n = w.n + (lv - 1), out = [];
  for (let i = 0; i < n; i++) {
    const o = i - (n - 1) / 2;
    let a = w.flame ? (rng() - .5) * w.sp * 2 : (w.sp || 0) * o;
    const v = w.v * (w.flame ? .85 + rng() * .3 : 1);
    out.push({ id: idp + '_' + i, owner, x: x + (w.tw ? o * w.tw : 0), y: y + dir * 34, vx: Math.sin(a) * v, vy: dir * Math.cos(a) * v,
      r: w.sz, d: w.d * m, st: w.st, c1: D.c1, c2: D.c2, pr: w.pr || 0, ho: w.ho || 0, sl: w.sl || 0, ch: w.ch || 0, ex: w.ex || 0,
      wa: w.wa || 0, ph: o * 1.7, bo: w.bo || 0, li: w.li || 170, ml: w.li || 170, age: 0, a: rng() * TAU, grow: w.flame ? .5 : 0, fl: !!w.flame, hit: null });
  }
  return out;
}
function steer(b, t) {
  const ca = Math.atan2(b.vy, b.vx); let da = Math.atan2(t.y - b.y, t.x - b.x) - ca; da = Math.atan2(Math.sin(da), Math.cos(da));
  const na = ca + clamp(da, -.07 - b.ho * .06, .07 + b.ho * .06), s = Math.min(Math.hypot(b.vx, b.vy) + .15, 12);
  b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s;
}
function stepBullet(b, targets) {
  if (b.ho && targets.length && b.age > 6) { let best = null, bd = 1e12; for (const t of targets) { const d = d2(b, t); if (d < bd) { bd = d; best = t; } } if (best) steer(b, best); }
  b.x += b.vx + (b.wa ? Math.cos(b.age * .22 + b.ph) * b.wa * .08 : 0); b.y += b.vy;
  if (b.bo > 0 && (b.x < 10 || b.x > W - 10)) { b.vx *= -1; b.bo--; b.x = clamp(b.x, 10, W - 10); }
  b.age++; b.li--; b.a += .18; if (b.grow) b.r += b.grow;
  return b.li > 0 && b.y > -60 && b.y < H + 60 && b.x > -60 && b.x < W + 60;
}
function star4(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .38 : r, an = (i / 8) * TAU; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore(); }
function crescent(c, w) { c.beginPath(); c.arc(0, 0, w, Math.PI * 1.08, Math.PI * 1.92); c.arc(0, w * .55, w * 1.02, Math.PI * 1.8, Math.PI * 1.2, true); c.closePath(); c.fill(); }
export function drawBullet(c, b) {
  const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2, r = b.r;
  c.save(); c.translate(b.x, b.y);
  switch (b.st) {
    case 'leaf': c.rotate(b.a); c.fillStyle = b.c1; c.beginPath(); c.ellipse(0, 0, r + 3, (r + 3) * .4, 0, 0, TAU); c.fill(); c.strokeStyle = b.c2; c.lineWidth = 2; c.beginPath(); c.moveTo(-r - 3, 0); c.lineTo(r + 3, 0); c.stroke(); break;
    case 'rock': c.rotate(b.a * .3); c.fillStyle = b.c1; c.beginPath(); for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, rr = r * (i % 2 ? .82 : 1.05); c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.fill(); c.strokeStyle = b.c2; c.lineWidth = 2; c.stroke(); c.fillStyle = '#ffffff55'; c.beginPath(); c.arc(-r * .3, -r * .3, r * .3, 0, TAU); c.fill(); break;
    case 'drop': c.rotate(ang); c.fillStyle = b.c2 + '99'; c.beginPath(); c.ellipse(0, r * 1.4, r * .7, r * 2, 0, 0, TAU); c.fill(); c.fillStyle = b.c1; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * .3, -r * .3, r * .3, 0, TAU); c.fill(); break;
    case 'fire': { c.globalCompositeOperation = 'lighter'; const k = b.fl ? b.li / b.ml : 1, g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.3); g.addColorStop(0, `rgba(255,245,200,${.95 * k})`); g.addColorStop(.45, hexA(b.c1, .8 * k)); g.addColorStop(1, hexA(b.c2, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.3, 0, TAU); c.fill(); break; }
    case 'wind': c.rotate(ang); c.strokeStyle = b.c1; c.lineWidth = 4; c.beginPath(); c.arc(0, r, r * 1.3, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, r + 4, r, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); break;
    case 'ink': c.fillStyle = b.c2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = b.c1; c.beginPath(); c.arc(-r * .3, -r * .3, r * .4, 0, TAU); c.fill(); c.fillStyle = b.c2; c.beginPath(); c.arc(r * .6, r * .9, r * .35, 0, TAU); c.fill(); break;
    case 'sand': c.rotate(b.a); c.fillStyle = b.c1; c.fillRect(-r / 2, -r / 2, r, r); c.fillStyle = b.c2; c.fillRect(-r / 4, -r / 4, r / 2, r / 2); break;
    case 'star': case 'sun': c.fillStyle = b.c1; c.strokeStyle = b.c2; c.lineWidth = 2; star4(c, 0, 0, r + 4, b.a); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * .35, 0, TAU); c.fill(); break;
    case 'shard': c.rotate(ang); c.fillStyle = b.c1; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(r * .6, 0); c.lineTo(0, r * 1.5); c.lineTo(-r * .6, 0); c.fill(); c.strokeStyle = b.c2; c.lineWidth = 1.5; c.stroke(); break;
    case 'gem': c.rotate(b.a); c.fillStyle = b.c1; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .7, 0); c.lineTo(0, r); c.lineTo(-r * .7, 0); c.fill(); c.fillStyle = '#ffffffaa'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .3, -r * .2); c.lineTo(0, 0); c.fill(); break;
    case 'butterfly': { c.rotate(ang); const f = Math.abs(Math.sin(b.age * .5)) * .8 + .2; c.fillStyle = b.c1 + 'cc'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * .7 * f, -r * .3, r * .8 * f, r * .7, s * .4, 0, TAU); c.fill(); } c.fillStyle = b.c2; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * .5 * f, r * .5, r * .5 * f, r * .45, -s * .3, 0, TAU); c.fill(); } break; }
    case 'bolt': c.rotate(ang); c.strokeStyle = b.c2; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(r * .8, -r * .4); c.lineTo(-r * .8, r * .4); c.lineTo(0, r * 2); c.stroke(); c.strokeStyle = b.c1; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(r * .8, -r * .4); c.lineTo(-r * .8, r * .4); c.lineTo(0, r * 2); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); break;
    case 'amber': { const g = c.createRadialGradient(-r * .3, -r * .3, 1, 0, 0, r); g.addColorStop(0, '#fff3c4'); g.addColorStop(.5, b.c1); g.addColorStop(1, b.c2); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); break; }
    case 'crescent': c.rotate(ang); c.fillStyle = hexA(b.c1, .92); crescent(c, r); c.strokeStyle = b.c2; c.lineWidth = 2; c.stroke(); c.fillStyle = '#ffffff88'; c.fillRect(-r * .3, -r * .95, r * .6, 2); break;
    case 'cloud': c.fillStyle = hexA(b.c1, .85); for (const [ox, oy, rr] of [[-r * .5, 0, .6], [r * .45, 0, .6], [0, -r * .3, .75]]) { c.beginPath(); c.arc(ox, oy, r * rr, 0, TAU); c.fill(); } break;
    case 'bubble': case 'orb': c.fillStyle = hexA(b.c1, .25); c.strokeStyle = b.c1; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * .35, -r * .35, r * .25, 0, TAU); c.fill(); break;
    case 'dark': { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, r * .3, 0, 0, r * 1.6); g.addColorStop(0, hexA(b.c1, 0)); g.addColorStop(.6, hexA(b.c1, .7)); g.addColorStop(1, hexA(b.c1, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#0a0612'; c.beginPath(); c.arc(0, 0, r * .7, 0, TAU); c.fill(); break; }
    case 'feather': c.rotate(ang); c.fillStyle = b.c1; c.beginPath(); c.ellipse(0, 0, r * .45, r * 1.6, 0, 0, TAU); c.fill(); c.strokeStyle = b.c2; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -r * 1.6); c.lineTo(0, r * 1.8); c.stroke(); break;
    case 'prism': c.rotate(ang); c.strokeStyle = `hsl(${(b.age * 12 + b.ph * 60) % 360},100%,70%)`; c.lineWidth = r; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 18); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); break;
    case 'void': { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.7); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, b.c1); g.addColorStop(1, hexA(b.c1, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.7, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = b.c2; c.beginPath(); c.arc(0, 0, r * .5, 0, TAU); c.fill(); break; }
    default: c.fillStyle = b.c1; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  }
  c.restore();
}
function hexA(h, a) { if (h[0] !== '#' || h.length < 7) return h; const n = parseInt(h.slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function drawEB(c, b, tint) {
  if (b.k === 'rock') { c.fillStyle = '#7a6a5a'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = '#ffb35a'; c.beginPath(); c.arc(b.x - b.r * .3, b.y - b.r * .3, b.r * .25, 0, TAU); c.fill(); return; }
  c.fillStyle = tint; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * .55, 0, TAU); c.fill();
}

/* ---------- 필살기 ---------- */
// W(world) 인터페이스: targets(o) hurt(o,x,y,r,amt,once,opt) clearB(o,fn) freeze(o,f) pull(o,x,y,R,s) inv(o,f) clone(o,f) spawn(o,list) pos(o) fx pvp
function makeSpecial(type, o, Wd, D, rng) {
  const m = TIERS[D.tier].m, t = D.tier, P = Wd.pos(o), dir = P.dir, fx = Wd.fx;
  switch (type) {
    case 'nova': { const x = P.x, y = P.y, hit = new Set(); fx.glow(x, y, D.c1, 160, 20);
      return { life: 64, r: 10, u() { this.r += 16; Wd.hurt(o, x, y, this.r, 22 * m, hit); Wd.clearB(o, b => (b.x - x) ** 2 + (b.y - y) ** 2 < this.r * this.r); },
        d(c) { const a = Math.min(1, this.life / 20); c.globalAlpha = a; c.lineWidth = 16; c.strokeStyle = D.c1; c.beginPath(); c.arc(x, y, this.r, 0, TAU); c.stroke(); c.lineWidth = 5; c.strokeStyle = D.c2; c.beginPath(); c.arc(x, y, Math.max(1, this.r - 14), 0, TAU); c.stroke(); c.globalAlpha = 1; } }; }
    case 'rain': { let k = 0;
      return { life: 72, u() { if (this.life % 2 === 0) { const b = { id: 'r' + Wd.T + '_' + (k++), owner: o, x: rng() * W, y: dir < 0 ? H + 10 : -10, vx: 0, vy: dir * 9, r: 8, d: 2.5 * m, st: 'star', c1: D.c1, c2: D.c2, pr: 0, ho: 1, sl: 0, ch: 0, ex: 0, wa: 0, ph: 0, bo: 0, li: 230, ml: 230, age: 7, a: 0, grow: 0, hit: null }; Wd.spawn(o, [b]); } } }; }
    case 'beam': { const bw = 46 + t * 12, hit = new Map();
      return { life: 110, u() { const p = Wd.pos(o); this.x = p.x; this.y = p.y;
          for (const tg of Wd.targets(o)) if (Math.abs(tg.x - p.x) < bw / 2 + tg.r && (tg.y - p.y) * dir > 0) Wd.hurt(o, tg.x, tg.y, 1, .55 * m, null);
          Wd.clearB(o, b => Math.abs(b.x - p.x) < bw / 2 && (b.y - p.y) * dir > 0);
          if (this.life % 3 === 0) fx.part(p.x + rnd(-bw / 2, bw / 2), dir < 0 ? rnd(0, p.y) : rnd(p.y, H), D.c1, 1, 3, 18, 4); },
        d(c) { const p = Wd.pos(o), a = Math.min(1, this.life / 15), y0 = p.y + dir * 40, y1 = dir < 0 ? -20 : H + 20, fl = 1 + Math.sin(Wd.T * .8) * .08;
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; const g = c.createLinearGradient(p.x - bw, 0, p.x + bw, 0); g.addColorStop(0, hexA(D.c2, 0)); g.addColorStop(.3, hexA(D.c2, .55)); g.addColorStop(.5, hexA(D.c1, .95)); g.addColorStop(.7, hexA(D.c2, .55)); g.addColorStop(1, hexA(D.c2, 0));
          c.fillStyle = g; c.fillRect(p.x - bw * fl, Math.min(y0, y1), bw * 2 * fl, Math.abs(y1 - y0)); c.fillStyle = '#ffffffdd'; c.fillRect(p.x - bw * .16, Math.min(y0, y1), bw * .32, Math.abs(y1 - y0)); c.restore(); } }; }
    case 'freeze': { Wd.freeze(o, 190 + t * 20); for (const tg of Wd.targets(o)) Wd.hurt(o, tg.x, tg.y, 1, 6 * m, null, { slow: 200 }); Wd.clearB(o, b => { fx.part(b.x, b.y, '#dff0ff', 2, 1.5, 22, 3); return true; }); fx.ring(P.x, P.y, '#cfe8ff', 900, 40, 8);
      return { life: 50, u() {}, d(c) { c.fillStyle = `rgba(200,230,255,${this.life / 200})`; c.fillRect(0, 0, W, H); } }; }
    case 'strike': { const n = 10 + t * 2, warn = Wd.pvp ? 26 : 10, js = []; let k = 0;
      return { life: n * 5 + warn + 8, u() {
          if (k < n && this.life % 5 === 0) { const ts = Wd.targets(o); if (ts.length) { const tg = ts[Math.floor(rng() * ts.length)]; js.push({ x: tg.x + (Wd.pvp ? rnd(-20, 20) : 0), y: tg.y, t: warn }); } k++; }
          for (const j of js) { if (--j.t === 0) { fx.bolt(j.x, dir < 0 ? -10 : H + 10, j.x, j.y, D.c1, 14); fx.part(j.x, j.y, D.c1, 10, 4, 22, 3); fx.glow(j.x, j.y, D.c1, 60, 10); Wd.hurt(o, j.x, j.y, 36, 10 * m, null); SFX.tone(1400, .12, 'square', .03, 200); } } },
        d(c) { for (const j of js) if (j.t > 0) { c.strokeStyle = hexA(D.c1, .5 + .5 * Math.sin(j.t)); c.lineWidth = 3; c.beginPath(); c.arc(j.x, j.y, 36 * (j.t / warn) + 10, 0, TAU); c.stroke(); } } }; }
    case 'vortex':
      return { life: 300, u() { const p = Wd.pos(o); for (let i = 0; i < 6; i++) { const a = Wd.T * .09 + i / 6 * TAU, x = p.x + Math.cos(a) * 92, y = p.y + Math.sin(a) * 92; Wd.hurt(o, x, y, 24, .8 * m, null); Wd.clearB(o, b => (b.x - x) ** 2 + (b.y - y) ** 2 < 26 * 26); } },
        d(c) { const p = Wd.pos(o); c.globalAlpha = this.life < 50 ? this.life / 50 : 1; for (let i = 0; i < 6; i++) { const a = Wd.T * .09 + i / 6 * TAU; drawBullet(c, { x: p.x + Math.cos(a) * 92, y: p.y + Math.sin(a) * 92, vx: Math.cos(a + 1.6), vy: Math.sin(a + 1.6), r: 16, st: D.w.st === 'leaf' ? 'leaf' : 'wind', c1: D.c1, c2: D.c2, a: a + Wd.T * .3, age: Wd.T, ph: 0, li: 1, ml: 1 }); } c.globalAlpha = 1; } };
    case 'shield': Wd.inv(o, 300);
      return { life: 300, u() { const p = Wd.pos(o); Wd.clearB(o, b => { if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 84 * 84) { fx.part(b.x, b.y, D.c1, 1, 1, 16, 3); return true; } return false; }); },
        d(c) { const p = Wd.pos(o), a = this.life < 60 ? this.life / 60 : 1; c.globalAlpha = a * .9; const g = c.createRadialGradient(p.x, p.y, 20, p.x, p.y, 86); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.8, hexA(D.c1, .25)); g.addColorStop(1, hexA(D.c1, .9)); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 86 + Math.sin(Wd.T * .2) * 3, 0, TAU); c.fill(); c.globalAlpha = 1; } };
    case 'tide': { const hit = new Set();
      return { life: 110, y: dir < 0 ? H + 40 : -40, u() { this.y += dir * 11; for (const tg of Wd.targets(o)) if (Math.abs(tg.y - this.y) < 46) Wd.hurt(o, tg.x, tg.y, 1, 20 * m, hit); Wd.clearB(o, b => Math.abs(b.y - this.y) < 52); if (this.life % 2) fx.part(rnd(0, W), this.y, D.c1, 1, 2, 20, 4); },
        d(c) { const g = c.createLinearGradient(0, this.y - 70, 0, this.y + 70); g.addColorStop(0, hexA(D.c2, 0)); g.addColorStop(.5, hexA(D.c1, .85)); g.addColorStop(1, hexA(D.c2, 0)); c.fillStyle = g; c.fillRect(0, this.y - 70, W, 140); c.strokeStyle = '#ffffffcc'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x, this.y - dir * 30 + Math.sin(x * .05 + Wd.T * .3) * 8); c.stroke(); } }; }
    case 'meteor': { const n = 8 + t * 2, ms = []; let k = 0;
      return { life: n * 6 + 46, u() {
          if (k < n && this.life % 6 === 0) { k++; const y = Wd.pvp ? (dir < 0 ? rnd(80, H / 2 - 60) : rnd(H / 2 + 60, H - 80)) : rnd(80, H * .55); ms.push({ x: rng() * (W - 80) + 40, y: Wd.pvp ? y : y, t: 34 }); }
          for (const q of ms) if (--q.t === 0) { fx.part(q.x, q.y, D.c1, 18, 6, 30, 5); fx.ring(q.x, q.y, D.c2, 70, 20, 6); fx.glow(q.x, q.y, D.c1, 90, 14); Wd.hurt(o, q.x, q.y, 64, 13 * m, null); SFX.boom(false); Wd.shake = Math.max(Wd.shake, 6); } },
        d(c) { for (const q of ms) if (q.t > 0) { const k2 = q.t / 34; c.strokeStyle = hexA(D.c1, .6); c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 64, 0, TAU); c.stroke(); const mx = q.x + 160 * k2, my = q.y - 300 * k2; c.fillStyle = D.c1; c.beginPath(); c.arc(mx, my, 14, 0, TAU); c.fill(); c.strokeStyle = hexA(D.c2, .7); c.lineWidth = 8; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 40, my - 70); c.stroke(); } } }; }
    case 'blackhole': { const cx = clamp(P.x, 90, W - 90), cy = Wd.pvp ? (dir < 0 ? H * .25 : H * .75) : clamp(P.y + dir * 400, 160, H - 200);
      return { life: 220, u() { Wd.pull(o, cx, cy, 170, 2.4); Wd.hurt(o, cx, cy, 150, .35 * m, null); Wd.clearB(o, b => (b.x - cx) ** 2 + (b.y - cy) ** 2 < 130 * 130);
          if (this.life % 2) { const a = rnd(0, TAU); fx.p.push({ k: 0, x: cx + Math.cos(a) * 170, y: cy + Math.sin(a) * 170, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 5, c: D.c1, l: 30, ml: 30, r: 3 }); }
          if (this.life === 1) { Wd.hurt(o, cx, cy, 200, 24 * m, null); fx.part(cx, cy, D.c1, 40, 8, 40, 6); fx.ring(cx, cy, D.c1, 260, 30, 10); Wd.shake = 16; SFX.boom(true); } },
        d(c) { const s = Math.min(1, (220 - this.life) / 20) * Math.min(1, this.life / 10); c.save(); c.translate(cx, cy); c.rotate(Wd.T * .05);
          const g = c.createRadialGradient(0, 0, 10, 0, 0, 120 * s); g.addColorStop(0, '#000'); g.addColorStop(.45, '#05020c'); g.addColorStop(.7, hexA(D.c1, .7)); g.addColorStop(1, hexA(D.c1, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 120 * s, 0, TAU); c.fill();
          c.strokeStyle = hexA(D.c2 === '#1a1028' ? '#ffcf6b' : D.c2, .8); c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 100 * s, 30 * s, 0, 0, TAU); c.stroke(); c.restore(); } }; }
    case 'clone': Wd.clone(o, 360); return { life: 1, u() {} };
  }
  return { life: 1, u() {} };
}
// 필살기 목록을 차례로 발동
function castSpecials(list, o, Wd, D, rng, cutin) {
  SFX.sp(); Wd.flash = 10; Wd.shake = Math.max(Wd.shake, 10);
  if (cutin) cutin(D, o);
  list.forEach((tp, i) => Wd.later(i * 45, () => Wd.sx.push(makeSpecial(tp, o, Wd, D, rng))));
}

/* ---------- 배경 ---------- */
const BGS = [
  { g: ['#6fbaf5', '#a9dcfb', '#e3f5ff'], cl: 'rgba(255,255,255,.75)' },
  { g: ['#5a2a6e', '#d8587a', '#ffb36b'], cl: 'rgba(255,214,190,.35)' },
  { g: ['#151d2e', '#22304a', '#3b4a66'], cl: 'rgba(120,140,170,.35)' },
  { g: ['#4f78b5', '#8fbbe6', '#d8eeff'], cl: 'rgba(255,255,255,.5)' },
  { g: ['#0b0820', '#1a0f3a', '#2c1550'], cl: 'rgba(200,120,255,.12)' }
];
class Background {
  constructor(ch) { this.ch = ch; this.st = [...Array(80)].map(() => ({ x: rnd(0, W), y: rnd(0, H), z: rnd(.2, 1) })); this.cl = [...Array(8)].map(() => ({ x: rnd(-60, W + 60), y: rnd(0, H), w: rnd(90, 200), s: rnd(.5, 1.3) })); this.isl = { x: rnd(60, W - 60), y: -200 }; this.flash = 0; }
  draw(c, T, spd = 1) {
    const b = BGS[this.ch], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, b.g[0]); g.addColorStop(.55, b.g[1]); g.addColorStop(1, b.g[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const ch = this.ch;
    if (ch === 4 || ch === 2) for (const s of this.st) { s.y += s.z * 1.1 * spd; if (s.y > H) { s.y = 0; s.x = rnd(0, W); } c.fillStyle = ch === 4 ? `rgba(255,250,235,${.3 + s.z * .6})` : 'rgba(170,190,230,.35)'; if (ch === 4) c.fillRect(s.x, s.y, s.z * 2.4, s.z * 2.4); else c.fillRect(s.x, s.y, 1.2, 14 * s.z); }
    if (ch === 3) for (const s of this.st) { s.y += s.z * 2.2 * spd; s.x += Math.sin((T + s.z * 100) * .02) * .4; if (s.y > H) { s.y = 0; s.x = rnd(0, W); } c.fillStyle = '#ffffffcc'; c.beginPath(); c.arc(s.x, s.y, s.z * 2.6, 0, TAU); c.fill(); }
    if (ch === 0) { const s = this.isl; s.y += .6 * spd; if (s.y > H + 120) { s.y = -160; s.x = rnd(60, W - 60); } c.fillStyle = '#8b6a46'; c.beginPath(); c.moveTo(s.x - 70, s.y); c.lineTo(s.x + 70, s.y); c.lineTo(s.x + 10, s.y + 70); c.closePath(); c.fill(); c.fillStyle = '#6cc04a'; c.beginPath(); c.ellipse(s.x, s.y, 76, 16, 0, 0, TAU); c.fill(); }
    if (ch === 1) { c.fillStyle = 'rgba(80,30,60,.55)'; for (const side of [0, 1]) { c.beginPath(); c.moveTo(side ? W : 0, 0); for (let y = 0; y <= H; y += 40) { const x = 40 + Math.sin((y + T * 1.4) * .012 + side * 2) * 26 + Math.sin((y + T * 1.4) * .041) * 10; c.lineTo(side ? W - x : x, y); } c.lineTo(side ? W : 0, H); c.fill(); } }
    for (const k of this.cl) { k.y += k.s * 1.8 * spd; if (k.y > H + 100) { k.y = -100; k.x = rnd(-40, W + 40); } const cg = c.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.w); cg.addColorStop(0, b.cl); cg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = cg; c.fillRect(k.x - k.w, k.y - k.w, k.w * 2, k.w * 2); }
    if (ch === 2) { if (this.flash > 0) { c.fillStyle = `rgba(220,230,255,${this.flash / 30})`; c.fillRect(0, 0, W, H); this.flash--; } else if (Math.random() < .004) this.flash = 12; }
  }
}

/* ---------- 공통 게임 틀 ---------- */
class Base {
  constructor(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.T = 0; this.fx = new FX(); this.sx = []; this.timers = []; this.shake = 0; this.flash = 0; this.paused = false; this.keys = {}; this.drag = { dx: 0, dy: 0 }; this.run = false; this.ms = 0;
    this._kd = e => this.key(e, 1); this._ku = e => this.key(e, 0); this._rs = () => this.fit();
    addEventListener('keydown', this._kd); addEventListener('keyup', this._ku); addEventListener('resize', this._rs); this.fit();
  }
  fit() { const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.max(2, Math.round(r.width * dpr)); this.cv.height = Math.max(2, Math.round(r.height * dpr)); this.c.setTransform(this.cv.width / W, 0, 0, this.cv.height / H, 0, 0); }
  key(e, v) { const m = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.code]; if (m) { this.keys[m] = v; e.preventDefault(); } if (v) this.onKey && this.onKey(e); }
  later(f, fn) { this.timers.push({ f, fn }); }
  start() { this.run = true; let last = performance.now(), acc = 0; const loop = now => { if (!this.run) return; acc += Math.min(100, now - last); last = now; while (acc >= 1000 / 60) { acc -= 1000 / 60; if (!this.paused) { this.T++; this.ms += 1000 / 60; this.tick(); for (const t of this.timers) if (--t.f <= 0) { t.fn(); t.done = 1; } this.timers = this.timers.filter(t => !t.done); } } this.render(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop() { this.run = false; removeEventListener('keydown', this._kd); removeEventListener('keyup', this._ku); removeEventListener('resize', this._rs); }
  stepSpecials() { for (const s of this.sx) { s.life--; s.u(); } this.sx = this.sx.filter(s => s.life > 0); this.fx.update(); if (this.shake > 0) this.shake--; if (this.flash > 0) this.flash--; }
  moveVec() { let mx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0), my = (this.keys.d ? 1 : 0) - (this.keys.u ? 1 : 0); if (mx && my) { mx *= .707; my *= .707; } if (this.stick) { mx += this.stick.x; my += this.stick.y; } return { mx: clamp(mx, -1, 1), my: clamp(my, -1, 1) }; }
}
function bar(c, x, y, w, h, v, col, bg = '#0008') { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(v, 0, 1), h); }
function heart(c, x, y, s, on) { c.fillStyle = on ? '#ff6f9a' : '#ffffff33'; c.beginPath(); c.moveTo(x, y + s * .45); c.bezierCurveTo(x - s * .9, y - s * .1, x - s * .45, y - s * .75, x, y - s * .25); c.bezierCurveTo(x + s * .45, y - s * .75, x + s * .9, y - s * .1, x, y + s * .45); c.fill(); }
const FONT = '"Jua","Gowun Dodum",sans-serif';

/* =================================================================
   스토리 모드
   ================================================================= */
const ECOL = [
  { body: '#4a2668', eye: '#ff5a7a', eb: '#ff4f8b' }, { body: '#5b2a2a', eye: '#ffd05a', eb: '#ff7a3a' },
  { body: '#1f3346', eye: '#7ff0ff', eb: '#6fe0ff' }, { body: '#2a4f78', eye: '#e0f6ff', eb: '#b5e2ff' }, { body: '#2b1840', eye: '#ff3b7a', eb: '#ff4fd8' }
];
const ET = {
  imp: { hp: 2, r: 18, sc: 100, g: 3 }, diver: { hp: 1.6, r: 15, sc: 130, g: 3 }, wisp: { hp: 5, r: 18, sc: 260, g: 6 },
  golem: { hp: 18, r: 28, sc: 550, g: 12 }, spinner: { hp: 9, r: 20, sc: 380, g: 8 }, sniper: { hp: 6, r: 16, sc: 320, g: 7 }
};
export const hpScale = s => 1 + (s - 1) * .4 + (s - 1) ** 2 * .025;

export class Story extends Base {
  constructor(cv, o) {
    super(cv); this.o = o; this.D = DRAGONS[o.dragon]; this.stage = o.stage; this.ch = Math.floor((o.stage - 1) / 5); this.sub = (o.stage - 1) % 5 + 1;
    this.bg = new Background(this.ch); this.col = ECOL[this.ch]; this.S = hpScale(o.stage); this.es = 2.3 + o.stage * .07;
    const it = o.items || {};
    this.pl = { x: W / 2, y: H - 140, tilt: 0, hp: this.D.hp + (it.heart ? 2 : 0), lv: it.power ? 2 : 1, cd: 0, inv: 100, clone: 0, dir: -1, slow: 0 };
    this.pl.mhp = this.pl.hp; this.gauge = it.charge ? 100 : 25; this.pb = []; this.eb = []; this.E = []; this.items = []; this.hz = [];
    this.score = 0; this.kills = 0; this.quota = 12 + o.stage * 2; this.boss = null; this.state = 'play'; this.spawnT = 70; this.frozen = 0;
    this.banner = { t: `스테이지 ${o.stage}`, s: CHAPTERS[this.ch] + (this.sub === 5 ? ' · 보스 스테이지' : ''), l: 150 };
    this.pvp = false; this.rng = Math.random;
    cv.onpointerdown = e => { if (this.state !== 'play') return; this.pd = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    cv.onpointermove = e => { if (!this.pd) return; const r = cv.getBoundingClientRect(), k = W / r.width * 1.2; this.drag.dx += (e.clientX - this.pd.x) * k; this.drag.dy += (e.clientY - this.pd.y) * k; this.pd = { x: e.clientX, y: e.clientY }; };
    cv.onpointerup = cv.onpointercancel = () => { this.pd = null; };
  }
  onKey(e) { if (e.code === 'KeyX' || e.code === 'KeyK') this.special(); if (e.code === 'KeyP' || e.code === 'Escape') this.o.onPause && this.o.onPause(); }
  // ---- world 인터페이스
  pos() { return this.pl; }
  targets() { return this.E.filter(e => !e.dead && e.y > -30); }
  hurt(o, x, y, r, amt, once, opt) { for (const e of this.E) { if (e.dead || (once && once.has(e))) continue; if ((e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) { if (once) once.add(e); if (opt && opt.slow) e.slow = opt.slow; this.hitE(e, amt); } } }
  clearB(o, fn) { this.eb = this.eb.filter(b => !fn(b)); }
  freeze(o, f) { this.frozen = f; }
  pull(o, x, y, R, s) { for (const e of this.E) { if (e.type === 'boss') continue; const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < R * 1.8 && d > 4) { e.x += dx / d * s; e.y += dy / d * s; } } }
  inv(o, f) { this.pl.inv = Math.max(this.pl.inv, f); }
  clone(o, f) { this.pl.clone = f; }
  spawn(o, l) { this.pb.push(...l); }
  special() { if (this.state !== 'play' || this.gauge < 100) return; this.gauge = 0; castSpecials(this.D.sp, 'me', this, this.D, Math.random, this.o.cutin); }
  // ---- 적
  addE(type, x, y) {
    const d = ET[type] || {}, e = { type, x, y, t: 0, ft: 0, hp: (d.hp || 1) * this.S, r: d.r || 20, sc: d.sc || 100, g: d.g || 3, fl: 0, slow: 0, ph: rnd(0, TAU) };
    if (type === 'imp') { e.x0 = x; e.vy = rnd(1.5, 2.4) + this.ch * .15; }
    if (type === 'diver') { e.vx = 0; e.vy = 3.2 + this.ch * .2; e.ty = rnd(110, 260); }
    if (type === 'wisp') { e.ty = rnd(90, 300); e.rt = Math.max(42, 90 - this.stage * 2); }
    if (type === 'golem') e.rt = 110;
    if (type === 'spinner') { e.ty = rnd(120, 330); e.rt = Math.max(50, 90 - this.stage); }
    if (type === 'sniper') { e.ty = rnd(80, 220); e.aimT = 0; }
    e.mhp = e.hp; this.E.push(e); return e;
  }
  addBoss() {
    const k = this.ch, e = { type: 'boss', bk: k, x: W / 2, y: -140, t: 0, ft: 0, ph: 0, hp: (320 + k * 160) * this.S, r: 70, sc: 6000 * (k + 1), g: 40, fl: 0, slow: 0 };
    e.mhp = e.hp; this.E.push(e); this.boss = e; this.banner = { t: '보스 출현!', s: BOSSES[k], l: 160 }; SFX.tone(90, 1, 'sawtooth', .08, 60);
  }
  spawn1() {
    const r = Math.random(), c = this.ch, x = rnd(50, W - 50);
    if (c >= 2 && r < .1) return this.addE('spinner', x, -30);
    if (c >= 3 && r < .2) return this.addE('sniper', x, -30);
    if (this.stage >= 2 && r < .36) { for (let i = -1; i <= 1; i++) this.addE('diver', clamp(x, 80, W - 80) + i * 38, -30 - Math.abs(i) * 26); return; }
    if (r < .55) { const xx = rnd(100, W - 100); for (let i = 0; i < 4 + (c > 2 ? 1 : 0); i++) this.addE('imp', xx, -30 - i * 46); return; }
    if (c >= 1 && r < .78) return this.addE('wisp', x, -30);
    if (c >= 1 && r < .88) return this.addE('golem', x, -40);
    this.addE('imp', x, -30);
  }
  eshot(x, y, a, s, o) { this.eb.push(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 6 }, o)); }
  aim(e) { return Math.atan2(this.pl.y - e.y, this.pl.x - e.x); }
  upE(e, f) {
    const es = this.es, P = this.pl;
    e.t += f; e.ft += f;
    switch (e.type) {
      case 'imp': e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .05 + e.ph) * 44; break;
      case 'diver': if (!e.go && e.y > e.ty) { e.go = 1; const a = this.aim(e); e.vx = Math.cos(a) * 5; e.vy = Math.sin(a) * 5; } e.x += e.vx * f; e.y += e.vy * f; break;
      case 'wisp': if (e.t < 540) e.y += (e.ty - e.y) * .03 * f; else e.y += 2.5 * f; e.x += Math.sin(e.t * .02) * .6 * f; if (e.ft >= e.rt && e.t < 540 && e.y > 20) { e.ft = 0; this.eshot(e.x, e.y, this.aim(e), es); } break;
      case 'golem': e.y += .55 * f; if (e.ft >= e.rt && e.y > 30) { e.ft = 0; const a = this.aim(e); for (let i = -1; i <= 1; i++) this.eshot(e.x, e.y + 20, a + i * .25, es * .9, { r: 8 }); } break;
      case 'spinner': if (e.t < 600) e.y += (e.ty - e.y) * .03 * f; else e.y += 2 * f; if (e.ft >= e.rt && e.y > 40 && e.t < 600) { e.ft = 0; const n = 6 + Math.floor(this.stage / 6); for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .05, es * .8); } break;
      case 'sniper': if (e.t < 460) e.y += (e.ty - e.y) * .04 * f; else e.y += 2.4 * f; if (e.t > 60 && e.t < 460) { e.aimT += f; if (e.aimT > 80) { e.aimT = 0; this.eshot(e.x, e.y, e.la, es * 2.6, { r: 5 }); } else if (e.aimT < 40) e.la = this.aim(e); } break;
      case 'boss': this.upBoss(e, f); break;
    }
  }
  upBoss(e, f) {
    if (e.y < 170) { e.y += 1.2 * f; return; }
    const k = e.bk, es = this.es, rage = e.hp < e.mhp * .45, q = rage ? .7 : 1;
    e.x = W / 2 + Math.sin(e.t * .011) * (130 + k * 10); e.ph += f; const p = Math.floor(e.t / 330) % 3, a = this.aim(e);
    if (k === 0) { // 박쥐 왕
      if (p === 0 && e.ph >= 40 * q) { e.ph = 0; for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 40, a + i * .18, es + .6); }
      if (p === 1 && e.ph >= 150 * q) { e.ph = 0; for (let i = 0; i < 5; i++) this.addE('imp', 60 + i * 105, -30); }
      if (p === 2 && e.ph >= 60 * q) { e.ph = 0; for (let i = 0; i < 16; i++) this.eshot(e.x, e.y, i / 16 * TAU + e.t * .02, es * .85); }
    } else if (k === 1) { // 바위 거인
      if (p === 0 && e.ph >= 14 * q) { e.ph = 0; this.eb.push({ x: rnd(20, W - 20), y: -20, vx: 0, vy: es * 1.25, r: 15, k: 'rock' }); }
      if (p === 1 && e.ph >= 70 * q) { e.ph = 0; for (let i = 0; i < 18; i++) this.eshot(e.x, e.y, i / 18 * TAU, es * .8, { r: 8 }); }
      if (p === 2 && e.ph >= 36 * q) { e.ph = 0; for (let i = -1; i <= 1; i++) this.eshot(e.x, e.y + 50, a + i * .12, es * 1.3, { r: 10 }); }
    } else if (k === 2) { // 폭풍 히드라
      const heads = [-90, 0, 90];
      if (p === 0 && e.ph >= 26 * q) { e.ph = 0; const hx = e.x + heads[Math.floor(e.t / 26) % 3], hy = e.y + 20; this.eshot(hx, hy, Math.atan2(this.pl.y - hy, this.pl.x - hx), es * 1.2); }
      if (p === 1 && e.ph >= 5 * q) { e.ph = 0; this.eshot(e.x, e.y, e.t * .13, es * .9); this.eshot(e.x, e.y, e.t * .13 + Math.PI, es * .9); }
      if (p === 2 && e.ph >= 55 * q) { e.ph = 0; this.hz.push({ x: clamp(this.pl.x + rnd(-30, 30), 30, W - 30), t: 0, warn: 50, act: 26, w: 34 }); }
    } else if (k === 3) { // 서리 여왕
      if (p === 0 && e.ph >= 80 * q) { e.ph = 0; const gap = rnd(60, W - 60); for (let x = 15; x < W; x += 34) if (Math.abs(x - gap) > 55) this.eshot(x, -10, Math.PI / 2, es * .8, { r: 7 }); }
      if (p === 1 && e.ph >= 45 * q) { e.ph = 0; this.hz.push({ x: this.pl.x, t: 0, warn: 44, act: 24, w: 30 }); for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 40, a + i * .22, es); }
      if (p === 2 && e.ph >= 8 * q) { e.ph = 0; this.eshot(e.x, e.y, e.t * .11, es * .9); }
    } else { // 그림자의 눈
      if (p === 0 && e.ph >= 6 * q) { e.ph = 0; for (const o of [0, Math.PI]) this.eshot(e.x, e.y, e.t * .085 + o, es); if (rage) this.eshot(e.x, e.y, -e.t * .085, es); }
      if (p === 1 && e.ph >= 46 * q) { e.ph = 0; for (let i = -3; i <= 3; i++) this.eshot(e.x, e.y + 34, a + i * .15, es + 1, { r: 7 }); }
      if (p === 2 && e.ph >= 70 * q) { e.ph = 0; const n = rage ? 30 : 24; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .01, es * .9, { r: 7 }); }
    }
  }
  hitE(e, d) { if (e.dead) return; if (e.type === 'boss' && e.y < 160) d *= .3; e.hp -= d; e.fl = 4; if (e.hp <= 0) this.killE(e); }
  killE(e) {
    e.dead = 1; const big = e.type === 'boss' || e.type === 'golem'; this.score += Math.round(e.sc * (1 + (this.stage - 1) * .12)); this.gauge = Math.min(100, this.gauge + e.g); this.kills++;
    this.fx.part(e.x, e.y, this.col.eye, big ? 50 : 14, big ? 7 : 3.5, big ? 50 : 28, big ? 6 : 3.5); this.fx.ring(e.x, e.y, this.col.eb, e.r * 2.2, 20); this.fx.glow(e.x, e.y, this.col.eb, e.r * 2, 12); SFX.boom(big);
    const r = Math.random();
    if (e.type === 'boss') { for (let i = 0; i < 14; i++) this.drop(e.x + rnd(-80, 80), e.y + rnd(-50, 50), 'g'); this.drop(e.x, e.y, 'h'); this.boss = null; this.shake = 26; this.flash = 14; this.eb = []; this.hz = []; this.clear(); return; }
    if (e.type === 'golem' ? r < .45 : r < .055) this.drop(e.x, e.y, 'p'); else if (r < .08) this.drop(e.x, e.y, 'h'); else if (r < .36) this.drop(e.x, e.y, 'g');
  }
  drop(x, y, k) { this.items.push({ x, y, k, vy: -1.5, t: 0 }); }
  chain(from, n, dmg) { let cur = from; const hit = new Set([from]); for (let i = 0; i < n; i++) { let b = null, bd = 160 * 160; for (const e of this.E) { if (e.dead || hit.has(e)) continue; const d = d2(cur, e); if (d < bd) { bd = d; b = e; } } if (!b) break; this.fx.bolt(cur.x, cur.y, b.x, b.y, '#dfe6ff', 8); this.hitE(b, dmg * .8); hit.add(b); cur = b; } }
  clear() { if (this.state !== 'play') return; this.state = 'clear'; this.banner = { t: '스테이지 클리어!', s: '', l: 999 }; this.pl.inv = 999; setTimeout(() => this.o.onEnd({ clear: true, score: this.score }), 1800); }
  hurtMe() { const P = this.pl; if (P.inv > 0 || this.state !== 'play') return; P.hp--; P.inv = 110; this.shake = 14; this.flash = 6; P.lv = Math.max(1, P.lv - 1); this.fx.part(P.x, P.y, this.D.c1, 20, 4, 30, 3.5); SFX.hurt(); this.eb = this.eb.filter(b => d2(b, P) > 120 * 120);
    if (P.hp <= 0) { this.state = 'dead'; this.fx.part(P.x, P.y, this.D.c1, 60, 6, 60, 5); SFX.boom(true); setTimeout(() => this.o.onEnd({ clear: false, score: this.score }), 1400); } }
  fire() {
    const P = this.pl, seed = (Math.random() * 1e9) | 0, rng = mulberry(seed), list = volley(this.D, P.x, P.y, -1, P.lv, rng, 'me', 'm' + this.T);
    if (P.clone > 0) for (const ox of [-72, 72]) list.push(...volley(this.D, P.x + ox, P.y + 26, -1, Math.max(1, P.lv - 1), rng, 'me', 'c' + ox + this.T, .6));
    this.pb.push(...list); this.fx.glow(P.x, P.y - 44, this.D.c1, 22, 5); if (this.T % 10 === 0) SFX.shot(this.D.w.st);
  }
  tick() {
    const P = this.pl; if (this.banner && --this.banner.l <= 0) this.banner = null; if (this.frozen > 0) this.frozen--;
    if (this.state === 'play') {
      const { mx, my } = this.moveVec(), sp = (this.D.spd) * (P.slow > 0 ? .5 : 1), ox = P.x;
      P.x = clamp(P.x + mx * sp + this.drag.dx, 26, W - 26); P.y = clamp(P.y + my * sp + this.drag.dy, 100, H - 70); this.drag.dx = this.drag.dy = 0;
      P.tilt += (clamp((P.x - ox) / 8, -1, 1) * .28 - P.tilt) * .2; if (P.inv > 0) P.inv--; if (P.clone > 0) P.clone--; if (P.slow > 0) P.slow--;
      if (--P.cd <= 0) { this.fire(); P.cd = this.D.w.r; }
      this.gauge = Math.min(100, this.gauge + .03);
      if (!this.boss) {
        if (--this.spawnT <= 0) { this.spawn1(); this.spawnT = Math.max(24, 76 - this.stage * 2.2) + rnd(0, 26); }
        if (this.kills >= this.quota) { if (this.sub === 5) { this.kills = -9999; this.addBoss(); } else { this.kills = -9999; this.later(60, () => this.clear()); } }
      } else if (this.T % 170 === 0 && this.boss.y > 150) this.addE('imp', rnd(40, W - 40), -30);
    }
    // 궤도체
    const orb = this.D.w.orb;
    if (orb && this.state === 'play') for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU, x = P.x + Math.cos(a) * 58, y = P.y + Math.sin(a) * 58;
      for (const e of this.E) if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + 12) ** 2) this.hitE(e, .12 * TIERS[this.D.tier].m);
      this.eb = this.eb.filter(b => { if ((b.x - x) ** 2 + (b.y - y) ** 2 < 15 * 15) { this.fx.part(b.x, b.y, this.D.c1, 2, 1, 14, 2.5); return false; } return true; }); }
    // 내 탄
    const tg = this.targets();
    for (const b of this.pb) {
      if (!stepBullet(b, tg)) { b.li = 0; continue; }
      for (const e of this.E) {
        if (e.dead || (b.hit && b.hit.has(e))) continue;
        if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < (b.r + e.r) ** 2) {
          this.hitE(e, b.d); if (b.sl) e.slow = b.sl; if (b.ch) this.chain(e, b.ch, b.d);
          if (b.ex) { this.hurt('me', b.x, b.y, b.ex, b.d * .6, new Set([e])); this.fx.part(b.x, b.y, b.c1, 10, 3, 18, 3); this.fx.glow(b.x, b.y, b.c1, b.ex, 10); }
          else if (!b.fl) this.fx.part(b.x, b.y, '#fff', 2, 2, 10, 2);
          if (b.pr > 0) { (b.hit || (b.hit = new Set())).add(e); b.pr--; } else { b.li = 0; break; }
        }
      }
    }
    this.pb = this.pb.filter(b => b.li > 0);
    // 적
    for (const e of this.E) {
      if (e.dead) continue; const f = this.frozen > 0 ? 0 : e.slow > 0 ? (e.slow--, .45) : 1; if (f) this.upE(e, f); if (e.fl > 0) e.fl--;
      if (e.type !== 'boss' && (e.y > H + 60 || e.x < -90 || e.x > W + 90)) { e.dead = 1; continue; }
      if (this.state === 'play' && d2(e, P) < (e.r + 12) ** 2) { this.hurtMe(); if (e.type !== 'boss') this.hitE(e, 6 * TIERS[this.D.tier].m); }
    }
    this.E = this.E.filter(e => !e.dead);
    const fz = this.frozen > 0 ? .12 : 1;
    for (const b of this.eb) { b.x += b.vx * fz; b.y += b.vy * fz; if (this.state === 'play' && !b.dead && d2(b, P) < (b.r * .8 + 5) ** 2) { b.dead = 1; this.hurtMe(); } }
    this.eb = this.eb.filter(b => !b.dead && b.y < H + 30 && b.y > -40 && b.x > -30 && b.x < W + 30);
    for (const z of this.hz) { z.t++; if (z.t > z.warn && z.t < z.warn + z.act && Math.abs(P.x - z.x) < z.w / 2 + 6) this.hurtMe(); }
    this.hz = this.hz.filter(z => z.t < z.warn + z.act);
    for (const it of this.items) { it.t++; it.vy = Math.min(it.vy + .06, 1.8); it.y += it.vy;
      if (this.state === 'play') { const d = d2(it, P); if (d < 110 * 110) { const a = Math.atan2(P.y - it.y, P.x - it.x); it.x += Math.cos(a) * 6; it.y += Math.sin(a) * 6; }
        if (d < 32 * 32) { it.dead = 1; SFX.pick();
          if (it.k === 'p') { if (P.lv < 4) { P.lv++; this.banner = { t: '파워 업!', s: `공격 ${P.lv}단계`, l: 70 }; } else this.score += 1000; }
          else if (it.k === 'h') P.hp = Math.min(P.mhp, P.hp + 1); else { this.score += 50; this.gauge = Math.min(100, this.gauge + 1); } } } }
    this.items = this.items.filter(i => !i.dead && i.y < H + 20);
    this.stepSpecials();
    this.o.onHud && this.T % 6 === 0 && this.o.onHud({ gauge: this.gauge, ready: this.gauge >= 100 });
  }
  drawEnemy(c, e) {
    const C = this.col, fl = e.fl > 0, fz = this.frozen > 0 || e.slow > 0, body = fl ? '#ffffff' : fz ? '#9cc3e6' : C.body, eye = fl ? '#fff' : C.eye;
    c.save(); c.translate(e.x, e.y);
    switch (e.type) {
      case 'imp': { const w = Math.sin(e.t * .4) * 9; c.fillStyle = body; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 7, -2); c.lineTo(s * 30, -12 + w); c.lineTo(s * 23, 5 + w * .4); c.lineTo(s * 13, 2); c.lineTo(s * 9, 9); c.fill(); } c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-9, -6); c.lineTo(-6, -17); c.lineTo(-2, -9); c.moveTo(9, -6); c.lineTo(6, -17); c.lineTo(2, -9); c.fill(); c.fillStyle = eye; c.fillRect(-7, -2, 5, 3); c.fillRect(2, -2, 5, 3); break; }
      case 'diver': c.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2); c.fillStyle = body; c.beginPath(); c.moveTo(0, 20); c.lineTo(17, -11); c.lineTo(0, -4); c.lineTo(-17, -11); c.closePath(); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 7, 3.4, 0, TAU); c.fill(); break;
      case 'wisp': { const g = c.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, '#fff'); g.addColorStop(.45, fz ? '#9cc3e6' : C.eb); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.fillStyle = '#1b1033'; c.beginPath(); c.ellipse(0, 1, 6, 8, 0, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 3, 2.8, 0, TAU); c.fill(); break; }
      case 'golem': c.fillStyle = fl ? '#fff' : fz ? '#9cc3e6' : '#4b3f52'; c.beginPath(); [[-28,-8],[-17,-26],[6,-29],[26,-15],[29,8],[15,27],[-13,28],[-29,13]].forEach(p => c.lineTo(p[0], p[1])); c.fill(); c.strokeStyle = fl ? '#fff' : C.eye; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-15, -4); c.lineTo(-4, 4); c.lineTo(6, -2); c.lineTo(16, 8); c.stroke(); c.fillStyle = C.eye; c.beginPath(); c.arc(0, -11, 5, 0, TAU); c.fill(); bar(c, -26, -40, 52, 4, e.hp / e.mhp, C.eye); break;
      case 'spinner': c.rotate(e.t * .05); c.fillStyle = body; for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, -8); c.lineTo(6, -24); c.lineTo(-6, -24); c.fill(); } c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); break;
      case 'sniper': c.fillStyle = body; c.beginPath(); c.moveTo(0, 22); c.lineTo(14, -6); c.lineTo(0, -18); c.lineTo(-14, -6); c.closePath(); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); break;
      case 'boss': this.drawBoss(c, e, body, eye); break;
    }
    c.restore();
    if (e.type === 'sniper' && e.aimT > 0 && e.aimT < 80 && e.t < 460) { c.strokeStyle = `rgba(255,80,80,${e.aimT / 100})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(e.la) * 1100, e.y + Math.sin(e.la) * 1100); c.stroke(); }
  }
  drawBoss(c, e, body, eye) {
    const k = e.bk, t = e.t, a = this.aim(e);
    if (k === 0) { const w = Math.sin(t * .15) * 20; c.fillStyle = body; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 30, -10); c.lineTo(s * 150, -50 + w); c.lineTo(s * 130, 10 + w * .5); c.lineTo(s * 100, 0); c.lineTo(s * 80, 30); c.lineTo(s * 50, 20); c.fill(); } c.beginPath(); c.arc(0, 0, 48, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-30, -30); c.lineTo(-22, -78); c.lineTo(-8, -40); c.moveTo(30, -30); c.lineTo(22, -78); c.lineTo(8, -40); c.fill(); c.fillStyle = '#f5c451'; c.beginPath(); c.moveTo(-26, -44); c.lineTo(-18, -62); c.lineTo(-8, -50); c.lineTo(0, -66); c.lineTo(8, -50); c.lineTo(18, -62); c.lineTo(26, -44); c.fill(); c.fillStyle = eye; c.fillRect(-20, -6, 12, 7); c.fillRect(8, -6, 12, 7); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-10, 18); c.lineTo(-5, 30); c.lineTo(0, 18); c.moveTo(0, 18); c.lineTo(5, 30); c.lineTo(10, 18); c.fill(); }
    else if (k === 1) { c.fillStyle = body === '#ffffff' ? body : '#5e5048'; c.beginPath(); [[-80,-20],[-60,-62],[-10,-78],[50,-66],[82,-20],[76,40],[30,70],[-40,72],[-80,36]].forEach(p => c.lineTo(p[0], p[1])); c.fill(); c.fillStyle = '#ffffff18'; c.beginPath(); c.moveTo(-60, -62); c.lineTo(-10, -78); c.lineTo(-20, -20); c.fill(); for (const s of [-1, 1]) { c.fillStyle = '#4a3d36'; c.beginPath(); c.arc(s * 96, 10 + Math.sin(t * .05 + s) * 8, 28, 0, TAU); c.fill(); } c.strokeStyle = eye; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 10); c.lineTo(-10, 30); c.lineTo(20, 14); c.lineTo(50, 34); c.stroke(); c.fillStyle = eye; c.beginPath(); c.arc(-24, -24, 8, 0, TAU); c.arc(24, -24, 8, 0, TAU); c.fill(); }
    else if (k === 2) { for (const hx of [-90, 0, 90]) { c.strokeStyle = body; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(hx * .5, 0 + Math.sin(t * .06 + hx) * 10, hx, 10 + Math.sin(t * .06 + hx) * 12); c.stroke(); c.fillStyle = body; c.beginPath(); c.ellipse(hx, 14 + Math.sin(t * .06 + hx) * 12, 24, 30, 0, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(hx - 8, 18 + Math.sin(t * .06 + hx) * 12, 4, 0, TAU); c.arc(hx + 8, 18 + Math.sin(t * .06 + hx) * 12, 4, 0, TAU); c.fill(); } c.fillStyle = body; c.beginPath(); c.ellipse(0, 56, 66, 36, 0, 0, TAU); c.fill(); }
    else if (k === 3) { c.fillStyle = body === '#ffffff' ? body : '#bfe6ff'; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU + t * .01); c.beginPath(); c.moveTo(0, -30); c.lineTo(14, -96); c.lineTo(0, -120); c.lineTo(-14, -96); c.fill(); c.restore(); } const g = c.createRadialGradient(0, 0, 4, 0, 0, 54); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#6fb7ff'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -56); c.lineTo(42, 0); c.lineTo(0, 60); c.lineTo(-42, 0); c.fill(); c.fillStyle = '#1d3f6e'; c.beginPath(); c.ellipse(-12, -4, 5, 8, 0, 0, TAU); c.ellipse(12, -4, 5, 8, 0, 0, TAU); c.fill(); }
    else { for (let i = 0; i < 8; i++) { const an = Math.PI * .15 + i / 7 * Math.PI * .7; c.strokeStyle = body; c.lineWidth = 9 - i % 2 * 3; c.lineCap = 'round'; c.beginPath(); let x = Math.cos(an) * 46, y = Math.sin(an) * 46; c.moveTo(x, y); for (let j = 1; j < 6; j++) { x += Math.cos(an) * 14 + Math.sin(t * .07 + i + j * .8) * 7; y += Math.sin(an) * 14; c.lineTo(x, y); } c.stroke(); }
      const g = c.createRadialGradient(-16, -18, 6, 0, 0, 70); g.addColorStop(0, body === '#ffffff' ? '#fff' : '#6c3a8f'); g.addColorStop(1, '#1c0e2e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.fill(); c.fillStyle = '#f6e7ff'; c.beginPath(); c.ellipse(0, 4, 34, 25, 0, 0, TAU); c.fill(); c.fillStyle = e.hp < e.mhp * .45 ? '#ff2d55' : '#ff6f9a'; c.beginPath(); c.arc(Math.cos(a) * 14, 4 + Math.sin(a) * 9, 15, 0, TAU); c.fill(); c.fillStyle = '#120818'; c.beginPath(); c.ellipse(Math.cos(a) * 16, 4 + Math.sin(a) * 10, 5, 11, 0, 0, TAU); c.fill(); }
  }
  render() {
    const c = this.c, P = this.pl; c.save(); if (this.shake) c.translate(rnd(-this.shake, this.shake) * .5, rnd(-this.shake, this.shake) * .5);
    this.bg.draw(c, this.T, this.paused ? 0 : 1);
    for (const z of this.hz) { if (z.t < z.warn) { c.fillStyle = `rgba(255,255,255,${.08 + .12 * Math.sin(z.t * .5)})`; c.fillRect(z.x - z.w / 2, 0, z.w, H); } else { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = this.col.eb; c.fillRect(z.x - z.w / 2, 0, z.w, H); c.fillStyle = '#fff'; c.fillRect(z.x - z.w / 6, 0, z.w / 3, H); c.restore(); } }
    for (const it of this.items) this.drawItem(c, it);
    for (const e of this.E) this.drawEnemy(c, e);
    for (const s of this.sx) s.d && s.d(c);
    for (const b of this.pb) drawBullet(c, b);
    if (this.state !== 'dead') {
      const orb = this.D.w.orb; if (orb) for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU; drawBullet(c, { x: P.x + Math.cos(a) * 58, y: P.y + Math.sin(a) * 58, vx: 0, vy: -1, r: 9, st: orb.st, c1: i % 2 && orb.st === 'sun' ? '#8fd0ff' : this.D.c1, c2: this.D.c2, a: this.T * .1, age: this.T, ph: 0, li: 1, ml: 1 }); }
      if (P.clone > 0) for (const ox of [-72, 72]) drawDragon(c, this.D.id, P.x + ox, P.y + 26, this.D.dw * .6, this.ms + 200, 0, .45);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(P.x + 18, P.y + 34, this.D.dw * .28, 10, 0, 0, TAU); c.fill();
      const blink = P.inv > 0 && P.inv < 200 && Math.floor(P.inv / 5) % 2 === 0;
      drawDragon(c, this.D.id, P.x, P.y, this.D.dw, this.ms, P.tilt, blink ? .35 : 1);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(P.x, P.y - 2, 4, 0, TAU); c.fill();
    }
    this.fx.draw(c);
    const tint = this.frozen > 0 ? '#bfe2ff' : this.col.eb; c.globalCompositeOperation = 'lighter'; for (const b of this.eb) drawEB(c, b, tint); c.globalCompositeOperation = 'source-over';
    c.restore();
    if (this.flash) { c.fillStyle = `rgba(255,255,255,${this.flash / 26})`; c.fillRect(0, 0, W, H); }
    this.hud(c);
  }
  drawItem(c, it) { const b = Math.sin(it.t * .12) * 2; c.save(); c.translate(it.x, it.y + b);
    if (it.k === 'p') { c.fillStyle = '#f5c451'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.strokeStyle = '#fff8'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#4a2a06'; c.font = `18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 0, 1); }
    else if (it.k === 'h') heart(c, 0, 0, 24, true);
    else { c.rotate(it.t * .05); c.fillStyle = '#8ff0ff'; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 0); c.lineTo(0, 8); c.lineTo(-6, 0); c.fill(); }
    c.restore(); }
  hud(c) {
    const P = this.pl; c.fillStyle = 'rgba(15,12,36,.55)'; c.fillRect(0, 0, W, 50);
    c.textBaseline = 'middle'; c.font = `26px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#ffd86b'; c.fillText(Math.floor(this.score).toLocaleString('ko-KR'), 14, 26);
    c.textAlign = 'center'; c.font = `20px ${FONT}`; c.fillStyle = '#fff'; c.fillText(`스테이지 ${this.stage}`, W / 2 - 30, 26);
    { const sp = Math.min(26, 170 / P.mhp); for (let i = 0; i < P.mhp; i++) heart(c, W - 18 - i * sp, 26, Math.min(20, sp * .86), i < P.hp); }
    if (this.boss) { bar(c, 90, 60, W - 180, 10, this.boss.hp / this.boss.mhp, '#ff6f9a'); c.font = `15px ${FONT}`; c.fillStyle = '#fff'; c.fillText(BOSSES[this.boss.bk], W / 2, 84); }
    else if (this.state === 'play') { c.font = `14px ${FONT}`; c.fillStyle = '#ffffffcc'; c.fillText(this.kills >= 0 ? `처치 ${this.kills} / ${this.quota}` : '', W / 2, 64); }
    const gy = H - 30; c.fillStyle = 'rgba(15,12,36,.55)'; c.fillRect(0, gy - 18, W, 48); bar(c, 120, gy - 6, W - 240, 12, this.gauge / 100, this.gauge >= 100 ? '#ffd86b' : this.D.c1, '#ffffff22');
    c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(this.o.dname || this.D.name, 12, gy); c.textAlign = 'right'; c.fillStyle = this.gauge >= 100 ? '#ffd86b' : '#ccc'; c.fillText(this.gauge >= 100 ? '필살기 준비!' : `공격 ${P.lv}단계`, W - 12, gy);
    if (this.banner) { const a = Math.min(1, this.banner.l / 30); c.globalAlpha = a; c.textAlign = 'center'; c.font = `50px ${FONT}`; c.lineWidth = 7; c.strokeStyle = '#1b3a14'; c.strokeText(this.banner.t, W / 2, H * .38); c.fillStyle = '#ffe27a'; c.fillText(this.banner.t, W / 2, H * .38); if (this.banner.s) { c.font = `22px ${FONT}`; c.lineWidth = 5; c.strokeText(this.banner.s, W / 2, H * .38 + 46); c.fillStyle = '#fff'; c.fillText(this.banner.s, W / 2, H * .38 + 46); } c.globalAlpha = 1; }
  }
}

/* =================================================================
   대전 모드
   ================================================================= */
const PVP_B = 4, PVP_S = 1.3;
export class Versus extends Base {
  // o: { dragon, oppDragon, oppNick, myNick, net: {send(state), local:bool}, onEnd(res), cutin }
  constructor(cv, o) {
    super(cv); this.o = o; this.pvp = true; this.D = DRAGONS[o.dragon]; this.OD = DRAGONS[o.oppDragon]; this.bg = new Background(4);
    const hp = 100 + this.D.hp * 20, ohp = 100 + this.OD.hp * 20;
    this.mag = Math.round(90 / this.D.w.r) + 2;
    this.me = { x: W / 2, y: H - 150, hp, mhp: hp, g: 20, ammo: this.mag, rl: 0, cd: 0, inv: 0, slow: 0, clone: 0, tilt: 0, dir: -1 };
    this.op = { x: W / 2, y: 150, tx: W / 2, ty: 150, hp: ohp, mhp: ohp, inv: 0, clone: 0, dir: 1, seen: performance.now(), g: 0, ammo: 0 };
    this.pb = []; this.ob = []; this.ev = []; this.hits = []; this.evId = 0; this.seenEv = -1; this.seenHits = new Set(); this.state = 'count'; this.count = 180; this.fireHeld = false; this.result = null;
    this.bot = o.net.local ? new Bot(this) : null;
    cv.onpointerdown = null;
  }
  onKey(e) { if (e.code === 'KeyA') { this.fireHeld = true; } if (e.code === 'KeyX') this.special(); }
  key(e, v) { super.key(e, v); if (e.code === 'KeyA') { this.fireHeld = !!v; e.preventDefault(); } }
  setFire(v) { this.fireHeld = v; }
  // ---- world 인터페이스
  pos(o) { return o === 'me' ? this.me : this.op; }
  targets(o) { return o === 'me' ? [{ x: this.op.x, y: this.op.y, r: 20 }] : [{ x: this.me.x, y: this.me.y, r: 12 }]; }
  hurt(o, x, y, r, amt, once, opt) {
    if (o === 'opp') { const M = this.me; if (once && once.has(M)) return; if ((M.x - x) ** 2 + (M.y - y) ** 2 < (r + 12) ** 2) { if (once) once.add(M); this.damageMe(amt * PVP_S, opt); } }
    else if (this.bot) { const B = this.op; if (once && once.has(B)) return; if ((B.x - x) ** 2 + (B.y - y) ** 2 < (r + 20) ** 2) { if (once) once.add(B); this.bot.damage(amt * PVP_S, opt); } }
  }
  clearB(o, fn) { if (o === 'me') this.ob = this.ob.filter(b => !fn(b)); else this.pb = this.pb.filter(b => !fn(b)); }
  freeze(o, f) { if (o === 'opp') this.me.slow = Math.max(this.me.slow, 160); else if (this.bot) this.op.slow = 160; }
  pull(o, x, y, R, s) { const T = o === 'opp' ? this.me : (this.bot ? this.op : null); if (!T) return; const dx = x - T.x, dy = y - T.y, d = Math.hypot(dx, dy); if (d < R * 1.6 && d > 4) { T.x += dx / d * s * .6; T.y += dy / d * s * .6; if (T === this.op) { T.tx = T.x; T.ty = T.y; } } }
  inv(o, f) { this.pos(o).inv = Math.max(this.pos(o).inv, f); }
  clone(o, f) { this.pos(o).clone = f; }
  spawn(o, l) { (o === 'me' ? this.pb : this.ob).push(...l); }
  damageMe(amt, opt) { const M = this.me; if (M.inv > 0 || this.state !== 'play') return; M.hp = Math.max(0, M.hp - amt); this.shake = Math.max(this.shake, 6); this.fx.part(M.x, M.y, '#ff6f9a', 6, 3, 18, 3); if (opt && opt.slow) M.slow = Math.max(M.slow, opt.slow * .6); if (M.hp <= 0) this.lose(); }
  // ---- 행동
  pushEv(e) { e.i = ++this.evId; this.ev.push(e); if (this.ev.length > 24) this.ev.shift(); }
  fire() {
    const M = this.me; if (this.state !== 'play' || M.rl > 0 || M.cd > 0 || M.ammo <= 0) return;
    const seed = (Math.random() * 1e9) | 0, offs = M.clone > 0 ? [0, -72, 72] : [0];
    this.pushEv({ k: 'f', x: Math.round(M.x), y: Math.round(M.y), s: seed, o: offs });
    this.spawnVolley('me', this.D, M.x, M.y, seed, offs, 'e' + this.evId);
    M.ammo--; M.cd = Math.max(6, this.D.w.r); if (M.ammo <= 0) M.rl = 90; SFX.shot(this.D.w.st); this.fx.glow(M.x, M.y - 44, this.D.c1, 24, 5);
  }
  spawnVolley(owner, D, x, y, seed, offs, idp) {
    const rng = mulberry(seed), dir = owner === 'me' ? -1 : 1;
    offs.forEach((ox, k) => { (owner === 'me' ? this.pb : this.ob).push(...volley(D, x + ox, y - dir * (ox ? 26 : 0), dir, 1, rng, owner, idp + '_' + k, ox ? .6 : 1)); });
  }
  special() { const M = this.me; if (this.state !== 'play' || M.g < 100) return; M.g = 0; const seed = (Math.random() * 1e9) | 0; this.pushEv({ k: 's', s: seed }); castSpecials(this.D.sp, 'me', this, this.D, mulberry(seed), this.o.cutin); }
  // ---- 상대 상태 받기 (상대 좌표는 180도 돌려서 표시)
  onOpp(s) {
    if (!s) return; const O = this.op; O.seen = performance.now();
    O.tx = W - s.x; O.ty = H - s.y; O.hp = s.hp; O.mhp = s.mhp || O.mhp; O.inv = s.inv || 0; O.g = s.g || 0; O.ammo = s.am; O.rl = s.rl;
    for (const e of s.ev || []) { if (e.i <= this.seenEv) continue; this.seenEv = e.i;
      if (e.k === 'f') this.spawnVolley('opp', this.OD, W - e.x, H - e.y, e.s, (e.o || [0]).map(v => -v), 'e' + e.i);
      if (e.k === 's') castSpecials(this.OD.sp, 'opp', this, this.OD, mulberry(e.s), this.o.cutin); }
    if (s.hit && s.hit.length) { const set = new Set(s.hit); this.pb = this.pb.filter(b => !set.has(b.id) || b.pr > 50); }
    if (s.hp <= 0 && this.state === 'play') this.win();
  }
  lose() { if (this.state !== 'play') return; this.state = 'end'; this.fx.part(this.me.x, this.me.y, this.D.c1, 60, 6, 60, 5); SFX.boom(true); this.sendNow(); this.o.onEnd && this.o.onEnd({ win: false }); }
  win() { if (this.state !== 'play') return; this.state = 'end'; this.fx.part(this.op.x, this.op.y, this.OD.c1, 60, 6, 60, 5); SFX.boom(true); this.o.onEnd && this.o.onEnd({ win: true }); }
  oppLeft() { if (this.state === 'play' || this.state === 'count') { this.state = 'end'; this.o.onEnd && this.o.onEnd({ win: true, left: true }); } }
  sendNow() { const M = this.me; this.o.net.send({ x: Math.round(M.x), y: Math.round(M.y), hp: Math.round(M.hp), mhp: M.mhp, g: Math.round(M.g), am: M.ammo, rl: M.rl, inv: M.inv, ev: this.ev.slice(-16), hit: this.hits.slice(-30), t: Date.now() }); }
  tick() {
    const M = this.me, O = this.op;
    if (this.state === 'count') { this.count--; if (this.count <= 0) { this.state = 'play'; SFX.tone(880, .3, 'square', .05); } else if (this.count % 60 === 0) SFX.tone(440, .15, 'square', .04); }
    if (this.state === 'play' || this.state === 'count') {
      const { mx, my } = this.moveVec(), sp = this.D.spd * (M.slow > 0 ? .45 : 1), ox = M.x;
      M.x = clamp(M.x + mx * sp, 28, W - 28); M.y = clamp(M.y + my * sp, H * .55, H - 80); M.tilt += (clamp((M.x - ox) / 8, -1, 1) * .28 - M.tilt) * .2;
      if (M.slow > 0) M.slow--; if (M.inv > 0) M.inv--; if (M.clone > 0) M.clone--; if (M.cd > 0) M.cd--;
      if (M.rl > 0) { M.rl--; if (M.rl === 0) { M.ammo = this.mag; SFX.tone(700, .08, 'square', .03, 1100); } }
      if (this.state === 'play') { if (this.fireHeld) this.fire(); M.g = Math.min(100, M.g + .06); }
    }
    if (this.bot) this.bot.tick();
    else { O.x += (O.tx - O.x) * .3; O.y += (O.ty - O.y) * .3; if (O.inv > 0) O.inv--; if (O.clone > 0) O.clone--;
      if ((this.state === 'play' || this.state === 'count') && performance.now() - O.seen > 8000) this.oppLeft(); }
    if (!this.bot && this.T % 4 === 0 && this.state !== 'end') this.sendNow();
    // 내 탄
    const tm = this.targets('me');
    for (const b of this.pb) { if (!stepBullet(b, tm)) { b.li = 0; continue; }
      if ((b.x - O.x) ** 2 + (b.y - O.y) ** 2 < (b.r + 18) ** 2 && !(b.hit && b.hit.has(O))) {
        if (this.bot) { this.bot.damage(b.d * PVP_B, b.sl ? { slow: b.sl } : null); M.g = Math.min(100, M.g + 1.2); }
        this.fx.part(b.x, b.y, b.c1, 4, 2.5, 14, 2.5); if (b.ex) this.fx.glow(b.x, b.y, b.c1, b.ex, 10);
        if (b.pr > 0) { (b.hit || (b.hit = new Set())).add(O); b.pr = 0; } else b.li = 0; } }
    this.pb = this.pb.filter(b => b.li > 0);
    // 상대 탄 (내가 맞았는지는 내가 판정)
    const to = this.targets('opp');
    for (const b of this.ob) { if (!stepBullet(b, to)) { b.li = 0; continue; }
      if (this.state === 'play' && (b.x - M.x) ** 2 + (b.y - M.y) ** 2 < (b.r * .7 + 9) ** 2) {
        b.li = 0; if (M.inv <= 0) { this.damageMe(b.d * PVP_B, b.sl ? { slow: b.sl } : null); this.hits.push(b.id); if (this.hits.length > 40) this.hits.shift(); this.fx.part(b.x, b.y, b.c1, 6, 3, 16, 3); if (b.ex) this.fx.glow(b.x, b.y, b.c1, b.ex, 10); } } }
    this.ob = this.ob.filter(b => b.li > 0);
    // 궤도체: 탄 막기
    for (const [P, D, o] of [[M, this.D, 'me'], [O, this.OD, 'opp']]) { const orb = D.w.orb; if (!orb) continue;
      for (let i = 0; i < orb.n; i++) { const a = this.T * .06 * (o === 'me' ? 1 : -1) + i / orb.n * TAU, x = P.x + Math.cos(a) * 58, y = P.y + Math.sin(a) * 58; this.clearB(o, b => (b.x - x) ** 2 + (b.y - y) ** 2 < 15 * 15); } }
    this.stepSpecials();
    this.o.onHud && this.T % 5 === 0 && this.o.onHud({ ammo: M.ammo, mag: this.mag, rl: M.rl, g: M.g });
  }
  render() {
    const c = this.c, M = this.me, O = this.op; c.save(); if (this.shake) c.translate(rnd(-this.shake, this.shake) * .5, rnd(-this.shake, this.shake) * .5);
    this.bg.draw(c, this.T, .6);
    c.fillStyle = 'rgba(255,80,120,.07)'; c.fillRect(0, 0, W, H / 2); c.fillStyle = 'rgba(80,160,255,.07)'; c.fillRect(0, H / 2, W, H / 2);
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.setLineDash([]);
    for (const s of this.sx) s.d && s.d(c);
    for (const b of this.pb) drawBullet(c, b);
    for (const b of this.ob) drawBullet(c, b);
    for (const [P, D, rot, o] of [[O, this.OD, Math.PI, 'opp'], [M, this.D, 0, 'me']]) {
      if (this.state === 'end' && ((o === 'me' && M.hp <= 0) || (o === 'opp' && O.hp <= 0))) continue;
      const orb = D.w.orb; if (orb) for (let i = 0; i < orb.n; i++) { const a = this.T * .06 * (o === 'me' ? 1 : -1) + i / orb.n * TAU; drawBullet(c, { x: P.x + Math.cos(a) * 58, y: P.y + Math.sin(a) * 58, vx: 0, vy: -1, r: 9, st: orb.st, c1: D.c1, c2: D.c2, a: this.T * .1, age: this.T, ph: 0, li: 1, ml: 1 }); }
      if (P.clone > 0) for (const ox of [-72, 72]) drawDragon(c, D.id, P.x + ox, P.y + (o === 'me' ? 26 : -26), D.dw * .6, this.ms + 200, rot, .45);
      const blink = P.inv > 0 && P.inv < 200 && Math.floor(P.inv / 5) % 2 === 0;
      drawDragon(c, D.id, P.x, P.y, D.dw * .9, this.ms, rot + (o === 'me' ? M.tilt : 0), blink ? .4 : 1);
      if (o === 'me') { c.fillStyle = '#fff'; c.beginPath(); c.arc(P.x, P.y, 4, 0, TAU); c.fill(); }
    }
    this.fx.draw(c); c.restore();
    if (this.flash) { c.fillStyle = `rgba(255,255,255,${this.flash / 26})`; c.fillRect(0, 0, W, H); }
    if (M.slow > 0) { c.fillStyle = 'rgba(170,215,255,.12)'; c.fillRect(0, H / 2, W, H / 2); }
    // HUD
    c.textBaseline = 'middle'; c.font = `18px ${FONT}`;
    c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, 0, W, 46); c.textAlign = 'left'; c.fillStyle = '#ffb3c6'; c.fillText(this.o.oppNick || '상대', 12, 23); bar(c, 150, 15, W - 165, 14, O.hp / O.mhp, '#ff6f9a', '#ffffff22');
    c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, H - 46, W, 46); c.fillStyle = '#b3d9ff'; c.fillText(this.o.myNick || '나', 12, H - 23); bar(c, 150, H - 30, W - 165, 14, M.hp / M.mhp, '#5fb6ff', '#ffffff22');
    // 탄창
    const ax = 14, ay = H - 66; for (let i = 0; i < this.mag; i++) { c.fillStyle = M.rl > 0 ? '#ffffff22' : i < M.ammo ? '#ffd86b' : '#ffffff22'; c.fillRect(ax + i * (Math.min(14, 300 / this.mag)), ay, Math.min(10, 300 / this.mag - 3), 14); }
    if (M.rl > 0) { c.textAlign = 'left'; c.fillStyle = '#ffd86b'; c.font = `16px ${FONT}`; c.fillText('장전 중…', ax, ay - 14); bar(c, ax + 70, ay - 20, 120, 6, 1 - M.rl / 90, '#ffd86b', '#ffffff22'); }
    bar(c, W - 190, H - 66, 176, 12, M.g / 100, M.g >= 100 ? '#ffd86b' : this.D.c1, '#ffffff22'); c.textAlign = 'right'; c.font = `15px ${FONT}`; c.fillStyle = M.g >= 100 ? '#ffd86b' : '#ddd'; c.fillText(M.g >= 100 ? '필살기 준비! (X)' : '필살기', W - 14, H - 82);
    if (this.state === 'count') { c.textAlign = 'center'; c.font = `110px ${FONT}`; c.lineWidth = 8; c.strokeStyle = '#1b0f38'; const n = Math.ceil(this.count / 60); c.strokeText(n, W / 2, H / 2); c.fillStyle = '#ffd86b'; c.fillText(n, W / 2, H / 2); }
  }
}

/* ---------- AI 연습 상대 ---------- */
class Bot {
  constructor(g) { this.g = g; this.ammo = g.op.ammo = Math.round(90 / g.OD.w.r) + 2; this.mag = this.ammo; this.rl = 0; this.cd = 60; this.t = 0; this.gauge = 0; this.ox = rnd(0, 100); }
  damage(a, opt) { const O = this.g.op; if (O.inv > 0 || this.g.state !== 'play') return; O.hp = Math.max(0, O.hp - a); if (opt && opt.slow) O.slow = Math.max(O.slow || 0, opt.slow * .6); if (O.hp <= 0) this.g.win(); }
  tick() {
    const g = this.g, O = g.op, M = g.me; this.t++; if (O.inv > 0) O.inv--; if (O.clone > 0) O.clone--; if (O.slow > 0) O.slow--;
    if (g.state !== 'play' && g.state !== 'count') return;
    // 피하기: 가까운 내 탄 반대쪽으로
    let tx = clamp(M.x + Math.sin((this.t + this.ox) * .02) * 140, 40, W - 40), ty = 140 + Math.sin(this.t * .013) * 70;
    for (const b of g.pb) { if (b.y < O.y + 160 && b.y > O.y - 30 && Math.abs(b.x - O.x) < 50) { tx = O.x + (b.x < O.x ? 90 : -90); break; } }
    const sp = g.OD.spd * .8 * (O.slow > 0 ? .45 : 1); O.x += clamp(tx - O.x, -sp, sp); O.y += clamp(ty - O.y, -sp, sp); O.x = clamp(O.x, 28, W - 28); O.y = clamp(O.y, 80, H * .45); O.tx = O.x; O.ty = O.y;
    if (g.state !== 'play') return;
    this.gauge = Math.min(100, this.gauge + .05); O.g = this.gauge;
    if (this.rl > 0) { if (--this.rl === 0) this.ammo = this.mag; }
    else if (--this.cd <= 0 && Math.abs(O.x - M.x) < 160) { const seed = (Math.random() * 1e9) | 0, offs = O.clone > 0 ? [0, 72, -72] : [0]; g.spawnVolley('opp', g.OD, O.x, O.y, seed, offs, 'b' + this.t); this.ammo--; this.cd = Math.max(8, g.OD.w.r + 6); if (this.ammo <= 0) this.rl = 100; }
    if (this.gauge >= 100 && Math.random() < .01) { this.gauge = 0; castSpecials(g.OD.sp, 'opp', g, g.OD, Math.random, g.o.cutin); }
  }
}
