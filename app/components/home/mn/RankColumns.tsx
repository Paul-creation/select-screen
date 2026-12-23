'use client';

import { useState, type ReactNode } from 'react';
import { useWinterActive } from '../../winter/useWinterActive';

// 메인 순위 3개(인기 차트·출시 예정·다시 뜨는 중) — 데스크톱은 3단으로 나란히(탭 막대는 CSS로 숨김, 패널은 display: contents),
// 휴대폰(767px 이하)은 탭 하나로 합쳐 고른 목록만 보인다 (docs/design/mobile MobMain). 패널은 서버가 그린 목록을 그대로 받는다
// winterTitles: 겨울 세일 기간에만 그 칸의 탭 이름을 바꾼다(없는 칸은 null). 종료 시각이 지나면 브라우저에서 원래 이름으로 돌아간다
export default function RankColumns({ titles, panels, winterTitles, winterOn = false }: { titles: string[]; panels: ReactNode[]; winterTitles?: (string | null)[]; winterOn?: boolean }) {
  const [active, setActive] = useState(0);
  const winter = useWinterActive(winterOn);
  const titleOf = (i: number) => (winter && winterTitles?.[i]) || titles[i];
  return (
    <div className="mn-cols">
      <div className="mn-rank-tabs" role="tablist" aria-label="순위 보기">
        {titles.map((_, i) => (
          <button key={i} type="button" role="tab" id={`mn-rank-tab-${i}`} aria-selected={active === i} aria-controls={`mn-rank-panel-${i}`} className="mn-rank-tab" onClick={() => setActive(i)}>{titleOf(i)}</button>
        ))}
      </div>
      {panels.map((p, i) => (
        <div key={i} id={`mn-rank-panel-${i}`} role="tabpanel" aria-labelledby={`mn-rank-tab-${i}`} className={`mn-col-panel${active === i ? ' is-active' : ''}`}>{p}</div>
      ))}
    </div>
  );
}
