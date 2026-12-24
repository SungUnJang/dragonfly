// 서버 연결 — Firebase(실서비스) 또는 로컬 체험 모드(이 브라우저에만 저장)
import { FIREBASE_CONFIG, ADMIN_NICK } from './config.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
export const nickKey = n => String(n).trim().toLowerCase();
export function nickToEmail(n) {
  const b = new TextEncoder().encode(nickKey(n));
  return 'u' + [...b].map(x => x.toString(16).padStart(2, '0')).join('') + '@dragonfly.game';
}
export const isAdminNick = n => nickKey(n) === nickKey(ADMIN_NICK);

function applyPatch(obj, patch) {
  for (const [p, v] of Object.entries(patch)) {
    const ks = p.split('/'); let o = obj;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {}; o = o[ks[i]]; }
    if (v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v;
  }
}
export function newProfile(name, nick, giftId) {
  const dragons = {}; for (let i = 0; i < 8; i++) dragons[i] = Date.now();
  return { name, nick, points: 1000, dragons, sel: giftId, story: { p: {}, best: 0 }, pvp: { r: 1000, w: 0, l: 0 }, items: {}, created: Date.now() };
}
const errKo = e => {
  const c = (e && e.code) || '';
  if (c.includes('email-already-in-use')) return '이미 사용 중인 닉네임이에요.';
  if (c.includes('weak-password')) return '비밀번호는 6자 이상이어야 해요.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return '닉네임 또는 비밀번호가 맞지 않아요.';
  if (c.includes('too-many-requests')) return '시도가 너무 많아요. 잠시 후 다시 해 주세요.';
  if (c.includes('network')) return '인터넷 연결을 확인해 주세요.';
  if (c.includes('PERMISSION_DENIED') || String(e).includes('permission')) return '권한이 없어요. 데이터베이스 규칙을 확인해 주세요.';
  return (e && e.message) || '알 수 없는 오류가 났어요.';
};

