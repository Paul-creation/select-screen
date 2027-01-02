import test from 'node:test';
import assert from 'node:assert/strict';
import { storeLink, STORE_OVERRIDES } from './storeLink.ts';

test('스팀 게임은 스팀 상점', () => {
  assert.deepEqual(storeLink({ steam_appid: '620', source: 'steam' }), { url: 'https://store.steampowered.com/app/620', label: 'Steam', badge: 'Steam', isSteam: true });
});

test('Rocket League는 에픽 — appid가 문자열이든 숫자든', () => {
  for (const steam_appid of ['252950', 252950]) {
    assert.deepEqual(storeLink({ steam_appid, source: 'steam' }), { url: 'https://store.epicgames.com/ko/p/rocket-league', label: '에픽 게임즈', badge: 'Epic', isSteam: false });
  }
});

test('한국에서 스팀으로 못 받는 게임은 한국 공식 주소', () => {
  const hosts = { 216150: 'maplestory.nexon.com', 2694490: 'pathofexile2.kakaogames.com', 3393110: 'aion2.plaync.com', 1623660: 'launcher.mir4.co.kr', 2357570: 'overwatch.nexon.com' };
  for (const [appid, host] of Object.entries(hosts)) {
    const s = storeLink({ steam_appid: appid, source: 'steam' });
    assert.equal(new URL(s.url).host, host);
    assert.equal(s.isSteam, false);
  }
});

test('예외 주소는 모두 https이고 스팀이 아니다', () => {
  for (const s of Object.values(STORE_OVERRIDES)) {
    assert.match(s.url, /^https:\/\//);
    assert.doesNotMatch(s.url, /steampowered/);
  }
});

test('스팀이 아닌 게임은 store_url과 상점 이름', () => {
  assert.deepEqual(storeLink({ source: 'riot', store_url: 'https://playvalorant.com/ko-kr/' }), { url: 'https://playvalorant.com/ko-kr/', label: '라이엇', badge: 'Riot', isSteam: false });
  assert.deepEqual(storeLink({ source: 'manual' }), { url: null, label: '공식 사이트', badge: '기타 스토어', isSteam: false });
});
