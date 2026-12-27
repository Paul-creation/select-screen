// 실행: npm test (Node 내장 테스트, .ts를 바로 불러온다)
import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_QUERY, NO_TAGS, SORTS, parseQuery, sortGames, sortOf, qualifies, fitBreakdown, isRising, isEmptyQuery } from './abSearch.ts';
import { rankFind, rolesApply, isHiddenGem, buildStrip, pickDistinct, showBundles, BUNDLES, ROLE_LABEL } from './findRank.ts';
import { FIT_WEIGHTS, STRIP } from './findConst.ts';

const NOW = new Date('2026-12-23T03:00:00Z');
const P = (s) => parseQuery(new URLSearchParams(s));
let seq = 0;
// 기본: 스팀 게임, 리뷰 5000개·긍정 90%(숨은 명작도 신작도 아님), 4인 온라인 협동
const mk = (o = {}) => ({ id: `g${String(++seq).padStart(3, '0')}`, name: 'x', steam_appid: '1', review_total: 5000, review_percent: 90, min_players: 1, max_players: 4, has_online_coop: true, current_players: 1000, ...o });
const ids = (r) => r.games.map((g) => g.id);

test('자격 심사: 스팀 리뷰 50개 미만·긍정 70% 미만은 불통과', () => {
  assert.equal(qualifies(mk({ review_total: 49 })), false);
  assert.equal(qualifies(mk({ review_total: 50, review_percent: 70 })), true);
  assert.equal(qualifies(mk({ review_percent: 69 })), false);
  assert.equal(qualifies(mk({ review_total: undefined, review_percent: undefined })), false); // 스팀인데 리뷰 정보가 없음
});

test('자격 심사: 스팀 게임이 아니라 리뷰가 없는 게임은 심사에서 제외', () => {
  assert.equal(qualifies(mk({ steam_appid: null, review_total: undefined, review_percent: undefined })), true);
  assert.equal(qualifies(mk({ steam_appid: undefined, review_total: 3, review_percent: 10 })), true);
});

test('자격 심사: 불통과 게임은 점수가 높아도 통과한 게임 뒤 — 목록에서 빠지지 않는다 (잘 맞는 순·뜨는 순)', () => {
  const bad = mk({ review_total: 10, max_players: 4, trend_score: 99 }); // 인원 딱 맞고 뜨는 점수도 높지만 리뷰 10개
  const ok = [1, 2, 3].map((i) => mk({ max_players: 16, trend_score: i }));
  const list = [bad, ...ok];
  const q = { ...EMPTY_QUERY, n: 4, sort: 'fit' };
  const fit = sortGames(list, q, NO_TAGS, NOW);
  assert.equal(fit.length, 4);
  assert.equal(fit[3].id, bad.id);
  const hot = sortGames(list, { ...EMPTY_QUERY, sort: 'hot' }, NO_TAGS, NOW);
  assert.equal(hot.length, 4);
  assert.equal(hot[3].id, bad.id);
  assert.deepEqual(hot.slice(0, 3).map((g) => g.trend_score), [3, 2, 1]);
});

test('점수 비중: 인원 0.45 · 품질 0.25 · 방식 0.20 · 인기 0.10, 인기는 접속자 로그값', () => {
  assert.deepEqual(FIT_WEIGHTS, { players: 0.45, quality: 0.25, how: 0.20, pop: 0.10 });
  const q = { ...EMPTY_QUERY, n: 4, how: 'coop' };
  const top = fitBreakdown(mk({ max_players: 4, review_total: 100000, review_percent: 100, current_players: 100000 }), q, NO_TAGS);
  assert.equal(top.players, 1); assert.equal(top.how, 1); assert.equal(top.pop, 1);
  assert.ok(top.quality > 0.99);
  assert.ok(Math.abs(top.total - 1) < 0.01);
  const pop = (cp) => fitBreakdown(mk({ current_players: cp }), q, NO_TAGS).pop;
  assert.equal(pop(undefined), 0); assert.equal(pop(0), 0);
  assert.ok(pop(100) < pop(1000) && pop(1000) < pop(10000));
  assert.ok(Math.abs(pop(1000) - 0.6) < 1e-9);
  // heat_rank는 점수에 영향을 주지 않는다
  assert.equal(fitBreakdown(mk({ heat_rank: 1 }), q, NO_TAGS).total, fitBreakdown(mk({ heat_rank: 900 }), q, NO_TAGS).total);
  // 한국어 지원 없음은 작은 감점
  assert.ok(fitBreakdown(mk({ no_korean: true }), q, NO_TAGS).total < fitBreakdown(mk(), q, NO_TAGS).total);
});

