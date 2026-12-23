// 실행: npm test (Node 내장 테스트, .ts를 바로 불러온다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_QUERY } from './abSearch.ts';
import { findTitle, findLead, stripTitle } from './findText.ts';

const T = (p, other) => findTitle({ ...EMPTY_QUERY, ...p }, other);

test('조건을 문장 제목으로', () => {
  assert.equal(T({ n: 4, how: 'coop' }), '넷이서 같이 깨기 좋은 게임');
  assert.equal(T({ n: 2, how: 'pvp' }), '둘이서 서로 붙기 좋은 게임');
  assert.equal(T({ n: 4 }), '넷이서 하기 좋은 게임');
  assert.equal(T({ n: 4, genres: ['horror'] }), '넷이서 하기 좋은 공포 게임');
  assert.equal(T({ n: 3, how: 'coop', genres: ['horror', 'puzzle'] }), '셋이서 같이 깨기 좋은 공포·퍼즐 게임');
  assert.equal(T({ how: 'party' }), '왁자지껄 파티로 즐기기 좋은 게임');
  assert.equal(T({ genres: ['puzzle'] }), '퍼즐 게임');
  assert.equal(T({ kw: '치킨' }), '‘치킨’ 게임');
  assert.equal(T({ n: 1 }), '혼자서 하기 좋은 게임');
  assert.equal(T({ n: 6, nTo: 16 }), '6명 이상이 하기 좋은 게임');
  assert.equal(T({ n: 2, nTo: 4, how: 'coop' }), '2~4명이 같이 깨기 좋은 게임');
  assert.equal(T({ n: null, nTo: 4 }), '4명 이하로 하기 좋은 게임');
});

test('조건이 없으면 필터 유무로', () => {
  assert.equal(T({}), '전체 게임');
  assert.equal(T({}, true), '조건에 맞는 게임');
  assert.equal(T({ opts: ['free'] }, true), '조건에 맞는 게임');
});

test('결과 수는 실제 개수로 채운다', () => {
  assert.equal(findLead(1234, 3, true), '1,234개 중에 먼저 볼 3개부터. 셋 다 고른 이유가 달라.');
  assert.equal(findLead(40, 3, false), '40개 중에 먼저 볼 3개부터.');
  assert.equal(findLead(7, 0, false), '7개의 게임을 찾았어요.');
});

test('결과 중간 줄 제목', () => {
  assert.equal(stripTitle('넷이', 30000), '넷이 다 사도 3만 원 안 넘는 게임');
  assert.equal(stripTitle('둘이', 25000), '둘이 다 사도 25,000 원 안 넘는 게임');
});
