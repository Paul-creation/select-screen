// 실행: npm test — 찾기·알아서 골라줘의 Steam 평가 표기
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE_COLOR, reviewLabel, hasReviewFields } from './reviewGrade.ts';

test('등급과 %가 다 있으면 "등급 %"와 등급 색, 리뷰 수가 있으면 말풍선', () => {
  assert.deepEqual(reviewLabel({ review_summary: '매우 긍정적', review_percent: 94, review_total: 1442 }), {
    text: '매우 긍정적 94%', color: GRADE_COLOR.good, tip: 'Steam 리뷰 1,442개 중 94%가 추천',
  });
  assert.equal(reviewLabel({ review_summary: '복합적', review_percent: 55 }).tip, null);
});

test('등급만 없으면 %가 있어도 평가 없음 — 등급을 지어내지 않는다', () => {
  assert.deepEqual(reviewLabel({ review_percent: 93, review_total: 20 }), { text: 'Steam 평가 없음', color: null, tip: null });
  assert.equal(reviewLabel({ review_summary: '긍정적' }).text, 'Steam 평가 없음');
});

test('둘 다 없으면 평가 없음', () => {
  assert.equal(reviewLabel({}).text, 'Steam 평가 없음');
  assert.equal(reviewLabel({ review_summary: null, review_percent: null, review_total: null }).text, 'Steam 평가 없음');
});

test('출시 예정은 평가 자리를 그리지 않는다', () => {
  assert.equal(reviewLabel({ release_status: 'coming_soon', review_summary: '긍정적', review_percent: 90 }), null);
});

test('예전 캐시 결과(평가 칸 자체가 없음)는 줄을 숨기고, 칸이 비어 있기만 하면 평가 없음', () => {
  assert.equal(hasReviewFields({ id: 'a', name: '게임', reason: '' }), false);
  assert.equal(hasReviewFields({ review_summary: null, review_percent: null, review_total: null }), true);
});
