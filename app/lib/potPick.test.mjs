// 실행: npm test (Node 내장 테스트, .ts를 바로 불러온다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { potPick } from './pot/potPick.ts';

const TODAY = '2026-12-27';
const game = (id, extra = {}) => ({
  id, steam_appid: null, min_players: 1, max_players: 8, party_max: null, release_status: 'released',
  release_date: '2026-06-01', review_total: 1000, review_positive_percent: 95, hidden: false, ...extra,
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