// 역할 시험용 후보 — 인원 4명, 협동
const Q4 = { ...EMPTY_QUERY, n: 4, how: 'coop', sort: 'fit' };
const day = (ago) => new Date(NOW.getTime() - ago * 86400000 + 9 * 3600000).toISOString().slice(0, 10);
const filler = (n) => Array.from({ length: n }, (_, i) => mk({ max_players: 8, current_players: 10 + i }));

test('역할 3개: 제일 잘 맞아 · 지금 뜨는 중 · 숨은 명작이 1~3등', () => {
  const best = mk({ max_players: 4, current_players: 100000 });
  const rising = mk({ max_players: 6, release_date: day(10), review_total: 300 });
  const gem = mk({ max_players: 6, review_total: 200, review_percent: 88 });
  const r = rankFind([...filler(5), gem, rising, best], Q4, NO_TAGS, NOW);
  assert.equal(r.useRoles, true);
  assert.deepEqual(ids(r).slice(0, 3), [best.id, rising.id, gem.id]);
  assert.deepEqual(r.roles, ['best', 'rising', 'gem']);
  assert.equal(r.games.length, 8);
  assert.equal(new Set(ids(r)).size, 8);
  assert.deepEqual(Object.values(ROLE_LABEL), ['제일 잘 맞아', '지금 뜨는 중', '숨은 명작']);
});

test('역할이 겹치면 다음 게임으로: 1등이 신작·숨은 명작이어도 한 자리만 쓰고 나머지는 다음 게임', () => {
  const top = mk({ max_players: 4, current_players: 100000, release_date: day(5), review_total: 400, review_percent: 95 });
  const rising2 = mk({ max_players: 6, trend_badge: 'rising_old' });
  const gem2 = mk({ max_players: 6, review_total: 900, review_percent: 85 });
  const r = rankFind([...filler(5), gem2, rising2, top], Q4, NO_TAGS, NOW);
  assert.deepEqual(ids(r).slice(0, 3), [top.id, rising2.id, gem2.id]);
  assert.deepEqual(r.roles, ['best', 'rising', 'gem']);
});

test('맞는 게임이 없는 역할은 라벨 없이 점수 다음 게임으로', () => {
  const best = mk({ max_players: 4, current_players: 100000 });
  const others = filler(6); // 신작·급상승·숨은 명작 없음
  const r = rankFind([...others, best], Q4, NO_TAGS, NOW);
  assert.equal(r.useRoles, true);
  assert.equal(r.games[0].id, best.id);
  assert.deepEqual(r.roles, ['best', null, null]);
  assert.equal(new Set(ids(r).slice(0, 3)).size, 3);
});

test('역할 조건: 자격 심사 통과 + 인원을 골랐으면 인원 점수 0.7 이상', () => {
  const best = mk({ max_players: 4, current_players: 100000 });
  const newButWide = mk({ max_players: 16, release_date: day(3) });        // 신작이지만 최대 16인(인원 점수 0.5)
  const newButFewReviews = mk({ max_players: 4, release_date: day(3), review_total: 20 }); // 신작이지만 리뷰 20개
  const gemWide = mk({ max_players: 12, review_total: 100, review_percent: 95 });
  const r = rankFind([...filler(4), newButWide, newButFewReviews, gemWide, best], Q4, NO_TAGS, NOW);
  assert.deepEqual(r.roles, ['best', null, null]);
  // 인원을 안 골랐으면 인원 점수는 따지지 않는다
  const q2 = { ...EMPTY_QUERY, how: 'coop', sort: 'fit' };
  const r2 = rankFind([...filler(4), newButWide, best], q2, NO_TAGS, NOW);
  assert.equal(r2.roles[1], 'rising');
  assert.equal(r2.games[1].id, newButWide.id);
});

