// 실행: npm test (Node 내장 테스트, .ts를 바로 불러온다)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WINTER_SALE_END_ISO, WINTER_SALE_END_MS, isWinterSaleActive, winterEndLabel,
  WINTER_GAMES, WINTER_CATEGORIES, kstMonthDay, WINTER_RANK_APPIDS, WINTER_BANNER_APPIDS, countUnder, filterByCategory, winterComment,
} from './winterSale.ts';

test('종료 시각은 2027-01-05 03:00 KST(= 01-04 18:00 UTC)', () => {
  assert.equal(WINTER_SALE_END_ISO, '2027-01-04T18:00:00Z');
  assert.equal(WINTER_SALE_END_MS, Date.parse('2027-01-05T03:00:00+09:00'));
});

test('종료 시각 전후 판단 — 1ms 전은 진행 중, 정각부터 끝', () => {
  assert.equal(isWinterSaleActive(WINTER_SALE_END_MS - 1), true);
  assert.equal(isWinterSaleActive(WINTER_SALE_END_MS), false);
  assert.equal(isWinterSaleActive(WINTER_SALE_END_MS + 86400_000), false);
  assert.equal(isWinterSaleActive(new Date('2026-12-23T00:00:00Z')), true);
});

test('종료 문구는 한국 시간으로', () => {
  assert.equal(winterEndLabel(), '1월 5일 새벽 3시');
  assert.equal(winterEndLabel(Date.parse('2027-01-05T15:00:00+09:00')), '1월 5일 오후 3시');
  assert.equal(winterEndLabel(Date.parse('2027-01-05T00:00:00+09:00')), '1월 5일 새벽 12시');
});

test('게임은 25개, appid·이름 중복 없음', () => {
  assert.equal(WINTER_GAMES.length, 25);
  assert.equal(new Set(WINTER_GAMES.map((g) => g.appid)).size, 25);
  assert.equal(new Set(WINTER_GAMES.map((g) => g.name)).size, 25);
  assert.ok(WINTER_GAMES.every((g) => /^\d+$/.test(g.appid) && g.name && g.comment));
});

test('카테고리별 개수 8·3·8·4·2, 모든 게임이 카테고리를 가짐', () => {
  const keys = WINTER_CATEGORIES.map((c) => c.key);
  assert.deepEqual(keys.map((k) => filterByCategory(WINTER_GAMES, k).length), [8, 3, 8, 4, 2]);
  assert.ok(WINTER_GAMES.every((g) => keys.includes(g.category)));
  assert.equal(filterByCategory(WINTER_GAMES, null).length, 25);
});

test('메인 목록·배너 appid는 모두 25개 안에 있다', () => {
  const all = new Set(WINTER_GAMES.map((g) => g.appid));
  assert.ok(WINTER_RANK_APPIDS.every((a) => all.has(a)));
  assert.ok(WINTER_BANNER_APPIDS.every((a) => all.has(a)));
  assert.equal(WINTER_RANK_APPIDS.length, 5);
});

test('겨울 한마디는 25개 게임에만 — Danganronpa 같은 다른 게임은 null', () => {
  assert.equal(winterComment('3241660'), '괴물 좀 그만 데려와!!');
  assert.equal(winterComment(3241660), '괴물 좀 그만 데려와!!');
  assert.equal(winterComment('413410'), null); // Danganronpa: Trigger Happy Havoc
  assert.equal(winterComment(null), null);
});

test('"만 원도 안 해" 개수 — 가격 없는 게임은 세지 않는다', () => {
  assert.equal(countUnder([5000, 9999, 10000, 28000, null, undefined, 0]), 2);
  assert.equal(countUnder([]), 0);
});

test('가격 확인일은 한국 시간 날짜로 — UTC 15시 이후는 다음 날', () => {
  assert.equal(kstMonthDay('2026-12-22T14:59:00Z'), '12월 22일');
  assert.equal(kstMonthDay('2026-12-22T15:00:00Z'), '12월 23일');
  assert.equal(kstMonthDay(null), null);
  assert.equal(kstMonthDay('날짜아님'), null);
});
