// 드래곤플라이 — 화면과 흐름
import { DRAGONS, TIERS, EGGS, REFUND, ITEMS, STAGES, ROUNDS, UNLOCK, PTS_MUL, CHAL, chR, CH_FEE, UI, dragonStats, tierStart, gOf, gChal, gLabel, recTier } from './data.js';
import { createBackend, isAdminNick } from './backend.js';
import { Versus, SFX, drawDragon, sprite } from './engine.js';
import { Story, BUFFS } from './story.js';
import { HIDDEN, GOLD, VaultScene, gateArt, skyLoad, skyTier } from './sky.js';

const $ = (s, e = document) => e.querySelector(s);
const box = $('#box');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.floor(n || 0).toLocaleString('ko-KR');
const ROWC = [['#fdecae', '#e5e8d9', '#f7ddc4'], ['#fdecb0', '#e5e8d9', '#f8dec4']], CREAM = '#f6f3db';
let B, me = null, admin = false;
try { SFX.on = localStorage.getItem('df-mute') !== '1'; } catch (e) {}

/* ---------- 기본 도구 ---------- */
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function fit() {
  const w = Math.min(innerWidth, innerHeight * 9 / 16), h = w * 16 / 9;
  box.style.width = w + 'px'; box.style.height = h + 'px'; box.style.fontSize = (w / 28) + 'px';
  for (const p of box.querySelectorAll('.pic')) sizePic(p);
  if (cur && cur._game) cur._game.fit();
}
function sizePic(p) { const bw = box.clientWidth, bh = box.clientHeight, r = +p.dataset.r; let w = bw, h = w / r; if (h > bh) { h = bh; w = h * r; } p.style.width = w + 'px'; p.style.height = h + 'px'; }
addEventListener('resize', fit);
// 휴대폰: 처음 화면을 누르면 주소창·하단 버튼 없이 전체 화면으로 전환
const mobile = matchMedia('(pointer: coarse)').matches;
function goFull() {
  const d = document, e = d.documentElement;
  if (!mobile || d.fullscreenElement || d.webkitFullscreenElement || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return;
  const rq = e.requestFullscreen || e.webkitRequestFullscreen; if (!rq) return;
  try { const r = rq.call(e, { navigationUI: 'hide' }); r && r.then && r.then(() => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (_) {} }).catch(() => {}); } catch (_) {}
}
addEventListener('pointerup', goFull, true); addEventListener('touchend', goFull, true);
addEventListener('fullscreenchange', () => setTimeout(fit, 100));
function pic(img, w, h, cls = 'pic') { const p = el('div', cls); p.dataset.r = w / h; p._w = w; p._h = h; p.style.backgroundImage = `url(assets/ui/${img}.webp)`; if (cls !== 'pic') p.style.aspectRatio = `${w}/${h}`; return p; }
function place(p, r, node) { const [x0, y0, x1, y1] = r; Object.assign(node.style, { left: x0 / p._w * 100 + '%', top: y0 / p._h * 100 + '%', width: (x1 - x0) / p._w * 100 + '%', height: (y1 - y0) / p._h * 100 + '%' }); p.append(node); return node; }
function hs(p, r, label, fn) { const b = place(p, r, el('button', 'hs')); b.setAttribute('aria-label', label); b.onclick = e => { SFX.unlock(); SFX.tone(700, .05, 'triangle', .03); fn(e); }; return b; }
function input(p, r, ph, type = 'text') { const i = place(p, r, el('input', 'pinp')); i.placeholder = ph; i.type = type; i.autocomplete = 'off'; i.spellcheck = false; return i; }
let toastT; function toast(m) { let t = $('#toast'); if (!t) { t = el('div', '', ''); t.id = 'toast'; box.append(t); } t.textContent = m; t.className = 'on'; box.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }
let cur = null;
function show(node) { if (cur) { cur._cleanup && cur._cleanup(); cur.remove(); } $('#toast') && $('#toast').classList.remove('on'); box.append(node); cur = node; fit(); }
function scr(cls) { return el('section', 'scr ' + (cls || '')); }
function modal(inner, cls = '') { const m = el('div', 'modal ' + cls); m.append(inner); (cur || box).append(m); return m; }
function loadImg(src) { return new Promise(res => { const i = sprite(src); if (i.complete && i.naturalWidth) return res(); i.onload = i.onerror = () => res(); }); }
function apply(obj, patch) { for (const [p, v] of Object.entries(patch)) { const ks = p.split('/'); let o = obj; for (let i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || !o[ks[i]]) o[ks[i]] = {}; o = o[ks[i]]; } if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; } }
async function save(patch) { apply(me, patch); try { await B.save(patch); } catch (e) { toast(e.message); } }
const dname = id => (me && me.names && me.names[id]) || DRAGONS[id].name;
const owned = id => admin || !!(me.dragons && me.dragons[id]);
const ownedList = () => DRAGONS.filter(d => owned(d.id));
const portrait = id => `assets/portraits/${id}.webp`;
function tierTag(t) { return `<span class="tier" style="--tc:${TIERS[t].c}">${TIERS[t].n}</span>`; }
function custom(title, back, cls = 'forest') {
  const s = scr('custom ' + cls), head = el('header', 'chead');
  const b = el('button', 'back', '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'); b.setAttribute('aria-label', '뒤로'); b.onclick = back;
  head.append(b, el('h2', '', esc(title)), el('span', 'pts', fmt(me.points) + 'P'));
  const body = el('div', 'cbody'); s.append(head, body); return { s, body, head };
}
const refreshPts = () => { for (const p of box.querySelectorAll('.pts')) p.textContent = fmt(me.points) + 'P'; };
function fixUp() { if (me && me._fix) { delete me._fix; save({ dragons: me.dragons }); } if (me && admin) { B.setLeader('story', null).catch(() => {}); B.setLeader('pvp', null).catch(() => {}); } else if (me) syncLead(false); }
/* ---------- 명예의 전당 기록: 스토리 + 챌린저스 달성도(%), 같은 달성도면 먼저 달성한 사람이 위 ---------- */
// rk = { c: 클리어한 라운드 수, g: 최고 진행도, t: 달성 시각(0 = 이 기능이 생기기 전 기록), s: 예전 기록끼리 비교할 점수 }
function topG(story, chal) { let g = 0; for (const [k, r] of Object.entries((story && story.p) || {})) if (r > 0) g = Math.max(g, gOf(+k, r)); for (const [k, r] of Object.entries(chal || {})) if (r > 0) g = Math.max(g, gChal(+k, r)); return g; }
const T0 = Date.UTC(2026, 0, 1);
// 달성도: 클리어한 라운드 수 ÷ 지금 열려 있는 전체 라운드 수 (스토리 6×20 + 챌린저스 스테이지별 라운드)
const ALLR = STAGES.length * ROUNDS + CHAL.reduce((n, c) => n + (c.ready ? chR(c) : 0), 0);
function cntR(story, chal) { const p = (story && story.p) || {}, h = chal || {}; let n = 0; STAGES.forEach((_, i) => { n += Math.min(ROUNDS, p[i + 1] || 0); }); for (const c of CHAL) if (c.ready) n += Math.min(chR(c), h[c.s] || 0); return n; }
const estR = e => e.c !== undefined ? e.c : !e.g ? 0 : e.g > 1000 ? STAGES.length * ROUNDS + (e.g - 1001) % 10 + 1 : Math.min(e.g, STAGES.length * ROUNDS); // 예전 형식 기록은 최고 진행도로 어림
const pctR = n => { const v = Math.floor(n / ALLR * 1000) / 10; return (Number.isInteger(v) ? v : v.toFixed(1)) + '%'; };
function leadEntry(nick, rk, score) { const e = { nick, c: rk.c, g: rk.g, score: score || 0, v: rk.c * 1e7 + (rk.t ? Math.max(0, 9999999 - Math.floor((rk.t - T0) / 60000)) : Math.min(rk.s || 0, 9999999)) }; if (rk.t) e.t = rk.t; return e; }
async function syncLead(fresh) {
  const c = cntR(me.story, me.chal), g = topG(me.story, me.chal), o = me.rk; if (admin || !c || (o && o.c === c)) return;
  const keep = o && o.c === undefined && o.g === g, legacy = !fresh && !o && g < 1000; // 예전 기록은 달성 시각을 그대로 유지
  const rk = { c, g, t: keep ? o.t || 0 : legacy ? 0 : Date.now(), s: keep ? o.s || 0 : legacy ? me.story.best || 0 : 0 };
  try { await B.setLeader('story', leadEntry(me.nick, rk, me.story.best)); await save({ rk }); } catch (e) {}
}
// 관리자 페이지를 열면, 아직 예전 형식인 순위 기록을 달성도 형식으로 바꿔요
async function upgradeLead(users) {
  try { for (const e of await B.top('story')) { if (e.c !== undefined) continue; const u = users.find(x => x.uid === e.uid); if (!u || isAdminNick(u.nick)) continue; const c = cntR(u.story, u.chal); if (!c) continue;
    const rk = { c, g: topG(u.story, u.chal), t: e.t || 0, s: (u.rk && u.rk.s) || (u.story && u.story.best) || 0 }; await B.setLeader('story', leadEntry(u.nick, rk, u.story && u.story.best), u.uid); await B.save({ rk }, u.uid); } } catch (x) {}
}
const rankSort = (tab, rows) => rows.sort((a, b) => (tab ? (b.r || 0) - (a.r || 0) : estR(b) - estR(a)) || (a.t || 0) - (b.t || 0) || (tab ? 0 : (b.v || 0) - (a.v || 0)));
function normalize(p) { p.chal = Object.assign({}, p.chal); p.points = p.points || 0; p.dragons = p.dragons || {}; p.story = { p: Object.assign({}, p.story && p.story.p), best: (p.story && p.story.p && p.story.best) || 0 }; for (let i = 0; i < 8; i++) if (!p.dragons[i]) { p.dragons[i] = Date.now(); p._fix = 1; } p.pvp = Object.assign({ r: 1000, w: 0, l: 0 }, p.pvp); p.items = p.items || {}; p.names = p.names || {}; if (!isAdminNick(p.nick) && !p.dragons[p.sel]) p.sel = +Object.keys(p.dragons)[0] || 0; if (p.sel == null) p.sel = 0; return p; }

