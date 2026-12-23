'use client';

import { useLayoutEffect, useRef } from 'react';
import './winter.css';

// 들어올 때 얼음이 가운데부터 녹는 전환(1.8초) — 한 방문(탭이 열려 있는 동안)에 한 번만. sessionStorage로 기억하고, 막혀 있으면(try/catch) 그냥 매번 보인다
// - 덮개는 pointer-events: none이라 클릭을 막지 않는다. 애니메이션은 CSS가 스스로 끝내므로(마지막에 opacity 0) JS가 실패해도 화면을 계속 가리지 않는다
// - 큰 서리 무늬는 HTML에 넣지 않고 줄여 둔 별도 SVG 파일(public/winter/frost-thaw.svg)로 받는다
// - 처음 HTML에 이미 들어 있어야 첫 화면이 깜빡이지 않는다. 이미 본 방문이면 뒤따르는 작은 스크립트가 <html data-wt-seen>을 달아 그려지기 전에 CSS로 숨기고, 앱 안 이동일 때는 useLayoutEffect가 숨긴다
// - "봤다"는 표시는 전환이 끝난 뒤에 남긴다 (중간에 새로고침하면 한 번 더 보임)
const KEY = 'wt-thaw-seen';
const GUARD = `try{if(sessionStorage.getItem('${KEY}'))document.documentElement.setAttribute('data-wt-seen','1')}catch(_){}`;

export default function ThawOverlay() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    try { if (sessionStorage.getItem(KEY) && ref.current) ref.current.style.display = 'none'; } catch { /* 저장소를 못 쓰면 매번 보여 준다 */ }
  }, []);
  return (
    <>
      <div
        ref={ref}
        className="wt-thaw wt-vars"
        aria-hidden="true"
        onAnimationEnd={(e) => { if (e.target === e.currentTarget) { try { sessionStorage.setItem(KEY, '1'); } catch { /* 무시 */ } } }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/winter/frost-thaw.svg" alt="" decoding="async" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: GUARD }} />
    </>
  );
}
