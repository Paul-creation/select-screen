// 실행: npm test — 새 게임 리뷰 조회(GetItems), 큐레이터 경로의 실패 건너뛰기
import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchReviewSummary } from './review-fetch.mjs';
import { SteamLimitError } from './steam.mjs';

const body = { response: { store_items: [{ appid: 1, id: 1, success: 1, reviews: { summary_filtered: { review_count: 5, percent_positive: 80, review_score_label: 'Positive' } } }] } };

test('GetItems 값을 돌려준다 (appreviews는 안 부름)', async () => {
  let url;
  const get = async (u) => { url = u; return body; };
  assert.deepEqual(await fetchReviewSummary('1', { get }), { total_reviews: 5, positive_percent: 80, review_score_desc: 'Positive' });
  assert.match(url, /IStoreBrowseService\/GetItems/);
});

test('리뷰가 없으면 undefined', async () => {
  assert.equal(await fetchReviewSummary('2', { get: async () => body }), undefined);
});

test('큐레이터: 조회가 실패하면 재시도 없이 null', async () => {
  const opts = [];
  const get = async (url, o) => { opts.push(o); throw new SteamLimitError('막힘'); };
  assert.equal(await fetchReviewSummary('1', { curator: true, get }), null);
  assert.deepEqual(opts, [{ waits: [], gapMs: 1000 }]);
});

test('일반 경로: 실패하면 그대로 던진다', async () => {
  const get = async () => { throw new SteamLimitError('막힘'); };
  await assert.rejects(fetchReviewSummary('1', { get }), SteamLimitError);
});
