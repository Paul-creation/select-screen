// 실행: npm test — DB 행 → 화면용 게임 변환 (가격 없는 게임·없는 게임 처리)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWinterData as build, toWinterHome } from './winterSaleBuild.ts';
import { getPriceInfo } from './price.ts';
import { playersText } from './players.ts';
import { isNoKorean } from './cardInfo.ts';
import { isSteamVideo } from './steamVideo.ts';

const buildWinterData = (rows) => build(rows, { getPriceInfo, playersText, isNoKorean, isSteamVideo });

const row = (appid, over = {}) => ({
  id: `id-${appid}`, steam_appid: appid, min_players: 1, max_players: 4, korean_support: '한국어 지원',
  card_image_url: `https://img/${appid}.jpg`, cover_image_url: null, hero_image_url: null, cover_vertical_url: null,
  video_url: `https://video.akamai.steamstatic.com/store_trailers/${appid}/hls_264_master.m3u8`, price_type: null,
  price_history: [{ price: 8000, discount_percent: 20, checked_at: '2026-12-22T01:00:00Z', original_price: 10000 }],
  ...over,
});

test('DB에 없는 게임은 카드에서 빠진다(순서는 목록 그대로)', () => {
  const d = buildWinterData([row('1478500'), row('3241660')]);
  assert.deepEqual(d.games.map((g) => g.appid), ['3241660', '1478500']);
  assert.equal(d.games[0].name, 'R.E.P.O.'); // 영어 이름은 목록의 것
});

test('가격 기록이 없는 게임은 price가 null — 카드는 남는다', () => {
  const d = buildWinterData([row('1478500', { price_history: [] })]);
  assert.equal(d.games.length, 1);
  assert.equal(d.games[0].price, null);
  assert.equal(d.priceDate, null);
  assert.equal(d.underTen, 0);
});

test('할인 없는 게임: 할인율 0, 정가만', () => {
  const d = buildWinterData([row('1478500', { price_history: [{ price: 28000, discount_percent: 0, checked_at: '2026-12-22T01:00:00Z', original_price: 28000 }] })]);
  assert.equal(d.games[0].price.discount, 0);
  assert.equal(d.games[0].price.original, null);
  assert.equal(d.games[0].price.formattedFinal, '₩28,000');
});

test('가격 확인일은 가장 늦은 기록, 만 원 미만 개수는 가격 있는 게임만', () => {
  const d = buildWinterData([
    row('1478500'),
    row('3241660', { price_history: [{ price: 5000, discount_percent: 0, checked_at: '2026-12-23T01:00:00Z', original_price: 5000 }] }),
    row('3438850', { price_history: [] }),
  ]);
  assert.equal(d.priceDate, '2026-12-23T01:00:00Z');
  assert.equal(d.underTen, 2);
});

test('트레일러 주소가 아니면 video null, 한국어 없음 표시', () => {
  const d = buildWinterData([row('1478500', { video_url: '', korean_support: '한국어 없음' })]);
  assert.equal(d.games[0].video, null);
  assert.equal(d.games[0].noKorean, true);
});

test('메인용: 트레일러 있는 게임만 슬라이드, 할인율·코멘트가 목록에 실린다', () => {
  const d = buildWinterData([row('1478500'), row('3241660', { video_url: '' })]);
  const h = toWinterHome(d);
  assert.deepEqual(h.slides.map((s) => s.name), ['Big Walk']);
  assert.equal(h.ranks.length, 2);
  assert.equal(h.ranks[0].name, 'Big Walk');
  assert.equal(h.ranks[0].discount, 20);
  assert.equal(h.total, 2);
});