/* ---------- 로그인 · 회원가입 ---------- */
function login() {
  const s = scr('picscr'), p = pic('login', UI.login.w, UI.login.h); s.append(p);
  const n = input(p, UI.login.inp[0], '닉네임'), pw = input(p, UI.login.inp[1], '비밀번호', 'password');
  eye(p, UI.login.inp[1], pw);
  const go = async () => {
    if (!n.value.trim() || !pw.value) return toast('닉네임과 비밀번호를 입력해 주세요.');
    try { busy(true); me = normalize(await B.login(n.value.trim(), pw.value)); admin = isAdminNick(me.nick); fixUp(); menu(); } catch (e) { toast(e.message); } finally { busy(false); }
  };
  hs(p, UI.login.go, '로그인', go); hs(p, UI.login.alt, '회원가입', signup);
  pw.onkeydown = e => { if (e.key === 'Enter') go(); };
  if (B.mode === 'local') p.append(el('p', 'modebadge', '로컬 체험 모드 · 기록은 이 기기에만 저장돼요'));
  show(s); n.focus();
}
function eye(p, r, inp) { const b = place(p, [r[2] - 90, r[1], r[2] - 10, r[3]], el('button', 'eye', '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>')); b.type = 'button'; b.setAttribute('aria-label', '비밀번호 보기'); b.onclick = () => { inp.type = inp.type === 'password' ? 'text' : 'password'; }; }
function signup() {
  const s = scr('picscr'), p = pic('signup', UI.signup.w, UI.signup.h); s.append(p);
  const nm = input(p, UI.signup.inp[0], '이름'), n = input(p, UI.signup.inp[1], '닉네임 (2~5자)'), pw = input(p, UI.signup.inp[2], '비밀번호 (6자 이상)', 'password');
  eye(p, UI.signup.inp[2], pw);
  hs(p, UI.signup.go, '가입하기', async () => {
    const name = nm.value.trim(), nick = n.value.trim();
    if (!name) return toast('이름을 입력해 주세요.');
    if ([...nick].length < 2 || [...nick].length > 5) return toast('닉네임은 2~5자로 정해 주세요.');
    if (/[\s/.#$\[\]]/.test(nick)) return toast('닉네임에 띄어쓰기나 / . # $ [ ] 는 쓸 수 없어요.');
    if (pw.value.length < 6) return toast('비밀번호는 6자 이상이어야 해요.');
    try { busy(true); me = normalize(await B.signup(name, nick, pw.value, 0)); admin = isAdminNick(me.nick); menu(); welcome(); } catch (e) { toast(e.message); } finally { busy(false); }
  });
  hs(p, UI.signup.alt, '로그인으로 돌아가기', login);
  show(s); nm.focus();
}
function busy(on) { let b = $('#busy'); if (!b) { b = el('div', '', '<i></i>'); b.id = 'busy'; box.append(b); } box.append(b); b.classList.toggle('on', on); }

/* ---------- 시작 화면 ---------- */
function menu() {
  const s = scr('picscr'), p = pic('menu', UI.menu.w, UI.menu.h); s.append(p);
  const acts = [stageSelect, lobby, () => hof(0), () => shop(0), () => dex(me.sel != null ? DRAGONS[me.sel].tier : 0), async () => { await B.logout(); me = null; admin = false; noticeSeen = false; login(); }];
  const names = ['스토리 모드', '대전모드', '명예의 전당', '상점', '드래곤 도감', '끝내기'];
  UI.menu.btn.forEach((r, i) => hs(p, r, names[i], acts[i]));
  if (skyOK()) { const m = starMap(p); if (me.hid || admin) B.claims().then(c => { if (Object.entries(c).some(([id, q]) => q.st === 'sent' && !(me.cseen || {})[id]) && cur === s) { m.classList.add('gift'); toast('황금용의 창고에 선물이 도착했어요! 별을 이어 보세요.'); } }).catch(() => {}); }
  if (admin) { const a = el('button', 'adminbtn', '관리자'); a.onclick = adminPage; p.append(a); }
  show(s);
  if (!noticeSeen) { noticeSeen = true; B.getNotice().then(n => { if (n && n.on && String(n.text || '').trim() && cur === s) showNotice(n.text); }).catch(() => {}); }
}
/* ---------- 공지사항: 접속 후 처음 시작 화면에서 한 번 ---------- */
let noticeSeen = false;
function showNotice(text) {
  const N = UI.notice, p = pic('notice', N.w, N.h, 'pic2 noticew');
  place(p, N.body, el('div', 'ntext', esc(text)));
  const m = modal(p, 'popm');
  hs(p, N.x, '닫기', () => m.remove()); hs(p, N.ok, '확인', () => m.remove());
  return m;
}

/* ---------- 스토리: 스테이지 선택 ---------- */
const bestR = i => admin ? ROUNDS : ((me.story.p || {})[i + 1] || 0);
const unlocked = i => admin || i === 0 || bestR(i - 1) >= UNLOCK;
function stageSelect() {
  const U = UI.stages, s = scr('picscr'), p = pic(U.img, U.w, U.h); s.append(p);
  hs(p, U.back, '뒤로', menu);
  U.ban.forEach((r, i) => {
    const st = STAGES[i], b = bestR(i);
    if (!unlocked(i)) {
      const [x0, y0, x1, y1] = r, cw = x1 - x0, ch = y1 - y0, lk = place(p, r, el('div', 'locked ban', `<div class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg><span>${i}-${UNLOCK} 라운드까지 깨면 열려요</span></div>`));
      lk.style.backgroundImage = `url(assets/ui/${U.img}.webp)`; lk.style.backgroundSize = `${U.w / cw * 100}% ${U.h / ch * 100}%`; lk.style.backgroundPosition = `${x0 / (U.w - cw) * 100}% ${y0 / (U.h - ch) * 100}%`;
    } else place(p, [r[2] - 250, r[1] + 22, r[2] - 26, r[1] + 70], el('div', 'banbadge' + (b >= ROUNDS ? ' done' : ''), b >= ROUNDS ? '정복 완료' : b ? `최고 ${i + 1}-${b}` : '도전 전'));
    hs(p, r, `${i + 1}스테이지 ${st.n}`, () => unlocked(i) ? roundModal(i) : toast(`${i}스테이지 ${STAGES[i - 1].n}를 ${UNLOCK}라운드까지 깨야 열려요.`));
  });
  if (chalOK()) { const b = place(p, [190, 1586, 750, 1658], el('button', 'chalbtn', '✦ 챌린저스 모드 ✦')); b.onclick = () => { SFX.unlock(); SFX.tone(880, .12, 'triangle', .04, 1320); chalSelect(); }; }
  show(s);
}

/* ---------- 챌린저스 모드 (8~12스테이지): 모든 드래곤 + 모든 스테이지 정복한 유저만 ---------- */
const chalOK = () => admin || (DRAGONS.every(d => owned(d.id)) && [0, 1, 2, 3, 4, 5].every(i => bestR(i) >= ROUNDS)); // 1~6스테이지 정복 (스테이지가 늘어나도 고정)
const chBest = S => admin ? chR(CHAL[S - 8]) : (me.chal || {})[S] || 0;
// 12스테이지는 8~11스테이지를 모두 정복해야 열려요
const chLock = i => i === 4 && !CHAL.slice(0, 4).every(c => chBest(c.s) >= chR(c));
function chalSelect() {
  const U = UI.chal, s = scr('picscr'), p = pic(U.img, U.w, U.h); s.append(p);
  hs(p, U.back, '뒤로', stageSelect);
  U.ban.forEach((r, i) => {
    const st = CHAL[i], b = chBest(st.s);
    if (!st.ready || chLock(i)) {
      const [x0, y0, x1, y1] = r, cw = x1 - x0, ch = y1 - y0, lk = place(p, r, el('div', 'locked ban', `<div class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg><span>${st.ready ? '8~11스테이지를 모두 깨면 열려요' : '준비 중이에요'}</span></div>`));
      lk.style.backgroundImage = `url(assets/ui/${U.img}.webp)`; lk.style.backgroundSize = `${U.w / cw * 100}% ${U.h / ch * 100}%`; lk.style.backgroundPosition = `${x0 / (U.w - cw) * 100}% ${y0 / (U.h - ch) * 100}%`;
    } else place(p, [r[2] - 250, r[1] + 22, r[2] - 26, r[1] + 70], el('div', 'banbadge chal' + (b >= chR(st) ? ' done' : ''), b >= chR(st) ? '정복 완료' : b ? `최고 ${st.s}-${b}` : '도전 전'));
    hs(p, r, `${st.s}스테이지 ${st.n}`, () => chLock(i) ? toast(`8~11스테이지를 모두 깨야 열려요. 남은 스테이지: ${CHAL.slice(0, 4).filter(c => chBest(c.s) < chR(c)).map(c => c.s).join(', ')}`) : st.ready ? chalModal(i) : toast(`${st.s}스테이지 ${st.n} · 준비 중이에요.`));
  });
  show(s);
}
function chalModal(i) {
  const st = CHAL[i], S = st.s, b = chBest(S), D = DRAGONS.find(d => d.name === st.only), fee = admin ? 0 : CH_FEE, use = {};
  const inner = el('div', 'roundm chalm', `<div class="rhead" role="img" aria-label="${S}스테이지 ${esc(st.n)}" style="background-image:url(assets/ui/cban${S}.webp)"></div>
    <p class="cdesc">${esc(st.d)}</p>
    <div class="conly"><img src="${portrait(D.id)}" alt=""><div><small>전용 드래곤</small><b>${esc(dname(D.id))}</b><span>이 스테이지는 이 드래곤으로만 도전할 수 있어요</span></div></div>
    <p class="rbest">이전 최고 기록 <b>${b ? `${S}-${b}` : '없음'}</b> <small>· ${chR(st)}라운드</small></p>
    <p class="cfee">도전 비용 <b>${fmt(CH_FEE)}P</b>${admin ? ' <small>(관리자 무료)</small>' : ''}<br><small>내 포인트 ${fmt(me.points)}P · 챌린저스 모드는 포인트 보상이 없어요${admin || me.hid ? '<br>대신 얻은 점수가 황금용의 창고에 쌓여요' : ''}</small></p>
    <p class="cnoitem">챌린저스 모드에서는 아이템을 쓸 수 없어요</p>
    <div class="rstart"><button class="btn ghost" data-a="no">취소</button><button class="btn big" data-a="go">도전 시작</button></div>`);
  const m = modal(inner, 'statwrap');
  m.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (e.target === m || (a && a.dataset.a === 'no')) return m.remove(); if (!a) return;
    if (!owned(D.id)) return toast(`${st.only}가 있어야 도전할 수 있어요.`);
    if (me.points < fee) return toast(`포인트가 부족해요. 도전 비용은 ${fmt(CH_FEE)}P예요.`);
    m.remove(); await save({ points: me.points - fee }); startStory(S, D.id, {}); // 아이템 사용 불가
  };
}
function roundModal(i) {
  const st = STAGES[i], b = bestR(i), S = i + 1;
  const inner = el('div', 'roundm', `<div class="rhead" role="img" aria-label="${S}스테이지 ${esc(st.n)}" style="background-image:url(assets/ui/ban${i}.webp)"></div>
    <p class="rbest">이전 최고 기록 <b>${b ? `${S}-${b}` : '없음'}</b></p>
    <div class="rstart"><button class="btn ghost" data-a="no">취소</button><button class="btn big" data-a="go">도전 시작</button></div>`);
  const m = modal(inner, 'statwrap');
  m.onclick = async e => {
    const a = e.target.closest('[data-a]'); if (e.target === m || (a && a.dataset.a === 'no')) return m.remove(); if (!a) return;
    m.remove(); dragonSelect('story', { stage: S });
  };
}
function welcome() {
  const inner = el('div', 'confirm welcome', `<h3>환영해요, ${esc(me.nick)}님!</h3><p>응애 드래곤 8마리를 모두 드렸어요.</p><div class="wgrid">${DRAGONS.filter(d => d.tier === 0).map(d => `<img src="${portrait(d.id)}" alt="${esc(d.name)}">`).join('')}</div><div class="rbtns"><button class="btn" data-a="ok">시작하기</button></div>`);
  const m = modal(inner); m.onclick = e => { if (e.target.dataset.a || e.target === m) m.remove(); };
}

/* ---------- 7스테이지(히든): 메인 화면의 별을 이으면 열려요 ---------- */
const skyOK = () => admin || [0, 1, 2, 3, 4, 5].every(i => bestR(i) >= ROUNDS); // 1~6스테이지를 모두 정복한 유저만 별이 보여요
const STARS = [[92, 456], [186, 690], [392, 806], [452, 574], [612, 494], [772, 606]], SREG = [24, 404, 918, 868]; // 메인 그림 위의 별 자리
function starMap(p) {
  const [x0, y0, x1, y1] = SREG, w = x1 - x0, h = y1 - y0, m = place(p, SREG, el('div', 'stars', `<svg viewBox="${x0} ${y0} ${w} ${h}" aria-hidden="true"><path class="sl2"/><path class="sl"/>${STARS.map(([x, y], i) => `<g class="st" style="--d:${(i * .47).toFixed(2)}s" transform="translate(${x} ${y})"><circle r="26" class="sg"/><path d="M0-19 3.2-3.2 19 0 3.2 3.2 0 19-3.2 3.2-19 0-3.2-3.2Z"/></g>`).join('')}</svg>`));
  const line = m.querySelector('.sl'), soft = m.querySelector('.sl2'), g = [...m.querySelectorAll('.st')]; let on = [], down = false, tm, done = false;
  const at = e => { const r = m.getBoundingClientRect(); return [x0 + (e.clientX - r.left) / r.width * w, y0 + (e.clientY - r.top) / r.height * h]; };
  const draw = q => { const d = on.map((i, k) => (k ? 'L' : 'M') + STARS[i].join(' ')).join('') + (q && on.length ? 'L' + q.map(v => v.toFixed(1)).join(' ') : ''); line.setAttribute('d', d || 'M0 0'); soft.setAttribute('d', d || 'M0 0'); g.forEach((e, i) => e.classList.toggle('on', on.includes(i))); };
  const reset = () => { on = []; draw(); };
  const hit = q => { const i = STARS.findIndex(([x, y], k) => !on.includes(k) && Math.hypot(x - q[0], y - q[1]) < 58); if (i < 0) return; on.push(i); SFX.unlock(); SFX.tone([523, 587, 659, 784, 880, 1046][on.length - 1], .5, 'sine', .06);
    if (on.length === STARS.length) { done = true; draw(); m.classList.add('done'); [1046, 1318, 1568].forEach((f, k) => setTimeout(() => SFX.tone(f, .8, 'sine', .05), 150 + k * 130)); const f = el('div', 'sflash'); f.style.left = '50%'; f.style.top = '38%'; p.append(f); setTimeout(() => { if (cur && cur.contains(m)) skyGate(); }, 1150); } };
  m.onpointerdown = e => { if (done) return; clearTimeout(tm); down = true; try { m.setPointerCapture(e.pointerId); } catch (x) {} const q = at(e); hit(q); if (!done) draw(q); };
  m.onpointermove = e => { if (done || !down) return; const q = at(e); hit(q); if (!done) draw(q); };
  m.onpointerup = m.onpointercancel = () => { if (done || !down) return; down = false; draw(); clearTimeout(tm); tm = setTimeout(reset, 3500); }; // 하나씩 눌러도 이어져요
  draw(); return m;
}
function skyGate() {
  if (!admin && me.hid) return vault();
  menu(); const inner = el('div', 'gate', `<canvas width="640" height="300" aria-hidden="true"></canvas><b class="htag">${esc(HIDDEN.tag)}</b><h3>${HIDDEN.n}</h3><p>별을 따라가면 하늘에 떠 있는 황금룡의 섬이 있어요.<br>황금룡을 이기면 <b>미믹 보물상자</b>가 나타나요. ${GOLD.sec}초 동안 공격한 만큼 포인트를 얻어요. <b>(최대 ${fmt(GOLD.max)}P)</b></p><p class="once"><b>${skyTier()} 이하 드래곤만 참여할 수 있어요 (초월 · 유일 불가)</b><br>${admin ? '관리자는 몇 번이든 들어갈 수 있어요.' : '딱 한 번만 참여할 수 있어요. 중간에 쓰러져도 기회가 사라져요.'}</p><div class="rbtns"><button class="btn ghost" data-a="${admin ? 'vault' : 'no'}">${admin ? '창고 보기' : '다음에'}</button><button class="btn big" data-a="go">하늘섬으로</button></div>`);
  const m = modal(inner, 'gatem'); gateArt(inner.querySelector('canvas'));
  m.onclick = e => { const a = e.target.dataset.a; if (e.target === m || a === 'no') return m.remove(); if (a === 'vault') return vault(); if (a === 'go') dragonSelect('sky', { stage: 7 }); };
}
// 보물상자 포인트: 3초마다 조금씩 저장해서, 도중에 끊겨도 모은 만큼은 남아요
async function goldSave(s, total) {
  const d = total - (s._gold || 0); s._gold = total; const patch = {}; if (d > 0) patch.points = me.points + d; if (!admin) patch.hid = { t: (me.hid && me.hid.t) || Date.now(), p: total }; if (Object.keys(patch).length) await save(patch);
}
async function skyEnd(s, r) {
  const got = r.gold !== undefined; if (got) await goldSave(s, r.gold); else if (!r.quit && !admin) await save({ hid: { t: Date.now(), p: 0 } });
  const back = '메인 화면의 별을 다시 이으면 <b class="gold">황금용의 창고</b>로 들어갈 수 있어요';
  resultPanel(s, { title: got ? '보물 획득!' : r.quit ? '하늘섬을 떠났어요' : '하늘섬에서 떨어졌어요', cls: got ? 'win' : 'lose',
    lines: got ? [`<span class="htag">${esc(HIDDEN.tag)}</span>`, `<b class="gold bigp">+0P</b>`, r.gold >= GOLD.max ? '<b class="gold late">최대 포인트 달성!</b>' : '', `<small class="late">내 포인트 ${fmt(me.points)}P</small>`, `<small>${back}</small>`].filter(Boolean) : r.quit ? ['<small>아직 기회가 남아 있어요. 별을 다시 이어 도전해 보세요.</small>'] : [`<small>${back}</small>`],
    buttons: got || !r.quit ? [['황금용의 창고로', vault, 'big'], ['시작 화면', menu, 'ghost']] : [['시작 화면', menu, 'big']] });
  if (got) { const b = s.querySelector('.bigp'), t0 = performance.now() + 500; let n = 0; const f = t => { if (!b.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / 2200)), q = 1 - (1 - k) ** 3; b.textContent = `+${fmt(k >= 1 ? r.gold : Math.floor(r.gold * q / 100) * 100)}P`; if (k > 0 && k < 1 && ++n % 5 === 0) SFX.tone(900 + k * 700, .05, 'sine', .03); if (k < 1) requestAnimationFrame(f); else for (const x of s.querySelectorAll('.late')) x.classList.add('on'); if (k >= 1) [784, 988, 1175, 1568].forEach((v, i) => setTimeout(() => SFX.tone(v, .5, 'triangle', .05), i * 90)); }; requestAnimationFrame(f); } // 얻은 포인트를 촤르륵 세어 보여줘요
}

