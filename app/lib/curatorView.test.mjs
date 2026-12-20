// 실행: npm test — 계정 프로필 페이지 묶기·날짜·필터·정렬
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByPost, groupByGame, newsOf, dateLabel, filterSortEntries } from './curatorView.ts';

const vis = new Map([['g1', '게임1'], ['g2', '게임2'], ['g3', '게임3']]);
const P = (id, game_id, post_url, posted_at, extra = {}) => ({ id, game_id, post_url, post_type: 'single', posted_at, ...extra });

test('게시물별: 최신순, 제목은 post_title → 게임 이름 → 모음', () => {
  const posts = [P('a', 'g1', 'u1', '2026-10-04T00:00:00Z'), P('b', 'g2', 'u2', '2026-10-03T00:00:00Z'), P('c', 'g3', 'u2', '2026-10-03T00:00:00Z'), P('d', 'g1', 'u3', '2026-09-01T00:00:00Z', { post_title: '협동 추천' })];
  const s = groupByPost(posts, vis);
  assert.deepEqual(s.map((x) => [x.key, x.title, x.gameIds.length]), [['u1', '게임1', 1], ['u2', '게임 2개 모음', 2], ['u3', '협동 추천', 1]]);
});

test('보이지 않는 게임만 있는 게시물은 빠진다', () => {
  assert.equal(groupByPost([P('a', 'zz', 'u1', '2026-10-04T00:00:00Z')], vis).length, 0);
});

test('게임별: 게시물이 여러 개면 링크 여러 개, 최신 게시물 순', () => {
  const e = groupByGame([P('a', 'g1', 'u1', '2026-10-04T00:00:00Z'), P('b', 'g2', 'u2', '2026-10-03T00:00:00Z'), P('c', 'g2', 'u3', '2026-09-01T00:00:00Z')], vis);
  assert.deepEqual(e.map((x) => [x.gameId, x.posts.length]), [['g1', 1], ['g2', 2]]);
});

test('날짜: 올해는 월·일만, 다른 해는 연도 포함, 한국 시간 기준', () => {
  const now = new Date('2026-10-24T00:00:00Z');
  assert.equal(dateLabel('2026-10-04T00:00:00Z', now), '10월 4일');
  assert.equal(dateLabel('2026-10-03T16:00:00Z', now), '10월 4일');
  assert.equal(dateLabel('2025-10-04T00:00:00Z', now), '2025년 10월 4일');
});

test('필터 겹치기·정렬', () => {
  const f = { g1: { discount: 0, multi: true, soon: false, reviewPercent: 90, reviewTotal: 10 }, g2: { discount: 50, multi: true, soon: false, reviewPercent: 80, reviewTotal: 5 }, g3: { discount: 70, multi: false, soon: true, reviewPercent: 0, reviewTotal: 0 } };
  const e = ['g1', 'g2', 'g3'].map((gameId) => ({ gameId, postedAt: '', posts: [] }));
  const facts = (x) => f[x.gameId];
  assert.deepEqual(filterSortEntries(e, facts, ['sale', 'multi'], 'recent').map((x) => x.gameId), ['g2']);
  assert.deepEqual(filterSortEntries(e, facts, [], 'discount').map((x) => x.gameId), ['g3', 'g2', 'g1']);
  assert.deepEqual(filterSortEntries(e, facts, [], 'review').map((x) => x.gameId), ['g1', 'g2', 'g3']);
});

test('게시물 종류(post_type)와 제목 유무: collection이 하나라도 있으면 모음집, 제목 없으면 titled false', () => {
  const posts = [P('a', 'g1', 'u1', '2026-10-04T00:00:00Z'), P('b', 'g2', 'u2', '2026-10-03T00:00:00Z', { post_type: 'collection', post_title: '모음' }), P('c', 'g3', 'u2', '2026-10-03T00:00:00Z', { post_type: 'collection' })];
  const s = groupByPost(posts, vis);
  assert.deepEqual(s.map((x) => [x.key, x.postType, x.titled]), [['u1', 'single', false], ['u2', 'collection', true]]);
});

test('모음집: 같은 게시물 안은 position 오름차순(없으면 맨 뒤), 소개는 있는 행에서', () => {
  const posts = [
    P('a', 'g1', 'u1', '2026-10-04T00:00:00Z', { post_type: 'collection', position: 3 }),
    P('b', 'g2', 'u1', '2026-10-04T00:00:00Z', { post_type: 'collection', position: 1, collection_intro: ' 소개 ' }),
    P('c', 'g3', 'u1', '2026-10-04T00:00:00Z', { post_type: 'collection' }),
  ];
  const s = groupByPost(posts, vis)[0];
  assert.deepEqual(s.gameIds, ['g2', 'g1', 'g3']);
  assert.equal(s.intro, '소개');
  assert.equal(groupByPost([P('x', 'g1', 'u9', '2026-10-04T00:00:00Z')], vis)[0].intro, '');
});

test('item_note: 게임별로 모아 공백을 다듬고 비면 넣지 않는다', () => {
  const s = groupByPost([P('a', 'g1', 'u1', '2026-10-04T00:00:00Z', { item_note: ' 한 줄 ' }), P('b', 'g2', 'u1', '2026-10-04T00:00:00Z', { item_note: '  ' })], vis)[0];
  assert.deepEqual(s.notes, { g1: '한 줄' });
});

test('뉴스(game_id 없음): 게임 묶음에서는 빠지고 뉴스 카드로만, 같은 게시물은 한 장·최신순', () => {
  const N = (id, url, at, title) => ({ id, game_id: null, post_url: url, post_type: 'news', posted_at: at, post_title: title });
  const posts = [P('a', 'g1', 'u1', '2026-10-04T00:00:00Z'), N('n1', 'x1', '2026-12-01T00:00:00Z', '신작 소식'), N('n2', 'x2', '2026-12-05T00:00:00Z', '발표')];
  assert.deepEqual(groupByPost(posts, vis).map((x) => x.key), ['u1']);
  assert.deepEqual(groupByGame(posts, vis).map((x) => x.gameId), ['g1']);
  assert.deepEqual(newsOf(posts).map((x) => [x.key, x.title]), [['x2', '발표'], ['x1', '신작 소식']]);
});
