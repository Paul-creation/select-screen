import test from 'node:test';
import assert from 'node:assert/strict';
import { isPlayerRanked, byPlayers, rankByPlayers, POP_MIN_REVIEWS } from './playerRank.ts';
import { sortGames, NO_TAGS, EMPTY_QUERY } from './abSearch.ts';

const g = (id, current_players, review_total, heat_rank = null) => ({ id, current_players, review_total, heat_rank });

test('접속자가 있고 리뷰가 50개 이상이어야 순위에 든다', () => {
  assert.equal(POP_MIN_REVIEWS, 50);
  assert.equal(isPlayerRanked(g('a', 10, 50)), true);
  assert.equal(isPlayerRanked(g('a', 10, 49)), false);
  assert.equal(isPlayerRanked(g('a', 0, 5000)), false);
  assert.equal(isPlayerRanked(g('a', null, 5000)), false);
  assert.equal(isPlayerRanked(g('a', 10, null)), false);
});

test('접속자 많은 순 — 0명·리뷰 부족 게임은 빼지 않고 맨 뒤로', () => {
  const list = [g('zero', 0, 9000, 1), g('few', 5000, 10, 2), g('b', 300, 80, 9), g('a', 42000, 500, 5), g('c', 300, 80, 3)];
  assert.deepEqual(rankByPlayers(list).map((x) => x.id), ['a', 'c', 'b', 'zero', 'few']);
  assert.equal(rankByPlayers(list).length, list.length);
  assert.equal(list[0].id, 'zero'); // 원본은 그대로
});

test('순위 밖끼리는 기존 인기 순서(heat_rank), 없으면 받은 순서', () => {
  const list = [g('x', 0, 0, null), g('y', 0, 0, 7), g('z', 0, 0, 2), g('w', 0, 0, null)];
  assert.deepEqual(rankByPlayers(list).map((x) => x.id), ['z', 'y', 'x', 'w']);
  assert.equal(byPlayers(g('p', 0, 0), g('q', 0, 0)), 0);
});

test('/find sort=pop 과 같은 함수를 쓴다', () => {
  const list = [g('zero', 0, 9000, 1), g('b', 300, 80, 9), g('a', 42000, 500, 5)];
  const viaFind = sortGames(list, { ...EMPTY_QUERY, sort: 'pop' }, NO_TAGS).map((x) => x.id);
  assert.deepEqual(viaFind, rankByPlayers(list).map((x) => x.id));
  assert.deepEqual(viaFind, ['a', 'b', 'zero']);
});
