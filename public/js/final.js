/* 12스테이지 · 은하의 종착점
   1~3 벽 · 4, 8 거대한 검은 행성 · 5 중간 보스(종말룡의 그림자) · 6~9 블랙홀과 지난 스테이지의 장치
   10라운드: 종말룡 아포칼리온 (그림자 → 블랙홀 → 종말 → 마지막 일격)
   story.js 의 Story 에 기능을 더해 주는 파일이에요. */
import { W, H, TAU, rnd, clamp, drawDragon, sprite, SFX, hexA, FONT, mulberry } from './engine.js';
import META from '../assets/sprites/meta.js';
import { DRAGONS } from './data.js';

const PI = Math.PI, ME = 36, CREW = [33, 32, 35, 34]; // 함께 싸우러 오는 8~11스테이지 전용 드래곤
const RN = ['', '별빛의 잔해', '흩어진 소행성', '별이 꺼진 하늘', '검은 행성', '중간 보스 라운드', '무너진 궤도', '검은 소용돌이', '두 번째 검은 행성', '마지막 일식', '최종 보스 라운드'];
const RS = [11, 7, 8, 9, 8, 11, 7, 9, 10, 10, 11]; // 라운드마다 나오는 몬스터 (7~10 = 8~11스테이지)
const RQ = [0, 40, 40, 42, 42, 12, 56, 54, 52, 64, 0]; // 잡아야 할 수
const RH = [0, 0, 1, 1, 1, 0, 2, 2, 1, 2, 0]; // 블랙홀 수
const RED = '#ff3a4a', HEAD = { s: .74, w: 860, h: 408, ex: 218, ey: 238, mx: 132, my: 372 }; // 머리 그림 속 눈·입 위치
const headImg = typeof Image !== 'undefined' ? new Image() : null;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

/* ---------- 배경: 나선 은하와 그 중심의 블랙홀 ---------- */
let galCv = null;
function galaxy() {
  if (galCv) return galCv; const S = 900, [cv, c] = mk(S, S), rg = mulberry(1212), R = (a, b) => a + (b - a) * rg(); c.translate(S / 2, S / 2); c.globalCompositeOperation = 'lighter';
  glow(c, 0, 0, 430, '#2a2a8a', .34); glow(c, 0, 0, 210, '#b08aff', .3); glow(c, 0, 0, 100, '#ffd9a0', .6);
  for (let i = 0; i < 260; i++) { const k = i % 3, p = rg(), a = k * TAU / 3 + p * 4.6 + R(-.2, .2), r = 40 + p * 385, x = Math.cos(a) * r, y = Math.sin(a) * r; glow(c, x, y, R(26, 74), ['#3f6fff', '#8a4fe0', '#ff6fb8', '#4fd8ff'][rg() * 4 | 0], R(.05, .13)); }
  for (let i = 0; i < 2600; i++) { const k = i % 3, p = Math.pow(rg(), .8), a = k * TAU / 3 + p * 4.6 + (rg() + rg() + rg() - 1.5) * .62, r = 16 + p * 420; c.fillStyle = hexA(['#ffffff', '#cfe0ff', '#ffe9c0', '#d8b8ff'][rg() * 4 | 0], R(.25, .95) * (1 - p * .55)); const s = R(.6, 2.3); c.fillRect(Math.cos(a) * r, Math.sin(a) * r, s, s); }
  return galCv = cv;
}
// 블랙홀: 빛나는 원반 + 광자 고리
function drawHole(c, x, y, r, t, a = 1, tilt = -.32) {
  if (r < 1 || a <= 0) return; c.save(); c.translate(x, y); c.globalAlpha = a;
  c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, r * 4.6, '#7a3aff', .3); glow(c, 0, 0, r * 2.9, '#ff8a3a', .4); c.globalCompositeOperation = 'source-over';
  const disc = front => { c.save(); c.rotate(tilt); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.rect(-r * 5, front ? 0 : -r * 5, r * 10, r * 5); c.clip();
    for (let i = 0; i < 9; i++) { const q = r * (1.35 + i * .2), k = i / 8; c.strokeStyle = i < 3 ? `rgba(255,244,214,${.85 - k})` : `rgba(255,${200 - k * 130 | 0},${110 - k * 30 | 0},${(.62 - k * .5) * (.8 + .2 * Math.sin(t * .1 + i))})`; c.lineWidth = r * .18; c.setLineDash([r * (.9 + i % 3 * .5), r * (.1 + i % 4 * .09)]); c.lineDashOffset = -t * (3.2 - k * 2) * (r / 50); c.beginPath(); c.ellipse(0, 0, q, q * .3, 0, 0, TAU); c.stroke(); }
    c.setLineDash([]); c.restore(); };
  disc(false); const g = c.createRadialGradient(0, 0, r * .55, 0, 0, r * 1.12); g.addColorStop(0, '#000'); g.addColorStop(.86, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.12, 0, TAU); c.fill();
  c.globalCompositeOperation = 'lighter'; for (const [w, al] of [[r * .3, .22], [r * .12, .6], [r * .04, 1]]) { c.strokeStyle = `rgba(255,226,170,${al})`; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r * 1.05, 0, TAU); c.stroke(); } c.globalCompositeOperation = 'source-over';
  disc(true); c.restore();
}
class Galaxy {
  constructor(g) { this.g = g; this.st = [...Array(120)].map(() => ({ x: rnd(0, W), y: rnd(0, H), z: rnd(.3, 1) })); this.in = [...Array(46)].map(() => this.nw({}, 1)); this.r = 6; this.s = .8; this.ha = 1; }
  nw(o, any) { o.a = rnd(0, TAU); o.d = any ? rnd(60, 640) : rnd(480, 700); o.v = rnd(.7, 1.5); o.c = ['#ffffff', '#9fc4ff', '#ffd9a0', '#d6a8ff'][Math.random() * 4 | 0]; return o; }
  draw(c, T, spd) {
    const g = this.g, r = Math.max(1, g.round), b = g.boss, cy = 285, G = c.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#05040f'); G.addColorStop(1, '#0b0a24'); c.fillStyle = G; c.fillRect(0, 0, W, H);
    this.s += (.76 + r * .075 - this.s) * .01 * (spd ? 1 : 0); this.r += (5 + r * 4.3 - this.r) * .012 * (spd ? 1 : 0); this.ha += (((b && b.fin) || g.fin ? 0 : 1) - this.ha) * .03; const lit = g.lit || 0;
    c.save(); c.translate(W / 2, cy); c.rotate(-.35); c.scale(this.s, this.s * .82); c.rotate(T * .0007); c.globalAlpha = Math.min(1, .5 + lit * .5); c.drawImage(galaxy(), -450, -450); c.restore();
    for (const s of this.st) { s.y += s.z * s.z * 1.5 * spd; if (s.y > H) { s.y = 0; s.x = rnd(0, W); } c.fillStyle = `rgba(255,255,255,${s.z * .55 * (.6 + .4 * Math.sin(T * .06 + s.x))})`; c.fillRect(s.x, s.y, s.z * 2, s.z * 2); }
    // 중심으로 빨려 들어가는 별빛
    c.lineCap = 'round'; for (const o of this.in) { const sp = o.v * (1 + 260 / (o.d + 60)) * (.6 + r * .11) * (g.fin ? 0 : 1); o.d -= sp * (spd ? 1 : 0); o.a += .003 + 1.1 / (o.d + 60) * (spd ? 1 : 0); if (o.d < this.r + 6) this.nw(o); const L = 8 + sp * 7, x = W / 2 + Math.cos(o.a) * o.d, y = cy + Math.sin(o.a) * o.d * .92; c.strokeStyle = hexA(o.c, clamp((o.d - this.r) / 160, 0, .5) * (1 - lit)); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(o.a) * L, y + Math.sin(o.a) * L * .92); c.stroke(); }
    if (this.ha > .02) drawHole(c, W / 2, cy, this.r, T, this.ha * .9);
    c.fillStyle = `rgba(4,3,14,${.2 * (1 - lit)})`; c.fillRect(0, 0, W, H);
  }
}

