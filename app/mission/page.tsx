import { Suspense } from 'react';
import type { Metadata } from 'next';
import MissionApp from '../components/mission/MissionApp';

// 2주 미션 이벤트 화면 미리보기 — 예시 데이터(lib/mission)만 쓴다. 검색에 올리지 않고 사이트맵에도 넣지 않는다
export const metadata: Metadata = { title: '2주 미션', robots: { index: false, follow: false } };

export default function MissionPage() {
  return (
    <main>
      <Suspense fallback={null}><MissionApp /></Suspense>
    </main>
  );
}
