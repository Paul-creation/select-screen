'use client';

import { useWinterActive } from './useWinterActive';
import { winterEndLabel } from '../../lib/winterSale';
import './winter.css';

// 로그인 사용자 메인 — 기존 멘트·검색창은 그대로 두고, 세일 기간에만 멘트 아래에 한 줄 + 링크를 더한다. 종료 시각이 지나면 브라우저에서 바로 사라진다
export default function WinterMemberLine({ active }: { active: boolean }) {
  const on = useWinterActive(active);
  if (!on) return null;
  return (
    <p className="wt-member-line">
      <span>지금은 <b>스팀 겨울 세일</b> · {winterEndLabel()}까지</span>
      <a className="wt-hero-link" href="/winter-sale">겨울 세일 게임 보기 →</a>
    </p>
  );
}
