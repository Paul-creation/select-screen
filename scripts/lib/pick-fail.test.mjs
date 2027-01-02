// 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readPickLog, pickFailLine } from './pick-fail.mjs';

const ok = { fallback: false, fallback_reason: null };
const bad = (fallback_reason) => ({ fallback: true, fallback_reason });

test('실패 수와 이유별 개수 — few는 실패로 안 셈', () => {
  assert.equal(
    pickFailLine([ok, ok, bad('timeout'), bad('api_400_credit'), bad('api_400_credit'), bad('few'), bad(null)]),
    '🎲 알아서 골라줘 AI 실패 4번 / 전체 7번 (api_400_credit 2 · timeout 1 · 이유 없음 1)',
  );
  assert.equal(pickFailLine([]), '🎲 알아서 골라줘 AI 실패 0번 / 전체 0번');
});

test('조회가 오류를 주거나 던져도 한 줄은 나온다', async () => {
  const failing = { from: () => { throw new Error('x'); } };
  const q = { select: () => q, eq: () => q, gte: () => q, order: () => q, range: async () => ({ data: null, error: { message: 'x' } }) };
  for (const db of [failing, { from: () => q }]) {
    assert.match(pickFailLine(await readPickLog(db, '2027-01-01')), /확인 불가/);
  }
});
