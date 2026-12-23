'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { attachHls } from '../../lib/hlsPlay';

// 겨울 세일 트레일러 차례 재생 — 메인 히어로 배경과 전용 페이지 위쪽 영상이 같이 쓴다
// - 소리 없이 한 번에 하나만 재생하고, 끝나거나 MAX_PLAY_MS가 지나면 다음 게임으로 넘어간다
// - 처음엔 정지 이미지만 (영상은 페이지가 다 뜬 뒤에 불러옴)
// - 정지 이미지만: 767px 이하(allowMobile이면 제외), 데이터 절약, 동작 줄이기, 재생 실패. 화면 밖이거나 탭이 숨겨지면 멈춘다
// - start(): 사람이 직접 누르면 위 환경 조건과 상관없이 재생한다 (전용 페이지 영상 칸)
export const MAX_PLAY_MS = 10_000;

type Slide = { video: string };

export function useTrailer(slides: Slide[], opts: { allowMobile?: boolean } = {}) {
  const { allowMobile = false } = opts;
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeRef = useRef(false);
  const [i, setI] = useState(0);
  const [envOk, setEnvOk] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [forced, setForced] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabOn, setTabOn] = useState(true);
  const [failed, setFailed] = useState(false);
  const [liveIdx, setLiveIdx] = useState(-1);
  const count = slides.length;

  // 환경: 작은 화면·동작 줄이기·데이터 절약이면 영상을 안 쓴다
  useEffect(() => {
    const queries = [allowMobile ? null : '(max-width: 767px)', '(prefers-reduced-motion: reduce)'].filter((q): q is string => !!q).map((q) => window.matchMedia(q));
    const conn = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const calc = () => setEnvOk(!queries.some((m) => m.matches) && !conn?.saveData);
    calc();
    queries.forEach((m) => m.addEventListener('change', calc));
    conn?.addEventListener?.('change', calc);
    return () => { queries.forEach((m) => m.removeEventListener('change', calc)); conn?.removeEventListener?.('change', calc); };
  }, [allowMobile]);

  // 첫 화면 뒤에 불러오기 — 페이지 load 이벤트 + 0.4초
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const go = () => { t = setTimeout(() => setLoaded(true), 400); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    return () => { clearTimeout(t); window.removeEventListener('load', go); };
  }, []);

  // 화면 안에 있는지 · 탭이 보이는지
  useEffect(() => {
    const el = boxRef.current;
    let io: IntersectionObserver | null = null;
    if (el && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 });
      io.observe(el);
    }
    const onVis = () => setTabOn(!document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  const armed = count > 0 && !failed && (forced || (envOk && loaded));
  const active = armed && inView && tabOn;
  useEffect(() => { activeRef.current = active; }, [active]);

  // 영상 붙이기 — 게임이 바뀔 때마다 새로
  useEffect(() => {
    const v = videoRef.current;
    if (!armed || !v || !slides[i]) return;
    return attachHls(v, slides[i].video, { onFail: () => setFailed(true), onPlayFail: () => setFailed(true), shouldPlay: () => activeRef.current, sharp: true });
  }, [armed, i, slides]);

  // 멈춤·이어서 재생
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) v.play().catch(() => {}); else v.pause();
  }, [active]);

  const live = liveIdx === i;
  const next = useCallback(() => setI((x) => (count ? (x + 1) % count : 0)), [count]);

  // 보이는 동안 MAX_PLAY_MS가 지나면 다음으로 (영상이 더 길어도)
  useEffect(() => {
    if (!active || !live || count < 2) return;
    const t = setTimeout(next, MAX_PLAY_MS);
    return () => clearTimeout(t);
  }, [active, live, count, i, next]);

  // refs는 따로 돌려준다 — 한 객체에 섞으면 렌더 중 값을 읽는 것으로 오해받는다
  const state = {
    i, live, armed, active, failed, next,
    start: () => { setFailed(false); setForced(true); },
    videoProps: {
      muted: true, playsInline: true, loop: count === 1, preload: 'none' as const, tabIndex: -1,
      onPlaying: () => setLiveIdx(i), onEnded: next, onError: () => setFailed(true),
    },
  };
  return [boxRef, videoRef, state] as const;
}
