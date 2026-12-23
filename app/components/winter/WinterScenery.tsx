import type { ReactNode } from 'react';
import WinterSnow from './WinterSnow';
import './winter.css';

// 세일 기간의 공통 배경 — 메인과 /winter-sale이 같은 정적 파일(public/winter/night.svg, town.svg)을 쓴다. 전부 aria-hidden, 클릭을 막지 않는다(pointer-events: none)
// 화면 폭 전체를 채우되 가로 스크롤은 생기지 않는다(그림은 background-size: cover, 넘치는 부분은 잘림)
// WinterSky: 위쪽 밤 풍경(별·언덕·나무) + 내리는 눈. 부모(.wt-night)의 맨 위에 깔린다
export function WinterSky() {
  return (
    <div className="wt-sky" aria-hidden="true">
      <div className="wt-sky-bg" />
      <WinterSnow count={36} restMax={560} className="wt-sky-snow" />
    </div>
  );
}

// WinterTown: 아래쪽 눈 덮인 마을 + 눈. children은 마을 풍경 위에 얹는다(메인 "아직도 못 정했어?", 전용 페이지 종료 안내)
// .wt-town이 있는 페이지에서만 푸터가 눈밭 색으로 바뀐다(winter.css)
export function WinterTown({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`wt-town wt-vars ${className}`}>
      <div className="wt-town-bg" aria-hidden="true" />
      <WinterSnow count={22} restMax={300} className="wt-town-snow" />
      <div className="wt-town-body">{children}</div>
    </div>
  );
}