/* ---------- 보스 그림 ---------- */
let shade = null;
// 만유의 유일룡이 어둠에 물든 그림자: 원래 그림을 어둡게 물들이고 붉은 테두리를 둘러요
function shadeCv() {
  if (shade) return shade; const im = sprite(ME); if (!im.complete || !im.naturalWidth) return null; const w = im.naturalWidth, h = im.naturalHeight;
  const [a, c] = mk(w, h); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#7460ac'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(im, 0, 0);
  const [b, d] = mk(w, h); d.drawImage(im, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#ff3a5a'; d.fillRect(0, 0, w, h);
  const tint = col => { const [q, z] = mk(w, h); z.drawImage(b, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = col; z.fillRect(0, 0, w, h); return q; }; return shade = { a, b, k: tint('#06030e'), v: tint('#a05aff') };
}
function drawShade(c, x, y, w, ms, rot, al = 1, hot = 0) {
  const S = shadeCv(), m = META[ME]; if (!S) return; const f = Math.floor(ms / m.dur) % m.n, h = w * m.fh / m.fw, sx = (f % m.cols) * m.fw, sy = Math.floor(f / m.cols) * m.fh, put = (cv, ox, oy) => c.drawImage(cv, sx, sy, m.fw, m.fh, -w / 2 + ox, -h / 2 + oy, w, h);
  c.save(); c.translate(x, y); c.rotate(PI + rot); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; glow(c, 0, 0, w * .62, '#6a2ad0', .42); glow(c, 0, 0, w * .34, '#ff2a4a', .22); c.globalAlpha = al * (.75 + hot * .25);
  for (const [ox, oy] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) put(S.b, ox, oy); c.globalCompositeOperation = 'source-over'; c.globalAlpha = al; put(S.a, 0, 0); if (hot) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * hot * .5; put(S.b, 0, 0); }
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; for (const k of [-1, 1]) { glow(c, k * w * .016, -h * .395, w * .045, '#ff2a2a', 1); glow(c, k * w * .016, -h * .395, w * .014, '#ffffff', 1); } c.restore();
}
// 머리에 새겨지는 균열 (체력이 줄수록 밝아져요)
let crk = null;
function crackCv() {
  if (crk || !headImg.complete || !headImg.naturalWidth) return crk; const [cv, c] = mk(HEAD.w, HEAD.h), rg = mulberry(77), R = (a, b) => a + (b - a) * rg(); c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 24; i++) { let x = R(90, 720), y = R(60, 370), a = R(0, TAU); const q = [[x, y]]; for (let j = 0; j < 8; j++) { a += R(-1, 1); const L = R(10, 30); x += Math.cos(a) * L; y += Math.sin(a) * L * .8; q.push([x, y]); } for (const [w, col] of [[13, 'rgba(255,70,20,.3)'], [5, '#ff6a1e'], [2, '#fff0b8']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const p of q) c.lineTo(p[0], p[1]); c.stroke(); } }
  c.globalCompositeOperation = 'destination-in'; c.drawImage(headImg, 0, 0); return crk = cv;
}

const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const perp = (px, py, x, y, a) => Math.abs((px - x) * Math.sin(a) - (py - y) * Math.cos(a));
const ORDER = { 1: ['flame', 'tail', 'dive', 'burst', 'tail', 'flame', 'dive'], 2: ['orbit', 'arms', 'debris', 'inhale', 'arms', 'orbit', 'debris'], 3: ['lasers', 'claw', 'rain', 'spiral', 'lasers', 'roar', 'claw'] };
const DUR = { flame: 240, tail: 205, dive: 250, burst: 210, orbit: 260, arms: 320, debris: 260, inhale: 240, lasers: 250, claw: 270, rain: 260, spiral: 230, roar: 220 };

