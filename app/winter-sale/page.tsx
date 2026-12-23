import type { Metadata } from 'next';
import WinterSaleView from '../components/winter/WinterSaleView';
import { getWinterData } from '../lib/winterSaleData';
import { toWinterHome } from '../lib/winterSaleBuild';
import { isWinterSaleActive } from '../lib/winterSale';
import { BASE_OG } from '../lib/site';
import '../brand-tokens.css';
import '../mono-page.css';
import '../mono-lists.css';

// 겨울 세일 기획전 — 가격·할인은 DB 값이라 1시간마다 새로 만든다. 종료 시각 뒤에도 페이지는 남고 "2026 겨울 세일은 끝났어요"로 바뀐다 (종료 시각: lib/winterSale 한 곳)
export const revalidate = 3600;

const TITLE = '스팀 겨울 세일, 친구랑 할 게임만 모았어요';
const DESCRIPTION = '할인 게임 수천 개 중 이번 겨울에 친구랑 할 만한 것만 골랐어요. 인원·가격·할인율을 한눈에 비교하세요.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/winter-sale' },
  openGraph: { ...BASE_OG, title: TITLE, description: DESCRIPTION, url: '/winter-sale' },
};

export default async function WinterSalePage() {
  const data = await getWinterData().catch(() => null);
  const home = data ? toWinterHome(data) : null;
  return (
    <main className="page mn mn-inner">
      <WinterSaleView games={data?.games ?? []} slides={home?.slides ?? []} priceDate={data?.priceDate ?? null} active={isWinterSaleActive()} />
    </main>
  );
}
