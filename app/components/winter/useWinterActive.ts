'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { WINTER_SALE_END_MS } from '../../lib/winterSale';

// 세일 기간인지 — 서버가 그린 값(initial)이 false면 계속 false, true면 브라우저 시계로 종료 시각을 넘는 순간 false가 된다.
// 메인은 ISR(하루)이라 서버 판단만으로는 종료 뒤 최대 하루 늦게 바뀔 수 있어서, 열려 있는 동안·종료 뒤에 열었을 때 모두 브라우저에서 끝낸다.
// (useSyncExternalStore: 서버·하이드레이션 때는 initial, 그 직후 브라우저 시계 값으로 다시 그린다)
const MAX_TIMEOUT = 2 ** 31 - 1; // setTimeout 한도(약 24.8일) — 이보다 멀면 타이머 없이 다음 방문 때 확인

function subscribe(onChange: () => void) {
  const left = WINTER_SALE_END_MS - Date.now();
  if (left <= 0 || left > MAX_TIMEOUT) return () => {};
  const t = setTimeout(onChange, left);
  return () => clearTimeout(t);
}

export function useWinterActive(initial: boolean): boolean {
  const getClient = useCallback(() => initial && Date.now() < WINTER_SALE_END_MS, [initial]);
  const getServer = useCallback(() => initial, [initial]);
  return useSyncExternalStore(subscribe, getClient, getServer);
}