test('역할은 잘 맞는 순 · 조건 있음 · 결과 6개 이상일 때만', () => {
  const list = [...filler(5), mk({ release_date: day(2), max_players: 4 })];
  assert.equal(rolesApply(Q4, 6), true);
  assert.equal(rolesApply(Q4, 5), false);
  assert.equal(rolesApply({ ...Q4, sort: 'hot' }, 9), false);
  assert.equal(rolesApply({ ...EMPTY_QUERY, sort: 'fit' }, 9), false);       // 누구랑·어떻게·뭐 할까 없음
  assert.equal(rolesApply({ ...EMPTY_QUERY, genres: ['horror'], sort: 'fit' }, 9), true);
  assert.equal(rankFind(list.slice(1), Q4, NO_TAGS, NOW).useRoles, false);   // 5개
  const hot = rankFind(list, { ...Q4, sort: 'hot' }, NO_TAGS, NOW);
  assert.deepEqual([hot.useRoles, hot.roles], [false, []]);
});

test('숨은 명작 · 지금 뜨는 중 기준', () => {
  assert.equal(isHiddenGem(mk({ review_total: 50, review_percent: 80 })), true);
  assert.equal(isHiddenGem(mk({ review_total: 3000, review_percent: 80 })), true);
  assert.equal(isHiddenGem(mk({ review_total: 3001, review_percent: 95 })), false);
  assert.equal(isHiddenGem(mk({ review_total: 49, review_percent: 95 })), false);
  assert.equal(isHiddenGem(mk({ review_total: 500, review_percent: 79 })), false);
  assert.equal(isRising(mk({ release_date: day(30) }), NOW), true);
  assert.equal(isRising(mk({ release_date: day(31) }), NOW), false);
  assert.equal(isRising(mk({ release_date: day(-5), release_status: 'coming_soon' }), NOW), false);
  assert.equal(isRising(mk({ trend_badge: 'rising_recent', release_date: '2020-01-01' }), NOW), true);
  assert.equal(isRising(mk({ trend_badge: 'rising_old' }), NOW), true);
  assert.equal(isRising(mk({ trend_badge: 'new', release_date: '2020-01-01' }), NOW), false);
});

// 장르 섞기 시험용 — 점수가 제각각인 n개를 만들고, 점수순 자리(0부터)에 맞춰 대표 장르를 붙인다 (장르는 점수에 영향이 없다)
const QF = { ...EMPTY_QUERY, sort: 'fit' }; // 조건 없음 → 역할 없이 점수순 + 4등부터 섞기
function byPos(n, genreAt, tweak = () => ({})) {
  const list = Array.from({ length: n }, (_, i) => mk({ review_percent: 70 + ((i * 7) % 29), current_players: 10 ** ((i % 5) + 1), ...tweak(i) }));
  const plain = sortGames(list, QF, NO_TAGS, NOW);
  plain.forEach((g, i) => { g.genres = [genreAt(i)]; });
  return plain;
}
const alt = (i) => (i % 2 ? 'B' : 'A');
const gap = (a, b) => fitBreakdown(a, QF, NO_TAGS).total - fitBreakdown(b, QF, NO_TAGS).total;

test('장르 3연속(4~6등)이면 점수 차이 0.1 이내의 다른 장르 게임을 올린다', () => {
  const plain = byPos(12, (i) => (i >= 3 && i <= 5 ? 'RPG' : i === 6 ? 'Puzzle' : alt(i)));
  assert.ok(gap(plain[5], plain[6]) <= 0.1);
  const r = rankFind(plain, QF, NO_TAGS, NOW);
  assert.deepEqual(ids(r).slice(0, 5), plain.slice(0, 5).map((g) => g.id));
  assert.equal(ids(r)[5], plain[6].id); // Puzzle이 3번째 RPG 자리로
  assert.equal(ids(r)[6], plain[5].id);
  assert.deepEqual(ids(r).slice(7), plain.slice(7).map((g) => g.id));
});

test('장르 섞기: 점수 차이가 0.1을 넘으면 올리지 않는다', () => {
  // 앞 7개는 점수가 같은 RPG(0~2등만 다른 장르), 다른 장르 Puzzle은 점수가 한참 낮은 맨 뒤
  const plain = byPos(8, (i) => (i === 7 ? 'Puzzle' : i < 3 ? alt(i) : 'RPG'), (i) => (i === 7 ? { review_percent: 70, current_players: 1 } : { review_percent: 98, current_players: 100000 }));
  assert.ok(gap(plain[5], plain[7]) > 0.1);
  assert.deepEqual(ids(rankFind(plain, QF, NO_TAGS, NOW)), plain.map((g) => g.id));
});

