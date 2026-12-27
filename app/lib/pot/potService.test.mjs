// 실행: npm test — 우리 팟 동작. DB 대신 메모리 저장소를 쓴다 (DB 제약 자체는 마이그레이션이 맡는다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { guestHash, newCode, newGuestToken, recapWindow } from './potRules.ts';
import { createPot, deletePot, leave, pick, react, repick, saveRecap, saveSeat, viewPot } from './potService.ts';
import { isGuestOnly, isPurgeTarget } from '../../../scripts/lib/guest-pots.mjs';

const same = (a, b) => a.user_id === b.user_id && a.guest_hash === b.guest_hash;

function memoryStore() {
  const db = { pots: [], members: [], reactions: [], offers: [], recaps: [], rate: [] };
  let id = 0;
  const of = (rows, potId) => rows.filter((r) => r.pot_id === potId).map((r) => ({ ...r }));
  return {
    db,
    async createPot(row) {
      const pot = { id: `p${++id}`, status: 'open', picked_game_id: null, picked_at: null, created_at: '', ...row };
      db.pots.push(pot);
      return { ...pot };
    },
    async findPot(code) { const p = db.pots.find((x) => x.code === code); return p ? { ...p } : null; },
    async deletePot(potId) { db.pots = db.pots.filter((p) => p.id !== potId); },
    async members(potId) { return of(db.members, potId); },
    async addMember(potId, who, seat) {
      const mine = of(db.members, potId);
      if (mine.length >= 8) return 'full';
      if (mine.some((m) => same(m, who))) return 'exists';
      db.members.push({ id: `m${++id}`, pot_id: potId, ...who, ...seat });
      return 'ok';
    },
    async updateMember(memberId, seat) { Object.assign(db.members.find((m) => m.id === memberId), seat); },
    async removeMember(memberId) { db.members = db.members.filter((m) => m.id !== memberId); },
    async removeClips() {},
    async reactions(potId) { return of(db.reactions, potId); },
    async addReaction(potId, row) {
      const mine = of(db.reactions, potId).filter((r) => same(r, row));
      if (row.kind === 'dislike' && mine.some((r) => r.kind === 'dislike')) return 'dislike_used';
      if (mine.some((r) => r.kind === row.kind && r.game_id === row.game_id)) return 'duplicate';
      db.reactions.push({ pot_id: potId, ...row });
      return 'ok';
    },
    async offers(potId) { return of(db.offers, potId); },
    async putOffer(potId, offer, prev) {
      const cur = db.offers.find((o) => o.pot_id === potId && o.n === offer.n);
      if (!cur && prev === null) db.offers.push({ pot_id: potId, ...offer });
      else if (cur && cur.game_id === prev) Object.assign(cur, offer);
    },
    async pickGame(potId, gameId, at) {
      const p = db.pots.find((x) => x.id === potId && x.status === 'open');
      if (p) Object.assign(p, { status: 'picked', picked_game_id: gameId, picked_at: at });
      return !!p;
    },
    async reopenPot(potId) {
      const p = db.pots.find((x) => x.id === potId && x.status === 'picked');
      if (p) Object.assign(p, { status: 'open', picked_game_id: null, picked_at: null });
      return !!p;
    },
    async recaps(potId) { return of(db.recaps, potId); },
    async putRecap(potId, recap) {
      db.recaps = db.recaps.filter((r) => r.member_id !== recap.member_id);
      db.recaps.push({ pot_id: potId, ...recap });
    },
    async claimGuest() { return true; },
    async rateHit(ipHash, kind, max) {
      if (db.rate.filter((r) => r === `${ipHash}:${kind}`).length >= max) return false;
      db.rate.push(`${ipHash}:${kind}`);
      return true;
    },
  };
}

const catalog = Array.from({ length: 30 }, (_, i) => ({
  id: `g${i}`, name: `Game ${i}`, steam_appid: 1000 + i, min_players: 1, max_players: 4, party_max: null,
  release_status: 'released', release_date: i % 2 ? '2015-01-01' : '2026-06-01', review_total: i % 2 ? 9000 : 1000,
  review_positive_percent: 95, entry_barrier: '낮음', has_online_coop: true, has_pvp: false,
}));

