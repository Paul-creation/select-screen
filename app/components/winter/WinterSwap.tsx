'use client';

import type { ReactNode } from 'react';
import { useWinterActive } from './useWinterActive';

// 세일 기간엔 winter, 끝나면(브라우저 시계 기준) normal을 보인다 — 서버가 둘 다 그려서 넘기므로 종료 뒤에 배포 없이 원래 모습으로 돌아간다
export default function WinterSwap({ active, winter, normal }: { active: boolean; winter: ReactNode; normal: ReactNode }) {
  return useWinterActive(active) ? <>{winter}</> : <>{normal}</>;
}