test('장르 섞기: 1~3등은 건드리지 않고, 20등 안에서만 한다', () => {
  const top = byPos(12, (i) => (i < 3 ? 'RPG' : i === 3 ? 'Puzzle' : alt(i)));
  assert.deepEqual(ids(rankFind(top, QF, NO_TAGS, NOW)), top.map((g) => g.id));
  const inside = byPos(25, (i) => (i >= 17 && i <= 19 ? 'RPG' : i === 20 ? 'Puzzle' : alt(i)));
  assert.notDeepEqual(ids(rankFind(inside, QF, NO_TAGS, NOW)), inside.map((g) => g.id)); // 20등 안에서 끝나는 3연속은 섞는다
  const outside = byPos(25, (i) => (i >= 20 && i <= 22 ? 'RPG' : i === 23 ? 'Puzzle' : alt(i)));
  assert.deepEqual(ids(rankFind(outside, QF, NO_TAGS, NOW)), outside.map((g) => g.id)); // 20등 밖은 그대로
});

test('장르를 직접 고른 검색에서는 장르 섞기를 하지 않는다', () => {
  const plain = byPos(12, (i) => (i >= 3 && i <= 5 ? 'RPG' : i === 6 ? 'Puzzle' : alt(i)));
  const r = rankFind(plain, { ...QF, genres: ['horror'] }, NO_TAGS, NOW);
  assert.deepEqual(ids(r), plain.map((g) => g.id));
});

test('장르 섞기는 자격 등급을 넘지 않는다 — 불통과 게임을 통과 게임 앞으로 올리지 않는다', () => {
  // 점수는 가장 높지만 리뷰 5개라 맨 뒤로 가 있는 게임
  const weak = (i) => ({ review_percent: 70, current_players: 10 });
  const list = Array.from({ length: 8 }, (_, i) => mk({ ...weak(i) }));
  const bad = mk({ review_total: 5, review_percent: 100, current_players: 100000, genres: ['Puzzle'] });
  const plain = sortGames([...list, bad], QF, NO_TAGS, NOW);
  assert.equal(plain.at(-1).id, bad.id);
  plain.forEach((g, i) => { if (g !== bad) g.genres = [i >= 3 && i <= 5 ? 'RPG' : alt(i)]; });
  assert.equal(rankFind(plain, QF, NO_TAGS, NOW).games.at(-1).id, bad.id);
});

test('정렬 버튼 5개: 잘 맞는 순·뜨는 순·많이 하는 순·할인 큰 순·낮은 가격순 (최근 추가순 버튼 없음)', () => {
  assert.deepEqual(SORTS.map(([k]) => k), ['fit', 'hot', 'pop', 'discount', 'price', 'recent']);
  assert.deepEqual(SORTS.map(([, l]) => l), ['잘 맞는 순', '뜨는 순', '많이 하는 순', '할인 큰 순', '낮은 가격순', '최근 추가순']);
  const a = mk({ trend_score: 1, current_players: 50, price_final: 9000, price_discount: 10, heat_rank: 3 });
  const b = mk({ trend_score: 9, current_players: 900, price_final: 3000, price_discount: 50, heat_rank: 2 });
  const c = mk({ trend_score: 5, current_players: 300, price_final: 6000, price_discount: 30, heat_rank: 1 });
  const L = [a, b, c];
  const by = (sort) => sortGames(L, { ...EMPTY_QUERY, sort }, NO_TAGS, NOW).map((g) => g.id);
  assert.deepEqual(by('hot'), [b.id, c.id, a.id]);
  assert.deepEqual(by('pop'), [b.id, c.id, a.id]);   // 접속자 많은 순 (playerRank 그대로)
  assert.deepEqual(by('discount'), [b.id, c.id, a.id]);
  assert.deepEqual(by('price'), [b.id, c.id, a.id]);
  assert.equal(by('fit').length, 3);
});