function setup() {
  const store = memoryStore();
  const clock = { at: Date.parse('2026-12-27T12:00:00Z') }; // 한국 27일 21시
  const ownedByUser = new Map();
  const deps = {
    store,
    catalog: async () => catalog,
    games: async (ids) => catalog.filter((g) => ids.includes(g.id)),
    users: async (ids) => new Map(ids.map((i) => [i, { name: `스팀-${i}`, avatarUrl: 'https://avatars.test/a.jpg' }])),
    owned: async (userId) => ownedByUser.get(userId) ?? null,
    checkName: (n) => (n.includes('욕') ? '사용할 수 없는 이름이에요.' : null),
    checkComment: (t) => (t.includes('욕') ? '사용할 수 없는 표현이에요.' : null),
    clean: (v) => (typeof v === 'string' ? v.trim() : ''),
    now: () => clock.at,
  };
  return { deps, store, clock, ownedByUser };
}

const guest = () => ({ userId: null, guestHash: guestHash(newGuestToken()) });
const seat = (name = '친구', extra = {}) => ({ name, avatarNo: 2, status: 'now', ...extra });
const code = (e) => (err) => err.code === e;

async function room(n = 2) {
  const s = setup();
  const people = Array.from({ length: n }, guest);
  const potCode = await createPot(s.deps, people[0], 'ip0', seat('방장'));
  for (const [i, p] of people.slice(1).entries()) await saveSeat(s.deps, p, `ip${i + 1}`, potCode, seat(`친구${i + 1}`));
  return { ...s, people, potCode };
}

test('링크 코드는 16자, 손님 해시는 형식이 맞는 쿠키만', () => {
  assert.match(newCode(), /^[A-Za-z0-9_-]{16}$/);
  assert.notEqual(newCode(), newCode());
  assert.equal(guestHash('abc'), null);
  assert.equal(guestHash(undefined), null);
});

test('남의 자리는 못 바꾼다 — 본문의 memberId는 무시하고 내 자리만 바뀐다', async () => {
  const { deps, store, people, potCode } = await room(2);
  const [host, friend] = store.db.members;
  await saveSeat(deps, people[1], 'ip1', potCode, seat('바꿈', { memberId: host.id, id: host.id, status: 'pass' }));
  assert.deepEqual(store.db.members.map((m) => [m.name, m.status]), [['방장', 'now'], ['바꿈', 'pass']]);
  const stranger = guest();
  await assert.rejects(leave(deps, stranger, potCode), code('not_member'));
  await assert.rejects(saveRecap(deps, stranger, potCode, { memberId: friend.id, played: true }), code('not_member'));
  await assert.rejects(react(deps, stranger, potCode, { gameId: 'g1', kind: 'played' }), code('not_member'));
  await assert.rejects(deletePot(deps, people[1], potCode), code('not_creator'));
  await assert.rejects(deletePot(deps, { userId: null, guestHash: null }, potCode), code('not_creator'));
  await deletePot(deps, people[0], potCode);
  await assert.rejects(viewPot(deps, people[0], potCode), code('not_found'));
});

test('9번째 참가는 막힌다 (이미 앉은 사람은 계속 바꿀 수 있다)', async () => {
  const { deps, store, people, potCode } = await room(8);
  await assert.rejects(saveSeat(deps, guest(), 'ipx', potCode, seat('아홉')), code('full'));
  await saveSeat(deps, people[7], 'ip7', potCode, seat('그대로', { status: 'later', fromTime: '21:00' }));
  assert.equal(store.db.members.length, 8);
});

test('새로고침해도 같은 게임, 인원이 바뀌면 다른 게임, 돌아오면 원래 게임', async () => {
  const { deps, people, potCode } = await room(2);
  const first = (await viewPot(deps, people[0], potCode)).offer;
  assert.ok(first);
  assert.equal((await viewPot(deps, people[1], potCode)).offer.id, first.id);
  const third = guest();
  await saveSeat(deps, third, 'ip9', potCode, seat('셋째'));
  const three = await viewPot(deps, third, potCode);
  assert.equal(three.count, 3);
  assert.notEqual(three.offer.id, first.id);
  await saveSeat(deps, third, 'ip9', potCode, seat('셋째', { status: 'pass' }));
  const back = await viewPot(deps, third, potCode);
  assert.equal(back.count, 2);
  assert.equal(back.offer.id, first.id);
});

test('혼자면 추천하지 않는다', async () => {
  const { deps, people, potCode } = await room(1);
  assert.equal((await viewPot(deps, people[0], potCode)).offer, null);
});