/* ---------- 황금용의 창고: 챌린저스에서 얻은 점수가 창고 포인트로 쌓이고, 목표를 채우면 기프티콘을 신청해요 ---------- */
const VMAX = 5000000; // 한 번에 쌓을 수 있는 최대치 (데이터베이스 규칙과 같은 값)
async function stash(n) { // 저장에 실패하면 me.vp 에 남겨 두었다가 다음에 함께 넣어요
  const sum = Math.floor(n || 0) + (me.vp || 0); if (sum <= 0) return true; const a = Math.min(VMAX, sum);
  try { await B.vaultAdd(a, me.nick); } catch (e) { if (n) { apply(me, { vp: sum }); B.save({ vp: sum }).catch(() => {}); } return false; }
  if (me.vp || sum > a) await save({ vp: sum > a ? sum - a : null }); return true;
}
const gimg = u => /^data:image\//.test(u || '') ? esc(u) : '';
const POT = '<svg viewBox="0 0 48 48"><path d="M7 21c0-8 5-12 10-12h14c5 0 10 4 10 12Z" fill="#a8501f" stroke="#4a2208" stroke-width="2.5"/><rect x="7" y="21" width="34" height="18" rx="2" fill="#8a3d16" stroke="#4a2208" stroke-width="2.5"/><path d="M14 10v29M34 10v29M7 22h34" stroke="#f0b53a" stroke-width="3.4"/><rect x="20" y="18" width="8" height="10" rx="2" fill="#ffd86b" stroke="#4a2208" stroke-width="2"/></svg>';
async function vault() {
  const s = scr('vault'), cv = el('canvas'), head = el('header', 'chead'), body = el('div', 'vbody'), bal = el('div', 'vbal', '<small>창고 포인트</small><b>…</b>');
  const b = el('button', 'back', '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'); b.setAttribute('aria-label', '뒤로'); b.onclick = menu; head.append(b, el('h2', '', '황금용의 창고')); s.append(cv, head, bal, body); show(s);
  const V = new VaultScene(cv); s._game = V; s._cleanup = () => V.stop(); body.innerHTML = '<p class="vnote">창고 문을 여는 중…</p>';
  let v, gifts, cl; const load = async () => { if (me.vp) await stash(0); const q = await Promise.all([B.vaultGet(), B.gifts(), B.claims()]); v = Object.assign({ tot: 0, used: 0, n: 0 }, q[0]); v.fill = Object.assign({}, v.fill); gifts = q[1].sort((a, b) => a.p - b.p); cl = q[2]; };
  const once = () => Object.keys(cl).length > 0; // 기프티콘은 한 계정당 한 번만
  const free = () => Math.max(0, v.tot - (v.used || 0) - (once() ? 0 : gifts.reduce((n, g) => n + (v.fill[g.id] || 0), 0))); // 지워진 상품에 넣었던 포인트는 저절로 돌아와요
  const draw = () => {
    bal.querySelector('b').textContent = fmt(free()) + 'P'; V.k = Math.min(1, v.tot / 30000000); const f = free(), show = once() ? [] : gifts.filter(g => g.on), mine = Object.entries(cl).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    body.innerHTML = `<p class="vnote">챌린저스 모드에서 얻은 점수가 그대로 쌓여요 · 지금까지 ${fmt(v.tot)}P · 도전 ${fmt(v.n)}번</p><p class="vnote vonce">${once() ? '기프티콘 신청을 이미 사용했어요 (한 계정당 한 번)' : '기프티콘은 <b>한 계정당 한 번만</b> 신청할 수 있어요. 원하는 상품을 신중하게 골라 주세요!'}</p>` + mine.map(([id, c]) => `<div class="vcard2 got ${c.st === 'sent' ? 'sent' : ''}"><div class="vimg">${gimg((gifts.find(g => g.id === id) || {}).img) ? `<img src="${gimg(gifts.find(g => g.id === id).img)}" alt="">` : POT}</div><div class="vin"><b>${esc(c.n)}</b><small>${c.st === 'sent' ? '황금용의 선물이 도착했어요!' : '신청 완료! 관리자가 기프티콘을 준비하고 있어요'}</small></div>${c.st === 'sent' ? `<button class="btn sm gold" data-a="open" data-g="${esc(id)}">선물 열기</button>` : '<span class="vwait">준비 중</span>'}</div>`).join('')
      + show.map(g => { const x = Math.min(g.p, v.fill[g.id] || 0), full = x >= g.p, pc = Math.floor(x / g.p * 100), d = `data-g="${esc(g.id)}"`; return `<div class="vcard2 ${full ? 'full' : ''}"><div class="vimg">${gimg(g.img) ? `<img src="${gimg(g.img)}" alt="">` : POT}</div><div class="vin"><b>${esc(g.n)}</b><div class="vbar"><i style="width:${pc}%"></i><span>${pc}%</span></div><small>${fmt(x)} / ${fmt(g.p)}P</small></div><div class="vbtn">${full ? `<button class="btn sm ghost vback" data-a="back" ${d}>빼기</button><button class="btn big" data-a="claim" ${d}>기프티콘 신청하기</button>` : `<button class="btn sm ghost" data-a="back" ${d} ${x ? '' : 'disabled'}>빼기</button><button class="btn sm" data-a="half" ${d} ${f > 1 ? '' : 'disabled'}>절반 채우기</button><button class="btn sm gold" data-a="all" ${d} ${f ? '' : 'disabled'}>모두 채우기</button>`}</div></div>`; }).join('')
      + (show.length || mine.length ? '' : '<p class="vnote vempty">아직 준비된 선물이 없어요.<br>포인트는 계속 쌓이니 걱정하지 마세요!</p>');
  };
  let lock = false; body.onclick = async e => {
    const t = e.target.closest('[data-a]'); if (!t || lock) return; const a = t.dataset.a, id = t.dataset.g, g = gifts.find(q => q.id === id); lock = true;
    try {
      if (a === 'open') { busy(true); const img = await B.coupon(id); busy(false); if (!(me.cseen || {})[id]) await save({ ['cseen/' + id]: 1 }); return couponView(cl[id].n, img); }
      if (a === 'claim') { const ok = await ask(`<b>${esc(g.n)}</b><br>채운 ${fmt(g.p)}P를 쓰고 기프티콘을 신청할까요?<br><small class="warn1">한 계정당 딱 한 번만 신청할 수 있어요. 신청하면 다른 상품은 받을 수 없어요.</small>`, '신청하기'); if (!ok) return; busy(true); const c = { st: 'wait', p: g.p, n: g.n, nick: me.nick, t: Date.now() }, used = (v.used || 0) + g.p; await B.claim(id, c, used); cl[id] = c; v.used = used; delete v.fill[id]; V.pour(90); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => SFX.tone(f, .5, 'triangle', .05), i * 120)); toast('신청했어요! 기프티콘이 오면 여기에서 열 수 있어요.'); return draw(); }
      const x = v.fill[id] || 0, f = free(), nx = a === 'back' ? 0 : Math.min(g.p, x + (a === 'all' ? f : Math.ceil(f / 2))); if (nx === x) return; busy(true); await B.vaultSave({ ['fill/' + id]: nx || null }); v.fill[id] = nx; if (nx > x) { V.pour(50); SFX.pick(); } draw();
    } catch (x) { toast(x.message); } finally { lock = false; busy(false); }
  };
  try { await load(); if (cur === s) draw(); } catch (e) { body.innerHTML = `<p class="vnote vempty">${esc(e.message)}</p>`; }
}
function ask(html, yes) { return new Promise(res => { const m = modal(el('div', 'confirm', `<p>${html}</p><div class="rbtns"><button class="btn ghost" data-a="n">취소</button><button class="btn" data-a="y">${yes}</button></div>`)); m.onclick = e => { const a = e.target.dataset.a; if (e.target !== m && !a) return; m.remove(); res(a === 'y'); }; }); }
function couponView(name, img) {
  const u = gimg(img), m = modal(el('div', 'coupon', `<h3>${esc(name)}</h3>${u ? `<img src="${u}" alt="${esc(name)} 기프티콘">` : '<p>이미지를 불러오지 못했어요. 관리자에게 알려 주세요.</p>'}<div class="rbtns">${u ? `<a class="btn" href="${u}" download="${esc(name)}.${/^data:image\/png/.test(img) ? 'png' : 'jpg'}">이미지 저장</a>` : ''}<button class="btn ghost" data-a="x">닫기</button></div>`));
  m.onclick = e => { if (e.target === m || e.target.dataset.a) m.remove(); };
}

