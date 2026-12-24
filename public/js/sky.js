/* 7스테이지(히든) · 황금룡의 하늘섬
   1라운드 구름 바다 · 2라운드 하늘섬 길 · 3라운드 황금룡 → 미믹 보물상자(제한 시간)
   story.js 의 Story 에 기능을 더해 주는 파일이에요. 황금용의 창고 그림도 여기에 있어요. */
import { W, H, TAU, rnd, clamp, SFX, hexA, FONT } from './engine.js';
import { orb, eyes, poly } from './story.js';
import { TIERS } from './data.js';

const PI = Math.PI, OL = '#1b1226';
// ---- 숫자 조정은 여기서 ----
export const GOLD = { max: 25000000, sec: 30, full: 1.04 }; // 최대 포인트, 제한 시간(초), 제한 시간의 몇 배를 맞혀야 최대가 되는지 (필살기 중에는 1.5배로 쌓여요)
export const HIDDEN = { tag: '<히든>7스테이지', n: '황금룡의 하늘섬', boss: '황금룡', mid: '', R: 3, tier: 3 }; // tier: 참여할 수 있는 가장 높은 등급 (3 = 전설, 4 = 초월)
export const skyTier = () => TIERS[HIDDEN.tier].n;
const RN = ['', '구름 바다', '하늘섬 길', '황금룡의 둥지'], RQ = [0, 26, 38, 0]; // 잡아야 할 수

function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
/* ---------- 그림 (assets/sky) ---------- */
const NAMES = ['sky1', 'sky2', 'sky3', 'iA', 'iB', 'iC', 'iH', 'iG', 'cl0', 'cl1', 'cl2', 'cl0d', 'cl1d', 'cl2d', 'cl0g', 'cl2g', 'dr_wl', 'dr_wr', 'dr_body', 'dr_head', 'mimic', 'coin'], VN = ['cave', 'pile', 'dr_wl', 'dr_wr', 'dr_body', 'dr_head', 'coin'], IM = {};
const pic = n => { if (!IM[n]) { IM[n] = new Image(); IM[n].src = `assets/sky/${n}.webp`; } return IM[n]; };
const ok = i => i.complete && i.naturalWidth > 0;
const load = l => Promise.all(l.map(n => pic(n).decode().catch(() => { })));
export const skyLoad = () => load(NAMES), vaultLoad = () => load(VN);
function put(c, n, x, y, w, a = 1, flip) { const i = pic(n); if (!ok(i) || a <= 0) return; const h = w * i.naturalHeight / i.naturalWidth; c.globalAlpha = a; if (flip) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(i, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }

/* ---------- 배경: 하늘섬 사이를 뚫고 날아가요 ---------- */
const VX = 344, VY = 345; // 해가 있는 소실점
export class SkyBg {
  constructor(g) { this.g = g; this.m = 0; this.z = 0; this.o = []; this.n = 0; this.nc = 0; this.k = 0; this.gy = 0; for (let i = 0; i < 7; i++) this.cloud(rnd(.3, 1.5)); this.isle(.55); }
  cloud(s = .1) { const sd = Math.random() < .5 ? -1 : 1, r = this.g.round; this.o.push({ c: 1, r: Math.max(1, r), q: 1, n: r >= 3 ? ['cl0g', 'cl2g'][Math.random() * 2 | 0] : 'cl' + (Math.random() * 3 | 0) + (r === 2 ? '' : 'd'), x: sd * rnd(150, 420), y: rnd(-60, 340), s, w: rnd(200, 330), f: Math.random() < .5, p: rnd(0, 6) }); }
  isle(s = .08) { const r = this.g.round, sd = this.k++ % 2 ? 1 : -1, L = r >= 3 ? ['iG'] : r === 2 ? ['iH', 'iB', 'iC'] : ['iA', 'iC', 'iA', 'iB']; this.o.push({ r: Math.max(1, r), q: 1, n: L[this.k % L.length], x: sd * rnd(210, 330), y: rnd(40, 230), s, w: rnd(230, 300), f: sd > 0, p: rnd(0, 6) }); }
  draw(c, T, spd) {
    const r = Math.max(1, this.g.round), on = spd ? 1 : 0; this.m += (r - 1 - this.m) * .014 * on; this.z += ((r - 1) * .07 + .02 - this.z) * .003 * on; const a = Math.min(1, Math.floor(this.m)), k = clamp(this.m - a, 0, 1), z = 1.03 + this.z + Math.sin(T * .004) * .012, w = W * z, h = H * z, x = VX - VX * z + Math.sin(T * .006) * 5, y = VY - VY * z;
    const A = pic('sky' + (a + 1)), B = pic('sky' + (a + 2)); if (ok(A)) c.drawImage(A, x, y, w, h); else { c.fillStyle = '#7cc3f4'; c.fillRect(0, 0, W, H); } if (k > .01 && ok(B)) { c.globalAlpha = k; c.drawImage(B, x, y, w, h); c.globalAlpha = 1; }
    c.globalCompositeOperation = 'lighter'; glow(c, VX, VY, 170 + Math.sin(T * .03) * 14, '#ffe7a8', .1 + this.m * .08); c.save(); c.translate(VX, VY); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); const q = .05 + .045 * Math.sin(T * .013 + i * 1.9), g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, `rgba(255,232,170,${q * (.7 + this.m * .5)})`); g.addColorStop(1, 'rgba(255,232,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(80, 760); c.lineTo(-80, 760); c.fill(); } c.restore(); c.globalCompositeOperation = 'source-over';
    // 멀리서 다가와 옆으로 스쳐 지나가는 섬과 구름
    const v = (r === 3 ? .35 : 1.15) * on; if ((this.n -= v) <= 0) { this.isle(); this.n = r === 2 ? rnd(120, 170) : r === 3 ? rnd(200, 260) : rnd(200, 260); } if ((this.nc -= v) <= 0) { this.cloud(); this.nc = rnd(30, 52); }
    for (const o of this.o) { o.s *= 1 + (o.c ? .0105 : .0078) * v; if (o.r < r) o.q -= .008 * on; } this.o = this.o.filter(o => o.q > 0 && o.s < (o.c ? 3 : 2.5) && Math.abs(o.x * o.s) - o.w * o.s * .62 < W * .7); this.o.sort((p, q) => p.s - q.s);
    for (const o of this.o) { if (o.s < 1.05) this.one(c, o, T); }
    if (r === 3) { this.gy += (1 - this.gy) * .012 * on; const e = this.gy; glow(c, W / 2, 470, 330 * e, '#ffd76a', .3 * e); put(c, 'iG', W / 2, 575 - (1 - e) * 210 + Math.sin(T * .018) * 6, 470 * (.25 + .75 * e), Math.min(1, e * 1.6)); for (const [q, X, Y, w2, f] of [[0, 100, 760, 340, 0], [2, 440, 770, 330, 1], [0, 285, 812, 340, 1]]) put(c, 'cl' + q + 'g', X + Math.sin(T * .008 + X) * 14, Y - (1 - e) * 130, w2, .92 * e, f); }
    for (const o of this.o) { if (o.s >= 1.05) this.one(c, o, T); }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const q = (T * (.004 + i % 5 * .0012) + i * .137) % 1, an = i * 2.4, d = q * q * 620, px = VX + Math.cos(an) * d, py = VY + Math.sin(an) * d * 1.1, s = 1 + q * 2.6; c.fillStyle = `rgba(255,240,190,${.75 * Math.sin(q * PI)})`; c.fillRect(px, py, s, s); } c.globalCompositeOperation = 'source-over';
  }
  one(c, o, T) { const s = o.s, x = VX + o.x * s, y = VY + o.y * s + Math.sin(T * .02 + o.p) * 3 * s; put(c, o.n, x, y, o.w * s, o.q * clamp((s - .08) / .25, 0, 1) * (o.c ? .82 * clamp((3 - s) / .8, 0, 1) : clamp((2.5 - s) / .3, 0, 1)), o.f); }
}

