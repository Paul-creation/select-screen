import test from 'node:test';
import assert from 'node:assert/strict';
import { peopleTotal, peopleTotalLabel } from './peopleTotal.ts';

test('현재가 × 인원: 둘이·셋이·넷이·다섯이', () => {
  assert.equal(peopleTotalLabel({}, 5340, 4), '넷이 ₩21,360');
  assert.equal(peopleTotalLabel({}, 5340, 2), '둘이 ₩10,680');
  assert.equal(peopleTotalLabel({}, 5340, 3), '셋이 ₩16,020');
  assert.equal(peopleTotalLabel({}, 5340, 5), '다섯이 ₩26,700');
  assert.deepEqual(peopleTotal({}, 28000, 4), { word: '넷이', total: 112000 });
});

test('무료·가격 없음·출시 예정·가격 유형(월 구독)은 합계를 뺀다', () => {
  assert.equal(peopleTotalLabel({ is_free: true }, 0, 4), null);
  assert.equal(peopleTotalLabel({}, null, 4), null);
  assert.equal(peopleTotalLabel({}, undefined, 4), null);
  assert.equal(peopleTotalLabel({}, 0, 4), null);
  assert.equal(peopleTotalLabel({ release_status: 'coming_soon' }, 12000, 4), null);
  assert.equal(peopleTotalLabel({ price_type: 'subscription' }, 12000, 4), null);
});

test('모르는 인원은 합계 없음', () => {
  assert.equal(peopleTotalLabel({}, 5000, 1), null);
  assert.equal(peopleTotalLabel({}, 5000, 6), null);
});
