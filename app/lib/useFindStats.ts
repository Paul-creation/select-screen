'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RANK_MAX, SHOWN_MS, SHOWN_RATIO, STATS_PATH, chunkRows, makeSeen, type StatContext, type StatPlace, type StatRow } from './findStats';

// 화면의 카드(data-stat-id · data-stat-rank · data-stat-role)를 지켜보고 보임·눌림·비교를 모아 보낸다. 기기에는 아무것도 저장하지 않는다
// - 보임은 모아 두었다가 화면을 숨기거나 떠날 때, 조건(condKey)이 바뀔 때 sendBeacon 한 번으로. 눌림·비교는 바로
// - 카드 모양은 건드리지 않고 속성만 읽는다. 실패는 전부 조용히 무시
const CARD = '[data-stat-id]';

export function useFindStats(place: StatPlace, condKey: string, context: StatContext) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const ctxRef = useRef(context);
  useEffect(() => { ctxRef.current = context; });
  const [seen] = useState(makeSeen);
  const buffer = useRef<StatRow[]>([]);

  const flush = useCallback(() => {
    const rows = buffer.current.splice(0);
    try {
      for (const part of chunkRows(rows)) navigator.sendBeacon(STATS_PATH, JSON.stringify({ rows: part }));
    } catch {}
  }, []);

  const push = useCallback((el: Element, kind: 'shown' | 'clicked' | 'compared', ctx: StatContext) => {
    const id = el.getAttribute('data-stat-id');
    const rank = Number(el.getAttribute('data-stat-rank'));
    if (!id || !rank || rank > RANK_MAX[place]) return;
    buffer.current.push({
      place, game_id: id, rank, role: el.getAttribute('data-stat-role') || '', ...ctx,
      shown: kind === 'shown' ? 1 : 0, clicked: kind === 'clicked' ? 1 : 0, compared: kind === 'compared' ? 1 : 0,
    });
  }, [place]);

  // 보임
  useEffect(() => {
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const ctx = ctxRef.current; // 이 조건에서 본 것은 이 값으로 남긴다
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    const watched = new Set<Element>();
    const cancel = (el: Element) => { clearTimeout(timers.get(el)); timers.delete(el); };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || e.intersectionRatio < SHOWN_RATIO) { cancel(e.target); continue; }
        if (timers.has(e.target) || document.visibilityState !== 'visible') continue;
        timers.set(e.target, setTimeout(() => {
          timers.delete(e.target);
          const id = e.target.getAttribute('data-stat-id');
          if (e.target.isConnected && id && seen(condKey, id)) push(e.target, 'shown', ctx);
        }, SHOWN_MS));
      }
    }, { threshold: SHOWN_RATIO });
    const scan = () => {
      for (const el of watched) if (!el.isConnected) { cancel(el); io.unobserve(el); watched.delete(el); }
      root.querySelectorAll(CARD).forEach((el) => { if (!watched.has(el)) { watched.add(el); io.observe(el); } });
    };
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    scan();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        [...timers.keys()].forEach(cancel);
        flush();
      } else {
        watched.forEach((el) => { io.unobserve(el); io.observe(el); }); // 다시 보이면 1초를 새로 센다
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      [...timers.keys()].forEach(cancel);
      io.disconnect();
      mo.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [root, condKey, seen, push, flush]);

  // 눌림 — 카드 안의 게임 상세 링크 (가운데 클릭 포함). 이동은 막지 않는다
  useEffect(() => {
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      if (e.type === 'auxclick' && e.button !== 1) return;
      const link = (e.target as Element).closest?.('a[href^="/games/"]');
      const card = link?.closest(CARD);
      if (!card) return;
      push(card, 'clicked', ctxRef.current);
      flush();
    };
    root.addEventListener('click', onClick);
    root.addEventListener('auxclick', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('auxclick', onClick);
    };
  }, [root, push, flush]);

  const compared = useCallback((gameId: string) => {
    const card = root?.querySelector(`[data-stat-id="${CSS.escape(gameId)}"]`);
    if (!card) return;
    push(card, 'compared', ctxRef.current);
    flush();
  }, [root, push, flush]);

  return { attach: setRoot, compared };
}