/* ---------- 하늘 몬스터 ---------- */
function drawSkyMon(c, e, t, F, lx, ly) {
  const f = Math.sin(t * .12);
  switch (e.type) {
    case 'grunt': { // 구름 양
      c.strokeStyle = F ? '#fff' : '#4a3a5a'; c.lineWidth = 3.5; c.lineCap = 'round'; for (const k of [-9, -3, 4, 10]) { c.beginPath(); c.moveTo(k, 10); c.lineTo(k + f * 3 * (k % 2 ? 1 : -1), 20); c.stroke(); }
      const bl = [[-13, 2, 9], [13, 2, 9], [-8, -9, 10], [8, -9, 10], [0, 7, 11], [0, -3, 13]]; c.fillStyle = OL; for (const [x, y, r] of bl) { c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fill(); } for (const [x, y, r] of bl) { const g = c.createRadialGradient(x - 3, y - 4, 1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, F ? '#fff' : '#d3e4fb'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      for (const k of [-1, 1]) { c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.arc(k * 12, 4, 5, k > 0 ? -2.4 : -.7, k > 0 ? 2 : 3.9, k < 0); c.stroke(); c.strokeStyle = F ? '#fff' : '#ffc24a'; c.lineWidth = 3; c.stroke(); } orb(c, 0, 7, 8.5, 9, '#5a4668', F, 1.8); eyes(c, 0, 6, 3.6, 2.7, lx, ly); break; }
    case 'diver': { // 가오리연
      c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - PI / 2); c.lineJoin = 'round'; for (const k of [-1, 1]) { c.strokeStyle = F ? '#fff' : k > 0 ? '#ff7a5a' : '#ffd23f'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(k * 4 + Math.sin(t * .3 + i * .8) * (2 + i * .6), -14 - i * 5); c.stroke(); }
      poly(c, [[0, 24], [24, 2 + f * 2], [0, -18], [-24, 2 + f * 2]], '#ff5f6d', F); if (!F) { poly(c, [[0, 24], [24, 2 + f * 2], [0, 2]], '#ffb03a', F, 0); poly(c, [[0, -18], [-24, 2 + f * 2], [0, 2]], '#3fb8d8', F, 0); c.strokeStyle = '#fff8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 23); c.lineTo(0, -17); c.moveTo(-23, 2 + f * 2); c.lineTo(23, 2 + f * 2); c.stroke(); } eyes(c, 0, 7, 5.5, 3.6, lx, ly); break; }
    case 'shooter': { // 열기구
      c.translate(0, f * 2); c.strokeStyle = OL; c.lineWidth = 1.6; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 11, 6); c.lineTo(k * 6, 19); c.stroke(); } orb(c, 0, -8, 21, 21, '#ff8a4a', F);
      if (!F) { c.save(); c.beginPath(); c.arc(0, -8, 20, 0, TAU); c.clip(); for (const [x, w, col] of [[-13, 6, '#fff1d6'], [0, 8, '#fff1d6'], [13, 6, '#fff1d6']]) { c.fillStyle = col; c.globalAlpha = .85; c.beginPath(); c.ellipse(x, -8, w / 2 + 1, 22, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; const g = c.createRadialGradient(-7, -16, 2, 0, -8, 24); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(90,20,40,.4)'); c.fillStyle = g; c.fillRect(-22, -30, 44, 44); c.restore(); }
      eyes(c, 0, -7, 6, 4.2, lx, ly); poly(c, [[-7, 18], [7, 18], [5.5, 28], [-5.5, 28]], '#a8713a', F, 1.8); break; }
    case 'tank': { // 하늘 고래
      for (const k of [-1, 1]) { c.save(); c.translate(k * 24, 2); c.rotate(k * (.55 + f * .25)); poly(c, [[0, -7], [k * 26, -2], [k * 22, 8], [0, 8]], '#3f7fc4', F); c.restore(); } poly(c, [[-5, -24], [-20, -40 + f * 4], [-7, -36], [0, -30], [7, -36], [20, -40 + f * 4], [5, -24]], '#3f7fc4', F);
      orb(c, 0, 0, 28, 30, '#5fa8e8', F); if (!F) { c.fillStyle = '#eaf6ff'; c.beginPath(); c.ellipse(0, 17, 18, 11, 0, 0, TAU); c.fill(); c.strokeStyle = '#a8c8e8'; c.lineWidth = 1.4; for (const k of [-9, -3, 3, 9]) { c.beginPath(); c.moveTo(k, 11); c.lineTo(k * 1.1, 26); c.stroke(); } c.fillStyle = '#ffe07a'; for (const [x, y] of [[-12, -14], [10, -18], [2, -9]]) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } } eyes(c, 0, 4, 15, 5, lx, ly); break; }
  }
}

/* ---------- 황금룡: 날개 둘·몸·머리를 따로 움직여요 ---------- */
const DP = { wl: [37, 0, 712, 1033], wr: [997, 362, 403, 694], body: [72, 246, 1017, 810], head: [696, 8, 515, 479] }, CX = 780, CY = 560, MU = [1246 - CX, 392 - CY]; // 원본 그림 속 위치, 중심, 입가의 별빛
// o: { k 크기, flip 왼쪽 보기, tilt 기울기, look 고개, fl 맞았을 때, cloud 발밑 구름, star 별빛 크기, slow 천천히 }
export function drawGold(c, x, y, t, o = {}) {
  const k = o.k || .3, sp = o.slow ? .028 : .085, f = Math.sin(t * sp), bob = -f * (o.slow ? 6 : 26); if (!ok(pic('dr_body'))) return;
  glow(c, x, y - 20 * k, 760 * k, '#ffcf5a', .42 + .08 * Math.sin(t * .05)); c.save(); c.translate(x, y); if (o.tilt) c.rotate(o.tilt); c.scale(o.flip ? -k : k, k); c.translate(-CX, -CY + bob);
  const part = (n, px, py, a, sx = 1, sy = 1) => { c.save(); c.translate(px, py); c.rotate(a); c.scale(sx, sy); const q = DP[n]; c.drawImage(pic('dr_' + n), q[0] - px, q[1] - py, q[2], q[3]); c.restore(); }, am = o.slow ? .35 : 1;
  const all = () => { part('wr', 1064, 545, (-f * .17 - .02) * am, 1 - .1 * am * (f + 1) / 2, 1 + .07 * f * am); part('wl', 690, 505, (f * .19 + .03) * am, 1 - .12 * am * (f + 1) / 2, 1 + .08 * f * am); part('body', 820, 700, 0, 1 + Math.sin(t * sp * .5) * .006, 1 + Math.sin(t * sp * .5) * .01); part('head', 880, 455, Math.sin(t * .031) * .035 + (o.look || 0)); };
  all(); if (o.fl) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .4; all(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (o.star !== 0) { const s = (o.star || 1) * (1 + Math.sin(t * .13) * .12), X = MU[0] + CX, Y = MU[1] + CY; c.globalCompositeOperation = 'lighter'; glow(c, X, Y, 170 * s, '#ffb03a', .75); glow(c, X, Y, 60 * s, '#fff6d0', 1); c.fillStyle = 'rgba(255,248,215,.95)'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, R = (i % 2 ? 16 : i % 4 ? 130 : 190) * s; c.lineTo(X + Math.sin(a) * R, Y - Math.cos(a) * R); } c.fill(); c.globalCompositeOperation = 'source-over'; }
  if (o.cloud) for (const [n, X, Y, w, q] of [['cl2g', 130, 1030, 520, 1], ['cl0g', 1290, 1030, 520, 2], ['cl2g', 1000, 1080, 600, 3], ['cl0g', 420, 1080, 600, 4], ['cl2g', 720, 1110, 560, 5]]) put(c, n, X + Math.sin(t * .02 + q) * 26, Y - bob * .6, w, .97, q % 2);
  c.restore();
}
/* ---------- 금화와 미믹 보물상자 ---------- */
export function coin(c, x, y, r, a) { const i = pic('coin'); if (!ok(i)) { c.fillStyle = '#ffc93a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); return; } const f = (Math.floor(a * 2.55) % 8 + 8) % 8, w = r * 2.35; c.drawImage(i, f * 72, 0, 72, 72, x - w / 2, y - w / 2, w, w); }
export function drawMimic(c, t, open, F) { // 미믹 보물상자: open 0(다문 입)~1(활짝), 420px 칸 8장
  const i = pic('mimic'); if (!ok(i)) return; const f = clamp(Math.round(open * 7), 0, 7), w = 188, d = () => c.drawImage(i, f % 4 * 420, (f >> 2) * 420, 420, 420, -w / 2 - 1, -w * .5, w, w); d(); if (F) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35; d(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}

/* ---------- Story 에 더하는 기능 ---------- */
export const SKY = {
  skyInit() { this.bg = new SkyBg(this); this.gold = 0; this.gc = []; for (const n of NAMES) pic(n); this.dps = this.gun.dmg * 60 / this.gun.rate; },
  skyRound(r) { this.quota = RQ[r]; this.gimT = 1e9; return { t: r === 1 ? HIDDEN.tag : `7-${r}`, s: RN[r], l: r === 1 ? 170 : 120, sm: r === 1 }; },
  skySpawn() {
    const n = this.kills, k = Math.random(), r = this.round, x = rnd(80, W - 80);
    if (k < .42) { const cx = rnd(140, W - 140), m = r === 1 ? 4 : 5; for (let i = 0; i < m; i++) this.addE('grunt', cx + (i - (m - 1) / 2) * 44, -30 - Math.abs(i - (m - 1) / 2) * 26, { x0: cx + (i - (m - 1) / 2) * 44, vy: 1.7 }); }
    else if (k < .7) { for (let i = 0; i < 3; i++) this.addE('diver', clamp(x + (i - 1) * 60, 40, W - 40), -30 - i * 42); }
    else if (k < .9 || r === 1) this.addE('shooter', x, -40); else this.addE('tank', x, -50);
    if (r === 2 && n > 6 && Math.random() < .3) this.addE('shooter', W - x, -40);
  },
  skyE(e, f) {
    e.t += f; e.ft += f; const es = this.es;
    if (e.pot) return this.potMove(e, f); if (e.boss) return this.skyDragon(e, f);
    switch (e.type) {
      case 'grunt': e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .04 + e.ph) * 26; break;
      case 'diver': if (!e.go) { e.y += 2.6 * f; if (e.y > e.ty) { e.go = 1; const a = this.aim(e); e.vx = Math.cos(a) * 4.2; e.vy = Math.max(2.4, Math.sin(a) * 4.2); } } else { e.x += e.vx * f; e.y += e.vy * f; } break;
      case 'shooter': if (e.t < 560) e.y += (e.ty - e.y) * .03 * f; else e.y -= 2 * f; e.x += Math.sin(e.t * .02) * .6 * f; if (e.ft >= 105 && e.t < 560 && e.y > 40) { e.ft = 0; this.eshot(e.x, e.y + 14, this.aim(e), es * .8); } if (e.y < -60 && e.t > 560) e.dead = 1; break;
      case 'tank': e.y += .75 * f; if (e.ft >= 130 && e.y > 40) { e.ft = 0; for (let i = 0; i < 8; i++) this.eshot(e.x, e.y, i / 8 * TAU + e.t * .03, es * .62, { r: 7 }); } break;
    }
  },
  skyBoss() {
    const hp = this.dps * 34, e = this.addE('grunt', W / 2, VY, { type: 'boss', boss: 1, fin: true, sky: 1, hp, r: 62, sc: 40000, g: 0 }); Object.assign(e, { mhp: hp, ph: 0, k: 0, a: 0, z: .06, flip: 0, it: 170, x: VX, y: VY });
    this.boss = e; this.banner = { t: '황금룡 등장!', s: '보물을 지키는 하늘섬의 주인', l: 150 }; SFX.tone(110, 1.2, 'sawtooth', .06, 220); this.shake = 10;
  },
  // 용이 보는 방향의 입가 (불꽃이 나오는 곳)
  mouth(e) { const k = .3 * e.z, m = e.flip ? -1 : 1; return [e.x + m * MU[0] * k, e.y + MU[1] * k]; },
  skyDragon(e, f) {
    const P = this.pl, es = this.es, rage = e.hp < e.mhp * .5; let tx, ty, v = .05, tz = 1;
    if (e.it > 0) { e.it -= f; const q = 1 - e.it / 170, s = q * q * (3 - 2 * q); e.z = .06 + s * .94; e.x = VX + (W / 2 - VX) * s + Math.sin(q * 7) * 70 * (1 - s); e.y = VY + (245 - VY) * s - Math.sin(q * PI) * 60; e.a = Math.cos(q * 7) * .2 * (1 - s); if (e.it <= 0) { this.shake = 12; this.fx.ring(e.x, e.y, '#ffe07a', 320, 34, 9); SFX.tone(120, .8, 'sawtooth', .06, 60); } return; } // 노을 속에서 날아와요
    if (e.sw) { // 노을 쪽으로 물러났다가 화면 반쪽으로 급강하 (좌우 한 번씩)
      const w = e.sw; w.t += f; const N = 158, i = Math.floor(w.t / N), q = w.t % N, sd = i % 2 ? -w.s : w.s, X = W / 2 + sd * W * .25;
      if (i >= 2) { if (!w.b) { w.b = 1; e.x = W / 2; e.y = -200; e.z = 1; } e.y += (245 - e.y) * .05 * f; if (e.y > 225) { e.sw = null; e.ph = 0; } return; }
      if (q < 45) { if (i && q < 2) { e.x = VX; e.y = VY - 40; e.z = .05; } const s = Math.min(1, q / 40); e.z += (.26 - e.z) * .1 * f; e.x += (VX - e.x) * .08 * f; e.y += (VY - 60 - e.y) * .08 * f; } else if (q < 100) { w.sd = sd; w.w = 1; e.flip = sd < 0 ? 1 : 0; if (q % 14 < 1) SFX.tone(760, .07, 'square', .03); e.y += Math.sin(q * .4) * .6; }
      else { w.w = 0; const s = (q - 100) / 46, u = Math.min(1.25, s) ** 1.7; if (q < 101.5) SFX.noise(.7, .25, 900); e.z = .26 + u * 1.15; e.x = VX + (X - VX) * Math.min(1, u * 1.3); e.y = VY - 60 + u * 1020; e.a = sd * -.18; if (this.T % 2 === 0) this.fx.part(e.x + rnd(-90, 90), e.y - 60, '#ffd86b', 2, 2, 30, 5); if (e.y > 520 && e.y < H && this.alive && (P.x - W / 2) * sd > 0) this.hurtMe(); } return; }
    e.k += f; tx = W / 2 + Math.sin(e.k * .0135) * 118; ty = 248 + Math.sin(e.k * .027) * 34; const px = e.x; e.x += (tx - e.x) * v * f; e.y += (ty - e.y) * v * f; e.z += (tz - e.z) * .08; e.a += (clamp((e.x - px) * .05, -.12, .12) - e.a) * .1; if (this.T % 50 === 0) e.flip = P.x < e.x - 30 ? 1 : P.x > e.x + 30 ? 0 : e.flip;
    e.ph += f; if (rage && !e.rg) { e.rg = 1; e.sw = { t: 0, s: P.x < W / 2 ? -1 : 1 }; this.banner = { t: '', s: '황금룡이 급강하해요! 반대쪽으로 피하세요!', l: 130 }; SFX.tone(140, .9, 'sawtooth', .07, 70); this.shake = 14; return; }
    const pat = Math.floor(e.k / 270) % 4, q = e.k % 270; e.ch = q > 210 ? 0 : 1; if (q > 210) return; const [mx, my] = this.mouth(e), a = Math.atan2(P.y - my, P.x - mx), fire = { c: '#ff5a2a' };
    if (pat === 0 && e.ph >= (rage ? 48 : 62)) { e.ph = 0; const n = rage ? 5 : 3; for (let i = 0; i < n; i++) this.eshot(mx, my, a + (i - (n - 1) / 2) * .24, es * .95, { r: 7, ...fire }); this.fx.glow(mx, my, '#ffb03a', 70, 12); SFX.tone(300, .12, 'sawtooth', .025, 150); }
    else if (pat === 1 && e.ph >= (rage ? 70 : 88)) { e.ph = 0; const n = rage ? 14 : 11; for (let i = 0; i < n; i++) this.eshot(mx, my, i / n * TAU + e.k * .02, es * .68, { r: 7, ...fire }); this.fx.ring(mx, my, '#ffd86b', 90, 20, 5); }
    else if (pat === 2 && e.ph >= (rage ? 13 : 17)) { e.ph = 0; this.eshot(rnd(20, W - 20), -10, PI / 2, es * rnd(.8, 1.15), { r: 6, ...fire }); }
    else if (pat === 3 && e.ph >= (rage ? 9 : 11)) { e.ph = 0; this.eshot(mx, my, PI / 2 + Math.sin(e.k * .05) * .95, es * .85, { r: 6, ...fire }); }
  },
  // 머리·날개도 맞아요
  segHit(e, b) { if (e.z < .5) return false; const m = e.flip ? -1 : 1; for (const [x, y, r] of [[78, -92, 44], [-118, -80, 62], [-150, 40, 50], [142, 30, 48], [20, 80, 60]]) if ((b.x - e.x - m * x * e.z) ** 2 + (b.y - e.y - y * e.z) ** 2 < (r * e.z + b.r) ** 2) return true; return false; },
  // 황금룡을 이기면: 용은 하늘로 날아가고 미믹 보물상자가 나타나요
  skyDown(e) {
    this.boss = null; this.eb = []; this.shake = 24; this.flash = 14; this.sx = []; this.frozen = 0; this.fly = { x: e.x, y: e.y, a: e.a, z: e.z, flip: e.flip, t: 0 }; if (e.y > 600) this.fly.y = 260; this.pl.inv = 1e6; this.o.onTreasure && this.o.onTreasure();
    for (let i = 0; i < 12; i++) this.later(i * 4, () => { const x = this.fly.x + rnd(-150, 150), y = this.fly.y + rnd(-110, 110); this.fx.part(x, y, '#ffe07a', 14, 5, 40, 4); this.fx.glow(x, y, '#ffd86b', 90, 16); }); [523, 659, 784, 1046].forEach((v, i) => this.later(i * 8, () => SFX.tone(v, .5, 'triangle', .06)));
    this.banner = { t: '황금룡 격파!', s: '용이 보물상자를 두고 날아갔어요', l: 130 };
    this.later(130, () => { const p = this.addE('grunt', W / 2, -90, { type: 'boss', boss: 1, pot: 1, hp: 1, r: 54, sc: 0, g: 0 }); Object.assign(p, { mhp: 1, tm: -150, sq: 0, lh: -99, tx: W / 2, ty: 260, hx: W / 2, hy: 260, ht: 0 }); this.boss = p; this.gauge = 100; this.banner = { t: '보물상자?!', s: '살아 있는 미믹이에요! 공격해서 보물을 빼앗으세요!', l: 140 }; SFX.sp(); });
  },
  potMove(e, f) {
    const px = e.x; this.pl.inv = 1e6; e.tm += f; e.sq *= .86; const T = e.tm, N = GOLD.sec * 60;
    if (T < 0) { e.y += (260 - e.y) * .045 * f; if (T > -91 && T <= -1 && Math.floor(T) % 30 === 0 && e.cd !== Math.floor(T)) { e.cd = Math.floor(T); SFX.tone(660, .12, 'square', .04); } return; }
    if (!e.go) { e.go = 1; e.k = 0; this.banner = { t: '시작!', s: '', l: 45 }; SFX.tone(990, .4, 'square', .05, 1320); }
    e.k += f; { const x = W / 2 + Math.sin(e.k * .0085) * 142, y = 285 + Math.sin(e.k * .013) * 34; e.x += (x - e.x) * .06 * f; e.y += (y - e.y) * .06 * f; } // 천천히 떠다녀요
    e.a += (Math.sin(T * .05) * .035 - (e.a || 0)) * .15; if (T % 96 < 1) SFX.tone(150, .12, 'square', .03, 80); if (this.state === 'wave' && T >= N) this.potEnd(e);
    if (T > N - 300 && T % 60 < 1) SFX.tone(880, .08, 'square', .035);
  },
  // 맞히고 있는 시간만큼 포인트가 쌓여요 (어떤 드래곤이든 같은 기준). 필살기 중에는 1.5배
  potHit(e, hx, hy) {
    if (e.tm < 0 || this.state !== 'wave') return; const w = Math.min(this.T - e.lh, this.gap * 1.35 + 2); if (w <= 0) return; e.lh = this.T;
    const x = e.x + clamp((hx === undefined ? e.x : hx) - e.x, -40, 40), y = e.y - 24, v = Math.min(GOLD.max - this.gold, Math.round(w * GOLD.max / (GOLD.sec * 60 * GOLD.full) * (this.sx.length ? 1.5 : 1) / 100) * 100); this.gold += v; e.sq = Math.min(1, e.sq + .4); e.fl = 3;
    if (this.gc.length < 130) for (let i = 0, n = 2 + Math.min(4, w / 3 | 0); i < n; i++) this.gc.push({ x: x + rnd(-16, 16), y: y - 16, vx: rnd(-5.5, 5.5), vy: rnd(-9, -3.5), a: rnd(0, 6), t: 0, r: rnd(7, 11) }); if (this.T - (e.sn || 0) > 4) { e.sn = this.T; SFX.tone(1180 + Math.random() * 500, .07, 'sine', .035, 1900); }
  },
  potEnd(e) {
    if (this.state === 'end') return; this.state = 'end'; this.cleared = 3; this.flash = 8; e.out = 1; this.banner = { t: '시간 끝!', s: '빼앗은 보물을 세고 있어요…', l: 999 }; for (let i = 0; i < 70; i++) this.gc.push({ x: e.x + rnd(-30, 30), y: e.y - 20, vx: rnd(-9, 9), vy: rnd(-13, -4), a: rnd(0, 6), t: 0, r: rnd(7, 12) });
    this.fx.ring(e.x, e.y, '#ffe07a', 260, 34, 10); [523, 659, 784, 1046, 1318].forEach((v, i) => setTimeout(() => SFX.tone(v, .6, 'triangle', .06), i * 110)); this.o.onGold && this.o.onGold(this.gold);
    setTimeout(() => this.o.onEnd({ cleared: 3, score: this.score, done: true, gold: this.gold }), 2600);
  },
  skyTick() {
    const P = this.pl; if (this.fly) { const d = this.fly; d.t++; const q = clamp((d.t - 40) / 130, 0, 1), s = q * q; d.X = d.x + (VX - d.x) * s; d.Y = d.y + (VY - 30 - d.y) * s - Math.sin(q * PI) * 150; d.k = d.z * (1 - s * .96); if (d.t % 3 === 0) this.fx.part(d.X, d.Y, '#ffe07a', 2, 2, 40, 4); if (d.t > 172) this.fly = null; }
    for (const o of this.gc) { o.t++; o.a += .25; if (o.t < 24) { o.vy += .5; o.vx *= .97; } else { const a = Math.atan2(P.y - o.y, P.x - o.x), s = Math.min(17, 5 + (o.t - 24) * .6); o.vx = Math.cos(a) * s; o.vy = Math.sin(a) * s; if ((P.x - o.x) ** 2 + (P.y - o.y) ** 2 < 26 * 26) { o.dead = 1; if (Math.random() < .3) this.fx.part(P.x, P.y, '#ffe07a', 2, 2, 14, 2.5); } } o.x += o.vx; o.y += o.vy; } this.gc = this.gc.filter(o => !o.dead && o.t < 120);
    if (this.boss && this.boss.pot && this.state === 'wave' && this.T % 180 === 0) this.o.onGold && this.o.onGold(this.gold);
  },
  skyDrawE(c, e) {
    const F = e.fl > 0 && this.T % 6 < 3, a = this.aim(e);
    if (e.pot) { const T = this.T, h = Math.abs(Math.sin(T * .06)), hop = h * 9, sq = 1 + e.sq * .06, op = e.out ? .15 : clamp(.42 + .38 * Math.sin(T * .066) + e.sq * .4 + (T % 97 < 12 ? -.6 : 0), 0, 1); glow(c, e.x, e.y - 10, 165, '#ffe07a', .5 + .12 * Math.sin(T * .1));
      for (const [n, X, Y, w2, q] of [['cl2g', -62, 74, 190, 1], ['cl0g', 60, 76, 190, 2]]) put(c, n, e.x + X + Math.sin(T * .02 + q) * 6, e.y + Y, w2, .95, q > 1); c.save(); c.translate(e.x + rnd(-1, 1) * e.sq * 4, e.y + 78 - hop); c.rotate(e.a || 0); c.scale(sq * (1 + (1 - h) * .03), (1 - (1 - h) * .04) / sq); c.translate(0, -78); drawMimic(c, T, op, F && T % 3 === 0); c.restore(); put(c, 'cl0g', e.x + Math.sin(T * .017) * 8, e.y + 96, 230, .95); return; }
    if (e.boss) { const w = e.sw; if (w && w.w) { const x0 = w.sd < 0 ? 0 : W / 2, k = .16 + .12 * Math.abs(Math.sin(this.T * .2)), g = c.createLinearGradient(0, 200, 0, H); g.addColorStop(0, 'rgba(255,60,40,0)'); g.addColorStop(1, `rgba(255,60,40,${k * 1.8})`); c.fillStyle = g; c.fillRect(x0, 200, W / 2, H - 200); c.fillStyle = `rgba(255,235,170,${.5 + k})`; for (let i = 0; i < 3; i++) { const y = 470 + i * 130 + this.T * 3 % 60; c.beginPath(); c.moveTo(x0 + W / 4 - 46, y); c.lineTo(x0 + W / 4, y + 34); c.lineTo(x0 + W / 4 + 46, y); c.lineTo(x0 + W / 4 + 46, y + 18); c.lineTo(x0 + W / 4, y + 52); c.lineTo(x0 + W / 4 - 46, y + 18); c.fill(); } }
      drawGold(c, e.x, e.y, e.t, { k: .3 * e.z, flip: e.flip, tilt: e.a, look: clamp((this.pl.y - e.y) / 900, 0, .5) * .2, fl: e.fl > 0 && this.T % 10 < 2, cloud: !w, star: e.ch ? 1.25 : .8 }); return; }
    c.save(); c.translate(e.x, e.y); if ((this.frozen > 0 || e.slow > 0) && !F) { c.fillStyle = 'rgba(160,210,255,.35)'; c.beginPath(); c.arc(0, 0, e.r + 6, 0, TAU); c.fill(); } c.scale(1.18, 1.18); drawSkyMon(c, e, e.t, F, Math.cos(a), Math.sin(a)); c.restore();
  },
  skyMid(c) { if (this.fly) { const d = this.fly; drawGold(c, d.X === undefined ? d.x : d.X, d.Y === undefined ? d.y : d.Y, this.T * 1.5, { k: .3 * (d.k === undefined ? d.z : d.k), flip: d.flip, star: .6 }); } },
  skyFront(c) { for (const o of this.gc) coin(c, o.x, o.y, o.r, o.a); },
  // 화면 위 표시: 남은 시간과 모은 포인트
  skyHud(c) {
    const e = this.boss; if (!e || !e.pot) return; const N = GOLD.sec * 60, l = clamp(1 - Math.max(0, e.tm) / N, 0, 1), s = Math.ceil(l * GOLD.sec); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(40,18,4,.72)'; c.strokeStyle = '#ffd86b'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(76, 58, W - 152, 52, 18); c.fill(); c.stroke(); // 얻은 포인트는 끝난 뒤에 알려줘요
    c.fillStyle = '#0007'; c.beginPath(); c.roundRect(96, 77, W - 258, 14, 7); c.fill(); if (l > .02) { c.fillStyle = s <= 5 ? '#ff6a4a' : '#ffc93a'; c.beginPath(); c.roundRect(96, 77, (W - 258) * l, 14, 7); c.fill(); } c.font = `26px ${FONT}`; c.fillStyle = s <= 5 ? '#ff9a7a' : '#fff'; c.textAlign = 'right'; c.fillText(`${s}초`, W - 94, 85); c.textAlign = 'center';
    if (e.tm < 0 && e.tm > -90) { const n = Math.ceil(-e.tm / 30), q = 1 + (-e.tm % 30) / 60; c.save(); c.translate(W / 2, H * .5); c.scale(q, q); c.font = `92px ${FONT}`; c.lineWidth = 12; c.strokeStyle = '#5a2a08'; c.strokeText(n, 0, 0); c.fillStyle = '#ffe27a'; c.fillText(n, 0, 0); c.restore(); }
  }
};

/* ---------- 입장 안내 그림 ---------- */
export async function gateArt(cv) {
  await skyLoad(); const c = cv.getContext('2d'), w = cv.width, h = cv.height, i = pic('sky3'); if (ok(i)) c.drawImage(i, 0, 360, 941, 941 * h / w, 0, 0, w, h); glow(c, w * .52, h * .42, 300, '#ffe08a', .55);
  put(c, 'iG', w * .13, h * .42, 230); put(c, 'iG', w * .9, h * .36, 190, 1, 1); drawGold(c, w * .5, h * .52, 40, { k: .29, cloud: 1, star: 1 }); put(c, 'cl0g', w * .06, h * .96, 300, .95); put(c, 'cl2g', w * .95, h * .98, 320, .95);
}

/* ---------- 황금용의 창고 ---------- */
export class VaultScene {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.run = true; this.k = 0; this.sh = 0; this.rain = []; this.T = 0; vaultLoad(); this.fit(); const loop = () => { if (!this.run) return; this.T++; this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  fit() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d)); this.c.setTransform(this.cv.width / W, 0, 0, this.cv.height / H, 0, 0); }
  pour(n = 40) { for (let i = 0; i < n; i++) this.rain.push({ x: rnd(40, W - 40), y: rnd(-260, -10), v: rnd(3, 6), a: rnd(0, 6), r: rnd(8, 12), e: rnd(390, 560) }); } // 포인트를 채우면 금화 비
  draw() {
    const c = this.c, T = this.T, k = this.sh += (this.k - this.sh) * .03, up = (1 - k) * 26, a = pic('cave'), b = pic('pile'); c.fillStyle = '#1c0c08'; c.fillRect(0, 0, W, H); if (ok(a)) c.drawImage(a, 0, 0, W, 600);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = 200 + (i * 37) % 190 + Math.sin(T * .01 + i) * 24, y = 420 - (T * (.2 + i % 4 * .07) + i * 47) % 420; c.fillStyle = `rgba(255,226,150,${.16 + .24 * Math.sin(T * .04 + i * 1.7)})`; c.fillRect(x, y, 2.6, 2.6); } for (const x of [92, 448]) glow(c, x, 235, 120 + Math.sin(T * .17 + x) * 7, '#ff9a3a', .2); c.globalCompositeOperation = 'source-over';
    drawGold(c, W / 2 + 6, 236 + up * .8, T, { k: .3, slow: 1, star: .8, look: .03 }); if (ok(b)) { c.drawImage(b, 0, 310 + up, W, 290); c.fillStyle = '#6a3a10'; c.fillRect(0, 599 + up, W, H); }
    { const g = c.createLinearGradient(0, 505, 0, 650); g.addColorStop(0, 'rgba(28,12,8,0)'); g.addColorStop(1, 'rgba(28,12,8,1)'); c.fillStyle = g; c.fillRect(0, 505, W, H - 505); }
    for (const o of this.rain) { o.y += o.v; o.v += .16; o.a += .16; coin(c, o.x, o.y, o.r, o.a); } this.rain = this.rain.filter(o => o.y < o.e);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const x = (i * 71 + 20) % W, y = 372 + up + Math.abs(x - W / 2) * .2 + (i * 53 % 120), s = Math.max(0, Math.sin(T * .035 + i * 1.7)) * 11; if (s < 1) continue; c.fillStyle = 'rgba(255,250,210,.95)'; c.beginPath(); for (let j = 0; j < 8; j++) { const q = j * PI / 4, R = j % 2 ? s * .17 : s; c.lineTo(x + Math.sin(q) * R, y - Math.cos(q) * R); } c.fill(); } c.globalCompositeOperation = 'source-over';
  }
  stop() { this.run = false; }
}
