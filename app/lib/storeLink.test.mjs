import test from 'node:test';
import assert from 'node:assert/strict';
import { storeLink } from './storeLink.ts';

test('스팀 게임은 스팀 상점', () => {
  assert.deepEqual(storeLink({ steam_appid: '620', source: 'steam' }), { url: 'https://store.steampowered.com/app/620', label: 'Steam', isSteam: true });
});

test('Rocket League는 에픽 — appid가 문자열이든 숫자든', () => {
  for (const steam_appid of ['252950', 252950]) {
    assert.deepEqual(storeLink({ steam_appid, source: 'steam' }), { url: 'https://store.epicgames.com/ko/p/rocket-league', label: '에픽 게임즈', isSteam: false });
  }
});

test('스팀이 아닌 게임은 store_url과 상점 이름', () => {
  assert.deepEqual(storeLink({ source: 'riot', store_url: 'https://playvalorant.com/ko-kr/' }), { url: 'https://playvalorant.com/ko-kr/', label: '라이엇', isSteam: false });
  assert.deepEqual(storeLink({ source: 'manual' }), { url: null, label: '공식 사이트', isSteam: false });
});
