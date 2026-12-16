// 드래곤플라이 — 스토리 모드 (6 스테이지 × 20 라운드)
import { DRAGONS, TIERS, STAGES, ROUNDS, hpF, gOf, storyGun } from './data.js';
import { W, H, TAU, rnd, clamp, Base, drawBullet, stepBullet, castSpecials, drawDragon, SFX, mulberry, bar, heart, FONT, hexA } from './engine.js';
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export const BUFFS = {
  atk: { n: '공격력 증가', d: '모든 탄의 피해 +12%', c: '#ff6b6b', ic: '공', max: 10 },
  spd: { n: '공격 속도 증가', d: '발사 간격 10% 단축', c: '#4fa8ff', ic: '속', max: 6 },
  multi: { n: '탄수 증가', d: '나란히 쏘는 탄 +1발', c: '#f5b82e', ic: '탄', max: 4 },
  spread: { n: '여러 갈래', d: '양옆 대각선으로 2갈래 추가', c: '#b46bff', ic: '갈', max: 3 },
  maxhp: { n: '최대 체력 +1', d: '하트 한 칸이 늘고 한 칸 회복', c: '#ff7fae', ic: '♥', max: 3 },
  heal: { n: '체력 회복', d: '하트를 모두 채워요', c: '#5cc96a', ic: '+', max: 99 }
};

const PAL = [
  { body: '#f2b632', acc: '#3a2a10', eye: '#2b1a05', eb: '#ff6a2a', grd: ['#79c957', '#6cbc4d'] },
  { body: '#6f8f45', acc: '#2a3a1a', eye: '#e6ff6a', eb: '#a8ff3a', grd: ['#3c5638', '#34503a'] },
  { body: '#a8743e', acc: '#4a2c12', eye: '#ffe27a', eb: '#ff8a2a', grd: ['#e6b768', '#dcaa5c'] },
  { body: '#7fb7e6', acc: '#2f5f8f', eye: '#ffffff', eb: '#2f7fe0', grd: ['#eef6ff', '#e2eefa'] },
  { body: '#4a1a12', acc: '#ff7a2a', eye: '#ffd23f', eb: '#ffb02a', grd: ['#2e1410', '#3a1a12'] },
  { body: '#3a1f5a', acc: '#c56bff', eye: '#ff3b7a', eb: '#ff4fd8', grd: ['#0d0620', '#140a2c'] }
];
const ET = {
  grunt: { hp: 3, r: 18, sc: 100, g: 2 }, diver: { hp: 2, r: 15, sc: 120, g: 2 }, shooter: { hp: 6, r: 19, sc: 220, g: 4 },
  tank: { hp: 20, r: 28, sc: 500, g: 9 }, spinner: { hp: 11, r: 21, sc: 360, g: 6 }, sniper: { hp: 7, r: 17, sc: 300, g: 5 },
  splitter: { hp: 6, r: 20, sc: 200, g: 4 }, mini: { hp: 1.2, r: 11, sc: 50, g: 1 }, bomber: { hp: 9, r: 20, sc: 320, g: 6 }
};
const POOL = [
  ['grunt', 'grunt', 'diver', 'shooter', 'splitter'],
  ['grunt', 'diver', 'shooter', 'splitter', 'tank', 'grunt'],
  ['grunt', 'tank', 'tank', 'shooter', 'spinner', 'diver'],
  ['grunt', 'diver', 'sniper', 'shooter', 'tank', 'spinner'],
  ['grunt', 'bomber', 'shooter', 'tank', 'diver', 'spinner', 'bomber'],
  ['grunt', 'diver', 'shooter', 'tank', 'spinner', 'sniper', 'splitter', 'bomber']
];
// 보스: 중간 보스 패턴은 I(5라운드) 2개 → II(10) 3개 → III(15) 전부
const BOSS = [
  { mid: { draw: 'wasp', pats: ['fan3', 'summon', 'ring'] }, fin: { draw: 'griffin', pats: ['fan5', 'wall', 'spiral', 'summon'] } },
  { mid: { draw: 'toad', pats: ['lance', 'poison', 'fan5'] }, fin: { draw: 'hydra', pats: ['heads', 'spiral', 'hands', 'dark'] } },
  { mid: { draw: 'scorpion', pats: ['burst', 'fan7', 'ring'] }, fin: { draw: 'giant', pats: ['rocks', 'ring', 'fan3', 'sand'] } },
  { mid: { draw: 'golem', pats: ['icicle', 'ring', 'fan5'] }, fin: { draw: 'queen', pats: ['wall', 'column', 'spiral', 'icicle'] } },
  { mid: { draw: 'bat', pats: ['fan5', 'summon', 'ring', 'meteor'] }, fin: { draw: 'wyrm', pats: ['meteor', 'geyser', 'spiral3', 'fan7', 'homing'] } },
  { mid: { draw: 'jelly', pats: ['homing', 'ring', 'gravity'] }, fin: { draw: 'eye', pats: ['spiral', 'fan7', 'ring', 'gravity', 'homing', 'spiral3'] } }
];