test('"싫어"는 한 팟에서 한 번 — 나갔다 다시 들어와도', async () => {
  const { deps, people, potCode } = await room(2);
  const a = (await viewPot(deps, people[1], potCode)).offer;
  await react(deps, people[1], potCode, { gameId: a.id, kind: 'dislike' });
  const after = await viewPot(deps, people[1], potCode);
  assert.notEqual(after.offer.id, a.id);
  assert.notEqual(after.offer.kind, a.kind);
  assert.equal(after.me.dislikeUsed, true);
  await assert.rejects(react(deps, people[1], potCode, { gameId: after.offer.id, kind: 'dislike' }), code('dislike_used'));
  await leave(deps, people[1], potCode);
  await saveSeat(deps, people[1], 'ip1', potCode, seat('다시'));
  await assert.rejects(react(deps, people[1], potCode, { gameId: after.offer.id, kind: 'dislike' }), code('dislike_used'));
  // "해봤어"는 계속 누를 수 있고, 지금 추천이 아닌 게임에는 못 누른다
  await react(deps, people[1], potCode, { gameId: after.offer.id, kind: 'played' });
  await assert.rejects(react(deps, people[1], potCode, { gameId: a.id, kind: 'played' }), code('stale'));
});

test('보유 게임은 추천에서 빠지고, 누가 가졌는지는 응답에 없다', async () => {
  const { deps, people, potCode, ownedByUser } = await room(2);
  const before = (await viewPot(deps, people[0], potCode)).offer;
  const appid = catalog.find((g) => g.id === before.id).steam_appid;
  const user = { userId: 'u-secret-1', guestHash: null };
  ownedByUser.set(user.userId, new Set([appid, 424242]));
  // 손님 한 명이 나가고 그 게임을 가진 사용자가 들어온다 (인원은 그대로 2)
  await leave(deps, people[1], potCode);
  await saveSeat(deps, user, 'ipu', potCode, { avatarNo: 1, status: 'now', name: '무시됨' });
  const view = await viewPot(deps, people[0], potCode);
  assert.notEqual(view.offer.id, before.id);
  assert.equal(view.ownedUnknownCount, 1);
  const me = view.members.find((m) => m.avatarUrl);
  assert.equal(me.name, '스팀-u-secret-1');
  const json = JSON.stringify(view);
  for (const banned of ['424242', String(appid), 'steam_appid', 'owned"', 'user_id', 'userId', 'guest_hash', 'guestHash', 'steam_id', 'seed', people[0].guestHash, 'ip_hash']) {
    assert.ok(!json.includes(banned), `응답에 ${banned}`);
  }
  assert.deepEqual(Object.keys(view.offer).sort(), ['id', 'image', 'kind', 'name']);
});

test('"어제 했어?": 다음 날 06:00(한국)부터 7일', async () => {
  const { deps, people, potCode, clock } = await room(2);
  await assert.rejects(saveRecap(deps, people[0], potCode, { played: true }), code('not_picked'));
  const offer = (await viewPot(deps, people[0], potCode)).offer;
  await assert.rejects(pick(deps, people[0], potCode, { gameId: 'g-other' }), code('stale'));
  await pick(deps, people[1], potCode, { gameId: offer.id });
  await assert.rejects(pick(deps, people[0], potCode, { gameId: offer.id }), code('picked'));
  const { opensAt, closesAt } = recapWindow(new Date(clock.at).toISOString());
  assert.equal(new Date(opensAt).toISOString(), '2026-12-27T21:00:00.000Z'); // 한국 28일 06:00
  clock.at = opensAt - 1;
  await assert.rejects(saveRecap(deps, people[0], potCode, { played: true }), code('too_early'));
  assert.equal((await viewPot(deps, people[0], potCode)).recap.open, false);
  clock.at = opensAt;
  await assert.rejects(saveRecap(deps, people[0], potCode, { played: true, comment: 'ㄱ'.repeat(61) }), code('bad_input'));
  await assert.rejects(saveRecap(deps, people[0], potCode, { played: true, comment: '욕' }), code('bad_input'));
  await saveRecap(deps, people[0], potCode, { played: true, mood: 'great', comment: '또 하자' });
  await saveRecap(deps, people[0], potCode, { played: false });
  const view = await viewPot(deps, people[1], potCode);
  assert.equal(view.picked.game.id, offer.id);
  assert.equal(view.recap.entries.length, 1);
  assert.equal(view.recap.entries[0].played, false);
  await assert.rejects(saveSeat(deps, guest(), 'late', potCode, seat('늦음')), code('closed'));
  clock.at = closesAt;
  await assert.rejects(saveRecap(deps, people[0], potCode, { played: true }), code('closed'));
});

