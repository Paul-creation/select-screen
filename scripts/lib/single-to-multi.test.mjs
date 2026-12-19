import test from 'node:test';
import assert from 'node:assert/strict';
import { isSingleOnlyNames, hasMultiIds, findNewMulti } from './single-to-multi.mjs';

test('싱글만 판정: Single-player만 있고 멀티 계열이 없을 때', () => {
  assert.equal(isSingleOnlyNames(['Single-player', 'Steam Cloud']), true);
  assert.equal(isSingleOnlyNames(['Single-player', 'Online Co-op']), false);
  assert.equal(isSingleOnlyNames(['Multi-player']), false);
  assert.equal(isSingleOnlyNames([]), false);
  assert.equal(isSingleOnlyNames(null), false);
});

test('지금 스팀 값에 싱글 말고 다른 플레이어 카테고리가 있으면 멀티', () => {
  assert.equal(hasMultiIds([2]), false);
  assert.equal(hasMultiIds([2, 1, 9]), true);
  assert.equal(hasMultiIds(undefined), false);
});

test('findNewMulti: 싱글만이던 게임 중 멀티가 생긴 것만, 못 받은 게임은 제외', () => {
  const rows = [
    { appid: '1', name: 'A', steam_categories: ['Single-player'] },
    { appid: '2', name: 'B', steam_categories: ['Single-player'] },
    { appid: '3', name: 'C', steam_categories: ['Single-player', 'Co-op'] },
    { appid: '4', name: 'D', steam_categories: ['Single-player'] },
  ];
  const items = [
    { appid: 1, success: 1, categories: { supported_player_categoryids: [2, 1, 9] } },
    { appid: 2, success: 1, categories: { supported_player_categoryids: [2] } },
    { appid: 3, success: 1, categories: { supported_player_categoryids: [2, 1] } },
    { appid: 4, success: 15 },
  ];
  const r = findNewMulti(rows, items);
  assert.deepEqual(r.map((x) => x.appid), ['1']);
  assert.deepEqual(r[0].steam, ['Single-player', 'Multi-player', 'Co-op']);
});