/* ---------- 스테이지 배경 (위에서 내려다본 땅) ---------- */
class Ground {
  constructor(s) { this.s = s; this.d = []; this.p = []; for (let i = 0; i < 26; i++) this.add(rnd(-40, H)); for (let i = 0; i < 70; i++) this.p.push({ x: rnd(0, W), y: rnd(0, H), z: rnd(.3, 1) }); }
  add(y) { const s = this.s, r = Math.random(), o = { x: rnd(-20, W + 20), y, r: rnd(.7, 1.3), a: rnd(0, TAU) };
    o.k = [r < .5 ? 'flower' : r < .8 ? 'bush' : 'tree', r < .45 ? 'pool' : r < .8 ? 'reed' : 'log', r < .5 ? 'dune' : r < .75 ? 'rock' : r < .92 ? 'cactus' : 'bone', r < .5 ? 'pine' : r < .8 ? 'ice' : 'drift', r < .55 ? 'lava' : r < .85 ? 'crack' : 'rock', r < .5 ? 'isle' : r < .8 ? 'rift' : 'crystal'][s];
    o.sp = o.k === 'isle' ? rnd(.5, 1.1) : 1; this.d.push(o); }
  draw(c, T, spd, sx = 0) {
    const s = this.s, P = PAL[s], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.grd[0]); g.addColorStop(1, P.grd[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (s === 5) for (const q of this.p) { q.y += q.z * .8 * spd; if (q.y > H) { q.y = 0; q.x = rnd(0, W); } c.fillStyle = `rgba(230,210,255,${q.z * .7})`; c.fillRect(q.x, q.y, q.z * 2.2, q.z * 2.2); }
    if (s === 0 || s === 2) { c.fillStyle = s ? 'rgba(160,100,40,.12)' : 'rgba(40,110,30,.18)'; for (let i = 0; i < 6; i++) { const y = ((T * 1.5 * spd + i * 190) % (H + 200)) - 100; c.beginPath(); c.ellipse(W * (.2 + (i * .37) % .7), y, 150, 50, .2, 0, TAU); c.fill(); } }
    for (const o of this.d) { o.y += 1.6 * spd * o.sp; o.x += sx * .3; this.deco(c, o, T); }
    this.d = this.d.filter(o => o.y < H + 80); while (this.d.length < 26) this.add(rnd(-160, -40));
    if (s === 0) { c.fillStyle = 'rgba(0,0,0,.08)'; const y = (T * 2.4 * spd) % (H + 400) - 200; c.beginPath(); c.ellipse(W * .6, y, 140, 70, 0, 0, TAU); c.fill(); }
    if (s === 1) { for (let i = 0; i < 3; i++) { const y = (T * .7 + i * 340) % (H + 300) - 150, fg = c.createLinearGradient(0, y - 90, 0, y + 90); fg.addColorStop(0, 'rgba(220,235,220,0)'); fg.addColorStop(.5, 'rgba(220,235,220,.28)'); fg.addColorStop(1, 'rgba(220,235,220,0)'); c.fillStyle = fg; c.fillRect(0, y - 90, W, 180); } }
    if (s === 3) for (const q of this.p) { q.y += q.z * 2.4 * spd; q.x += Math.sin((T + q.z * 90) * .02) * .5 + sx * .8; if (q.y > H) { q.y = 0; q.x = rnd(0, W); } if (q.x < 0) q.x += W; if (q.x > W) q.x -= W; c.fillStyle = '#ffffffdd'; c.beginPath(); c.arc(q.x, q.y, q.z * 2.6, 0, TAU); c.fill(); }
    if (s === 4) { for (const q of this.p) { q.y -= q.z * 1.4; q.x += Math.sin((T + q.z * 70) * .03) * .4; if (q.y < 0) { q.y = H; q.x = rnd(0, W); } c.fillStyle = `rgba(255,${120 + q.z * 100 | 0},40,${q.z * .8})`; c.fillRect(q.x, q.y, 2.5, 2.5); } c.fillStyle = `rgba(255,80,20,${.05 + Math.sin(T * .03) * .03})`; c.fillRect(0, 0, W, H); }
  }
  deco(c, o, T) {
    const x = o.x, y = o.y, r = o.r;
    switch (o.k) {
      case 'flower': for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#fff' : '#ffe27a'; c.beginPath(); c.arc(x + Math.cos(i * 1.3) * 14 * r, y + Math.sin(i * 1.7) * 9 * r, 3.4, 0, TAU); c.fill(); } break;
      case 'bush': c.fillStyle = '#4f9a3a'; c.beginPath(); c.arc(x, y, 18 * r, 0, TAU); c.arc(x + 14 * r, y + 4, 13 * r, 0, TAU); c.fill(); c.fillStyle = '#6dbb4c'; c.beginPath(); c.arc(x - 4, y - 5, 9 * r, 0, TAU); c.fill(); break;
      case 'tree': c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x + 14, y + 14, 34 * r, 28 * r, 0, 0, TAU); c.fill(); c.fillStyle = '#2f7a2e'; c.beginPath(); c.arc(x, y, 32 * r, 0, TAU); c.fill(); c.fillStyle = '#45a03b'; c.beginPath(); c.arc(x - 8, y - 8, 20 * r, 0, TAU); c.fill(); break;
      case 'pool': c.fillStyle = '#1f3a38'; c.beginPath(); c.ellipse(x, y, 60 * r, 30 * r, o.a * .3, 0, TAU); c.fill(); c.fillStyle = '#3f7a4a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + (i - 1) * 22 * r, y + Math.sin(i + o.a) * 8, 6, .4, TAU - .4); c.fill(); } break;
      case 'reed': c.strokeStyle = '#7a8a3a'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + i * 5, y + 16); c.lineTo(x + i * 5 + Math.sin(T * .03 + i) * 4, y - 12); c.stroke(); } break;
      case 'log': c.fillStyle = '#5a3f22'; c.save(); c.translate(x, y); c.rotate(o.a); c.fillRect(-40 * r, -8, 80 * r, 16); c.restore(); break;
      case 'dune': c.strokeStyle = 'rgba(150,95,40,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y + 40, 70 * r, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); break;
      case 'rock': c.fillStyle = this.s === 4 ? '#1c0c08' : '#9a7a5a'; c.beginPath(); c.ellipse(x, y, 20 * r, 14 * r, o.a, 0, TAU); c.fill(); c.fillStyle = this.s === 4 ? '#3a1a12' : '#b8987a'; c.beginPath(); c.ellipse(x - 4, y - 4, 10 * r, 6 * r, o.a, 0, TAU); c.fill(); break;
      case 'cactus': c.fillStyle = '#3f8a3a'; c.beginPath(); c.arc(x, y, 12 * r, 0, TAU); c.fill(); c.strokeStyle = '#2a5a28'; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i) * 12 * r, y + Math.sin(i) * 12 * r); c.stroke(); } break;
      case 'bone': c.strokeStyle = '#f3ead0'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y + 4); c.stroke(); break;
      case 'pine': c.fillStyle = 'rgba(60,90,140,.2)'; c.beginPath(); c.ellipse(x + 12, y + 12, 24 * r, 20 * r, 0, 0, TAU); c.fill(); c.fillStyle = '#2f5a4a'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? 12 : 24; c.lineTo(x + Math.cos(a) * rr * r, y + Math.sin(a) * rr * r); } c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 7 * r, 0, TAU); c.fill(); break;
      case 'ice': c.fillStyle = 'rgba(150,200,240,.55)'; c.beginPath(); c.ellipse(x, y, 54 * r, 24 * r, o.a * .4, 0, TAU); c.fill(); c.strokeStyle = '#ffffffaa'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 20, y - 4); c.lineTo(x + 18, y + 6); c.stroke(); break;
      case 'drift': c.fillStyle = 'rgba(140,170,210,.25)'; c.beginPath(); c.ellipse(x, y, 70 * r, 18 * r, 0, 0, TAU); c.fill(); break;
      case 'lava': { const gl = .7 + Math.sin(T * .08 + o.a) * .3; c.strokeStyle = `rgba(255,${110 + 60 * gl | 0},20,${gl})`; c.lineWidth = 9 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 60, y - 20); c.quadraticCurveTo(x, y + 30, x + 60, y - 10); c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = 2.5; c.stroke(); break; }
      case 'crack': c.strokeStyle = '#ff6a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 20, y - 10); c.lineTo(x - 4, y + 2); c.lineTo(x + 6, y - 6); c.lineTo(x + 22, y + 10); c.stroke(); break;
      case 'isle': c.fillStyle = '#2a1840'; c.beginPath(); c.moveTo(x - 50 * r, y); c.lineTo(x + 50 * r, y); c.lineTo(x + 8, y + 60 * r); c.closePath(); c.fill(); c.fillStyle = '#4a2f6a'; c.beginPath(); c.ellipse(x, y, 52 * r, 12 * r, 0, 0, TAU); c.fill(); break;
      case 'rift': { const g = c.createRadialGradient(x, y, 2, x, y, 40 * r); g.addColorStop(0, 'rgba(255,120,255,.5)'); g.addColorStop(1, 'rgba(120,40,200,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 40 * r, 14 * r, o.a, 0, TAU); c.fill(); break; }
      case 'crystal': c.fillStyle = '#7a4fd0'; c.beginPath(); c.moveTo(x, y - 18 * r); c.lineTo(x + 8 * r, y); c.lineTo(x, y + 18 * r); c.lineTo(x - 8 * r, y); c.fill(); break;
    }
  }
}

/* =================================================================
   스토리 게임
   ================================================================= */
