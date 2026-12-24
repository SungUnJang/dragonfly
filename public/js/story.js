// 드래곤플라이 — 스토리 모드 (6 스테이지 × 20 라운드, 들어가면 1라운드부터 20라운드까지 이어서)
import { DRAGONS, TIERS, STAGES, ROUNDS, hpF, gOf, storyGun, TSCALE, CHAL, chR, chF } from './data.js';
import { FINAL } from './final.js';
import { SKY, HIDDEN } from './sky.js';
import { W, H, TAU, rnd, clamp, Base, drawBullet, stepBullet, castSpecials, drawDragon, SFX, bar, heart, FONT, hexA, mulberry } from './engine.js';
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export const BUFFS = {
  atk: { n: '공격력 증가', d: '모든 탄의 피해 +12%', c: '#ff6b6b', ic: '공', max: 10 },
  spd: { n: '공격 속도 증가', d: '발사 간격 10% 단축', c: '#4fa8ff', ic: '속', max: 6 },
  multi: { n: '탄수 증가', d: '나란히 쏘는 탄 +1발', c: '#f5b82e', ic: '탄', max: 4 },
  heal: { n: '최대 체력 +1', d: '최대 체력이 1 늘고 하트를 한 칸 회복해요', c: '#5cc96a', ic: '+', max: 99 }
};
const UP = ['atk', 'spd', 'multi'];
const ORBW = { atk: 1, spd: 1, multi: 2 }; // 강화 오브가 나올 비율: 탄수가 2배 더 잘 나와요

const PAL = [
  { body: '#f2b632', acc: '#3a2a10', eye: '#2b1a05', eb: '#ff5a2a', grd: ['#79c957', '#6cbc4d'] },
  { body: '#6f8f45', acc: '#2a3a1a', eye: '#e6ff6a', eb: '#a8ff3a', grd: ['#3c5638', '#34503a'] },
  { body: '#a8743e', acc: '#4a2c12', eye: '#ffe27a', eb: '#ff7a1a', grd: ['#e6b768', '#dcaa5c'] },
  { body: '#7fb7e6', acc: '#2f5f8f', eye: '#ffffff', eb: '#2f6fe0', grd: ['#eef6ff', '#e2eefa'] },
  { body: '#4a1a12', acc: '#ff7a2a', eye: '#ffd23f', eb: '#ffb02a', grd: ['#2e1410', '#3a1a12'] },
  { body: '#3a1f5a', acc: '#c56bff', eye: '#ff3b7a', eb: '#ff4fd8', grd: ['#0d0620', '#140a2c'] },
  null,
  { body: '#2a3a8a', acc: '#7fd0ff', eye: '#ffffff', eb: '#7fe0ff', grd: ['#02040f', '#0a1236'] }, // 8스테이지 별빛의 궤도
  { body: '#8a6a5a', acc: '#ffb35a', eye: '#ffe27a', eb: '#ff8a3a', grd: ['#0c0618', '#2a1230'] }, // 9스테이지 소행성 지대
  { body: '#3a7a8a', acc: '#9fffe0', eye: '#ffffff', eb: '#7fe8d8', grd: ['#020812', '#0a2036'] }, // 10스테이지 오로라 성운
  { body: '#8a94b8', acc: '#dfe8ff', eye: '#ffffff', eb: '#ffc24a', grd: ['#05060f', '#141a38'] }, // 11스테이지 일식의 경계
  { body: '#3a2a66', acc: '#b48aff', eye: '#ff3a4a', eb: '#ff4a5a', grd: ['#05040f', '#0b0a24'] } // 12스테이지 은하의 종착점
];
PAL[6] = { body: '#ffcf4a', acc: '#fff0b0', eye: '#3fe0a8', eb: '#ff5a7a', grd: ['#2f86dc', '#dff3ff'] }; // 7스테이지(히든) 하늘섬
// 10스테이지 두 색: 0 = 초록(동그라미), 1 = 보라(마름모)
const Q = ['#3dffa0', '#c46bff'], QD = ['#0b5a3a', '#3f1470'];
const ET = {
  grunt: { hp: 3, r: 18, sc: 100, g: 2 }, diver: { hp: 2.2, r: 16, sc: 120, g: 2 }, shooter: { hp: 7, r: 20, sc: 220, g: 4 },
  tank: { hp: 24, r: 29, sc: 500, g: 9 }, spinner: { hp: 12, r: 22, sc: 360, g: 6 }, sniper: { hp: 8, r: 18, sc: 300, g: 5 },
  splitter: { hp: 7, r: 21, sc: 200, g: 4 }, mini: { hp: 1.3, r: 12, sc: 50, g: 1 }, bomber: { hp: 10, r: 20, sc: 320, g: 6 },
  knight: { hp: 3.4, r: 24, sc: 400, g: 6 }, // 11스테이지 창기사
  roid: { hp: 6, r: 30, sc: 120, g: 1 }, mega: { hp: 1, r: 265, sc: 3000, g: 0 }, bh: { hp: 1, r: 30, sc: 2500, g: 20 } // 9스테이지 소행성 (mega는 필살기를 써야 부술 만큼 단단해요)
};
const POOL = [
  ['grunt', 'grunt', 'diver', 'shooter', 'splitter', 'tank'],
  ['grunt', 'diver', 'shooter', 'splitter', 'tank', 'grunt', 'spinner'],
  ['grunt', 'tank', 'tank', 'shooter', 'spinner', 'diver', 'sniper'],
  ['grunt', 'diver', 'sniper', 'shooter', 'tank', 'spinner'],
  ['grunt', 'bomber', 'shooter', 'tank', 'diver', 'spinner', 'bomber'],
  ['grunt', 'diver', 'shooter', 'tank', 'spinner', 'sniper', 'splitter', 'bomber'],
  null,
  ['grunt', 'grunt', 'diver', 'shooter', 'tank', 'sniper', 'bomber', 'spinner'],
  ['grunt', 'grunt', 'diver', 'shooter', 'shooter', 'tank', 'sniper', 'bomber'],
  ['grunt', 'grunt', 'diver', 'shooter', 'shooter', 'tank', 'spinner', 'sniper'],
  ['grunt', 'grunt', 'diver', 'shooter', 'tank', 'knight', 'knight'],
  ['grunt', 'diver', 'shooter']
];
POOL[6] = POOL[5];
// 스테이지별 몬스터 모습
const KIND = [
  { grunt: 'bee', diver: 'sparrow', shooter: 'mushroom', tank: 'beetle', splitter: 'dandelion', mini: 'seed', spinner: 'ladybug', sniper: 'mushroom', bomber: 'bee' },
  { grunt: 'mosquito', diver: 'frog', shooter: 'wisp', tank: 'turtle', splitter: 'slime', mini: 'slimelet', spinner: 'lily', sniper: 'wisp', bomber: 'mosquito' },
  { grunt: 'vulture', diver: 'sandwasp', shooter: 'cactus', tank: 'scarab', spinner: 'dustdevil', sniper: 'cactus', splitter: 'slime', mini: 'slimelet', bomber: 'vulture' },
  { grunt: 'owl', diver: 'icebat', shooter: 'snowspirit', tank: 'icegolem', sniper: 'icecrystal', spinner: 'snowflake', splitter: 'slime', mini: 'slimelet', bomber: 'owl' },
  { grunt: 'firebat', diver: 'emberbird', shooter: 'magma', tank: 'lavagolem', bomber: 'imp', spinner: 'flamewheel', sniper: 'magma', splitter: 'magma', mini: 'slimelet' },
  { grunt: 'voidimp', diver: 'manta', shooter: 'eyeorb', tank: 'knight', spinner: 'rift', sniper: 'lens', splitter: 'voidslime', mini: 'slimelet', bomber: 'voidimp' },
  null,
  { grunt: 'ufo', diver: 'comet', shooter: 'eyeorb', tank: 'asteroid', spinner: 'rift', sniper: 'lens', splitter: 'voidslime', mini: 'slimelet', bomber: 'ufo' },
  { grunt: 'rockling', diver: 'comet', shooter: 'rockcrab', tank: 'geode', spinner: 'rift', sniper: 'minedrone', splitter: 'voidslime', mini: 'slimelet', bomber: 'minedrone' },
  { grunt: 'wispling', diver: 'auray', shooter: 'bell', tank: 'prism', spinner: 'starflake', sniper: 'lantern', splitter: 'voidslime', mini: 'slimelet', bomber: 'auray' },
  { grunt: 'mrabbit', diver: 'crescent', shooter: 'moonmage', tank: 'moongolem', spinner: 'rift', sniper: 'lens', splitter: 'voidslime', mini: 'slimelet', bomber: 'crescent', knight: 'mknight' },
  { grunt: 'voidimp', diver: 'manta', shooter: 'eyeorb', tank: 'knight', spinner: 'rift', sniper: 'lens', splitter: 'voidslime', mini: 'slimelet', bomber: 'voidimp' }
];
KIND[6] = KIND[5];
// 보스 패턴: 중간 보스는 I(5라운드) 3개 → II(10) 4개 → III(15) 전부, 최종 보스는 전부
const BOSS = [
  { mid: { draw: 'wasp', pats: ['fan3', 'summon', 'ring', 'curve', 'accel'] }, fin: { draw: 'griffin', pats: ['fan5', 'wall', 'spiral', 'summon', 'curve', 'flower', 'accel'] } },
  { mid: { draw: 'toad', pats: ['lance', 'poison', 'fan5', 'split', 'curve'] }, fin: { draw: 'hydra', pats: ['heads', 'spiral', 'hands', 'dark', 'split', 'flower', 'poison'] } },
  { mid: { draw: 'scorpion', pats: ['burst', 'fan7', 'ring', 'accel', 'cross'] }, fin: { draw: 'giant', pats: ['rocks', 'ring', 'fan3', 'sand', 'split', 'cross', 'accel'] } },
  { mid: { draw: 'golem', pats: ['icicle', 'ring', 'fan5', 'curve', 'wall'] }, fin: { draw: 'queen', pats: ['wall', 'column', 'spiral', 'icicle', 'flower', 'curve', 'cross'] } },
  { mid: { draw: 'bat', pats: ['fan5', 'summon', 'ring', 'meteor', 'split'] }, fin: { draw: 'wyrm', pats: ['meteor', 'geyser', 'spiral3', 'fan7', 'homing', 'split', 'flower'] } },
  { mid: { draw: 'jelly', pats: ['homing', 'ring', 'gravity', 'curve', 'flower'] }, fin: { draw: 'eye', pats: ['spiral', 'fan7', 'ring', 'gravity', 'homing', 'spiral3', 'curve', 'cross', 'split'] } },
  null,
  // 8스테이지: 빠르게 날아다니는 보스들 (dash: 돌진, split: 분열탄, galaxy: 소용돌이, starfall: 별똥별, barrage: 연사, wallb: 장벽)
  { mid: { draw: 'cometboss', pats: ['barrage', 'split', 'dash', 'starfall'] }, fin: { draw: 'orbiter', pats: ['dash', 'split', 'galaxy', 'barrage', 'starfall', 'split', 'dash'] } },
  // 9스테이지: 최종 보스는 돌진(dive)이 끝날 때마다 4초 동안 잠들어요
  { mid: { draw: 'krag', pats: ['rockfan', 'quake', 'meteors', 'split'] }, fin: { draw: 'teratos', pats: ['rockfan', 'quake', 'dive', 'helix', 'meteors', 'dive', 'split', 'belt', 'dive'] } },
  // 10스테이지: 색 맞추기 (curtain: 탄 커튼, judge: 천칭의 심판, mirror: 색 반전)
  { mid: { draw: 'twin', pats: ['a', 'b', 'c'] }, fin: { draw: 'aurelia', pats: ['curtain', 'serpent', 'judge', 'rings', 'mirror', 'helix', 'judge', 'curtain', 'mirror'] } },
  // 11스테이지: 화면 위를 가득 채운 달 (lance: 창기사 돌진, split: 분열탄, craters: 분화구 연사, rows: 달빛 파도)
  { mid: { draw: 'moon', pats: ['lance'] }, fin: { draw: 'moon', pats: ['lance', 'split', 'craters', 'lance', 'rows', 'split'] } }
];
BOSS[6] = BOSS[5];