test('만들기·참가는 IP별 횟수 제한, 이름은 12자·금칙어 검사', async () => {
  const { deps, potCode } = await room(1);
  await assert.rejects(saveSeat(deps, guest(), 'a', potCode, seat('가나다라마바사아자차카타파')), code('bad_input'));
  await assert.rejects(saveSeat(deps, guest(), 'a', potCode, seat('욕쟁이')), code('bad_input'));
  await assert.rejects(saveSeat(deps, guest(), 'a', potCode, seat('')), code('bad_input'));
  await assert.rejects(saveSeat(deps, guest(), 'a', potCode, seat('x', { status: 'later' })), code('bad_input'));
  for (let i = 0; i < 10; i++) await createPot(deps, guest(), 'same', seat());
  await assert.rejects(createPot(deps, guest(), 'same', seat()), code('rate_limited'));
});

test('지울 팟: 로그인한 사람이 아무도 없고 마지막 활동이 1년 넘음', () => {
  const guests = { creator_user_id: null, pot_members: [{ user_id: null }] };
  assert.ok(isGuestOnly(guests));
  assert.ok(isGuestOnly({ creator_user_id: null, pot_members: [] }));
  assert.ok(!isGuestOnly({ creator_user_id: 'u', pot_members: [] }));
  assert.ok(!isGuestOnly({ creator_user_id: null, pot_members: [{ user_id: null }, { user_id: 'u' }] }));
  const cutoff = '2026-01-01T00:00:00.000Z';
  assert.ok(isPurgeTarget({ ...guests, last_active_at: '2025-12-31T23:59:59+00:00' }, cutoff));
  assert.ok(!isPurgeTarget({ ...guests, last_active_at: '2026-01-01T00:00:01+00:00' }, cutoff));
  assert.ok(!isPurgeTarget({ creator_user_id: 'u', pot_members: [], last_active_at: '2000-01-01T00:00:00Z' }, cutoff));
});

test('다시 고르기: 모인 사람만, 다음 날 6시 전까지, 정했던 게임은 다시 안 나온다', async () => {
  const { deps, store, clock } = setup();
  const [a, b, passer, outsider] = [guest(), guest(), guest(), guest()];
  const code = await createPot(deps, a, 'ip', { name: '가' });
  await saveSeat(deps, b, 'ip', code, { name: '나' });
  await saveSeat(deps, passer, 'ip', code, { name: '다', status: 'pass' });
  const gameId = (await viewPot(deps, a, code)).offer.id;
  await assert.rejects(repick(deps, a, code, { gameId }), { code: 'stale' });
  await pick(deps, a, code, { gameId });

  await assert.rejects(repick(deps, passer, code, { gameId }), { code: 'not_going' });
  await assert.rejects(repick(deps, outsider, code, { gameId }), { code: 'not_going' });
  await assert.rejects(repick(deps, a, code, { gameId: 'other' }), { code: 'stale' });
  const pickedAt = clock.at;
  clock.at = Date.parse('2026-12-27T21:00:00Z'); // 한국 28일 06시
  await assert.rejects(repick(deps, a, code, { gameId }), { code: 'redo_closed' });
  assert.equal(store.db.reactions.length, 0);

  clock.at -= 1;
  await repick(deps, b, code, { gameId });
  // '해봤어' 기록에는 섞이지 않는다
  assert.deepEqual(store.db.reactions.map((r) => [r.kind, r.game_id]), [['redo', gameId]]);
  assert.equal(store.db.reactions.filter((r) => r.kind === 'played').length, 0);
  assert.ok(clock.at > pickedAt);
  const view = await viewPot(deps, a, code);
  assert.equal(view.status, 'open');
  assert.equal(view.picked, null);
  assert.notEqual(view.offer.id, gameId);
  // 인원이 바뀌어도 안 나온다
  await saveSeat(deps, passer, 'ip', code, { name: '다' });
  assert.notEqual((await viewPot(deps, a, code)).offer.id, gameId);
  assert.ok(!view.me.dislikeUsed);
});

test('하루의 경계는 새벽 6시: 자정 넘어 정한 팟은 같은 날 06:00에 열린다', () => {
  const opens = (kst) => new Date(recapWindow(new Date(`${kst}+09:00`).toISOString()).opensAt).toISOString();
  const at = (kst) => new Date(`${kst}+09:00`).toISOString();
  assert.equal(opens('2026-12-28T00:12:00'), at('2026-12-28T06:00:00'));
  assert.equal(opens('2026-12-28T05:59:00'), at('2026-12-28T06:00:00'));
  assert.equal(opens('2026-12-28T06:00:00'), at('2026-12-29T06:00:00'));
  assert.equal(opens('2026-12-28T21:00:00'), at('2026-12-29T06:00:00'));
});
