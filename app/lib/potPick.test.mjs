// 실행: npm test (Node 내장 테스트, .ts를 바로 불러온다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { potPick, MAX_CAP, EXCLUDED_APPIDS } from './pot/potPick.ts';

const TODAY = '2026-12-27';
const game = (id, extra = {}) => ({
  id, steam_appid: null, min_players: 1, max_players: 8, party_max: null, release_status: 'released',
  release_date: '2026-06-01', review_total: 1000, review_positive_percent: 95, hidden: false,
  home_excluded: false, merged_into: null, entry_barrier: '낮음', has_online_coop: true, has_pvp: false, solo_mode: 'possible', ...extra,
});
const famous = (id, extra = {}) => game(id, { review_total: 9000, release_date: '2015-01-01', ...extra });
const run = (games, extra = {}) => potPick({ games, n: 4, ownedLists: [[1], [2], [3], [4]], today: TODAY, seed: 's', ...extra });
const ids = (r) => r.items.map((g) => g.id).sort();

test('한 명만 보유해도 빠진다 (appid가 문자열이어도)', () => {
  const games = [game('a', { steam_appid: '10' }), game('b', { steam_appid: 20 })];
  assert.deepEqual(ids(run(games, { ownedLists: [[1], [10], [3], [4]] })), ['b']);
});

test('해봤어·싫어, 이미 보여준 게임, 숨김, 미출시는 빠진다', () => {
  const games = [game('ok'), game('no'), game('seen'), game('hid', { hidden: true }), game('soon', { release_status: 'coming_soon' })];
  assert.deepEqual(ids(run(games, { rejectedIds: ['no'], shownIds: ['seen'] })), ['ok']);
});

test('인원: party_max 우선, 최대를 모르면 제외, 최소가 없으면 1명', () => {
  const games = [
    game('ok', { min_players: null, max_players: 4 }),
    game('party', { max_players: 16, party_max: 3 }),
    game('unknown', { max_players: null }),
    game('minBig', { min_players: 5 }),
  ];
  assert.deepEqual(ids(run(games)), ['ok']);
});

test('리뷰 5,000개는 new, 5,001개는 famous', () => {
  const r = run([game('a', { review_total: 5000 }), game('b', { review_total: 5001 })]);
  assert.deepEqual(Object.fromEntries(r.items.map((g) => [g.id, g.kind])), { a: 'new', b: 'famous' });
});

test('신작: 12개월·리뷰 500·긍정 기준 / 유명작: 긍정 85%', () => {
  const games = [
    game('edge', { release_date: '2025-12-27', review_total: 500, review_positive_percent: 90 }),
    game('old', { release_date: '2025-12-26' }),
    game('few', { review_total: 499 }),
    famous('f85', { review_positive_percent: 85 }),
    famous('f84', { review_positive_percent: 84 }),
  ];
  assert.deepEqual(ids(run(games)), ['edge', 'f85']);
});

test('신작 긍정 기준: 4명은 90%, 5명은 85%', () => {
  const games = [game('p89', { review_positive_percent: 89 }), game('p85', { review_positive_percent: 85 }), game('p84', { review_positive_percent: 84 })];
  assert.deepEqual(ids(run(games, { n: 4 })), []);
  assert.deepEqual(ids(run(games, { n: 5 })), ['p85', 'p89']);
});

const mixed = [...['n1', 'n2', 'n3', 'n4', 'n5'].map((id) => game(id)), ...['f1', 'f2'].map((id) => famous(id))];

test('new → famous 번갈아, 한쪽이 떨어지면 남은 쪽', () => {
  assert.deepEqual(run(mixed).items.map((g) => g.kind), ['new', 'famous', 'new', 'famous', 'new', 'new', 'new']);
  assert.deepEqual(run([famous('f1'), famous('f2')]).items.map((g) => g.kind), ['famous', 'famous']);
});

test('같은 시드면 같은 결과(입력 순서 무관), 다른 시드면 달라진다', () => {
  const order = (games, seed) => run(games, { seed }).items.map((g) => g.id);
  assert.deepEqual(order(mixed, 'a'), order([...mixed].reverse(), 'a'));
  assert.ok(new Set(['a', 'b', 'c', 'd', 'e'].map((s) => order(mixed, s).join())).size > 1);
});