/* ---------- 몬스터 그리기 도구 ---------- */
const OL = '#1b1226';
function sh(hex, k) { if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1, 7), 16), f = v => (k > 0 ? v + (255 - v) * k : v * (1 + k)) | 0; return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
export function orb(c, x, y, rx, ry, col, F, lw = 2.2) { const g = c.createRadialGradient(x - rx * .35, y - ry * .4, 1, x, y, Math.max(rx, ry) * 1.05); g.addColorStop(0, F ? '#fff' : sh(col, .5)); g.addColorStop(.5, F ? '#fff' : col); g.addColorStop(1, F ? '#fff' : sh(col, -.45)); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); if (lw) { c.strokeStyle = OL; c.lineWidth = lw; c.stroke(); } }
let EYE = null; // 12스테이지: 눈 위치를 모아 두었다가 붉게 빛내요
export function eyes(c, x, y, dx, r, lx, ly, wc = '#fff', pc = '#140a1e') { if (EYE) { const m = c.getTransform(); for (const s of [-1, 1]) EYE.push([m.a * (x + s * dx) + m.c * y + m.e, m.b * (x + s * dx) + m.d * y + m.f, r]); } for (const s of [-1, 1]) { c.fillStyle = wc; c.beginPath(); c.arc(x + s * dx, y, r, 0, TAU); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.2; c.stroke(); c.fillStyle = pc; c.beginPath(); c.arc(x + s * dx + lx * r * .38, y + ly * r * .38, r * .55, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * dx + lx * r * .38 - r * .2, y + ly * r * .38 - r * .22, r * .2, 0, TAU); c.fill(); } }
function angry(c, x, y, dx, r) { c.strokeStyle = OL; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * (dx + r), y - r * 1.3); c.lineTo(x + s * (dx - r * .6), y - r * .7); c.stroke(); } }
function wing(c, x, y, len, w, ang, col, F) { c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = F ? '#fff' : col; c.beginPath(); c.ellipse(len / 2, 0, len / 2, w, 0, 0, TAU); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke(); c.restore(); }
export function poly(c, pts, col, F, lw = 2.2) { c.fillStyle = F ? '#fff' : col; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); if (lw) { c.strokeStyle = OL; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } }
function qshape(c, x, y, r, q) { c.beginPath(); if (q) { const k = r * 1.32; c.moveTo(x, y - k); c.lineTo(x + k, y); c.lineTo(x, y + k); c.lineTo(x - k, y); c.closePath(); } else c.arc(x, y, r, 0, TAU); }
function glow(c, x, y, r, col, a = .6) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function batWings(c, span, flap, col, F, vein) { for (const k of [-1, 1]) { const w = flap * 10; poly(c, [[k * 6, -4], [k * span * .55, -14 + w], [k * span, -6 + w], [k * span * .85, 6 + w * .5], [k * span * .6, 2], [k * span * .4, 10], [k * 10, 6]], col, F, 1.8); if (vein && !F) { c.strokeStyle = vein; c.lineWidth = 1.5; c.beginPath(); c.moveTo(k * 8, 0); c.lineTo(k * span * .55, -12 + w); c.moveTo(k * 8, 2); c.lineTo(k * span * .85, 6 + w * .5); c.stroke(); } } }
function drawMonster(c, kind, e, t, F, lx, ly, P) {
  const fl = Math.sin(t * .7);
  switch (kind) {
    case 'bee': wing(c, -4, -4, 22, 8, Math.PI + .55 + fl * .35, 'rgba(225,245,255,.85)', F); wing(c, 4, -4, 22, 8, -.55 - fl * .35, 'rgba(225,245,255,.85)', F);
      poly(c, [[-3, -18], [3, -18], [0, -26]], '#3a2a12', F, 1.5); orb(c, 0, -2, 12, 16, '#f7c531', F);
      if (!F) { c.save(); c.beginPath(); c.ellipse(0, -2, 12, 16, 0, 0, TAU); c.clip(); c.fillStyle = '#2b1d0a'; c.fillRect(-14, -10, 28, 5); c.fillRect(-14, 0, 28, 5); c.restore(); }
      orb(c, 0, 14, 9, 8, '#3a2a12', F); eyes(c, 0, 15, 4, 2.8, lx, ly); break;
    case 'sandwasp': wing(c, -4, -4, 24, 8, Math.PI + .5 + fl * .35, 'rgba(255,240,210,.8)', F); wing(c, 4, -4, 24, 8, -.5 - fl * .35, 'rgba(255,240,210,.8)', F);
      orb(c, 0, -2, 10, 17, '#d8562a', F); if (!F) { c.fillStyle = '#3a1a0a'; c.fillRect(-9, -8, 18, 3); c.fillRect(-9, 0, 18, 3); } orb(c, 0, 15, 8, 7, '#5a2a12', F); eyes(c, 0, 16, 3.6, 2.6, lx, ly, '#ffe27a'); break;
    case 'mosquito': c.strokeStyle = OL; c.lineWidth = 1.3; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(k * 4, -2 + i * 5); c.lineTo(k * 22, -8 + i * 12 + fl * 2); c.stroke(); }
      wing(c, -3, -6, 22, 6, Math.PI + .4 + fl * .4, 'rgba(210,255,220,.7)', F); wing(c, 3, -6, 22, 6, -.4 - fl * .4, 'rgba(210,255,220,.7)', F);
      orb(c, 0, -4, 6, 14, '#5e7f3a', F); orb(c, 0, 12, 7, 6, '#3a4f22', F); c.strokeStyle = '#c0392b'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 17); c.lineTo(lx * 4, 28); c.stroke(); eyes(c, 0, 12, 3.4, 2.6, lx, ly, '#ff4a4a', '#3a0a0a'); break;
    case 'vulture': case 'owl': case 'sparrow': case 'emberbird': {
      const col = { vulture: '#6a4a2e', owl: '#f4f8ff', sparrow: '#9a6a3a', emberbird: '#ff7a2a' }[kind], wingc = { vulture: '#4a3020', owl: '#d8e6f6', sparrow: '#7a5028', emberbird: '#ffb02a' }[kind];
      if (kind === 'sparrow' || kind === 'emberbird') c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2);
      const span = kind === 'vulture' ? 34 : 26, w = fl * 6;
      for (const k of [-1, 1]) poly(c, [[k * 6, -6], [k * span, -16 + w], [k * (span + 4), -6 + w], [k * span * .7, 6 + w * .3], [k * 8, 8]], wingc, F, 1.8);
      if (kind === 'emberbird' && !F) glow(c, 0, -18, 18, '#ffb02a', .7);
      poly(c, [[-6, -14], [0, -24], [6, -14]], wingc, F, 1.6); orb(c, 0, -2, 11, 14, col, F);
      if (kind === 'vulture') { orb(c, 0, 13, 6, 6, '#e8a0a0', F); poly(c, [[-3, 18], [0, 25], [3, 18]], '#f5c451', F, 1.2); eyes(c, 0, 12, 2.6, 2, lx, ly); }
      else if (kind === 'owl') { orb(c, 0, 8, 11, 9, '#fff', F, 1.6); eyes(c, 0, 8, 5, 4.2, lx, ly, '#ffb02a', '#140a1e'); poly(c, [[-2, 12], [0, 17], [2, 12]], '#e0902a', F, 1); }
      else { eyes(c, 0, 6, 4, 3, lx, ly); poly(c, [[-3, 11], [0, 18], [3, 11]], '#f5c451', F, 1.2); }
      break; }
    case 'firebat': case 'icebat': case 'voidimp': {
      const col = { firebat: '#5a1a12', icebat: '#5f8fbf', voidimp: '#3a1f5a' }[kind], vein = { firebat: '#ff7a2a', icebat: '#e6f6ff', voidimp: '#c56bff' }[kind];
      if (kind === 'firebat' && !F) glow(c, 0, 0, 30, '#ff5a1a', .35);
      batWings(c, 30, fl, col, F, vein); orb(c, 0, 0, 12, 13, sh(col, .15), F);
      poly(c, [[-9, -6], [-6, -18], [-2, -9]], col, F, 1.5); poly(c, [[9, -6], [6, -18], [2, -9]], col, F, 1.5);
      eyes(c, 0, 2, 4.5, 3, lx, ly, kind === 'icebat' ? '#fff' : '#ffd23f', '#200'); angry(c, 0, 2, 4.5, 3);
      if (!F) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-3, 8); c.lineTo(-1.5, 12); c.lineTo(0, 8); c.moveTo(0, 8); c.lineTo(1.5, 12); c.lineTo(3, 8); c.fill(); } break; }
    case 'mushroom': orb(c, 0, 6, 8, 11, '#f3ead0', F); eyes(c, 0, 8, 3.4, 2.4, lx, ly); orb(c, 0, -6, 19, 13, '#e8463a', F);
      if (!F) { c.fillStyle = '#fff'; for (const [x, y, r] of [[-9, -9, 3.5], [6, -11, 3], [1, -3, 2.6], [11, -4, 2.2], [-12, -2, 2]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } } break;
    case 'cactus': orb(c, 0, 0, 17, 17, '#3f8a3a', F); if (!F) { c.strokeStyle = '#2a5a28'; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); c.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); c.stroke(); } c.strokeStyle = '#fff6d0'; c.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); c.stroke(); } }
      orb(c, 0, -12, 5, 5, '#ff6fa8', F, 1.2); eyes(c, 0, 4, 5, 3, lx, ly); angry(c, 0, 4, 5, 3); break;
    case 'wisp': case 'snowspirit': case 'magma': case 'eyeorb': {
      const col = { wisp: '#b6ff4a', snowspirit: '#bfe6ff', magma: '#ff7a1a', eyeorb: '#c56bff' }[kind];
      if (!F) { glow(c, 0, 0, 34, col, .55); c.strokeStyle = hexA(col, .7); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(Math.sin(t * .15 + i * .7) * 5, -12 - i * 3.6); c.stroke(); }
      if (kind === 'eyeorb') { c.strokeStyle = F ? '#fff' : '#3a1f5a'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = Math.PI * .2 + i * .15 * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.quadraticCurveTo(Math.cos(a) * 20 + Math.sin(t * .1 + i) * 4, Math.sin(a) * 20, Math.cos(a) * 28, Math.sin(a) * 26); c.stroke(); } orb(c, 0, 0, 16, 16, '#f6e7ff', F); c.fillStyle = '#ff3b7a'; c.beginPath(); c.arc(lx * 6, ly * 6, 7, 0, TAU); c.fill(); c.fillStyle = '#120818'; c.beginPath(); c.arc(lx * 7, ly * 7, 3.4, 0, TAU); c.fill(); break; }
      orb(c, 0, 0, 15, 15, kind === 'magma' ? '#c0401a' : col, F); if (kind === 'magma' && !F) { c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -4); c.lineTo(-2, 2); c.lineTo(6, -6); c.moveTo(2, 8); c.lineTo(10, 4); c.stroke(); }
      eyes(c, 0, 2, 5, 3.2, lx, ly, '#fff', kind === 'snowspirit' ? '#2f5f8f' : '#140a1e'); if (kind === 'snowspirit' && !F) { c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const a = t * .05 + i * 2.1; c.beginPath(); c.arc(Math.cos(a) * 24, Math.sin(a) * 24, 3, 0, TAU); c.fill(); } } break; }
    case 'beetle': case 'scarab': case 'turtle': {
      const shell = { beetle: '#3f8a4a', scarab: '#c08a3a', turtle: '#5a7a3a' }[kind];
      c.strokeStyle = OL; c.lineWidth = 3; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(k * 18, -10 + i * 11); c.lineTo(k * 32, -14 + i * 14 + Math.sin(t * .25 + i + k) * 3); c.stroke(); }
      if (kind === 'turtle') { orb(c, 0, 26, 9, 8, '#8aa85a', F); eyes(c, 0, 28, 4, 2.4, lx, ly); }
      else { orb(c, 0, 26, 10, 7, '#2a1a0a', F); poly(c, [[-3, 30], [0, 42], [3, 30]], '#2a1a0a', F, 1.2); eyes(c, 0, 27, 5, 2.6, lx, ly, '#ffe27a'); }
      orb(c, 0, 0, 24, 28, shell, F);
      if (!F) { c.strokeStyle = sh(shell, -.5); c.lineWidth = 2; if (kind === 'turtle') { for (const [x, y] of [[0, -8], [-11, 6], [11, 6], [0, 16]]) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i * TAU / 6) * 8, y + Math.sin(i * TAU / 6) * 8); c.closePath(); c.stroke(); } } else { c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 28); c.stroke(); } c.fillStyle = '#ffffff55'; c.beginPath(); c.ellipse(-9, -12, 6, 11, -.3, 0, TAU); c.fill(); if (kind === 'scarab') { c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 20, 24, 0, 0, TAU); c.stroke(); } }
      break; }
    case 'icegolem': case 'lavagolem': case 'knight': {
      const col = { icegolem: '#9fcbee', lavagolem: '#3a1a12', knight: '#4a2f6a' }[kind], vein = { icegolem: '#ffffff', lavagolem: '#ff7a1a', knight: '#c56bff' }[kind];
      for (const k of [-1, 1]) orb(c, k * 30, 4 + Math.sin(t * .1 + k) * 3, 10, 10, sh(col, -.15), F);
      poly(c, [[-26, -10], [-18, -28], [6, -30], [26, -16], [28, 8], [16, 28], [-12, 28], [-28, 12]], col, F);
      if (!F) { c.fillStyle = '#ffffff22'; c.beginPath(); c.moveTo(-18, -28); c.lineTo(6, -30); c.lineTo(-4, -8); c.fill(); c.strokeStyle = vein; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-16, -6); c.lineTo(-4, 4); c.lineTo(6, -4); c.lineTo(18, 8); c.moveTo(-4, 4); c.lineTo(-8, 18); c.stroke(); glow(c, 0, 10, 14, vein, .5); }
      eyes(c, 0, 12, 7, 3.4, lx, ly, vein, '#140a1e'); angry(c, 0, 12, 7, 3.4); break; }
    case 'dandelion': case 'seed': { const R = kind === 'seed' ? 10 : 20; if (!F) { c.strokeStyle = '#e8e4d0'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * .01; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); } }
      c.fillStyle = F ? '#fff' : 'rgba(255,255,250,.92)'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * .01; c.beginPath(); c.arc(Math.cos(a) * R, Math.sin(a) * R, R * .22, 0, TAU); c.fill(); } orb(c, 0, 0, R * .38, R * .38, '#c9a43a', F, 1.4); if (kind === 'dandelion') eyes(c, 0, 1, 3, 2, lx, ly); break; }
    case 'slime': case 'slimelet': case 'voidslime': { const R = e.r, sq = 1 + Math.sin(t * .15) * .1, col = kind === 'voidslime' ? '#8a4fd0' : P.eb;
      c.fillStyle = F ? '#fff' : hexA(col, .85); c.beginPath(); c.moveTo(-R * sq, R * .5); c.quadraticCurveTo(-R * sq, -R / sq, 0, -R / sq); c.quadraticCurveTo(R * sq, -R / sq, R * sq, R * .5); c.quadraticCurveTo(0, R * .9, -R * sq, R * .5); c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
      if (!F) { c.fillStyle = '#ffffff88'; c.beginPath(); c.ellipse(-R * .35, -R * .35, R * .22, R * .14, -.5, 0, TAU); c.fill(); } eyes(c, 0, R * .05, R * .3, R * .18, lx, ly); break; }
    case 'frog': c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2); for (const k of [-1, 1]) { orb(c, k * 14, -14, 7, 10, '#4f8a2f', F, 1.6); orb(c, k * 13, 12, 5, 6, '#4f8a2f', F, 1.6); } orb(c, 0, 0, 15, 17, '#6aaa3f', F); orb(c, 0, 6, 9, 7, '#d8f07a', F, 0); eyes(c, 0, 10, 7, 4, lx, ly, '#ffe14a'); break;
    case 'ladybug': c.rotate(t * .05); orb(c, 0, 0, 20, 20, '#e8342a', F); if (!F) { c.fillStyle = '#1b1226'; c.fillRect(-1, -20, 2, 40); for (const [x, y] of [[-9, -8], [9, -8], [-10, 6], [10, 6], [0, 14]]) { c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); } } break;
    case 'lily': c.rotate(t * .04); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU); poly(c, [[0, -4], [7, -16], [0, -26], [-7, -16]], '#ffb6d9', F, 1.4); c.restore(); } orb(c, 0, 0, 8, 8, '#ffe14a', F); break;
    case 'dustdevil': if (!F) for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(160,110,50,${.8 - i * .12})`; c.lineWidth = 4 - i * .5; c.beginPath(); c.arc(0, 0, 6 + i * 4.5, t * .2 + i, t * .2 + i + 3.6); c.stroke(); } c.fillStyle = '#7a5a3a'; for (let i = 0; i < 4; i++) { const a = t * .25 + i * 1.6; c.fillRect(Math.cos(a) * 18 - 2, Math.sin(a) * 18 - 2, 4, 4); } break;
    case 'snowflake': case 'flamewheel': case 'rift': { const col = { snowflake: '#e6f6ff', flamewheel: '#ff7a1a', rift: '#c56bff' }[kind]; c.rotate(t * .06);
      if (!F) glow(c, 0, 0, 34, col, .45);
      if (kind === 'snowflake') { c.strokeStyle = F ? '#fff' : '#6fb7ff'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.moveTo(0, -12); c.lineTo(6, -17); c.moveTo(0, -12); c.lineTo(-6, -17); c.stroke(); c.restore(); } orb(c, 0, 0, 7, 7, '#fff', F, 1.4); }
      else if (kind === 'flamewheel') { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); poly(c, [[0, -10], [6, -18], [0, -28], [-4, -18]], i % 2 ? '#ffd23f' : '#ff5a1a', F, 1.2); c.restore(); } orb(c, 0, 0, 11, 11, '#5a1a12', F); eyes(c, 0, 0, 4, 2.6, lx, ly, '#ffd23f'); }
      else { c.strokeStyle = F ? '#fff' : '#e0a0ff'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 8 + i * 7, i, i + 4); c.stroke(); } orb(c, 0, 0, 7, 7, '#1a0a2a', F, 1.4); }
      break; }
    case 'icecrystal': case 'lens': { const col = kind === 'lens' ? '#7a4fd0' : '#bfe6ff'; poly(c, [[0, -22], [14, -6], [10, 16], [0, 24], [-10, 16], [-14, -6]], col, F); if (!F) { c.fillStyle = '#ffffff66'; c.beginPath(); c.moveTo(0, -22); c.lineTo(14, -6); c.lineTo(0, 0); c.fill(); }
      orb(c, 0, 4, 6, 6, kind === 'lens' ? '#ff3b7a' : '#2f6fe0', F, 1.2); break; }
    case 'imp': { c.scale(e.side || 1, 1); batWings(c, 22, fl, '#8a1a12', F); orb(c, 0, 0, 12, 12, '#d8342a', F); poly(c, [[-8, -8], [-5, -18], [-2, -10]], '#2b1a05', F, 1.2); poly(c, [[8, -8], [5, -18], [2, -10]], '#2b1a05', F, 1.2); eyes(c, 2, 0, 4, 2.6, 1, .3, '#ffd23f'); orb(c, 0, 17, 7, 7, '#222', F, 1.4); if (!F) { c.fillStyle = (t | 0) % 10 < 5 ? '#ff3b3b' : '#ffd23f'; c.beginPath(); c.arc(0, 10, 2.5, 0, TAU); c.fill(); } break; }
    case 'manta': { c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2); const w = fl * 6; poly(c, [[0, 24], [30, -4 + w], [10, -10], [0, -22], [-10, -10], [-30, -4 + w]], '#2a1840', F); if (!F) { c.strokeStyle = '#c56bff'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, -4 + w); c.lineTo(0, 24); c.lineTo(-30, -4 + w); c.stroke(); } eyes(c, 0, 8, 6, 2.8, lx, ly, '#ff3b7a', '#200'); break; }
    case 'mrabbit': { const M = e.mad, fur = M ? '#ffb9ae' : '#eef2ff', hp = Math.abs(Math.sin(t * (M ? .3 : .14))) * (M ? 9 : 5); if (M && !F) { glow(c, 0, 0, 40, '#ff3b2a', .5 + .2 * Math.sin(t * .3)); c.scale(1.12, 1.12); } c.translate(0, -hp); for (const k of [-1, 1]) { c.save(); c.translate(k * 7, -12); c.rotate(k * (M ? .75 : .2 + Math.sin(t * .14) * .14)); c.beginPath(); c.ellipse(0, -13, 5, 14, 0, 0, TAU); c.fillStyle = F ? '#fff' : M ? fur : '#f3f6ff'; c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke(); c.fillStyle = M ? '#e0384a' : '#ff9fbd'; c.beginPath(); c.ellipse(0, -12, 2.2, 9, 0, 0, TAU); c.fill(); c.restore(); }
      c.save(); c.translate(17, 2); c.rotate(.5 + Math.sin(t * (M ? .4 : .14)) * (M ? 1 : .5)); c.fillStyle = '#8a5a2a'; c.fillRect(-2, -18, 4, 24); poly(c, [[-9, -26], [9, -26], [9, -16], [-9, -16]], '#d9a05a', F, 1.8); c.restore(); orb(c, 0, 0, 16, 15, fur, F); poly(c, [[-13, 8], [13, 8], [9, 17], [-9, 17]], M ? '#8a1626' : '#5a68c8', F, 2); eyes(c, 0, -1, 6, M ? 4 : 3.4, lx, ly, M ? '#ffe14a' : '#fff', M ? '#c00010' : '#c2185b'); angry(c, 0, -1, 6, M ? 4.4 : 3.4); if (M && !F) { c.strokeStyle = '#d0101e'; c.lineWidth = 2; for (const a of [0, 1, 2, 3]) { c.save(); c.translate(10, -11); c.rotate(a * Math.PI / 2); c.beginPath(); c.arc(4, 4, 2.6, Math.PI, Math.PI * 1.5); c.stroke(); c.restore(); } } c.fillStyle = '#ff9fbd'; c.beginPath(); c.arc(0, 4, 1.8, 0, TAU); c.fill(); break; }
    case 'crescent': { c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2); c.rotate(t * .22); if (!F) glow(c, 0, 0, 30, '#ffe27a', .4); c.beginPath(); c.arc(0, 0, 19, .5, 5.3); c.arc(8, -1, 15, 4.95, .85, true); c.closePath(); c.fillStyle = F ? '#fff' : lgrad(c, -19, -19, 10, 19, ['#fffbe0', '#ffd24a', '#c07a1a']); c.fill(); c.strokeStyle = OL; c.lineWidth = 2.2; c.stroke(); break; }
    case 'moonmage': { if (!F) glow(c, 0, 0, 34, '#a9c4ff', .4); c.beginPath(); c.moveTo(-16, 22 + Math.sin(t * .1) * 2); c.quadraticCurveTo(-18, -4, 0, -12); c.quadraticCurveTo(18, -4, 16, 22 - Math.sin(t * .1) * 2); c.quadraticCurveTo(8, 17, 0, 23); c.quadraticCurveTo(-8, 17, -16, 22); c.fillStyle = F ? '#fff' : lgrad(c, 0, -12, 0, 24, ['#4a5ac0', '#232c78', '#5a3a9a']); c.fill(); c.strokeStyle = OL; c.lineWidth = 2.2; c.stroke(); orb(c, 0, -6, 13, 12, '#1a1f4a', F); for (const k of [-1, 1]) { c.fillStyle = '#ffe27a'; c.beginPath(); c.ellipse(k * 5 + lx, -6 + ly, 2.6, 3.6, 0, 0, TAU); c.fill(); } poly(c, [[-18, -12], [18, -12], [8, -17], [4, -34], [-8, -17]], '#3a48a8', F, 2.2); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, -19, 3, 0, TAU); c.fill(); const ox = Math.cos(t * .08) * 26, oy = Math.sin(t * .08) * 9 + 4; orb(c, ox, oy, 6, 6, '#ffe9a8', F, 1.6); break; }
    case 'moongolem': { for (const k of [-1, 1]) { c.save(); c.translate(k * 31, 6 + Math.sin(t * .09 + k) * 4); poly(c, [[-9, -9], [6, -12], [12, 2], [6, 13], [-8, 11]], '#8f99bd', F, 2.4); c.restore(); } poly(c, [[-25, -13], [-12, -28], [14, -27], [28, -9], [25, 16], [8, 29], [-15, 27], [-29, 9]], '#aab3d2', F, 2.8); poly(c, [[-12, -28], [14, -27], [4, -13], [-17, -13]], '#dfe5f6', F, 0); if (!F) for (const [x, y, r] of [[-15, 14, 6], [14, 16, 5], [17, -11, 4]]) { c.fillStyle = '#717ba4'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#eef2ff'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r, .2, 2); c.stroke(); } c.fillStyle = '#1a1f4a'; c.beginPath(); c.roundRect(-17, -6, 34, 12, 6); c.fill(); for (const k of [-1, 1]) { c.fillStyle = '#7fd8ff'; c.beginPath(); c.arc(k * 8 + lx * 1.6, ly * 1.6, 3.8, 0, TAU); c.fill(); } break; }
    case 'mknight': drawKnight(c, e, t, F); break;
    case 'wispling': { const m = Q[e.q || 0]; c.fillStyle = F ? '#fff' : hexA(m, .85); c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-15, -17, 0, -18); c.quadraticCurveTo(15, -17, 14, 2); for (let i = 0; i < 4; i++) c.quadraticCurveTo(14 - i * 7 - 1.7, 20 + Math.sin(t * .2 + i) * 4, 7 - i * 7, 8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(-5, -10, 4, 5, .4, 0, TAU); c.fill(); eyes(c, 0, -4, 5.5, 3.8, lx, ly, '#fff', QD[e.q || 0]); break; }
    case 'auray': { const m = Q[e.q || 0], w = Math.sin(t * .18) * 6; poly(c, [[0, -14], [26, -4 + w], [12, 6], [0, 14], [-12, 6], [-26, -4 + w]], m, F); poly(c, [[0, -10], [13, -2 + w * .5], [0, 8], [-13, -2 + w * .5]], '#ffffff55', F, 0); c.strokeStyle = F ? '#fff' : m; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(Math.sin(t * .15) * 8, -24, 0, -34); c.stroke(); eyes(c, 0, 4, 5, 3, lx, ly, '#fff', QD[e.q || 0]); break; }
    case 'bell': { const m = Q[e.q || 0]; c.strokeStyle = F ? '#fff' : hexA(m, .8); c.lineWidth = 3; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 7, 6); c.quadraticCurveTo(i * 7 + Math.sin(t * .1 + i) * 7, 18, i * 8, 28 + (i % 2) * 4); c.stroke(); } if (!F) glow(c, 0, 0, 34, m, .35); c.fillStyle = F ? '#fff' : m; c.strokeStyle = OL; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 20, Math.PI, 0); c.quadraticCurveTo(20, 10, 13, 7); c.quadraticCurveTo(6, 12, 0, 7); c.quadraticCurveTo(-6, 12, -13, 7); c.quadraticCurveTo(-20, 10, -20, 0); c.fill(); c.stroke(); c.fillStyle = '#ffffff77'; c.beginPath(); c.ellipse(-7, -11, 5, 4, -.5, 0, TAU); c.fill(); eyes(c, 0, -2, 7, 4, lx, ly, '#fff', QD[e.q || 0]); break; }
    case 'prism': { const m = Q[e.q || 0]; if (!F) glow(c, 0, 0, 46, m, .4); for (let i = 0; i < 4; i++) { const an = t * .03 + i * TAU / 4; c.save(); c.translate(Math.cos(an) * 34, Math.sin(an) * 16); poly(c, [[0, -7], [5, 0], [0, 7], [-5, 0]], '#eafff8', F, 1.5); c.restore(); } poly(c, [[0, -30], [24, -10], [24, 13], [0, 30], [-24, 13], [-24, -10]], m, F, 2.8); poly(c, [[0, -30], [24, -10], [0, -3], [-24, -10]], '#ffffff66', F, 0); poly(c, [[0, 30], [24, 13], [0, -3]], '#00000033', F, 0); eyes(c, 0, 3, 8, 4.8, lx, ly, '#fff', QD[e.q || 0]); angry(c, 0, 3, 8, 4.8); break; }
    case 'starflake': { const m = Q[e.q || 0]; c.save(); c.rotate(t * .06); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); poly(c, [[-4.5, -8], [0, -25], [4.5, -8]], m, F, 1.8); } c.restore(); orb(c, 0, 0, 12, 12, '#eafff8', F, 2); eyes(c, 0, 0, 4.5, 3, lx, ly, m, '#0a1236'); break; }
    case 'lantern': { const m = Q[e.q || 0]; if (!F) glow(c, 0, 2, 36, m, .5); poly(c, [[-9, -20], [9, -20], [6, -13], [-6, -13]], '#3a4a66', F, 2); orb(c, 0, 2, 14, 16, m, F); poly(c, [[-8, 16], [8, 16], [4, 23], [-4, 23]], '#3a4a66', F, 2); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 2, 7, 0, TAU); c.fill(); c.fillStyle = '#0a1236'; c.beginPath(); c.arc(lx * 3, 2 + ly * 3, 3.4, 0, TAU); c.fill(); break; }
    case 'rockling': { const b = Math.sin(t * .15) * 2; for (const k of [-1, 1]) { c.fillStyle = F ? '#fff' : '#6a4f48'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.ellipse(k * 19, 4 + b * k, 7, 6, 0, 0, TAU); c.fill(); c.stroke(); }
      poly(c, [[-15, -8], [-8, -17], [6, -18], [16, -8], [17, 7], [8, 17], [-7, 17], [-17, 7]], '#9a7566', F); poly(c, [[-8, -17], [6, -18], [2, -9], [-9, -8]], '#c09a86', F, 0); eyes(c, 0, 1, 6.5, 4, lx, ly, '#ffe27a', '#3a1400'); angry(c, 0, 1, 6.5, 4); break; }
    case 'rockcrab': { c.strokeStyle = F ? '#fff' : '#5a3a30'; c.lineWidth = 4; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(k * 12, 2 + i * 5); c.lineTo(k * (25 + i), 7 + i * 7 + Math.sin(t * .2 + i + k) * 3); c.stroke(); }
      for (const k of [-1, 1]) { c.save(); c.translate(k * 23, -7); c.rotate(k * (.3 + Math.sin(t * .1) * .2)); orb(c, 0, 0, 8, 10, '#ff8a4a', F, 2); poly(c, [[-3, -9], [0, 0], [3, -9]], '#2a1230', F, 0); c.restore(); }
      orb(c, 0, 2, 20, 15, '#b05a3a', F); c.fillStyle = F ? '#fff' : '#7a3a26'; for (const [x, y, r] of [[-9, -4, 4], [7, -6, 3.4], [2, 3, 3]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } eyes(c, 0, 9, 7, 4, lx, ly, '#fff', '#200'); break; }
    case 'geode': { if (!F) glow(c, 0, 0, 44, '#c56bff', .35); poly(c, [[-26, -10], [-14, -27], [12, -28], [28, -8], [25, 16], [8, 29], [-16, 27], [-29, 10]], '#6e5a72', F, 2.6);
      for (const [x, y, h, a] of [[-12, -20, 17, -.4], [2, -24, 21, 0], [15, -18, 16, .5]]) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-5, 4], [0, -h], [5, 4]], '#e09aff', F, 1.6); c.restore(); }
      poly(c, [[-15, 2], [-6, -9], [9, -8], [16, 4], [8, 16], [-8, 16]], '#3a1f5a', F, 0); eyes(c, 0, 4, 7, 4.4, lx, ly, '#ffb3ff', '#3a0a4a'); angry(c, 0, 4, 7, 4.4); break; }
    case 'minedrone': { c.fillStyle = F ? '#fff' : '#ffb02a'; for (const k of [-1, 1]) { c.fillRect(k * 17 - 3, -14, 6, 20); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(k * 17, -15, 11, 2.5, 0, 0, TAU); c.fill(); c.fillStyle = F ? '#fff' : '#ffb02a'; }
      poly(c, [[-13, -11], [13, -11], [16, 3], [8, 11], [-8, 11], [-16, 3]], '#5a6280', F); c.save(); c.translate(0, 11); const dr = Math.floor(t / 3) % 2 * 2; poly(c, [[-6, 0], [6, 0], [0, 15]], '#c8d0e8', F, 1.6); c.strokeStyle = OL; c.lineWidth = 1.2; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-4, 3 + i * 4 + dr); c.lineTo(3, 1 + i * 4 + dr); c.stroke(); } c.restore();
      orb(c, 0, -2, 7, 7, '#ff4f4f', F, 1.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(lx * 2.5, -2 + ly * 2.5, 2.4, 0, TAU); c.fill(); break; }
    case 'ufo': { c.rotate(Math.sin(t * .05) * .15); if (!F) glow(c, 0, 10, 30, '#7fe0ff', .35); orb(c, 0, -6, 11, 10, '#bfe9ff', F, 1.6); c.fillStyle = F ? '#fff' : '#9aa6c8'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 3, 24, 9, 0, 0, TAU); c.fill(); c.stroke();
      for (let i = 0; i < 5; i++) { c.fillStyle = ((t / 6 | 0) + i) % 5 === 0 ? '#ffd23f' : '#7fe0ff'; c.beginPath(); c.arc(-16 + i * 8, 4, 2.2, 0, TAU); c.fill(); } eyes(c, 0, -6, 3.4, 2.2, lx, ly, '#fff', '#2a3a8a'); break; }
    case 'comet': { c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2); if (!F) { const g = c.createLinearGradient(0, 0, 0, -60); g.addColorStop(0, 'rgba(127,224,255,.7)'); g.addColorStop(1, 'rgba(127,224,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -64); c.lineTo(12, 0); c.fill(); }
      orb(c, 0, 0, 14, 14, '#7fd0ff', F); eyes(c, 0, 3, 5, 2.6, lx, ly, '#fff', '#0a1236'); angry(c, 0, 3, 5, 2.6); break; }
    case 'asteroid': { c.rotate(t * .01); c.fillStyle = F ? '#fff' : '#5a5f80'; c.strokeStyle = OL; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = e.r * (.82 + ((i * 7) % 4) * .07); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke();
      if (!F) { c.fillStyle = '#3a3f5c'; for (const [cx, cy, cr] of [[-9, -8, 6], [10, 6, 5], [-4, 12, 4]]) { c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill(); } } c.rotate(-t * .01); eyes(c, 0, -2, 8, 4, lx, ly, '#ffd23f', '#200'); angry(c, 0, -2, 8, 4); break; }
    default: orb(c, 0, 0, e.r, e.r, P.body, F);
  }
}

// 12스테이지 몬스터: 원래 모습을 새까맣게 물들이고 붉은 테두리와 빛나는 눈을 더해요
const DKS = 1.6, DKF = 8; export const dkCache = new Map(); // 몬스터마다 8장씩 미리 그려 두고, 라운드가 바뀌면 비워요
function darkFrame(kind, r, st, f, P) {
  const key = kind + '|' + (st || 0) + '|' + f; let v = dkCache.get(key); if (v) return v;
  const N = kind === 'mknight' ? 210 : 164, n = Math.round(N * DKS), mk = () => { const q = document.createElement('canvas'); q.width = q.height = n; return q.getContext('2d'); }, a = mk(), b = mk(), g = mk(), k = DKS * 1.16, t = f * 7.5 + 3;
  a.save(); a.setTransform(k, 0, 0, k, n / 2, n / 2); EYE = []; drawMonster(a, kind, { r, t, vx: 0, vy: 1, side: 1, an: Math.PI / 2, st: st || 0, ph: 0 }, t, false, 0, 1, P); const ey = EYE; EYE = null; a.restore(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-over';
  b.drawImage(a.canvas, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#ff2f4f'; b.fillRect(0, 0, n, n); a.globalCompositeOperation = 'source-atop'; a.fillStyle = 'rgba(8,5,16,.86)'; a.fillRect(0, 0, n, n);
  glow(g, n / 2, n / 2, Math.min(n / 2, r * 2.4 * DKS), '#ff2040', .24); g.globalAlpha = .85; const o = 1.9 * DKS; for (const [x, y] of [[o, 0], [-o, 0], [0, o], [0, -o]]) g.drawImage(b.canvas, x, y); g.globalAlpha = 1; g.drawImage(a.canvas, 0, 0);
  g.globalCompositeOperation = 'lighter'; for (const [x, y, q] of ey) { const w = q * DKS * 1.16; glow(g, x, y, w * 3.2, '#ff2a2a', .85); g.fillStyle = '#ffd0b0'; g.beginPath(); g.ellipse(x, y, w * .85, w * .5, x < n / 2 ? .35 : -.35, 0, TAU); g.fill(); }
  v = { cv: g.canvas, N }; dkCache.set(key, v); return v;
}
function drawDark(c, kind, e, F, P) {
  const v = darkFrame(kind, ET[e.type].r, kind === 'mknight' ? e.st : 0, Math.floor(e.t / 7.5) % DKF, P), N = v.N; c.save();
  if (kind === 'mknight') c.rotate((e.an === undefined ? Math.PI / 2 : e.an) - Math.PI / 2); else if (kind === 'comet' || kind === 'crescent' || kind === 'manta') c.rotate(Math.atan2(e.vy || 1, e.vx || 0) - Math.PI / 2); if (e.side < 0) c.scale(-1, 1);
  c.drawImage(v.cv, -N / 2, -N / 2, N, N); if (F) { c.globalCompositeOperation = 'lighter'; c.drawImage(v.cv, -N / 2, -N / 2, N, N); c.drawImage(v.cv, -N / 2, -N / 2, N, N); } c.restore();
}

/* ---------- 10스테이지 보스 그림: 아우렐리아(나비 날개의 여왕) · 루미와 녹스 ---------- */
const GOLD = ['#fff6d0', '#e9b949', '#8a5a18'], NAVY = '#0b1030';
const wingCache = {};
function lgrad(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; }
function auGem(c, x, y, r, q, m) { glow(c, x, y, r * 3, m, .7); qshape(c, x, y, r, q); c.fillStyle = lgrad(c, x - r, y - r, x + r, y + r, ['#fff', m, QD[q]]); c.fill(); c.lineWidth = Math.max(1, r * .22); c.strokeStyle = GOLD[0]; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .24, 0, TAU); c.fill(); }
const upW = c => { c.beginPath(); c.moveTo(4, -16); c.bezierCurveTo(26, -80, 84, -134, 134, -128); c.bezierCurveTo(166, -124, 164, -86, 146, -60); c.bezierCurveTo(154, -44, 146, -26, 130, -20); c.bezierCurveTo(130, -4, 110, 8, 90, 4); c.bezierCurveTo(62, 14, 28, 12, 4, 6); c.closePath(); };
const loW = c => { c.beginPath(); c.moveTo(4, 2); c.bezierCurveTo(40, 6, 92, 12, 116, 36); c.bezierCurveTo(124, 56, 112, 74, 94, 78); c.bezierCurveTo(100, 98, 90, 120, 96, 150); c.bezierCurveTo(74, 132, 66, 112, 56, 96); c.bezierCurveTo(30, 86, 10, 50, 4, 20); c.closePath(); };
// 날개 한 짝을 3배 크기로 한 번만 그려 두고 재사용
function auWing(q, low) {
  const key = q + (low ? 'l' : 'u'); if (wingCache[key]) return wingCache[key];
  const cv = document.createElement('canvas'), S = 3, OX = 12, OY = low ? 14 : 136; cv.width = 184 * S; cv.height = (low ? 180 : 164) * S; const c = cv.getContext('2d'); c.scale(S, S); c.translate(OX, OY);
  const m = Q[q], o = Q[1 - q], path = low ? loW : upW, main = low ? sh(m, -.12) : m;
  path(c); const g = c.createRadialGradient(6, 0, 4, 20, low ? 20 : -20, low ? 150 : 168); g.addColorStop(0, '#1b2260'); g.addColorStop(.22, QD[q]); g.addColorStop(.52, main); g.addColorStop(.8, sh(m, .45)); g.addColorStop(1, '#f6ffff'); c.fillStyle = g; c.fill();
  c.save(); path(c); c.clip();
  // 결: 뿌리에서 가장자리로 퍼지는 날개맥과 그 사이 빛
  const ends = low ? [[118, 28], [120, 52], [100, 80], [94, 118], [92, 146], [58, 96], [26, 74]] : [[112, -130], [146, -122], [158, -92], [142, -58], [148, -34], [122, -14], [84, 6]];
  c.globalCompositeOperation = 'lighter'; ends.forEach(([x, y], i) => { if (!ends[i + 1]) return; const [u, v] = ends[i + 1]; c.fillStyle = hexA(i % 2 ? o : '#ffffff', i % 2 ? .2 : .13); c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(x * .5, y * .72, x, y); c.lineTo(u, v); c.quadraticCurveTo(u * .5, v * .6, 14, 0); c.fill(); });
  c.globalCompositeOperation = 'source-over'; c.lineCap = 'round'; for (const [x, y] of ends) { c.strokeStyle = hexA(NAVY, .55); c.lineWidth = 2.6; c.beginPath(); c.moveTo(8, 0); c.quadraticCurveTo(x * .5, y * .66, x, y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .8; c.stroke(); }
  // 가장자리 짙은 띠 + 별 점
  path(c); c.strokeStyle = hexA(NAVY, .82); c.lineWidth = 19; c.stroke(); path(c); c.strokeStyle = hexA(m, .5); c.lineWidth = 3; c.stroke(); c.restore();
  const dots = low ? [[108, 34], [113, 48], [108, 63], [96, 72], [88, 90], [88, 108], [89, 126], [70, 104], [58, 88], [42, 78]] : [[58, -88], [76, -104], [96, -115], [118, -121], [138, -119], [151, -106], [152, -90], [146, -73], [138, -59], [143, -44], [136, -30], [122, -20], [110, -5], [92, -3]];
  dots.forEach(([x, y], i) => { c.fillStyle = i % 3 === 1 ? GOLD[0] : '#fff'; c.beginPath(); c.arc(x, y, i % 3 === 1 ? 2.6 : 1.7, 0, TAU); c.fill(); });
  // 눈꼴 무늬
  const [ex, ey, er] = low ? [76, 46, 15] : [102, -66, 21]; for (const [k, col] of [[1.28, hexA(NAVY, .85)], [1.08, GOLD[1]], [.93, NAVY], [.72, o], [.44, sh(o, .6)]]) { c.fillStyle = col; c.beginPath(); c.ellipse(ex, ey, er * k, er * k * .84, low ? .5 : -.45, 0, TAU); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex - er * .25, ey - er * .25, er * .2, er * .14, -.5, 0, TAU); c.fill();
  // 금테
  c.lineJoin = 'round'; path(c); c.strokeStyle = NAVY; c.lineWidth = 5; c.stroke(); path(c); c.strokeStyle = lgrad(c, 0, low ? 0 : -120, 120, low ? 140 : 0, [GOLD[0], GOLD[1], GOLD[0]]); c.lineWidth = 2; c.stroke();
  return wingCache[key] = { cv, OX, OY, w: cv.width / S, h: cv.height / S };
}
function auPut(c, q, low, al) { const w = auWing(q, low); c.globalAlpha *= al; c.drawImage(w.cv, -w.OX, -w.OY, w.w, w.h); c.globalAlpha /= al; }
// 도자기 가면 얼굴 (빛나는 가는 눈)
function auMask(c, m, d, q, ang, s, wrath) {
  c.save(); c.scale(s, s); c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(9, 17, 18, 3, 17, -12); c.bezierCurveTo(15, -27, -15, -27, -17, -12); c.bezierCurveTo(-18, 3, -9, 17, 0, 22); c.closePath();
  const g = c.createRadialGradient(-5, -10, 2, 0, 0, 30); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#e8ecff'); g.addColorStop(1, '#8f97cf'); c.fillStyle = g; c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.8; c.stroke();
  c.save(); c.clip(); c.fillStyle = hexA(m, .3); c.beginPath(); c.ellipse(13, 8, 9, 16, .3, 0, TAU); c.fill(); c.restore();
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); c.fillStyle = hexA(NAVY, .9); c.beginPath(); c.moveTo(2.6, -1.5); c.quadraticCurveTo(8, -9, 15.4, -8.5); c.quadraticCurveTo(12, 1, 2.6, -1.5); c.fill(); c.fillStyle = wrath ? '#ff3f7a' : m; c.beginPath(); c.moveTo(4.2, -2.2); c.quadraticCurveTo(8.4, -7.2, 13.6, -7.2); c.quadraticCurveTo(11, -.6, 4.2, -2.2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(9 + Math.cos(ang) * 1.4 * k, -4 + Math.sin(ang) * .8, 1.9, 1.5, 0, 0, TAU); c.fill();
    c.strokeStyle = NAVY; c.lineWidth = 1.1; c.beginPath(); c.moveTo(15.4, -8.5); c.lineTo(18, -11); c.stroke(); c.strokeStyle = GOLD[1]; c.lineWidth = 1; c.beginPath(); c.moveTo(3, -7); c.quadraticCurveTo(8, -13, 14.5, -13); c.stroke(); c.fillStyle = m; c.beginPath(); c.moveTo(8, 1); c.lineTo(9.3, 7.5); c.lineTo(6.9, 2); c.fill(); c.restore(); }
  c.fillStyle = hexA(d, .9); c.beginPath(); c.moveTo(-3.6, 12.4); c.quadraticCurveTo(0, 10.4, 3.6, 12.4); c.quadraticCurveTo(0, 15.4, -3.6, 12.4); c.fill(); c.strokeStyle = 'rgba(90,96,160,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, -4); c.lineTo(-1.2, 5.6); c.lineTo(1, 6.2); c.stroke(); c.restore();
}
function drawAurelia(c, e, t, ang, fl, fz, match) {
  const q = e.q, m = Q[q], o = Q[1 - q], d = QD[q], wr = e.phase === 3, br = Math.sin(t * .055), flap = Math.sin(t * .07), fade = e.qt < 46 ? 1 - e.qt / 46 : 0;
  c.save(); c.translate(0, br * 4 - 6);
  // 후광
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -20, 190, m, .34); glow(c, 0, -20, 90, '#ffffff', .22); c.save(); c.translate(0, -44); c.rotate(t * .006); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillStyle = hexA(i % 2 ? m : o, .13); c.beginPath(); c.moveTo(-7, -40); c.lineTo(0, -150 - (i % 3) * 14); c.lineTo(7, -40); c.fill(); } c.restore(); c.restore();
  // 흘러내리는 오로라 띠
  for (const k of [-1, 1]) for (let j = 0; j < 2; j++) { c.beginPath(); const L = 150 + j * 26; const px = i => k * (18 + j * 10 + i * (.32 + j * .16) + Math.sin(i * .045 - t * .06 + j * 2) * (6 + i * .09)); for (let i = 0; i <= L; i += 10) c.lineTo(px(i), 6 + i); for (let i = L; i >= 0; i -= 10) c.lineTo(px(i) + k * (10 - i * .05), 6 + i); c.closePath(); c.fillStyle = lgrad(c, 0, 6, 0, 6 + L, [hexA(j ? o : m, .85), hexA(j ? o : m, .5), hexA(j ? o : m, 0)]); c.fill(); }
  // 날개
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); for (const low of [1, 0]) { c.save(); c.rotate(low ? .05 + flap * .05 : -.02 - flap * .07); c.scale(.93 + flap * (low ? .05 : .07), 1); auPut(c, q, low, 1); if (fade) auPut(c, 1 - q, low, fade); c.restore(); } c.restore(); }
  if (fl) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -10, 150, '#ffffff', .4); c.restore(); }
  // 머리카락(뒤)
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); const w = Math.sin(t * .05) * 5; c.beginPath(); c.moveTo(0, -78); c.bezierCurveTo(28, -80, 34, -52, 30, -26); c.bezierCurveTo(28, 6, 48 + w, 28, 40 + w, 66); c.bezierCurveTo(30 + w, 48, 20, 34, 18, 10); c.bezierCurveTo(14, 0, 8, -10, 0, -14); c.closePath(); c.fillStyle = lgrad(c, 0, -80, 20, 66, ['#ffffff', sh(m, .55), m, d]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; for (const s of [0, 1, 2]) { c.beginPath(); c.moveTo(14 + s * 5, -66 + s * 6); c.bezierCurveTo(26 + s * 2, -30, 22 + s * 4, 4, 32 + s * 3 + w, 36 + s * 7); c.stroke(); } c.restore(); }
  // 금빛 후광 고리
  c.save(); c.translate(0, -48); c.lineWidth = 6; c.strokeStyle = NAVY; c.beginPath(); c.arc(0, 0, 44, Math.PI * .82, Math.PI * 2.18); c.stroke(); c.lineWidth = 3; c.strokeStyle = lgrad(c, -44, -44, 44, 20, [GOLD[0], GOLD[1], GOLD[0]]); c.stroke(); for (let i = 0; i < 7; i++) { const an = Math.PI * (.9 + i * .2), x = Math.cos(an), y = Math.sin(an); poly(c, [[x * 46 - y * 4, y * 46 + x * 4], [x * (i === 3 ? 72 : 60), y * (i === 3 ? 72 : 60)], [x * 46 + y * 4, y * 46 - x * 4]], i % 2 ? GOLD[1] : GOLD[0], false, 1.4); } c.restore();
  // 드레스: 겹꽃잎 치마
  const petal = (a, L, w, c0, c1) => { c.save(); c.translate(0, 28); c.rotate(a + Math.sin(t * .045 + a * 4) * .035); c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(w, 10, w * .9, L * .6, 0, L); c.bezierCurveTo(-w * .9, L * .6, -w, 10, 0, -8); c.fillStyle = lgrad(c, 0, 0, 0, L, [NAVY, c0, c1]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 3; c.stroke(); c.strokeStyle = GOLD[1]; c.lineWidth = 1.4; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, L * .82); c.stroke(); c.restore(); };
  petal(.62, 70, 15, d, o); petal(-.62, 70, 15, d, o); petal(.34, 88, 17, d, m); petal(-.34, 88, 17, d, m); petal(0, 104, 18, sh(m, -.35), '#f4ffff');
  // 상체 갑옷
  c.beginPath(); c.moveTo(-17, -18); c.bezierCurveTo(-20, 2, -9, 14, -11, 34); c.quadraticCurveTo(0, 44, 11, 34); c.bezierCurveTo(9, 14, 20, 2, 17, -18); c.quadraticCurveTo(0, -10, -17, -18); c.closePath(); c.fillStyle = lgrad(c, -18, 0, 18, 0, ['#1a2260', '#5a68c8', '#1a2260']); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = GOLD[1]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-15, -12); c.quadraticCurveTo(-4, 8, 0, 32); c.quadraticCurveTo(4, 8, 15, -12); c.stroke(); c.beginPath(); c.moveTo(-11, 31); c.quadraticCurveTo(0, 40, 11, 31); c.stroke();
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); for (const [x, y, r] of [[23, -9, 0], [21, -16, 1]]) { c.beginPath(); c.moveTo(x - 10, y - 5); c.quadraticCurveTo(x + 6, y - 14, x + 18, y - 4 - r * 4); c.quadraticCurveTo(x + 6, y + 1, x - 8, y + 7); c.closePath(); c.fillStyle = lgrad(c, x - 10, y - 10, x + 14, y + 6, [GOLD[0], GOLD[1], GOLD[2]]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.8; c.stroke(); } c.restore(); }
  auGem(c, 0, -1, 7, q, m);
  // 저울: 양쪽에 떠 있는 두 색의 추
  const tl = Math.sin(t * .03) * .14; c.save(); c.translate(0, 20); c.rotate(tl); for (const k of [-1, 1]) { const x = k * 82; c.strokeStyle = NAVY; c.lineWidth = 5; c.beginPath(); c.moveTo(k * 12, 4); c.quadraticCurveTo(k * 48, 20, x, -4); c.stroke(); c.strokeStyle = lgrad(c, 0, 0, x, 0, [GOLD[1], GOLD[0], GOLD[1]]); c.lineWidth = 2.4; c.stroke(); c.save(); c.translate(x, -4); c.rotate(-tl); c.strokeStyle = GOLD[0]; c.lineWidth = 1.2; for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 14, 28); c.stroke(); } c.beginPath(); c.moveTo(-18, 28); c.bezierCurveTo(-15, 43, 15, 43, 18, 28); c.closePath(); c.fillStyle = lgrad(c, -18, 28, 18, 40, [GOLD[0], GOLD[1], GOLD[2]]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.8; c.stroke(); auGem(c, 0, 20 + Math.sin(t * .08 + k) * 2, 8, k > 0 ? 1 : 0, Q[k > 0 ? 1 : 0]); c.restore(); } c.restore();
  // 얼굴 + 왕관
  c.save(); c.translate(0, -42); auMask(c, m, d, q, ang, 1.18, wr);
  c.beginPath(); c.moveTo(-21, -13); c.bezierCurveTo(-20, -38, 20, -38, 21, -13); c.bezierCurveTo(13, -25, 5, -26, 0, -17); c.bezierCurveTo(-5, -26, -13, -25, -21, -13); c.closePath(); c.fillStyle = lgrad(c, 0, -34, 0, -12, ['#ffffff', sh(m, .5), m]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.6; c.stroke();
  for (const i of [-2, 2, -1, 1, 0]) { const h = [36, 25, 17][Math.abs(i)], x = i * 9.5, y = -27 + Math.abs(i) * 3.4, lean = i * 4; c.beginPath(); c.moveTo(x - 5.4, y + 2); c.quadraticCurveTo(x - 2 + lean * .4, y - h * .5, x + lean, y - h); c.quadraticCurveTo(x + 3 + lean * .5, y - h * .5, x + 5.4, y + 2); c.closePath(); c.fillStyle = lgrad(c, x, y - h, x, y, [GOLD[0], GOLD[1], GOLD[2]]); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.6; c.stroke(); if (i % 2 === 0) auGem(c, x + lean, y - h, i ? 2.6 : 4, q, m); }
  c.beginPath(); c.moveTo(-23, -18); c.quadraticCurveTo(0, -36, 23, -18); c.quadraticCurveTo(0, -27, -23, -18); c.fillStyle = GOLD[1]; c.fill(); c.strokeStyle = NAVY; c.lineWidth = 1.2; c.stroke(); auGem(c, 0, -24, 4.6, q, m); c.restore();
  // 반짝이는 별가루
  for (let i = 0; i < 14; i++) { const p = (t * .008 + i * .137) % 1, an = i * 2.4 + t * .004, r = 60 + p * 110; c.globalAlpha = (1 - p) * .9; c.fillStyle = i % 2 ? '#fff' : m; const x = Math.cos(an) * r, y = Math.sin(an) * r * .8, s = 2.6 * (1 - p) + .8; c.fillRect(x - s * 1.6, y - .6, s * 3.2, 1.2); c.fillRect(x - .6, y - s * 1.6, 1.2, s * 3.2); } c.globalAlpha = 1;
  if (match) { c.lineWidth = 2.5; c.strokeStyle = hexA(m, .5 + .25 * br); c.setLineDash([16, 12]); c.lineDashOffset = -t; qshape(c, 0, 0, q ? 118 : 146, q); c.stroke(); c.setLineDash([]); }
  c.restore();
}
function drawSpirit(c, e, t, ang, fl) {
  const q = e.q, m = Q[q], d = QD[q], alone = e.mate && e.mate.dead, br = Math.sin(t * .07 + q * 2), al = e.act ? 1 : .8;
  c.save(); c.translate(0, br * 4); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, e.act ? 120 : 84, m, e.act ? .5 : .28); c.restore(); c.globalAlpha = al;
  // 해 / 달 후광
  c.save(); c.translate(0, -8); if (q) { c.rotate(-.5 + br * .05); for (const [w, col] of [[0, NAVY], [2.5, 0]]) { c.beginPath(); c.arc(0, 0, 52 - w, .35, Math.PI * 1.75); c.arc(17, -9, 40 + w, Math.PI * 1.66, .42, true); c.closePath(); c.fillStyle = col || lgrad(c, -50, -40, 20, 50, [GOLD[0], GOLD[1], GOLD[2]]); c.fill(); } }
  else { c.rotate(t * .008); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); poly(c, [[-5, -42], [0, i % 2 ? -56 : -66], [5, -42]], i % 2 ? GOLD[1] : GOLD[0], false, 1.6); } c.lineWidth = 6; c.strokeStyle = NAVY; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.stroke(); c.lineWidth = 3; c.strokeStyle = GOLD[1]; c.stroke(); } c.restore();
  // 투명한 날개 두 쌍
  for (const k of [-1, 1]) for (const [a, L, w] of [[-.55, 86, 15], [.12, 66, 12]]) { c.save(); c.scale(k, 1); c.translate(10, 4); c.rotate(a + Math.sin(t * .3) * .1); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .3, -w * 1.5, L * .9, -w * 1.3, L, 0); c.bezierCurveTo(L * .8, w, L * .3, w * .8, 0, 0); c.fillStyle = lgrad(c, 0, 0, L, 0, [hexA(m, .9), hexA(sh(m, .4), .55), 'rgba(255,255,255,.75)']); c.fill(); c.strokeStyle = hexA(d, .9); c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .9; for (const s of [-.5, 0, .4]) { c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(L * .5, w * s * 1.4, L * .9, w * s * .5); c.stroke(); } c.restore(); }
  // 불꽃 꼬리
  for (const [w, L, a, b] of [[25, 96, d, m], [17, 78, m, sh(m, .5)], [9, 54, '#fff', sh(m, .7)]]) { const s = Math.sin(t * .1) * 9; c.beginPath(); c.moveTo(-w, 16); c.bezierCurveTo(-w * 1.1, 46, -w * .2 + s, 58, s * 1.6, 12 + L); c.bezierCurveTo(w * .7 + s, 56, w * 1.1, 44, w, 16); c.closePath(); c.fillStyle = lgrad(c, 0, 14, 0, 12 + L, [a, b, hexA(m, 0)]); c.fill(); }
  // 옷깃 갑옷
  poly(c, [[-26, 20], [-14, 10], [0, 18], [14, 10], [26, 20], [12, 32], [0, 46], [-12, 32]], lgrad(c, -26, 10, 26, 40, [GOLD[0], GOLD[1], GOLD[2]]), false, 2.2); auGem(c, 0, 27, 6, q, m);
  // 불꽃 머리카락
  for (const [k, w0] of [[1, 1], [.72, .75]]) for (let i = 0; i < 7; i++) { const j = [0, 6, 1, 5, 2, 4, 3][i], u = j - 3, x = u * 6.6 * w0, h = (24 + (3 - Math.abs(u)) * 11) * k, sw = Math.sin(t * .13 + j) * 5 + u * 7; c.beginPath(); c.moveTo(x - 9 * w0, -12); c.bezierCurveTo(x - 9 * w0, -18 - h * .5, x + sw * .3, -16 - h * .7, x + sw, -18 - h); c.bezierCurveTo(x + sw * .5 + 5, -16 - h * .6, x + 10 * w0, -18 - h * .3, x + 9 * w0, -12); c.quadraticCurveTo(x, 6 - Math.abs(u) * 3, x - 9 * w0, -12); c.closePath(); c.fillStyle = lgrad(c, 0, -18 - h, 0, -6, k === 1 ? [sh(m, .35), m, d] : ['#fff', sh(m, .6), m]); c.fill(); if (k === 1) { c.strokeStyle = NAVY; c.lineWidth = 1.6; c.stroke(); } }
  c.save(); c.translate(0, -6); auMask(c, m, d, q, ang, 1.3, alone); c.restore();
  poly(c, [[-22, -24], [-11, -32], [0, -25], [11, -32], [22, -24], [11, -22], [0, -15], [-11, -22]], lgrad(c, -22, -32, 22, -14, [GOLD[0], GOLD[1], GOLD[0]]), false, 1.6); auGem(c, 0, -22, 4, q, m);
  for (let i = 0; i < 3; i++) { const an = t * .035 * (q ? -1 : 1) + i * TAU / 3, x = Math.cos(an) * 66, y = 12 + Math.sin(an) * 22; auGem(c, x, y, 5.5, q, m); }
  if (fl) { c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 90, '#ffffff', .5); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = 1; c.restore();
}

/* ---------- 11스테이지: 달 표면 · 월광 기사 ---------- */
const EFUL = 550; // 일식이 시작되고 화면을 덮는 레이저 경고가 뜨는 때
const ECF = 600; // 일식이 다 차는 데 걸리는 시간 (10초)
const MR = 930, MB = 232; // 보스전 달 반지름, 달 아래 끝 높이
const moonCache = {};
// 달 그림을 한 번만 그려 두고 재사용 (red = 일식 때의 붉은 달)
function moonTex(kind, red) {
  const key = kind + (red ? 'r' : ''); if (moonCache[key]) return moonCache[key];
  const cap = kind === 'cap', S = cap ? 2 : 1, x0 = cap ? -200 : -500, y0 = cap ? -60 : -500, w = cap ? 940 : 1000, h = cap ? 310 : 1000, R = cap ? MR : 490, cx = cap ? W / 2 : 0, cy = cap ? MB - MR : 0, rg = mulberry(cap ? 77 : 41), rr = (a, b) => a + (b - a) * rg();
  const cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S; const c = cv.getContext('2d'); c.scale(S, S); c.translate(-x0, -y0);
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
  const g = cap ? lgrad(c, 0, y0, 0, MB, ['#eef1fb', '#cfd5e8', '#a9b1cc']) : (() => { const q = c.createRadialGradient(-150, -170, 30, 0, 0, R); q.addColorStop(0, '#fbfcff'); q.addColorStop(.6, '#cdd3e6'); q.addColorStop(1, '#8c95b6'); return q; })(); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  for (let i = 0; i < 16; i++) { const x = rr(x0, x0 + w), y = rr(y0, y0 + h), r = rr(40, cap ? 130 : 170), q = c.createRadialGradient(x, y, r * .2, x, y, r); q.addColorStop(0, `rgba(96,106,146,${rr(.2, .42)})`); q.addColorStop(1, 'rgba(96,106,146,0)'); c.fillStyle = q; c.beginPath(); c.ellipse(x, y, r, r * rr(.5, .9), rr(0, 3), 0, TAU); c.fill(); }
  for (let i = 0; i < 1500; i++) { c.fillStyle = rg() < .5 ? 'rgba(255,255,255,.22)' : 'rgba(60,70,110,.2)'; const s = rr(.6, 2.2); c.fillRect(rr(x0, x0 + w), rr(y0, y0 + h), s, s); }
  // 분화구: 큰 것부터. 빛은 왼쪽 위에서
  const cr = []; for (let i = 0; i < (cap ? 90 : 120); i++) cr.push([rr(x0, x0 + w), rr(y0, y0 + h), Math.pow(rg(), 3.2) * (cap ? 46 : 60) + 3]); cr.sort((a, b) => b[2] - a[2]);
  for (const [x, y, r] of cr) { if (Math.hypot(x - cx, y - cy) > R - r * .6) continue; const sq = cap ? .72 : 1; c.save(); c.translate(x, y); c.scale(1, sq);
    const hal = c.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.55); hal.addColorStop(0, 'rgba(255,255,255,.4)'); hal.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hal; c.beginPath(); c.arc(0, 0, r * 1.55, 0, TAU); c.fill();
    c.fillStyle = lgrad(c, -r, -r, r, r, ['#59628a', '#8d96b8', '#d3d9ea']); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(70,78,116,.35)'; c.beginPath(); c.arc(r * .08, r * .08, r * .68, 0, TAU); c.fill();
    c.lineWidth = Math.max(1, r * .1); c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(0, 0, r, .1, 1.9); c.stroke(); c.strokeStyle = 'rgba(48,54,90,.7)'; c.beginPath(); c.arc(0, 0, r, 3.2, 5); c.stroke();
    if (r > 17) { c.fillStyle = '#dfe4f2'; c.beginPath(); c.arc(0, 0, r * .15, 0, TAU); c.fill(); c.fillStyle = 'rgba(48,54,90,.5)'; c.beginPath(); c.arc(r * .08, r * .1, r * .1, 0, TAU); c.fill(); } c.restore(); }
  if (red) { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff3d28'; c.fillRect(x0, y0, w, h); c.fillStyle = '#d98a80'; c.fillRect(x0, y0, w, h); c.globalCompositeOperation = 'source-over'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < (cap ? 15 : 20); i++) { let x = rr(x0, x0 + w), y = rr(y0 + (cap ? 90 : 0), y0 + h), a = rr(0, TAU); const pts = [[x, y]]; for (let k = 0; k < 7; k++) { a += rr(-.8, .8); x += Math.cos(a) * rr(12, 30); y += Math.sin(a) * rr(8, 20); pts.push([x, y]); } for (const [lw, col] of [[9, 'rgba(255,90,20,.28)'], [4, '#ff7a1e'], [1.6, '#ffe9a0']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); } } }
  const lb = c.createRadialGradient(cx, cy, R * (cap ? .93 : .62), cx, cy, R); lb.addColorStop(0, 'rgba(14,16,46,0)'); lb.addColorStop(1, red ? 'rgba(60,0,8,.62)' : 'rgba(14,18,52,.55)'); c.fillStyle = lb; c.fillRect(x0, y0, w, h); c.restore();
  return moonCache[key] = { cv, x0, y0, w, h, R, cx, cy };
}
function drawMoon(c, p, red, t, off = 0) {
  const m = moonPos(p); m.y += off; const al = clamp((m.r - 640) / 230, 0, 1), rim = red > .5 ? '#ff5a3a' : '#cfe0ff';
  c.save(); for (const [lw, a] of [[46, .07], [26, .1], [12, .16]]) { c.strokeStyle = hexA(rim, a + .05 * Math.sin(t * .04)); c.lineWidth = lw * Math.min(1, m.r / 200 + .25); c.beginPath(); c.arc(m.x, m.y, m.r, 0, TAU); c.stroke(); }
  const put = (kind, rd, a) => { if (a <= 0) return; const T = moonTex(kind, rd), k = m.r / T.R; c.globalAlpha = a; c.drawImage(T.cv, m.x + (T.x0 - T.cx) * k, m.y + (T.y0 - T.cy) * k, T.w * k, T.h * k); c.globalAlpha = 1; };
  if (al < 1) { put('disc', false, 1); put('disc', true, red); } if (al > 0) { put('cap', false, al); put('cap', true, al * red); }
  c.strokeStyle = hexA(red > .5 ? '#ffb08a' : '#ffffff', .8); c.lineWidth = 2.5; c.beginPath(); c.arc(m.x, m.y, m.r - 1, 0, TAU); c.stroke(); c.restore(); return m;
}
// 진행도 p(0~1) → 달 위치와 크기. p = 1 이면 화면 위쪽을 가득 채워요
function moonPos(p) { const r = 28 * Math.pow(MR / 28, p), b = 150 + (MB - 150) * p + 140 * Math.sin(Math.PI * p); return { x: W / 2, y: b - r, r }; }
// 보스 체력 10%마다 깨져 나가는 자리 [x, 크기]
const BITES = [[150, 20], [398, 23], [270, 17], [62, 25], [482, 26], [212, 24], [338, 27], [106, 22], [440, 30]];
let moonCrk = null;
// 금: 체력이 깎인 만큼 아래 가장자리에서 위로 뻗어 올라가며 속이 달아올라요
function drawCracks(c, k, red, t, hit, sy) {
  if (!moonCrk) { const rg = mulberry(1111), rr = (a, b) => a + (b - a) * rg(); moonCrk = []; for (let i = 0; i < 15; i++) { const x0 = 18 + (i * 211 % 505), mk = (x, y, a, n, st) => { const q = [[x, y]]; for (let j = 0; j < n; j++) { a += rr(-1.15, 1.15); a += (-Math.PI / 2 - a) * .3; const L = rr(6, 21); x += Math.cos(a) * L; y += Math.sin(a) * L * .85; q.push([x, y]); } moonCrk.push({ at: st, q, w: n / 9 }); return q; }; const at = .04 + i * .052, q = mk(x0, sy(x0), -Math.PI / 2 + rr(-.5, .5), 9 + (rg() * 4 | 0), at); for (const j of [3, 6]) mk(q[j][0], q[j][1], -Math.PI / 2 + (rg() < .5 ? -1 : 1) * rr(.7, 1.2), 4, at + .07 + j * .012); } }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; const pul = .75 + .25 * Math.sin(t * .1), heat = clamp(k * 1.5 - .15, 0, 1);
  for (const w of moonCrk) { const f = clamp((k - w.at) * 5, 0, 1); if (f <= 0) continue; const N = f * (w.q.length - 1); c.beginPath(); c.moveTo(w.q[0][0], w.q[0][1]); for (let i = 1; i <= Math.ceil(N); i++) { const u = Math.min(1, N - i + 1), a = w.q[i - 1], b = w.q[i]; c.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); }
    const W0 = (1.8 + k * 2.2) * (.45 + w.w * .55); c.strokeStyle = red ? 'rgba(40,2,8,.8)' : 'rgba(30,32,62,.85)'; c.lineWidth = W0 + 1.2; c.stroke(); // 처음엔 검은 금, 점점 용암처럼 달아올라요
    if (heat > 0) { for (const [lw, col] of [[W0 * 3.6, `rgba(255,90,20,${(.3 * pul + (hit ? .2 : 0)) * heat})`], [W0 * 1.25, `rgba(255,${hit ? 170 : 112},30,${heat})`], [W0 * .5, `rgba(255,236,170,${heat * (hit ? 1 : pul)})`]]) { c.strokeStyle = col; c.lineWidth = lw; c.stroke(); } } }
  BITES.forEach(([x, r], i) => { if (k * 10 < i + 1) return; const y = sy(x) + 5, rg = mulberry(500 + i), n = 9; const pt = []; for (let j = 0; j <= n; j++) { const a = Math.PI + j / n * Math.PI, q = r * (.75 + .45 * rg()); const px = x + Math.cos(a) * q * 1.3; pt.push([px, j % n ? y + Math.sin(a) * q : sy(px) + 1]); } c.beginPath(); for (const q of pt) c.lineTo(q[0], q[1]); const e = pt[n][0], b0 = pt[0][0]; c.lineTo(e, sy(e) + 5); c.lineTo(x, sy(x) + 5); c.lineTo(b0, sy(b0) + 5); c.closePath(); c.fillStyle = red ? '#1c0a1c' : '#0d1128'; c.fill(); c.beginPath(); for (const q of pt) c.lineTo(q[0], q[1]); c.strokeStyle = `rgba(255,130,50,${.35 + .35 * pul})`; c.lineWidth = 5; c.stroke(); c.strokeStyle = hit ? '#fff4c8' : '#ffc27a'; c.lineWidth = 1.8; c.stroke(); });
  c.restore();
}
// 달의 눈: 평소에는 감고 있다가 일식이 되면 떠요
function moonEye(c, x, y, op, ax, ay, t) {
  const w = 92, h = 34 * op; c.save(); c.translate(x, y); if (op > .05) glow(c, 0, 0, 150, '#ff3b20', .5 * op);
  c.lineCap = 'round'; if (op < .5) { c.globalAlpha = 1 - op * 2; const lid = c.createRadialGradient(0, -4, 6, 0, -4, w); lid.addColorStop(0, 'rgba(255,255,255,.5)'); lid.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.scale(1, .42); c.fillStyle = lid; c.beginPath(); c.arc(0, -4, w, 0, TAU); c.fill(); c.restore(); c.fillStyle = '#2c3360'; c.beginPath(); c.moveTo(-w, -8); c.quadraticCurveTo(0, 40, w, -8); c.quadraticCurveTo(0, 22, -w, -8); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-w * .8, 5); c.quadraticCurveTo(0, 42, w * .8, 5); c.stroke(); c.strokeStyle = 'rgba(44,51,96,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-w * .8, -24); c.quadraticCurveTo(0, -4, w * .8, -24); c.stroke(); c.globalAlpha = 1; }
  if (op > .05) { const eye = () => { c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * .5, -h * 1.5, w * .5, -h * 1.5, w, 0); c.bezierCurveTo(w * .5, h * 1.3, -w * .5, h * 1.3, -w, 0); c.closePath(); }; eye(); c.fillStyle = '#14020a'; c.fill(); c.save(); eye(); c.clip(); const ix = ax * 26, iy = ay * 7, ig = c.createRadialGradient(ix, iy, 2, ix, iy, 34); ig.addColorStop(0, '#fff2b0'); ig.addColorStop(.3, '#ff8a1e'); ig.addColorStop(.75, '#d3121e'); ig.addColorStop(1, '#4a0010'); c.fillStyle = ig; c.beginPath(); c.arc(ix, iy, 33, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,220,120,.55)'; c.lineWidth = 1.4; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .01; c.beginPath(); c.moveTo(ix + Math.cos(a) * 13, iy + Math.sin(a) * 13); c.lineTo(ix + Math.cos(a) * 29, iy + Math.sin(a) * 29); c.stroke(); } c.fillStyle = '#0a0006'; c.beginPath(); c.ellipse(ix, iy, 6 + 2 * Math.sin(t * .2), 27, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - 10, iy - 11, 4.5, 0, TAU); c.fill(); c.restore(); eye(); c.strokeStyle = '#2a0610'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffb45a'; c.lineWidth = 2.2; c.stroke(); }
  c.restore();
}
// 월광 기사: 은빛 갑옷 · 망토 · 긴 창 (아래쪽이 앞)
function drawKnight(c, e, t, F) {
  const an = e.an === undefined ? Math.PI / 2 : e.an, go = e.st === 2, sil = F ? ['#fff', '#fff', '#fff'] : ['#ffffff', '#aab6da', '#4c5688'], G = F ? ['#fff', '#fff', '#fff'] : GOLD;
  c.rotate(an - Math.PI / 2); if (!F) glow(c, 0, 0, 44, e.st === 1 ? '#ff6a5a' : '#bcd4ff', .4);
  if (go) for (const k of [-1, 0, 1]) { c.fillStyle = lgrad(c, 0, -110, 0, -8, ['rgba(190,214,255,0)', 'rgba(190,214,255,.65)']); c.beginPath(); c.moveTo(k * 14 - 6, -10); c.lineTo(k * 14, -90 - (k ? 0 : 28)); c.lineTo(k * 14 + 6, -10); c.fill(); }
  const w = Math.sin(t * .22) * 4; c.beginPath(); c.moveTo(-14, -6); c.bezierCurveTo(-26, -26, -22 + w, -42, -15 + w, -52); c.lineTo(-5 + w, -44); c.lineTo(w, -56); c.lineTo(6 + w, -44); c.lineTo(16 + w, -52); c.bezierCurveTo(22 + w, -42, 26, -26, 14, -6); c.closePath(); c.fillStyle = F ? '#fff' : lgrad(c, 0, -54, 0, -6, ['#7a1f4a', '#c23a5e', '#5a1840']); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 2; c.stroke();
  // 창
  c.save(); c.translate(15, 0); c.fillStyle = lgrad(c, -3, 0, 3, 0, G); c.fillRect(-2.5, -34, 5, 62); c.strokeStyle = NAVY; c.lineWidth = 1.4; c.strokeRect(-2.5, -34, 5, 62); c.beginPath(); c.moveTo(-10, 24); c.quadraticCurveTo(0, 32, 10, 24); c.lineTo(4, 34); c.lineTo(0, 76); c.lineTo(-4, 34); c.closePath(); c.fillStyle = lgrad(c, -8, 0, 8, 0, sil); c.fill(); c.lineWidth = 1.8; c.stroke(); if (e.st === 1 && Math.floor(t / 5) % 2) glow(c, 0, 72, 20, '#ff5a4a', .9); c.restore();
  // 몸통 · 어깨
  c.beginPath(); c.moveTo(-13, -8); c.quadraticCurveTo(0, -16, 13, -8); c.lineTo(10, 14); c.quadraticCurveTo(0, 22, -10, 14); c.closePath(); c.fillStyle = lgrad(c, -13, -8, 13, 14, sil); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 2; c.stroke(); for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 15, -3, 8, 10, k * .25, 0, TAU); c.fillStyle = lgrad(c, k * 15 - 8, -10, k * 15 + 8, 8, sil); c.fill(); c.stroke(); c.strokeStyle = G[1]; c.lineWidth = 1.6; c.beginPath(); c.arc(k * 15, -3, 6, .4, 2.6); c.stroke(); c.strokeStyle = NAVY; c.lineWidth = 2; }
  // 방패 (초승달 문장)
  c.save(); c.translate(-17, 9); c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(0, -14, 9, -10); c.quadraticCurveTo(10, 6, 0, 14); c.quadraticCurveTo(-10, 6, -9, -10); c.fillStyle = F ? '#fff' : lgrad(c, -9, -12, 9, 12, ['#3a4a9a', '#1a2260']); c.fill(); c.strokeStyle = G[1]; c.lineWidth = 2; c.stroke(); c.fillStyle = G[0]; c.beginPath(); c.arc(0, -1, 5, .6, 5.2); c.arc(2.4, -2, 4, 4.9, .9, true); c.fill(); c.restore();
  // 투구
  c.beginPath(); c.moveTo(-10, 2); c.bezierCurveTo(-13, -14, 13, -14, 10, 2); c.lineTo(5, 14); c.lineTo(0, 18); c.lineTo(-5, 14); c.closePath(); c.fillStyle = lgrad(c, -10, -10, 10, 14, sil); c.fill(); c.strokeStyle = NAVY; c.lineWidth = 2; c.stroke(); c.fillStyle = NAVY; c.beginPath(); c.moveTo(-8, 4); c.lineTo(0, 7); c.lineTo(8, 4); c.lineTo(6, 9); c.lineTo(0, 11); c.lineTo(-6, 9); c.closePath(); c.fill(); c.fillStyle = e.st === 1 || go ? '#ff5a4a' : '#7fd8ff'; c.fillRect(-5, 6.4, 3.4, 2); c.fillRect(1.6, 6.4, 3.4, 2); poly(c, [[-3, -9], [0, -20], [3, -9]], G[1], F, 1.4);
}

/* ---------- 스테이지 배경 (위에서 내려다본 땅) ---------- */
class Ground {
  constructor(s) { this.s = s; this.d = []; this.p = []; for (let i = 0; i < 26; i++) this.add(rnd(-40, H)); for (let i = 0; i < 70; i++) this.p.push({ x: rnd(0, W), y: rnd(0, H), z: rnd(.3, 1) }); }
  add(y) { const s = this.s, r = Math.random(), o = { x: rnd(-20, W + 20), y, r: rnd(.7, 1.3), a: rnd(0, TAU) };
    o.k = [r < .5 ? 'flower' : r < .8 ? 'bush' : 'tree', r < .45 ? 'pool' : r < .8 ? 'reed' : 'log', r < .5 ? 'dune' : r < .75 ? 'rock' : r < .92 ? 'cactus' : 'bone', r < .5 ? 'pine' : r < .8 ? 'ice' : 'drift', r < .55 ? 'lava' : r < .85 ? 'crack' : 'rock', r < .5 ? 'isle' : r < .8 ? 'rift' : 'crystal', 'crystal', r < .3 ? 'planet' : r < .75 ? 'roid' : 'nebula', r < .12 ? 'planet' : r < .82 ? 'roid' : 'nebula', r < .12 ? 'planet' : r < .5 ? 'roid' : 'nebula', r < .06 ? 'planet' : r < .6 ? 'roid' : 'nebula'][s];
    o.sp = o.k === 'isle' ? rnd(.5, 1.1) : o.k === 'planet' ? rnd(.25, .45) : o.k === 'nebula' ? .3 : o.k === 'roid' ? rnd(.8, 1.6) : 1; if (o.k === 'planet') { o.c = ['#3f6fd8', '#c86a3a', '#7a4fd0', '#3fb8a8', '#d8a03a'][Math.random() * 5 | 0]; o.ring = Math.random() < .5; } this.d.push(o); }
  draw(c, T, spd, sx = 0) {
    const s = this.s, P = PAL[s], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.grd[0]); g.addColorStop(1, P.grd[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (s >= 7) { // 우주: 별 3겹 + 은하수 띠
      c.save(); c.globalCompositeOperation = 'lighter'; const my = (T * .3 * spd) % (H * 2);
      for (let i = 0; i < 2; i++) { const y = ((i * H + T * .25 * spd) % (H * 2)) - H * .5, ng = c.createRadialGradient(W * (.3 + i * .4), y, 10, W * (.3 + i * .4), y, 360); ng.addColorStop(0, s === 8 ? (i ? 'rgba(200,80,140,.24)' : 'rgba(255,130,60,.18)') : i ? 'rgba(120,60,200,.22)' : 'rgba(40,120,255,.22)'); ng.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ng; c.fillRect(0, y - 360, W, 720); }
      if (s === 9) for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 0; x <= W; x += 30) c.lineTo(x, 130 + k * 260 + Math.sin(x * .012 + T * .008 + k * 2) * 46); for (let x = W; x >= 0; x -= 30) c.lineTo(x, 270 + k * 260 + Math.sin(x * .014 + T * .006 + k) * 40); c.closePath(); c.fillStyle = ['rgba(40,150,170,.07)', 'rgba(60,100,190,.07)', 'rgba(40,150,170,.06)'][k]; c.fill(); }
      c.restore();
      for (const q of this.p) { q.y += (q.z * q.z * 3 + .2) * spd; if (q.y > H) { q.y = 0; q.x = rnd(0, W); } const tw = .55 + .45 * Math.sin(T * .08 + q.x); c.fillStyle = q.z > .85 ? `rgba(180,220,255,${tw})` : `rgba(255,255,255,${q.z * .8 * tw})`; const sz = q.z * 2.4; c.fillRect(q.x, q.y, sz, sz); if (q.z > .9) { c.fillRect(q.x - 3, q.y + sz / 2 - .5, sz + 6, 1); c.fillRect(q.x + sz / 2 - .5, q.y - 3, 1, sz + 6); } } }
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
      case 'planet': { const R = 34 * r; c.save(); c.translate(x, y); const g = c.createRadialGradient(-R * .4, -R * .4, 4, 0, 0, R); g.addColorStop(0, '#ffffff55'); g.addColorStop(.25, o.c); g.addColorStop(1, '#05081a'); c.globalAlpha = .42; c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); if (o.ring) { c.strokeStyle = 'rgba(220,200,160,.55)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, R * 1.7, R * .4, -.3, 0, TAU); c.stroke(); } c.restore(); break; }
      case 'roid': c.fillStyle = this.s === 8 ? '#33202e' : '#2a2f48'; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + o.a, rr = (9 + (i * 37 % 5) * 2) * r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); c.fillStyle = this.s === 8 ? '#4a3040' : '#454c70'; c.beginPath(); c.arc(x - 3, y - 3, 4 * r, 0, TAU); c.fill(); break;
      case 'nebula': { const g = c.createRadialGradient(x, y, 4, x, y, 110 * r); g.addColorStop(0, o.a > 3 ? 'rgba(255,90,200,.16)' : 'rgba(80,200,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 110 * r, 0, TAU); c.fill(); break; }
      case 'crystal': c.fillStyle = '#7a4fd0'; c.beginPath(); c.moveTo(x, y - 18 * r); c.lineTo(x + 8 * r, y); c.lineTo(x, y + 18 * r); c.lineTo(x - 8 * r, y); c.fill(); break;
    }
  }
}

/* =================================================================
   스토리 게임
   ================================================================= */
export class Story extends Base {
  // o: { dragon, stage(1~6), items, dname, onEnd, onHud, onPause, onChoice(cards, pick, title), cutin }
  constructor(cv, o) {
    super(cv); this.o = o; this.D = DRAGONS[o.dragon]; this.S = o.stage; this.ch = o.stage >= 8; this.si = o.stage - 1; this.sk = this.si === 6; this.lv = this.sk ? 0 : Math.min(this.si, 5); this.st = this.sk ? HIDDEN : this.ch ? CHAL[o.stage - 8] : STAGES[this.si]; this.R = this.sk ? HIDDEN.R : this.ch ? chR(this.st) : ROUNDS; this.P = PAL[this.si]; this.fi = this.si === 11; if (!this.fi && !this.sk) this.bg = new Ground(this.si);
    this.gun = storyGun(this.D); this.ts = TSCALE[this.D.tier]; this.pvp = false; this.rng = Math.random;
    const it = o.items || {};
    this.bf = { atk: 0, spd: 0, multi: 0 };
    if (it.power) { this.bf.atk++; this.bf.spd++; }
    this.pl = { x: W / 2, y: H - 150, vx: 0, vy: 0, tilt: 0, hp: this.D.hp + (it.heart ? 2 : 0), cd: 0, inv: 120, clone: 0, dir: -1, slow: 0 };
    this.pl.mhp = this.pl.hp; this.gauge = it.charge ? 100 : 20; this.au = this.si === 9; this.lu = this.si === 10; this.mp = 0; this.ma = 0; this.moff = -300; this.ec = 0; this.shield = 0; this.col = 0; this.sq = 0; // 10스테이지: 내 색
    this.pb = []; this.eb = []; this.E = []; this.items = []; this.hz = []; this.score = 0; this.round = 0; this.cleared = 0;
    this.boss = null; if (this.fi) this.finInit(); if (this.sk) this.skyInit(); this.state = 'rest'; this.restT = 40; this.frozen = 0; this.dark = 0; this.wind = null; this.gimT = 300; this.spMul = 1;
    cv.onpointerdown = e => { if (!this.alive) return; this.pd = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
    cv.onpointermove = e => { if (!this.pd) return; const r = cv.getBoundingClientRect(), k = W / r.width * 1.2; this.drag.dx += (e.clientX - this.pd.x) * k; this.drag.dy += (e.clientY - this.pd.y) * k; this.pd = { x: e.clientX, y: e.clientY }; };
    cv.onpointerup = cv.onpointercancel = () => { this.pd = null; };
  }
  get g() { return gOf(this.S, Math.max(1, this.round)); }
  // 11스테이지는 3라운드뿐이라, 난이도는 다른 스테이지의 6·8·10라운드 정도로 계산해요
  get er() { return this.fi ? [6, 6, 6, 7, 7, 7, 8, 8, 9, 9, 10][this.round] : this.lu ? [6, 6, 8, 10][this.round] : this.round; }
  isB(r) { return this.sk ? r === 3 : this.fi ? r === 5 || r === 10 : this.lu ? r === 3 : r % 5 === 0; }
  get F() { return this.sk ? this.dps * .055 : this.fi ? [40, 40, 56, 76, 126, 156, 222, 288, 360, 444, 70][this.round] : this.ch ? chF(Math.max(1, this.er)) * (this.st.hm || 1) * (this.lu ? (this.round <= 1 ? .4 : 1) : this.si >= 8 && this.round <= 4 ? .8 : 1) : hpF(this.S, Math.max(1, this.round)); }
  // 발사 간격(프레임). 공속이 딱 떨어지지 않는 용(6.5 등)은 반올림하지 않고 남은 만큼 다음 발에 이어서 맞춰요
  get gap() { const v = this.gun.rate * Math.pow(.9, this.bf.spd); return Math.max(3, Number.isInteger(this.gun.rate) ? Math.round(v) : v); }
  get es() { return 2.5 + this.lv * .36 + this.er * (this.ch ? .09 : .05); }
  get rm() { return this.ch ? (.75 + this.er * .03) * (this.fi ? 1.1 : this.si === 8 ? (this.megaSeen ? .9 : 1.02) : this.au ? (this.round <= 2 ? 1.15 : 1.45) : this.lu ? 1.4 : 1) : 1 + this.lv * .18 + this.round * .028; }
  onKey(e) { if (e.code === 'KeyX' || e.code === 'KeyK') this.special(); if (e.code === 'KeyP' || e.code === 'Escape') this.o.onPause && this.o.onPause(); }
  // ---- 필살기용 world 인터페이스
  pos() { return this.pl; }
  targets() { return this.E.filter(e => !e.dead && (e.y > -30 || e.moon)); }
  hurt(o, x, y, r, amt, once, opt) { for (const e of this.E) { if (e.dead || (once && once.has(e))) continue; if ((e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) { if (once) once.add(e); if (opt && opt.slow) e.slow = opt.slow; this.hitE(e, amt, x, y); } } }
  clearB(o, fn) { this.eb = this.eb.filter(b => !fn(b)); }
  freeze(o, f) { this.frozen = f; }
  pull(o, x, y, R, s) { for (const e of this.E) { if (e.boss || e.big) continue; const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < R * 1.8 && d > 4) { e.x += dx / d * s; e.y += dy / d * s; } } }
  inv(o, f) { this.pl.inv = Math.max(this.pl.inv, f); }
  clone(o, f) { this.pl.clone = f; }
  spawn(o, l) { this.pb.push(...l); }
  special() { if (!this.alive || this.paused || this.gauge < 100) return; if (this.fin) return this.finSpecial(); this.gauge = 0; this.spMul = (1 + .12 * this.bf.atk) * 1.4; castSpecials(this.D.sp, 'me', this, this.D, Math.random, this.o.cutin); if (this.lu) { this.shield = 300; this.pl.inv = Math.max(this.pl.inv, 300); } // 11스테이지: 필살기를 쓰면 5초 동안 새벽 보호막
   
    for (const e of this.E) if (e.big && !e.dead) this.later(24, () => this.hitE(e, e.mhp * .55)); } // 거대 소행성은 필살기에 크게 부서져요

  /* ---- 라운드 진행 ---- */
  nextRound() {
    this.round++; const r = this.round, boss = this.isB(r); if (this.fi) this.si = 11;
    this.kills = 0; this.quota = boss ? 10 + this.lv * 2 + r * .4 | 0 : 18 + Math.floor(r * 1.25) + this.lv * 2; if (this.si === 8) { if (!boss) this.quota = Math.round(this.quota * (r <= 4 ? .65 : 1.3)) + (r >= 2 && r <= 4 ? 5 : 0); this.emT = 260; } else if (this.au) { if (!boss) this.quota = Math.round(this.quota * (r <= 3 ? .7 : r === 4 ? .85 : 1.2)); this.emT = 300; this.stT = 420; this.gimT = 50; if (r <= 2) this.later(130, () => { this.banner = { t: '', s: r === 1 ? '나와 같은 색 탄은 흡수해요!' : '오로라 커튼을 지나면 색이 바뀌어요!', l: 170 }; }); } else if (this.lu) { this.quota = [0, 58, 72, 0][r]; this.gimT = 260; this.knT = 200; } else if (this.ch && !boss && r >= 4) this.quota = Math.round(this.quota * 1.5 * (r >= 6 ? 1.2 : 1)); if (this.fi) { dkCache.clear(); this.finRound(r); } this.spawnT = 40; this.state = 'wave'; if (this.si === 8 && !this.fi && (r === 3 || r === 6 || r === 9)) this.later(260, () => this.megaWarn()); // 챌린저스: 4라운드부터 몬스터 1.5배
    this.banner = { t: `${this.S}-${r}`, s: this.lu && r < 3 ? (r === 1 ? '달을 향해' : '달 표면 접근') : r === this.R ? '최종 보스 라운드' : boss ? `중간 보스 라운드 ${['I', 'II', 'III'][r / 5 - 1]}` : this.st.n, l: 110 }; if (this.fi) this.banner = this.finBar(r); if (this.sk) this.banner = this.skyRound(r);
    SFX.tone(660, .15, 'square', .04, 990);
  }
  roundClear() {
    this.cleared = this.round; this.state = 'rest'; this.restT = 100; this.hz = [];
    for (const b of this.eb) this.fx.part(b.x, b.y, '#fff', 1, 1, 14, 2); this.eb = [];
    const r = this.round;
    if (r >= this.R) { this.state = 'end'; this.banner = { t: '스테이지 정복!', s: this.st.n, l: 999 }; this.pl.inv = 999; setTimeout(() => this.o.onEnd({ cleared: this.cleared, score: this.score, done: true }), 2000); return; }
    this.banner = { t: `${this.S}-${r} 클리어!`, s: '', l: 80 };
    SFX.tone(523, .4, 'sine', .05, 1046);
    if (this.fi && r === 9) this.later(30, () => { for (const o of [-50, 50]) this.drop(clamp(this.pl.x + o, 60, W - 60), 150, 'heart'); }); // 최종 결전 앞의 숨 고르기
    if (this.sk) this.later(30, () => { for (const o of [-46, 46]) this.drop(clamp(this.pl.x + o, 60, W - 60), 150, 'orb'); }); // 히든: 라운드마다 강화 오브 두 개
    if (this.isB(r)) this.later(30, () => this.drop(clamp(this.pl.x, 60, W - 60), 150, 'orb')); // 중간 보스 보상: 강화 오브 하나
  }
  applyBuff(k) {
    const P = this.pl, B = BUFFS[k];
    if (k === 'heal') { P.mhp++; P.hp = Math.min(P.mhp, P.hp + 1); } else this.bf[k] = Math.min(B.max, this.bf[k] + 1);
    this.fx.ring(P.x, P.y, B.c, 80, 24, 6); this.fx.part(P.x, P.y, B.c, 16, 4, 26, 3); SFX.pick();
    this.pop = { t: B.n + (k !== 'heal' ? ` Lv.${this.bf[k]}` : ''), c: B.c, l: 70 };
  }

  /* ---- 적 ---- */
  addE(type, x, y, o) {
    const d = ET[type], tough = (this.si === 2 ? 1.5 : 1) * (this.ch && this.er >= 6 && !this.lu && !this.fi ? 1.5 : 1); // 8스테이지 6라운드부터 체력 1.5배
    const e = Object.assign({ type, x, y, t: 0, ft: rnd(0, 40), hp: d.hp * this.F * tough, r: d.r, sc: d.sc, g: d.g, fl: 0, slow: 0, ph: rnd(0, TAU), vx: 0, vy: 0, mv: 'sine' }, o);
    switch (type) {
      case 'grunt': if (e.x0 === undefined) e.x0 = x; if (!e.vy) e.vy = rnd(1.6, 2.4) + this.lv * .15; e.rt = 150 / this.rm; break;
      case 'diver': e.vy = 3.4 + this.lv * .25; e.ty = rnd(110, 300); break;
      case 'shooter': e.ty = rnd(90, 320); e.rt = Math.max(36, 92 / this.rm); break;
      case 'tank': e.rt = 110 / this.rm; e.vy = this.si === 2 ? .45 : .55; break;
      case 'spinner': e.ty = rnd(120, 340); e.rt = Math.max(40, 84 / this.rm); break;
      case 'sniper': e.ty = rnd(80, 240); e.aimT = 0; break;
      case 'splitter': e.vy = 1.1; e.x0 = x; e.rt = 120 / this.rm; break;
      case 'mini': e.vy = 2.8; break;
      case 'knight': e.st = 0; e.sT = 0; e.an = Math.PI / 2; if (e.ty === undefined) e.ty = rnd(110, 210); break;
      case 'bomber': e.side = x < W / 2 ? 1 : -1; e.vx = 2.4 * e.side; e.y = rnd(90, 260); e.rt = 64 / this.rm; break;
    }
    if (this.si === 8 && type === 'grunt' && Math.random() < .7) e.quiet = 1;
    if (this.si === 7 && type === 'grunt') { e.quiet = 1; if (Math.random() < .5) e.bm = rnd(40, 120); } // 챌린저스: UFO 절반이 일직선 레이저를 쏴요
    if (this.au && e.q === undefined) e.q = this.waveQ(); // 1라운드 초록, 2라운드 보라, 3라운드부터 섞여요
    e.mhp = e.hp; this.E.push(e); return e;
  }
  // 편대: 라운드가 오를수록 다양하고 촘촘하게
  waveQ() { return this.round === 1 ? 0 : this.round === 2 ? 1 : this.wq === undefined ? Math.random() * 2 | 0 : this.wq; }
  spawn1() {
    if (this.sk) return this.skySpawn();
    if (this.au) this.wq = Math.random() * 2 | 0; // 편대마다 한 가지 색
    const pool = POOL[this.si], r = this.er, k = Math.random(), x = rnd(60, W - 60);
    const t = pool[Math.floor(Math.random() * pool.length)];
    if (t === 'grunt') {
      const f = Math.random() * Math.min(1, .35 + r * .05);
      if (f < .25) { const xx = rnd(100, W - 100); for (let i = 0; i < 4 + (r > 10 ? 2 : 0); i++) this.addE('grunt', xx, -30 - i * 44); }
      else if (f < .45) { for (let i = 0; i < 6; i++) this.addE('grunt', 60 + i * 84, -30 - Math.abs(i - 2.5) * 30, { x0: null, vy: 1.8 + this.lv * .15, mv: 'line' }); }
      else if (f < .65) { const side = Math.random() < .5 ? -1 : 1; for (let i = 0; i < 5; i++) this.addE('grunt', side < 0 ? -20 - i * 40 : W + 20 + i * 40, 60 + i * 10, { x0: null, vx: -side * 2.8, vy: 1, mv: 'sweep', cx: side }); }
      else if (f < .82) { const cx = rnd(150, W - 150); for (let i = 0; i < 7; i++) this.addE('grunt', cx + (i - 3) * 34, -30 - Math.abs(i - 3) * 34, { x0: null, vy: 2.1 + this.lv * .15, mv: 'line' }); }
      else { for (let i = 0; i < 5; i++) this.addE('grunt', x, -30 - i * 40, { x0: x, mv: 'zig', zz: i % 2 ? 1 : -1 }); }
      return;
    }
    if (t === 'diver') { const n = r > 12 ? 5 : 3; for (let i = 0; i < n; i++) this.addE('diver', clamp(x, 90, W - 90) + (i - (n - 1) / 2) * 36, -30 - Math.abs(i - (n - 1) / 2) * 24); return; }
    if (t === 'knight') { const n = this.round === 1 ? 2 : 3; for (let i = 0; i < n; i++) this.addE('knight', W * (i + 1) / (n + 1) + rnd(-40, 40), -40 - i * 34); return; }
    if (t === 'bomber') return void this.addE('bomber', Math.random() < .5 ? -30 : W + 30, 0);
    if (t === 'shooter' && r > 8 && k < .4) { for (const xx of [W * .25, W * .75]) this.addE('shooter', xx, -30); return; }
    this.addE(t, x, -30);
  }
  addBoss() {
    if (this.sk) return this.skyBoss();
    if (this.fi) return this.round === 10 ? this.addApoc() : this.addShadow();
    if (this.au && this.round === 5) { // 쌍둥이 정령: 둘 다 쓰러뜨려야 끝나요
      const hp = 240 * this.F * 2 * .5, mk = q => { const e = this.addE('grunt', W / 2 + (q ? 1 : -1) * 120, -140, { type: 'boss', boss: 1, fin: false, draw: 'twin', pats: ['a'], hp, q, r: 46, sc: 1250 * this.S, g: 20 }); e.mhp = hp; e.ph = 0; e.k2 = 0; return e; };
      const a = mk(0), b = mk(1); a.mate = b; b.mate = a; this.boss = a; this.banner = { t: '중간 보스!', s: this.st.mid, l: 150 }; SFX.tone(90, 1, 'sawtooth', .08, 60); this.shake = 12; return;
    }
    const fin = this.round === this.R, def = BOSS[this.si][fin ? 'fin' : 'mid'], lvl = fin ? 3 : this.round / 5;
    const hp = fin && this.st.bhp || (fin ? 720 * (this.si === 5 ? 1.6 : this.ch ? 1.25 * .75 * (this.st.bm || 1) : 1) : 240 * (1 + (lvl - 1) * .25) * (this.si === 8 ? .7 : 1)) * this.F * (this.ch ? 2 : 1); // 챌린저스 보스 체력 2배
    if (this.lu) { const e = this.addE('grunt', W / 2, -698, { type: 'boss', boss: 1, moon: 1, fin, draw: 'moon', pats: def.pats, hp, r: MR, sc: 8000 * this.S, g: 30 }); Object.assign(e, { mhp: hp, ph: 0, pt: 0, pi: 0, et: 780, es: 0, eT: 0, gx: W / 2 }); this.boss = e; this.banner = { t: '최종 보스!', s: this.st.boss, l: 150 }; SFX.tone(70, 1.4, 'sawtooth', .08, 45); this.shake = 18; return; }
    const e = this.addE('grunt', W / 2, -150, { type: 'boss', boss: 1, fin, draw: def.draw, pats: fin ? def.pats : def.pats.slice(0, lvl + 2), hp, r: this.si === 8 ? (fin ? 122 : 62) : fin ? 72 : 58, sc: fin ? 8000 * this.S : 2500 * this.S, g: 30 });
    e.mhp = hp; e.ph = 0; this.boss = e; this.mbT = 600;
    this.banner = { t: fin ? '최종 보스!' : '중간 보스!', s: fin ? this.st.boss : `${this.st.mid} ${['I', 'II', 'III'][lvl - 1]}`, l: 150 };
    SFX.tone(90, 1, 'sawtooth', .08, 60); this.shake = 12;
  }
  eshot(x, y, a, s, o) { const b = Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 6 }, o); if (this.au && b.q === undefined) b.q = this.sq; this.eb.push(b); }
  aim(e) { return Math.atan2(this.pl.y - e.y, this.pl.x - e.x); }
  // 스테이지마다 다른 공격 방식
  shoot(e, kind) {
    const a = this.aim(e), es = this.es, s = this.si;
    if (kind === 'shooter') {
      if (s === 0) this.eshot(e.x, e.y, a, es * .8);
      else if (s === 1) { for (const o of [-.12, .12]) this.eshot(e.x, e.y, a + o, es * .9); }
      else if (s === 2) { for (let i = -1; i <= 1; i++) this.eshot(e.x, e.y, a + i * .2, es); }
      else if (s === 3) { for (let i = 0; i < 3; i++) this.later(i * 6, () => !e.dead && this.eshot(e.x, e.y, this.aim(e), es * 1.5, { r: 5, k: 'shard' })); }
      else if (s === 4) this.eshot(e.x, e.y, a, es * .8, { r: 10, st2: 45, sn: 6 });
      else if (s === 10) { for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y, a + i * .19, es * .85); }
      else if (s === 9) { const n = this.round >= 6 ? 2 : 1; for (let i = -n; i <= n; i++) this.eshot(e.x, e.y, a + i * .22, es * .85); }
      else if (s === 8) { for (const o of [-.13, .13]) this.eshot(e.x, e.y, a + o, es * .95, { r: 8, k: 'rock' }); }
      else { for (const k of [-1, 1]) this.eshot(e.x, e.y, a - k * .6, es, { av: k * .012 }); }
    } else if (kind === 'tank') {
      if (s <= 1) { for (let i = -1; i <= 1; i++) this.eshot(e.x, e.y + 20, a + i * .24, es * .9, { r: 8 }); }
      else if (s === 2) { for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 20, a + i * .2, es * .85, { r: 8 }); }
      else if (s === 3) { for (let i = 0; i < 10; i++) this.eshot(e.x, e.y, i / 10 * TAU, es * .7, { r: 7, k: 'shard' }); }
      else if (s === 4) { for (const o of [-.4, 0, .4]) this.eshot(e.x, e.y + 20, a + o, es * .7, { r: 10, st2: 50, sn: 6 }); }
      else if (s === 10) { for (let i = 0; i < 12; i++) this.eshot(e.x, e.y, i / 12 * TAU + e.t * .03, es * .75, { r: 7 }); }
      else if (s === 9) { for (let i = 0; i < 12; i++) this.eshot(e.x, e.y, i / 12 * TAU + e.t * .03, es * .75, { r: 7 }); }
      else if (s === 8) { for (let i = 0; i < 8; i++) this.eshot(e.x, e.y, i / 8 * TAU + e.t * .03, es * .75, { r: 7, k: 'shard' }); }
      else { for (let i = 0; i < 12; i++) this.later(i * 3, () => !e.dead && this.eshot(e.x, e.y, e.t * .2 + i * .5, es * .85)); }
    }
  }
  upE(e, f) {
    if (this.sk) return this.skyE(e, f); if (e.type === 'bh') return this.upHole(e, f);
    const es = this.es; e.t += f; e.ft += f; if (this.au) this.sq = e.q;
    switch (e.type) {
      case 'grunt':
        if (e.mad) { const P = this.pl; if (!e.go && Math.hypot(P.x - e.x, P.y - e.y) < 250) { const a = this.aim(e); e.go = 1; e.vx = Math.cos(a) * 7; e.vy = Math.max(4, Math.sin(a) * 7); SFX.tone(900, .1, 'square', .025, 1300); } if (!e.go) e.x += clamp(P.x - e.x, -1.4, 1.4) * f; else e.x += e.vx * f; e.y += e.vy * f; break; }
        if (e.bm !== undefined && e.y > 50 && e.y < H * .5) { e.bm -= f; if (e.bm <= 0 && !e.bw) { e.bw = 30; } if (e.bw > 0 && (e.bw -= f) <= 0) { e.bw = 0; e.bm = rnd(150, 230) / this.rm; for (let i = 0; i < 4; i++) this.later(i * 3, () => !e.dead && this.eb.push({ x: e.x, y: e.y + 16, vx: 0, vy: 12, r: 5, k: 'beam' })); SFX.tone(1500, .08, 'square', .02, 900); } }
        if (e.mv === 'sweep') { e.x += e.vx * f; e.y += e.vy * f; e.vy += .012 * f; }
        else if (e.mv === 'line') e.y += e.vy * f;
        else if (e.mv === 'zig') { e.y += e.vy * f; e.x = e.x0 + e.zz * 70 * Math.sin(e.t * .05); }
        else { e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .05 + e.ph) * 44; }
        if (this.si >= 1 && !e.quiet && e.ft >= e.rt && e.y > 50 && e.y < H * .6) { e.ft = 0; this.eshot(e.x, e.y, this.aim(e), es * .9); } break;
      case 'diver': if (!e.go && e.y > e.ty) { e.go = 1; const a = this.aim(e), v = 5 + this.lv * .35; e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v; if (this.si >= 3) this.eshot(e.x, e.y, a, es); } e.x += e.vx * f; e.y += e.vy * f; break;
      case 'shooter': if (e.t < 600) e.y += (e.ty - e.y) * .03 * f; else e.y += 2.5 * f; e.x += Math.sin(e.t * .02) * .7 * f; if (e.ft >= e.rt && e.t < 600 && e.y > 20) { e.ft = 0; this.shoot(e, 'shooter'); } break;
      case 'tank': e.y += e.vy * f; if (e.ft >= e.rt && e.y > 30) { e.ft = 0; this.shoot(e, 'tank'); } break;
      case 'spinner': if (e.t < 640) e.y += (e.ty - e.y) * .03 * f; else e.y += 2 * f; if (e.ft >= e.rt && e.y > 40 && e.t < 640) { e.ft = 0; const n = this.ch ? 9 : 8 + this.lv * 2, alt = (e.t / e.rt | 0) % 2; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .05, es * (alt && i % 2 ? .6 : .85), this.si >= 4 ? { av: alt ? .006 : -.006 } : null); } break;
      case 'sniper': if (e.t < 480) e.y += (e.ty - e.y) * .04 * f; else e.y += 2.4 * f; if (e.t > 50 && e.t < 480) { e.aimT += f; if (e.aimT > 70) { e.aimT = 0; for (const o of this.si >= 4 ? [-.08, 0, .08] : [0]) this.eshot(e.x, e.y, e.la + o, es * 2.4, { r: 5, k: 'shard' }); } else if (e.aimT < 36) e.la = this.aim(e); } break;
      case 'splitter': e.y += e.vy * f; e.x = e.x0 + Math.sin(e.t * .03) * 30; if (this.si >= 2 && e.ft >= e.rt && e.y > 40) { e.ft = 0; for (let i = 0; i < 6; i++) this.eshot(e.x, e.y, i / 6 * TAU, es * .7); } break;
      case 'mini': e.y += e.vy * f; e.x += clamp(this.pl.x - e.x, -1, 1) * .7 * f; break;
      case 'bomber': e.x += e.vx * f; e.y += Math.sin(e.t * .05) * .5; if (e.ft >= e.rt && e.x > 20 && e.x < W - 20) { e.ft = 0; this.eb.push({ x: e.x, y: e.y + 16, vx: 0, vy: 1.8, r: 9, k: 'bomb', t: 0 }); } if (e.x < -60 || e.x > W + 60) e.dead = 1; break;
      case 'knight': // 등장 → 조준(붉은 점선) → 돌진
        if (e.st === 0) { e.y += Math.max(1.5, (e.ty - e.y) * .06) * f; if (e.y >= e.ty - 2) { e.st = 1; e.sT = 0; } }
        else if (e.st === 1) { e.sT += f; if (e.sT < 48) { const w = this.aim(e); e.an += clamp(Math.atan2(Math.sin(w - e.an), Math.cos(w - e.an)), -.09, .09) * f; } if (e.sT >= 68) { e.st = 2; SFX.tone(420, .22, 'sawtooth', .04, 140); } }
        else { const v = 12 + this.er * .25; e.x += Math.cos(e.an) * v * f; e.y += Math.sin(e.an) * v * f; if (this.T % 2 === 0) this.fx.part(e.x, e.y, '#cfe0ff', 1, 1.5, 16, 3); if (e.y < -120) e.dead = 1; } break;
      case 'roid': case 'mega': if (e.ga) { e.vy += e.ga * f; if (this.T % 3 === 0) { const k = rnd(-.95, .95); this.fx.p.push({ k: 0, x: e.x + k * e.r, y: e.y + Math.sqrt(1 - k * k) * e.r * (Math.random() < .5 ? 1 : -1), vx: k * .6, vy: rnd(-5, -3), c: Math.random() < .5 ? '#ffb35a' : '#a8806e', l: 34, ml: 34, r: rnd(2, 5) }); } } if (e.ay && e.vy < 4) e.vy += e.ay * f; e.x += e.vx * f; e.y += e.vy * f; e.rot += e.vr * f; break;
      case 'boss': this.upBoss(e, f); break;
    }
  }
  // 11스테이지 최종 보스: 달 그 자체. 위쪽이 전부 달이라 어디를 쏴도 맞아요
  sy(x) { if (this.fi) return this.boss ? 250 : 62; const m = moonPos(this.mp); return m.y + this.moff + Math.sqrt(Math.max(0, m.r * m.r - (x - m.x) ** 2)); }
  knights(n) { const P = this.pl, x0 = Math.random() < .6 ? clamp(P.x, 60, W - 60) : rnd(60, W - 60); for (let i = 0; i < n; i++) { const x = i ? 50 + (x0 - 50 + i * (W - 100) / n) % (W - 100) : x0, y = this.sy(x); this.addE('knight', x, y - 30, { ty: y + 34 + (i % 2) * 16 }); this.fx.part(x, y, '#dfe8ff', 10, 3, 24, 3); } SFX.tone(260, .3, 'triangle', .05, 520); }
  // 일식 때 달에서 뛰쳐나오는 화난 토끼: 내려오다가 가까워지면 달려들어요
  madRabbits(n) { const o = rnd(0, W); for (let i = 0; i < n; i++) { const x = 40 + (o + i * (W - 80) / n) % (W - 80), y = this.sy(x) - 10, m = this.addE('grunt', x, y, { mad: 1, quiet: 1, vy: rnd(3.2, 4) }); m.hp *= .45; m.mhp = m.hp; this.fx.part(x, y + 20, '#ff6a4a', 8, 3, 22, 3); } SFX.tone(700, .18, 'square', .03, 1150); }
  // 맞받아치기: 새벽 광선이 붉은 레이저를 밀어 올려 달에 되돌려 줘요
  upClash(e) {
    const P = this.pl; e.clash++; P.inv = Math.max(P.inv, 30); this.shake = Math.max(this.shake, 7); const k = Math.min(1, e.clash / 85); e.cy = P.y - 70 + (this.sy(P.x) - (P.y - 70)) * (k * k * (3 - 2 * k));
    this.fx.part(P.x + rnd(-30, 30), e.cy, Math.random() < .5 ? '#ffe27a' : '#ff6a3a', 5, 8, 24, 4); if (e.clash % 9 === 0) SFX.tone(300 + e.clash * 5, .12, 'sawtooth', .03, 500 + e.clash * 6);
    if (e.clash >= 92) { e.clash = 0; e.en = EFUL + 225; this.shake = 26; this.flash = 12; SFX.boom(true); for (const o of [-120, 0, 120]) { const x = clamp(P.x + o, 40, W - 40), y = this.sy(x) - 30; this.fx.part(x, y, '#ffe27a', 34, 9, 46, 6); this.fx.ring(x, y, '#fff3c0', 150, 28, 9); } this.pop = { t: '레이저를 되받아쳤어요!', c: '#ffe27a', l: 90 }; this.hitE(e, e.mhp * .05); }
  }
  upBossMoon(e, f) {
    e.kick = (e.kick || 0) * .84; if (e.bk >= 7 && this.T % 7 === 0) { const x = rnd(20, W - 20); this.fx.part(x, this.sy(x) - rnd(4, 50), '#ff8a3a', 2, 1.6, 34, 3); } // 많이 다치면 틈에서 불티가 새어 나와요
    const m = moonPos(this.mp); e.x = m.x; e.y = m.y + this.moff; e.r = m.r; if (this.moff < 0) return;
    const P = this.pl, es = this.es, hpr = e.hp / e.mhp, ph = hpr < .3 ? 3 : hpr < .65 ? 2 : 1, at = x => Math.atan2(P.y - this.sy(x), P.x - x), shot = (x, a, s, o) => this.eshot(x, this.sy(x) + 6, a, s, o);
    if (ph !== e.phase) { if (e.phase) { this.banner = { t: '', s: ph === 3 ? '달이 부서지고 있어요!' : '셀레노스가 분노했어요!', l: 100 }; this.shake = 16; SFX.tone(100, .8, 'sawtooth', .06, 50); } e.phase = ph; }
    // 일식: 10초에 걸쳐 서서히 차오름(그동안 평소 공격) → 좁은 레이저 난사 + 화난 토끼 돌격 → 화면을 덮는 레이저 1번(필살기로 맞받아치기, 맞으면 즉사) → 숨 고르기
    if (e.es === 0) { if ((e.et -= f) <= 0) { e.es = 1; e.eT = 0; this.banner = { t: '', s: '일식이 차오르기 시작해요', l: 120 }; SFX.tone(140, 2, 'sine', .07, 90); } }
    else if (e.es === 1) { e.eT += f; if (Math.floor(e.eT / 120) !== Math.floor((e.eT - f) / 120)) SFX.tone(150 + e.eT * .25, .5, 'sine', .05, 190 + e.eT * .3); if (e.eT >= ECF) { e.es = 2; e.eT = 0; e.en = 0; e.clash = 0; this.shake = 18; this.flash = 6; this.banner = { t: '일식', s: '', l: 60 }; SFX.boom(true); } if (e.eT > ECF - 120 || e.es === 2) return; }
    else if (e.es === 2) {
      if (e.clash > 0) return this.upClash(e);
      const n = e.en = (e.en || 0) + 1, gap = [26, 23, 20][ph - 1], wn = 48, // 경고 0.8초 뒤 발사
         al = () => { SFX.tone(880, .16, 'square', .04, 880); this.later(16, () => SFX.tone(660, .16, 'square', .04, 660)); };
      const lz = (x, w = 100, dl = 0, act = 15) => this.later(1 + dl, () => { if (this.boss !== e || e.dead) return; this.hz.push({ k: 'mlz', qk: 1, x: clamp(x, w / 2, W - w / 2), w, t: 0, warn: wn, act }); SFX.tone(980, .05, 'square', .025, 980); });
      if (n === 1) { e.sd = Math.random() < .5; al(); }
      if ((n > 12 && n < 150 || n > 365 && n < 490) && n % gap === 0) { lz(P.x, 92, 0, 11); if (ph >= 2 && n % (gap * 2) === 0) lz(P.x + (P.x < W / 2 ? 1 : -1) * 230, 80, 0, 11); } // 지금 있는 자리를 계속 노려요
      if (n === 172) for (let i = 0; i < 5; i++) lz(e.sd ? 54 + i * 108 : W - 54 - i * 108, 108, i * 22); // 한쪽 끝에서 반대쪽 끝까지 훑기
      if (n === 285) for (let q = 0; q < 3; q++) for (const x of q % 2 ? [162, 378] : [54, 270, 486]) lz(x, 92, q * 30); // 빗살: 안전한 칸이 번갈아 바뀌어요
      if (n < 460 && n % (ph === 3 ? 80 : 100) === 6) this.madRabbits(ph >= 2 ? 4 : 3);
      if (n === EFUL) { this.gauge = 100; this.hz.push({ k: 'mlz', full: 1, x: W / 2, w: W, t: 0, warn: 170, act: 80 }); al(); for (let q = 1; q < 4; q++) this.later(q * 40, al); }
      if (n >= EFUL + 265) { e.es = 3; e.eT = 0; } return; }
    else { e.eT += f; if (e.eT >= 80) { e.es = 0; e.et = ph === 3 ? 700 : 960; e.pt = 0; e.ph = 0; } return; }
    e.pt += f; if (e.pt >= 235) { e.pt = 0; e.ph = 999; e.pi++; } const pat = e.pats[e.pi % e.pats.length]; e.ph += f;
    const iv = { lance: 112, split: 82, craters: 56, rows: 60 }[pat] * (ph === 3 ? .76 : ph === 2 ? .88 : 1); if (e.ph < iv) return; e.ph = 0;
    switch (pat) {
      case 'lance': this.knights(ph >= 2 ? 4 : 3); break;
      case 'split': for (let i = 0; i < 3; i++) { const x = 90 + i * 180 + rnd(-40, 40); shot(x, at(x) + rnd(-.15, .15), es * .62, { r: 15, st2: 54, sn: 9 + ph }); } break;
      case 'craters': for (let k = 0; k < 2; k++) { const x = rnd(50, W - 50), a = at(x); for (let i = -3; i <= 3; i++) shot(x, a + i * .17, es * .9, { r: 6 }); this.fx.ring(x, this.sy(x), '#ffe9a8', 34, 16, 4); } break;
      case 'rows': { e.gx = clamp(e.gx + rnd(-170, 170), 80, W - 80); for (let i = 0; i < 15; i++) { const x = 12 + i * 37; if (Math.abs(x - e.gx) > 62) shot(x, Math.PI / 2, es * .72, { r: 7, c: '#bcd4ff' }); } break; }
    }
  }
  upBoss(e, f) {
    if (this.fi) return e.fin ? this.upApoc(e, f) : this.upShadow(e, f);
    if (e.moon) return this.upBossMoon(e, f);
    if (e.y < 180) { e.y += 1.3 * f; return; }
    if (this.au) return this.upBossAurora(e, f);
    if (this.si === 8) return this.upBossRock(e, f);
    if (this.ch) return this.upBossCh(e, f);
    e.x = W / 2 + Math.sin(e.t * .011) * 140; e.y = 180 + Math.sin(e.t * .017) * 22;
    const rage = e.hp < e.mhp * .45, q = (rage ? .68 : 1) * (1 - this.round * .012), pat = e.pats[Math.floor(e.t / 280) % e.pats.length];
    e.ph += f; const iv = { fan3: 34, fan5: 40, fan7: 46, ring: 60, spiral: 5, spiral3: 6, wall: 86, summon: 160, lance: 70, poison: 80, heads: 22, hands: 70, dark: 30, burst: 62, rocks: 12, sand: 30, icicle: 20, column: 62, geyser: 54, meteor: 36, homing: 54, gravity: 30, curve: 40, accel: 44, split: 70, flower: 64, cross: 4 }[pat] * q;
    if (e.ph < iv) return; e.ph = 0;
    const es = this.es, a = this.aim(e), P = this.pl;
    const fan = n => { for (let i = 0; i < n; i++) this.eshot(e.x, e.y + 40, a + (i - (n - 1) / 2) * .15, es + .5); };
    switch (pat) {
      case 'fan3': fan(3); break; case 'fan5': fan(5); break; case 'fan7': fan(7); break;
      case 'ring': { const n = 16 + this.lv * 3 + (rage ? 8 : 0); for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + e.t * .02, es * .8, { r: 7 }); break; }
      case 'spiral': for (const o of [0, Math.PI]) this.eshot(e.x, e.y, e.t * .09 + o, es * .95); if (rage) this.eshot(e.x, e.y, -e.t * .09, es * .95); break;
      case 'spiral3': for (let k = 0; k < 3; k++) this.eshot(e.x, e.y, e.t * .07 + k * TAU / 3, es); break;
      case 'cross': { const b = e.t * .03; for (let k = 0; k < 4; k++) this.eshot(e.x, e.y, b + k * Math.PI / 2, es * .9, { r: 5 }); break; }
      case 'curve': for (const k of [-1, 1]) for (let i = 0; i < 9; i++) this.eshot(e.x, e.y, a + k * (.9 - i * .05) , es * (.7 + i * .04), { av: -k * .014 }); break;
      case 'accel': for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 30, a + i * .1, 1, { ac: .09, mx: es * 2.2, r: 6 }); break;
      case 'split': for (const o of [-.5, 0, .5]) this.eshot(e.x, e.y + 30, a + o, es * .7, { r: 12, st2: 55, sn: 10 }); break;
      case 'flower': { const n = 12; for (let i = 0; i < n; i++) for (const v of [.6, .9]) this.eshot(e.x, e.y, i / n * TAU + (v > .7 ? TAU / n / 2 : 0), es * v, { r: 6 }); break; }
      case 'wall': { const gap = rnd(70, W - 70); for (let x = 15; x < W; x += 30) if (Math.abs(x - gap) > 56) this.eshot(x, -10, Math.PI / 2, es * .8, { r: 7, k: this.si === 3 ? 'shard' : null }); break; }
      case 'summon': for (let i = 0; i < 4; i++) this.addE(this.si >= 4 ? 'diver' : 'grunt', 70 + i * 130, -30); break;
      case 'lance': for (let i = 0; i < 8; i++) this.later(i * 4, () => this.eshot(e.x, e.y + 40, a, es * 1.7, { r: 6 })); break;
      case 'poison': this.hz.push({ k: 'puddle', x: clamp(P.x + rnd(-80, 80), 40, W - 40), y: -40, r: 38, vy: 1.7 }); break;
      case 'heads': for (const hx of [-90, 0, 90]) { const x = e.x + hx, y = e.y + 30; this.eshot(x, y, Math.atan2(P.y - y, P.x - x), es * 1.15); } break;
      case 'hands': this.hz.push({ k: 'hand', x: P.x, y: P.y, t: 0, warn: 46, act: 30, r: 36 }); break;
      case 'dark': this.dark = 300; break;
      case 'burst': for (let i = 0; i < 4; i++) this.later(i * 6, () => { const aa = this.aim(e); for (const o of [-.07, .07]) this.eshot(e.x, e.y + 30, aa + o, es * 2, { r: 5, k: 'shard' }); }); break;
      case 'rocks': this.eb.push({ x: rnd(20, W - 20), y: -20, vx: 0, vy: es * 1.25, r: 16, k: 'rock' }); break;
      case 'sand': this.wind = { dir: Math.random() < .5 ? -1 : 1, t: 260 }; break;
      case 'icicle': this.hz.push({ k: 'icicle', x: Math.random() < .45 ? P.x : rnd(20, W - 20), t: 0, warn: 36 }); break;
      case 'column': this.hz.push({ k: 'col', x: clamp(P.x + rnd(-30, 30), 30, W - 30), t: 0, warn: 46, act: 26, w: 36, c: '#bfe6ff' }); break;
      case 'geyser': this.hz.push({ k: 'col', x: clamp(P.x + rnd(-40, 40), 30, W - 30), t: 0, warn: 42, act: 30, w: 42, c: '#ff7a1a' }); break;
      case 'meteor': this.hz.push({ k: 'met', x: clamp(P.x + rnd(-60, 60), 40, W - 40), y: clamp(P.y + rnd(-60, 60), 200, H - 80), t: 0, warn: 46, r: 58 }); break;
      case 'homing': for (const o of [-.6, .6]) this.eshot(e.x, e.y + 30, a + o, es * .75, { r: 9, ho: 1, life: 240 }); break;
      case 'gravity': this.hz.push({ k: 'well', x: rnd(80, W - 80), y: rnd(H * .45, H * .75), t: 0, life: 220, r: 60 }); break;
    }
    if (pat === 'dark' || pat === 'sand' || pat === 'gravity') e.ph = -320;
  }
  // 챌린저스 보스: 화면을 빠르게 휘젓고, 돌진하고, 분열탄을 쏴요
  upBossCh(e, f) {
    const fin = e.fin, hpr = e.hp / e.mhp, P = this.pl, es = this.es;
    const ph = hpr < .22 ? 3 : hpr < .5 ? 2 : 1;
    if (ph !== e.phase) { if (e.phase) { this.banner = { t: '', s: ph === 3 ? (fin ? '궤도 붕괴! 오르비스가 폭주해요!' : '코메타가 폭주해요!') : (fin ? '오르비스가 분노했어요! 더 빨라져요!' : '코메타가 빨라졌어요!'), l: 110 }; this.shake = 14; SFX.tone(120, .6, 'sawtooth', .06, 60); e.ph = -40; } e.phase = ph; }
    const spd = (fin ? [0, .1, .14, .19] : [0, .05, .07, .1])[ph];
    (e.trail || (e.trail = [])).unshift({ x: e.x, y: e.y }); if (e.trail.length > 8) e.trail.pop();
    if (e.dash) { // 돌진: 경고선 → 빠르게 돌진 → 복귀
      const d = e.dash; d.t += f;
      if (d.t < d.warn) { e.x += (d.ox - e.x) * .2; e.y += (d.oy - e.y) * .2; }
      else { const dx = d.tx - e.x, dy = d.ty - e.y, dist = Math.hypot(dx, dy), v = fin ? 19 : 14; if (dist > v) { e.x += dx / dist * v * f; e.y += dy / dist * v * f; if (this.T % 2 === 0) this.fx.part(e.x, e.y, fin ? '#ffd23f' : '#7fe0ff', 2, 2, 18, 4); } else { if (ph >= 2 || fin) { const n = fin ? 14 : 10; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU, es * .7, { r: 6 }); } this.shake = 8; e.dash = null; e.tx = rnd(90, W - 90); e.ty = rnd(150, 300); } }
      return;
    }
    e.mt = (e.mt || 0) - f;
    if (e.mt <= 0 || Math.hypot(e.tx - e.x, e.ty - e.y) < 10) { e.tx = rnd(80, W - 80); e.ty = rnd(140, fin ? 340 : 300); e.mt = (fin ? 50 : 80) / ph; }
    e.x += (e.tx - e.x) * spd * f; e.y += (e.ty - e.y) * spd * f;
    const pat = e.pats[Math.floor(e.t / (fin ? 200 : 240)) % e.pats.length];
    e.ph += f; const iv = { dash: 130, split: 66, galaxy: 74, barrage: 44, starfall: 10, wallb: 240 }[pat] * (ph === 3 ? .7 : ph === 2 ? .85 : 1);
    if (fin && ph === 3 && this.T % 8 === 0) for (const o of [0, Math.PI]) this.eshot(e.x, e.y, e.t * .11 + o, es * .8, { r: 5 });
    if (fin && ph >= 2 && this.T % 70 === 0) for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 30, this.aim(e) + i * .16, es * 1.1, { r: 6 }); // 이동하면서 조준 부채꼴 // 궤도 붕괴: 끊임없는 나선
    if (e.ph < iv) return; e.ph = 0;
    const a = this.aim(e);
    switch (pat) {
      case 'dash': e.dash = { t: 0, warn: ph === 3 ? 26 : 38, ox: e.x, oy: e.y, tx: clamp(P.x, 50, W - 50), ty: clamp(P.y, 200, H - 140) }; SFX.tone(300, .3, 'sawtooth', .04, 900); break;
      case 'split': { const n = fin ? 3 + (ph >= 2 ? 1 : 0) : 3; for (let i = 0; i < n; i++) this.eshot(e.x, e.y + 30, a + (i - (n - 1) / 2) * .42, es * .65, { r: 13, st2: 48, sn: fin ? 10 : 8 }); break; }
      case 'galaxy': { const n = 10 + ph * 2; for (const k of [-1, 1]) for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + (k > 0 ? 0 : TAU / n / 2), es * .75, { av: k * .011, r: 6 }); break; }
      case 'barrage': for (let i = 0; i < 3 + ph; i++) this.later(i * 5, () => { if (e.dead) return; const aa = this.aim(e); for (const o of [-.16, 0, .16]) this.eshot(e.x, e.y + 30, aa + o, es * 1.55, { r: 5, k: 'shard' }); }); break;
      case 'starfall': for (let k = 0; k < (ph >= 2 ? 2 : 1); k++) this.eshot(rnd(10, W - 10), -10, Math.PI / 2 + rnd(-.15, .15), es * rnd(.9, 1.5), { r: 6, k: 'shard' }); break;
      case 'wallb': this.addBar(2.6 + ph * .3, 130, 0); break;
    }
  }
  // ---- 9스테이지 소행성 ----
  addRock(x, r, o) { const n = 9 + (r > 40 ? 4 : 0); return this.addE('roid', x, -r - 20, Object.assign({ rock: 1, r, hp: ET.roid.hp * this.F * (r / 30) ** 1.5, vx: rnd(-.6, .6), vy: rnd(2.6, 3.6) + this.round * .08, rot: rnd(0, TAU), vr: rnd(-.03, .03), sh: [...Array(n)].map(() => rnd(.8, 1.08)), cr: [...Array(r > 40 ? 7 : 3)].map(() => [rnd(0, TAU), rnd(.15, .62), rnd(.12, .24)]) }, o)); }
  megaWarn() { // 거대 소행성: 다른 소행성과 같은 경고 표시만 나와요
    if (!this.alive) return; this.gauge = Math.max(this.gauge, 90);
    this.hz.push({ k: 'rw', x: W / 2, t: 0, warn: 70, r: ET.mega.r, big: 1 });
  }
  // 체력은 지금 화력에 맞춰 정해요: 화면을 꽉 막고 내려와서, 닿기 전에 필살기까지 써서 부숴야 해요
  addMega(x) {
    this.megaSeen = 1; this.gauge = Math.max(this.gauge, 90); // 부딪히면 즉사라서 필살기를 곧 쓸 수 있게 해 줘요
    const B = this.bf, n = 1 + B.multi, dps = this.gun.dmg * (1 + .12 * B.atk) * (n > 1 ? .8 * n : 1) * 60 / this.gap;
    return this.addRock(x, ET.mega.r, { type: 'mega', big: 1, hp: dps * 33, y: -ET.mega.r - 20, vx: 0, vy: .7, ga: .0004, vr: (Math.random() < .5 ? -1 : 1) * .0025, sh: [...Array(22)].map(() => rnd(.965, 1)), cr: [...Array(13)].map(() => [rnd(0, TAU), rnd(.12, .82), rnd(.05, .15)]), sc: ET.mega.sc, g: 0 });
  }
  drawRock(c, e) {
    const R = e.r, n = e.sh.length, F = e.fl > 0 && !e.big && this.T % 6 < 3; c.save(); c.translate(e.x, e.y);
    c.rotate(e.rot);
    const g = c.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R * 1.1); const DK = this.fi; g.addColorStop(0, F ? '#fff' : DK ? '#4a4a58' : e.big ? '#8d8298' : this.lu ? '#8f8a9c' : '#c79a80'); g.addColorStop(.6, F ? '#fff' : DK ? '#1d1d27' : e.big ? '#4c4458' : this.lu ? '#544e66' : '#83594a'); g.addColorStop(1, F ? '#fff' : DK ? '#050508' : e.big ? '#1e1828' : this.lu ? '#25213a' : '#3c2326');
    const path = () => { c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; c.lineTo(Math.cos(a) * R * e.sh[i], Math.sin(a) * R * e.sh[i]); } c.closePath(); };
    path(); c.fillStyle = g; c.fill(); c.lineJoin = 'round'; c.strokeStyle = DK ? (e.big ? '#9a6bff' : '#ff3a55') : e.big ? '#ff8a4a' : '#ffb35a'; c.lineWidth = e.big ? 5 : 3; c.stroke(); c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
    if (!F) for (const [a, d, r] of e.cr) { const x = Math.cos(a) * d * R, y = Math.sin(a) * d * R; c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.arc(x, y, r * R, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * R, .4, 2.4); c.stroke(); }
    if (e.big && e.hp < e.mhp * .9) { const nk = Math.ceil((1 - e.hp / e.mhp) * 9); c.strokeStyle = `rgba(255,${120 + 50 * Math.sin(this.T * .1) | 0},50,.9)`; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < nk; i++) { const a = i * 4 / 9 * TAU + .4; c.beginPath(); c.moveTo(Math.cos(a) * R * .2, Math.sin(a) * R * .2); c.lineTo(Math.cos(a + .25) * R * .5, Math.sin(a + .25) * R * .5); c.lineTo(Math.cos(a + .1) * R * .82, Math.sin(a + .1) * R * .82); c.stroke(); } }
    c.restore();
  }
  // ---- 10스테이지 오로라 ----
  // 오로라 커튼: 반반 또는 세 칸으로 나뉜 두 색. 지나간 칸의 색으로 내 색이 바뀌어요
  addCurtain() { const q = Math.random() * 2 | 0, n = this.round >= 6 && Math.random() < .5 ? 3 : 2; this.hz.push({ k: 'cur', y: -70, vy: 2.5, t: 0, segs: [...Array(n)].map((_, i) => ({ x0: W / n * i, x1: W / n * (i + 1), q: (q + i) % 2 })) }); }
  setCol(q) { if (this.col === q) return; this.col = q; const P = this.pl; this.fx.ring(P.x, P.y, Q[q], 90, 22, 6); this.fx.part(P.x, P.y, Q[q], 18, 4, 26, 3); SFX.tone(q ? 520 : 780, .18, 'triangle', .05, q ? 780 : 1170); }
  absorb(b) { this.gauge = Math.min(100, this.gauge + .5); this.score += 10; this.fx.part(b.x, b.y, Q[b.q], 2, 2, 14, 2.5); if (this.T - (this.abT || 0) > 5) { this.abT = this.T; SFX.tone(1180 + Math.random() * 200, .05, 'sine', .02); } }
  aurora() { // 6라운드부터: 물결 탄 / 두 색 이중 나선, 자기 폭풍
    if (this.boss || this.round < 6 || this.kills >= this.quota) return;
    if (--this.stT <= 0) { this.stT = 860; this.wind = { dir: Math.random() < .5 ? -1 : 1, t: 170 }; this.banner = this.banner || { t: '', s: '자기 폭풍! 옆으로 밀려요', l: 70 }; }
    if (--this.emT > 0) return; this.emN = (this.emN || 0) + 1; this.emT = 760;
    this.hz.push(this.emN % 2 ? { k: 'em', m: 'wave', x: W / 2, y: 120, t: 0, warn: 60, life: 350, n: 0 } : { k: 'em', m: 'helix', x: W / 2, y: 190, t: 0, warn: 70, life: 370, n: 0 });
  }
  waveRow(n) { for (let i = 0; i < 6; i++) this.eshot(45 + i * 90, -10, Math.PI / 2, this.es * .72, { q: (i + n) % 2, wv: 2.6, wp: n * .5 }); }
  upBossAurora(e, f) {
    const P = this.pl, es = this.es, a = this.aim(e);
    if (e.mate) { // 루미(초록)와 녹스(보라): 번갈아 주 공격, 혼자 남으면 분노해서 두 색을 모두 써요
      const alone = e.mate.dead, act = alone || Math.floor(this.T / 280) % 2 === e.q; e.act = act;
      const tx = alone ? W / 2 + Math.sin(e.t * .016) * 150 : W / 2 + (e.q ? 1 : -1) * (125 + Math.sin(e.t * .02) * 45), ty = (act ? 235 : 195) + Math.sin(e.t * .03 + e.q * 2) * 10;
      e.x += (tx - e.x) * .05 * f; e.y += (ty - e.y) * .05 * f; e.ph += f;
      if (!act) { if (e.ph >= 62) { e.ph = 0; for (const o of [-.14, .14]) this.eshot(e.x, e.y, a + o, es * .95, { q: e.q }); } return; }
      if (e.ph < (alone ? 34 : 43)) return; e.ph = 0; const k = e.k2++, q = alone ? (e.q + k) % 2 : e.q;
      if (k % 3 === 0) for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 20, a + i * .2, es, { q });
      else if (k % 3 === 1) { const n = alone ? 18 : 14; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + k * .2, es * .75, { q: alone ? i % 2 : q }); }
      else for (let i = 0; i < 5; i++) this.later(i * 6, () => { if (!e.dead) for (const s of [-1, 1]) this.eshot(e.x, e.y + 20, Math.PI / 2 + s * .35, es * .8, { q, wv: 2.4 * s }); });
      return;
    }
    // 아우렐리아: 색이 계속 바뀌고, 나와 같은 색이면 피해 2배
    const hpr = e.hp / e.mhp, ph = hpr < .3 ? 3 : hpr < .65 ? 2 : 1;
    if (e.pt === undefined) { e.pt = 0; e.pi = 0; e.qt = 420; e.n = 0; e.it = 420; }
    if (ph !== e.phase) { if (e.phase) { this.banner = { t: '', s: ph === 3 ? '오로라가 폭주해요!' : '아우렐리아가 분노했어요!', l: 100 }; this.shake = 12; SFX.tone(160, .6, 'sawtooth', .05, 80); } e.phase = ph; }
    if ((e.qt -= f) <= 0) { e.q ^= 1; e.qt = ph === 3 ? 320 : 420; this.fx.ring(e.x, e.y, Q[e.q], 150, 26, 8); SFX.tone(440, .25, 'triangle', .04, 880); }
    e.x += (W / 2 + Math.sin(e.t * .011) * 110 - e.x) * .04 * f; e.y += (232 + Math.sin(e.t * .02) * 12 - e.y) * .06 * f;
    const judge = this.hz.some(z => z.k === 'judge');
    if (ph === 3 && !judge && (e.it -= f) <= 0) { e.it = rnd(420, 560); this.invert(); } // 폭주: 아무 때나 색 반전
    e.pt += f; if (e.pt >= 240) { e.pt = 0; e.ph = 999; e.pi++; }
    const pat = e.pats[e.pi % e.pats.length]; e.ph += f;
    const iv = { curtain: 68, serpent: 15, judge: 9999, rings: 44, mirror: 104, helix: 13 }[pat] * (ph === 3 ? .78 : ph === 2 ? .9 : 1);
    if (pat === 'judge') { if (e.pt < 2 && !judge) { this.hz = this.hz.filter(z => z.k !== 'cur'); this.gimT = 230; this.hz.push({ k: 'judge', t: 0, warn: 180, lq: Math.random() * 2 | 0 }); SFX.tone(300, .8, 'sine', .06, 600); e.ph = 0; } else if (e.ph >= 50) { e.ph = 0; const q = e.n++ % 2; for (const o of [-.2, .2]) this.eshot(e.x, e.y + 40, a + o, es * .85, { q }); } return; }
    if (e.ph < iv) return; e.ph = 0; const n = e.n++;
    switch (pat) {
      case 'curtain': { const o = Math.random() * 2 | 0, k = Math.random() < .5 ? 2 : 3; if (n % 2) for (let i = -1; i <= 1; i++) this.eshot(e.x, e.y + 30, a + i * .2, es * .9, { q: 1 - this.col }); for (let i = 0; i < 14; i++) this.eshot(20 + i * 38.5, 60, Math.PI / 2, es * .62, { r: 7, q: (o + Math.floor(i / 14 * k)) % 2 }); break; }
      case 'serpent': { const w = Math.sin(e.t * .028) * .85; this.eshot(e.x, e.y + 30, Math.PI / 2 + w, es * .8, { q: 0, wv: 2 }); this.eshot(e.x, e.y + 30, Math.PI / 2 - w, es * .8, { q: 1, wv: -2 }); if (n % 3 === 0) for (const o of [-.22, .22]) this.eshot(e.x, e.y + 30, a + o, es * .95, { q: 1 - this.col }); if (ph >= 2 && n % 4 === 0) this.eshot(e.x, e.y + 30, a, es, { q: n / 4 % 2 }); break; }
      case 'rings': { const m = 20 + ph * 3; for (let i = 0; i < m; i++) this.eshot(e.x, e.y, i / m * TAU + n * .1, es * .7, { r: 7, q: n % 2 }); break; }
      case 'mirror': { const q = n % 2, m = 24 + ph * 3; for (let i = 0; i < m; i++) this.eshot(e.x, e.y, i / m * TAU, es * .55, { r: 7, q }); for (let i = -2; i <= 2; i++) this.eshot(e.x, e.y + 30, a + i * .17, es * .7, { r: 7, q }); this.later(20, () => !e.dead && this.invert()); break; }
      case 'helix': this.helixShot(e.x, e.y, n); break;
    }
  }
  invert() { if (!this.hz.some(z => z.k === 'inv')) this.hz.push({ k: 'inv', t: 0, warn: 60 }); }
  // 이중 나선: 서로 반대로 도는 두 나선 (주황 / 분홍)
  helixShot(x, y, n) { for (let k = 0; k < 3; k++) { const b = k * TAU / 3; this.eshot(x, y, b + n * .17, this.es * .65, this.au ? { q: 0 } : this.fi ? { r: 6, c: '#ff4a5a' } : { r: 6 }); this.eshot(x, y, b + .5 - n * .17, this.es * .65, this.au ? { q: 1 } : { r: 6, c: this.fi ? '#ff8a4a' : '#ff4fa8' }); } }
  // 반사탄: 옆 벽에 튕겨 내 쪽으로 돌아와요 (먼저 경로를 점선으로 보여 줘요)
  bounceShot(x, y, side) { const wx = side > 0 ? W - 8 : 8, P = this.pl, a = Math.atan2(P.y - y, 2 * wx - P.x - x); this.hz.push({ k: 'bl', x, y, a, wx, t: 0, warn: 34 }); }
  emitters() {
    if (this.si !== 8 || this.boss || this.round < 6 || this.kills >= this.quota || this.E.some(e => e.big)) return; if (--this.emT > 0) return;
    this.emN = (this.emN || 0) + 1; const m = this.emN % 2 ? 'helix' : 'bounce';
    this.hz.push({ k: 'em', m, x: W / 2, y: 190, t: 0, warn: 70, life: 370, n: 0 }); this.emT = 780; this.banner = { t: '', s: m === 'helix' ? '이중 나선 탄막!' : '반사탄! 벽에서 튕겨 나와요!', l: 80 }; SFX.tone(700, .4, 'triangle', .05, 1100);
  }
  // 9스테이지 보스: 크라그(중간), 테라토스(최종 · 패턴 3개 → 4초 수면)
  upBossRock(e, f) {
    const fin = e.fin, P = this.pl, es = this.es, hpr = e.hp / e.mhp, ph = fin ? (hpr < .3 ? 3 : hpr < .6 ? 2 : 1) : hpr < .45 ? 2 : 1, home = fin ? 205 : 190;
    if (e.pt === undefined) { e.pt = 0; e.pi = 0; e.n = 0; e.sleep = 0; }
    if (fin && e.sleep > 0) { // 수면: 움직이지도 쏘지도 않고, 받는 피해가 커져요
      e.sleep--; e.y += (home + 14 - e.y) * .06;
      if (e.sleep <= 0) { this.shake = 12; SFX.tone(80, .7, 'sawtooth', .07, 150); for (let i = 0; i < 16; i++) this.eshot(e.x, e.y, i / 16 * TAU, es * .7, { r: 8, k: 'rock' }); e.ph = -30; }
      return;
    }
    if (ph !== e.phase) { if (e.phase) { this.banner = { t: '', s: fin ? (ph === 3 ? '테라토스의 껍질이 달아올라요!' : '테라토스가 분노했어요!') : '크라그가 분노했어요!', l: 100 }; this.shake = 14; SFX.tone(120, .6, 'sawtooth', .06, 60); } e.phase = ph; }
    if (e.dive) { // 몸통 박치기: 붉은 구역 경고 → 내리찍기 → 복귀
      const d = e.dive; d.t += f;
      if (d.t < d.warn) e.x += (d.x - e.x) * .09 * f;
      else if (!d.hit) { e.x = d.x; e.y += 19 * f; if (e.y > H - 240) { d.hit = d.t; this.shake = 24; SFX.boom(true); this.fx.ring(e.x, e.y + 60, '#ffb35a', 220, 26, 8); this.fx.part(e.x, e.y + 80, '#c79a80', 30, 8, 36, 6); const n = 12 + ph * 2; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU, es * .75, { r: 8, k: 'rock' }); } }
      else if (d.t > d.hit + 24) { e.y += (home - e.y) * .07 * f; if (e.y < home + 12) { e.dive = null; e.t0 = e.t; e.pt = 9999; } }
      return;
    }
    // 보스전 반사탄: 아주 가끔(약 18~25초마다) 양쪽으로 한 번씩
    if (e.bt === undefined) e.bt = rnd(600, 900); if ((e.bt -= f) <= 0) { e.bt = rnd(1080, 1500); const k = Math.random() < .5 ? 1 : -1, by = e.y + (fin ? 60 : 20); this.bounceShot(e.x, by, k); this.later(45, () => { if (!e.dead && !(e.sleep > 0) && !e.dive) this.bounceShot(e.x, by, -k); }); }
    const tx = W / 2 + Math.sin(e.t * (fin ? .009 : .016)) * (fin ? 85 : 150); e.x += (tx - e.x) * .05 * f; e.y += (home + Math.sin(e.t * .02) * 10 - e.y) * .06 * f;
    e.pt += f; if (e.pt >= (fin ? [0, 230, 215, 200][ph] : 230)) { e.pt = 0; e.ph = 0; const was = e.pats[e.pi % e.pats.length]; e.pi++; if (fin && was === 'dive') { // 돌진이 끝나면 → 수면
      e.sleep = 240; for (const b of this.eb) this.fx.part(b.x, b.y, '#ffe27a', 1, 1, 14, 2); this.eb = []; this.hz = []; SFX.tone(520, .6, 'sine', .06, 200); return; } }
    const pat = e.pats[e.pi % e.pats.length]; e.ph += f;
    if (pat === 'dive') { e.dive = { t: 0, warn: ph === 3 ? 46 : 58, x: clamp(P.x, 132, W - 132) }; SFX.tone(200, .5, 'sawtooth', .06, 500); return; }
    const iv = { rockfan: 58, quake: 77, helix: 14, bounce: 62, spiral: 7, meteors: 32, belt: 86, split: 82 }[pat] * (ph === 3 ? .78 : ph === 2 ? .88 : 1);
    if (e.ph < iv) return; e.ph = 0; const a = this.aim(e), y0 = e.y + (fin ? 90 : 30);
    switch (pat) {
      case 'rockfan': { const n = (fin ? 5 : 3) + ph - 1; for (let i = 0; i < n; i++) this.eshot(e.x, y0, a + (i - (n - 1) / 2) * .24, es * 1.05, { r: 12, k: 'rock' }); break; }
      case 'quake': { const n = (fin ? 14 : 12) + ph * 2, o = rnd(0, TAU); for (let i = 0; i < n; i++) { this.eshot(e.x, e.y, o + i / n * TAU, es * .8, { r: 7 }); } if (fin) this.later(18, () => { if (e.dead || e.sleep) return; for (let i = 0; i < n; i++) this.eshot(e.x, e.y, o + (i + .5) / n * TAU, es * .8, { r: 7 }); }); break; }
      case 'helix': this.helixShot(e.x, e.y, e.hn = (e.hn || 0) + 1); break;
      case 'bounce': e.bs = -(e.bs || 1); this.bounceShot(e.x, e.y + 60, e.bs); if (ph === 3) this.bounceShot(e.x, e.y + 60, -e.bs); break;
      case 'spiral': { const n = ph >= 2 ? 3 : 2; for (let k = 0; k < n; k++) this.eshot(e.x, e.y, e.t * .06 + k * TAU / n, es * .85, { r: 6 }); break; }
      case 'meteors': this.hz.push({ k: 'met', x: clamp(P.x + rnd(-40, 40), 40, W - 40), y: clamp(P.y + rnd(-40, 40), 220, H - 80), t: 0, warn: 50, r: 56 }); if (ph >= 2) this.hz.push({ k: 'met', x: rnd(40, W - 40), y: rnd(380, H - 90), t: 0, warn: 50, r: 56 }); break;
      case 'belt': { const n = 8 + ph; for (const k of [-1, 1]) for (let i = 0; i < n; i++) this.eshot(e.x, e.y, i / n * TAU + (k > 0 ? 0 : Math.PI / n), es * .8, { av: k * .01, r: 7 }); break; }
      case 'split': { const n = fin ? 3 : 2; for (let i = 0; i < n; i++) this.eshot(e.x, y0, a + (i - (n - 1) / 2) * .5, es * .65, { r: 14, st2: 50, sn: 7 + ph }); break; }
    }
  }
  // 8스테이지: 하늘에서 내리꽂는 레이저 (경고선 → 발사)
  laser() {
    if (this.lzT === undefined) this.lzT = 240; if (--this.lzT > 0) return; const r = this.round, P = this.pl;
    const n = 2;
    for (let i = 0; i < n; i++) this.hz.push({ k: 'col', x: i === 0 && Math.random() < .55 ? clamp(P.x + rnd(-30, 30), 30, W - 30) : (() => { let x; do x = rnd(30, W - 30); while (Math.abs(x - P.x) < 70 && Math.random() < .7); return x; })(), t: 0, warn: 44, act: 30, w: 44, c: '#ff4fd8', lz: 1 });
    SFX.tone(1200, .25, 'square', .03, 600); this.lzT = Math.max(110, 250 - r * 14) + rnd(0, 40);
  }
  // 스테이지 기믹 (라운드가 오를수록 자주) — 시야 어둠은 2스테이지(늪)에만
  gimmick() {
    const r = this.round, P = this.pl;
    if (--this.gimT > 0) return;
    if (this.fi && this.finGim()) return;
    switch (this.si) {
      case 1: { const k = Math.random(); if (r >= 3 && k < .3 && !this.dark) { this.dark = 280; this.gimT = 480; this.banner = this.banner || { t: '', s: '안개가 짙어져요…', l: 80 }; }
        else if (k < .7) { this.hz.push({ k: 'puddle', x: rnd(40, W - 40), y: -40, r: 36, vy: 1.5 }); this.gimT = 230 - r * 6; }
        else { this.hz.push({ k: 'hand', x: P.x, y: P.y, t: 0, warn: 50, act: 30, r: 34 }); this.gimT = 260 - r * 6; } break; }
      case 2: if (r >= 2) { this.wind = { dir: Math.random() < .5 ? -1 : 1, t: 240 }; this.banner = this.banner || { t: '', s: '모래 폭풍이 몰아쳐요!', l: 80 }; } this.gimT = 820 - r * 20; break;
      case 3: { const n = 1 + Math.floor(r / 6); for (let i = 0; i < n; i++) this.hz.push({ k: 'icicle', x: i === 0 && Math.random() < .5 ? P.x : rnd(20, W - 20), t: 0, warn: 40 }); this.gimT = 190 - r * 4; break; }
      case 4: if (Math.random() < .5) this.hz.push({ k: 'col', x: rnd(30, W - 30), t: 0, warn: 48, act: 30, w: 42, c: '#ff7a1a' }); else this.hz.push({ k: 'met', x: rnd(40, W - 40), y: rnd(H * .4, H - 90), t: 0, warn: 50, r: 56 }); this.gimT = 200 - r * 5; break;
      case 5: this.hz.push({ k: 'well', x: rnd(80, W - 80), y: rnd(H * .4, H * .75), t: 0, life: 200, r: 60 }); this.gimT = 560 - r * 12; break;
      case 7: { if (r === this.R) { this.gimT = 60; break; } // 최종 보스 라운드(10)에는 벽이 나오지 않아요
        // 우주 잔해 벽: 통과할 수 없는 벽이 틈 하나(또는 둘)를 남기고 내려와요
        const k = Math.random(), sp = 2.1 + r * .12, gw = Math.max(110, 160 - r * 5);
        if (r >= 3 && k < .25) { this.addBar(sp, gw, 0); this.addBar(sp, gw, -200); }
        else if (r >= 2 && k < .5) this.addBar(sp * .9, gw - 10, 0);
        else if (r >= 5 && k < .65) this.addBar(sp, gw - 6, 0, 0, 2);
        else this.addBar(sp, gw, 0);
        this.gimT = Math.max(190, (this.boss ? 460 : 330) - r * 12); break; }
      case 8: { if (this.E.some(e => e.big)) { this.gimT = 90; break; } // 소행성이 떨어져요 (위쪽 ! 표시 → 낙하). 6라운드부터는 가끔 무더기로
        if (this.boss && (this.boss.sleep > 0 || this.boss.dive)) { this.gimT = 40; break; }
        const n = r >= 6 && !this.boss && Math.random() < .3 ? 4 : r >= 3 && Math.random() < .4 ? 2 : 1;
        for (let i = 0; i < n; i++) this.hz.push({ k: 'rw', x: n === 4 ? 70 + i * 133 + rnd(-24, 24) : i === 0 && Math.random() < .45 ? clamp(P.x, 40, W - 40) : rnd(40, W - 40), t: -i * 10, warn: 48, r: n === 4 ? rnd(20, 27) : rnd(25, 46) });
        this.gimT = (this.boss ? 330 : Math.max(130, 230 - r * 10)) + rnd(0, 40); break; }
      case 10: if (this.boss || this.isB(r)) { this.gimT = 60; break; } this.hz.push({ k: 'rw', x: Math.random() < .5 ? clamp(P.x, 40, W - 40) : rnd(40, W - 40), t: 0, warn: 48, r: rnd(24, 42) }); this.gimT = 250 - r * 30; break;
      case 9: if (this.hz.some(z => z.k === 'judge')) { this.gimT = 40; break; } this.addCurtain(); this.gimT = this.boss ? 230 : 250; break;
      default: this.gimT = 9999;
    }
  }
  // 벽 하나: gaps = 빈틈들, mv = 빈틈이 좌우로 움직임
  addBar(vy, gw, y0 = 0, mv = 0, two = 1) {
    const gaps = []; if (two === 2) { const a = rnd(gw / 2 + 20, W / 2 - gw / 2 - 10); gaps.push({ x: a, w: gw }, { x: W - a + rnd(-20, 20), w: gw }); }
    else { const P = this.pl, x = Math.random() < .35 ? clamp(P.x + rnd(-200, 200), gw / 2 + 16, W - gw / 2 - 16) : rnd(gw / 2 + 16, W - gw / 2 - 16); gaps.push({ x, x0: x, w: gw }); }
    const rocks = []; for (let x = -10; x < W + 20; x += rnd(18, 28)) { const metal = Math.random() < .22; rocks.push({ x, y: rnd(-5, 5), r: metal ? rnd(9, 13) : rnd(11, 19), a: rnd(0, TAU), n: 6 + (Math.random() * 4 | 0), m: metal, c: ['#4a4f6e', '#5a5470', '#3e4560', '#62607a'][Math.random() * 4 | 0], sp: rnd(-.03, .03), k: [...Array(10)].map(() => rnd(.78, 1.08)) }); }
    this.hz.push({ k: 'bar', y: -40 + y0, h: 30, vy, gaps, mv, ph: rnd(0, TAU), t: 0, rocks });
  }
  // 우주 잔해 벽: 통과할 수 없고 부딪히면 튕겨 나가며 잠시 공격 불가 (틈으로만 지나가요)
  solid() {
    const P = this.pl, pad = 14;
    for (const z of this.hz) {
      if (z.k !== 'bar') continue; const top = z.y - z.h / 2 - pad, bot = z.y + z.h / 2 + pad;
      if (P.y <= top || P.y >= bot) { z.side = P.y <= top ? -1 : 1; continue; }
      const g = z.gaps.find(g => Math.abs(P.x - g.x) < g.w / 2 - pad + 1);
      if (z.side === 0 || (g && z.side !== undefined)) { // 틈 안: 옆으로는 못 나가요
        const ng = g || z.gaps.reduce((b, q) => Math.abs(q.x - P.x) < Math.abs(b.x - P.x) ? q : b), lim = Math.max(0, ng.w / 2 - pad);
        P.x = clamp(P.x, ng.x - lim, ng.x + lim); z.side = 0;
      } else { // 부딪히면 튕겨 나가고 1.5초 동안 공격이 멈춰요 (체력은 그대로)
        if (z.side === -1) { P.y = top; P.kby = -9; } else { P.y = Math.min(H - 70, bot); P.kby = 9; }
        if (!(P.stun > 30)) { P.stun = 90; this.shake = Math.max(this.shake || 0, 6); this.fx.part(P.x, P.y + (z.side === -1 ? 20 : -20), '#c8d0e8', 10, 4, 22, 3); this.pop = { t: '충돌! 공격 불가', c: '#ffb02a', l: 60 }; SFX.tone(160, .2, 'square', .05, 90); }
      }
    }
  }
  inBar(z, x, y, pad) { if (Math.abs(y - z.y) > z.h / 2 + pad) return false; for (const g of z.gaps) if (Math.abs(x - g.x) < g.w / 2 - pad) return false; return true; }
  hitE(e, d, hx, hy) { if (e.dead) return; if (e.pot) return this.potHit(e, hx, hy); if (e.sky && (e.it > 0 || e.z < .5)) { if (e.it > 0) return; d *= .4; } const d0 = d; if (this.fi && e.fin && this.finGuard(e, d * (e.y < 170 && !e.wide ? .3 : 1))) return;
    if (e.sleep !== undefined && e.fin) d *= e.sleep > 0 ? 1.6 : .4; // 테라토스: 깨어 있으면 단단하고, 잠들면 약점이 드러나요
    if (this.au && e.boss && e.q === this.col) d *= 2; // 보스와 같은 색이면 피해 2배
    if (e.boss && e.y < 170 && !e.moon && !e.wide && !this.sk) d *= .3; e.hp -= d; e.fl = 4;
    const nx = e.moon || e.wide ? clamp(hx === undefined ? rnd(60, W - 60) : hx, 14, W - 14) : e.x + clamp((hx === undefined ? e.x : hx) - e.x, -e.r, e.r) * .6, ny = e.wide ? 205 + rnd(-30, 26) : e.moon ? this.sy(nx) - 14 : e.y - Math.min(e.r, 60) * .7;
    if (ny > -10) this.fx.num(e, clamp(nx + (e.moon ? rnd(-18, 18) : 0), 16, W - 16), Math.max(58, ny + (e.moon ? rnd(-12, 4) : 0)), Math.max(.5, d * 10), d > d0 * 1.3 || d > this.gun.dmg * 4); // 드래곤 공격력 표기와 같은 단위
    if (e.wide) this.headHit(e, nx, ny + 10); if (e.moon) this.moonHit(e, nx); if (e.hp <= 0) this.killE(e); }
  // 달 타격감: 피가 깎일수록 불꽃·돌 조각·밀림이 커지고, 10%마다 달 가장자리가 깨져 나가요
  moonHit(e, x) {
    const k = clamp(1 - e.hp / e.mhp, 0, 1), y = this.sy(x), red = this.ec > .5, col = red ? ['#8a2a22', '#b8483a', '#5a1620'] : ['#aab3d2', '#8790b4', '#6b7398'], rc = () => col[Math.random() * 3 | 0]; e.kick = Math.min(3 + k * 9, (e.kick || 0) + 1 + k * 3.5);
    if (!(this.T - e.lh < 5)) { e.lh = this.T; this.fx.part(x, y - 4, k > .35 ? '#ffb05a' : '#e6ecff', 2 + (k * 7 | 0), 2.5 + k * 4, 14 + k * 12, 2 + k * 2.5); this.fx.glow(x, y - 8, k > .35 ? '#ffcf8a' : '#dfe8ff', 20 + k * 44, 7); if (k > .25) this.fx.ring(x, y - 4, '#ffe9c0', 16 + k * 34, 12, 2 + k * 2); if (Math.random() < .2 + k * .7) this.fx.rock(x, y - 4, 2.5 + k * 5, 2.5 + k * 2.5, rc()); SFX.noise(.06 + k * .07, .018 + k * .035, 1900 - k * 1300); }
    const n = Math.min(9, Math.floor(k * 10)); if (n > (e.bk || 0)) { e.bk = n; const [bx] = BITES[n - 1], by = this.sy(bx) - 8; e.kick = 14; this.shake = Math.max(this.shake, 8 + n); this.flash = Math.max(this.flash, 3); SFX.boom(true); for (let i = 0; i < 12 + n; i++) this.fx.rock(bx + rnd(-34, 34), by + rnd(-14, 6), rnd(4, 9 + n * .6), rnd(3, 7), rc()); this.fx.part(bx, by, '#ffb05a', 26 + n * 2, 7, 40, 5); this.fx.ring(bx, by, '#ffe9c0', 110 + n * 8, 26, 7); this.fx.glow(bx, by, '#ffd08a', 130, 14); }
  }
  killE(e) {
    if (e.moon) { e.x = W / 2; e.y = 170; e.r = 90; for (let i = 0; i < 9; i++) this.later(i * 7, () => { const x = rnd(30, W - 30), y = rnd(60, 215); this.fx.part(x, y, i % 2 ? '#ffb45a' : '#ffffff', 26, 7, 44, 6); this.fx.ring(x, y, '#ffe9a8', 110, 24, 7); SFX.boom(true); }); }
    e.dead = 1; const big = e.boss || e.type === 'tank'; this.score += Math.round(e.sc * (1 + this.g * .04)); this.gauge = Math.min(100, this.gauge + e.g); if (!e.rock) this.kills++;
    this.fx.part(e.x, e.y, this.P.acc, big ? 50 : 14, big ? 7 : 3.5, big ? 50 : 26, big ? 6 : 3.2); this.fx.ring(e.x, e.y, this.P.eb, e.r * 2.2, 20); this.fx.glow(e.x, e.y, this.P.eb, e.r * 2, 12); SFX.boom(big);
    if (e.type === 'mega') { this.shake = 24; this.flash = 10; SFX.boom(true); this.fx.part(e.x, e.y, '#ffb35a', 70, 10, 60, 8); this.fx.ring(e.x, e.y, '#ffe27a', 300, 34, 10); this.drop(e.x, e.y, 'orb'); for (let i = 0; i < 8; i++) this.drop(e.x + rnd(-90, 90), e.y + rnd(-90, 90), 'gem'); this.pop = { t: '거대 소행성 파괴!', c: '#ffe27a', l: 80 };
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + rnd(-.2, .2), d = rnd(60, 150), v = rnd(2.4, 4.2), r = rnd(15, 27); this.addRock(e.x + Math.cos(a) * d, r, { y: e.y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, ay: .05, vr: rnd(-.09, .09), hp: ET.roid.hp * this.F * .25 }); } // 조각들이 사방으로 튀었다가 떨어져요
      return; }
    if (e.type === 'roid') { if (e.r >= 36) for (const k of [-1, 1]) this.addRock(e.x + k * 14, 18, { y: e.y, vx: k * 1.6, vy: 2.4 }); if (Math.random() < .5) this.drop(e.x, e.y, 'gem'); return; }
    if (e.type === 'splitter') for (let i = -1; i <= 1; i++) this.addE('mini', e.x + i * 18, e.y, { vy: 2.8 + Math.abs(i) * .3 });
    if (e.boss && e.mate && !e.mate.dead) { this.boss = e.mate; this.shake = 14; this.eb = []; this.banner = { t: '', s: e.q ? '홀로 남은 루미가 분노했어요!' : '홀로 남은 녹스가 분노했어요!', l: 110 }; return; }
    if (e.sky) return this.skyDown(e);
    if (e.boss) { this.boss = null; this.shake = 26; this.flash = 14; this.eb = []; this.hz = []; for (let i = 0; i < 10; i++) this.drop(e.x + rnd(-80, 80), e.y + rnd(-50, 50), 'gem'); this.drop(e.x - 24, e.y, 'heart'); this.drop(e.x + 24, e.y, 'heart'); this.later(60, () => this.roundClear()); return; }
    if (e.type === 'bh') return this.holeBreak(e);
    if (this.healDrop(e)) return;
    if (this.fi && !e.boss) { const q = Math.random(); this.drop(e.x, clamp(e.y, 60, H - 120), q < (this.round === 10 ? .5 : e.type === 'tank' ? .16 : e.type === 'mini' ? 0 : .028) ? 'orb' : 'gem'); return; } // 12스테이지: 라운드가 짧은 만큼 오브가 넉넉해요
    // 강화 오브: 일반 적 2.8%, 단단한 적(tank) 24%, 분열된 꼬마 0.4% · 체력 하트는 보스를 잡을 때만
    const r = Math.random(), rate = (e.type === 'tank' ? .24 : e.type === 'mini' ? .004 : .028) * (this.si >= 8 ? (this.round <= 4 ? 1.6 : 1.35) : 1);
    if (this.lu) { if (e.type === 'knight' ? r < (this.boss ? .3 : .4) : false) this.drop(e.x, clamp(e.y, 60, H - 120), 'orb'); else if (r < .3) this.drop(e.x, e.y, 'gem'); return; } // 11스테이지: 강화 오라는 창기사에게서만
     // 9스테이지는 몬스터가 적은 만큼 오브가 더 잘 나와요
    if (r < rate) this.drop(e.x, e.y, 'orb'); else if (r < .34) this.drop(e.x, e.y, 'gem');
  }
  get full() { return UP.every(k => this.bf[k] >= BUFFS[k].max); } // 강화를 모두 끝냈는지
  // 강화 오브는 공격력·공속·탄수 중 하나로 정해져 나와요. 끝까지 올린 능력은(떠 있는 오브까지 세어) 더 나오지 않아요
  drop(x, y, k) {
    let b; if (k === 'orb') { const ks = UP.filter(u => this.bf[u] + this.items.filter(i => i.k === 'orb' && i.b === u && !i.dead).length < BUFFS[u].max); if (ks.length) { let q = Math.random() * ks.reduce((m, u) => m + ORBW[u], 0); b = ks.find(u => (q -= ORBW[u]) < 0) || ks[0]; } else k = 'gem'; }
    this.items.push({ x, y, k, b, vy: -1.5, t: 0 });
  }
  // 체력 오브(최대 체력 +1, 한 칸 회복): 한 판에 딱 한 번. 보통 40% 지점에서, 체력이 60% 이하면 20% 지점부터 적이 떨어뜨려요
  healDrop(e) {
    const P = this.pl, r = this.round; if (this.healed || P.hp <= 0) return false;
    if (!(r >= Math.ceil(this.R * .4) && (this.boss || this.kills >= this.quota / 2) || r >= Math.max(2, Math.ceil(this.R * .2)) && P.hp <= P.mhp * .6)) return false;
    this.healed = 1; this.drop(clamp(e.x, 40, W - 40), clamp(e.y, 60, H - 200), 'heal'); return true;
  }
  chain(from, n, dmg) { let cur = from; const hit = new Set([from]); for (let i = 0; i < n; i++) { let b = null, bd = 160 * 160; for (const e of this.E) { if (e.dead || hit.has(e)) continue; const d = d2(cur, e); if (d < bd) { bd = d; b = e; } } if (!b) break; this.fx.bolt(cur.x, cur.y, b.x, b.y, '#dfe6ff', 8); this.hitE(b, dmg * .8); hit.add(b); cur = b; } }
  get alive() { return this.state !== 'end' && this.state !== 'dead'; }
  // 부활의 영약: 최대 체력의 절반(올림)으로 되살아나 잠깐 무적으로 이어서 진행
  revive() { const P = this.pl; P.hp = Math.max(1, Math.ceil(P.mhp / 2)); P.inv = 200; this.state = this.prev === 'rest' ? 'rest' : 'wave'; this.eb = []; this.hz = []; this.paused = false; this.fx.ring(P.x, P.y, '#ffe27a', 160, 30, 8); this.fx.part(P.x, P.y, '#ffe27a', 40, 6, 40, 4); this.flash = 12; this.pop = { t: '부활!', c: '#ffe27a', l: 70 }; SFX.sp(); }
  finish() { this.state = 'end'; this.paused = false; this.o.onEnd({ cleared: this.cleared, score: this.score, done: false }); }
  hurtMe() {
    const P = this.pl; if (P.inv > 0 || !this.alive) return;
    P.hp--; P.inv = 110; this.shake = 14; this.flash = 6; this.fx.part(P.x, P.y, this.D.c1, 20, 4, 30, 3.5); SFX.hurt(); this.eb = this.eb.filter(b => d2(b, P) > 120 * 120);
    if (P.hp <= 0) { this.prev = this.state; this.state = 'dead'; this.fx.part(P.x, P.y, this.D.c1, 60, 6, 60, 5); SFX.boom(true); setTimeout(() => { if (this.state !== 'dead') return; this.paused = true; this.o.onDeath ? this.o.onDeath() : this.finish(); }, 1000); }
  }
  // 한 발 기본 + 버프(탄수·여러 갈래·피해·속도). 큰 용일수록 탄이 크고 넓게 퍼져요.
  fire() {
    const P = this.pl, D = this.D, w = D.w, B = this.bf, G = this.gun, ts = this.ts;
    const dm = G.dmg * (1 + .12 * B.atk), n = 1 + B.multi, angs = [0];
    const shoot = (x0, y0, mul) => { for (const a0 of angs) for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 13 * ts, a = a0 + (w.flame ? rnd(-.15, .15) : 0), v = w.v * (w.flame ? rnd(.85, 1.15) : 1);
      this.pb.push({ x: x0 + off * Math.cos(a0), y: y0 - 30 * ts, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, r: w.sz * ts, d: dm * mul * (n > 1 ? .8 : 1) * (a0 ? .6 : 1),
        st: w.st, c1: D.c1, c2: D.c2, pr: w.pr || 0, ho: w.ho || 0, sl: w.sl || 0, ch: w.ch || 0, ex: (w.ex || 0) * ts, wa: w.wa || 0, ph: i * 1.7, bo: w.bo || 0, li: w.li || 170, ml: w.li || 170, age: 0, a: rnd(0, TAU), grow: w.flame ? .5 * ts : 0, fl: !!w.flame, hit: null }); } };
    shoot(P.x, P.y, 1); if (P.clone > 0) for (const ox of [-72, 72]) shoot(P.x + ox, P.y + 26, .5);
    this.fx.glow(P.x, P.y - 40 * ts, D.c1, 22 * ts, 5); if (this.T % 10 === 0) SFX.shot(w.st);
  }
  tick() {
    if (this.fi) this.finTick(); if (this.sk) this.skyTick();
    if (this.lu) { // 달까지의 거리, 일식 붉기, 보호막
      // 달은 1라운드 시작 때 멀리서 잠깐 보였다가 사라지고, 3라운드에 위에서 내려와요
      if (this.round < 3) { this.mp = .1 + Math.min(this.T, 260) * .0003; this.ma = this.T < 190 ? Math.min(1, this.T / 20) : Math.max(0, 1 - (this.T - 190) / 70); this.moff = -300; }
      else { this.mp = 1; this.ma = 1; this.moff += Math.max(.6, -this.moff * .03); if (this.moff > 0) this.moff = 0; }
      const b = this.boss, red = b && b.es === 1 ? .48 * b.eT / ECF : b && b.es === 2 ? 1 : 0; this.ec += clamp(red - this.ec, -.02, .05);
      if (this.shield > 0) { this.shield--; const P = this.pl; this.eb = this.eb.filter(q => { if (d2(q, P) < 104 * 104) { this.fx.part(q.x, q.y, '#ffd86b', 2, 2, 14, 2.5); return false; } return true; }); }
    }
    const P = this.pl; if (this.banner && --this.banner.l <= 0) this.banner = null; if (this.pop && --this.pop.l <= 0) this.pop = null;
    if (this.frozen > 0) this.frozen--; if (this.dark > 0) this.dark--; if (this.wind && --this.wind.t <= 0) this.wind = null;
    if (this.state === 'rest') { if (--this.restT <= 0) this.nextRound(); }
    if (this.alive) {
      const { mx, my } = this.moveVec(), sp = this.D.spd * (P.slow > 0 ? .5 : 1), ox = P.x, oy = P.y;
      if (this.si === 3) { P.vx = P.vx * .93 + (mx * sp * .07) + this.drag.dx * .1; P.vy = P.vy * .93 + (my * sp * .07) + this.drag.dy * .1; P.x += P.vx + this.drag.dx * .5; P.y += P.vy + this.drag.dy * .5; }
      else { P.x += mx * sp + this.drag.dx; P.y += my * sp + this.drag.dy; }
      if (P.kby) { P.y += P.kby; P.kby *= .8; if (Math.abs(P.kby) < .3) P.kby = 0; } if (P.stun > 0) P.stun--;
      if (this.wind) P.x += this.wind.dir * 1.8;
      this.drag.dx = this.drag.dy = 0; P.x = clamp(P.x, 26, W - 26); P.y = clamp(P.y, this.lu && this.boss ? MB + 48 : this.boss && this.boss.wide ? 335 : 110, H - 70);
      if (this.ch) this.solid();
      P.tilt += (clamp((P.x - ox) / 8, -1, 1) * .28 - P.tilt) * .2; if (P.inv > 0) P.inv--; if (P.clone > 0) P.clone--; if (P.slow > 0) P.slow--;
      if (--P.cd <= 0 && !(P.stun > 0)) { this.fire(); P.cd = Math.max(-1, P.cd) + this.gap; }
      this.gauge = Math.min(100, this.gauge + .03);
    }
    if (this.state === 'wave') {
      this.gimmick(); this.emitters(); if (this.au) this.aurora(); if (this.si === 7 && this.round >= 2) this.laser();
      if (!this.boss) {
        const busy = this.ch && (this.si >= 8 || this.fi) && (this.hz.some(z => z.k === 'em' || z.k === 'mlz') || this.E.filter(e => !e.dead && !e.rock).length >= (this.round <= 4 || this.fi ? 9 - (this.round <= 4) : 13)); // 9스테이지: 화면에 너무 쌓이지 않게, 탄막 중에는 쉬어요
        if (!busy && this.kills < this.quota && --this.spawnT <= 0) { this.spawn1(); this.spawnT = Math.max(16, 54 - this.round * 1.5 - this.lv * 3) + rnd(0, 20); if (this.fi) this.spawnT = Math.round(this.spawnT * 1.25); else if (this.si === 8) this.spawnT = Math.round(this.spawnT * (this.round <= 4 ? 1.4 : .77)); else if (this.au) this.spawnT = Math.round(this.spawnT * (this.round <= 3 ? 1.35 : this.round <= 5 ? 1.05 : .85)); else if (this.lu) this.spawnT = Math.round(this.spawnT * 1.1); else if (this.ch && this.round >= 4) this.spawnT = Math.round(this.spawnT / (this.round >= 6 ? 1.8 : 1.5)); }
        if (this.kills >= this.quota) { if (this.isB(this.round)) { if (this.kills < 9999) { this.kills = 99999; this.later(50, () => this.addBoss()); } } else if (!this.E.some(e => !e.dead && (this.fi && e.big || !e.rock && e.y > 0))) this.roundClear(); }
      } else if (this.fi) { // 종말룡은 그림자를 직접 불러요
      } else if (this.lu) { // 달 보스는 창기사를 직접 불러요
      } else if (this.ch) { // 챌린저스 최종 보스전: 아주 가끔(약 13~20초마다) 일반 몬스터 1~2마리
        if (this.boss.fin && this.boss.y > 150 && !(this.boss.sleep > 0) && --this.mbT <= 0) { this.mbT = rnd(800, 1200); const n = Math.random() < .5 ? 1 : 2; for (let i = 0; i < n; i++) this.addE(['grunt', 'diver', 'shooter'][Math.random() * 3 | 0], n === 1 ? rnd(80, W - 80) : W * (i ? .78 : .22), -30); }
      } else if (this.T % 180 === 0 && this.boss.y > 150 && this.si < 5) this.addE('grunt', rnd(40, W - 40), -30);
    }
    const orb = this.D.w.orb, m = TIERS[this.D.tier].m * (this.D.am || 1);
    if (orb && this.alive) for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU, x = P.x + Math.cos(a) * 58 * this.ts, y = P.y + Math.sin(a) * 58 * this.ts;
      for (const e of this.E) if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + 12) ** 2) this.hitE(e, .15 * m);
      this.eb = this.eb.filter(b => { if ((b.x - x) ** 2 + (b.y - y) ** 2 < 15 * 15) { this.fx.part(b.x, b.y, this.D.c1, 2, 1, 14, 2.5); return false; } return true; }); }
    const tg = this.targets();
    for (const b of this.pb) {
      if (!stepBullet(b, tg)) { b.li = 0; continue; }
      for (const e of this.E) {
        if (e.dead || (b.hit && b.hit.has(e))) continue;
        if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < (b.r + e.r) ** 2 || (e.sky && this.segHit(e, b))) {
          this.hitE(e, b.d, b.x, b.y); if (b.sl) e.slow = b.sl; if (b.ch) this.chain(e, b.ch, b.d);
          if (b.ex) { this.hurt('me', b.x, b.y, b.ex, b.d * .6, new Set([e])); this.fx.part(b.x, b.y, b.c1, 10, 3, 18, 3); this.fx.glow(b.x, b.y, b.c1, b.ex, 10); }
          else if (!b.fl) this.fx.part(b.x, b.y, '#fff', 2, 2, 10, 2);
          if (b.pr > 0 && !(this.fi && (e.boss || e.type === 'bh'))) { (b.hit || (b.hit = new Set())).add(e); b.pr--; } else { b.li = 0; break; }
        }
      }
    }
    this.pb = this.pb.filter(b => b.li > 0);
    for (const e of this.E) {
      if (e.dead) continue; const f = e.pot ? 1 : this.frozen > 0 ? 0 : e.slow > 0 ? (e.slow--, .45) : 1; if (f) this.upE(e, f); if (e.fl > 0) e.fl--;
      if (!e.boss && (e.y > H + 60 + (e.rock ? e.r : 0) || (e.type !== 'bomber' && (e.x < -140 || e.x > W + 140)))) { e.dead = 1; continue; }
      if (this.alive && !(e.tr > 0) && d2(e, P) < (e.big ? e.r * .97 + 4 : e.r + 12) ** 2) { if (e.big) { P.inv = 0; P.hp = 1; } this.hurtMe(); // 거대 소행성에 부딪히면 즉사
        if (!e.boss) this.hitE(e, 6 * this.gun.dmg); }
    }
    this.E = this.E.filter(e => !e.dead);
    // 적 탄: 휘는 탄(av), 가속탄(ac), 분열탄(st2), 유도탄(ho)
    const fz = this.frozen > 0 ? .12 : 1, wx = this.wind ? this.wind.dir * .5 : 0;
    for (const b of this.eb) {
      if (b.ho && b.life > 0) { b.life--; const a = Math.atan2(P.y - b.y, P.x - b.x), ca = Math.atan2(b.vy, b.vx), da = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)), s = Math.hypot(b.vx, b.vy), na = ca + clamp(da, -.03, .03); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; }
      if (b.av) { const s = Math.hypot(b.vx, b.vy), na = Math.atan2(b.vy, b.vx) + b.av * fz; b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; }
      if (b.gv) { this.grav(b, fz); if (b.dead) continue; }
      if (b.ac) { const s = Math.hypot(b.vx, b.vy), ns = Math.min(b.mx, s + b.ac * fz); b.vx *= ns / s; b.vy *= ns / s; }
      b.x += (b.vx + wx) * fz; b.y += b.vy * fz;
      if (b.wv) { b.wt = (b.wt || 0) + fz; b.x += Math.cos(b.wt * .075 + (b.wp || 0)) * b.wv * fz; } // 물결 탄
      if (b.bo > 0 && ((b.x < 8 && b.vx < 0) || (b.x > W - 8 && b.vx > 0))) { b.vx = -b.vx; b.bo--; b.c = '#ff9a3a'; this.fx.part(b.x, b.y, '#bff4ff', 4, 3, 14, 2.5); }
      if (b.q !== undefined) { this.sq = b.q; if (this.alive && b.q === this.col && !b.dead && d2(b, P) < 30 * 30) { b.dead = 1; this.absorb(b); continue; } }
      if (b.st2 && (b.t2 = (b.t2 || 0) + fz) >= b.st2) { b.dead = 1; for (let i = 0; i < b.sn; i++) this.eshot(b.x, b.y, i / b.sn * TAU + rnd(0, .5), this.es * .75, { r: 5 }); this.fx.glow(b.x, b.y, this.P.eb, 30, 8); continue; }
      if (b.k === 'bomb' && ++b.t > 55) { b.dead = 1; for (let i = 0; i < 8; i++) this.eshot(b.x, b.y, i / 8 * TAU, this.es * .8); this.fx.glow(b.x, b.y, this.P.eb, 40, 10); continue; }
      if (this.alive && !b.dead && d2(b, P) < (b.r * .8 + 5) ** 2) { b.dead = 1; this.hurtMe(); }
    }
    this.eb = this.eb.filter(b => !b.dead && b.y < H + 30 && b.y > -60 && b.x > -40 && b.x < W + 40);
    for (const z of this.hz) {
      z.t = (z.t || 0) + 1;
      if (z.k === 'col') { if (z.t > z.warn && z.t < z.warn + z.act && Math.abs(P.x - z.x) < z.w / 2 + 6) this.hurtMe(); z.done = z.t >= z.warn + z.act; }
      else if (z.k === 'met') { if (z.t === z.warn) { this.fx.part(z.x, z.y, '#ff8a2a', 18, 6, 30, 5); this.fx.ring(z.x, z.y, '#ffd23f', z.r * 1.3, 20, 6); SFX.boom(false); this.shake = Math.max(this.shake, 6); if (d2(z, P) < (z.r + 8) ** 2) this.hurtMe(); } z.done = z.t >= z.warn + 4; }
      else if (z.k === 'em') { const q = z.t - z.warn; if (q >= 0 && q < z.life - z.warn - 20) { if (z.m === 'helix') { if (q % 13 === 0) this.helixShot(z.x, z.y, z.n++); } else if (z.m === 'wave') { if (q % 30 === 0) this.waveRow(z.n++); } else if (q % 48 === 0) this.bounceShot(z.x, z.y, z.n++ % 2 ? 1 : -1); } z.done = z.t >= z.life; }
      else if (z.k === 'bl') { if (z.t >= z.warn) { z.done = 1; for (let i = 0; i < 7; i++) this.later(1 + i * 5, () => { if (this.state !== 'wave' || (this.boss && this.boss.sleep > 0)) return; this.eshot(z.x, z.y, z.a, this.es * 1.05, { r: 6, bo: 1, c: '#4fd8ff' }); }); } }
      else if (this.fi && this.finHz(z)) continue;
      else if (z.k === 'mlz') { const b = this.boss || this.fi; if (z.t === z.warn && z.qk) { SFX.tone(420, .16, 'sawtooth', .05, 90); this.shake = Math.max(this.shake, 4); } else if (z.t === z.warn) { SFX.boom(true); SFX.tone(z.full ? 90 : 220, z.full ? 1.2 : .5, 'sawtooth', .07, 60); this.shake = Math.max(this.shake, z.full ? 20 : 9); }
        if (z.t > z.warn && z.t < z.warn + z.act && this.alive && b) {
          if (z.full) { if (this.shield > 0) { z.done = 1; b.clash = 1; continue; } if (z.t > z.warn + 14 && !z.hit) { z.hit = 1; P.inv = 0; P.hp = 1; this.hurtMe(); } } // 맞받아치지 못하면 즉사
          else if (Math.abs(P.x - z.x) < z.w / 2 + 4) this.hurtMe(); }
        z.done = z.t >= z.warn + z.act || !b; }
      else if (z.k === 'cur') { z.y += z.vy; if (z.side !== undefined && this.alive && z.side !== (P.y < z.y)) { const g = z.segs.find(g => P.x < g.x1) || z.segs[z.segs.length - 1]; this.setCol(g.q); } z.side = P.y < z.y; z.done = z.y > H + 80; }
      else if (z.k === 'inv') { if (z.t === z.warn) { for (const b of this.eb) if (b.q !== undefined) b.q ^= 1; this.flash = 5; SFX.tone(980, .3, 'triangle', .06, 300); } z.done = z.t >= z.warn + 14; }
      else if (z.k === 'judge') { if (z.t === z.warn) { const q = P.x < W / 2 ? z.lq : 1 - z.lq; this.shake = 18; SFX.boom(true); if (this.alive && q !== this.col && !(P.inv > 0)) { if (P.hp > 1) P.hp--; this.hurtMe(); } } z.done = z.t >= z.warn + 26; } // 다른 색 쪽에 있으면 체력 2칸
      else if (z.k === 'rw') { if (z.t >= z.warn) { z.done = 1; z.big ? this.addMega(z.x) : this.addRock(z.x, z.r); } }
      else if (z.k === 'puddle') { z.y += z.vy; if (d2(z, P) < (z.r * .8) ** 2) { P.slow = 60; this.hurtMe(); } z.done = z.y > H + 60; }
      else if (z.k === 'hand') { if (z.t > z.warn && z.t < z.warn + z.act && d2(z, P) < (z.r + 8) ** 2) this.hurtMe(); z.done = z.t >= z.warn + z.act; }
      else if (z.k === 'icicle') { if (z.t === z.warn) this.eb.push({ x: z.x, y: -20, vx: 0, vy: 11 + this.si, r: 8, k: 'ice' }); z.done = z.t >= z.warn; }
      else if (z.k === 'bar') { z.y += z.vy; if (z.mv) for (const g of z.gaps) g.x = clamp(g.x0 + Math.sin(z.t * .03 + z.ph) * 130, g.w / 2 + 10, W - g.w / 2 - 10); z.done = z.y > H + 40; }
      else if (z.k === 'well') { const dx = z.x - P.x, dy = z.y - P.y, d = Math.hypot(dx, dy); if (d < 320 && d > 6 && this.alive) { P.x += dx / d * 1.3; P.y += dy / d * 1.3; } if (d < 26) this.hurtMe(); z.done = z.t >= z.life; }
    }
    this.hz = this.hz.filter(z => !z.done);
    if (this.ch && this.alive) this.solid();
    for (const it of this.items) { it.t++; it.vy = Math.min(it.vy + .06, 1.8); it.y += it.vy;
      if (this.alive) { const d = d2(it, P); if (d < 120 * 120) { const a = Math.atan2(P.y - it.y, P.x - it.x); it.x += Math.cos(a) * 6; it.y += Math.sin(a) * 6; }
        if (d < 34 * 34) { it.dead = 1;
          if (it.k === 'gem') { this.score += 50; this.gauge = Math.min(100, this.gauge + 1); SFX.tone(1320, .06, 'sine', .025); }
          else if (it.k === 'heart') { if (P.hp < P.mhp) { P.hp++; this.pop = { t: '체력 회복', c: '#5cc96a', l: 60 }; } else this.score += 300; SFX.pick(); }
          else if (it.k === 'orb') this.applyBuff(it.b); else if (it.k === 'heal') this.applyBuff('heal'); } } }
    this.items = this.items.filter(i => !i.dead && i.y < H + 20);
    this.stepSpecials();
    this.o.onHud && this.T % 6 === 0 && this.o.onHud({ ready: this.gauge >= 100 });
  }

  /* ---- 그리기 ---- */
  render() {
    const c = this.c, P = this.pl; c.save(); if (this.shake) c.translate(rnd(-this.shake, this.shake) * .5, rnd(-this.shake, this.shake) * .5);
    this.bg.draw(c, this.T, this.paused ? 0 : this.lu && this.round < 3 ? 1.9 : 1, this.wind ? this.wind.dir * 3 : 0);
    if (this.lu) this.drawLuna(c);
    if (this.fi) this.finBack(c);
    for (const z of this.hz) this.drawHz(c, z, true);
    for (const e of this.E) { if (e.moon || e.sky || e.pot) continue; c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(e.x + 12, e.y + 18, e.r * .9, e.r * .5, 0, 0, TAU); c.fill(); }
    for (const it of this.items) this.drawItem(c, it);
    for (const e of this.E) if (e.moon) continue; else this.sk ? this.skyDrawE(c, e) : e.boss ? this.drawBoss(c, e) : e.rock ? this.drawRock(c, e) : this.drawEnemy(c, e);
    if (this.fi) this.finMid(c); if (this.sk) this.skyMid(c);
    for (const s of this.sx) s.d && s.d(c);
    for (const b of this.pb) drawBullet(c, b);
    if (P.hp > 0) {
      const orb = this.D.w.orb; if (orb) for (let i = 0; i < orb.n; i++) { const a = this.T * .06 + i / orb.n * TAU; drawBullet(c, { x: P.x + Math.cos(a) * 58 * this.ts, y: P.y + Math.sin(a) * 58 * this.ts, vx: 0, vy: -1, r: 9 * this.ts, st: orb.st, c1: i % 2 && orb.st === 'sun' ? '#8fd0ff' : this.D.c1, c2: this.D.c2, a: this.T * .1, age: this.T, ph: 0, li: 1, ml: 1 }); }
      if (P.clone > 0) for (const ox of [-72, 72]) drawDragon(c, this.D.id, P.x + ox, P.y + 26, this.D.dw * .6, this.ms + 200, 0, .45);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(P.x + 22, P.y + 40, this.D.dw * .28, 11, 0, 0, TAU); c.fill();
      const blink = P.inv > 0 && P.inv < 200 && Math.floor(P.inv / 5) % 2 === 0;
      if (this.au) glow(c, P.x, P.y, 84, Q[this.col], .5);
      drawDragon(c, this.D.id, P.x, P.y, this.D.dw, this.ms, P.tilt, blink ? .35 : 1);
      if (this.au) { c.lineWidth = 6; c.strokeStyle = '#0008'; qshape(c, P.x, P.y, 34, this.col); c.stroke(); c.lineWidth = 3.5; c.strokeStyle = Q[this.col]; c.stroke(); } // 내 색 표시: 초록 동그라미 / 보라 마름모
      if (this.shield > 0) { const k = this.shield < 70 && Math.floor(this.shield / 6) % 2 ? .35 : 1, R = 96 + Math.sin(this.T * .15) * 3; c.save(); c.globalAlpha = k; const g = c.createRadialGradient(P.x, P.y, R * .55, P.x, P.y, R); g.addColorStop(0, 'rgba(255,216,107,0)'); g.addColorStop(1, 'rgba(255,200,80,.42)'); c.fillStyle = g; c.beginPath(); c.arc(P.x, P.y, R, 0, TAU); c.fill(); c.strokeStyle = '#fff3c0'; c.lineWidth = 3.5; c.stroke(); c.translate(P.x, P.y); c.rotate(this.T * .03); c.strokeStyle = '#ffb02a'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, -R - 3); c.lineTo(0, -R - 14); c.stroke(); } c.restore(); } // 새벽 보호막
      if (P.stun > 0) { for (let i = 0; i < 3; i++) { const a = this.T * .15 + i * TAU / 3; c.fillStyle = '#ffe27a'; c.save(); c.translate(P.x + Math.cos(a) * 26, P.y - 46 + Math.sin(a) * 8); c.rotate(a); c.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 3 : 7, t = k / 10 * TAU; c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } c.fill(); c.restore(); } bar(c, P.x - 30, P.y + 52, 60, 5, P.stun / 90, '#ffb02a', '#0006'); }
      c.fillStyle = '#fff'; c.strokeStyle = '#0008'; c.lineWidth = 1.5; c.beginPath(); c.arc(P.x, P.y - 2, 4, 0, TAU); c.fill(); c.stroke();
    }
    this.fx.draw(c);
    for (const z of this.hz) this.drawHz(c, z, false);
    if ((this.lu && this.boss) || (this.fi && !this.fin)) this.drawAlarm(c);
    if (this.dark > 0) { const a = Math.min(1, this.dark / 40), g = c.createRadialGradient(P.x, P.y, 90, P.x, P.y, 230); g.addColorStop(0, 'rgba(8,16,10,0)'); g.addColorStop(1, `rgba(8,16,10,${.92 * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (this.wind && this.au) { c.strokeStyle = 'rgba(150,230,255,.55)'; c.lineWidth = 2.5; for (let i = 0; i < 12; i++) { const y = (i * 83 + 40) % H, x = ((this.T * 13 * this.wind.dir + i * 137) % (W + 200) + W + 200) % (W + 200) - 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x - this.wind.dir * 28, y - 7); c.lineTo(x - this.wind.dir * 40, y + 7); c.lineTo(x - this.wind.dir * 72, y); c.stroke(); } }
    else if (this.wind) { c.fillStyle = 'rgba(220,170,100,.22)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,230,190,.5)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = (i * 71 + this.T * 3) % H, x = ((this.T * 14 * this.wind.dir + i * 137) % (W + 200) + W + 200) % (W + 200) - 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x - this.wind.dir * 60, y); c.stroke(); } }
    if (this.fi) this.finFront(c); if (this.sk) this.skyFront(c);
    const tint = this.frozen > 0 ? '#bfe2ff' : this.fi ? PAL[11].eb : this.P.eb;
    for (const b of this.eb) this.drawEB(c, b, tint);
    c.restore();
    if (this.flash) { c.fillStyle = `rgba(255,255,255,${this.flash / 26})`; c.fillRect(0, 0, W, H); }
    this.hud(c);
  }
  drawEB(c, b, tint) {
    if (b.k === 'spot') return this.drawSpot(c, b);
    if (b.q !== undefined) { const same = b.q === this.col, R = b.r + 3; c.globalAlpha = same ? .5 : 1; c.fillStyle = '#000a'; qshape(c, b.x, b.y, R + 2.5, b.q); c.fill(); c.fillStyle = Q[b.q]; qshape(c, b.x, b.y, R, b.q); c.fill(); if (!same) { c.fillStyle = '#fff'; qshape(c, b.x, b.y, b.r * .5, b.q); c.fill(); } c.globalAlpha = 1; return; } // 흡수되는 같은 색 탄은 흐리게
    if (b.k === 'rock') { if (this.ch) { c.fillStyle = '#ffb35a'; c.beginPath(); c.arc(b.x, b.y, b.r + 3.5, 0, TAU); c.fill(); } c.fillStyle = '#6a5040'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#a8805a'; c.beginPath(); c.arc(b.x - b.r * .3, b.y - b.r * .3, b.r * .4, 0, TAU); c.fill(); return; }
    if (b.k === 'ice' || b.k === 'shard') { c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); const r = b.k === 'ice' ? 1.2 : .9; c.fillStyle = b.k === 'ice' ? '#e6f6ff' : tint; c.strokeStyle = '#000a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 18 * r); c.lineTo(6 * r, -8 * r); c.lineTo(0, -12 * r); c.lineTo(-6 * r, -8 * r); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-1, -6 * r, 2, 14 * r); c.restore(); return; }
    if (b.k === 'beam') { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(127,224,255,.55)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y - 34); c.lineTo(b.x, b.y + 6); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.restore(); return; }
    if (b.k === 'bomb') { c.fillStyle = '#222'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = b.t % 10 < 5 ? '#ff3b3b' : '#ffd23f'; c.beginPath(); c.arc(b.x, b.y - b.r, 3.5, 0, TAU); c.fill(); return; }
    const big = b.st2 ? 1 + Math.sin(b.t2 * .4) * .15 : 1;
    c.fillStyle = '#000000aa'; c.beginPath(); c.arc(b.x, b.y, b.r * big + 4.5, 0, TAU); c.fill();
    c.fillStyle = b.c ? b.c : b.ho ? '#ff3b7a' : b.av ? (this.ch ? '#ff9a3a' : '#c56bff') : b.ac ? '#ffd23f' : tint; c.beginPath(); c.arc(b.x, b.y, b.r * big + 3, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * .5, 0, TAU); c.fill();
  }
  drawHz(c, z, under) {
    if (this.fi && this.finDrawHz(c, z, under)) return;
    if (z.k === 'bar' && !under) { // 우주 잔해 벽: 소행성 조각과 부서진 금속판
      const segs = []; let x = 0; for (const g of [...z.gaps].sort((p, q) => p.x - q.x)) { segs.push([x, g.x - g.w / 2]); x = g.x + g.w / 2; } segs.push([x, W]);
      c.save(); c.beginPath(); for (const [a, b] of segs) if (b - a > 1) c.rect(a, z.y - 40, b - a, 80); c.clip();
      c.fillStyle = 'rgba(10,12,30,.55)'; c.fillRect(0, z.y - z.h / 2 + 2, W, z.h - 4);
      for (const k of z.rocks) { const rx = k.x, ry = z.y + k.y, an = k.a + z.t * k.sp; c.save(); c.translate(rx, ry); c.rotate(an);
        if (k.m) { c.fillStyle = '#8a93b0'; c.strokeStyle = '#1b1226'; c.lineWidth = 2; c.beginPath(); c.moveTo(-k.r, -k.r * .5); c.lineTo(k.r * .7, -k.r * .7); c.lineTo(k.r, k.r * .3); c.lineTo(-k.r * .4, k.r * .7); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#c8d0e8'; c.fillRect(-k.r * .5, -k.r * .2, k.r * .9, 2.5); c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(k.r * .4, k.r * .2, 2, 0, TAU); c.fill(); }
        else { c.fillStyle = k.c; c.strokeStyle = '#141024'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < k.n; i++) { const t = i / k.n * TAU, rr = k.r * k.k[i]; c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } c.closePath(); c.fill(); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(-k.r * .3, -k.r * .3, k.r * .45, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(k.r * .25, k.r * .2, k.r * .22, 0, TAU); c.fill(); }
        c.restore(); }
      c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; for (const g of z.gaps) { const gr = c.createLinearGradient(g.x - g.w / 2, 0, g.x + g.w / 2, 0); gr.addColorStop(0, 'rgba(127,224,255,.22)'); gr.addColorStop(.5, 'rgba(127,224,255,0)'); gr.addColorStop(1, 'rgba(127,224,255,.22)'); c.fillStyle = gr; c.fillRect(g.x - g.w / 2, z.y - z.h / 2, g.w, z.h); } c.restore(); return; }
    if (z.k === 'em' && !under) { const s = Math.min(1, z.t / 20, (z.life - z.t) / 20), hx = z.m === 'helix', col = this.au ? Q[1] : hx ? '#ff4fa8' : '#4fd8ff'; c.save(); c.translate(z.x, z.y); c.scale(s, s); glow(c, 0, 0, 70 + (z.t < z.warn ? (z.t * 2) % 40 : 0), col, .6); for (const k of [1, -1]) { c.save(); c.rotate(this.T * .05 * k); c.strokeStyle = k > 0 ? col : '#ffb35a'; c.lineWidth = 3; c.setLineDash([14, 10]); c.beginPath(); c.arc(0, 0, k > 0 ? 34 : 25, 0, TAU); c.stroke(); c.restore(); } poly(c, [[0, -20], [14, 0], [0, 20], [-14, 0]], col, false, 3); poly(c, [[0, -20], [14, 0], [0, 0]], '#ffffff88', false, 0); c.restore(); return; }
    if (z.k === 'bl' && !under) { const L = Math.abs((z.wx - z.x) / Math.cos(z.a)), hy = z.y + Math.sin(z.a) * L; c.strokeStyle = `rgba(79,216,255,${.35 + .5 * (Math.floor(z.t / 5) % 2)})`; c.lineWidth = 2.5; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.wx, hy); c.lineTo(z.wx + (z.x - z.wx) * 2, hy + Math.sin(z.a) * L * 2); c.stroke(); c.setLineDash([]); c.fillStyle = '#4fd8ff'; c.fillRect(z.wx - 4, hy - 34, 8, 68); glow(c, z.wx, hy, 26, '#bff4ff', .8); return; }
    if (z.k === 'mlz' && !under) { const on = z.t >= z.warn, x0 = z.x - z.w / 2, bl = Math.floor(z.t / 7) % 2, k = Math.min(1, z.t / z.warn), top = this.fi ? (this.boss ? 230 : 50) : 200;
      if (!on) { // 경고: 붉은 구역 + 빗금 + 표시등
        c.save(); c.beginPath(); c.rect(x0, top, z.w, H - top - 48); c.clip(); c.fillStyle = `rgba(255,40,30,${.1 + .16 * k * (bl ? 1 : .6)})`; c.fillRect(x0, top, z.w, H); c.strokeStyle = `rgba(255,120,60,${.1 + .12 * k})`; c.lineWidth = 14; for (let i = -10; i < 34; i++) { const y = i * 46 + (z.t * 2) % 46; c.beginPath(); c.moveTo(x0, y + z.w); c.lineTo(x0 + z.w, y); c.stroke(); } c.restore();
        c.strokeStyle = bl ? '#ff4a3a' : '#ffb02a'; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(x0 + 1, top); c.lineTo(x0 + 1, H); c.moveTo(x0 + z.w - 1, top); c.lineTo(x0 + z.w - 1, H); c.stroke(); c.setLineDash([]);
        glow(c, z.full ? W / 2 : z.x, z.full ? 165 : this.sy(z.x), 30 + (z.full ? 120 : 50) * k, '#ff5a2a', .75);
        const sg = (x, y, r) => { c.save(); c.translate(x, y); if (bl) glow(c, 0, 0, r * 2.1, '#ff3b2a', .6); c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 1.05, r * .8); c.lineTo(-r * 1.05, r * .8); c.closePath(); c.fillStyle = bl ? '#ffd23a' : '#ff8a2a'; c.fill(); c.strokeStyle = '#1a0408'; c.lineWidth = r * .18; c.stroke(); c.fillStyle = '#1a0408'; c.font = `${r * 1.25 | 0}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, r * .2); c.restore(); };
        if (z.full) { const y = 430; c.fillStyle = 'rgba(20,2,6,.72)'; c.fillRect(0, y - 40, W, 80); for (const by of [y - 40, y + 30]) for (let i = -1; i < 20; i++) { c.fillStyle = i % 2 ? '#ffc21a' : '#1a0408'; const q = i * 30 + (z.t * .8) % 60; c.beginPath(); c.moveTo(q, by + 10); c.lineTo(q + 15, by); c.lineTo(q + 45, by); c.lineTo(q + 30, by + 10); c.fill(); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `40px ${FONT}`; c.fillStyle = bl ? '#ff5a4a' : '#ffe27a'; c.fillText('경  고', W / 2, y); sg(W / 2 - 120, y - 1, 21); sg(W / 2 + 120, y - 1, 21); } else sg(z.x, 300, 24);
      } else { // 발사: 위에서 아래로 순식간에 뻗는 굵은 레이저
        const q = z.t - z.warn, len = Math.min(1, (q + 1) / (z.qk ? 3 : 10)), f = Math.min(1, (z.act - q) / (z.qk ? 6 : 12)), w = z.w * (.75 + .25 * Math.sin(z.t * .9)) * f, y0 = z.full ? 165 : this.sy(z.x) - 12, L = (H - y0) * len; c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createLinearGradient(z.x - w / 2, 0, z.x + w / 2, 0); [['rgba(255,20,20,0)', 0], ['rgba(255,50,20,.85)', .16], ['rgba(255,190,110,1)', .36], ['#ffffff', .5], ['rgba(255,190,110,1)', .64], ['rgba(255,50,20,.85)', .84], ['rgba(255,20,20,0)', 1]].forEach(([col, at]) => g.addColorStop(at, col)); c.fillStyle = g; if (z.full) { c.beginPath(); c.moveTo(z.x - 60, y0); c.lineTo(z.x + 60, y0); c.lineTo(z.x + w / 2, y0 + 130); c.lineTo(z.x + w / 2, y0 + L); c.lineTo(z.x - w / 2, y0 + L); c.lineTo(z.x - w / 2, y0 + 130); c.fill(); } else c.fillRect(z.x - w / 2, y0, w, L);
        glow(c, z.x, y0, z.full ? 170 : 80, '#ff7a3a', .8); c.restore(); }
      return; }
    if (z.k === 'cur' && under) { for (const g of z.segs) { const col = Q[g.q]; for (let x = g.x0; x < g.x1 - 1; x += 18) { const h = 84 + Math.sin(x * .05 + this.T * .06) * 22, w = Math.min(18, g.x1 - x), yb = z.y + Math.sin(x * .03 + this.T * .05) * 5, gr = c.createLinearGradient(0, yb - h, 0, yb); gr.addColorStop(0, hexA(col, 0)); gr.addColorStop(1, hexA(col, .38 + .1 * Math.sin(x * .13 + this.T * .08))); c.fillStyle = gr; c.fillRect(x, yb - h, w, h); }
      c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); for (let x = g.x0; x <= g.x1; x += 10) c.lineTo(x, z.y + Math.sin(x * .03 + this.T * .05) * 5); c.stroke(); const m = (g.x0 + g.x1) / 2; c.lineWidth = 6; c.strokeStyle = '#0007'; qshape(c, m, z.y - 32, 14, g.q); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); } return; }
    if (z.k === 'inv' && !under) { const k = Math.min(1, z.t / z.warn), bl = Math.floor(z.t / 6) % 2; c.strokeStyle = z.t < z.warn ? (bl ? Q[0] : Q[1]) : '#fff'; c.lineWidth = 6 + 8 * k; c.strokeRect(5, 55, W - 10, H - 110); if (z.t < z.warn) { c.textAlign = 'center'; c.font = `26px ${FONT}`; c.lineWidth = 6; c.strokeStyle = '#0a1236'; c.strokeText('색 반전!', W / 2, 330); c.fillStyle = bl ? '#fff' : '#ffe27a'; c.fillText('색 반전!', W / 2, 330); } return; }
    if (z.k === 'judge' && under) { const on = z.t >= z.warn, k = Math.min(1, z.t / z.warn); for (const i of [0, 1]) { const q = i ? 1 - z.lq : z.lq, x = i * W / 2, ok = (this.pl.x < W / 2 ? 0 : 1) === i; c.fillStyle = hexA(Q[q], on ? .75 * (1 - (z.t - z.warn) / 26) : .1 + .14 * k + (ok ? .05 : 0)); c.fillRect(x, 50, W / 2, H - 98); c.lineWidth = 7; c.strokeStyle = '#0008'; qshape(c, x + W / 4, 470, 46, q); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
      c.fillStyle = '#ffe9a8'; c.fillRect(W / 2 - 2, 50, 4, H - 98); return; }
    if (z.k === 'judge' && !under && z.t < z.warn) { const n = Math.ceil((z.warn - z.t) / 60); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `24px ${FONT}`; c.lineWidth = 6; c.strokeStyle = '#0a1236'; c.strokeText('천칭의 심판 — 내 색 쪽으로!', W / 2, 340); c.fillStyle = '#ffe27a'; c.fillText('천칭의 심판 — 내 색 쪽으로!', W / 2, 340); c.font = `56px ${FONT}`; c.lineWidth = 9; c.strokeText(n, W / 2, 398); c.fillStyle = '#fff'; c.fillText(n, W / 2, 398); return; }
    if (z.k === 'rw' && !under && z.t > 0) { const k = z.t / z.warn, bl = Math.floor(z.t / 6) % 2; const g = c.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, `rgba(255,120,50,${.35 * k})`); g.addColorStop(1, 'rgba(255,120,50,0)'); c.fillStyle = g; c.fillRect(z.x - z.r, 50, z.r * 2, 260);
      c.fillStyle = bl ? '#ff5a3a' : '#ffb02a'; c.strokeStyle = '#1a0a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(z.x - 15, 60); c.lineTo(z.x + 15, 60); c.lineTo(z.x, 86); c.closePath(); c.fill(); c.stroke(); return; }
    if (z.k === 'puddle' && under) { c.fillStyle = 'rgba(90,160,40,.75)'; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * .7, 0, 0, TAU); c.fill(); c.strokeStyle = '#2a4a10'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#c8ff6a'; for (let i = 0; i < 3; i++) { const t = (this.T * .05 + i) % 1; c.globalAlpha = 1 - t; c.beginPath(); c.arc(z.x + (i - 1) * 12, z.y - t * 10, 4 + t * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    if (z.k === 'col' && z.lz && !under) { // 하늘 레이저: 경고(점점 좁아지는 조준선 + !) → 발사
      if (z.t < z.warn) { const k = z.t / z.warn, bl = Math.floor(z.t / 6) % 2; c.fillStyle = `rgba(255,79,216,${.06 + .1 * k})`; c.fillRect(z.x - z.w / 2, 0, z.w, H); c.strokeStyle = `rgba(255,79,216,${.5 + .4 * bl})`; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(z.x - z.w / 2 * (1 - k * .6), 0, z.w * (1 - k * .6), H); c.setLineDash([]);
        c.fillStyle = '#2a0a2a'; c.strokeStyle = '#ff4fd8'; c.lineWidth = 3; c.beginPath(); c.moveTo(z.x - 22, 52); c.lineTo(z.x + 22, 52); c.lineTo(z.x + 12, 74); c.lineTo(z.x - 12, 74); c.closePath(); c.fill(); c.stroke(); glow(c, z.x, 74, 16 + 14 * k, '#ff4fd8', .5 + .4 * k);
        if (bl) { c.font = `30px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText('!', z.x, 110); c.fillStyle = '#ffe27a'; c.fillText('!', z.x, 110); } }
      else { const f = 1 - (z.t - z.warn) / z.act; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,79,216,${.75 * f + .2})`; c.fillRect(z.x - z.w / 2, 0, z.w, H); c.fillStyle = '#fff'; c.fillRect(z.x - z.w / 5, 0, z.w / 2.5, H); glow(c, z.x, 74, 60, '#ff4fd8', .8); c.restore(); }
      return; }
    if (z.k === 'col' && !under) { if (z.t < z.warn) { c.fillStyle = hexA(z.c, .1 + .14 * Math.abs(Math.sin(z.t * .3))); c.fillRect(z.x - z.w / 2, 0, z.w, H); c.strokeStyle = hexA(z.c, .7); c.setLineDash([8, 8]); c.strokeRect(z.x - z.w / 2, 0, z.w, H); c.setLineDash([]); }
      else { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = hexA(z.c, .85); c.fillRect(z.x - z.w / 2, 0, z.w, H); c.fillStyle = '#fff'; c.fillRect(z.x - z.w / 6, 0, z.w / 3, H); c.restore(); } }
    if (z.k === 'met' && !under && z.t < z.warn) { const k = 1 - z.t / z.warn; c.strokeStyle = `rgba(255,80,40,${.5 + .5 * Math.sin(z.t * .4)})`; c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,80,40,.15)'; c.fill(); const mx = z.x + 220 * k, my = z.y - 420 * k; c.fillStyle = '#5a2a12'; c.beginPath(); c.arc(mx, my, 16, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,140,40,.8)'; c.lineWidth = 9; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 50, my - 90); c.stroke(); }
    if (z.k === 'hand' && !under) { if (z.t < z.warn) { c.strokeStyle = `rgba(160,255,80,${.4 + .4 * Math.sin(z.t * .4)})`; c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.stroke(); }
      else { const k = Math.min(1, (z.t - z.warn) / 8); c.fillStyle = '#2f4a1f'; c.beginPath(); c.ellipse(z.x, z.y, z.r * k, z.r * .5 * k, 0, 0, TAU); c.fill(); c.strokeStyle = '#5a7a2a'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI * .9 + i * .45; c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x + Math.cos(a) * z.r * 1.2 * k, z.y + Math.sin(a) * z.r * 1.3 * k); c.stroke(); } } }
    if (z.k === 'icicle' && !under) { c.strokeStyle = 'rgba(47,127,224,.6)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(z.x, 0); c.lineTo(z.x, H); c.stroke(); c.setLineDash([]); c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(z.x - 8, 0); c.lineTo(z.x + 8, 0); c.lineTo(z.x, 22); c.fill(); }
    if (z.k === 'well' && under) { const a = Math.min(1, z.t / 20, (z.life - z.t) / 20); c.save(); c.translate(z.x, z.y); c.rotate(this.T * .08); c.globalAlpha = a; const g = c.createRadialGradient(0, 0, 4, 0, 0, z.r * 1.6); g.addColorStop(0, '#000'); g.addColorStop(.5, 'rgba(120,40,200,.7)'); g.addColorStop(1, 'rgba(120,40,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, z.r * 1.6, 0, TAU); c.fill(); c.strokeStyle = '#e0a0ff'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, z.r * (.5 + i * .3), i, i + 2.4); c.stroke(); } c.restore(); }
  }
  drawEnemy(c, e) {
    if (e.type === 'bh') return this.drawBh(c, e);
    const F = e.fl > 0 && this.T % 6 < 3, kind = KIND[this.si][e.type] || 'bee', a = this.aim(e), lx = Math.cos(a), ly = Math.sin(a);
    c.save(); c.translate(e.x, e.y);
    if ((this.frozen > 0 || e.slow > 0) && !F) { c.fillStyle = 'rgba(160,210,255,.35)'; c.beginPath(); c.arc(0, 0, e.r + 6, 0, TAU); c.fill(); }
    if (this.fi) drawDark(c, kind, e, F, this.P); else drawMonster(c, kind, e, e.t, F, lx, ly, this.P);
    c.restore();
    if (e.type === 'tank') bar(c, e.x - 26, e.y - 44, 52, 4, e.hp / e.mhp, this.P.eb);
    if (e.bw > 0) { c.strokeStyle = `rgba(255,70,90,${.35 + .45 * (Math.floor(e.bw / 4) % 2)})`; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(e.x, e.y + 14); c.lineTo(e.x, H); c.stroke(); c.setLineDash([]); }
    if (e.type === 'knight' && e.st === 1) { const k = e.sT / 68; c.save(); c.translate(e.x, e.y); c.rotate(e.an); c.fillStyle = `rgba(255,70,70,${.08 + .16 * k})`; c.fillRect(20, -22, 1300, 44); c.strokeStyle = `rgba(255,90,80,${.45 + .4 * (Math.floor(e.t / 5) % 2)})`; c.lineWidth = 2; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(24, -22); c.lineTo(1300, -22); c.moveTo(24, 22); c.lineTo(1300, 22); c.stroke(); c.restore(); }
    if (e.type === 'sniper' && e.aimT > 0 && e.aimT < 70 && e.t < 480) { c.strokeStyle = `rgba(255,60,60,${e.aimT / 90})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(e.la) * 1200, e.y + Math.sin(e.la) * 1200); c.stroke(); }
  }
  // 경고 표시등(양옆 경광등)과 레이저 맞받아치기
  drawAlarm(c) {
    const b = this.boss, P = this.pl, warn = this.hz.some(z => z.k === 'mlz' && z.t < z.warn);
    if (warn) for (const k of [0, 1]) { const x = k ? W - 24 : 24, y = 268, a = this.T * .16 + k * Math.PI; c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; for (const o of [0, Math.PI]) { c.save(); c.rotate(a + o); const g = c.createLinearGradient(0, 0, 230, 0); g.addColorStop(0, 'rgba(255,60,40,.6)'); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(230, -52); c.lineTo(230, 52); c.fill(); c.restore(); } glow(c, 0, 0, 46, '#ff3b2a', .5 + .4 * Math.abs(Math.sin(a))); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#2a2f48'; c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.roundRect(-15, 7, 30, 9, 3); c.fill(); c.stroke(); const g = c.createRadialGradient(-4, -6, 1, 0, 0, 16); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ff7a5a'); g.addColorStop(1, '#c0101a'); c.fillStyle = g; c.beginPath(); c.arc(0, 7, 13, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (b && b.clash > 0) { const y = b.cy === undefined ? P.y - 70 : b.cy, j = rnd(-3, 3); c.save(); c.globalCompositeOperation = 'lighter'; const bm = (x0, y0, y1, w, cs) => { const g = c.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0); g.addColorStop(0, hexA(cs[0], 0)); g.addColorStop(.2, hexA(cs[0], .85)); g.addColorStop(.5, '#ffffff'); g.addColorStop(.8, hexA(cs[0], .85)); g.addColorStop(1, hexA(cs[0], 0)); c.fillStyle = g; c.fillRect(x0 - w / 2, y0, w, y1 - y0); };
      const g = c.createLinearGradient(0, 165, 0, y); g.addColorStop(0, 'rgba(255,70,30,.75)'); g.addColorStop(.6, 'rgba(255,95,45,.5)'); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(W / 2 - 60, 165); c.lineTo(W / 2 + 60, 165); c.lineTo(W, Math.max(230, y - 60)); c.lineTo(W, y); c.lineTo(0, y); c.lineTo(0, Math.max(230, y - 60)); c.fill(); bm(P.x, 170, y, 150 + j * 4, ['#ff3b20']); bm(P.x, y, P.y - 26, 120 + j * 4, ['#ffc23a']);
      glow(c, P.x, y, 150 + j * 5, '#fff0c0', 1); glow(c, P.x, y, 260, '#ff9a3a', .5); c.strokeStyle = '#fff6d8'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = rnd(0, TAU), L = rnd(50, 150); c.beginPath(); c.moveTo(P.x, y); c.lineTo(P.x + Math.cos(a) * L * .5 + rnd(-12, 12), y + Math.sin(a) * L * .5 + rnd(-12, 12)); c.lineTo(P.x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); } c.restore(); }
  }
  drawLuna(c) {
    if (this.round < 3) { // 우주를 가르며 날아가는 별빛 줄기
      const v = this.paused ? 0 : 1, sp = this.round === 2 ? 15 : 10; this.wt = (this.wt || 0) + sp * v; c.lineCap = 'round';
      for (let i = 0; i < 30; i++) { const z = .4 + (i * 37 % 60) / 100, x = (i * 97 + 31) % W, L = (this.round === 2 ? 95 : 60) * z, y = (i * 173 + this.wt * z) % (H + 200) - 100, g = c.createLinearGradient(0, y - L, 0, y); g.addColorStop(0, 'rgba(170,205,255,0)'); g.addColorStop(1, `rgba(215,232,255,${.45 * z})`); c.strokeStyle = g; c.lineWidth = 2.2 * z; c.beginPath(); c.moveTo(x, y - L); c.lineTo(x, y); c.stroke(); }
      if (this.ma > .01) { c.save(); c.globalAlpha = this.ma; const cv = moonTex('disc').cv, m = moonPos(this.mp); glow(c, m.x, m.y, m.r * 2, '#cfe0ff', .35 * this.ma); c.globalAlpha = this.ma; c.drawImage(cv, m.x - m.r * 500 / 490, m.y - m.r * 500 / 490, m.r * 1000 / 490, m.r * 1000 / 490); c.restore(); }
      return;
    }
    const b = this.boss, kk = b ? b.kick || 0 : 0, m = drawMoon(c, this.mp, this.ec, this.T, this.moff - kk);
    if (b) {
      if (b.es === 1) { const k = b.eT / ECF; if (k > .5) { c.strokeStyle = `rgba(255,140,60,${(k - .5) * 1.4})`; c.lineWidth = 3 + 9 * (k - .5); c.beginPath(); c.arc(m.x, m.y, m.r + 3, 0, TAU); c.stroke(); } c.save(); c.beginPath(); c.arc(m.x, m.y, m.r, 0, TAU); c.clip(); c.fillStyle = 'rgba(18,2,10,.6)'; c.beginPath(); c.arc(m.x - 700 * (1 - k), m.y - 90 * (1 - k), m.r + 4, 0, TAU); c.fill(); c.restore(); } // 해를 가린 그림자가 달을 덮어 와요
      if (b.hp < b.mhp) { c.save(); c.translate(0, this.moff - kk); const o = this.moff; drawCracks(c, 1 - b.hp / b.mhp, this.ec > .5, this.T, b.fl > 0 && this.T % 8 < 3, x => this.sy(x) - o); c.restore(); }
      const a = Math.atan2(this.pl.y - 160, this.pl.x - W / 2); moonEye(c, W / 2, 165 + this.moff - kk, clamp((this.ec - .5) * 2, 0, 1), Math.cos(a), Math.sin(a), this.T);
      if (b.fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 6; c.beginPath(); c.arc(m.x, m.y, m.r - 3, 0, TAU); c.stroke(); c.restore(); }
    }
    if (b && b.es === 1) { const k = b.eT / ECF, x0 = W / 2 - 80; c.fillStyle = '#000a'; c.fillRect(x0 - 2, 120, 164, 9); c.fillStyle = '#ff6a3a'; c.fillRect(x0, 122, 160 * k, 5); c.font = `14px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = '#000a'; c.strokeText('일식', x0 - 8, 125); c.fillStyle = '#ffd8b0'; c.fillText('일식', x0 - 8, 125); }
    if (this.ec > .02) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(190,20,10,${.3 * this.ec})`); g.addColorStop(1, `rgba(110,0,20,${.2 * this.ec})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  }
  drawBoss(c, e) {
    if (e.draw === 'apoc') return this.drawApoc(c, e);
    if (e.draw === 'shadow') return this.drawShadow(c, e);
    const fl = e.fl > 0 && this.T % 6 < 2, fz = this.frozen > 0, t = e.t, a = this.aim(e), rage = e.hp < e.mhp * .45;
    const B = (n, col) => fl ? '#ffffff' : fz ? '#a8cff0' : col;
    if (this.ch) { // 잔상과 돌진 경고선
      const tc = e.fin ? '255,210,63' : '127,224,255';
      if (e.trail) e.trail.forEach((p, i) => { if (i % 2) return; c.fillStyle = `rgba(${tc},${.18 - i * .02})`; c.beginPath(); c.arc(p.x, p.y, e.r * (1 - i * .06), 0, TAU); c.fill(); });
      const d = e.dash; if (d && d.t < d.warn) { const k = d.t / d.warn; c.save(); c.strokeStyle = `rgba(255,60,60,${.35 + .5 * Math.abs(Math.sin(d.t * .5))})`; c.lineWidth = e.r * 1.6 * (1 - k * .5); c.globalAlpha = .35; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(d.tx, d.ty); c.stroke(); c.globalAlpha = 1; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(d.tx, d.ty); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ff3b3b'; c.beginPath(); c.arc(d.tx, d.ty, 26 + 10 * Math.sin(d.t * .5), 0, TAU); c.stroke(); c.restore(); }
    }
    if (e.dive && e.dive.t < e.dive.warn) { const d = e.dive, k = d.t / d.warn; c.fillStyle = `rgba(255,50,50,${.1 + .16 * Math.abs(Math.sin(d.t * .3))})`; c.fillRect(d.x - e.r - 6, 0, e.r * 2 + 12, H); c.strokeStyle = '#ff5a4a'; c.lineWidth = 4; c.setLineDash([14, 10]); c.strokeRect(d.x - e.r - 6, 0, e.r * 2 + 12, H); c.setLineDash([]); c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const y = 420 + i * 120 + (k * 200) % 60; c.beginPath(); c.moveTo(d.x - 34, y); c.lineTo(d.x + 34, y); c.lineTo(d.x, y + 36); c.fill(); } }
    c.save(); c.translate(e.x, e.y);
    if (rage && !this.au && !(e.sleep > 0)) { c.fillStyle = `rgba(255,60,60,${.12 + .08 * Math.sin(t * .2)})`; c.beginPath(); c.arc(0, 0, e.r * 1.6, 0, TAU); c.fill(); }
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
      case 'twin': { // 루미(초록) / 녹스(보라)
        if (!e.mate.dead && e.q === 0) { const M = e.mate; c.save(); c.translate(-e.x, -e.y); c.lineWidth = 3; for (const k of [-1, 1]) { const g = c.createLinearGradient(e.x, e.y, M.x, M.y); g.addColorStop(0, hexA(Q[0], .5)); g.addColorStop(1, hexA(Q[1], .5)); c.strokeStyle = g; c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo((e.x + M.x) / 2, (e.y + M.y) / 2 + k * (26 + Math.sin(t * .08) * 14), M.x, M.y); c.stroke(); } c.restore(); }
        drawSpirit(c, e, t, a, fl); bar(c, -36, 116, 72, 7, e.hp / e.mhp, Q[e.q], '#000a'); break; }
      case 'aurelia': c.scale(.9, .9); drawAurelia(c, e, t, a, fl, fz, this.col === e.q); break;
      case 'krag': { // 암석 골렘 크라그: 떠다니는 돌주먹과 부서진 조각
        for (let i = 0; i < 7; i++) { const an = t * .03 + i / 7 * TAU, x = Math.cos(an) * 96, y = Math.sin(an) * 34; c.save(); c.translate(x, y); c.rotate(an * 2); poly(c, [[-8, -5], [2, -9], [9, 0], [3, 8], [-7, 6]], B(0, '#a8806e'), fl, 1.8); c.restore(); }
        for (const k of [-1, 1]) { c.save(); c.translate(k * (84 + Math.sin(t * .07) * 6), 30 + Math.sin(t * .09 + k) * 12); poly(c, [[-20, -14], [-6, -22], [16, -18], [23, 2], [14, 20], [-10, 21], [-23, 6]], B(0, '#7a5a52'), fl, 3); c.fillStyle = '#ffffff22'; c.fillRect(-10, -16, 14, 6); c.restore(); }
        glow(c, 0, 0, 100, rage ? '#ff4f3a' : '#ffb35a', .35); poly(c, [[-52, -26], [-30, -56], [10, -62], [46, -40], [60, -4], [48, 38], [16, 60], [-26, 56], [-56, 26]], B(0, '#96705f'), fl, 3.5); poly(c, [[-30, -56], [10, -62], [4, -30], [-34, -26]], B(0, '#c29c88'), fl, 0); poly(c, [[48, 38], [16, 60], [-26, 56], [-10, 40]], B(0, '#5a403c'), fl, 0);
        c.strokeStyle = rage ? '#ff5a3a' : '#ffb35a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, 20); c.lineTo(-24, 34); c.lineTo(-10, 24); c.moveTo(40, -30); c.lineTo(28, -14); c.lineTo(44, 4); c.stroke();
        c.fillStyle = '#1a0a10'; c.beginPath(); c.moveTo(-36, -14); c.lineTo(36, -14); c.lineTo(28, 10); c.lineTo(-28, 10); c.fill(); for (const k of [-1, 1]) { c.fillStyle = rage ? '#ff3b3b' : '#ffe27a'; c.beginPath(); c.arc(k * 15 + Math.cos(a) * 3, -2 + Math.sin(a) * 3, 7, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(k * 15 + Math.cos(a) * 5, -2 + Math.sin(a) * 5, 2.6, 0, TAU); c.fill(); }
        c.fillStyle = '#1a0a10'; for (let i = 0; i < 4; i++) c.fillRect(-20 + i * 11, 24, 7, 9); break; }
      case 'teratos': { // 운석 거북 테라토스: 잠들면 껍질이 벌어지며 푸른 핵이 드러나요
        const zz = e.sleep > 0, br = Math.sin(t * (zz ? .05 : .09)), op = zz ? Math.min(1, (240 - e.sleep) / 16, e.sleep / 10) : 0, hot = e.phase === 3 ? '#ff3b2a' : '#ff8a3a';
        for (const [kx, ky] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.save(); c.translate(kx * 84, ky * 58); c.rotate(kx * (.5 * ky + (zz ? 0 : Math.sin(t * .06 + ky) * .22))); c.beginPath(); c.ellipse(kx * 30, ky * 8, 42, 19, 0, 0, TAU); c.fillStyle = B(0, '#6d7a5c'); c.fill(); c.strokeStyle = OL; c.lineWidth = 3.5; c.stroke(); c.fillStyle = B(0, '#90a078'); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(kx * (18 + i * 14), ky * 8 - 4, 4, 0, TAU); c.fill(); } c.restore(); }
        c.save(); c.translate(0, 104 + (zz ? 10 : br * 4)); orb(c, 0, 0, 42, 36, B(0, '#8a9a70'), fl, 3.5); c.fillStyle = B(0, '#6d7a5c'); c.beginPath(); c.arc(-14, -20, 6, 0, TAU); c.arc(12, -22, 5, 0, TAU); c.fill();
        if (zz) { c.strokeStyle = OL; c.lineWidth = 4; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 18, 0, 9, .2, Math.PI - .2); c.stroke(); } c.beginPath(); c.arc(0, 18, 5 + br * 2, 0, TAU); c.fillStyle = '#3a1a20'; c.fill(); }
        else { eyes(c, 0, 0, 18, 10, Math.cos(a), Math.sin(a), e.phase === 3 ? '#ffb0a0' : '#fff3c4', '#5a0a0a'); angry(c, 0, 0, 18, 10); c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, 22); c.lineTo(0, 17); c.lineTo(16, 22); c.stroke(); } c.restore();
        if (!zz) glow(c, 0, 0, 165, hot, .28 + .08 * br);
        const sh1 = [.98, 1.04, .95, 1.03, .97, 1.05, .96, 1.02, .98, 1.04, .95, 1.02], sg = c.createRadialGradient(-34, -40, 10, 0, 0, 118); sg.addColorStop(0, fl ? '#fff' : fz ? '#dff0ff' : '#b89aa0'); sg.addColorStop(.55, B(0, '#75586a')); sg.addColorStop(1, B(0, '#35243a'));
        c.fillStyle = sg; c.beginPath(); sh1.forEach((k, i) => { const an = i / 12 * TAU; c.lineTo(Math.cos(an) * 108 * k, Math.sin(an) * 96 * k); }); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
        if (!fl) for (const [x, y, r] of [[-62, -34, 15], [58, -44, 12], [70, 22, 16], [-70, 28, 12], [-30, 66, 11], [34, 64, 13], [2, -76, 12]]) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, .4, 2.6); c.stroke(); }
        c.strokeStyle = zz ? 'rgba(120,200,255,.55)' : hot; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + .5; c.beginPath(); c.moveTo(Math.cos(an) * 40, Math.sin(an) * 36); c.lineTo(Math.cos(an + .14) * 64, Math.sin(an + .14) * 58); c.lineTo(Math.cos(an - .04) * 88, Math.sin(an - .04) * 78); c.stroke(); }
        if (op > 0) { glow(c, 0, 0, 90 * op, '#5fd8ff', .75); const cg = c.createRadialGradient(-8, -8, 2, 0, 0, 34); cg.addColorStop(0, '#fff'); cg.addColorStop(.5, '#7fe8ff'); cg.addColorStop(1, '#1a7ad0'); c.fillStyle = cg; c.beginPath(); c.arc(0, 0, (30 + br * 3) * op, 0, TAU); c.fill(); c.strokeStyle = '#eaffff'; c.lineWidth = 3; c.stroke(); }
        for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, d = 20 + op * 24; c.save(); c.translate(Math.cos(an) * d, Math.sin(an) * d); c.rotate(an); poly(c, [[-15, -14], [10, -19], [21, 0], [10, 19], [-15, 14]], B(0, i % 2 ? '#8f6f7c' : '#7d5f70'), fl, 3); c.restore(); }
        if (zz) { c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { const q = ((t * .012 + i / 3) % 1); c.globalAlpha = 1 - q; c.font = `${22 + q * 22 | 0}px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#0a1236'; c.strokeText('Z', 62 + q * 46, 70 - q * 90); c.fillStyle = '#bfeaff'; c.fillText('Z', 62 + q * 46, 70 - q * 90); } c.globalAlpha = 1; bar(c, -60, -122, 120, 9, e.sleep / 240, '#7fe8ff', '#0009'); }
        break; }
      case 'cometboss': { // 유성 사냥꾼 코메타: 얼음 혜성 + 꼬리
        const vx = e.trail && e.trail[3] ? e.x - e.trail[3].x : 0, vy = e.trail && e.trail[3] ? e.y - e.trail[3].y : 1, ta = Math.atan2(vy, vx) + Math.PI;
        c.save(); c.rotate(ta); for (let i = 0; i < 3; i++) { const g = c.createLinearGradient(0, 0, 170, 0); g.addColorStop(0, `rgba(127,224,255,${.55 - i * .12})`); g.addColorStop(1, 'rgba(127,224,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(10, -40 + i * 10); c.quadraticCurveTo(90, (i - 1) * 30 + Math.sin(t * .2 + i) * 12, 170 + i * 20, (i - 1) * 46); c.quadraticCurveTo(90, (i - 1) * 10, 10, 40 - i * 10); c.fill(); } c.restore();
        glow(c, 0, 0, 90, '#7fe0ff', .45); const g = c.createRadialGradient(-14, -16, 6, 0, 0, 56); g.addColorStop(0, fl ? '#fff' : '#e8fbff'); g.addColorStop(.5, B(0, '#6fc8ff')); g.addColorStop(1, B(0, '#1a3a8a')); c.fillStyle = g; c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + t * .02, rr = i % 2 ? 46 : 56; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#fff'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 16, -2, 11, 13, 0, 0, TAU); c.fill(); } c.fillStyle = rage ? '#ff2d55' : '#0a1236'; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 16 + Math.cos(a) * 4, -2 + Math.sin(a) * 5, 6, 0, TAU); c.fill(); }
        c.strokeStyle = OL; c.lineWidth = 3; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 30, -22); c.lineTo(k * 6, -14); c.stroke(); } c.beginPath(); c.arc(0, 20, 10, .2, Math.PI - .2); c.stroke(); break; }
      case 'orbiter': { // 궤도의 지배자 오르비스: 별의 핵 + 회전하는 고리 + 도는 행성
        const R = 58, sp = 1 + (e.phase || 1) * .6;
        const ring = (tilt, rr, col, front) => { c.save(); c.rotate(tilt); c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, rr, rr * .28, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); c.restore(); };
        const planets = []; for (let i = 0; i < 3; i++) { const an = t * .05 * sp + i * TAU / 3, tilt = -.35 + i * .35, px = Math.cos(an) * (100 + i * 14), py = Math.sin(an) * (100 + i * 14) * .3; planets.push({ x: px * Math.cos(tilt) - py * Math.sin(tilt), y: px * Math.sin(tilt) + py * Math.cos(tilt), z: Math.sin(an), c: ['#ff7a5a', '#7fe0ff', '#c56bff'][i] }); }
        const drawP = p => { orb(c, p.x, p.y, 13, 13, p.c, fl); };
        for (const p of planets) if (p.z < 0) drawP(p);
        ring(-.35, 112, 'rgba(255,210,63,.45)', false); ring(.35, 96, 'rgba(127,224,255,.45)', false);
        glow(c, 0, 0, 130, rage ? '#ff4f6a' : '#ffd23f', .5);
        const g = c.createRadialGradient(-18, -20, 8, 0, 0, R); g.addColorStop(0, fl ? '#fff' : '#fff6c8'); g.addColorStop(.45, B(0, rage ? '#ff6a4a' : '#ffb02a')); g.addColorStop(1, B(0, '#7a1a3a')); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        c.strokeStyle = B(0, '#3a0a1a'); c.lineWidth = 3; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + t * .03; c.beginPath(); c.moveTo(Math.cos(an) * (R + 2), Math.sin(an) * (R + 2)); c.lineTo(Math.cos(an) * (R + 16 + 6 * Math.sin(t * .2 + i)), Math.sin(an) * (R + 16 + 6 * Math.sin(t * .2 + i))); c.stroke(); }
        c.fillStyle = '#1a0612'; c.beginPath(); c.ellipse(0, 2, 30, 22, 0, 0, TAU); c.fill(); c.fillStyle = rage ? '#ff2d55' : '#ffe27a'; c.beginPath(); c.arc(Math.cos(a) * 12, 2 + Math.sin(a) * 8, 11, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.ellipse(Math.cos(a) * 13, 2 + Math.sin(a) * 9, 3.5, 9, 0, 0, TAU); c.fill();
        ring(-.35, 112, 'rgba(255,210,63,.85)', true); ring(.35, 96, 'rgba(127,224,255,.85)', true);
        for (const p of planets) if (p.z >= 0) drawP(p);
        break; }
      case 'eye': { for (let i = 0; i < 8; i++) { const an = Math.PI * .15 + i / 7 * Math.PI * .7; c.strokeStyle = B(0, '#2b1840'); c.lineWidth = 9 - i % 2 * 3; c.lineCap = 'round'; c.beginPath(); let x = Math.cos(an) * 46, y = Math.sin(an) * 46; c.moveTo(x, y); for (let j = 1; j < 6; j++) { x += Math.cos(an) * 14 + Math.sin(t * .07 + i + j * .8) * 7; y += Math.sin(an) * 14; c.lineTo(x, y); } c.stroke(); }
        const g = c.createRadialGradient(-16, -18, 6, 0, 0, 70); g.addColorStop(0, fl ? '#fff' : '#6c3a8f'); g.addColorStop(1, '#1c0e2e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 66, 0, TAU); c.fill(); c.fillStyle = '#f6e7ff'; c.beginPath(); c.ellipse(0, 4, 34, 25, 0, 0, TAU); c.fill(); c.fillStyle = rage ? '#ff2d55' : '#ff6f9a'; c.beginPath(); c.arc(Math.cos(a) * 14, 4 + Math.sin(a) * 9, 15, 0, TAU); c.fill(); c.fillStyle = '#120818'; c.beginPath(); c.ellipse(Math.cos(a) * 16, 4 + Math.sin(a) * 10, 5, 11, 0, 0, TAU); c.fill(); break; }
    }
    c.restore();
  }
  drawItem(c, it) {
    const b = Math.sin(it.t * .12) * 2; c.save(); c.translate(it.x, it.y + b);
    if (it.k === 'gem') { c.rotate(it.t * .05); c.fillStyle = '#8ff0ff'; c.strokeStyle = '#1f6f8a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 0); c.lineTo(0, 8); c.lineTo(-6, 0); c.closePath(); c.fill(); c.stroke(); }
    else if (it.k === 'heart') { heart(c, 0, 0, 28, true); c.strokeStyle = '#fff'; c.lineWidth = 1.5; }
    else { const B = it.k === 'heal' ? { c: '#ff5c8a' } : BUFFS[it.b], R = it.k === 'heal' ? 20 : 17, p = 1 + Math.sin(it.t * .16) * .05; c.scale(p, p); glow(c, 0, 0, R * 2.3, B.c, .75); // 공(빨강) · 속(파랑) · 탄(노랑) · 체력(하트)
      c.fillStyle = it.k === 'heal' ? '#fff4f8' : B.c; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.ellipse(-R * .3, -R * .45, R * .45, R * .26, -.5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(12,8,30,.55)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R + 1, 0, TAU); c.stroke(); c.strokeStyle = it.k === 'heal' ? B.c : '#fff'; c.lineWidth = 3; c.stroke();
      c.strokeStyle = hexA(B.c, .8); c.lineWidth = 2; for (const a of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, R + 6, it.t * .07 + a, it.t * .07 + a + 1.7); c.stroke(); }
      if (it.k === 'heal') heart(c, 0, 1, 24, true); else { c.font = `18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(12,8,30,.6)'; c.strokeText(B.ic, 0, 1); c.fillStyle = '#fff'; c.fillText(B.ic, 0, 1); } }
    c.restore();
  }
  hud(c) {
    const P = this.pl; c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, 0, W, 50);
    c.textBaseline = 'middle'; c.font = `26px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#ffd86b'; c.fillText(this.sk ? '<히든>' : Math.floor(this.score).toLocaleString('ko-KR'), 14, 26);
    c.textAlign = 'center'; c.font = `21px ${FONT}`; c.fillStyle = '#fff'; c.fillText(`${this.S}-${Math.max(1, this.round)}`, W / 2 - 20, 26);
    { const sp = Math.min(26, 170 / P.mhp); for (let i = 0; i < P.mhp; i++) heart(c, W - 18 - i * sp, 26, Math.min(20, sp * .86), i < P.hp); }
    let bx = 10; c.font = `14px ${FONT}`; c.textAlign = 'center';
    for (const k of UP) { const lv = this.bf[k]; if (!lv) continue; const B = BUFFS[k]; c.fillStyle = B.c; c.beginPath(); c.arc(bx + 12, 66, 11, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillText(B.ic, bx + 12, 67); c.textAlign = 'left'; c.strokeStyle = '#0009'; c.lineWidth = 3; c.strokeText('×' + lv, bx + 26, 67); c.fillText('×' + lv, bx + 26, 67); c.textAlign = 'center'; bx += 56; }
    if (this.boss && this.boss.pot) this.skyHud(c);
    else if (this.boss) { const B0 = this.boss, m8 = B0.mate; bar(c, 90, 86, W - 180, 10, m8 ? (B0.hp + (m8.dead ? 0 : m8.hp)) / (B0.mhp + m8.mhp) : B0.hp / B0.mhp, '#ff6f9a'); c.font = `15px ${FONT}`; c.fillStyle = '#fff'; c.strokeStyle = '#000a'; c.lineWidth = 3; const n = this.boss.fin ? this.st.boss : this.st.mid; c.strokeText(n, W / 2, 108); c.fillText(n, W / 2, 108); }
    else if (this.state === 'wave' && !this.isB(this.round)) bar(c, W - 150, 62, 136, 6, this.kills / this.quota, '#ffd86b', '#ffffff33');
    const gy = H - 30; c.fillStyle = 'rgba(15,12,36,.6)'; c.fillRect(0, gy - 18, W, 48); bar(c, 120, gy - 6, W - 240, 12, this.gauge / 100, this.gauge >= 100 ? '#ffd86b' : this.D.c1, '#ffffff22');
    c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(this.o.dname || this.D.name, 12, gy); c.textAlign = 'right'; c.fillStyle = this.gauge >= 100 ? '#ffd86b' : '#ccc'; c.fillText(this.gauge >= 100 ? '필살기 준비!' : '필살기', W - 12, gy);
    c.textAlign = 'center';
    if (this.pop) { const a = Math.min(1, this.pop.l / 20), y = P.y - 80 - (70 - this.pop.l) * .4; c.globalAlpha = a; c.font = `22px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#000a'; c.strokeText(this.pop.t, P.x, y); c.fillStyle = this.pop.c; c.fillText(this.pop.t, P.x, y); c.globalAlpha = 1; }
    if (this.banner) { const a = Math.min(1, this.banner.l / 30); c.globalAlpha = a; if (this.banner.t) { c.font = `${this.banner.sm ? 40 : 56}px ${FONT}`; c.lineWidth = 8; c.strokeStyle = '#1b3a14'; c.strokeText(this.banner.t, W / 2, H * .38); c.fillStyle = '#ffe27a'; c.fillText(this.banner.t, W / 2, H * .38); }
      if (this.banner.s) { c.font = `24px ${FONT}`; c.lineWidth = 6; c.strokeStyle = '#1b3a14'; c.strokeText(this.banner.s, W / 2, H * .38 + 50); c.fillStyle = '#fff'; c.fillText(this.banner.s, W / 2, H * .38 + 50); } c.globalAlpha = 1; }
  }
}
Object.assign(Story.prototype, FINAL); // 12스테이지
Object.assign(Story.prototype, SKY); // 7스테이지(히든)
