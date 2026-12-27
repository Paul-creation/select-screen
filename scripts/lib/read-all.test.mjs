import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAll } from './read-all.mjs';

// 서버가 Max rows만큼만 주는 가짜 쿼리
function fake(total, maxRows, log = []) {
  return () => ({
    order(col) { log.push(col); return this; },
    range(from, to) {
      const end = Math.min(total, to + 1, from + maxRows);
      return Promise.resolve({ data: Array.from({ length: Math.max(0, end - from) }, (_, i) => from + i), error: null });
    },
  });
}

test('1,000개·Max rows를 넘는 목록도 끝까지 읽는다', async () => {
  const { data } = await readAll(fake(4321, 2000));
  assert.equal(data.length, 4321);
  assert.equal(new Set(data).size, 4321);
});
test('Max rows가 페이지 크기보다 작아도 빠짐없이 읽는다', async () => {
  assert.equal((await readAll(fake(2500, 700))).data.length, 2500);
});
test('마지막 정렬 키를 덧붙인다', async () => {
  const log = [];
  await readAll(fake(1, 1000, log), { orderBy: 'steam_appid' });
  assert.equal(log[0], 'steam_appid');
});
test('중간에 오류가 나면 일부만 돌려주지 않는다', async () => {
  let n = 0;
  const build = () => ({ order() { return this; }, range: () => Promise.resolve(n++ ? { data: null, error: { message: 'x' } } : { data: [1], error: null }) });
  assert.deepEqual(await readAll(build), { data: null, error: { message: 'x' } });
});
