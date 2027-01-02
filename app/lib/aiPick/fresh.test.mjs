// 실행: npm test (AI 호출은 mock)
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshWindow, choosePicks, apiFailReason } from './validate.ts';
import { isFreshRelease } from '../pot/potPick.ts';

const TODAY = '2027-01-02';
const game = (extra = {}) => ({ min_players: 1, max_players: 4, has_online_coop: true, release_date: '2026-06-01', review_total: 1000, review_percent: 95, entry_barrier: '낮음', ...extra });

test('신작 기준: 12개월·리뷰 500~5,000·긍정 90%(5명 이상 85%)·진입장벽 높음 제외', () => {
  assert.equal(isFreshRelease(game(), 4, TODAY), true);
  assert.equal(isFreshRelease(game(), null, TODAY), true);
  for (const bad of [{ release_date: '2026-01-01' }, { release_date: '2027-02-01' }, { release_date: null }, { review_total: 499 }, { review_total: 5001 }, { entry_barrier: '높음' }]) {
    assert.equal(isFreshRelease(game(bad), 4, TODAY), false, JSON.stringify(bad));
  }
  assert.equal(isFreshRelease(game({ release_date: '2026-01-02', review_total: 500 }), 4, TODAY), true);
  assert.equal(isFreshRelease(game({ review_percent: 86 }), 4, TODAY), false);
  assert.equal(isFreshRelease(game({ review_percent: 86, max_players: 8 }), 5, TODAY), true);
});

test('2명 이상: 같이 할 수 있는 신작만', () => {
  const no = (extra, n = 4) => assert.equal(isFreshRelease(game(extra), n, TODAY), false, JSON.stringify(extra));
  no({ max_players: null }); // 최대 인원 모름
  no({ has_online_coop: false, has_local_coop: true }); // 로컬 전용
  no({ max_players: 3 }); // 고른 인원이 최대 초과
  no({ min_players: 5, max_players: 8 }); // 최소 미달
  no({ max_players: 9 }); // MAX_CAP(4명은 8) 초과
  no({ max_players: 5 }, 2); // MAX_CAP(2명은 4) 초과
  no({ max_players: 17 }, 5);
  assert.equal(isFreshRelease(game({ max_players: 16 }), 5, TODAY), true);
  assert.equal(isFreshRelease(game({ has_online_coop: false, has_pvp: true }), 4, TODAY), true);
  assert.equal(isFreshRelease(game({ max_players: 32, party_max: 4 }), 4, TODAY), true); // party_max가 우선
});

test('1명이거나 인원을 안 고르면 그대로 통과', () => {
  for (const extra of [{ max_players: null }, { has_online_coop: false }, { max_players: 64 }]) {
    assert.equal(isFreshRelease(game(extra), 1, TODAY), true);
    assert.equal(isFreshRelease(game(extra), null, TODAY), true);
  }
});

const ranked = Array.from({ length: 80 }, (_, i) => `g${i}`);

test('신작이 충분하면 신작만, 최대 30개', () => {
  assert.deepEqual(freshWindow(ranked, ['g50', 'g60', 'g70'], []), { ids: ['g50', 'g60', 'g70'], required: [], widened: false });
  assert.equal(freshWindow(ranked, ranked.slice(10, 60), []).ids.length, 30);
});

test('신작이 모자라면 전부 넣고 나머지는 지금 방식으로, 보여준 것은 뺀다', () => {
  const w = freshWindow(ranked, ['g50', 'g60'], ['g60', 'g0']);
  assert.deepEqual(w.required, ['g50']);
  assert.equal(w.ids[0], 'g50');
  assert.equal(w.ids.length, 30);
  assert.equal(new Set(w.ids).size, 30);
  assert.ok(!w.ids.includes('g0') && !w.ids.includes('g60'));
});

test('신작이 없으면 지금 방식 그대로', () => {
  assert.deepEqual(freshWindow(ranked, [], []), { ids: ranked.slice(0, 30), required: [], widened: false });
});

const C = ['new', 'a', 'b', 'c'].map((id) => ({ id, max_players: 4 }));
const answer = (...x) => async () => JSON.stringify({ picks: x.map((id) => ({ id, reason: '이유' })) });

test('AI가 필수 신작을 빼면 걸러지고 기본 결과는 신작이 먼저', async () => {
  const dropped = await choosePicks(answer('a', 'b', 'c'), C, 4, 100, 3, ['new']);
  assert.equal(dropped.why, 'validate');
  assert.deepEqual(dropped.picks.map((p) => p.id), ['new', 'a', 'b']);
  const kept = await choosePicks(answer('a', 'new', 'c'), C, 4, 100, 3, ['new']);
  assert.equal(kept.fallback, false);
});

test('400은 오류 문구로 나눈다', () => {
  assert.equal(apiFailReason(400, '400 {"error":{"message":"Your credit balance is too low to access the Anthropic API."}}'), 'api_400_credit');
  assert.equal(apiFailReason(400, 'You have reached your specified API usage limits.'), 'api_400_limit');
  assert.equal(apiFailReason(400, 'messages: at least one message is required'), 'api_400_other');
  assert.equal(apiFailReason(400, undefined), 'api_400_other');
  assert.equal(apiFailReason(529, 'credit balance'), 'api_529');
});
