// 실행: npm test — 소개문 인원 대조 판정과 SQL
import test from 'node:test';
import assert from 'node:assert/strict';
import { comparePlayers, judgeGames, fixSql, parseIntro } from './players-check.mjs';

const game = (o = {}) => ({ id: 'a', name: 'G', steam_appid: '1', min_players: 2, max_players: 4, party_max: null, ...o });
const intro = (short, categoryIds = [1, 9, 38]) => ({ short, full: '', categoryIds });

test('고정 인원인데 DB가 2~4면 최소·최대 모두 틀림', () => {
  const r = comparePlayers(game(), intro('Work together as a 3-player co-op team.'));
  assert.equal(r.kind, 'wrong');
  assert.deepEqual(r.fix, { max_players: 3, min_players: 3 });
  assert.equal(comparePlayers(game({ min_players: 3, max_players: 3, party_max: 3 }), intro('Work together as a 3-player co-op team.')).kind, 'match');
});
test('싱글 플레이가 있으면 최소 인원은 안 건드림', () => {
  assert.equal(comparePlayers(game({ min_players: 1, max_players: 2 }), intro('A 2-player co-op puzzle.', [2, 9])).kind, 'match');
});
test('범위가 분명하면 틀림, 그냥 "N players"·서버 문장은 애매', () => {
  assert.equal(comparePlayers(game(), intro('A game for 1-8 players.')).fix.max_players, 8);
  assert.equal(comparePlayers(game(), intro('Six 6 players appear in it.')).kind, 'ambiguous');
  assert.equal(comparePlayers(game(), intro('Up to 6 players with dedicated servers.')).kind, 'ambiguous');
});
test('"친구 N명"은 N·N+1 모두 일치', () => {
  assert.equal(comparePlayers(game(), intro('Play with up to 3 friends.')).kind, 'match');
});
test('숫자가 없으면 none, 빈 인원은 blank에 모음', () => {
  const res = judgeGames([game({ max_players: null, has_online_coop: true })], new Map([['1', intro('A cozy game.')]]));
  assert.equal(res.none.length, 1);
  assert.equal(res.blank.length, 1);
});
test('SQL은 한 줄이고 확인한 값이 그대로인 행만 바꾼다', () => {
  const sql = fixSql([{ game: game(), fix: { max_players: 3, min_players: 3 } }]);
  assert.ok(!sql.includes('\n'));
  assert.match(sql, /\('a'::uuid,3,3,null::int,4\)/);
  assert.match(sql, /g\.max_players is not distinct from v\.old_max;$/);
  assert.equal(fixSql([]), '');
});
test('GetItems BBCode 소개문을 문장으로', () => {
  const r = parseIntro({ basic_info: { short_description: 's' }, full_description_bbcode: '[h2]Co-op[/h2][p]Up to 4 players[/p][url=x]more[/url]' });
  assert.match(r.full, /Co-op\n\s*Up to 4 players\n/);
});
