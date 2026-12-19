import test from 'node:test';
import assert from 'node:assert/strict';
import { savePick, loadPick, clearPick, rememberLast, withPickParam, PICK_TTL_MS } from './pickSession.ts';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const sample = (at) => ({ id: 'abc', cond: { n: 4, mood: 'laugh' }, result: { picks: [{ id: 'g1' }, { id: 'g2' }, { id: 'g3' }] }, shown: ['g1', 'g2', 'g3'], at });

test('저장한 것을 같은 id로 그대로 불러온다', () => {
  const s = mem(); savePick(s, sample(1000));
  const p = loadPick(s, 'abc', 2000);
  assert.deepEqual(p.result.picks.map((x) => x.id), ['g1', 'g2', 'g3']);
  assert.equal(p.cond.n, 4);
});
test('다른 id는 null', () => { const s = mem(); savePick(s, sample(1000)); assert.equal(loadPick(s, 'zzz', 2000), null); });
test('30분이 지나면 null, 딱 30분은 유효', () => {
  const s = mem(); savePick(s, sample(1000));
  assert.ok(loadPick(s, 'abc', 1000 + PICK_TTL_MS));
  assert.equal(loadPick(s, 'abc', 1000 + PICK_TTL_MS + 1), null);
});
test('깨진 값·모양이 다른 값은 null', () => {
  const s = mem(); s.setItem('ss_ai_pick', '{oops'); assert.equal(loadPick(s, 'abc'), null);
  s.setItem('ss_ai_pick', JSON.stringify({ id: 'abc', at: Date.now(), result: {}, shown: [] })); assert.equal(loadPick(s, 'abc'), null);
});
test('clearPick 뒤에는 null', () => { const s = mem(); savePick(s, sample(1000)); clearPick(s); assert.equal(loadPick(s, 'abc', 1500), null); });
test('rememberLast는 누른 카드 id를 덧붙인다', () => {
  const s = mem(); const now = Date.now(); savePick(s, sample(now)); rememberLast(s, 'abc', 'g2');
  assert.equal(loadPick(s, 'abc', now + 1).lastId, 'g2');
});
test('withPickParam: 붙이기·바꾸기·떼기, 다른 파라미터와 해시 유지', () => {
  assert.equal(withPickParam('/', 'x1'), '/?pick=x1');
  assert.equal(withPickParam('/?a=1#top', 'x1'), '/?a=1&pick=x1#top');
  assert.equal(withPickParam('/?pick=old&a=1', 'x2'), '/?pick=x2&a=1');
  assert.equal(withPickParam('/?pick=x1', null), '/');
  assert.equal(withPickParam('/?pick=x1&a=1', null), '/?a=1');
});
