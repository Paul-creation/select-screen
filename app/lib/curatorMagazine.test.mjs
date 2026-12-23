// 실행: npm test — 큐레이터 매거진형 화면의 섹션·커버·출시 캘린더 계산
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMagazine, upcomingByMonth, daysLeft, freeEnded, normalizeLabel } from './curatorMagazine.ts';

const P = (id, game_id, url, at, extra = {}) => ({ id, game_id, post_url: url, post_type: game_id ? 'single' : 'news', posted_at: at, ...extra });
const G = (id, extra = {}) => ({ id, name: `게임${id}`, steam_appid: `${id}00`, release_status: 'released', ...extra });
const games = {
  a: G('a', { release_status: 'coming_soon', release_date_text: '2027년 1월 14일' }),
  b: G('b', { release_status: 'coming_soon', release_date_text: '2027년' }),
  c: G('c', { release_status: 'coming_soon', release_date_text: '2027년 1분기' }),
  d: G('d', { release_status: 'coming_soon', release_date_text: '출시 예정' }),
  e: G('e'),
};
const now = new Date('2026-12-23T03:00:00Z');

test('섹션: null·모르는 값은 new, 모음집은 따로, 뉴스는 show_news일 때만', () => {
  const posts = [P('1', 'a', 'u1', '2026-12-20T00:00:00Z'), P('2', 'e', 'u2', '2026-12-19T00:00:00Z', { section: 'sale' }), P('3', null, 'u3', '2026-12-18T00:00:00Z', { section: 'record' }), P('4', 'e', 'u4', '2026-12-01T00:00:00Z', { post_type: 'collection' }), P('5', 'a', 'u5', '2026-12-17T00:00:00Z', { section: 'zzz' })];
  const m = buildMagazine(posts, games, true);
  assert.deepEqual([m.bySection.new.length, m.bySection.sale.length, m.bySection.record.length, m.collections.length], [2, 1, 1, 1]);
  assert.equal(buildMagazine(posts, games, false).bySection.record.length, 0);
});

test('커버: 가장 최근 게시물, 같은 시각이면 모음집보다 단일', () => {
  const m = buildMagazine([P('1', 'e', 'u1', '2026-12-01T00:00:00Z', { post_type: 'collection' }), P('2', 'a', 'u2', '2026-12-01T00:00:00Z')], games, true);
  assert.equal(m.cover.kind, 'item');
  assert.equal(buildMagazine([P('1', 'e', 'u1', '2026-12-02T00:00:00Z', { post_type: 'collection' }), P('2', 'a', 'u2', '2026-12-01T00:00:00Z')], games, true).cover.kind, 'collection');
});

test('캘린더: 게시물 날짜가 games보다 우선, 시기만은 라벨로, 날짜 없는 예정작은 뺀다', () => {
  const posts = [
    P('1', 'a', 'u1', '2026-12-20T00:00:00Z', { release_date: '2027-01-15' }),
    P('2', 'b', 'u2', '2026-12-19T00:00:00Z', { release_label: '2027' }),
    P('3', null, 'u3', '2026-12-18T00:00:00Z', { release_date: '2027-03-04' }),
    P('4', 'c', 'u4', '2026-12-01T00:00:00Z', { post_type: 'collection' }),
    P('5', 'd', 'u4', '2026-12-01T00:00:00Z', { post_type: 'collection' }),
    P('6', 'e', 'u5', '2026-12-10T00:00:00Z', { release_date: '2027-03-19', post_title: '게임e DLC' }),
  ];
  const { dated, labeled } = buildMagazine(posts, games, true).calendar;
  assert.deepEqual(dated.map((x) => [x.date, x.name, x.external, x.steam]), [['2027-01-15', '게임a', false, true], ['2027-03-04', '인스타그램 게시물', true, false], ['2027-03-19', '게임e DLC', false, true]]);
  assert.deepEqual(labeled.map((x) => [x.label, x.items.map((i) => i.name)]), [['2027', ['게임b']], ['2027 1분기', ['게임c']]]);
});

test('캘린더: 모음집 게임은 games의 날짜 문구로 자동, "2027년"은 1월 1일로 세지 않는다', () => {
  const m = buildMagazine([P('1', 'a', 'u1', '2026-12-01T00:00:00Z', { post_type: 'collection' }), P('2', 'b', 'u1', '2026-12-01T00:00:00Z', { post_type: 'collection' })], games, true);
  assert.deepEqual(m.calendar.dated.map((x) => x.date), ['2027-01-14']);
  assert.deepEqual(m.calendar.labeled.map((x) => x.label), ['2027']);
});

test('지난 날짜는 빼고 월별로, 가장 가까운 하나만 nearest', () => {
  const dated = ['2026-12-01', '2026-12-23', '2027-01-15', '2027-03-04'].map((date) => ({ key: date, date, name: date, href: '', external: false, steam: false }));
  const r = upcomingByMonth(dated, now);
  assert.equal(r.count, 3);
  assert.deepEqual(r.months.map((x) => x.month), ['2026-12', '2027-01', '2027-03']);
  assert.deepEqual(r.months.flatMap((x) => x.entries).map((e) => [e.date, e.days, e.nearest]), [['2026-12-23', 0, true], ['2027-01-15', 23, false], ['2027-03-04', 71, false]]);
});

test('D-day는 한국 날짜 기준, 라벨 정리, 무료 배포 종료', () => {
  assert.equal(daysLeft('2027-01-18', new Date('2026-12-22T16:00:00Z')), 26);
  assert.equal(normalizeLabel('2027년 1분기'), '2027 1분기');
  const h = (price, d, at) => ({ price, discount_percent: d, checked_at: at, currency: 'KRW' });
  assert.equal(freeEnded({ price_history: [h(0, 100, '2026-12-01'), h(4450, 0, '2026-12-05')] }), true);
  assert.equal(freeEnded({ price_history: [h(0, 100, '2026-12-01')] }), false);
  assert.equal(freeEnded({ price_history: [h(2670, 40, '2026-12-01'), h(4450, 0, '2026-12-05')] }), false);
});
