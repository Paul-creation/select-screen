import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStatRows, shouldRecord, clip01, makeSeen, countStat, screenSeen, chunkRows, kstDay, summarizeStats, rateText, STATS_MAX_ROWS } from './findStats.ts';

const ID = '123e4567-e89b-12d3-a456-426614174000';
const row = (o = {}) => ({ place: 'find', game_id: ID, rank: 1, role: 'best', sort: 'fit', n: 4, how: 'coop', shown: 1, clicked: 0, compared: 0, ...o });
const parse = (o) => parseStatRows({ rows: [row(o)] });

test('값 검사: 정해진 값과 범위만 통과', () => {
  assert.equal(parse({}).length, 1);
  assert.equal(parse({ place: 'winter_sale', rank: 60, role: '', sort: '', n: 0, how: '' }).length, 1);
  for (const bad of [{ place: 'home' }, { game_id: 'x' }, { rank: 0 }, { rank: 25 }, { place: 'winter_sale', rank: 61 }, { rank: 1.5 }, { rank: '1' },
    { role: 'top' }, { sort: 'name' }, { how: 'x' }, { n: -1 }, { n: 17 }, { n: null }]) assert.equal(parse(bad), null, JSON.stringify(bad));
  for (const bad of [null, {}, { rows: [] }, { rows: 'a' }, { rows: [null] }]) assert.equal(parseStatRows(bad), null);
  assert.equal(parseStatRows({ rows: Array.from({ length: STATS_MAX_ROWS + 1 }, () => row()) }), null);
  assert.equal(parseStatRows({ rows: [row(), row({ rank: 99 })] }), null);
});

test('정해지지 않은 칸은 저장할 줄에 남지 않는다', () => {
  assert.deepEqual(Object.keys(parse({ ip: '1.1.1.1', q: '검색어' })[0]).sort(), ['clicked', 'compared', 'game_id', 'how', 'n', 'place', 'rank', 'role', 'shown', 'sort']);
});

test('숫자는 0 또는 1로 자른다', () => {
  assert.deepEqual([0, 1, 5, -3, '9', 'a', undefined, null, 0.5].map(clip01), [0, 1, 1, 0, 1, 0, 0, 0, 0]);
  const [r] = parse({ shown: 1000, clicked: 50, compared: -1 });
  assert.deepEqual([r.shown, r.clicked, r.compared], [1, 1, 0]);
  assert.deepEqual(parse({ shown: 0 }), []);
});

test('같은 게임 중복 보임: 한 요청 안의 같은 줄은 1로 합치고, 화면에서는 조건마다 한 번', () => {
  const rows = parseStatRows({ rows: [row(), row(), row({ shown: 0, clicked: 1 })] });
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].shown, rows[0].clicked], [1, 1]);
  const first = makeSeen();
  assert.ok(first('n=4', 'a'));
  assert.ok(!first('n=4', 'a'));
  assert.ok(first('n=4', 'b'));
  assert.ok(first('n=2', 'a'));
  assert.ok(!first('n=4', 'a'));
});

test('빠른 클릭·비교: 아직 안 센 게임이면 보임도 같이 1, 이미 셌으면 다시 안 센다', () => {
  const seen = makeSeen();
  assert.deepEqual(countStat(seen, 'c', 'a', 'clicked'), { shown: 1, clicked: 1, compared: 0 });
  assert.equal(countStat(seen, 'c', 'a', 'shown'), null);
  assert.deepEqual(countStat(seen, 'c', 'a', 'compared'), { shown: 0, clicked: 0, compared: 1 });
  assert.deepEqual(countStat(seen, 'c', 'b', 'compared'), { shown: 1, clicked: 0, compared: 1 });
  assert.deepEqual(countStat(seen, 'c', 'd', 'shown'), { shown: 1, clicked: 0, compared: 0 });
  assert.deepEqual(countStat(seen, 'c', 'd', 'clicked'), { shown: 0, clicked: 1, compared: 0 });
});

test('뒤로 와서 같은 카드를 다시 봐도 보임은 한 번', () => {
  // 화면이 새로 그려져도(상세 → 뒤로) 모듈의 screenSeen 하나를 계속 쓴다
  assert.equal(countStat(screenSeen, 'find|back', 'a', 'shown').shown, 1);
  assert.equal(countStat(screenSeen, 'find|back', 'a', 'shown'), null);
  assert.equal(countStat(screenSeen, 'find|back', 'a', 'clicked').shown, 0);
});

test('저장 대상: 운영자·프리뷰·로컬·봇·다른 사이트 제외', () => {
  const ok = { vercelEnv: 'production', origin: 'https://select-screen.com', host: 'select-screen.com', userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36', admin: false };
  assert.ok(shouldRecord(ok));
  for (const o of [{ admin: true }, { vercelEnv: 'preview' }, { vercelEnv: undefined }, { userAgent: 'Googlebot/2.1' }, { userAgent: 'Mozilla/5.0 HeadlessChrome/140' },
    { userAgent: '' }, { origin: null }, { origin: 'https://evil.example.com' }, { origin: 'null' }, { host: null }]) assert.ok(!shouldRecord({ ...ok, ...o }), JSON.stringify(o));
});

test('한국 날짜, 60줄씩 나누기', () => {
  assert.equal(kstDay(Date.parse('2026-12-23T14:59:59Z')), '2026-12-23');
  assert.equal(kstDay(Date.parse('2026-12-23T15:00:00Z')), '2026-12-24');
  assert.deepEqual(chunkRows(Array.from({ length: 130 }, (_, i) => i)).map((c) => c.length), [60, 60, 10]);
});

test('집계와 비율', () => {
  const s = summarizeStats([
    { game_id: 'a', rank: 2, role: '', shown: 10, clicked: 1, compared: 0 },
    { game_id: 'b', rank: 1, role: 'best', shown: 40, clicked: 5, compared: 2 },
    { game_id: 'a', rank: 1, role: 'gem', shown: 25, clicked: 7, compared: 0 },
  ]);
  assert.deepEqual(s.roles.map((r) => r.key), ['best', 'gem', '']);
  assert.deepEqual(s.ranks.map((r) => [r.key, r.shown, r.clicked]), [[1, 65, 12], [2, 10, 1]]);
  assert.deepEqual(s.games.map((r) => [r.key, r.clicked]), [['a', 8], ['b', 5]]);
  assert.equal(rateText({ shown: 29, clicked: 29 }), '아직 적음');
  assert.equal(rateText({ shown: 30, clicked: 3 }), '10.0%');
});