test('예전 주소: sort=recent는 계속 동작하고 view는 오류 없이 무시된다', () => {
  const q = P('n=4&sort=recent');
  assert.equal(q.sort, 'recent');
  assert.equal(sortOf(q), 'recent');
  const L = [mk(), mk(), mk()];
  assert.deepEqual(sortGames(L, q, NO_TAGS, NOW).map((g) => g.id), L.map((g) => g.id)); // 최근 추가순 = 받은 순서
  for (const v of ['view=card', 'view=row', 'view=zzz', 'sort=zzz&view=card']) {
    const w = P(`n=2&${v}`);
    assert.equal(w.n, 2);
    assert.doesNotThrow(() => rankFind(L, w, NO_TAGS, NOW));
  }
  assert.equal(isEmptyQuery(P('view=card')), true); // view만 있으면 조건 없음
});

test('조건 없는 /find: 묶음은 조건도 정렬도 없을 때만 (sort=hot은 전체 게임)', () => {
  assert.equal(showBundles(P(''), isEmptyQuery(P(''))), true);
  assert.equal(showBundles(P('view=card'), isEmptyQuery(P('view=card'))), true);
  assert.equal(showBundles(P('sort=hot'), isEmptyQuery(P('sort=hot'))), false);
  assert.equal(showBundles(P('n=2'), isEmptyQuery(P('n=2'))), false);
  assert.equal(showBundles(P('o=free'), isEmptyQuery(P('o=free'))), false);
  assert.deepEqual(BUNDLES.map((b) => b.title), ['둘이서', '넷이서', '만 원 이하']);
});

test('묶음끼리 게임이 겹치지 않는다 (각 6개)', () => {
  const g = (i) => ({ id: `b${i}` });
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(g);
  const b = [3, 4, 9, 10, 11, 12, 13, 14, 15].map(g);
  const c = [0, 9, 16, 17].map(g); // 겹치는 걸 빼면 2개만 남는다
  const [x, y, z] = pickDistinct([a, b, c]);
  assert.deepEqual(x.map((v) => v.id), ['b0', 'b1', 'b2', 'b3', 'b4', 'b5']);
  assert.deepEqual(y.map((v) => v.id), ['b9', 'b10', 'b11', 'b12', 'b13', 'b14']);
  assert.deepEqual(z.map((v) => v.id), ['b16', 'b17']);
  const all = [...x, ...y, ...z].map((v) => v.id);
  assert.equal(new Set(all).size, all.length);
});

test('결과 중간 줄: 인원 2~5명 + 겹치지 않는 유료 게임 + 합계 3만 원 이하 + 4개 이상', () => {
  const cheap = (i, p = 5000) => mk({ id: `c${i}`, price_final: p });
  const shown = [cheap(0), cheap(1)];
  const ranked = [...shown, cheap(2), cheap(3, 8000), cheap(4, 7500), cheap(5), cheap(6), cheap(7), cheap(8, 7000), mk({ id: 'free', is_free: true }), mk({ id: 'late', price_final: 9000 })];
  const q = { ...EMPTY_QUERY, n: 4 };
  const s = buildStrip(ranked, q, shown);
  assert.equal(s.word, '넷이');
  assert.equal(STRIP.maxTotal, 30000);
  assert.deepEqual(s.games.map((x) => x.game.id), ['c2', 'c4', 'c5', 'c6', 'c7', 'c8']); // c3(8000×4=32,000)·free·late(36,000)는 빠지고 6개까지
  assert.ok(s.games.every((x) => x.total <= 30000));
  assert.equal(s.games[0].total, 20000);
  // 앞에 나온 게임은 겹치지 않는다
  assert.ok(!s.games.some((x) => shown.some((g) => g.id === x.game.id)));
  // 인원 조건
  for (const n of [null, 1, 6]) assert.equal(buildStrip(ranked, { ...EMPTY_QUERY, n }, shown), null);
  assert.equal(buildStrip(ranked, { ...EMPTY_QUERY, n: 2, nTo: 4 }, shown), null);
  assert.equal(buildStrip(ranked, { ...EMPTY_QUERY, n: 2 }, shown).word, '둘이');
  // 4개보다 적으면 숨긴다
  assert.equal(buildStrip([cheap(20), cheap(21), cheap(22)], q, []), null);
  assert.equal(buildStrip([cheap(20), cheap(21), cheap(22), cheap(23)], q, []).games.length, 4);
});