export class Story extends Base {
  // o: { dragon, stage(1~6), start(1/6/11/16), items, dname, onEnd, onHud, onPause, onChoice, cutin }
  constructor(cv, o) {
    super(cv); this.o = o; this.D = DRAGONS[o.dragon]; this.S = o.stage; this.si = o.stage - 1; this.P = PAL[this.si]; this.bg = new Ground(this.si);
    this.gun = storyGun(this.D); this.pvp = false; this.rng = Math.random;
    const it = o.items || {};
    this.bf = { atk: 0, spd: 0, multi: 0, spread: 0, maxhp: 0 };
    o.start = 1; // 스테이지는 항상 1라운드부터 20라운드까지 이어서
    if (it.power) { this.bf.atk++; this.bf.spd++; }
    this.pl = { x: W / 2, y: H - 150, vx: 0, vy: 0, tilt: 0, hp: this.D.hp + (it.heart ? 2 : 0), cd: 0, inv: 120, clone: 0, dir: -1, slow: 0 };
    this.pl.mhp = this.pl.hp; this.gauge = it.charge ? 100 : 20;
    this.pb = []; this.eb = []; this.E = []; this.items = []; this.hz = []; this.score = 0; this.round = o.start - 1; this.cleared = o.start - 1;
    this.boss = null; this.state = 'rest'; this.restT = 30; this.frozen = 0; this.dark = 0; this.wind = null; this.gimT = 300;
    this.spMul = 1;
    cv.onpointerdown = e => { if (this.state === 'end') return; this.pd = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    cv.onpointermove = e => { if (!this.pd) return; const r = cv.getBoundingClientRect(), k = W / r.width * 1.2; this.drag.dx += (e.clientX - this.pd.x) * k; this.drag.dy += (e.clientY - this.pd.y) * k; this.pd = { x: e.clientX, y: e.clientY }; };
    cv.onpointerup = cv.onpointercancel = () => { this.pd = null; };
  }
  get g() { return gOf(this.S, Math.max(1, this.round)); }
  get F() { return hpF(this.S, Math.max(1, this.round)); }
  get es() { return 2.1 + this.si * .32 + this.round * .03; }
  get rm() { return 1 + this.si * .14 + this.round * .012; }
  onKey(e) { if (e.code === 'KeyX' || e.code === 'KeyK') this.special(); if (e.code === 'KeyP' || e.code === 'Escape') this.o.onPause && this.o.onPause(); }
  // ---- 필살기용 world 인터페이스
  pos() { return this.pl; }
  targets() { return this.E.filter(e => !e.dead && e.y > -30); }
  hurt(o, x, y, r, amt, once, opt) { for (const e of this.E) { if (e.dead || (once && once.has(e))) continue; if ((e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) { if (once) once.add(e); if (opt && opt.slow) e.slow = opt.slow; this.hitE(e, amt); } } }
  clearB(o, fn) { this.eb = this.eb.filter(b => !fn(b)); }
  freeze(o, f) { this.frozen = f; }
  pull(o, x, y, R, s) { for (const e of this.E) { if (e.boss) continue; const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < R * 1.8 && d > 4) { e.x += dx / d * s; e.y += dy / d * s; } } }
  inv(o, f) { this.pl.inv = Math.max(this.pl.inv, f); }
  clone(o, f) { this.pl.clone = f; }
  spawn(o, l) { this.pb.push(...l); }
  special() { if (this.state === 'end' || this.state === 'choice' || this.gauge < 100) return; this.gauge = 0; this.spMul = (1 + .12 * this.bf.atk) * 1.4; castSpecials(this.D.sp, 'me', this, this.D, Math.random, this.o.cutin); }

  /* ---- 라운드 진행 ---- */
  nextRound() {
    this.round++; const r = this.round, boss = r % 5 === 0;
    this.kills = 0; this.quota = boss ? 6 + this.si : 8 + Math.floor(r * .5) + this.si; this.spawnT = 50; this.state = 'wave';
    this.banner = { t: `${this.S}-${r}`, s: r === 20 ? '최종 보스 라운드' : boss ? `중간 보스 라운드 ${['I', 'II', 'III'][r / 5 - 1]}` : STAGES[this.si].n, l: 120 };
    SFX.tone(660, .15, 'square', .04, 990);
  }
  roundClear() {
    this.cleared = this.round; this.state = 'rest'; this.restT = 110; this.eb = []; this.hz = [];
    const r = this.round;
    if (r >= ROUNDS) { this.state = 'end'; this.banner = { t: '스테이지 정복!', s: STAGES[this.si].n, l: 999 }; this.pl.inv = 999; setTimeout(() => this.o.onEnd({ cleared: this.cleared, score: this.score, done: true }), 2000); return; }
    this.banner = { t: `${this.S}-${r} 클리어!`, s: r % 5 === 0 ? '보상 버프를 골라요' : '', l: 90 };
    SFX.tone(523, .4, 'sine', .05, 1046);
    if (r % 5 === 0) this.later(70, () => this.offerChoice());
  }
  offerChoice() {
    const keys = Object.keys(BUFFS).filter(k => k === 'heal' ? this.pl.hp < this.pl.mhp : (this.bf[k] || 0) < BUFFS[k].max);
    const pick = []; while (pick.length < 3 && keys.length) pick.push(keys.splice(Math.floor(Math.random() * keys.length), 1)[0]);
    if (!pick.length) return; this.state = 'choice'; this.paused = true;
    this.o.onChoice(pick.map(k => ({ k, ...BUFFS[k], lv: this.bf[k] || 0 })), k => { this.applyBuff(k, true); this.paused = false; this.state = 'rest'; this.restT = 40; });
  }
  applyBuff(k, big) {
    const P = this.pl, B = BUFFS[k];
    if (k === 'heal') P.hp = P.mhp; else if (k === 'maxhp') { this.bf.maxhp++; P.mhp++; P.hp = Math.min(P.mhp, P.hp + 1); } else this.bf[k] = Math.min(B.max, this.bf[k] + 1);
    this.fx.ring(P.x, P.y, B.c, 80, 24, 6); this.fx.part(P.x, P.y, B.c, 16, 4, 26, 3); SFX.pick();
    this.pop = { t: B.n + (k in this.bf && k !== 'maxhp' ? ` Lv.${this.bf[k]}` : ''), c: B.c, l: 70 };
  }

  /* ---- 적 ---- */
  addE(type, x, y, o) {
    const d = ET[type], tough = this.si === 2 ? 1.5 : 1;
    const e = Object.assign({ type, x, y, t: 0, ft: 0, hp: d.hp * this.F * tough, r: d.r, sc: d.sc, g: d.g, fl: 0, slow: 0, ph: rnd(0, TAU), vx: 0, vy: 0 }, o);
    switch (type) {
      case 'grunt': e.x0 = x; e.vy = rnd(1.5, 2.3) + this.si * .12; e.rt = 140 / this.rm; break;
      case 'diver': e.vy = 3.2 + this.si * .2; e.ty = rnd(110, 280); break;
      case 'shooter': e.ty = rnd(90, 300); e.rt = Math.max(40, 100 / this.rm); break;
      case 'tank': e.rt = 115 / this.rm; e.vy = this.si === 2 ? .45 : .55; break;
      case 'spinner': e.ty = rnd(120, 330); e.rt = Math.max(46, 92 / this.rm); break;
      case 'sniper': e.ty = rnd(80, 230); e.aimT = 0; break;
      case 'splitter': e.vy = 1.1; e.x0 = x; break;
      case 'mini': e.vy = 2.6; break;
      case 'bomber': e.side = x < W / 2 ? 1 : -1; e.vx = 2.3 * e.side; e.y = rnd(90, 240); e.rt = 70 / this.rm; break;
    }
    e.mhp = e.hp; this.E.push(e); return e;
  }
  spawn1() {
    const pool = POOL[this.si], t = pool[Math.floor(Math.random() * pool.length)], x = rnd(50, W - 50);
    if (t === 'grunt' && Math.random() < .5) { const xx = rnd(100, W - 100); for (let i = 0; i < 4; i++) this.addE('grunt', xx, -30 - i * 46); return; }
    if (t === 'diver') { for (let i = -1; i <= 1; i++) this.addE('diver', clamp(x, 80, W - 80) + i * 38, -30 - Math.abs(i) * 26); return; }
    if (t === 'bomber') return void this.addE('bomber', Math.random() < .5 ? -30 : W + 30, 0);
    if (this.si === 5 && Math.random() < .3) { const side = Math.random() < .5 ? -30 : W + 30; for (let i = 0; i < 3; i++) this.addE('grunt', side, rnd(80, 300), { x0: null, vx: (side < 0 ? 1 : -1) * 2.6, vy: .8 }); return; }
    this.addE(t, x, -30);
  }
  addBoss() {
    const fin = this.round === 20, def = BOSS[this.si][fin ? 'fin' : 'mid'], lvl = fin ? 3 : this.round / 5;
    const hp = (fin ? 300 * (this.si === 5 ? 1.6 : 1) : 110 * (1 + (lvl - 1) * .15)) * this.F;
    const e = this.addE('grunt', W / 2, -150, { type: 'boss', boss: 1, fin, draw: def.draw, pats: fin ? def.pats : def.pats.slice(0, lvl + 1), hp, r: fin ? 72 : 58, sc: fin ? 8000 * this.S : 2500 * this.S, g: 30 });
    e.mhp = hp; e.ph = 0; this.boss = e;
    this.banner = { t: fin ? '최종 보스!' : '중간 보스!', s: fin ? STAGES[this.si].boss : `${STAGES[this.si].mid} ${['I', 'II', 'III'][lvl - 1]}`, l: 150 };
    SFX.tone(90, 1, 'sawtooth', .08, 60); this.shake = 12;
  }
  eshot(x, y, a, s, o) { this.eb.push(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 6 }, o)); }
  aim(e) { return Math.atan2(this.pl.y - e.y, this.pl.x - e.x); }
  upE(e, f) {
    const es = this.es; e.t += f; e.ft += f;
    switch (e.type) {
      case 'grunt': if (e.x0 == null) { e.x += e.vx * f; e.y += e.vy * f; } else { e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .05 + e.ph) * 44; } if (this.si >= 2 && e.ft >= e.rt && e.y > 50 && e.y < H * .6) { e.ft = 0; this.eshot(e.x, e.y, this.aim(e), es); } break;
      case 'diver': if (!e.go && e.y > e.ty) { e.go = 1; const a = this.aim(e); e.vx = Math.cos(a) * (4.6 + this.si * .3); e.vy = Math.sin(a) * (4.6 + this.si * .3); } e.x += e.vx * f; e.y += e.vy * f; break;
      case 'shooter': if (e.t < 560) e.y += (e.ty - e.y) * .03 * f; else e.y += 2.5 * f; e.x += Math.sin(e.t * .02) * .6 * f;
        if (e.ft >= e.rt && e.t < 560 && e.y > 20) { e.ft = 0; const a = this.aim(e), n = this.si >= 4 ? 3 : this.si >= 2 ? 2 : 1; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, a + (i - (n - 1) / 2) * .18, es * (this.si === 0 ? .8 : 1)); } break;
      case 'tank': e.y += e.vy * f; if (e.ft >= e.rt && e.y > 30) { e.ft = 0; const a = this.aim(e), n = this.si >= 4 ? 5 : 3; for (let i = 0; i < n; i++) this.eshot(e.x, e.y + 20, a + (i - (n - 1) / 2) * .24, es * .9, { r: 8 }); } break;
      case 'spinner': if (e.t < 620) e.y += (e.ty - e.y) * .03 * f; else e.y += 2 * f; if (e.ft >= e.rt && e.y > 40 && e.t < 620) { e.ft = 0; const n = 6 + this.si; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .05, es * .8); } break;
      case 'sniper': if (e.t < 460) e.y += (e.ty - e.y) * .04 * f; else e.y += 2.4 * f; if (e.t > 60 && e.t < 460) { e.aimT += f; if (e.aimT > 80) { e.aimT = 0; this.eshot(e.x, e.y, e.la, es * 2.5, { r: 5 }); } else if (e.aimT < 40) e.la = this.aim(e); } break;
      case 'splitter': e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .03) * 30; break;
      case 'mini': e.y += e.vy * f; e.x += clamp(this.pl.x - e.x, -1, 1) * .6 * f; break;
      case 'bomber': e.x += e.vx * f; e.y += Math.sin(e.t * .05) * .5; if (e.ft >= e.rt && e.x > 20 && e.x < W - 20) { e.ft = 0; this.eb.push({ x: e.x, y: e.y + 16, vx: 0, vy: 1.8, r: 9, k: 'bomb', t: 0 }); } if (e.x < -60 || e.x > W + 60) e.dead = 1; break;
      case 'boss': this.upBoss(e, f); break;
    }
  }
  upBoss(e, f) {
    if (e.y < 180) { e.y += 1.3 * f; return; }
    e.x = W / 2 + Math.sin(e.t * .011) * 140; e.y = 180 + Math.sin(e.t * .017) * 20;
    const rage = e.hp < e.mhp * .45, q = rage ? .7 : 1, pat = e.pats[Math.floor(e.t / 300) % e.pats.length];
    e.ph += f; const iv = { fan3: 40, fan5: 46, fan7: 52, ring: 70, spiral: 6, spiral3: 7, wall: 96, summon: 170, lance: 80, poison: 90, heads: 26, hands: 80, dark: 30, burst: 72, rocks: 14, sand: 30, icicle: 22, column: 70, geyser: 60, meteor: 40, homing: 60, gravity: 30 }[pat] * q;
    if (e.ph < iv) return; e.ph = 0;
    const es = this.es, a = this.aim(e), P = this.pl;
    const fan = n => { for (let i = 0; i < n; i++) this.eshot(e.x, e.y + 40, a + (i - (n - 1) / 2) * .16, es + .5); };
    switch (pat) {
      case 'fan3': fan(3); break; case 'fan5': fan(5); break; case 'fan7': fan(7); break;
      case 'ring': { const n = 14 + this.si * 3 + (rage ? 6 : 0); for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .02, es * .8, { r: 7 }); break; }
      case 'spiral': for (const o of [0, Math.PI]) this.eshot(e.x, e.y, e.t * .09 + o, es * .95); if (rage) this.eshot(e.x, e.y, -e.t * .09, es * .95); break;
      case 'spiral3': for (let k = 0; k < 3; k++) this.eshot(e.x, e.y, e.t * .07 + k * TAU / 3, es); break;
      case 'wall': { const gap = rnd(70, W - 70); for (let x = 15; x < W; x += 32) if (Math.abs(x - gap) > 58) this.eshot(x, -10, Math.PI / 2, es * .8, { r: 7, k: this.si === 3 ? 'ice' : null }); break; }
      case 'summon': for (let i = 0; i < 4; i++) this.addE(this.si >= 4 ? 'diver' : 'grunt', 70 + i * 130, -30); break;
      case 'lance': for (let i = 0; i < 7; i++) this.later(i * 4, () => this.eshot(e.x, e.y + 40, a, es * 1.6, { r: 6 })); break;
      case 'poison': this.hz.push({ k: 'puddle', x: clamp(P.x + rnd(-80, 80), 40, W - 40), y: -40, r: 36, vy: 1.6 }); break;
      case 'heads': for (const hx of [-90, 0, 90]) { const x = e.x + hx, y = e.y + 30; this.eshot(x, y, Math.atan2(P.y - y, P.x - x), es * 1.15); } break;
      case 'hands': this.hz.push({ k: 'hand', x: P.x, y: P.y, t: 0, warn: 50, act: 30, r: 34 }); break;
      case 'dark': this.dark = 300; break;
      case 'burst': for (let i = 0; i < 3; i++) this.later(i * 7, () => { const aa = this.aim(e); for (const o of [-.06, .06]) this.eshot(e.x, e.y + 30, aa + o, es * 2, { r: 5 }); }); break;
      case 'rocks': this.eb.push({ x: rnd(20, W - 20), y: -20, vx: 0, vy: es * 1.2, r: 15, k: 'rock' }); break;
      case 'sand': this.wind = { dir: Math.random() < .5 ? -1 : 1, t: 240 }; break;
      case 'icicle': this.hz.push({ k: 'icicle', x: Math.random() < .4 ? P.x : rnd(20, W - 20), t: 0, warn: 40 }); break;
      case 'column': this.hz.push({ k: 'col', x: clamp(P.x + rnd(-30, 30), 30, W - 30), t: 0, warn: 50, act: 26, w: 34, c: '#bfe6ff' }); break;
      case 'geyser': this.hz.push({ k: 'col', x: clamp(P.x + rnd(-40, 40), 30, W - 30), t: 0, warn: 46, act: 30, w: 40, c: '#ff7a1a' }); break;
      case 'meteor': this.hz.push({ k: 'met', x: clamp(P.x + rnd(-60, 60), 40, W - 40), y: clamp(P.y + rnd(-60, 60), 200, H - 80), t: 0, warn: 50, r: 56 }); break;
      case 'homing': for (const o of [-.6, .6]) this.eshot(e.x, e.y + 30, a + o, es * .7, { r: 9, ho: 1, life: 260 }); break;
      case 'gravity': this.hz.push({ k: 'well', x: rnd(80, W - 80), y: rnd(H * .45, H * .75), t: 0, life: 220, r: 60 }); e.ph = -200; break;
    }
    if (pat === 'dark' || pat === 'sand' || pat === 'gravity') e.ph = -300;
  }
  // 스테이지 기믹 (보스와 별개로 라운드가 진행될수록 자주)
  gimmick() {
    const r = this.round, P = this.pl;
    if (--this.gimT > 0) return;
    switch (this.si) {
      case 1: { const k = Math.random(); if (r >= 3 && k < .3 && !this.dark) { this.dark = 260; this.gimT = 520; this.banner = this.banner || { t: '', s: '안개가 짙어져요…', l: 80 }; }
        else if (k < .7) { this.hz.push({ k: 'puddle', x: rnd(40, W - 40), y: -40, r: 34, vy: 1.4 }); this.gimT = 260 - r * 6; }
        else if (r >= 6) { this.hz.push({ k: 'hand', x: P.x, y: P.y, t: 0, warn: 54, act: 30, r: 32 }); this.gimT = 300 - r * 5; } else this.gimT = 200; break; }
      case 2: if (r >= 3) { this.wind = { dir: Math.random() < .5 ? -1 : 1, t: 220 }; this.banner = this.banner || { t: '', s: '모래 폭풍이 몰아쳐요!', l: 80 }; } this.gimT = 900 - r * 18; break;
      case 3: if (r >= 2) { const n = 1 + Math.floor(r / 7); for (let i = 0; i < n; i++) this.hz.push({ k: 'icicle', x: i === 0 && Math.random() < .5 ? P.x : rnd(20, W - 20), t: 0, warn: 42 }); } this.gimT = 210 - r * 4; break;
      case 4: if (r >= 2) { if (Math.random() < .5) this.hz.push({ k: 'col', x: rnd(30, W - 30), t: 0, warn: 50, act: 30, w: 40, c: '#ff7a1a', up: 1 }); else this.hz.push({ k: 'met', x: rnd(40, W - 40), y: rnd(H * .4, H - 90), t: 0, warn: 54, r: 54 }); } this.gimT = 230 - r * 5; break;
      case 5: if (r >= 2) { this.hz.push({ k: 'well', x: rnd(80, W - 80), y: rnd(H * .4, H * .75), t: 0, life: 200, r: 60 }); if (Math.random() < .35) this.dark = 160; } this.gimT = 620 - r * 12; break;
      default: this.gimT = 9999;
    }
  }
  hitE(e, d) { if (e.dead) return; if (e.boss && e.y < 170) d *= .3; e.hp -= d; e.fl = 4; if (e.hp <= 0) this.killE(e); }
  killE(e) {
    e.dead = 1; const big = e.boss || e.type === 'tank'; this.score += Math.round(e.sc * (1 + this.g * .04)); this.gauge = Math.min(100, this.gauge + e.g); this.kills++;
    this.fx.part(e.x, e.y, this.P.acc, big ? 50 : 14, big ? 7 : 3.5, big ? 50 : 26, big ? 6 : 3.2); this.fx.ring(e.x, e.y, this.P.eb, e.r * 2.2, 20); this.fx.glow(e.x, e.y, this.P.eb, e.r * 2, 12); SFX.boom(big);
    if (e.type === 'splitter') for (let i = -1; i <= 1; i++) this.addE('mini', e.x + i * 18, e.y, { vy: 2.6 + Math.abs(i) * .3 });
    if (e.boss) { this.boss = null; this.shake = 26; this.flash = 14; this.eb = []; this.hz = []; for (let i = 0; i < 10; i++) this.drop(e.x + rnd(-80, 80), e.y + rnd(-50, 50), 'gem'); this.drop(e.x, e.y, 'heal'); this.later(60, () => this.roundClear()); return; }
    const r = Math.random(), rate = e.type === 'tank' ? .4 : e.type === 'mini' ? .01 : .06;
    if (r < rate) { const ks = ['atk', 'atk', 'spd', 'spd', 'multi', 'spread', 'heal', 'maxhp'].filter(k => k === 'heal' ? true : this.bf[k] < BUFFS[k].max); this.drop(e.x, e.y, ks[Math.floor(Math.random() * ks.length)] || 'gem'); }
    else if (r < .32) this.drop(e.x, e.y, 'gem');
  }
  drop(x, y, k) { this.items.push({ x, y, k, vy: -1.5, t: 0 }); }
  chain(from, n, dmg) { let cur = from; const hit = new Set([from]); for (let i = 0; i < n; i++) { let b = null, bd = 160 * 160; for (const e of this.E) { if (e.dead || hit.has(e)) continue; const d = d2(cur, e); if (d < bd) { bd = d; b = e; } } if (!b) break; this.fx.bolt(cur.x, cur.y, b.x, b.y, '#dfe6ff', 8); this.hitE(b, dmg * .8); hit.add(b); cur = b; } }
  hurtMe() {
    const P = this.pl; if (P.inv > 0 || this.state === 'end') return;
    P.hp--; P.inv = 110; this.shake = 14; this.flash = 6; this.fx.part(P.x, P.y, this.D.c1, 20, 4, 30, 3.5); SFX.hurt(); this.eb = this.eb.filter(b => d2(b, P) > 120 * 120);
    if (P.hp <= 0) { this.state = 'end'; this.fx.part(P.x, P.y, this.D.c1, 60, 6, 60, 5); SFX.boom(true); setTimeout(() => this.o.onEnd({ cleared: this.cleared, score: this.score, done: false }), 1500); }
  }
  // 한 발 기본 + 버프(탄수·여러 갈래·피해·속도)
  fire() {
    const P = this.pl, D = this.D, w = D.w, B = this.bf, G = this.gun;
    const dm = G.dmg * (1 + .12 * B.atk), n = 1 + B.multi, angs = [0]; for (let k = 1; k <= B.spread; k++) angs.push(-.2 * k, .2 * k);
    const shoot = (x0, y0, mul) => { for (const a0 of angs) for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 13, a = a0 + (w.flame ? rnd(-.15, .15) : 0), v = w.v * (w.flame ? rnd(.85, 1.15) : 1);
      this.pb.push({ x: x0 + off * Math.cos(a0), y: y0 - 34, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, r: w.sz, d: dm * mul * (n > 1 ? .8 : 1) * (a0 ? .6 : 1),
        st: w.st, c1: D.c1, c2: D.c2, pr: w.pr || 0, ho: w.ho || 0, sl: w.sl || 0, ch: w.ch || 0, ex: w.ex || 0, wa: w.wa || 0, ph: i * 1.7, bo: w.bo || 0, li: w.li || 170, ml: w.li || 170, age: 0, a: rnd(0, TAU), grow: w.flame ? .5 : 0, fl: !!w.flame, hit: null }); } };
    shoot(P.x, P.y, 1); if (P.clone > 0) for (const ox of [-72, 72]) shoot(P.x + ox, P.y + 26, .5);
    this.fx.glow(P.x, P.y - 44, D.c1, 22, 5); if (this.T % 10 === 0) SFX.shot(w.st);
  }
  tick() {
    const P = this.pl; if (this.banner && --this.banner.l <= 0) this.banner = null; if (this.pop && --this.pop.l <= 0) this.pop = null;
    if (this.frozen > 0) this.frozen--; if (this.dark > 0) this.dark--; if (this.wind && --this.wind.t <= 0) this.wind = null;
    if (this.state === 'rest') { if (--this.restT <= 0) this.nextRound(); }
    if (this.state !== 'end') {
      const { mx, my } = this.moveVec(), sp = this.D.spd * (P.slow > 0 ? .5 : 1), ox = P.x;
      if (this.si === 3) { P.vx = P.vx * .93 + (mx * sp * .07) + this.drag.dx * .1; P.vy = P.vy * .93 + (my * sp * .07) + this.drag.dy * .1; P.x += P.vx + this.drag.dx * .5; P.y += P.vy + this.drag.dy * .5; }
      else { P.x += mx * sp + this.drag.dx; P.y += my * sp + this.drag.dy; }
      if (this.wind) P.x += this.wind.dir * 1.7;
      this.drag.dx = this.drag.dy = 0; P.x = clamp(P.x, 26, W - 26); P.y = clamp(P.y, 110, H - 70);
      P.tilt += (clamp((P.x - ox) / 8, -1, 1) * .28 - P.tilt) * .2; if (P.inv > 0) P.inv--; if (P.clone > 0) P.clone--; if (P.slow > 0) P.slow--;
      if (--P.cd <= 0) { this.fire(); P.cd = Math.max(3, Math.round(this.gun.rate * Math.pow(.9, this.bf.spd))); }
      this.gauge = Math.min(100, this.gauge + .03);
    }
    if (this.state === 'wave') {
      this.gimmick();
      if (!this.boss) {
        if (this.kills < this.quota && --this.spawnT <= 0) { this.spawn1(); this.spawnT = Math.max(20, 64 - this.round * 1.3 - this.si * 3) + rnd(0, 22); }
        if (this.kills >= this.quota) { if (this.round % 5 === 0) { if (this.kills < 9999) { this.kills = 99999; this.later(50, () => this.addBoss()); } } else if (!this.E.some(e => !e.dead && e.y > 0)) this.roundClear(); }
      } else if (this.T % 200 === 0 && this.boss.y > 150 && this.si < 5) this.addE('grunt', rnd(40, W - 40), -30);
    }
    // 궤도체
    const orb = this.D.w.orb, m = TIERS[this.D.tier].m;
    if (orb && this.state !== 'end') for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU, x = P.x + Math.cos(a) * 58, y = P.y + Math.sin(a) * 58;
      for (const e of this.E) if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + 12) ** 2) this.hitE(e, .15 * m);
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
      if (!e.boss && (e.y > H + 60 || (e.type !== 'bomber' && (e.x < -90 || e.x > W + 90)))) { e.dead = 1; continue; }
      if (this.state !== 'end' && d2(e, P) < (e.r + 12) ** 2) { this.hurtMe(); if (!e.boss) this.hitE(e, 6 * this.gun.dmg); }
    }
    this.E = this.E.filter(e => !e.dead);
    // 적 탄
    const fz = this.frozen > 0 ? .12 : 1, wx = this.wind ? this.wind.dir * .5 : 0;
    for (const b of this.eb) {
      if (b.ho && b.life > 0) { b.life--; const a = Math.atan2(P.y - b.y, P.x - b.x), ca = Math.atan2(b.vy, b.vx); let da = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)); const s = Math.hypot(b.vx, b.vy), na = ca + clamp(da, -.03, .03); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; }
      b.x += (b.vx + wx) * fz; b.y += b.vy * fz;
      if (b.k === 'bomb' && ++b.t > 55) { b.dead = 1; for (let i = 0; i < 8; i++) this.eshot(b.x, b.y, i / 8 * TAU, this.es * .8); this.fx.glow(b.x, b.y, this.P.eb, 40, 10); continue; }
      if (this.state !== 'end' && !b.dead && d2(b, P) < (b.r * .8 + 5) ** 2) { b.dead = 1; this.hurtMe(); }
    }
    this.eb = this.eb.filter(b => !b.dead && b.y < H + 30 && b.y > -60 && b.x > -40 && b.x < W + 40);
    // 함정·기믹
    for (const z of this.hz) {
      z.t = (z.t || 0) + 1;
      if (z.k === 'col') { if (z.t > z.warn && z.t < z.warn + z.act && Math.abs(P.x - z.x) < z.w / 2 + 6) this.hurtMe(); z.done = z.t >= z.warn + z.act; }
      else if (z.k === 'met') { if (z.t === z.warn) { this.fx.part(z.x, z.y, '#ff8a2a', 18, 6, 30, 5); this.fx.ring(z.x, z.y, '#ffd23f', z.r * 1.3, 20, 6); SFX.boom(false); this.shake = Math.max(this.shake, 6); if (d2(z, P) < (z.r + 8) ** 2) this.hurtMe(); } z.done = z.t >= z.warn + 4; }
      else if (z.k === 'puddle') { z.y += z.vy; if (d2(z, P) < (z.r * .8) ** 2) { P.slow = 60; this.hurtMe(); } z.done = z.y > H + 60; }
      else if (z.k === 'hand') { if (z.t > z.warn && z.t < z.warn + z.act && d2(z, P) < (z.r + 8) ** 2) this.hurtMe(); z.done = z.t >= z.warn + z.act; }
      else if (z.k === 'icicle') { if (z.t === z.warn) this.eb.push({ x: z.x, y: -20, vx: 0, vy: 11 + this.si, r: 8, k: 'ice' }); z.done = z.t >= z.warn; }
      else if (z.k === 'well') { const dx = z.x - P.x, dy = z.y - P.y, d = Math.hypot(dx, dy); if (d < 320 && d > 6 && this.state !== 'end') { P.x += dx / d * 1.25; P.y += dy / d * 1.25; } if (d < 26) this.hurtMe(); z.done = z.t >= z.life; }
    }
    this.hz = this.hz.filter(z => !z.done);
    // 아이템
    for (const it of this.items) { it.t++; it.vy = Math.min(it.vy + .06, 1.8); it.y += it.vy;
      if (this.state !== 'end') { const d = d2(it, P); if (d < 120 * 120) { const a = Math.atan2(P.y - it.y, P.x - it.x); it.x += Math.cos(a) * 6; it.y += Math.sin(a) * 6; }
        if (d < 34 * 34) { it.dead = 1; if (it.k === 'gem') { this.score += 50; this.gauge = Math.min(100, this.gauge + 1); SFX.tone(1320, .06, 'sine', .025); } else this.applyBuff(it.k); } } }
    this.items = this.items.filter(i => !i.dead && i.y < H + 20);
    this.stepSpecials();
    this.o.onHud && this.T % 6 === 0 && this.o.onHud({ ready: this.gauge >= 100 });
  }

  /* ---- 그리기 ---- */
  render() {
    const c = this.c, P = this.pl; c.save(); if (this.shake) c.translate(rnd(-this.shake, this.shake) * .5, rnd(-this.shake, this.shake) * .5);
    this.bg.draw(c, this.T, this.paused ? 0 : 1, this.wind ? this.wind.dir * 3 : 0);
    for (const z of this.hz) this.drawHz(c, z, true);
    for (const it of this.items) this.drawItem(c, it);
    for (const e of this.E) e.boss ? this.drawBoss(c, e) : this.drawEnemy(c, e);
    for (const s of this.sx) s.d && s.d(c);
    for (const b of this.pb) drawBullet(c, b);
    if (this.state !== 'end' || P.hp > 0) {
      const orb = this.D.w.orb; if (orb) for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU; drawBullet(c, { x: P.x + Math.cos(a) * 58, y: P.y + Math.sin(a) * 58, vx: 0, vy: -1, r: 9, st: orb.st, c1: i % 2 && orb.st === 'sun' ? '#8fd0ff' : this.D.c1, c2: this.D.c2, a: this.T * .1, age: this.T, ph: 0, li: 1, ml: 1 }); }
      if (P.clone > 0) for (const ox of [-72, 72]) drawDragon(c, this.D.id, P.x + ox, P.y + 26, this.D.dw * .6, this.ms + 200, 0, .45);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(P.x + 22, P.y + 40, this.D.dw * .28, 11, 0, 0, TAU); c.fill();
      const blink = P.inv > 0 && P.inv < 200 && Math.floor(P.inv / 5) % 2 === 0;
      drawDragon(c, this.D.id, P.x, P.y, this.D.dw, this.ms, P.tilt, blink ? .35 : 1);
      c.fillStyle = '#fff'; c.strokeStyle = '#0008'; c.lineWidth = 1.5; c.beginPath(); c.arc(P.x, P.y - 2, 4, 0, TAU); c.fill(); c.stroke();
    }
    this.fx.draw(c);
    for (const z of this.hz) this.drawHz(c, z, false);
    // 어둠 (늪·심연)
    if (this.dark > 0) { const a = Math.min(1, this.dark / 40, (this.dark > 0 ? 1 : 0)), g = c.createRadialGradient(P.x, P.y, 90, P.x, P.y, 230);
      const col = this.si === 5 ? '18,4,30' : '8,16,10'; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${.9 * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (this.wind) { c.fillStyle = 'rgba(220,170,100,.22)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,230,190,.5)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = (i * 71 + this.T * 3) % H, x = ((this.T * 14 * this.wind.dir + i * 137) % (W + 200) + W + 200) % (W + 200) - 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x - this.wind.dir * 60, y); c.stroke(); } }
    // 적 탄은 어둠 위에 (공정하게 보이도록)
    const tint = this.frozen > 0 ? '#bfe2ff' : this.P.eb;
    for (const b of this.eb) this.drawEB(c, b, tint);
    c.restore();
    if (this.flash) { c.fillStyle = `rgba(255,255,255,${this.flash / 26})`; c.fillRect(0, 0, W, H); }
    this.hud(c);
  }
  drawEB(c, b, tint) {
    if (b.k === 'rock') { c.fillStyle = '#6a5040'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = '#a8805a'; c.beginPath(); c.arc(b.x - b.r * .3, b.y - b.r * .3, b.r * .4, 0, TAU); c.fill(); return; }
    if (b.k === 'ice') { c.save(); c.translate(b.x, b.y); c.fillStyle = '#e6f6ff'; c.strokeStyle = '#2f7fe0'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 18); c.lineTo(7, -10); c.lineTo(-7, -10); c.closePath(); c.fill(); c.stroke(); c.restore(); return; }
    if (b.k === 'bomb') { c.fillStyle = '#222'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = b.t % 10 < 5 ? '#ff3b3b' : '#ffd23f'; c.beginPath(); c.arc(b.x, b.y - b.r, 3.5, 0, TAU); c.fill(); return; }
    c.fillStyle = '#000000aa'; c.beginPath(); c.arc(b.x, b.y, b.r + 4.5, 0, TAU); c.fill();
    c.fillStyle = tint; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * .5, 0, TAU); c.fill();
  }
  drawHz(c, z, under) {
    if (z.k === 'puddle' && under) { c.fillStyle = 'rgba(90,160,40,.75)'; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * .7, 0, 0, TAU); c.fill(); c.fillStyle = '#c8ff6a'; for (let i = 0; i < 3; i++) { const t = (this.T * .05 + i) % 1; c.globalAlpha = 1 - t; c.beginPath(); c.arc(z.x + (i - 1) * 12, z.y - t * 10, 4 + t * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    if (z.k === 'col' && !under) { if (z.t < z.warn) { c.fillStyle = hexA(z.c, .1 + .14 * Math.abs(Math.sin(z.t * .3))); c.fillRect(z.x - z.w / 2, 0, z.w, H); c.strokeStyle = hexA(z.c, .7); c.setLineDash([8, 8]); c.strokeRect(z.x - z.w / 2, 0, z.w, H); c.setLineDash([]); }
      else { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = hexA(z.c, .85); c.fillRect(z.x - z.w / 2, 0, z.w, H); c.fillStyle = '#fff'; c.fillRect(z.x - z.w / 6, 0, z.w / 3, H); c.restore(); } }
    if (z.k === 'met' && !under && z.t < z.warn) { const k = 1 - z.t / z.warn; c.strokeStyle = `rgba(255,80,40,${.5 + .5 * Math.sin(z.t * .4)})`; c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,80,40,.15)'; c.fill(); const mx = z.x + 220 * k, my = z.y - 420 * k; c.fillStyle = '#5a2a12'; c.beginPath(); c.arc(mx, my, 16, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,140,40,.8)'; c.lineWidth = 9; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 50, my - 90); c.stroke(); }
    if (z.k === 'hand' && !under) { if (z.t < z.warn) { c.strokeStyle = `rgba(160,255,80,${.4 + .4 * Math.sin(z.t * .4)})`; c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.stroke(); }
      else { const k = Math.min(1, (z.t - z.warn) / 8); c.fillStyle = '#2f4a1f'; c.beginPath(); c.ellipse(z.x, z.y, z.r * k, z.r * .5 * k, 0, 0, TAU); c.fill(); c.strokeStyle = '#5a7a2a'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI * .9 + i * .45; c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x + Math.cos(a) * z.r * 1.2 * k, z.y + Math.sin(a) * z.r * 1.3 * k); c.stroke(); } } }
    if (z.k === 'icicle' && !under) { c.strokeStyle = 'rgba(47,127,224,.6)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(z.x, 0); c.lineTo(z.x, H); c.stroke(); c.setLineDash([]); c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(z.x - 8, 0); c.lineTo(z.x + 8, 0); c.lineTo(z.x, 22); c.fill(); }
    if (z.k === 'well' && under) { const a = Math.min(1, z.t / 20, (z.life - z.t) / 20); c.save(); c.translate(z.x, z.y); c.rotate(this.T * .08); c.globalAlpha = a; const g = c.createRadialGradient(0, 0, 4, 0, 0, z.r * 1.6); g.addColorStop(0, '#000'); g.addColorStop(.5, 'rgba(120,40,200,.7)'); g.addColorStop(1, 'rgba(120,40,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, z.r * 1.6, 0, TAU); c.fill(); c.strokeStyle = '#e0a0ff'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, z.r * (.5 + i * .3), i, i + 2.4); c.stroke(); } c.restore(); }
  }
  drawEnemy(c, e) {
    const P = this.P, s = this.si, fl = e.fl > 0 && this.T % 6 < 3, fz = this.frozen > 0 || e.slow > 0, body = fl ? '#ffffff' : fz ? '#a8cff0' : P.body, acc = fl ? '#fff' : P.acc, eye = fl ? '#fff' : P.eye;
    c.save(); c.translate(e.x, e.y); const t = e.t;
    switch (e.type) {
      case 'grunt': {
        if (s <= 1) { const w = Math.abs(Math.sin(t * .6)); c.fillStyle = 'rgba(255,255,255,.7)'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 13, -6, 12, 6 + w * 4, k * .5, 0, TAU); c.fill(); } c.fillStyle = body; c.beginPath(); c.ellipse(0, 2, 11, 15, 0, 0, TAU); c.fill(); c.fillStyle = acc; if (s === 0) { c.fillRect(-11, -2, 22, 4); c.fillRect(-10, 6, 20, 4); } c.beginPath(); c.arc(0, -12, 6, 0, TAU); c.fill(); c.fillStyle = eye === P.eye && s === 0 ? '#fff' : eye; c.fillRect(-4, -14, 3, 3); c.fillRect(1, -14, 3, 3); }
        else if (s <= 3) { const w = Math.sin(t * .3) * 10; c.fillStyle = body; c.beginPath(); c.moveTo(0, -8); c.lineTo(-30, -4 + w); c.lineTo(-10, 6); c.lineTo(0, 14); c.lineTo(10, 6); c.lineTo(30, -4 + w); c.closePath(); c.fill(); c.fillStyle = acc; c.beginPath(); c.arc(0, -8, 6, 0, TAU); c.fill(); c.fillStyle = eye; c.fillRect(-3, -10, 2, 2); c.fillRect(1, -10, 2, 2); }
        else { const w = Math.sin(t * .4) * 9; c.fillStyle = body; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 7, -2); c.lineTo(k * 30, -12 + w); c.lineTo(k * 23, 5 + w * .4); c.lineTo(k * 13, 2); c.lineTo(k * 9, 9); c.fill(); } c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.fillStyle = acc; c.beginPath(); c.moveTo(-9, -6); c.lineTo(-6, -17); c.lineTo(-2, -9); c.moveTo(9, -6); c.lineTo(6, -17); c.lineTo(2, -9); c.fill(); c.fillStyle = eye; c.fillRect(-7, -2, 5, 3); c.fillRect(2, -2, 5, 3); }
        break; }
      case 'diver': c.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2); c.fillStyle = body; c.beginPath(); c.moveTo(0, 20); c.lineTo(17, -11); c.lineTo(0, -4); c.lineTo(-17, -11); c.closePath(); c.fill(); c.strokeStyle = acc; c.lineWidth = 2; c.stroke(); c.fillStyle = eye; c.beginPath(); c.arc(0, 7, 3.4, 0, TAU); c.fill(); break;
      case 'shooter':
        if (s === 0) { c.fillStyle = '#f3ead0'; c.fillRect(-6, 0, 12, 16); c.fillStyle = fl ? '#fff' : '#e8463a'; c.beginPath(); c.arc(0, 2, 18, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; for (const [x, y] of [[-9, -6], [6, -9], [0, -2]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } }
        else if (s === 2) { c.fillStyle = fl ? '#fff' : '#3f8a3a'; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.fill(); c.strokeStyle = '#ffe9b8'; c.lineWidth = 1.5; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); c.stroke(); } c.fillStyle = '#ff6fa8'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
        else { const g = c.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, '#fff'); g.addColorStop(.45, fz ? '#a8cff0' : P.eb); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.fillStyle = '#1b1033'; c.beginPath(); c.ellipse(0, 1, 6, 8, 0, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 3, 2.8, 0, TAU); c.fill(); }
        break;
      case 'tank':
        if (s <= 2) { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(6, 8, 30, 34, 0, 0, TAU); c.fill(); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.strokeStyle = acc; c.lineWidth = 3; c.beginPath(); c.moveTo(k * 20, -10 + i * 12); c.lineTo(k * 34, -14 + i * 14 + Math.sin(t * .2 + i) * 3); c.stroke(); } c.fillStyle = s === 2 ? (fl ? '#fff' : '#c08a3a') : body; c.beginPath(); c.ellipse(0, 0, 24, 30, 0, 0, TAU); c.fill(); c.strokeStyle = acc; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 30); c.stroke(); c.fillStyle = acc; c.beginPath(); c.ellipse(0, 30, 10, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff44'; c.beginPath(); c.ellipse(-9, -10, 7, 12, 0, 0, TAU); c.fill(); }
        else { c.fillStyle = body; c.beginPath(); [[-28, -8], [-17, -26], [6, -29], [26, -15], [29, 8], [15, 27], [-13, 28], [-29, 13]].forEach(p => c.lineTo(p[0], p[1])); c.fill(); c.strokeStyle = acc; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-15, -4); c.lineTo(-4, 4); c.lineTo(6, -2); c.lineTo(16, 8); c.stroke(); c.fillStyle = eye; c.beginPath(); c.arc(0, -11, 5, 0, TAU); c.fill(); }
        bar(c, -26, -42, 52, 4, e.hp / e.mhp, P.eb); break;
      case 'spinner': c.rotate(e.t * .05); c.fillStyle = body; for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, -8); c.lineTo(6, -25); c.lineTo(-6, -25); c.fill(); } c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); break;
      case 'sniper': c.fillStyle = body; c.beginPath(); c.moveTo(0, 22); c.lineTo(14, -6); c.lineTo(0, -18); c.lineTo(-14, -6); c.closePath(); c.fill(); c.strokeStyle = acc; c.lineWidth = 2; c.stroke(); c.fillStyle = eye; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); break;
      case 'splitter': case 'mini': { const R = e.r; if (s === 0) { c.fillStyle = fl ? '#fff' : '#fffef2'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .01; c.beginPath(); c.arc(Math.cos(a) * R * .7, Math.sin(a) * R * .7, R * .38, 0, TAU); c.fill(); } c.fillStyle = '#c9b46a'; c.beginPath(); c.arc(0, 0, R * .3, 0, TAU); c.fill(); }
        else { const sq = 1 + Math.sin(t * .15) * .08; c.fillStyle = fl ? '#fff' : hexA(P.eb, .85); c.beginPath(); c.ellipse(0, 0, R * sq, R / sq, 0, 0, TAU); c.fill(); c.fillStyle = '#fff8'; c.beginPath(); c.arc(-R * .35, -R * .35, R * .25, 0, TAU); c.fill(); c.fillStyle = '#111'; c.fillRect(-R * .35, -R * .05, 3, 4); c.fillRect(R * .2, -R * .05, 3, 4); } break; }
      case 'bomber': { const w = Math.sin(t * .4) * 8; c.scale(e.side, 1); c.fillStyle = body; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-24, -18 + w); c.lineTo(-14, 2); c.fill(); c.beginPath(); c.moveTo(6, -6); c.lineTo(24, -18 + w); c.lineTo(14, 2); c.fill(); c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.fillStyle = eye; c.fillRect(2, -3, 5, 3); c.fillStyle = '#222'; c.beginPath(); c.arc(0, 15, 7, 0, TAU); c.fill(); break; }
    }
    c.restore();
    if (e.type === 'sniper' && e.aimT > 0 && e.aimT < 80 && e.t < 460) { c.strokeStyle = `rgba(255,60,60,${e.aimT / 100})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(e.la) * 1200, e.y + Math.sin(e.la) * 1200); c.stroke(); }
  }
  drawBoss(c, e) {
    const fl = e.fl > 0 && this.T % 6 < 2, fz = this.frozen > 0, t = e.t, a = this.aim(e), rage = e.hp < e.mhp * .45;
    const B = (n, col) => fl ? '#ffffff' : fz ? '#a8cff0' : col;
    c.save(); c.translate(e.x, e.y);
    if (rage) { c.fillStyle = `rgba(255,60,60,${.12 + .08 * Math.sin(t * .2)})`; c.beginPath(); c.arc(0, 0, e.r * 1.6, 0, TAU); c.fill(); }
    switch (e.draw) {
      case 'wasp': { const w = Math.abs(Math.sin(t * .7)); c.fillStyle = 'rgba(255,255,255,.75)'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 46, -20, 44, 18 + w * 10, k * .4, 0, TAU); c.fill(); } c.fillStyle = B(0, '#f2b632'); c.beginPath(); c.ellipse(0, 10, 32, 50, 0, 0, TAU); c.fill(); c.fillStyle = B(0, '#2b1a05'); for (let i = 0; i < 3; i++) c.fillRect(-30, -6 + i * 18, 60, 8); c.beginPath(); c.moveTo(-8, 56); c.lineTo(0, 78); c.lineTo(8, 56); c.fill(); c.beginPath(); c.arc(0, -42, 20, 0, TAU); c.fill(); c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(-8, -46, 6, 0, TAU); c.arc(8, -46, 6, 0, TAU); c.fill(); break; }
      case 'griffin': { const w = Math.sin(t * .12) * 16; c.fillStyle = B(0, '#d9a85a'); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 20, -10); c.quadraticCurveTo(k * 110, -70 + w, k * 150, -10 + w); c.lineTo(k * 120, 10 + w * .5); c.lineTo(k * 100, 0); c.lineTo(k * 80, 24); c.lineTo(k * 30, 20); c.fill(); } c.fillStyle = B(0, '#b07a3a'); c.beginPath(); c.ellipse(0, 20, 34, 50, 0, 0, TAU); c.fill(); c.fillStyle = B(0, '#fff8e8'); c.beginPath(); c.arc(0, -36, 26, 0, TAU); c.fill(); c.fillStyle = '#f5b82e'; c.beginPath(); c.moveTo(-8, -22); c.lineTo(0, -4); c.lineTo(8, -22); c.fill(); c.fillStyle = '#2b1a05'; c.beginPath(); c.arc(-9, -40, 4, 0, TAU); c.arc(9, -40, 4, 0, TAU); c.fill(); break; }
      case 'toad': { const sq = 1 + Math.sin(t * .1) * .05; c.fillStyle = B(0, '#4f7a2f'); for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 52, 34, 22, 14, k * .4, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(0, 10, 66 * sq, 52 / sq, 0, 0, TAU); c.fill(); c.fillStyle = B(0, '#c8e07a'); c.beginPath(); c.ellipse(0, 30, 40, 22, 0, 0, TAU); c.fill(); c.fillStyle = B(0, '#6f9a3f'); for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 30, -30, 18, 0, TAU); c.fill(); } c.fillStyle = '#ffe14a'; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 30, -30, 11, 0, TAU); c.fill(); } c.fillStyle = '#111'; for (const k of [-1, 1]) c.fillRect(k * 30 - 2, -38, 4, 16); c.fillStyle = '#2a3a1a'; for (const [x, y] of [[-20, 0], [24, 8], [0, -10], [-40, 20]]) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } break; }
      case 'hydra': for (const hx of [-90, 0, 90]) { const hy = 14 + Math.sin(t * .06 + hx) * 12; c.strokeStyle = B(0, '#3f6a2f'); c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 50); c.quadraticCurveTo(hx * .5, 0, hx, hy); c.stroke(); c.fillStyle = B(0, '#4f8a3a'); c.beginPath(); c.ellipse(hx, hy, 24, 30, 0, 0, TAU); c.fill(); c.fillStyle = '#d6ff4a'; c.beginPath(); c.arc(hx - 8, hy + 4, 4, 0, TAU); c.arc(hx + 8, hy + 4, 4, 0, TAU); c.fill(); } c.fillStyle = B(0, '#3f6a2f'); c.beginPath(); c.ellipse(0, 60, 70, 38, 0, 0, TAU); c.fill(); break;
      case 'scorpion': { c.fillStyle = B(0, '#a8743e'); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.strokeStyle = B(0, '#7a4f22'); c.lineWidth = 6; c.beginPath(); c.moveTo(k * 24, -4 + i * 16); c.lineTo(k * 56, 4 + i * 18 + Math.sin(t * .2 + i) * 4); c.stroke(); } for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 40, 46, 14, 24, k * .3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(k * 34, 66); c.lineTo(k * 30, 86); c.lineTo(k * 46, 72); c.fill(); } c.beginPath(); c.ellipse(0, 10, 32, 46, 0, 0, TAU); c.fill(); c.strokeStyle = B(0, '#7a4f22'); c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(0, -90, 30 + Math.sin(t * .1) * 10, -80); c.stroke(); c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(30 + Math.sin(t * .1) * 10, -80, 9, 0, TAU); c.fill(); c.fillStyle = '#2b1a05'; c.beginPath(); c.arc(-8, 40, 4, 0, TAU); c.arc(8, 40, 4, 0, TAU); c.fill(); break; }
      case 'giant': case 'golem': { const ice = e.draw === 'golem', base = ice ? '#9fcbee' : '#b58a5a', dark = ice ? '#5f8fbf' : '#7a5a3a', glow = ice ? '#e6f6ff' : '#ffb35a';
        c.fillStyle = B(0, base); c.beginPath(); [[-80, -20], [-60, -62], [-10, -78], [50, -66], [82, -20], [76, 40], [30, 70], [-40, 72], [-80, 36]].forEach(p => c.lineTo(p[0], p[1])); c.fill(); c.fillStyle = '#ffffff22'; c.beginPath(); c.moveTo(-60, -62); c.lineTo(-10, -78); c.lineTo(-20, -20); c.fill();
        for (const k of [-1, 1]) { c.fillStyle = B(0, dark); c.beginPath(); c.arc(k * 98, 10 + Math.sin(t * .05 + k) * 8, 28, 0, TAU); c.fill(); } c.strokeStyle = glow; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 10); c.lineTo(-10, 30); c.lineTo(20, 14); c.lineTo(50, 34); c.stroke(); c.fillStyle = glow; c.beginPath(); c.arc(-24, -24, 8, 0, TAU); c.arc(24, -24, 8, 0, TAU); c.fill(); break; }
      case 'queen': { c.fillStyle = B(0, '#bfe6ff'); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU + t * .01); c.beginPath(); c.moveTo(0, -30); c.lineTo(14, -96); c.lineTo(0, -120); c.lineTo(-14, -96); c.fill(); c.restore(); } const g = c.createRadialGradient(0, 0, 4, 0, 0, 54); g.addColorStop(0, '#fff'); g.addColorStop(1, '#6fb7ff'); c.fillStyle = fl ? '#fff' : g; c.beginPath(); c.moveTo(0, -56); c.lineTo(42, 0); c.lineTo(0, 60); c.lineTo(-42, 0); c.fill(); c.fillStyle = '#1d3f6e'; c.beginPath(); c.ellipse(-12, -4, 5, 8, 0, 0, TAU); c.ellipse(12, -4, 5, 8, 0, 0, TAU); c.fill(); break; }
      case 'bat': { const w = Math.sin(t * .15) * 20; c.fillStyle = B(0, '#5a1a12'); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 30, -10); c.lineTo(k * 150, -50 + w); c.lineTo(k * 130, 10 + w * .5); c.lineTo(k * 100, 0); c.lineTo(k * 80, 30); c.lineTo(k * 50, 20); c.fill(); } c.strokeStyle = '#ff7a2a'; c.lineWidth = 2; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 30, -10); c.lineTo(k * 130, 10 + w * .5); c.stroke(); } c.fillStyle = B(0, '#3a0e0a'); c.beginPath(); c.arc(0, 0, 48, 0, TAU); c.fill(); c.fillStyle = '#f5c451'; c.beginPath(); c.moveTo(-26, -44); c.lineTo(-18, -62); c.lineTo(-8, -50); c.lineTo(0, -66); c.lineTo(8, -50); c.lineTo(18, -62); c.lineTo(26, -44); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-20, -6, 12, 7); c.fillRect(8, -6, 12, 7); break; }
      case 'wyrm': { for (let i = 6; i >= 0; i--) { const y = 30 + i * 22, x = Math.sin(t * .06 + i * .7) * 26; c.fillStyle = B(0, i % 2 ? '#7a1e0e' : '#9a2a12'); c.beginPath(); c.arc(x, y, 34 - i * 3, 0, TAU); c.fill(); c.fillStyle = '#ffb02a'; c.beginPath(); c.arc(x, y - 10, 5, 0, TAU); c.fill(); } const w = Math.sin(t * .1) * 14; c.fillStyle = B(0, '#5a1208'); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 24, 0); c.lineTo(k * 130, -50 + w); c.lineTo(k * 110, 20); c.lineTo(k * 60, 30); c.fill(); } c.fillStyle = B(0, '#b0301a'); c.beginPath(); c.moveTo(-34, -10); c.lineTo(0, -70); c.lineTo(34, -10); c.lineTo(20, 26); c.lineTo(-20, 26); c.fill(); for (const k of [-1, 1]) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(k * 14, -46); c.lineTo(k * 34, -84); c.lineTo(k * 24, -40); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-12, -24, 5, 0, TAU); c.arc(12, -24, 5, 0, TAU); c.fill(); break; }
      case 'jelly': { const p = Math.sin(t * .08); c.fillStyle = B(0, 'rgba(197,107,255,.75)'); c.beginPath(); c.ellipse(0, -10, 60, 46 + p * 4, 0, Math.PI, 0); c.lineTo(60, -10); c.fill(); c.strokeStyle = B(0, '#c56bff'); c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x0 = -48 + i * 16; c.beginPath(); c.moveTo(x0, -8); for (let j = 1; j < 6; j++) c.lineTo(x0 + Math.sin(t * .1 + i + j) * 8, -8 + j * 16); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(-18, -26, 7, 0, TAU); c.arc(18, -26, 7, 0, TAU); c.fill(); c.fillStyle = '#ff3b7a'; c.beginPath(); c.arc(-18 + Math.cos(a) * 3, -26 + Math.sin(a) * 3, 3.5, 0, TAU); c.arc(18 + Math.cos(a) * 3, -26 + Math.sin(a) * 3, 3.5, 0, TAU); c.fill(); break; }
      case 'eye': { for (let i = 0; i < 8; i++) { const an = Math.PI * .15 + i / 7 * Math.PI * .7; c.strokeStyle = B(0, '#2b1840'); c.lineWidth = 9 - i % 2 * 3; c.lineCap = 'round'; c.beginPath(); let x = Math.cos(an) * 46, y = Math.sin(an) * 46; c.moveTo(x, y); for (let j = 1; j < 6; j++) { x += Math.cos(an) * 14 + Math.sin(t * .07 + i + j * .8) * 7; y += Math.sin(an) * 14; c.lineTo(x, y); } c.stroke(); }
        const g = c.createRadialGradient(-16, -18, 6, 0, 0, 70); g.addColorStop(0, fl ? '#fff' : '#6c3a8f'); g.addColorStop(1, '#1c0e2e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.fill(); c.fillStyle = '#f6e7ff'; c.beginPath(); c.ellipse(0, 4, 34, 25, 0, 0, TAU); c.fill(); c.fillStyle = rage ? '#ff2d55' : '#ff6f9a'; c.beginPath(); c.arc(Math.cos(a) * 14, 4 + Math.sin(a) * 9, 15, 0, TAU); c.fill(); c.fillStyle = '#120818'; c.beginPath(); c.ellipse(Math.cos(a) * 16, 4 + Math.sin(a) * 10, 5, 11, 0, 0, TAU); c.fill(); break; }
    }
    c.restore();
  }
  drawItem(c, it) {
    const b = Math.sin(it.t * .12) * 2; c.save(); c.translate(it.x, it.y + b);
    if (it.k === 'gem') { c.rotate(it.t * .05); c.fillStyle = '#8ff0ff'; c.strokeStyle = '#1f6f8a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 0); c.lineTo(0, 8); c.lineTo(-6, 0); c.closePath(); c.fill(); c.stroke(); }
    else { const B = BUFFS[it.k]; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(0, 0, 21 + Math.sin(it.t * .2) * 2, 0, TAU); c.fill(); c.fillStyle = B.c; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `17px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(B.ic, 0, 1); }
    c.restore();
  }
  hud(c) {
    const P = this.pl; c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, 0, W, 50);
    c.textBaseline = 'middle'; c.font = `26px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#ffd86b'; c.fillText(Math.floor(this.score).toLocaleString('ko-KR'), 14, 26);
    c.textAlign = 'center'; c.font = `21px ${FONT}`; c.fillStyle = '#fff'; c.fillText(`${this.S}-${Math.max(1, this.round)}`, W / 2 - 20, 26);
    { const sp = Math.min(26, 170 / P.mhp); for (let i = 0; i < P.mhp; i++) heart(c, W - 18 - i * sp, 26, Math.min(20, sp * .86), i < P.hp); }
    // 버프 표시
    let bx = 10; c.font = `14px ${FONT}`; c.textAlign = 'center';
    for (const k of ['atk', 'spd', 'multi', 'spread']) { const lv = this.bf[k]; if (!lv) continue; const B = BUFFS[k]; c.fillStyle = B.c; c.beginPath(); c.arc(bx + 12, 66, 11, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillText(B.ic, bx + 12, 67); c.textAlign = 'left'; c.fillStyle = '#fff'; c.strokeStyle = '#0009'; c.lineWidth = 3; c.strokeText('×' + lv, bx + 26, 67); c.fillText('×' + lv, bx + 26, 67); c.textAlign = 'center'; bx += 56; }
    if (this.boss) { bar(c, 90, 86, W - 180, 10, this.boss.hp / this.boss.mhp, '#ff6f9a'); c.font = `15px ${FONT}`; c.fillStyle = '#fff'; c.strokeStyle = '#000a'; c.lineWidth = 3; const n = this.boss.fin ? STAGES[this.si].boss : STAGES[this.si].mid; c.strokeText(n, W / 2, 108); c.fillText(n, W / 2, 108); }
    else if (this.state === 'wave' && this.round % 5) { bar(c, W - 150, 62, 136, 6, this.kills / this.quota, '#ffd86b', '#ffffff33'); }
    const gy = H - 30; c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, gy - 18, W, 48); bar(c, 120, gy - 6, W - 240, 12, this.gauge / 100, this.gauge >= 100 ? '#ffd86b' : this.D.c1, '#ffffff22');
    c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(this.o.dname || this.D.name, 12, gy); c.textAlign = 'right'; c.fillStyle = this.gauge >= 100 ? '#ffd86b' : '#ccc'; c.fillText(this.gauge >= 100 ? '필살기 준비!' : '필살기', W - 12, gy);
    c.textAlign = 'center';
    if (this.pop) { const a = Math.min(1, this.pop.l / 20); c.globalAlpha = a; c.font = `22px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#000a'; c.strokeText(this.pop.t, P.x, P.y - 80 - (70 - this.pop.l) * .4); c.fillStyle = this.pop.c; c.fillText(this.pop.t, P.x, P.y - 80 - (70 - this.pop.l) * .4); c.globalAlpha = 1; }
    if (this.banner) { const a = Math.min(1, this.banner.l / 30); c.globalAlpha = a; if (this.banner.t) { c.font = `56px ${FONT}`; c.lineWidth = 8; c.strokeStyle = '#1b3a14'; c.strokeText(this.banner.t, W / 2, H * .38); c.fillStyle = '#ffe27a'; c.fillText(this.banner.t, W / 2, H * .38); }
      if (this.banner.s) { c.font = `24px ${FONT}`; c.lineWidth = 6; c.strokeStyle = '#1b3a14'; c.strokeText(this.banner.s, W / 2, H * .38 + 50); c.fillStyle = '#fff'; c.fillText(this.banner.s, W / 2, H * .38 + 50); } c.globalAlpha = 1; }
  }
}