/* ---------- 관리자: 황금용의 창고 (상품 · 신청 · 포인트) ---------- */
// 올린 사진을 알맞은 크기로 줄여요 (무료 데이터베이스에 글자로 저장)
async function shrink(file, max, limit) {
  if (!file || !/^image\//.test(file.type)) throw new Error('이미지 파일을 골라 주세요.');
  const url = URL.createObjectURL(file), im = new Image(); im.src = url; try { await im.decode(); } catch (e) { throw new Error('이 이미지는 열 수 없어요. JPG나 PNG로 올려 주세요.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  for (let k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), q = .9; ; q -= .1) { const c = el('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', q); if (d.length < limit || q < .55) return d; if (q < .7) k *= .85; }
}
const pick = () => new Promise(res => { const i = el('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0] || null); i.style.display = 'none'; box.append(i); i.click(); setTimeout(() => i.remove(), 120000); });
const day = t => t ? new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '-';
async function giftAdmin(tab = 0) {
  const { s, body, head } = custom('관리자 · 황금용의 창고', adminPage); head.querySelector('.pts').remove(); const tabs = el('div', 'gtabs'), pane = el('div', 'gpane', '<p class="muted">불러오는 중…</p>'); body.append(tabs, pane); show(s);
  let gifts = [], cl = {}, vs = {}, users = [], ed = null; const load = async () => { [gifts, cl, vs, users] = await Promise.all([B.gifts(), B.allClaims(), B.vaults(), B.listUsers()]); };
  const nickOf = u => { const q = users.find(x => x.uid === u); return q ? q.nick : '(탈퇴한 유저)'; }, rows = () => Object.entries(cl).flatMap(([u, m]) => Object.entries(m).map(([g, c]) => ({ u, g, ...c }))).sort((a, b) => (a.st === 'sent') - (b.st === 'sent') || (b.t || 0) - (a.t || 0));
  const over = u => Object.values(cl[u] || {}).reduce((n, c) => n + (c.p || 0), 0) > ((vs[u] || {}).tot || 0); // 신청한 포인트가 모은 포인트보다 많으면 이상한 기록
  const draw = () => {
    const w = rows().filter(r => r.st !== 'sent').length; tabs.innerHTML = ['상품', `신청${w ? ` <i>${w}</i>` : ''}`, '유저 포인트'].map((t, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${t}</button>`).join('');
    if (tab === 0) {
      const g = ed || { n: '', p: 10000000, on: true, img: '' };
      pane.innerHTML = `<div class="nedit gform"><b>${g.id ? '상품 고치기' : '새 상품 올리기'}</b><button class="gdrop" data-a="img">${gimg(g.img) ? `<img src="${gimg(g.img)}" alt="상품 이미지">` : '<span>＋ 상품 이미지 고르기<small>유저에게 보이는 사진이에요. 바코드가 있는 기프티콘은 신청 탭에서 보내 주세요.</small></span>'}</button><label>상품 이름<input class="tinp" data-k="n" maxlength="24" placeholder="예: 아메리카노 기프티콘" value="${esc(g.n)}"></label><label>채워야 할 포인트<input class="tinp" data-k="p" type="number" min="1" step="100000" value="${g.p}"></label><p class="muted">챌린저스 스테이지를 한 번 다 깨면 약 100만~200만 포인트가 쌓여요.</p><div class="nrow"><label><input type="checkbox" data-k="on" ${g.on ? 'checked' : ''}> 창고에 보이기</label><span>${g.id ? '<button class="btn sm ghost" data-a="new">취소</button>' : ''}<button class="btn sm" data-a="save">${g.id ? '고친 내용 저장' : '상품 올리기'}</button></span></div></div>
        ${gifts.length ? gifts.map(x => `<div class="room"><div class="vimg">${gimg(x.img) ? `<img src="${gimg(x.img)}" alt="">` : POT}</div><div><b>${esc(x.n)}</b><small>${fmt(x.p)}P · ${x.on ? '보이는 중' : '숨김'} · 신청 ${rows().filter(r => r.g === x.id).length}건</small></div><button class="btn sm ghost" data-a="edit" data-g="${esc(x.id)}">고치기</button><button class="btn sm ghost" data-a="del" data-g="${esc(x.id)}">삭제</button></div>`).join('') : '<p class="muted">아직 올린 상품이 없어요.</p>'}`;
    } else if (tab === 1) { const l = rows(); pane.innerHTML = `<p class="muted">유저가 포인트를 다 채우고 신청하면 여기에 나와요. 기프티콘 이미지를 올리면 그 유저의 창고에서만 열려요. 한 계정당 한 번만 신청할 수 있어요.</p>` + (l.length ? l.map(r => `<div class="room claim ${r.st === 'sent' ? 'done' : ''}"><div><b>${esc(nickOf(r.u))} <em>${esc(r.n)}</em></b><small>신청 ${day(r.t)} · ${fmt(r.p)}P${r.st === 'sent' ? ` · 보냄 ${day(r.s)}` : ''}</small><small>누적 ${fmt((vs[r.u] || {}).tot)}P · 도전 ${fmt((vs[r.u] || {}).n)}번</small>${over(r.u) ? '<small class="bad">신청 포인트가 모은 포인트보다 많아요. 확인해 주세요.</small>' : ''}</div><div class="cbtn">${r.st === 'sent' ? `<button class="btn sm ghost" data-a="see" data-u="${esc(r.u)}" data-g="${esc(r.g)}">보기</button><button class="btn sm ghost" data-a="send" data-u="${esc(r.u)}" data-g="${esc(r.g)}">다시 보내기</button>` : `<button class="btn sm gold" data-a="send" data-u="${esc(r.u)}" data-g="${esc(r.g)}">기프티콘 올리기</button>`}</div></div>`).join('') : '<p class="muted">아직 신청이 없어요.</p>'); }
    else { const l = Object.entries(vs).map(([u, x]) => ({ u, ...x })).sort((a, b) => (b.tot || 0) - (a.tot || 0)); pane.innerHTML = '<p class="muted">줄을 누르면 포인트를 고칠 수 있어요. 도전 횟수에 비해 포인트가 너무 많으면 의심해 보세요.</p>' + (l.length ? `<div class="ulist"><table><thead><tr><th>닉네임</th><th>모은 포인트</th><th>쓴 포인트</th><th>도전</th><th>1번 평균</th></tr></thead><tbody>${l.map(x => `<tr data-u="${esc(x.u)}"><td>${esc(nickOf(x.u))}</td><td class="n">${fmt(x.tot)}</td><td class="n">${fmt(x.used)}</td><td class="n">${fmt(x.n)}</td><td class="n">${fmt((x.tot || 0) / Math.max(1, x.n || 1))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">아직 쌓인 포인트가 없어요.</p>'); }
  };
  tabs.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = +b.dataset.t; ed = null; draw(); } };
  const form = () => { const v = k => pane.querySelector(`[data-k=${k}]`); return { ...(ed || { img: '' }), n: v('n').value.trim(), p: Math.floor(+v('p').value || 0), on: v('on').checked }; };
  pane.onclick = async e => {
    const t = e.target.closest('[data-a]'), tr = e.target.closest('tr[data-u]');
    try {
      if (tr) { const u = tr.dataset.u, x = vs[u], m = modal(el('div', 'confirm rename', `<h3>${esc(nickOf(u))}</h3><p class="muted">모은 포인트 (전체)</p><input class="tinp" type="number" min="0" value="${x.tot || 0}"><div class="rbtns"><button class="btn ghost" data-a="n">취소</button><button class="btn" data-a="y">저장</button></div>`)); m.onclick = async ev => { const a = ev.target.dataset.a; if (ev.target === m || a === 'n') return m.remove(); if (a !== 'y') return; try { await B.vaultSave({ tot: Math.max(0, Math.floor(+m.querySelector('input').value || 0)) }, u); m.remove(); await load(); draw(); toast('저장했어요.'); } catch (q) { toast(q.message); } }; return; }
      if (!t) return; const a = t.dataset.a, id = t.dataset.g, u = t.dataset.u;
      if (a === 'img') { const f = await pick(); if (!f) return; const keep = form(); busy(true); ed = { ...keep, img: await shrink(f, 480, 160000) }; draw(); }
      else if (a === 'new') { ed = null; draw(); } else if (a === 'edit') { ed = { ...gifts.find(g => g.id === id) }; draw(); body.scrollTop = 0; }
      else if (a === 'save') { const g = form(); if (!g.n) return toast('상품 이름을 적어 주세요.'); if (g.p < 1) return toast('채워야 할 포인트를 적어 주세요.'); busy(true); const gid = g.id; delete g.id; await B.setGift(gid || null, { n: g.n, p: g.p, on: g.on, img: g.img || '', t: g.t || Date.now() }); ed = null; await load(); draw(); toast(gid ? '저장했어요.' : '상품을 올렸어요.'); }
      else if (a === 'del') { const g = gifts.find(x => x.id === id); if (!await ask(`<b>${esc(g.n)}</b> 상품을 지울까요?<br><small>유저가 채워 둔 포인트는 저절로 돌아가요.</small>`, '삭제')) return; busy(true); await B.setGift(id, null); await load(); draw(); }
      else if (a === 'see') { busy(true); const img = await B.coupon(id, u); busy(false); couponView(cl[u][id].n, img); }
      else if (a === 'send') { const f = await pick(); if (!f) return; busy(true); const img = await shrink(f, 1400, 900000); busy(false); if (!await ask(`<img class="sendp" src="${img}" alt=""><b>${esc(nickOf(u))}</b>님에게 이 기프티콘을 보낼까요?`, '보내기')) return; busy(true); await B.sendCoupon(u, id, img); await load(); draw(); toast(`${nickOf(u)}님에게 보냈어요.`); }
    } catch (x) { toast(x.message); } finally { busy(false); }
  };
  try { await load(); draw(); } catch (e) { pane.innerHTML = `<p class="muted">${esc(e.message)}<br>새 데이터베이스 규칙(database.rules.json)을 Firebase에 붙여넣었는지 확인해 주세요.</p>`; }
}

/* ---------- 드래곤 고르기 ---------- */
function dragonSelect(mode, stage) {
  const sky = mode === 'sky', play = mode === 'story' || sky, { s, body } = custom(sky ? HIDDEN.tag : play ? `${stage.stage}스테이지 ${STAGES[stage.stage - 1].n} · 드래곤 고르기` : '대전 드래곤 고르기', sky ? menu : play ? stageSelect : lobby);
  const list = ownedList().filter(d => !sky || d.tier <= HIDDEN.tier); let sel = list.some(d => d.id === me.sel) ? me.sel : sky ? list[list.length - 1].id : list[0].id; const use = {};
  const grid = el('div', 'dgrid'), info = el('div', 'dinfo'), items = el('div', 'iuse'), go = el('button', 'btn big', play ? '출격!' : '이 드래곤으로 대전');
  if (sky) body.append(el('p', 'htier', `${skyTier()} 이하 드래곤만 참여할 수 있어요`));
  grid.innerHTML = list.map(d => `<button class="dcard" data-i="${d.id}" style="--tc:${TIERS[d.tier].c}"><img src="${portrait(d.id)}" alt="" loading="lazy"><span>${esc(dname(d.id))}</span>${tierTag(d.tier)}</button>`).join('');
  const draw = () => {
    for (const b of grid.children) b.classList.toggle('on', +b.dataset.i === sel);
    const d = DRAGONS[sel], st = dragonStats(d);
    const need = mode === 'story' ? recTier(stage.stage, 15) : 0;
    info.innerHTML = (mode === 'story' && d.tier < need ? `<p class="warn">${stage.stage}-15까지 가려면 ${TIERS[need].n} 등급 이상을 추천해요.</p>` : '') + `<h3>${esc(dname(d.id))} ${tierTag(d.tier)}</h3><p>공격 <em>${esc(d.an)}</em> · 필살기 <em>${esc(d.sn)}</em></p><p class="nums">공격력 ${fmt(st.atk)} · 공격 속도 ${st.rate}/초 · 이동 ${d.spd} · 체력 ${d.hp}</p>`;
  };
  grid.onclick = e => { const b = e.target.closest('.dcard'); if (b) { sel = +b.dataset.i; draw(); } };
  if (play && (me.items.charge || 0) > 0) { items.innerHTML = `<label class="ichk"><input type="checkbox" data-k="charge"><img src="assets/ui/item_cookie.webp" alt="">필살기 쿠키 사용 <small>시작하자마자 필살기 100% · 보유 ${me.items.charge}개</small></label>`; items.onchange = e => { use.charge = e.target.checked; }; }
  go.onclick = async () => {
    if (!sky) await save({ sel });
    if (play) { if (use.charge) await save({ 'items/charge': Math.max(0, (me.items.charge || 0) - 1) }); startStory(stage.stage, sel, use.charge ? { charge: 1 } : {}); }
    else lobby();
  };
  draw(); body.append(grid, info, items, go); show(s);
}

/* ---------- 게임 화면 공통 ---------- */
function gameScreen() {
  const s = scr('game'), cv = el('canvas'); s.append(cv);
  const ci = el('div', 'cutin', '<img alt=""><div><small></small><b></b></div>'); s.append(ci);
  let ct; const cutin = (D, o) => { const nm = o === 'opp' ? (s._oppDName || D.name) : dname(D.id); ci.className = 'cutin on ' + (o === 'opp' ? 'opp' : ''); ci.querySelector('img').src = portrait(D.id); ci.querySelector('small').textContent = nm; ci.querySelector('b').textContent = D.sn; ci.style.setProperty('--tc', D.c1); clearTimeout(ct); ct = setTimeout(() => ci.classList.remove('on'), 1300); };
  return { s, cv, cutin };
}
function resultPanel(s, { title, cls, lines, buttons }) {
  const r = el('div', 'result ' + (cls || ''), `<h2>${title}</h2>${lines.map(l => `<p>${l}</p>`).join('')}<div class="rbtns"></div>`);
  for (const [t, f, c] of buttons) { const b = el('button', 'btn ' + (c || ''), t); b.onclick = f; r.querySelector('.rbtns').append(b); }
  s.append(r); setTimeout(() => r.classList.add('on'), 30);
}

/* ---------- 스토리 플레이 ---------- */
async function startStory(stage, id, used) {
  const start = 1;
  const { s, cv, cutin } = gameScreen();
  const pb = el('button', 'gbtn pause', '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>'); pb.setAttribute('aria-label', '일시정지');
  const sb = el('button', 'gbtn spx', '필살기<small>X</small>');
  if (stage === 12) setTimeout(preCuts, 8000); // 엔딩 그림을 미리 받아 둬요
  s.append(pb, sb); show(s); busy(true); await loadImg(id); if (stage === 7) await skyLoad(); busy(false); if (cur !== s) return; SFX.unlock();
  const g = new Story(cv, { dragon: id, stage, start, items: used, cutin, dname: dname(id),
    onHud: h => sb.classList.toggle('rdy', h.ready),
    onPause: () => pause(true),
    onChoice: (cards, pick, title) => {
      const m = el('div', 'result on choice', `<h2>${esc(title || '버프를 하나 고르세요')}</h2><div class="cards">${cards.map(c => `<button class="bcard" data-k="${c.k}" style="--bc:${c.c}"><i>${esc(c.ic)}</i><b>${esc(c.n)}</b><small>${esc(c.d)}</small>${c.k === 'heal' ? '' : `<em>Lv.${c.lv} → ${c.lv + 1}</em>`}</button>`).join('')}</div>`);
      m.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; m.remove(); pick(b.dataset.k); }; s.append(m);
    },
    onDeath: () => deathCountdown(s, g),
    onTreasure: () => goldSave(s, 0), onGold: n => goldSave(s, n),
    onEnd: r => storyEnd(s, stage, start, id, r, used) });
  s._game = g; if (location.hash === '#dbg') window.__df = g; s._cleanup = () => g.stop(); g.start();
  sb.onclick = () => g.special();
  const pause = on => {
    if (g.state === 'end' || g.state === 'dead' || g.choosing) return; g.paused = on; let m = s.querySelector('.pausem'); if (m) m.remove(); if (!on) return;
    m = el('div', 'result on pausem', `<h2>일시정지</h2><p>${stage === 7 ? esc(HIDDEN.tag) + ' · ' : ''}${stage}-${Math.max(1, g.round)} 라운드</p><div class="rbtns"></div>`);
    const add = (t, f, c) => { const b = el('button', 'btn ' + (c || ''), t); b.onclick = f; m.querySelector('.rbtns').append(b); };
    add('계속하기', () => pause(false), 'big'); add(SFX.on ? '소리 끄기' : '소리 켜기', e => { SFX.on = !SFX.on; try { localStorage.setItem('df-mute', SFX.on ? '0' : '1'); } catch (x) {} e.target.textContent = SFX.on ? '소리 끄기' : '소리 켜기'; });
    add(stage === 7 ? (s._gold !== undefined ? '여기까지만 받고 나가기' : '나가기') : '포기하고 기록 저장', () => { m.remove(); g.state = 'end'; g.paused = false; storyEnd(s, stage, start, id, { cleared: g.cleared, score: g.score, done: false, quit: true, gold: s._gold !== undefined ? g.gold : undefined }, used); }, 'ghost'); s.append(m);
  };
  pb.onclick = () => pause(true);
  const vis = () => { if (document.hidden) pause(true); }; document.addEventListener('visibilitychange', vis);
  const old = s._cleanup; s._cleanup = () => { old(); document.removeEventListener('visibilitychange', vis); };
}
// 쓰러지면 10초 안에 부활의 영약을 쓸 수 있어요
function deathCountdown(s, g) {
  if (g.ch) return g.finish(); // 챌린저스: 부활의 영약 사용 불가
  const have = me.items.revive || 0, can = have > 0 && !g._revived;
  const msg = g._revived ? '부활의 영약은 한 판에 한 번만 쓸 수 있어요.' : have ? '부활의 영약을 쓰면 체력 절반으로 이어서 할 수 있어요.' : '부활의 영약이 없어요. 상점 아이템에서 살 수 있어요.';
  const m = el('div', 'result on death', `<h2>쓰러졌어요!</h2><div class="cd">10</div><p>${msg}</p><div class="rbtns"><button class="btn big" data-a="rev" ${can ? '' : 'disabled'}><img src="assets/ui/item_revive.webp" alt="">부활의 영약 사용<small>보유 ${have}개</small></button><button class="btn ghost" data-a="end">끝내기</button></div>`);
  s.append(m); let n = 10, done = false;
  const end = () => { if (done) return; done = true; clearInterval(iv); m.remove(); g.finish(); };
  const iv = setInterval(() => { n--; m.querySelector('.cd').textContent = n; SFX.tone(440, .08, 'square', .03); if (n <= 0) end(); }, 1000);
  m.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b || done) return;
    if (b.dataset.a === 'end') return end();
    if (b.dataset.a === 'rev' && (me.items.revive || 0) > 0 && !g._revived) { done = true; g._revived = true; clearInterval(iv); m.remove(); await save({ 'items/revive': me.items.revive - 1 }); g.revive(); } };
}
// 마지막 스테이지를 깨면 나오는 엔딩
const FTITLE = '은하의 수호자', isFinal = e => (e.g || 0) >= gChal(12, chR(CHAL[4]));
// 엔딩 크레딧: 6초 동안 어두워진 뒤 그림을 한 컷씩 3초 보여주고, 바깥쪽부터 2초에 걸쳐 어두워지며 다음 컷으로 넘어가요.
// 마지막 컷은 어두워지며 맺음말, 이어서 감사 인사로 끝나요 (화면을 누르면 다음 컷, 건너뛰기는 바로 끝으로)
const CUTS = [1, 2, 3, 4].map(i => `assets/ui/end${i}.webp`), CUT = { dim: 6000, open: 700, show: 3000, close: 1700, black: 300, last: 3000, story: 2600, swap: 800, thanks: 2600 };
const preCuts = () => CUTS.map(u => { const i = new Image(); i.src = u; return i; });
async function credits(s) {
  const b = el('div', 'credits', `<div class="cbase"></div><div class="cshade"></div><p class="cthx cend">종말룡이 스러지고,<br>모든 별빛이 제자리로 돌아왔어요.</p><p class="cthx cbye">플레이 해주셔서 감사합니다.</p><button class="cskip">건너뛰기</button>`), base = b.querySelector('.cbase'), shade = b.querySelector('.cshade'), fin = b.querySelector('.cend'), thx = b.querySelector('.cbye'); let next = null, skip = false;
  // ms 동안 f(0~1)를 불러요. 누르면 끝으로 건너뛰어요
  const run = (ms, f = () => { }, tap = false) => new Promise(res => { if (skip) { f(1); return res(); } const t0 = performance.now(); let on = true; const end = () => { if (!on) return; on = false; clearTimeout(tm); next = null; f(1); res(); }, tm = setTimeout(end, ms), step = t => { if (!on) return; f(Math.min(1, Math.max(0, (t - t0) / ms))); requestAnimationFrame(step); }; next = force => { if (tap || force) end(); }; requestAnimationFrame(step); });
  // 가장자리에서 가운데로 좁혀 오는 어둠: 0 = 다 보임, 1 = 완전히 까맘
  const iris = k => { const a = 100 - k * 150; shade.style.background = k >= 1 ? '#000' : k <= 0 ? 'none' : `radial-gradient(ellipse farthest-corner at 50% 50%, #0000 ${a.toFixed(2)}%, #000 ${(a + 50).toFixed(2)}%)`; }, soft = k => k * k * (3 - 2 * k);
  b.onclick = () => next && next(false); b.querySelector('.cskip').onclick = ev => { ev.stopPropagation(); skip = true; if (next) next(true); };
  s.append(b); const im = preCuts(); SFX.tone(196, 5.5, 'sine', .03, 98); await run(CUT.dim, k => { base.style.opacity = soft(k); });
  const chord = [[392, 494, 587], [440, 523, 659], [349, 440, 523], [330, 392, 494]]; iris(1);
  for (let i = 0; i < CUTS.length && !skip; i++) {
    const img = im[i]; await Promise.race([img.decode().catch(() => { }), run(6000)]); if (skip) break; if (!img.naturalWidth) continue; // 그림을 못 불러오면 건너뛰어요
    const last = i === CUTS.length - 1; img.className = 'cut k' + i; img.alt = ''; b.insertBefore(img, shade); chord[i].forEach((f, j) => setTimeout(() => b.isConnected && !skip && SFX.tone(f, 2.4, 'sine', .035), j * 300));
    await run(CUT.open, k => iris(1 - soft(k))); await run(CUT.show - CUT.open, undefined, true);
    if (last) { b.classList.add('dark'); await run(CUT.last, k => { iris(soft(k)); fin.style.opacity = Math.max(0, (k - .35) / .65); }); await run(CUT.story, undefined, true); await run(CUT.swap, k => { fin.style.opacity = 1 - k; }); await run(CUT.swap, k => { thx.style.opacity = k; }); await run(CUT.thanks, undefined, true); } else { await run(CUT.close, k => iris(soft(k))); img.remove(); await run(CUT.black); }
  }
  b.classList.add('bye'); setTimeout(() => b.remove(), 1500);
}
function ending(s, r, old, vis) {
  const first = old < chR(CHAL[4]) && !admin;
  const m = el('div', 'result win ending', `<p class="e0">DRAGONFLY · FINAL SEASON</p><h2>은하의 종착점</h2>
    <div class="etitle"><small>${first ? '새로운 칭호를 얻었어요' : '나의 칭호'}</small><b>${FTITLE}</b></div>
    <p class="e2"><i class="ftitle">${FTITLE}</i> ${esc(me.nick)} · 점수 ${fmt(r.score)}${vis ? `<br><small>황금용의 창고 +${fmt(r.score)}P</small>` : ''}</p><div class="rbtns"></div>`);
  for (const [t, f, c] of [['명예의 전당 보기', () => hof(0), 'big'], ['챌린저스 선택', chalSelect, 'ghost']]) { const b = el('button', 'btn ' + (c || ''), t); b.onclick = f; m.querySelector('.rbtns').append(b); }
  s.append(m); setTimeout(() => m.classList.add('on'), 30); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => SFX.tone(f, .9, 'sine', .05), i * 190));
}
async function storyEnd(s, stage, start, id, r, used) {
  if (s._ended) return; s._ended = true;
  if (stage === 7) return skyEnd(s, r);
  if (stage >= 8) { // 챌린저스: 기록만 남고 포인트는 없어요. 대신 점수가 황금용의 창고에 쌓여요
    const kept = stash(r.score), vis = admin || me.hid;
    const old = (me.chal || {})[stage] || 0, i = stage - 8;
    if (r.cleared > old) { await save({ ['chal/' + stage]: r.cleared }); await syncLead(true); }
    if (r.done && stage === 12) { await credits(s); await kept; return ending(s, r, old, vis); }
    resultPanel(s, { title: r.done ? '챌린저스 정복!' : r.quit ? '도전 종료' : '게임 종료', cls: r.done ? 'win' : 'lose',
      lines: [`<span class="rl">이번 기록</span> <b>${r.cleared >= 1 ? `${stage}-${r.cleared}` : '1라운드 실패'}</b> <small>점수 ${fmt(r.score)}</small>`,
        `<span class="rl">최고 기록</span> <b>${Math.max(old, r.cleared) ? `${stage}-${Math.max(old, r.cleared)}` : '-'}</b>${r.cleared > old ? ' <small class="gold">갱신!</small>' : ''}`,
        vis && await kept ? `<span class="rl">황금용의 창고</span> <b class="gold">+${fmt(r.score)}P</b>` : `<small>챌린저스 모드는 포인트 보상이 없어요</small>`],
      buttons: [['다시 도전', () => { chalSelect(); chalModal(i); }, 'big'], ['챌린저스 선택', chalSelect, 'ghost']] });
    return;
  }
  const old = (me.story.p || {})[stage] || 0, done = Math.max(0, r.cleared - (start - 1)), rec = Math.max(0, r.cleared - old);
  let pts = Math.floor(r.score / 10) + done * (20 + stage * 15) + rec * 60 * stage + (r.done ? 1500 * stage : 0);
  const bonus = PTS_MUL[stage - 1] || 1; pts = Math.floor(pts * bonus);
  if (used && used.clover) pts *= 2;
  const patch = { points: me.points + pts, 'story/best': Math.max(me.story.best || 0, r.score) };
  if (r.cleared > old) patch['story/p/' + stage] = r.cleared;
  await save(patch);
  await syncLead(true);
  const opened = stage < 6 && old < UNLOCK && r.cleared >= UNLOCK;
  const btns = [];
  if (opened || (r.done && stage < 6)) btns.push([`${stage + 1}스테이지로`, () => roundModalAfter(stage), 'big']);
  btns.push(['다시 도전', () => { stageSelect(); roundModal(stage - 1); }], ['스테이지 선택', stageSelect, 'ghost']);
  resultPanel(s, { title: r.done ? '스테이지 정복!' : r.quit ? '도전 종료' : '게임 종료', cls: r.done ? 'win' : 'lose',
    lines: [`<span class="rl">이번 기록</span> <b>${r.cleared >= 1 ? `${stage}-${r.cleared}` : '1라운드 실패'}</b> <small>점수 ${fmt(r.score)}</small>`,
      `<span class="rl">최고 기록</span> <b>${Math.max(old, r.cleared) ? `${stage}-${Math.max(old, r.cleared)}` : '-'}</b>${rec ? ' <small class="gold">갱신!</small>' : ''}`,
      `<span class="rl">획득 포인트</span> <b class="gold">+${fmt(pts)}P</b>${bonus > 1 ? ` <small>보너스 ×${bonus}</small>` : ''}`,
      opened ? `<b class="gold">${stage + 1}스테이지 ${esc(STAGES[stage].n)}가 열렸어요!</b>` : (stage < 6 && old < UNLOCK && !opened ? `<small>${stage}-${UNLOCK}까지 깨면 다음 스테이지가 열려요</small>` : '')].filter(Boolean), buttons: btns });
}
function roundModalAfter(stage) { stageSelect(); roundModal(stage); }

/* ---------- 대전: 로비 ---------- */
function lobby() {
  const { s, body } = custom('대전 모드', menu);
  if (!owned(me.sel)) me.sel = ownedList()[0].id;
  const d = DRAGONS[me.sel];
  const mine = el('div', 'mycard', `<img src="${portrait(d.id)}" alt=""><div><b>${esc(dname(d.id))}</b> ${tierTag(d.tier)}<p>대전 점수 <em>${fmt(me.pvp.r)}</em> · ${me.pvp.w}승 ${me.pvp.l}패</p></div>`);
  const chg = el('button', 'btn sm', '드래곤 변경'); chg.onclick = () => dragonSelect('pvp'); mine.append(chg);
  const mk = el('div', 'mkroom'), nm = el('input', 'tinp'); nm.placeholder = '방 이름'; nm.value = `${me.nick}의 방`; nm.maxLength = 20;
  const cb = el('button', 'btn', '방 만들기'); mk.append(nm, cb);
  const ai = el('button', 'btn ghost wide', 'AI 연습 대전 (점수 변동 없음)');
  const help = el('p', 'muted', '조작: 방향키로 이동 · <b>A</b> 일반 공격 · <b>X</b> 필살기. 휴대폰은 화면 버튼을 써요. 일반 공격은 탄창을 다 쓰면 장전 시간이 필요해요.');
  const list = el('div', 'rooms', '<p class="muted">방 목록을 불러오는 중…</p>');
  body.append(mine, mk, ai, el('h3', 'sub', '열린 방'), list, help);
  if (!B.online) list.innerHTML = '<p class="muted">지금은 로컬 체험 모드라 온라인 방을 만들 수 없어요. Firebase를 연결하면 다른 유저와 대전할 수 있어요.</p>';
  const meInfo = () => ({ u: B.uid, n: me.nick, d: me.sel, dn: dname(me.sel) });
  cb.onclick = async () => { try { busy(true); const room = { name: nm.value.trim() || `${me.nick}의 방`, host: meInfo() }; const rid = await B.createRoom(room.name, room.host); roomWait(rid, true); } catch (e) { toast(e.message); } finally { busy(false); } };
  ai.onclick = () => startVersus(null, null, false);
  const un = B.watchRooms(rs => {
    if (!B.online) return;
    list.innerHTML = rs.length ? rs.map(r => { const hd = DRAGONS[r.host.d] || DRAGONS[0]; return `<div class="room"><img src="${portrait(hd.id)}" alt=""><div><b>${esc(r.name)}</b><small>${esc(r.host.n)} · ${esc(r.host.dn || hd.name)} ${tierTag(hd.tier)}</small></div><button class="btn sm" data-r="${esc(r.id)}" ${r.host.u === B.uid ? 'disabled' : ''}>입장</button></div>`; }).join('') : '<p class="muted">열린 방이 없어요. 방을 만들고 친구를 기다려 보세요.</p>';
  });
  list.onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) return; try { busy(true); const room = await B.joinRoom(b.dataset.r, meInfo()); startVersus(b.dataset.r, room, false); } catch (x) { toast(x.message); } finally { busy(false); } };
  s._cleanup = () => un && un();
  show(s);
}
function roomWait(rid, isHost) {
  const { s, body } = custom('대전 대기실', async () => { await B.leaveRoom(rid, true, false); lobby(); });
  const d = DRAGONS[me.sel];
  body.append(el('div', 'vs', `<div class="vcard"><img src="${portrait(d.id)}" alt=""><b>${esc(me.nick)}</b><small>${esc(dname(d.id))}</small></div><span class="vsx">VS</span><div class="vcard wait"><div class="q">?</div><b>상대를 기다리는 중…</b><small>다른 유저가 로비에서 이 방에 들어오면 바로 시작해요</small></div>`));
  let started = false;
  const un = B.watchRoom(rid, room => {
    if (!room) { if (!started) { toast('방이 사라졌어요.'); lobby(); } return; }
    if (room.st === 'play' && room.guest && !started) { started = true; startVersus(rid, room, true); }
  });
  s._cleanup = () => { un && un(); if (!started) B.leaveRoom(rid, true, false); };
  show(s);
}

/* ---------- 대전 플레이 ---------- */
async function startVersus(rid, room, isHost) {
  const bot = !rid, opp = bot ? null : (isHost ? room.guest : room.host);
  let od = opp ? opp.d : pickBot(); const oppNick = opp ? opp.n : 'AI 연습 상대';
  const { s, cv, cutin } = gameScreen(); s._oppDName = opp && opp.dn;
  // 휴대폰 조작: 왼쪽 이동 스틱, 오른쪽 A(일반 공격)·X(필살기)
  const pad = el('div', 'pad'), knob = el('div', 'knob', '<i></i>'); pad.append(knob);
  const ab = el('button', 'gbtn abtn', 'A<small>일반 공격</small>'), xb = el('button', 'gbtn xbtn', 'X<small>필살기</small>');
  const ex = el('button', 'gbtn exit', '나가기');
  s.append(pad, ab, xb, ex); show(s); busy(true); await Promise.all([loadImg(me.sel), loadImg(od)]); busy(false); SFX.unlock();
  let ended = false, roomVal = room, unS = null, unR = null;
  const net = bot ? { local: true, send() {} } : { local: false, send: st => B.sendState(rid, st) };
  const g = new Versus(cv, { dragon: me.sel, oppDragon: od, oppNick, myNick: me.nick, net, cutin,
    onHud: h => { xb.classList.toggle('rdy', h.g >= 100); ab.classList.toggle('empty', h.rl > 0); },
    onEnd: r => finish(r) });
  s._game = g; g.start();
  // 스틱
  let pid = null, ox = 0, oy = 0;
  pad.onpointerdown = e => { pid = e.pointerId; const r = pad.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; knob.style.left = (e.clientX - r.left) + 'px'; knob.style.top = (e.clientY - r.top) + 'px'; knob.classList.add('on'); try { pad.setPointerCapture(pid); } catch (x) {} };
  pad.onpointermove = e => { if (e.pointerId !== pid) return; const R = box.clientWidth * .12, dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R); g.stick = { x: dx / d * k, y: dy / d * k }; knob.firstChild.style.transform = `translate(${dx / d * k * 60}%,${dy / d * k * 60}%)`; };
  pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId !== pid) return; pid = null; g.stick = null; knob.classList.remove('on'); knob.firstChild.style.transform = ''; };
  const hold = (b, on, off) => { b.onpointerdown = e => { e.preventDefault(); on(); try { b.setPointerCapture(e.pointerId); } catch (x) {} }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => off && off(); };
  hold(ab, () => g.setFire(true), () => g.setFire(false)); hold(xb, () => g.special());
  ex.onclick = () => { const m = modal(el('div', 'confirm', '<p>지금 나가면 패배로 처리돼요. 나갈까요?</p><div class="rbtns"><button class="btn ghost" data-a="n">계속 싸우기</button><button class="btn" data-a="y">나가기</button></div>')); m.onclick = e => { const a = e.target.dataset.a; if (!a) return; m.remove(); if (a === 'y') { g.me.hp = 0; g.lose(); } }; };
  if (!bot) {
    unS = B.watchState(rid, opp.u, st => g.onOpp(st));
    unR = B.watchRoom(rid, r => { roomVal = r || roomVal; if (!ended && (!r || r.left === opp.u)) g.oppLeft(); });
  }
  s._cleanup = () => { g.stop(); unS && unS(); unR && unR(); if (!bot) B.leaveRoom(rid, isHost, true); };
  async function finish(r) {
    if (ended) return; ended = true; let win = r.win;
    if (!bot) { await B.claimWin(rid, win ? B.uid : opp.u); await new Promise(z => setTimeout(z, 500)); if (roomVal && roomVal.win) win = roomVal.win === B.uid; }
    let pts, dr = 0;
    if (bot) pts = win ? 150 : 50;
    else { pts = win ? 800 : 200; dr = win ? 30 : -15; }
    const patch = { points: me.points + pts };
    if (!bot) { patch['pvp/r'] = Math.max(0, me.pvp.r + dr); if (patch['pvp/r'] !== me.pvp.r) patch['pvp/t'] = Date.now(); patch[win ? 'pvp/w' : 'pvp/l'] = (me.pvp[win ? 'w' : 'l'] || 0) + 1; }
    await save(patch);
    if (!bot && !admin) { try { await B.setLeader('pvp', { nick: me.nick, r: me.pvp.r, w: me.pvp.w, l: me.pvp.l, t: me.pvp.t || 0 }); } catch (e) {} }
    setTimeout(() => resultPanel(s, { title: win ? '승리!' : '패배…', cls: win ? 'win' : 'lose',
      lines: [r.left ? '상대가 나갔어요.' : `${esc(me.nick)} vs ${esc(oppNick)}`, `보상 <b class="gold">+${fmt(pts)}P</b>${bot ? '' : ` · 대전 점수 <b>${dr > 0 ? '+' : ''}${dr}</b> (${fmt(me.pvp.r)}점)`}`],
      buttons: [[bot ? '다시 연습' : '로비로', bot ? () => startVersus(null, null, false) : lobby, 'big'], ['시작 화면', menu, 'ghost']] }), 900);
  }
}
function pickBot() { const t = DRAGONS[me.sel].tier, pool = DRAGONS.filter(d => Math.abs(d.tier - t) <= (t >= 4 ? 1 : 0)); return pool[Math.floor(Math.random() * pool.length)].id; }

/* ---------- 명예의 전당 ---------- */
async function hof(tab) {
  const H = UI.hof[tab], s = scr('picscr'), p = pic(H.img, H.w, H.h); s.append(p);
  const mode = tab ? 'pvp' : 'story'; let page = 0, rows = null;
  hs(p, H.back, '뒤로', menu); hs(p, H.tabs[0], '스토리모드', () => hof(0)); hs(p, H.tabs[1], '대전모드', () => hof(1));
  const layer = el('div', 'hofl'); p.append(layer);
  const mine = place(p, H.mine, el('div', 'hofmine', '…'));
  hs(p, H.next, '다음 순위 보기', () => { if (!rows) return; page = (page + 1) % Math.max(1, Math.ceil(Math.min(rows.length, 100) / 10)); draw(); });
  const draw = () => {
    layer.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const [y0, y1] = H.rows[i], e = rows && rows[page * 10 + i];
      if (page > 0) { const rk = place(p, [H.cols[0][0] + 6, y0 + 4, H.cols[0][1] - 4, y1 - 4], el('div', 'hofrank', String(page * 10 + i + 1))); rk.style.background = i < 3 ? ROWC[tab][i] : CREAM; layer.append(rk); }
      if (!rows && i === 0) { layer.append(place(p, [H.cols[1][0], y0, H.cols[2][1], y1], el('div', 'hofcell', '불러오는 중…'))); continue; }
      if (rows && !rows.length && i === 0) { layer.append(place(p, [H.cols[1][0], y0, H.cols[2][1], y1], el('div', 'hofcell', '아직 기록이 없어요'))); continue; }
      if (!e) continue;
      const nm = place(p, [H.cols[1][0], y0, H.cols[1][1], y1], el('div', 'hofcell' + (e.uid === B.uid ? ' me' : '') + (!tab && isFinal(e) ? ' fin' : ''), !tab && isFinal(e) ? `<i class="ftitle">${FTITLE}</i><span>${esc(e.nick)}</span>` : esc(e.nick)));
      const v = place(p, [H.cols[2][0], y0, H.cols[2][1], y1], el('div', 'hofcell val', tab ? `${fmt(e.r)}점` : pctR(estR(e))));
      v.title = tab ? `${e.w || 0}승 ${e.l || 0}패` : `최고 점수 ${fmt(e.score)}점`; layer.append(nm, v);
    }
  };
  show(s); draw();
  try {
    rows = rankSort(tab, (await B.top(mode)).filter(e => !isAdminNick(e.nick))); draw();
    const at = rows.findIndex(e => e.uid === B.uid), r = admin ? null : at >= 0 ? { rank: at + 1, data: rows[at] } : await B.rank(mode);
    mine.textContent = admin ? '관리자는 순위에서 빠져요' : r ? `${r.rank}위 · ${tab ? fmt(r.data.r) + '점' : pctR(estR(r.data))}` : (tab ? '대전 기록 없음' : '클리어 기록 없음');
  } catch (e) { rows = []; draw(); mine.textContent = '-'; toast(e.message); }
}

/* ---------- 상점 ---------- */
function shop(tab) {
  const S = tab ? UI.shopItem : UI.shop, s = scr('picscr'), p = pic(S.img, S.w, S.h); s.append(p);
  hs(p, S.back, '뒤로', menu); hs(p, S.tabs[0], '뽑기', () => shop(0)); hs(p, S.tabs[1], '아이템', () => shop(1));
  p.append(el('span', 'pts shoppts', fmt(me.points) + 'P'));
  if (tab === 0) S.buy.forEach((r, i) => {
    const E = EGGS[i];
    if (E.need != null && !admin && DRAGONS.filter(d => d.tier === E.need).some(d => !owned(d.id))) { const all = DRAGONS.filter(d => d.tier === E.need), got = all.filter(d => owned(d.id)).length;
      place(p, [r[0] - 6, r[1] - 6, r[2] + 6, r[3] + 6], el('div', 'eglock', `<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg><span>${TIERS[E.need].n} ${got}/${all.length}</span>`)); }
    else if (!admin && !left(i).length) place(p, [r[0] - 6, r[1] - 6, r[2] + 6, r[3] + 6], el('div', 'eglock done', `<span>모두 보유</span>`));
    hs(p, r, E.n + ' 구매', () => buyEgg(i));
  });
  else ITEMS.forEach((it, i) => { place(p, S.own[i], el('div', 'itemown', `보유 ${me.items[it.k] || 0}개`)); hs(p, S.buy[i], it.n + ' 구매', () => buyItem(it)); });
  show(s);
}
function buyItem(it) {
  const P = UI.ipop, i = ITEMS.indexOf(it), p = pic('ipop' + i, P.w, P.h, 'pic2 ipopw');
  place(p, P.pts, el('div', 'poppts' + (me.points < it.p ? ' low' : ''), fmt(me.points) + 'P'));
  const m = modal(p, 'popm');
  hs(p, P.no, '취소', () => m.remove());
  hs(p, P.yes, '구매', async () => {
    if (me.points < it.p) return toast('포인트가 부족해요.');
    m.remove(); await save({ points: me.points - it.p, ['items/' + it.k]: (me.items[it.k] || 0) + 1 }); SFX.pick(); toast(`${it.n}을(를) 샀어요.`); shop(1);
  });
}
const eggTier = i => EGGS[i].odds[0][0];
const left = i => DRAGONS.filter(d => d.tier === eggTier(i) && !owned(d.id)); // 아직 없는 드래곤만 뽑힘
function buyEgg(i) {
  const E = EGGS[i];
  if (E.need != null && !admin) { const all = DRAGONS.filter(d => d.tier === E.need), got = all.filter(d => owned(d.id)).length; if (got < all.length) return toast(`${TIERS[E.need].n} 드래곤 ${all.length}마리를 모두 모아야 ${E.n}을 살 수 있어요. (지금 ${got}/${all.length})`); }
  if (!admin && !left(i).length) return toast(`${TIERS[eggTier(i)].n} 드래곤을 모두 모았어요. 더 뽑을 드래곤이 없어요.`);
  const P = UI.pop, dy = P.dy[i], p = pic('pop' + i, P.w, P.h, 'pic2');
  const pts = place(p, [P.pts[0], P.pts[1] + dy, P.pts[2], P.pts[3] + dy], el('div', 'poppts' + (me.points < EGGS[i].p ? ' low' : ''), fmt(me.points) + 'P'));
  const m = modal(p, 'popm');
  hs(p, [P.no[0], P.no[1] + dy, P.no[2], P.no[3] + dy], '취소', () => m.remove());
  hs(p, [P.yes[0], P.yes[1] + dy, P.yes[2], P.yes[3] + dy], '구매', async () => {
    const egg = EGGS[i]; if (me.points < egg.p) { pts.classList.add('shake'); return toast('포인트가 부족해요.'); }
    let pool = left(i); if (!pool.length) { if (!admin) { m.remove(); return toast('더 뽑을 드래곤이 없어요.'); } pool = DRAGONS.filter(d => d.tier === eggTier(i)); }
    const d = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !(me.dragons && me.dragons[d.id]), refund = isNew ? 0 : Math.floor(egg.p * REFUND);
    const patch = { points: me.points - egg.p + refund }; if (isNew) patch['dragons/' + d.id] = Date.now();
    m.remove(); await save(patch); refreshPts(); hatch(i, d.id, isNew, refund);
  });
}
function hatch(egg, id, isNew, refund, head) {
  const d = DRAGONS[id], T = TIERS[d.tier];
  const h = el('div', 'hatch', `<div class="rays" style="--tc:${T.c}"></div><img class="egg" src="assets/ui/egg${egg}.webp" alt=""><div class="reveal" style="--tc:${T.c}"><small>${head ? esc(head) : isNew ? '새로운 드래곤!' : '이미 가진 드래곤'}</small><img src="${portrait(id)}" alt=""><h3>${esc(d.name)}</h3>${tierTag(d.tier)}<p>${isNew ? esc(d.desc) : `포인트 ${fmt(refund)}P를 돌려받았어요.`}</p><div class="rbtns"><button class="btn ghost" data-a="dex">도감 보기</button><button class="btn" data-a="ok">확인</button></div></div>`);
  (cur || box).append(h); SFX.unlock(); SFX.tone(300, .4, 'triangle', .04, 600);
  setTimeout(() => { h.classList.add('crack'); SFX.noise(.4, .2, 2000); SFX.tone(523, .6, 'sine', .05, 1046); }, 1500);
  h.onclick = e => { const a = e.target.dataset.a; if (!a) return; h.remove(); if (a === 'dex') dex(d.tier, id); };
}

/* ---------- 도감 ---------- */
function dex(tab, openId) {
  const X = UI.dex[tab], s = scr('picscr'), p = pic('dex' + tab, X.w, X.h); s.append(p);
  hs(p, X.back, '뒤로', menu); X.tabs.forEach((r, i) => hs(p, r, TIERS[i].n, () => dex(i)));
  const start = tierStart(tab);
  X.cards.forEach((r, k) => {
    const id = start + k; if (!DRAGONS[id] || DRAGONS[id].tier !== tab) return;
    if (!owned(id)) {
      const [x0, y0, x1, y1] = r, cw = x1 - x0, ch = y1 - y0, lk = place(p, r, el('div', 'locked', `<div class="lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg><span>미획득</span></div>`));
      lk.style.backgroundImage = `url(assets/ui/dex${tab}.webp)`; lk.style.backgroundSize = `${X.w / cw * 100}% ${X.h / ch * 100}%`; lk.style.backgroundPosition = `${x0 / (X.w - cw) * 100}% ${y0 / (X.h - ch) * 100}%`;
    }
    hs(p, r, dname(id), () => statModal(id));
    const L = X.lbl[k];
    if (owned(id) && dname(id) !== DRAGONS[id].name) { const n = place(p, L.slice(0, 4), el('div', 'dexname' + (tab >= 1 ? ' dark' : ''), esc(dname(id)))); n.style.background = L[4]; }
    hs(p, L[5], dname(id) + ' 이름 바꾸기', () => owned(id) ? rename(id, () => dex(tab)) : toast('얻은 드래곤만 이름을 지을 수 있어요.')).classList.add('penhs');
  });
  const cnt = DRAGONS.filter(d => owned(d.id)).length; p.append(el('span', 'dexcount', `수집 ${cnt} / ${DRAGONS.length}`));
  show(s); if (openId != null) statModal(openId);
}
function statModal(id) {
  const d = DRAGONS[id], st = dragonStats(d), T = TIERS[d.tier], has = owned(id);
  const maxAtk = Math.max(...DRAGONS.map(x => dragonStats(x).atk));
  const barH = (l, v, pct, txt) => `<div class="sbar"><span>${l}</span><i><b style="width:${Math.max(6, pct * 100)}%"></b></i><em>${txt}</em></div>`;
  const spNames = { nova: '충격파', rain: '유성 탄막', beam: '거대 광선', freeze: '빙결', strike: '낙뢰', vortex: '회전 칼날', shield: '무적 보호막', tide: '해일', meteor: '운석 낙하', blackhole: '블랙홀', clone: '분신' };
  const inner = el('div', 'statm' + (has ? '' : ' nothave'), `
    <button class="x" aria-label="닫기">×</button>
    <div class="shead" style="--tc:${T.c}"><img src="${portrait(id)}" alt=""><canvas width="200" height="200" aria-label="게임 속 모습"></canvas></div>
    <h3>${esc(dname(id))} ${tierTag(d.tier)}${has ? ' <button class="pen" data-a="ren" aria-label="이름 바꾸기">✎</button>' : ''}</h3>${dname(id) !== d.name ? `<p class="orig">원래 이름 ${esc(d.name)}</p>` : ''}<p class="desc">${esc(d.desc)}</p>
    ${barH('공격력', st.atk, Math.sqrt(st.atk / maxAtk), fmt(st.atk))}
    ${barH('공격 속도', st.rate, st.rate / 20, st.rate + '/초')}
    ${barH('이동 속도', d.spd, d.spd / 6.5, d.spd)}
    ${barH('체력', d.hp, d.hp / 9, d.hp)}
    <div class="skills"><p><b>일반 공격</b> ${esc(d.an)}</p><p><b>필살기</b> ${esc(d.sn)} <small>${d.sp.map(x => spNames[x]).join(' → ')}</small></p></div>
    <div class="rbtns">${has ? `<button class="btn" data-a="sel">${me.sel === id ? '지금 플레이 중인 드래곤' : '이 드래곤으로 플레이'}</button>` : '<p class="muted">아직 얻지 못한 드래곤이에요. 상점에서 알을 부화해 보세요.</p>'}</div>`);
  const m = modal(inner, 'statwrap');
  const c = inner.querySelector('canvas').getContext('2d'); let run = true, t0 = performance.now();
  const loop = now => { if (!run) return; c.clearRect(0, 0, 200, 200); drawDragon(c, id, 100, 100, d.tier >= 4 ? 190 : 120, now - t0); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  const close = () => { run = false; m.remove(); };
  m.onclick = async e => { if (e.target === m || e.target.closest('.x')) return close(); if (e.target.dataset.a === 'ren') { close(); return rename(id, () => statModal(id)); } if (e.target.dataset.a === 'sel') { await save({ sel: id }); e.target.textContent = '지금 플레이 중인 드래곤'; toast(`이제 ${dname(id)}(으)로 플레이해요.`); } };
}

function rename(id, after) {
  const d = DRAGONS[id];
  const inner = el('div', 'confirm rename', `<h3>이름 짓기</h3><p class="muted">${esc(d.name)} ${tierTag(d.tier)} · 1~7자</p><input class="tinp" maxlength="7" value="${esc(dname(id))}" aria-label="새 이름"><div class="rbtns"><button class="btn ghost" data-a="reset">원래 이름</button><button class="btn ghost" data-a="no">취소</button><button class="btn" data-a="ok">저장</button></div>`);
  const m = modal(inner), inp = inner.querySelector('input'); inp.focus(); inp.select();
  const done = async v => { await save({ ['names/' + id]: v }); m.remove(); toast(v ? `이제 '${v}'(이)라고 불러요.` : '원래 이름으로 돌렸어요.'); after && after(); };
  inp.onkeydown = e => { if (e.key === 'Enter') inner.querySelector('[data-a=ok]').click(); };
  m.onclick = e => { const a = e.target.dataset.a; if (e.target === m || a === 'no') return m.remove(); if (a === 'reset') return done(null);
    if (a === 'ok') { const v = inp.value.trim().replace(/\s+/g, ' '); if (!v) return toast('이름을 입력해 주세요.'); if ([...v].length > 7) return toast('이름은 7자까지 지을 수 있어요.'); done(v === d.name ? null : v); } };
}

/* ---------- 관리자 ---------- */
async function adminPage() {
  const { s, body } = custom('관리자 · 유저 관리', menu);
  const nb = el('div', 'nedit', `<b>공지사항</b><textarea class="tinp" rows="7" maxlength="2000" placeholder="패치 내역이나 알릴 내용을 적어 주세요."></textarea><div class="nrow"><label><input type="checkbox"> 접속하면 시작 화면에 공지 띄우기</label><span><button class="btn sm ghost" data-a="pv">미리보기</button><button class="btn sm" data-a="sv">공지 저장</button></span></div>`);
  const ta = nb.querySelector('textarea'), on = nb.querySelector('input');
  B.getNotice().then(n => { if (n) { ta.value = n.text || ''; on.checked = !!n.on; } }).catch(() => {});
  nb.onclick = async e => { const a = e.target.dataset.a; if (!a) return;
    if (a === 'pv') return ta.value.trim() ? showNotice(ta.value) : toast('공지 내용을 먼저 적어 주세요.');
    try { await B.setNotice({ text: ta.value, on: on.checked, t: Date.now() }); toast(on.checked ? '공지를 저장했어요. 다음 접속부터 보여요.' : '공지를 저장했어요. 지금은 띄우지 않아요.'); } catch (err) { toast(err.message); } };
  const gb = el('button', 'btn wide gold', '황금용의 창고 · 기프티콘 관리'); gb.onclick = () => giftAdmin(); body.append(gb); B.allClaims().then(c => { const n = Object.values(c).flatMap(m => Object.values(m)).filter(q => q.st !== 'sent').length; if (n) gb.textContent += ` (신청 ${n}건)`; }).catch(() => {});
  body.append(nb);
  const q = el('input', 'tinp'); q.placeholder = '닉네임·이름 검색';
  const list = el('div', 'ulist', '<p class="muted">불러오는 중…</p>');
  body.append(el('p', 'muted', '관리자 계정은 모든 드래곤과 스테이지가 열려 있어 바로 테스트할 수 있어요.'), q, list); show(s);
  let users = [];
  const draw = () => { const k = q.value.trim().toLowerCase(); const f = users.filter(u => !k || String(u.nick).toLowerCase().includes(k) || String(u.name).toLowerCase().includes(k)).sort((a, b) => (b.created || 0) - (a.created || 0)); // 최근 가입 순
    list.innerHTML = f.length ? `<table><thead><tr><th>닉네임</th><th>이름</th><th>가입일</th><th>포인트</th><th>드래곤</th><th>스토리</th><th>대전</th></tr></thead><tbody>${f.map(u => `<tr data-u="${esc(u.uid)}"><td>${esc(u.nick)}</td><td>${esc(u.name)}</td><td>${joined(u)}</td><td class="n">${fmt(u.points)}</td><td class="n">${Object.keys(u.dragons || {}).length}</td><td class="n">${gLabel(topG(u.story, u.chal))}</td><td class="n">${fmt(u.pvp && u.pvp.r)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">유저가 없어요.</p>'; };
  q.oninput = draw;
  list.onclick = e => { const tr = e.target.closest('tr[data-u]'); if (tr) editUser(users.find(u => u.uid === tr.dataset.u), async () => { users = await B.listUsers(); draw(); }); };
  try { users = await B.listUsers(); draw(); upgradeLead(users); } catch (e) { list.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
}
// 가입 날짜 (한국 시간)
const joined = (u, full) => { if (!u.created) return '-'; const o = { timeZone: 'Asia/Seoul', year: full ? 'numeric' : '2-digit', month: '2-digit', day: '2-digit' }; if (full) Object.assign(o, { hour: '2-digit', minute: '2-digit', hour12: false }); return new Date(u.created).toLocaleString('ko-KR', o); };
function editUser(u, reload) {
  const sty = { p: Object.assign({}, u.story && u.story.p), best: (u.story && u.story.best) || 0 }, pv = Object.assign({ r: 1000, w: 0, l: 0 }, u.pvp), dr = Object.assign({}, u.dragons);
  const num = (k, v, l, max) => `<label>${l}<input type="number" min="0" ${max ? `max="${max}"` : ''} data-k="${k}" value="${v}"></label>`;
  const inner = el('div', 'edit', `<button class="x" aria-label="닫기">×</button><h3>${esc(u.nick)} <small>${esc(u.name)}</small></h3><p class="muted">가입일 ${joined(u, true)}</p>
    <div class="fields">${num('points', u.points || 0, '포인트')}${STAGES.map((st, i) => num('p' + (i + 1), sty.p[i + 1] || 0, `${i + 1}스테이지 최고 라운드`, 20)).join('')}${CHAL.filter(c => c.ready).map(c => num('c' + c.s, (u.chal || {})[c.s] || 0, `${c.s}스테이지 최고 라운드 (챌린저스)`, chR(c))).join('')}${num('best', sty.best, '스토리 최고 점수')}${num('ic', (u.items && u.items.charge) || 0, '필살기 쿠키 개수')}${num('ir', (u.items && u.items.revive) || 0, '부활의 영약 개수')}${num('r', pv.r, '대전 점수')}${num('w', pv.w, '승')}${num('l', pv.l, '패')}</div>
    <label class="ichk"><input type="checkbox" data-h ${u.hid ? '' : 'disabled'}>히든 스테이지 기회 다시 주기 <small>${u.hid ? `참여함 · ${fmt(u.hid.p)}P 획득` : '아직 참여하지 않았어요'}</small></label>
    <div class="dtools"><b>보유 드래곤</b><button class="btn sm" data-a="all">전체 지급</button><button class="btn sm ghost" data-a="none">전체 회수</button></div>
    <div class="dchk">${TIERS.map((t, ti) => `<div><h4 style="color:${t.c}">${t.n}</h4>${DRAGONS.filter(d => d.tier === ti).map(d => `<label><input type="checkbox" data-d="${d.id}" ${dr[d.id] ? 'checked' : ''}>${esc(d.name)}</label>`).join('')}</div>`).join('')}</div>
    <div class="rbtns"><button class="btn ghost" data-a="dels">스토리 랭킹 삭제</button><button class="btn ghost" data-a="delp">대전 랭킹 삭제</button><button class="btn big" data-a="save">저장</button></div>`);
  const m = modal(inner, 'statwrap');
  m.onclick = async e => {
    if (e.target === m || e.target.closest('.x')) return m.remove();
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'all' || a === 'none') { for (const c of inner.querySelectorAll('[data-d]')) c.checked = a === 'all'; return; }
    try {
      busy(true);
      if (a === 'dels') { await B.setLeader('story', null, u.uid); toast('스토리 랭킹 기록을 지웠어요.'); return; }
      if (a === 'delp') { await B.setLeader('pvp', null, u.uid); toast('대전 랭킹 기록을 지웠어요.'); return; }
      const v = k => Math.max(0, Math.floor(+inner.querySelector(`[data-k="${k}"]`).value || 0));
      const dragons = {}; for (const c of inner.querySelectorAll('[data-d]')) if (c.checked) dragons[c.dataset.d] = (u.dragons && u.dragons[c.dataset.d]) || Date.now();
      if (!Object.keys(dragons).length) return toast('드래곤을 하나 이상 남겨 주세요.');
      const sp = {}; for (let i = 1; i <= 6; i++) { const r = Math.min(20, v('p' + i)); if (r) sp[i] = r; }
      const nc = {}; for (const c of CHAL) if (c.ready) nc[c.s] = Math.min(chR(c), v('c' + c.s));
      const c = cntR({ p: sp }, nc), g = topG({ p: sp }, nc), same = c === cntR(sty, u.chal) && g === topG(sty, u.chal), rk = !c ? null : same ? { c, g, t: (u.rk && u.rk.t) || 0, s: u.rk ? u.rk.s || 0 : sty.best } : { c, g, t: Date.now(), s: 0 }; // 기록을 바꾼 경우에만 달성 시각을 새로 기록
      const pt = v('r') === pv.r ? pv.t || 0 : Date.now();
      const patch = { points: v('points'), 'items/charge': v('ic'), 'items/revive': v('ir'), story: { p: sp, best: v('best') }, ...Object.fromEntries(Object.entries(nc).map(([k, r]) => ['chal/' + k, r])), rk, 'pvp/t': pt, 'pvp/r': v('r'), 'pvp/w': v('w'), 'pvp/l': v('l'), dragons };
      if (!dragons[u.sel]) patch.sel = +Object.keys(dragons)[0]; if (inner.querySelector('[data-h]').checked) patch.hid = null;
      await B.save(patch, u.uid);
      await B.setLeader('story', rk && !isAdminNick(u.nick) ? leadEntry(u.nick, rk, v('best')) : null, u.uid);
      await B.setLeader('pvp', !isAdminNick(u.nick) && (v('w') + v('l') > 0 || v('r') !== 1000) ? { nick: u.nick, r: v('r'), w: v('w'), l: v('l'), t: pt } : null, u.uid);
      if (u.uid === B.uid) apply(me, patch);
      toast('저장했어요.'); m.remove(); refreshPts(); reload();
    } catch (x) { toast(x.message); } finally { busy(false); }
  };
}

/* ---------- 시작 ---------- */
(async function boot() {
  fit(); busy(true);
  try { B = await createBackend(); } catch (e) { console.error(e); }
  try { const p = B.uid ? await B.current() : null; if (p) { me = p; admin = isAdminNick(me.nick); normalize(me); fixUp(); } } catch (e) { me = null; }
  busy(false);
  if (me) menu(); else login();
  const ld = $('#loading'); ld && ld.remove();
})();
