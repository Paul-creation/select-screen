// 실행: npm test — 매주 갱신 요약
import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyMessage } from './weekly-message.mjs';

const game = (i) => ({ name: `게임${i}`, steam_appid: String(i), min_players: 2, max_players: 4 });

test('추가·실패·못 본 수와 어긋난·빈 게임을 적는다', () => {
  const text = weeklyMessage({ bulk: { added: 3, failed: 2, unseen: 40 }, coop: null, check: { wrong: [{ game: game(1), fix: { max_players: 3, min_players: 3 } }], ambiguous: [], blank: [{ game: game(2) }] } });
  assert.match(text, /판매 순위: 추가 3 · 실패 2 · 시간 초과로 못 본 40/);
  assert.match(text, /협동 신작: 기록 없음/);
  assert.match(text, /게임1 \(1\): DB 2~4 → 3~3/);
  assert.match(text, /최대 인원이 빔 1개/);
});
test('길어도 디스코드 한도를 넘지 않는다', () => {
  const rows = Array.from({ length: 50 }, (_, i) => ({ game: { ...game(i), name: 'x'.repeat(150) }, values: [8] }));
  assert.ok(weeklyMessage({ check: { wrong: [], ambiguous: rows, blank: rows.map(({ game }) => ({ game })) } }).length <= 2000);
});
