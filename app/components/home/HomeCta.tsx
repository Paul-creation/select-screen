'use client';

import { WinterTown } from '../winter/WinterScenery';
import { useWinterActive } from '../winter/useWinterActive';

// 메인 맨 아래 "아직도 못 정했어?" + [✦ 알아서 골라줘] — 누르면 히어로 검색창으로 올라가서 그 자리의 기존 "알아서 골라줘" 버튼을 대신 눌러 준다(질문·결과 패널은 그대로 열린다)
// 겨울 세일 기간엔 눈 덮인 마을 풍경(WinterTown) 위에 얹힌다. 종료 시각이 지나면 브라우저에서 평소 모습으로 돌아간다
function goPick() {
  const hero = document.querySelector<HTMLElement>('.ab-hero');
  if (!hero) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  hero.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  window.setTimeout(() => document.querySelector<HTMLButtonElement>('.ab-hero .ap-btn')?.click(), reduce ? 0 : 500);
}

function Body() {
  return (
    <div className="hm-cta-inner">
      <h2 className="hm-cta-title">아직도 못 정했어?</h2>
      <button type="button" className="hm-cta-btn" onClick={goPick}>✦ 알아서 골라줘</button>
    </div>
  );
}

export default function HomeCta({ winterOn = false }: { winterOn?: boolean }) {
  const on = useWinterActive(winterOn);
  return on
    ? <WinterTown className="hm-cta"><Body /></WinterTown>
    : <section className="hm-cta" aria-label="알아서 골라줘"><Body /></section>;
}