/* ---------------- 로컬 체험 모드 ---------------- */
function localBackend() {
  const KEY = 'dragonfly-local-db';
  let db; try { db = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { db = null; }
  if (!db) db = { users: {}, leader: { story: {}, pvp: {} } };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
  let uid = null; try { uid = localStorage.getItem(KEY + '-uid'); } catch (e) {}
  if (uid && !db.users[uid]) uid = null;
  const strip = u => { const c = JSON.parse(JSON.stringify(u)); delete c._pw; return c; };
  return {
    mode: 'local',
    async init() {},
    get uid() { return uid; },
    async current() { return uid ? strip(db.users[uid]) : null; },
    async signup(name, nick, pw, gift) {
      if (pw.length < 6) throw new Error('비밀번호는 6자 이상이어야 해요.');
      if (Object.values(db.users).some(u => nickKey(u.nick) === nickKey(nick))) throw new Error('이미 사용 중인 닉네임이에요.');
      uid = 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      db.users[uid] = { ...newProfile(name, nick, gift), _pw: pw }; persist();
      try { localStorage.setItem(KEY + '-uid', uid); } catch (e) {}
      return strip(db.users[uid]);
    },
    async login(nick, pw) {
      const e = Object.entries(db.users).find(([, u]) => nickKey(u.nick) === nickKey(nick));
      if (!e || e[1]._pw !== pw) throw new Error('닉네임 또는 비밀번호가 맞지 않아요.');
      uid = e[0]; try { localStorage.setItem(KEY + '-uid', uid); } catch (x) {}
      return strip(e[1]);
    },
    async logout() { uid = null; try { localStorage.removeItem(KEY + '-uid'); } catch (e) {} },
    async save(patch, who = uid) { applyPatch(db.users[who], patch); persist(); },
    async setLeader(mode, data, who = uid) { if (data === null) delete db.leader[mode][who]; else db.leader[mode][who] = data; persist(); },
    async top(mode) {
      const f = mode === 'story' ? 'v' : 'r';
      return Object.entries(db.leader[mode]).map(([u, v]) => ({ uid: u, ...v })).sort((a, b) => (b[f] || 0) - (a[f] || 0)).slice(0, 100);
    },
    async rank(mode) {
      const mine = db.leader[mode][uid]; if (!mine) return null;
      const f = mode === 'story' ? 'v' : 'r';
      return { rank: 1 + Object.values(db.leader[mode]).filter(v => (v[f] || 0) > (mine[f] || 0)).length, data: mine };
    },
    async getNotice() { return db.notice || null; },
    async setNotice(n) { db.notice = n; persist(); },
    // ---- 황금용의 창고 ----
    async vaultGet(who = uid) { return (db.vault || {})[who] || null; },
    async vaultAdd(n, nick) { const v = (db.vault || (db.vault = {}))[uid] || (db.vault[uid] = { tot: 0, n: 0 }); v.tot += n; v.n = (v.n || 0) + 1; v.nick = nick; v.t = Date.now(); persist(); },
    async vaultSave(patch, who = uid) { const v = (db.vault || (db.vault = {}))[who] || (db.vault[who] = { tot: 0, n: 0 }); applyPatch(v, patch); persist(); },
    async vaults() { return db.vault || {}; },
    async gifts() { return Object.entries(db.gifts || {}).map(([id, g]) => ({ id, ...g })); },
    async setGift(id, g) { db.gifts = db.gifts || {}; id = id || 'G' + Date.now().toString(36); if (g) db.gifts[id] = g; else delete db.gifts[id]; persist(); },
    async claims(who = uid) { return ((db.claims || {})[who]) || {}; },
    async allClaims() { return db.claims || {}; },
    async claim(gid, c, used) { if (Object.keys((db.claims || {})[uid] || {}).length) throw new Error('기프티콘은 한 계정당 한 번만 신청할 수 있어요.'); applyPatch(db, { [`claims/${uid}/${gid}`]: c, [`vault/${uid}/used`]: used, [`vault/${uid}/fill/${gid}`]: null }); persist(); },
    async setClaim(who, gid, c) { applyPatch(db, { [`claims/${who}/${gid}`]: c }); persist(); },
    async coupon(gid, who = uid) { return (((db.coupons || {})[who]) || {})[gid] || null; },
    async sendCoupon(who, gid, img) { applyPatch(db, { [`coupons/${who}/${gid}`]: img, [`claims/${who}/${gid}/st`]: 'sent', [`claims/${who}/${gid}/s`]: Date.now() }); persist(); },
    async listUsers() { return Object.entries(db.users).map(([u, v]) => ({ uid: u, ...strip(v) })); },
    online: false,
    watchRooms(cb) { cb([]); return () => {}; },
    async createRoom() { throw new Error('온라인 대전은 Firebase를 연결한 뒤에 할 수 있어요. 지금은 AI 연습 대전을 이용해 주세요.'); },
    async joinRoom() { throw new Error('온라인 대전은 Firebase 연결 후 가능해요.'); },
    watchRoom() { return () => {}; }, async setRoom() {}, async sendState() {}, watchState() { return () => {}; },
    async leaveRoom() {}, async claimWin() { return true; }
  };
}

/* ---------------- Firebase ---------------- */
async function firebaseBackend() {
  const [A, AU, D] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-database.js')]);
  const app = A.initializeApp(FIREBASE_CONFIG);
  const auth = AU.getAuth(app);
  const db = D.getDatabase(app);
  const R = p => D.ref(db, p);
  let uid = null;
  const ready = new Promise(res => { const un = AU.onAuthStateChanged(auth, u => { uid = u ? u.uid : null; un(); res(); }); });
  const wrap = f => async (...a) => { try { return await f(...a); } catch (e) { throw new Error(errKo(e)); } };
  const roomDisc = {};
  return {
    mode: 'firebase', online: true,
    async init() { await ready; },
    get uid() { return uid; },
    current: wrap(async () => { if (!uid) return null; const s = await D.get(R('users/' + uid)); return s.val(); }),
    signup: wrap(async (name, nick, pw, gift) => {
      const c = await AU.createUserWithEmailAndPassword(auth, nickToEmail(nick), pw);
      uid = c.user.uid; const p = newProfile(name, nick, gift);
      await D.set(R('users/' + uid), p); return p;
    }),
    login: wrap(async (nick, pw) => {
      const c = await AU.signInWithEmailAndPassword(auth, nickToEmail(nick), pw);
      uid = c.user.uid; const s = await D.get(R('users/' + uid));
      if (!s.exists()) { const p = newProfile(nick, nick, 0); await D.set(R('users/' + uid), p); return p; }
      return s.val();
    }),
    async logout() { await AU.signOut(auth); uid = null; },
    save: wrap(async (patch, who = uid) => { await D.update(R('users/' + who), patch); }),
    setLeader: wrap(async (mode, data, who = uid) => { await D.set(R(`leader/${mode}/${who}`), data); }),
    top: wrap(async mode => {
      const f = mode === 'story' ? 'v' : 'r';
      const s = await D.get(D.query(R('leader/' + mode), D.orderByChild(f), D.limitToLast(100)));
      const o = []; s.forEach(c => { o.push({ uid: c.key, ...c.val() }); }); return o.reverse();
    }),
    rank: wrap(async mode => {
      const f = mode === 'story' ? 'v' : 'r';
      const m = await D.get(R(`leader/${mode}/${uid}`)); if (!m.exists()) return null;
      const s = await D.get(D.query(R('leader/' + mode), D.orderByChild(f), D.startAfter(m.val()[f] || 0)));
      return { rank: 1 + s.size, data: m.val() };
    }),
    getNotice: wrap(async () => { const s = await D.get(R('notice')); return s.val(); }),
    setNotice: wrap(async n => { await D.set(R('notice'), n); }),
    listUsers: wrap(async () => { const s = await D.get(R('users')); const o = []; s.forEach(c => { o.push({ uid: c.key, ...c.val() }); }); return o; }),
    // ---- 황금용의 창고 ----
    vaultGet: wrap(async (who = uid) => (await D.get(R('vault/' + who))).val()),
    vaultAdd: wrap(async (n, nick) => { await D.update(R('vault/' + uid), { tot: D.increment(n), n: D.increment(1), nick, t: D.serverTimestamp() }); }),
    vaultSave: wrap(async (patch, who = uid) => { await D.update(R('vault/' + who), patch); }),
    vaults: wrap(async () => (await D.get(R('vault'))).val() || {}),
    gifts: wrap(async () => Object.entries((await D.get(R('gifts'))).val() || {}).map(([id, g]) => ({ id, ...g }))),
    setGift: wrap(async (id, g) => { await D.set(id ? R('gifts/' + id) : D.push(R('gifts')), g); }),
    claims: wrap(async (who = uid) => (await D.get(R('claims/' + who))).val() || {}),
    allClaims: wrap(async () => (await D.get(R('claims'))).val() || {}),
    claim: wrap(async (gid, c, used) => { await D.update(R('/'), { [`claims/${uid}/${gid}`]: c, [`vault/${uid}/used`]: used, [`vault/${uid}/fill/${gid}`]: null }); }),
    setClaim: wrap(async (who, gid, c) => { await D.set(R(`claims/${who}/${gid}`), c); }),
    coupon: wrap(async (gid, who = uid) => (await D.get(R(`coupons/${who}/${gid}`))).val()),
    sendCoupon: wrap(async (who, gid, img) => { await D.update(R('/'), { [`coupons/${who}/${gid}`]: img, [`claims/${who}/${gid}/st`]: 'sent', [`claims/${who}/${gid}/s`]: Date.now() }); }),
    // ---- 대전 방 ----
    watchRooms(cb) {
      return D.onValue(D.query(R('rooms'), D.orderByChild('st'), D.equalTo('wait')), s => {
        const o = []; s.forEach(c => { const v = c.val(); if (v && v.host && Date.now() - (v.t || 0) < 3 * 3600e3) o.push({ id: c.key, ...v }); });
        cb(o.sort((a, b) => (b.t || 0) - (a.t || 0)));
      }, () => cb([]));
    },
    createRoom: wrap(async (name, me) => {
      const r = D.push(R('rooms'));
      await D.set(r, { name, st: 'wait', host: me, t: D.serverTimestamp() });
      roomDisc[r.key] = D.onDisconnect(r); await roomDisc[r.key].remove();
      return r.key;
    }),
    joinRoom: wrap(async (rid, me) => {
      const res = await D.runTransaction(R('rooms/' + rid), room => {
        if (room === null) return room;
        if (room.st !== 'wait' || room.guest) return; // 취소
        room.guest = me; room.st = 'play'; return room;
      });
      const v = res.snapshot.val();
      if (!res.committed || !v || !v.guest || v.guest.u !== uid) throw new Error('이미 시작했거나 사라진 방이에요.');
      roomDisc[rid] = D.onDisconnect(R(`rooms/${rid}/left`)); await roomDisc[rid].set(uid);
      return v;
    }),
    watchRoom(rid, cb) { return D.onValue(R('rooms/' + rid), s => cb(s.val())); },
    async setRoom(rid, patch) { try { await D.update(R('rooms/' + rid), patch); } catch (e) {} },
    async sendState(rid, s) { try { await D.set(R(`rooms/${rid}/s/${uid}`), s); } catch (e) {} },
    watchState(rid, who, cb) { return D.onValue(R(`rooms/${rid}/s/${who}`), s => cb(s.val())); },
    async claimWin(rid, winner) {
      try { const r = await D.runTransaction(R(`rooms/${rid}/win`), w => (w ? undefined : winner)); return r.committed; } catch (e) { return false; }
    },
    async leaveRoom(rid, isHost, started) {
      try {
        if (roomDisc[rid]) { await roomDisc[rid].cancel(); delete roomDisc[rid]; }
        if (isHost && !started) await D.remove(R('rooms/' + rid));
        else if (started) { if (isHost) await D.remove(R('rooms/' + rid)); else await D.update(R('rooms/' + rid), { left: uid, st: 'end' }); }
        else await D.update(R('rooms/' + rid), { guest: null, st: 'wait' });
      } catch (e) {}
    }
  };
}

export async function createBackend() {
  if (FIREBASE_CONFIG.apiKey) {
    try { const b = await firebaseBackend(); await b.init(); return b; }
    catch (e) { console.error('Firebase 연결 실패, 로컬 모드로 실행', e); }
  }
  const b = localBackend(); await b.init(); return b;
}