test('리뷰가 없는 비스팀 게임은 자격 심사에서 빠지고 순위에서 밀리지 않는다', () => {
  const nonSteam = mk({ steam_appid: null, review_total: undefined, review_percent: undefined, max_players: 4, current_players: 100000 });
  const steamNoReview = mk({ review_total: undefined, review_percent: undefined, max_players: 4, current_players: 100000 });
  const normal = mk({ max_players: 8 });
  const r = rankFind([steamNoReview, normal, nonSteam], { ...EMPTY_QUERY, n: 4, sort: 'fit' }, NO_TAGS, NOW);
  assert.equal(r.games.at(-1).id, steamNoReview.id); // 스팀인데 리뷰 없음 → 뒤로
  assert.ok(ids(r).indexOf(nonSteam.id) < ids(r).indexOf(normal.id)); // 비스팀은 점수대로
});

test('혼자 하는 게임(story): 2명 이상이면 인원 점수 ×0.8, 혼자(1명)·값 없음·possible은 그대로', () => {
  const b = (o, q) => fitBreakdown(mk({ max_players: 4, ...o }), { ...EMPTY_QUERY, ...q }, NO_TAGS).players;
  const q4 = { n: 4 };
  assert.ok(Math.abs(b({ solo_mode: 'story' }, q4) - 0.8) < 1e-9);
  for (const m of ['possible', 'none', undefined]) assert.equal(b({ solo_mode: m }, q4), 1);
  assert.ok(Math.abs(b({ solo_mode: 'story' }, { n: 2, nTo: 4 }) - 0.8 * b({}, { n: 2, nTo: 4 })) < 1e-9); // 범위: 아래쪽이 2명 이상
  assert.equal(b({ solo_mode: 'story' }, { n: 1 }), 1);                                                     // 혼자 검색은 감점 없음
  assert.equal(b({ solo_mode: 'story' }, { n: null, nTo: 4 }), 1); // 아래쪽이 없으면(1명부터) 감점 없음
});

test('story 게임은 2명 이상 검색의 1~3등 역할 후보에서 빠지고 목록에는 남는다 · 채울 때도 story가 아닌 게임 먼저', () => {
  const story = mk({ solo_mode: 'story', max_players: 4, current_players: 100000, review_total: 300, review_percent: 95, release_date: day(3) }); // 1등·신작·숨은 명작 조건을 다 갖춤
  const others = filler(6);
  const r = rankFind([story, ...others], Q4, NO_TAGS, NOW);
  assert.ok(ids(r).includes(story.id));
  assert.ok(!ids(r).slice(0, 3).includes(story.id));
  assert.deepEqual(r.roles, ['best', null, null]);
  // 1명 검색이면 역할 후보
  const r1 = rankFind([story, ...others], { ...Q4, n: 1 }, NO_TAGS, NOW);
  assert.equal(r1.games[0].id, story.id);
  // 채울 때: story가 점수상 앞서도 story가 아닌 게임이 먼저
  const s2 = mk({ solo_mode: 'story', max_players: 4, review_total: 100000, review_percent: 99, current_players: 100000 });
  const r2 = rankFind([s2, ...others], { ...Q4, how: null }, NO_TAGS, NOW);
  assert.ok(!r2.games.slice(0, 3).some((g) => g.id === s2.id));
});

test('인원 곡선: 서로 붙기·파티는 감점이 작고, 그 외는 조금 더 크다 / 최대 인원을 모르면 0.5', () => {
  const at = (max, how) => fitBreakdown(mk({ max_players: max, has_online_coop: true }), { ...EMPTY_QUERY, n: 4, how }, NO_TAGS).players;
  for (const how of ['pvp', 'party']) {
    assert.deepEqual([4, 6, 8, 9].map((m) => at(m, how)), [1.0, 0.95, 0.9, 0.75]);
  }
  for (const how of ['coop', 'brain', 'any', null]) {
    assert.deepEqual([4, 6, 8, 9].map((m) => at(m, how)), [1.0, 0.9, 0.8, 0.65]);
  }
  assert.equal(at(5, 'pvp'), 0.95);
  assert.equal(at(3, 'pvp'), 0);
  assert.equal(fitBreakdown(mk({ max_players: undefined }), { ...EMPTY_QUERY, n: 4 }, NO_TAGS).players, 0.5);
});