export const FINAL = {
  finInit() {
    this.gray = 0; this.lit = 0; this.hole = null; this.fin = null; this.brT = 200; this.brN = 0; this.bhx = null; this.wlT = 0; this.bhT = 0; this.bhN = 0; this.bg = new Galaxy(this); for (const i of [ME, ...CREW]) sprite(i); if (!headImg.src) headImg.src = 'assets/ui/apoc.webp';
  },
  // 라운드마다 지난 스테이지의 몬스터와 장치가 돌아와요
  finRound(r) {
    this.si = RS[r]; this.au = false; this.col = 0; this.E = []; this.brT = 220; this.brN = 0; this.megaSeen = 0; this.lzT = 240;
    this.quota = RQ[r]; this.gimT = 200; this.emT = 9e9; this.stT = 9e9; this.wlT = 110; this.bhN = RH[r]; this.bhT = 330;
    if (r === 4 || r === 8) this.later(260, () => { if (this.round === r && this.state === 'wave') this.megaWarn(); }); // 거대한 검은 행성
    return RN[r];
  },
  finBar(r) { return { t: `12-${r}`, s: RN[r], l: 120 }; },
  // 좁은 레이저 하나 (경고 0.8초)
  qlz(x, w = 100, dl = 0, act = 15) { const b = this.boss; this.later(1 + dl, () => { if (!this.alive || this.state !== 'wave' || this.boss !== b || this.fin) return; this.hz.push({ k: 'mlz', qk: 1, x: clamp(x, w / 2, W - w / 2), w, t: 0, warn: 48, act }); SFX.tone(980, .05, 'square', .025, 980); }); },
  finTick() {
    const P = this.pl, b = this.boss, r = this.round, tg = this.fin && this.fin.st === 'after' ? 0 : b && b.fin ? [0, .4, .5, 1][b.phase] * (b.phase === 3 ? clamp((b.head || 0) + .001, 0, 1) : 1) : [0, 0, .04, .08, .12, .3, .16, .2, .26, .32, .4][r] || 0;
    this.gray += clamp(tg - this.gray, -.03, .012);
    if (this.state === 'wave' && !b && this.kills < this.quota) {
      if (r <= 3 && --this.wlT <= 0) { this.wlT = r === 3 ? 430 : 340; this.addBar(2.1 + r * .12, 158 - r * 4, 0); } // 우주 잔해 벽은 3라운드까지만
      if (this.bhN > 0 && --this.bhT <= 0) { if (this.E.some(q => !q.dead && (q.big || q.type === 'bh')) || this.hz.some(z => z.big)) this.bhT = 60; else { this.bhN--; this.bhT = 620; this.addHole(); } }
    }
    if (r === 9 && this.state === 'wave' && !b && this.kills < this.quota && --this.brT <= 0) { // 마지막 일식: 레이저 난사
      const n = this.brN++ % 3; this.brT = 460; SFX.tone(880, .16, 'square', .04, 880);
      if (n === 0) for (let i = 0; i < 6; i++) this.later(i * 28, () => this.alive && this.qlz(this.pl.x, 92, 0, 11));
      else if (n === 1) { const s = Math.random() < .5; for (let i = 0; i < 5; i++) this.qlz(s ? 54 + i * 108 : W - 54 - i * 108, 108, i * 24); }
      else for (let q = 0; q < 3; q++) for (const x of q % 2 ? [162, 378] : [54, 270, 486]) this.qlz(x, 92, q * 34);
    }
    const h = this.hole; if (h) { h.t++; h.r += (h.tr - h.r) * .05;
      if (this.alive && h.on) { const dx = h.x - P.x, dy = h.y - P.y, d = Math.hypot(dx, dy) || 1; // 드래곤은 끌려가지 않고, 블랙홀에 직접 닿을 때만 다쳐요
        if (d < h.r + 12 && !(P.inv > 0)) { this.hurtMe(); P.x -= dx / d * 70; P.y -= dy / d * 70; } }
      if (this.T % 2 === 0) { const a = rnd(0, TAU), q = h.r * rnd(3.2, 5.5); this.fx.p.push({ k: 0, x: h.x + Math.cos(a) * q, y: h.y + Math.sin(a) * q, vx: -Math.cos(a) * q * .055 - Math.sin(a) * 2.4, vy: -Math.sin(a) * q * .055 + Math.cos(a) * 2.4, c: Math.random() < .5 ? '#ffb35a' : '#b48aff', l: 26, ml: 26, r: 2.6 }); } }
    if (this.fin) this.finAct();
  },
  // 블랙홀에 휘는 탄
  grav(b, f) { const h = this.hole; if (!h) return; const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < h.r + 4) { b.dead = 1; return; } const g = clamp(13 / d, .02, .13) * b.gv * f; b.vx += dx / d * g; b.vy += dy / d * g; const s = Math.hypot(b.vx, b.vy); if (s > 6.4) { b.vx *= 6.4 / s; b.vy *= 6.4 / s; } if (b.lf-- <= 0) b.dead = 1; },

  // 12스테이지에서는 벽을 따로 다뤄요. 처리했으면 true
  finGim() {
    if (this.round === 7 && !this.boss && this.kills < this.quota) { this.gimT = 620; if (!this.E.some(q => q.type === 'bh' && !q.dead)) this.hz.push({ k: 'em', m: 'helix', x: W / 2, y: 190, t: 0, warn: 70, life: 330, n: 0 }); else this.gimT = 120; return true; } // 7라운드: 이중 나선 탄막
    if (this.si === 7 || this.si === 9 || this.si === 11) { this.gimT = 60; return true; } if (this.si !== 10) return false; const P = this.pl;
    if (!this.E.some(e => e.big)) this.hz.push({ k: 'rw', x: Math.random() < .5 ? clamp(P.x, 40, W - 40) : rnd(40, W - 40), t: 0, warn: 48, r: rnd(24, 42) }); this.gimT = 230; return true;
  },

  /* ---- 별을 삼키는 블랙홀: 주변의 몬스터·오브·탄을 삼키며 커지고, 다 자라면 폭발해요 ---- */
  addHole() {
    const B = this.bf, n = 1 + B.multi, dps = this.gun.dmg * (1 + .12 * B.atk) * (n > 1 ? .8 * n : 1) * 60 / this.gap, x = rnd(120, W - 120);
    const e = this.addE('bh', x, rnd(235, 330), { hp: dps * 4.2, life: 0, max: 660, eat: 0, r: 8 }); e.x0 = x; SFX.tone(70, 1.4, 'sine', .1, 220); this.shake = 10; this.fx.ring(e.x, e.y, '#b48aff', 200, 34, 9);
    if (!this.bhSay) { this.bhSay = 1; this.banner = { t: '', s: '블랙홀이 별을 삼켜요! 빨리 부수세요', l: 120 }; } return e;
  },
  upHole(e, f) {
    e.t += f; e.life += f * (1 + e.eat * .015); const k = clamp(e.life / e.max, 0, 1), R = 24 + k * 46 + Math.min(14, e.eat * 1.2), P = this.pl; e.r += (R - e.r) * .06; e.x = e.x0 + Math.sin(e.t * .012) * 46;
    const reach = 150 + k * 190, suck = (o, s) => { const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy) || 1; if (d > reach) return false; const v = s * (1.3 - d / reach) * f; o.x += dx / d * v - dy / d * v * .45; o.y += dy / d * v + dx / d * v * .45; if (o.x0 !== undefined && o.x0 !== null) o.x0 += dx / d * v; return d < e.r + 6; };
    const gulp = o => { e.eat++; e.hp = Math.min(e.mhp, e.hp + e.mhp * .03); this.fx.part(e.x + rnd(-e.r, e.r), e.y + rnd(-e.r, e.r), '#ffb35a', 6, 3, 20, 3); this.fx.glow(e.x, e.y, '#b48aff', e.r * 2.4, 9); if (this.T % 3 === 0) SFX.tone(150, .14, 'sine', .05, 70); };
    for (const q of this.E) if (q !== e && !q.dead && !q.boss && !q.big && q.y > 0 && suck(q, 3.1)) { q.dead = 1; this.kills++; gulp(q); }
    for (const q of this.items) if (!q.dead && d2(q, P) > 130 * 130 && suck(q, 2.6)) { q.dead = 1; gulp(q); }
    for (const q of this.eb) if (!q.dead && suck(q, 2.2)) q.dead = 1;
    if (this.T % 2 === 0) { const a = rnd(0, TAU), q = e.r * rnd(2.4, 4.6); this.fx.p.push({ k: 0, x: e.x + Math.cos(a) * q, y: e.y + Math.sin(a) * q, vx: -Math.cos(a) * q * .06 - Math.sin(a) * 2, vy: -Math.sin(a) * q * .06 + Math.cos(a) * 2, c: Math.random() < .5 ? '#ffb35a' : '#b48aff', l: 24, ml: 24, r: 2.4 }); }
    if (k > .62 && Math.floor(e.t) % (k > .85 ? 16 : 30) === 0) SFX.tone(k > .85 ? 880 : 620, .1, 'square', .035, 520);
    if (k >= 1) { e.dead = 1; this.shake = 30; this.flash = 16; SFX.boom(true); SFX.tone(90, 1.2, 'sawtooth', .09, 35); this.fx.part(e.x, e.y, '#ffb35a', 70, 13, 50, 6); this.eb = []; for (const q of this.items) q.dead = 1; this.bhx = { x: e.x, y: e.y, t: 0 };
      this.later(14, () => { if (!this.alive) return; this.shake = 30; P.inv = 0; P.hp = Math.max(1, P.hp - 1); this.hurtMe(); this.pop = { t: '블랙홀이 폭발했어요!', c: '#ff8a5a', l: 80 }; }); } // 충격파가 맵 전체를 덮어서 어디에 있어도 맞아요
  },
  holeBreak(e) { this.shake = Math.max(this.shake, 16); this.flash = Math.max(this.flash, 8); SFX.boom(true); SFX.tone(660, .5, 'triangle', .06, 1320); for (const c of ['#ffe27a', '#b48aff']) this.fx.ring(e.x, e.y, c, rnd(200, 320), 32, 11); this.fx.part(e.x, e.y, '#ffd9a0', 46, 9, 44, 5); this.drop(e.x, clamp(e.y, 60, H - 120), 'orb'); for (let i = 0; i < 6; i++) this.drop(e.x + rnd(-60, 60), e.y + rnd(-50, 50), 'gem'); this.pop = { t: '블랙홀 파괴!', c: '#ffe27a', l: 70 };
    const es = this.es, o = rnd(0, TAU); for (const [n, v, r, h] of [[14, .62, 10, 0], [14, .9, 7, .5]]) for (let i = 0; i < n; i++) this.eshot(e.x, e.y, o + (i + h) / n * TAU + rnd(-.05, .05), es * v * rnd(.94, 1.06), { k: 'spot', r: r * rnd(.9, 1.15) }); }, // 갇혀 있던 흑점이 사방으로 날아가요 (맞으면 다쳐요)
  drawSpot(c, b) { const r = b.r; c.save(); c.translate(b.x, b.y); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const a = Math.atan2(b.vy, b.vx); for (let i = 1; i < 4; i++) { c.fillStyle = `rgba(150,80,255,${.26 - i * .06})`; c.beginPath(); c.arc(-Math.cos(a) * i * r * .9, -Math.sin(a) * i * r * .9, r * (1.15 - i * .2), 0, TAU); c.fill(); } glow(c, 0, 0, r * 2.4, '#a05aff', .75); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#030107'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#ffd9a0'; c.lineWidth = 1.8; c.stroke(); c.strokeStyle = 'rgba(190,130,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r + 2.4, 0, TAU); c.stroke(); c.restore(); },
  drawBh(c, e) {
    const k = clamp(e.life / e.max, 0, 1), a = Math.min(1, e.t / 30), bl = Math.floor(e.t / (k > .85 ? 5 : 10)) % 2, R = e.r * 2.05; drawHole(c, e.x, e.y, e.r * (e.fl > 0 && this.T % 6 < 3 ? 1.06 : 1), this.T, a);
    c.save(); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(8,4,24,.75)'; c.beginPath(); c.arc(e.x, e.y, R, 0, TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = k > .62 ? (bl ? '#ff4a4a' : '#ffb35a') : '#b48aff'; c.beginPath(); c.arc(e.x, e.y, R, -PI / 2, -PI / 2 + TAU * k); c.stroke(); // 다 차면 폭발
    const w = 76; c.fillStyle = '#000b'; c.fillRect(e.x - w / 2 - 1, e.y + R + 9, w + 2, 8); c.fillStyle = '#ff6f9a'; c.fillRect(e.x - w / 2, e.y + R + 10, w * clamp(e.hp / e.mhp, 0, 1), 6); if (k > .62) this.sign(c, e.x, e.y - R - 24, 15, bl); c.restore();
  },

  /* ---- 5라운드 중간 보스: 종말룡의 그림자 ---- */
  addShadow() { const hp = this.st.mhp, e = this.addE('grunt', W / 2, 60, { type: 'boss', boss: 1, fin: false, draw: 'shadow', pats: [], hp, r: 62, sc: 2500 * this.S, g: 30 }); Object.assign(e, { mhp: hp, k: 0, pi: 0, pat: null, gapT: 90, al: 0, alT: 1, rot: 0, tr: 80, tw: 0, twT: 0, trail: [] }); this.boss = e; this.banner = { t: '중간 보스!', s: this.st.mid, l: 150 }; SFX.tone(80, 1.2, 'sawtooth', .08, 50); this.shake = 14; },
  upShadow(e, f) {
    const P = this.pl, es = this.es, a = Math.atan2(P.y - e.y, P.x - e.x), hot = e.hp < e.mhp * .5; e.al += clamp(e.alT - e.al, -.07, .05); e.tw += (e.twT - e.tw) * .06; if (this.T % 3 === 0) { e.trail.unshift({ x: e.x, y: e.y }); if (e.trail.length > 5) e.trail.pop(); }
    if (hot && !e.rage) { e.rage = 1; this.shake = 12; this.banner = { t: '', s: '그림자가 짙어져요!', l: 90 }; SFX.tone(110, .7, 'sawtooth', .06, 55); }
    if (e.tr > 0) { e.tr -= f; e.y += (205 - e.y) * .04; return; } if (!e.pat) { if ((e.gapT -= f) > 0) { this.sway(e, f); return; } const o = ['warp', 'claws', 'twin', 'spears']; e.pat = o[e.pi++ % 4]; e.k = 0; e.s = Math.random() < .5 ? 1 : -1; }
    const k = e.k += f, on = (a, st, n) => { const q = k - a; return q >= 0 && q % st < f && q / st < n; };
    if (e.pat === 'warp') { // 사라졌다가 다른 곳에서 나타나 탄을 흩뿌려요
      const q = (k - 1) % 80; if (q < f) e.alT = 0; if (q >= 24 && q < 24 + f) { let x; do x = rnd(90, W - 90); while (Math.abs(x - e.x) < 130); this.fx.part(e.x, e.y, '#6a3ad0', 20, 5, 30, 5); e.x = x; e.y = rnd(180, 300); e.trail = []; e.alT = 1; this.fx.ring(e.x, e.y, '#b48aff', 130, 26, 7); SFX.tone(500, .25, 'sine', .05, 160); }
      if (q >= 48 && q < 48 + f) { const n = hot ? 18 : 14, o = rnd(0, TAU); for (let i = 0; i < n; i++) this.eshot(e.x, e.y, o + i / n * TAU, es * .72, { r: 7, c: '#b46bff' }); for (const o of [-.17, 0, .17]) this.eshot(e.x, e.y + 50, a + o, es * 1.08, { r: 6 }); }
    } else { this.sway(e, f);
      if (e.pat === 'claws' && on(6, hot ? 56 : 68, 3)) { const s = Math.floor(k / 60) % 2 ? -e.s : e.s; this.hz.push({ k: 'claw', x: P.x, y: P.y, a: PI / 2 + s * rnd(.35, .75), t: 0, warn: 52, act: 12, sd: s }); SFX.tone(700, .2, 'sawtooth', .03, 300); }
      if (e.pat === 'twin') { e.twT = k < 220 ? 1 : 0; if (on(40, hot ? 40 : 50, 4)) { const L = Math.floor(k / 45) % 2, x = L ? W - e.x : e.x, q = Math.atan2(P.y - e.y - 50, P.x - x); for (let i = -2; i <= 2; i++) this.eshot(x, e.y + 50, q + i * .21, es * .9, { r: 6, c: L ? '#b46bff' : RED }); } }
      if (e.pat === 'spears' && on(4, hot ? 38 : 46, 5)) { this.hz.push({ k: 'col', x: clamp(P.x + rnd(-24, 24), 30, W - 30), t: 0, warn: 46, act: 24, w: 46, c: '#b46bff', lz: 1 }); let x; do x = rnd(30, W - 30); while (Math.abs(x - P.x) < 110); this.hz.push({ k: 'col', x, t: 0, warn: 46, act: 24, w: 46, c: '#b46bff', lz: 1 }); SFX.tone(1200, .2, 'square', .025, 600); }
    }
    if (k >= { warp: 245, claws: 220, twin: 250, spears: 270 }[e.pat]) { e.pat = null; e.gapT = 34; e.alT = 1; e.twT = 0; }
  },
  drawShadow(c, e) {
    const S = shadeCv(), m = META[ME]; if (!S) return; const w = 285, h = w * m.fh / m.fw, f = Math.floor(this.ms / m.dur) % m.n, sx = (f % m.cols) * m.fw, sy = Math.floor(f / m.cols) * m.fh, fl = e.fl > 0 && this.T % 6 < 3;
    const one = (x, y, al, eye) => { if (al < .02) return; c.save(); c.translate(x, y); c.rotate(PI + e.rot * .8); const put = (cv, ox, oy) => c.drawImage(cv, sx, sy, m.fw, m.fh, -w / 2 + ox, -h / 2 + oy, w, h); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; if (eye) { glow(c, 0, 0, w * .6, '#5a2ad0', .4); const j = 2.4 + Math.sin(this.T * .13) * 1.2; c.globalAlpha = al * (fl ? 1 : .7); for (const [ox, oy] of [[j, 0], [-j, 0], [0, j], [0, -j]]) put(S.v, ox, oy); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = al * (eye ? .97 : .35); put(eye ? S.k : S.v, 0, 0);
      if (eye) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; for (const q of [-1, 1]) { glow(c, q * w * .02, -h * .39, w * .05, '#c07aff', 1); glow(c, q * w * .02, -h * .39, w * .016, '#ffffff', 1); } } c.restore(); };
    e.trail.forEach((p, i) => { if (i > 1) one(p.x, p.y - i * 3, e.al * (.34 - i * .06), 0); }); if (e.tw > .02) one(e.x + (W - 2 * e.x) * e.tw, e.y, e.al * e.tw * .8, 1); one(e.x, e.y, e.al, 1);
    if (!this.paused && this.T % 2 === 0 && e.al > .3) this.fx.p.push({ k: 0, x: e.x + rnd(-100, 100), y: e.y + rnd(-50, 50), vx: rnd(-.5, .5), vy: rnd(-2.2, -.8), c: '#5a2ad0', l: 34, ml: 34, r: rnd(3, 8) });
  },

  /* ---- 종말룡 아포칼리온 ---- */
  addApoc() {
    const hp = this.st.bhp, e = this.addE('grunt', W / 2, 285, { type: 'boss', boss: 1, fin: true, draw: 'apoc', pats: [], hp, r: 74, sc: 8000 * this.S, g: 30 });
    Object.assign(e, { mhp: hp, phase: 1, tr: 170, born: 0, k: 0, pi: 0, pat: null, gapT: 0, sumT: 420, rot: 0, dirF: 1, head: 0 }); this.boss = e; this.banner = { t: '최종 보스!', s: this.st.boss, l: 170 }; SFX.tone(60, 1.8, 'sawtooth', .09, 38); this.shake = 20;
  },
  // 무적 구간과 단계 전환. true 를 돌려주면 피해를 받지 않아요
  finGuard(e, d) {
    if (this.fin || e.tr > 0) return true; const lim = [0, .66, .33, 0][e.phase] * e.mhp; if (e.hp - d > lim) return false;
    if (e.phase < 3) { e.hp = lim; this.nextPhase(e); } else { e.hp = Math.max(1, e.mhp * .002); this.finGather(e); } return true;
  },
  wipe(col = '#fff') { for (const b of this.eb) this.fx.part(b.x, b.y, col, 1, 2, 18, 2.5); this.eb = []; this.hz = []; },
  nextPhase(e) {
    e.phase++; e.pat = null; e.k = 0; e.pi = 0; e.gapT = 30; e.hide = 0; e.dash = null; this.wipe(); this.shake = 22; this.flash = 8; SFX.boom(true); SFX.tone(70, 1.6, 'sawtooth', .08, 40);
    if (e.phase === 2) { e.tr = 150; this.hole = { x: W / 2, y: 470, r: 0, tr: 46, t: 0, on: 0 }; this.banner = { t: '', s: '아포칼리온이 블랙홀을 열었어요!', l: 130 }; }
    else { e.tr = 290; e.x0 = e.x; e.y0 = e.y; if (this.hole) { this.hole.on = 0; this.hole.tr = 74; } this.banner = { t: '', s: '별빛이 모두 사라져요…', l: 130 }; }
  },
  upApoc(e, f) {
    const P = this.pl; if (this.fin) return; e.rot += ((e.rotT || 0) - e.rot) * .12;
    if (e.tr > 0) { e.tr -= f;
      if (e.phase === 1) { e.born = Math.min(1, e.born + .009); e.y += (205 - e.y) * .02; }
      else if (e.phase === 2) { e.x += (W / 2 - e.x) * .05; e.y += (178 - e.y) * .05; if (e.tr <= 0 && this.hole) this.hole.on = 1; }
      else if (e.tr > 170) { const k = clamp((290 - e.tr) / 110, 0, 1), h = this.hole || { x: W / 2, y: 470 }; e.suck = k * k; e.x = e.x0 + (h.x - e.x0) * e.suck; e.y = e.y0 + (h.y - e.y0) * e.suck; e.rotT = k * 5; }
      else { if (this.hole) { this.hole = null; this.flash = 16; this.shake = 26; SFX.boom(true); for (const c of ['#ffffff', '#ffb35a', '#b48aff']) this.fx.ring(W / 2, 470, c, rnd(260, 420), 40, 10); this.fx.part(W / 2, 470, '#ffd9a0', 60, 11, 50, 5); }
        if (!e.wide) { e.wide = 1; e.x = W / 2; e.y = -10; e.r = 270; SFX.tone(50, 2, 'sawtooth', .1, 34); } e.head = Math.min(1, (e.head || 0) + .0085); if (e.tr < 90 && e.tr > 88) { this.shake = 24; this.banner = { t: '', s: '종말이 눈을 떴어요', l: 100 }; } }
      return; }
    const lo = [0, .66, .33, 0][e.phase], up = [0, 1, .66, .33][e.phase], pg = clamp((up - e.hp / e.mhp) / (up - lo), 0, 1), es = this.es * .97; e.pg = pg;
    // 강화 오브를 품은 그림자들
    if ((e.sumT -= f) <= 0) { e.sumT = this.full ? 1100 : 430; const n = this.full ? 1 : 3; for (let i = 0; i < n; i++) this.addE(['grunt', 'diver', 'shooter'][Math.random() * 3 | 0], 70 + (i + rnd(.1, .9)) * (W - 140) / n, -30, { quiet: e.phase > 1 ? 1 : 0 }); }
    if (!e.pat) { if ((e.gapT -= f) > 0) { if (e.phase === 1) this.sway(e, f); return; } const o = ORDER[e.phase]; e.pat = o[e.pi++ % o.length]; e.k = 0; e.s = Math.random() < .5 ? 1 : -1; }
    const k = e.k += f, on = (a, st, n) => { const q = k - a; return q >= 0 && q % st < f && q / st < n; }, a = Math.atan2(P.y - e.y, P.x - e.x); this[`p_${e.pat}`](e, k, on, a, es, pg, f);
    if (e.phase === 3 && (e.amb = (e.amb || 0) + f) >= 72 - pg * 24) { e.amb = 0; const m = this.mouth(e), q = Math.atan2(P.y - m.y, P.x - m.x); for (const o of [-.13, .13]) this.eshot(m.x, m.y, q + o, es * .95, { r: 6, c: '#ffb35a' }); } // 종말: 쉬지 않고 불씨를 뱉어요
    if (k >= DUR[e.pat]) { e.pat = null; e.gapT = 26 - pg * 12; e.rotT = 0; if (e.phase === 3 && Math.random() < .45) { e.dirT = -e.dirF; e.gapT = 80; } }
  },
  sway(e, f) { const x = W / 2 + Math.sin(e.t * .013) * 128, y = 205 + Math.sin(e.t * .021) * 14, ox = e.x; e.x += (x - e.x) * .06 * f; e.y += (y - e.y) * .06 * f; e.rotT = clamp((ox - e.x) * .05, -.28, .28); },
  mouth(e) { const s = HEAD.s; return e.wide ? { x: e.dirF > 0 ? HEAD.mx * s - 6 : W + 6 - HEAD.mx * s, y: HEAD.my * s + 14 } : { x: e.x, y: e.y + 72 }; },
  // 1단계 그림자
  p_flame(e, k, on, a, es, pg, f) { const tx = W / 2 + Math.sin(k * .031 * e.s) * 185, ox = e.x; e.x += (tx - e.x) * .08 * f; e.y += (196 - e.y) * .06 * f; e.rotT = clamp((ox - e.x) * .05, -.25, .25);
    if (k > 24 && k < 222 && Math.floor(k) % (pg > .5 ? 4 : 5) === 0) { const w = PI / 2 + Math.sin(k * .085) * .52; this.eshot(e.x, e.y + 74, w + rnd(-.09, .09), es * rnd(.92, 1.14), { r: 7, c: '#ff6a2a' }); this.fx.part(e.x + rnd(-8, 8), e.y + 78, '#ff8a3a', 2, 4, 18, 5); if (Math.floor(k) % 20 === 0) SFX.noise(.16, .03, 700); }
    if (on(60, 62, 3)) for (const o of [-.2, 0, .2]) this.eshot(e.x, e.y + 60, a + o, es * 1.15, { r: 6 }); },
  p_tail(e, k, on, a, es, pg, f) { this.sway(e, f); const s = e.s; if (k === f || on(2, 9999, 1)) e.s0 = this.pl.x < W / 2 ? 0 : 1; const hit = q => { this.hz.push({ k: 'tail', side: q, t: 0, warn: 39, act: 12 }); SFX.tone(260, .4, 'sawtooth', .05, 620); };
    if (on(4, 9999, 1)) hit(e.s0); if (on(66, 9999, 1)) hit(1 - e.s0); if (on(128, 9999, 1)) hit(this.pl.x < W / 2 ? 0 : 1); if (on(40, 44, 4)) this.eshot(e.x, e.y + 60, a, es, { r: 7 }); },
  p_dive(e, k, on, a, es, pg, f) { // 화면을 가로지르는 돌진 두 번
    if (e.dash) { const d = e.dash; d.t += f; const q = clamp((d.t - d.warn) / 26, 0, 1); if (d.t < d.warn) { e.x = d.x0; e.y = d.y0; } else { const ox = e.x, oy = e.y; e.x = d.x0 + (d.x1 - d.x0) * q; e.y = d.y0 + (d.y1 - d.y0) * q; e.rot = e.rotT = Math.atan2(d.y1 - d.y0, d.x1 - d.x0) - PI / 2; this.shake = Math.max(this.shake, 7);
        this.fx.glow((ox + e.x) / 2, (oy + e.y) / 2, '#8a3aff', 110, 14); if (Math.floor(d.t) % 3 === 0 && e.y > 60 && e.y < H) for (const s of [-1, 1]) this.eshot(e.x, e.y, Math.atan2(d.y1 - d.y0, d.x1 - d.x0) + s * PI / 2, .6, { r: 6, ac: .035, mx: es * .72 });
        if (q >= 1) { e.dash = null; e.x = W / 2; e.y = -230; e.rot = e.rotT = 0; } } return; }
    if (k < 44) { e.y -= (4 + k * .22) * f; return; }
    const go = i => { const P = this.pl, s = i ? -e.s : e.s, x0 = W / 2 + s * rnd(170, 250), y0 = -190, an = Math.atan2(P.y - y0, P.x - x0), L = 1330; e.dash = { t: 0, warn: 54 - pg * 6, x0, y0, x1: x0 + Math.cos(an) * L, y1: y0 + Math.sin(an) * L }; this.hz.push({ k: 'lane', x: x0, y: y0, a: an, t: 0, warn: e.dash.warn }); SFX.tone(320, .5, 'sawtooth', .05, 980); };
    if (on(46, 9999, 1)) go(0); else if (on(136, 9999, 1)) go(1); else if (k > 160) e.y += (205 - e.y) * .06 * f; },
  p_burst(e, k, on, a, es, pg, f) { this.sway(e, f); if (on(10, 50, 4)) { const n = 18 + (pg * 5 | 0), o = rnd(0, TAU), v = Math.random() < .5 ? .008 : -.008; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, o + i / n * TAU, es * .78, { r: 7, av: v }); this.fx.ring(e.x, e.y, '#b48aff', 150, 24, 7); SFX.tone(210, .3, 'triangle', .05, 420); } if (on(34, 50, 3)) for (const o of [-.14, .14]) this.eshot(e.x, e.y + 60, a + o, es * 1.2, { r: 6 }); },
  // 2단계 블랙홀
  hover(e, f) { const x = W / 2 + Math.sin(e.t * .012) * 135; e.x += (x - e.x) * .05 * f; e.y += (176 + Math.sin(e.t * .02) * 10 - e.y) * .06 * f; },
  p_orbit(e, k, on, a, es, pg, f) { this.hover(e, f); if (on(8, 46 - pg * 6 | 0, 5)) { if (k < 12) e.oa = rnd(0, TAU); e.oa += .75 * e.s; for (let i = 0; i < 3; i++) for (const q of [-.15, 0, .15]) this.eshot(e.x, e.y, e.oa + i * TAU / 3 + q, es * .62, { r: 7, c: '#c48aff', gv: 1, lf: 205 }); SFX.tone(300, .2, 'triangle', .04, 180); } if (on(30, 60, 4)) this.eshot(e.x, e.y + 60, a, es * 1.1, { r: 6 }); },
  p_debris(e, k, on, a, es, pg, f) { this.hover(e, f); if (on(6, 23 - pg * 4 | 0, 10)) { const h = this.hole, P = this.pl; let s, x, y, q = 0; do { s = Math.random(); x = s < .36 ? -14 : s < .72 ? W + 14 : rnd(30, W - 30); y = s < .72 ? rnd(260, 860) : H - 52; } while (++q < 14 && Math.floor(k / 20) % 4 && perp(P.x, P.y, x, y, Math.atan2(h.y - y, h.x - x)) < 82); this.hz.push({ k: 'dw', x, y: s < .72 ? y : H + 14, a: Math.atan2(h.y - y, h.x - x), t: 0, warn: 42, sp: es * .62 }); } if (on(50, 66, 3)) for (const o of [-.16, .16]) this.eshot(e.x, e.y + 60, a + o, es, { r: 6 }); },
  p_arms(e, k, on, a, es, pg, f) { this.hover(e, f); const h = this.hole, P = this.pl; if (on(2, 9999, 1)) { const pa = Math.atan2(P.y - h.y, P.x - h.x); this.hz.push({ k: 'arm', x: h.x, y: h.y, a: pa - e.s * (PI / 3), n: 3, w: e.s * (.0042 + pg * .0008), t: 0, warn: 60, act: 210 }); SFX.tone(180, .9, 'sawtooth', .05, 520); } if (on(90, 74, 3)) this.eshot(e.x, e.y + 60, a, es * .9, { r: 7 }); },
  p_inhale(e, k, on, a, es, pg, f) { this.hover(e, f); const h = this.hole, P = this.pl; if (on(1, 9999, 1)) { h.tr = 60; e.ga = null; SFX.tone(90, 1.6, 'sine', .09, 300); } if (k > 1 && k < 100 && this.T % 2 === 0) { const s = rnd(0, TAU); this.fx.p.push({ k: 0, x: h.x + Math.cos(s) * 420, y: h.y + Math.sin(s) * 420, vx: -Math.cos(s) * 17, vy: -Math.sin(s) * 17, c: '#ffd9a0', l: 30, ml: 30, r: 3 }); }
    if (on(100, 9999, 1)) { h.tr = 46; this.shake = 18; SFX.boom(true); this.fx.ring(h.x, h.y, '#ffb35a', 420, 36, 12); } if (on(100, 34, 3 + (pg > .5 ? 1 : 0))) { const n = 20, pa = e.ga = e.ga === null ? Math.atan2(P.y - h.y, P.x - h.x) + rnd(-.3, .3) : clamp(e.ga + rnd(-.34, .34), .5, PI - .5); // 틈은 조금씩만 옮겨 가요
      for (let i = 0; i < n; i++) { const q = i / n * TAU, d = Math.abs(Math.atan2(Math.sin(q - pa), Math.cos(q - pa))); if (d > .36) this.eshot(h.x, h.y, q, es * .76, { r: 7, c: '#ffb35a' }); } } },
  // 3단계 종말
  p_lasers(e, k, on, a, es, pg) { const st = 32 - (pg * 8 | 0); if (on(6, st, Math.floor(170 / st))) { this.qlz(this.pl.x, 92, 0, 12); if (pg > .4 && Math.floor((k - 6) / st) % 2) this.qlz(this.pl.x + (this.pl.x < W / 2 ? 1 : -1) * 230, 80, 0, 12); } if (on(40, 70, 3)) { const m = this.mouth(e); this.eshot(m.x, m.y, Math.atan2(this.pl.y - m.y, this.pl.x - m.x), es * .9, { r: 7 }); } },
  p_rain(e, k, on, a, es, pg) { if (on(4, 52 - (pg * 8 | 0), 5)) { if (e.gx === undefined) e.gx = W / 2; e.gx = clamp(e.gx + rnd(-165, 165), 84, W - 84); for (let i = 0; i < 15; i++) { const x = 12 + i * 37; if (Math.abs(x - e.gx) > 64) this.eshot(x, 236 - Math.abs(i - 7) * 5, PI / 2, es * .74, { r: 7 }); } SFX.tone(420, .15, 'triangle', .035, 240); } if (on(70, 80, 2)) { const m = this.mouth(e); for (const o of [-.2, .2]) this.eshot(m.x, m.y, Math.atan2(this.pl.y - m.y, this.pl.x - m.x) + o, es * 1.05, { r: 6 }); } },
  p_spiral(e, k, on, a, es, pg) { const m = this.mouth(e); if (k > 8 && k < 215 && Math.floor(k) % 7 === 0) { const n = pg > .5 ? 4 : 3; for (let i = 0; i < n; i++) this.eshot(m.x, m.y, e.s * k * .043 + i * TAU / n, es * .74, { r: 6, c: i % 2 ? '#ff8a3a' : RED }); } },
  p_claw(e, k, on) { if (on(4, 62, 4)) { const P = this.pl, s = Math.floor((k - 4) / 62) % 2 ? -e.s : e.s; this.hz.push({ k: 'claw', x: P.x, y: P.y, a: PI / 2 + s * rnd(.35, .75), t: 0, warn: 50, act: 12, sd: s }); SFX.tone(700, .2, 'sawtooth', .03, 300); } },
  p_roar(e, k, on, a, es, pg) { const m = this.mouth(e), P = this.pl; if (on(20, 46 - (pg * 8 | 0), 4)) { this.shake = Math.max(this.shake, 12); SFX.tone(95, .7, 'sawtooth', .08, 50); this.fx.ring(m.x, m.y, '#ffffff', 520, 34, 9); const n = 30, pa = Math.atan2(P.y - m.y, P.x - m.x) + rnd(-.36, .36); for (let i = 0; i < n; i++) { const q = i / n * TAU, d = Math.abs(Math.atan2(Math.sin(q - pa), Math.cos(q - pa))); if (d > .2) this.eshot(m.x, m.y, q, es * .86, { r: 7 }); } } },

  // 12스테이지 전용 장치. 처리했으면 true
  finHz(z) {
    const P = this.pl, on = z.t > z.warn && z.t < z.warn + (z.act || 0), hurt = () => this.alive && this.hurtMe();
    switch (z.k) {
      case 'tail': if (z.t === z.warn) { SFX.boom(true); this.shake = Math.max(this.shake, 14); } if (on && (z.side ? P.x > W / 2 - 12 : P.x < W / 2 + 12)) hurt(); z.done = z.t >= z.warn + z.act + 12; return true;
      case 'lane': z.done = z.t >= z.warn + 18; return true;
      case 'dw': if (z.t >= z.warn) { z.done = 1; this.eshot(z.x, z.y, z.a, z.sp, { r: 12, k: 'rock', gv: 1.6, lf: 400 }); } return true;
      case 'arm': { if (z.t > z.warn) z.a += z.w; if (z.t === z.warn) { SFX.boom(true); this.shake = 10; } if (on && this.hole) for (let i = 0; i < z.n; i++) { const a = z.a + i * TAU / z.n, dx = P.x - z.x, dy = P.y - z.y; if (dx * Math.cos(a) + dy * Math.sin(a) > 0 && perp(P.x, P.y, z.x, z.y, a) < 15) hurt(); } z.done = z.t >= z.warn + z.act || !this.hole; return true; }
      case 'claw': if (z.t === z.warn) { SFX.noise(.25, .12, 2600); this.shake = Math.max(this.shake, 9); } if (on) for (const o of [-1, 0, 1]) if (perp(P.x, P.y, z.x + o * 104, z.y, z.a) < 20) hurt(); z.done = z.t >= z.warn + z.act + 14; return true;
    }
    return false;
  },
  finDrawHz(c, z, under) {
    const k = Math.min(1, z.t / z.warn), bl = Math.floor(z.t / 6) % 2, on = z.t >= z.warn, T = this.T;
    switch (z.k) {
      case 'tail': { if (under) return true; const x0 = z.side ? W / 2 - 12 : 0, w = W / 2 + 12; c.save();
        if (!on) { c.beginPath(); c.rect(x0, 0, w, H - 48); c.clip(); c.fillStyle = `rgba(255,40,60,${.1 + .16 * k * (bl ? 1 : .6)})`; c.fillRect(x0, 0, w, H); c.strokeStyle = `rgba(255,110,120,${.12 + .14 * k})`; c.lineWidth = 16; for (let i = -6; i < 24; i++) { const y = i * 60 + (z.t * 2) % 60; c.beginPath(); c.moveTo(x0, y + w); c.lineTo(x0 + w, y); c.stroke(); } c.restore(); c.save(); c.strokeStyle = bl ? '#ff4a5a' : '#ffb02a'; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(z.side ? x0 : w, 0); c.lineTo(z.side ? x0 : w, H); c.stroke(); this.sign(c, x0 + w / 2, 430, 30, bl); }
        else { const q = clamp((z.t - z.warn) / (z.act + 6), 0, 1), s = z.side ? 1 : -1, px = W / 2 + s * 30, py = -60, a = PI / 2 - s * (1.12 - q * 1.15); c.globalAlpha = 1 - Math.max(0, (z.t - z.warn - z.act) / 12); // 꼬리 휘두르기
          const seg = []; for (let i = 0; i <= 26; i++) { const u = i / 26, aa = a + s * Math.sin(u * 2.4) * .34 * (1 - q); seg.push([px + Math.cos(aa) * u * 1080, py + Math.sin(aa) * u * 1080, 46 * (1 - u * .82), aa]); }
          c.globalCompositeOperation = 'lighter'; for (let j = 1; j < 5; j++) { c.strokeStyle = `rgba(255,70,90,${.13 / j})`; c.lineWidth = 60; c.beginPath(); seg.forEach(([x, y]) => { const r = Math.hypot(x - px, y - py), t0 = Math.atan2(y - py, x - px) - s * j * .09; c.lineTo(px + Math.cos(t0) * r, py + Math.sin(t0) * r); }); c.stroke(); } c.globalCompositeOperation = 'source-over';
          for (const [ex, col] of [[5, '#ff3a5a'], [0, '#1a1230']]) { c.fillStyle = col; c.beginPath(); seg.forEach(([x, y, r, aa]) => c.lineTo(x + Math.cos(aa + PI / 2) * (r + ex), y + Math.sin(aa + PI / 2) * (r + ex))); [...seg].reverse().forEach(([x, y, r, aa]) => c.lineTo(x - Math.cos(aa + PI / 2) * (r + ex), y - Math.sin(aa + PI / 2) * (r + ex))); c.fill(); }
          seg.forEach(([x, y, r, aa], i) => { if (i < 2 || i > 25) return; c.save(); c.translate(x, y); c.rotate(aa); c.fillStyle = i % 2 ? '#3a2a66' : '#2a1e4c'; c.beginPath(); c.moveTo(-r * .5, -r * .8); c.quadraticCurveTo(r * .9, 0, -r * .5, r * .8); c.quadraticCurveTo(r * .1, 0, -r * .5, -r * .8); c.fill(); for (const v of [-1, 1]) if (i % 2) { c.fillStyle = '#c9b8ff'; c.beginPath(); c.moveTo(-r * .3, v * r * .9); c.lineTo(r * .7, v * r * 1.75); c.lineTo(r * .35, v * r * .8); c.fill(); } c.restore(); }); }
        c.restore(); return true; }
      case 'lane': { if (!under) return true; c.save(); c.translate(z.x, z.y); c.rotate(z.a); const f = on ? 1 - (z.t - z.warn) / 18 : 1; c.fillStyle = `rgba(150,60,255,${(.1 + .2 * k) * f})`; c.fillRect(0, -78, 1500, 156); c.strokeStyle = `rgba(255,80,110,${(.5 + .4 * bl) * f})`; c.lineWidth = 3; c.setLineDash([18, 12]); for (const y of [-78, 78]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1500, y); c.stroke(); } c.setLineDash([]); c.lineWidth = 9; c.lineJoin = 'miter'; for (let i = 0; i < 12; i++) { const x = (i * 130 + z.t * 11) % 1500; c.strokeStyle = `rgba(255,120,140,${.5 * k * f})`; c.beginPath(); c.moveTo(x, -34); c.lineTo(x + 34, 0); c.lineTo(x, 34); c.stroke(); } c.restore(); return true; }
      case 'dw': if (!under) { const x = clamp(z.x, 22, W - 22), y = clamp(z.y, 0, H - 72); c.save(); c.translate(x, y); c.rotate(z.a); c.globalAlpha = .55 + .45 * bl; c.fillStyle = bl ? '#ff5a3a' : '#ffb02a'; c.strokeStyle = '#1a0a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-10, 12); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = 'rgba(255,150,80,.35)'; c.lineWidth = 2; c.setLineDash([7, 8]); c.beginPath(); c.moveTo(20, 0); c.lineTo(120, 0); c.stroke(); c.restore(); } return true;
      case 'arm': { if (under) return true; c.save(); c.translate(z.x, z.y); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < z.n; i++) { c.save(); c.rotate(z.a + i * TAU / z.n); const r0 = (this.hole ? this.hole.r : 46) * 1.05;
          if (!on) { c.fillStyle = `rgba(255,70,60,${.08 + .16 * k * (bl ? 1 : .6)})`; c.fillRect(r0, -15, 1100, 30); c.strokeStyle = bl ? '#ff5a4a' : '#ffb02a'; c.lineWidth = 2; c.setLineDash([12, 10]); c.lineDashOffset = -z.t * 2; c.beginPath(); c.moveTo(r0, 0); c.lineTo(1100, 0); c.stroke(); c.setLineDash([]); // 도는 방향 화살표
            c.strokeStyle = 'rgba(255,200,120,.85)'; c.lineWidth = 3; for (const R of [150, 250, 350]) { const s = Math.sign(z.w), o = ((z.t * .012) % .24) * s; c.beginPath(); c.arc(0, 0, R, s > 0 ? .06 + o : -.2 + o, s > 0 ? .2 + o : -.06 + o); c.stroke(); } }
          else { const w = 15 * (.85 + .15 * Math.sin(T * .9 + i)) * Math.min(1, (z.warn + z.act - z.t) / 12), g = c.createLinearGradient(0, -w * 1.7, 0, w * 1.7); [['rgba(255,60,20,0)', 0], ['rgba(255,120,40,.75)', .25], ['#fff4d8', .5], ['rgba(255,120,40,.75)', .75], ['rgba(255,60,20,0)', 1]].forEach(([q, at]) => g.addColorStop(at, q)); c.fillStyle = g; c.fillRect(r0, -w * 1.7, 1100, w * 3.4); } c.restore(); } c.restore(); return true; }
      case 'claw': { if (under) return true; c.save(); for (const o of [-1, 0, 1]) { c.save(); c.translate(z.x + o * 104, z.y); c.rotate(z.a); if (!on) { c.fillStyle = `rgba(255,40,60,${.08 + .18 * k * (bl ? 1 : .6)})`; c.fillRect(-1300, -17, 2600, 34); c.strokeStyle = `rgba(255,120,130,${.4 + .4 * bl})`; c.lineWidth = 2; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(-1300, 0); c.lineTo(1300, 0); c.stroke(); }
          else { const q = z.t - z.warn, f = q < z.act ? 1 : 1 - (q - z.act) / 14, u = Math.min(1, (q + 2) / 6), L = 1000; c.globalAlpha = Math.max(0, f); c.globalCompositeOperation = 'lighter'; for (const [w, col] of [[44, 'rgba(255,30,60,.35)'], [26, 'rgba(255,60,80,.85)'], [11, '#ffffff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(-L + L * 1.1 * u, -w, -L + 2 * L * u, 0); c.quadraticCurveTo(-L + L * 1.1 * u, w, -L, 0); c.fill(); } } c.restore(); } c.restore(); return true; }
    }
    return false;
  },
  sign(c, x, y, r, bl) { c.save(); c.translate(x, y); c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 1.05, r * .8); c.lineTo(-r * 1.05, r * .8); c.closePath(); c.fillStyle = bl ? '#ffd23a' : '#ff8a2a'; c.fill(); c.strokeStyle = '#1a0408'; c.lineWidth = r * .18; c.stroke(); c.fillStyle = '#1a0408'; c.font = `${r * 1.25 | 0}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, r * .2); c.restore(); },

  /* ---- 그리기 ---- */
  finBack(c) { if (!this.boss && this.gray > .01 && !this.fin) this.desat(c, this.gray); if (this.hole) drawHole(c, this.hole.x, this.hole.y, this.hole.r, this.T, 1); },
  // 화면에서 색을 빼요 (탄과 드래곤은 나중에 그려서 색이 남아요)
  desat(c, a) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = clamp(a, 0, 1); c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); },
  headAt(e) { const s = HEAD.s, hd = e.head || 0, u = 1 - hd, y = -330 * u * u + Math.sin(this.T * .025) * 5 + 14 - (e.kick || 0) + (e.off || 0), x = Math.sin(this.T * .017) * 5 - 6; return { s, x, y, d: e.dirF }; },
  drawApoc(c, e) {
    if (e.kick) e.kick *= .85; const fl = e.fl > 0 && this.T % 6 < 3 ? .5 : 0;
    if (!e.wide) { const k = e.suck || 0, b = e.phase === 1 && e.tr > 0 ? e.born : 1; if (k < .98) drawShade(c, e.x, e.y + (e.phase === 1 ? 0 : 0), 350 * (1 - k * .92) * (.25 + .75 * b), this.ms, e.rot, b * (1 - k * .5), fl); return; }
    if (e.dirT) { e.off = (e.off || 0) - 9; if (e.off < -330) { e.dirF = e.dirT; e.dirT = 0; } } else if (e.off) e.off = Math.min(0, e.off + 9); // 고개를 돌려 반대쪽에서 나타나요
    const h = this.headAt(e), g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, `rgba(2,1,8,${.9 * e.head})`); g.addColorStop(.6, `rgba(2,1,8,${.55 * e.head})`); g.addColorStop(1, 'rgba(2,1,8,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 340);
    if (!headImg.complete || !headImg.naturalWidth) return; c.save(); if (h.d < 0) { c.translate(W, 0); c.scale(-1, 1); } c.translate(h.x, h.y); c.scale(h.s, h.s); const br = 1 + Math.sin(this.T * .04) * .006; c.scale(br, br); c.drawImage(headImg, 0, 0, HEAD.w, HEAD.h); if (fl) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .28; c.drawImage(headImg, 0, 0, HEAD.w, HEAD.h); } c.restore();
  },
  // 흑백 위에 남는 색: 눈, 균열, 입속의 불
  finMid(c) {
    const e = this.boss; if (!e && !this.fin) return; this.desat(c, this.gray); if (!e || !e.wide) return; const h = this.headAt(e), k = 1 - e.hp / e.mhp, cr = crackCv(), t = this.T;
    c.save(); if (h.d < 0) { c.translate(W, 0); c.scale(-1, 1); } c.translate(h.x, h.y); c.scale(h.s, h.s); c.globalCompositeOperation = 'lighter'; const q = this.fin ? 1 : clamp((k - .67) / .33, 0, 1); if (cr && q > 0) { c.globalAlpha = clamp(q * (.75 + .25 * Math.sin(t * .1)) + (e.fl > 0 ? .12 : 0), 0, 1); c.drawImage(cr, 0, 0); c.globalAlpha = 1; }
    const op = e.head; glow(c, HEAD.ex, HEAD.ey, 92, '#ff2a1a', .6 * op); glow(c, HEAD.ex, HEAD.ey, 30, '#ff8a2a', .95 * op); c.fillStyle = `rgba(255,240,190,${op})`; c.beginPath(); c.ellipse(HEAD.ex, HEAD.ey, 15, 9, -.35, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(30,0,0,${op})`; c.beginPath(); c.ellipse(HEAD.ex, HEAD.ey, 2.6, 9, -.1, 0, TAU); c.fill();
    c.globalCompositeOperation = 'lighter'; const m = ['lasers', 'spiral', 'roar', 'rain'].includes(e.pat) ? 1 : .35; glow(c, HEAD.mx + 14, HEAD.my - 6, 60 + 14 * Math.sin(t * .2), '#ff4a1a', .7 * m * op); c.restore();
  },
  headHit(e, x, y) { const k = 1 - e.hp / e.mhp, q = clamp((k - .67) / .33, 0, 1); e.kick = Math.min(3 + q * 7, (e.kick || 0) + 1 + q * 2); if (this.T - (e.lh || 0) < 5) return; e.lh = this.T; this.fx.part(x, y, q > .3 ? '#ff9a4a' : '#e8e8f4', 3 + q * 6 | 0, 3 + q * 4, 18, 2.5 + q * 2); this.fx.glow(x, y, q > .3 ? '#ffb06a' : '#ffffff', 22 + q * 36, 7); if (Math.random() < .3 + q * .6) this.fx.rock(x, y, 3 + q * 5, 3 + q * 2, ['#3a3a44', '#55555f', '#26262e'][Math.random() * 3 | 0]); SFX.noise(.07 + q * .06, .02 + q * .03, 1500 - q * 900);
    const n = Math.floor(q * 6); if (n > (e.bk || 0)) { e.bk = n; const bx = rnd(110, W - 110); this.shake = Math.max(this.shake, 14); this.flash = Math.max(this.flash, 4); SFX.boom(true); for (let i = 0; i < 18; i++) this.fx.rock(bx + rnd(-50, 50), rnd(90, 230), rnd(4, 13), rnd(3, 8), ['#3a3a44', '#6a6a76', '#1e1e26'][i % 3]); this.fx.part(bx, 170, '#ff8a3a', 34, 8, 44, 5); this.fx.ring(bx, 170, '#ffe0b0', 170, 28, 8); } },

  /* ---- 마지막 일격 ---- */
  finGather(e) { // 은하를 통째로 삼키려 해요. 필살기를 누르면 동료들이 날아와요
    this.wipe('#ff8a3a'); for (const q of this.E) if (!q.boss) q.dead = 1; this.fin = { st: 'gather', t: 0 }; this.gauge = 100; this.hole = { x: W / 2, y: 392, r: 2, tr: 30, t: 0, on: 0 }; this.shake = 26; this.flash = 12; e.pat = null; e.off = 0; e.dirT = 0; this.sx = [];
    this.banner = { t: '', s: '은하가 사라지고 있어요! 마지막 힘을 모으세요', l: 170 }; SFX.boom(true); SFX.tone(60, 3, 'sawtooth', .09, 30);
  },
  finSpecial() { const F = this.fin; if (!F || F.st !== 'gather') return; F.st = 'strike'; F.t = 0; this.gauge = 0; this.wipe(); this.pl.inv = 9999; if (this.o.cutin) this.o.cutin(this.D, 'me'); SFX.sp(); this.flash = 12; F.px = this.pl.x; F.py = this.pl.y; },
  finAct() {
    const F = this.fin, P = this.pl, e = this.boss; if (!this.alive && F.st === 'gather') return; const t = ++F.t;
    if (F.st === 'gather') { this.gauge = 100; this.hole.tr = 30 + t * .15; if (t % 60 === 0) { SFX.tone(t > 480 ? 880 : 520, .14, 'square', .045, t > 480 ? 880 : 520); this.shake = Math.max(this.shake, 6 + t * .012); }
      if (t >= 720) { this.fin = null; this.hole = null; this.flash = 20; this.shake = 30; SFX.boom(true); this.fx.ring(W / 2, 392, '#ff5a3a', 620, 40, 16); e.hp = e.mhp * .08; e.tr = 60; e.gapT = 40; this.gauge = 30; this.banner = { t: '', s: '아포칼리온이 힘을 되찾았어요!', l: 110 }; P.inv = 0; P.hp = Math.max(1, P.hp - 2); this.hurtMe(); } return; }
    if (F.st === 'strike') { P.cd = 9; P.stun = 0; P.clone = 0; P.tilt = 0; this.drag.dx = this.drag.dy = 0; const k = Math.min(1, t / 60), q = k * k * (3 - 2 * k); P.x = F.px + (W / 2 - F.px) * q; P.y = F.py + (770 - F.py) * q; F.cr = CREW.map((id, i) => { const s = clamp((t - 14 - i * 9) / 52, 0, 1), u = 1 - (1 - s) ** 3, x = [84, 184, W - 184, W - 84][i], y = [610, 706, 706, 610][i]; return { id, x, y: H + 180 + (y - H - 180) * u + Math.sin(t * .06 + i) * 5 * s }; });
      if (t === 20) this.banner = { t: '', s: '모든 별빛이 하나로!', l: 120 }; if (t > 14 && t < 60 && t % 9 === 5) SFX.tone(400 + t * 9, .3, 'triangle', .06, 900 + t * 9);
      if (t === 92) { SFX.boom(true); this.flash = 10; } if (t >= 92) { F.pw = Math.min(1, (t - 92) / 26); this.shake = Math.max(this.shake, 6 + (t - 92) * .07); this.hole.tr = Math.max(2, this.hole.tr - .75); if (t % 5 === 0) SFX.tone(260 + (t - 92) * 4, .12, 'sawtooth', .03, 420 + (t - 92) * 5); const A = this.aimPt(); this.fx.part(A.x + rnd(-50, 50), A.y + rnd(-40, 40), ['#ffe27a', '#c58aff', '#8affe0', '#ffffff'][t % 4], 5, 9, 30, 5); if (t % 3 === 0) this.fx.rock(A.x + rnd(-90, 90), A.y + rnd(-60, 30), rnd(4, 12), rnd(4, 9), '#3a3a44'); if (e) { e.hp = Math.max(1, e.hp * .97); e.fl = 4; e.kick = Math.min(14, (e.kick || 0) + 3); this.fx.num(e, A.x + rnd(-70, 70), A.y + rnd(-40, 40), rnd(9e4, 3e5), true); } }
      if (t >= 268) { F.st = 'after'; F.t = 0; this.hole = null; this.flash = 26; this.shake = 34; SFX.boom(true); SFX.tone(523, 1.6, 'sine', .07, 1568); const A = this.aimPt(); for (const c of ['#ffffff', '#ffe27a', '#8affe0', '#c58aff']) this.fx.ring(A.x, A.y, c, rnd(420, 800), 60, 14); this.fx.part(A.x, A.y, '#fff4c8', 140, 15, 80, 7); for (let i = 0; i < 60; i++) this.fx.rock(rnd(20, W - 20), rnd(30, 270), rnd(5, 17), rnd(5, 12), ['#3a3a44', '#6a6a76', '#1e1e26'][i % 3]); if (e) { e.x = A.x; e.y = A.y; e.r = 90; this.killE(e); } } return; }
    this.lit = Math.min(1, this.lit + .012); P.inv = 99; F.cr.forEach((q, i) => { q.vy = (q.vy || 0) - .11; if (t > 40 + i * 6) q.y += q.vy; else q.vy = 0; }); if (t % 5 === 0) this.fx.part(rnd(0, W), rnd(0, H * .7), ['#ffe27a', '#8affe0', '#ffffff', '#c58aff'][t % 4], 2, 1.4, 60, 3);
  },
  aimPt() { return { x: W / 2 - 20, y: 210 }; },
  finFront(c) {
    const F = this.fin, P = this.pl, t = F ? F.t : 0, bh = this.E.find(q => q.type === 'bh' && !q.dead);
    if (bh && bh.life / bh.max > .74) { const k = (bh.life / bh.max - .74) / .26, bl = .5 + .5 * Math.sin(this.T * (.22 + k * .3)); c.save(); const g = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 600); g.addColorStop(0, 'rgba(255,30,30,0)'); g.addColorStop(1, `rgba(255,30,40,${(.2 + .45 * k) * bl})`); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = `rgba(255,70,60,${.35 + .6 * bl})`; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); c.restore(); } // 곧 맵 전체가 폭발해요
    const X = this.bhx; if (X) { if (!this.paused) X.t++; const q = X.t / 44, R = 30 + 1150 * (1 - (1 - Math.min(1, q)) ** 2), al = Math.max(0, 1 - q); if (q >= 1) this.bhx = null; else { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(X.x, X.y, 0, X.x, X.y, R); g.addColorStop(0, `rgba(120,30,200,${.25 * al})`); g.addColorStop(.72, `rgba(255,60,40,${.45 * al})`); g.addColorStop(.93, `rgba(255,190,110,${.85 * al})`); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (const [d, w, col] of [[0, 16, '255,250,230'], [70, 9, '255,110,70'], [140, 6, '180,120,255']]) if (R > d) { c.strokeStyle = `rgba(${col},${al})`; c.lineWidth = w; c.beginPath(); c.arc(X.x, X.y, R - d, 0, TAU); c.stroke(); } c.restore(); } }
    if (!F) return;
    if (F.st === 'gather') { const k = t / 720, bl = Math.sin(t * .18) * .5 + .5; c.save(); const g = c.createRadialGradient(P.x, P.y, 60, P.x, P.y, 620); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(60,0,8,${.35 + k * .4})`); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * .02, r = 150 - (t * 2.2 + i * 31) % 130; glow(c, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 11, '#ffe27a', .9); } c.strokeStyle = `rgba(255,226,122,${.4 + .5 * bl})`; c.lineWidth = 4; c.beginPath(); c.arc(P.x, P.y, 78 + bl * 9, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over';
      const y = H - 112; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${27 + bl * 3}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(10,4,20,.9)'; c.strokeText('필살기!', P.x, P.y - 108); c.fillStyle = bl > .5 ? '#ffffff' : '#ffe27a'; c.fillText('필살기!', P.x, P.y - 108); c.fillStyle = '#0009'; c.fillRect(W / 2 - 122, 130, 244, 11); c.fillStyle = k > .66 ? '#ff4a4a' : '#ffb35a'; c.fillRect(W / 2 - 120, 132, 240 * (1 - k), 7); c.restore(); return; }
    const pw = F.st === 'strike' ? F.pw || 0 : Math.max(0, 1 - t / 16), A = this.aimPt(), all = [...F.cr.map(q => ({ x: q.x, y: q.y - 46, c: DRAGONS[q.id].c1 })), { x: P.x, y: P.y - 60, c: '#ffe9a0', big: 1 }];
    if (pw > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const q of all) for (const [w, al, wh] of [[46, .22], [24, .6], [9, 1, 1]]) { c.strokeStyle = wh ? `rgba(255,255,255,${al * pw})` : hexA(q.c, al * pw); c.lineWidth = w * (q.big ? 1.7 : 1) * (.85 + .15 * Math.sin(this.T * .8 + q.x)); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(A.x, A.y); c.stroke(); } glow(c, A.x, A.y, 240 + 30 * Math.sin(this.T * .5), '#fff4c8', .95 * pw); glow(c, A.x, A.y, 420, '#ffb35a', .4 * pw); for (const q of all) glow(c, q.x, q.y, q.big ? 80 : 54, q.c, .9 * pw); c.restore(); }
    for (const q of F.cr) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, q.x, q.y, 100, DRAGONS[q.id].c1, .4); c.restore(); drawDragon(c, q.id, q.x, q.y, 168, this.ms + q.id * 90); }
  }
};
