import type { Metadata } from 'next';
import { Suspense } from 'react';
import FindPage from '../components/find/FindPage';
import { isWinterSaleActive } from '../lib/winterSale';
import { MISSION_ON } from '../lib/mission';
import '../brand-tokens.css';
import '../mono-page.css';
import '../mono-lists.css';
import '../components/home/mn/mn.css';

// 조건마다 달라지는 화면(공유 링크 ?n=4&how=coop&g=horror…)이라 검색 결과에는 올리지 않음
export const metadata: Metadata = { title: '친구랑 할 게임 찾기', robots: { index: false } };

// 세일 기간 여부는 빌드 때 정해 넘기고, 종료 시각이 지나면 브라우저(useWinterActive)가 바로 기본 모습으로 돌린다
export default function Find() {
  // useSearchParams를 쓰는 클라이언트 컴포넌트는 Suspense 안에 둔다
  return (
    <main className="page mn mn-inner">
      <Suspense fallback={null}>
        <FindPage winterOn={!MISSION_ON && isWinterSaleActive()} />
      </Suspense>
    </main>
  );
}