test('ownedUnknownCount: null·빈 목록·목록이 모자란 사람', () => {
  assert.equal(run([]).ownedUnknownCount, 0);
  assert.equal(run([], { ownedLists: [[1], null, [], [4]] }).ownedUnknownCount, 2);
  assert.equal(run([], { ownedLists: [[1]] }).ownedUnknownCount, 3);
});

test('home_excluded·merged_into는 빠진다', () => {
  assert.deepEqual(ids(run([game('ok'), game('home', { home_excluded: true })])), ['ok']);
  assert.deepEqual(ids(run([game('ok'), game('merged', { merged_into: 'ok' })])), ['ok']);
});

test("진입장벽 '높음'은 빠지고 빈칸은 통과", () => {
  const games = [game('mid', { entry_barrier: '보통' }), game('empty', { entry_barrier: null }), game('high', { entry_barrier: '높음' })];
  assert.deepEqual(ids(run(games)), ['empty', 'mid']);
});

test('2명 이상: 온라인 협동도 PvP도 아니면 빠진다', () => {
  const games = [game('pvp', { max_players: 4, has_online_coop: false, has_pvp: true }), game('neither', { max_players: 4, has_online_coop: false }), game('unknown', { max_players: 4, has_online_coop: null, has_pvp: null })];
  assert.deepEqual(ids(run(games, { n: 2 })), ['pvp']);
  assert.deepEqual(ids(run(games, { n: 1 })), ['neither', 'pvp', 'unknown']);
});

test('2명 이상: solo_mode story는 빠진다', () => {
  const games = [game('story', { max_players: 4, solo_mode: 'story' }), game('none', { max_players: 4, solo_mode: 'none' }), game('empty', { max_players: 4, solo_mode: null })];
  assert.deepEqual(ids(run(games, { n: 2 })), ['empty', 'none']);
  assert.deepEqual(ids(run(games, { n: 1 })), ['empty', 'none', 'story']);
});

test('이름으로 정한 제외 목록 (appid)', () => {
  assert.deepEqual([...EXCLUDED_APPIDS], [3213850, 3419430]);
  assert.deepEqual(ids(run([game('ok'), game('gogh', { steam_appid: '3213850' }), game('cat', { steam_appid: 3419430 })])), ['ok']);
});

test('최대 인원 상한: 2명 4, 3명 6, 4명 8, 5명 이상 16, 1명은 없음', () => {
  for (const [n, cap] of [[2, 4], [3, 6], [4, 8], [5, 16], [7, 16]]) {
    const games = [game('at', { max_players: cap }), game('over', { max_players: cap + 1 }), game('party', { max_players: 64, party_max: cap })];
    assert.deepEqual(ids(run(games, { n })), ['at', 'party'], `n=${n}`);
  }
  assert.deepEqual(ids(run([game('big', { max_players: 100 })], { n: 1 })), ['big']);
});

test('MAX_CAP은 peopleFit.ts와 같은 값', () => {
  const src = readFileSync(new URL('./peopleFit.ts', import.meta.url), 'utf8');
  const body = /const MAX_CAP[^=]*=\s*\{([^}]*)\}/.exec(src)[1];
  const theirs = Object.fromEntries([...body.matchAll(/(\d+)\s*:\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  assert.deepEqual({ ...MAX_CAP }, theirs);
});

test('인원이 바뀌면 순서가 바뀐다', () => {
  // 3명·4명 모두 가중치가 1인 게임들이라, 달라지는 건 시드에 섞인 n 때문
  const games = Array.from({ length: 12 }, (_, i) => game(`g${i}`, { max_players: 6 }));
  const order = (n) => run(games, { n }).items.map((g) => g.id);
  assert.notDeepEqual(order(3), order(4));
  assert.deepEqual(order(3), order(3));
});

test('최대 인원이 딱 맞는 게임이 더 자주 앞에 온다 (n+1이 그다음)', () => {
  const games = [game('exact', { max_players: 4 }), game('over1', { max_players: 5 }), game('other', { max_players: 8 })];
  const first = { exact: 0, over1: 0, other: 0 };
  for (let i = 0; i < 1000; i++) first[run(games, { seed: `seed-${i}` }).items[0].id]++;
  // 기대 비율 3 : 2 : 1
  assert.ok(first.exact > first.over1 && first.over1 > first.other, JSON.stringify(first));
  assert.ok(first.exact > 430 && first.other < 240, JSON.stringify(first));
});
