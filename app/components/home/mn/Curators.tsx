// 메인 "인스타에서 봤던 그 게임" — 큐레이터별 모자이크 카드 그리드(모바일 ≤640px은 가로 스크롤 스냅). 최근 소개한 게임 3개의 가로 이미지를 큰 칸 1 + 작은 칸 2로 붙인다
// 데이터는 서버(page.tsx → getHomeCurators)가 고름: 동의 계정(show_on_home) 2개 미만이면 null이라 섹션 자체를 그리지 않는다
// 카드 전체 링크는 이름 링크의 ::after로 펼친 것(a 안에 a 금지) — 인스타그램 링크는 그 위(z-index)에 따로 둔다. 큐레이터 목록 페이지가 아직 없어 "전체 보기"는 없음
import Link from 'next/link';
import MosaicImg from './MosaicImg';
import OutboundLink from '../../OutboundLink';
import type { HomeCurators } from '../../../lib/curators';
import type { Cover } from '../../../lib/homeMain';

// 후보 순서: 저장된 가로 이미지(해시 포함) → 조립한 스팀 주소(해시 없음, 새 게임은 404) → 없으면 칸을 비움
const wideSrcs = (c: Cover): string[] => [c.wide, c.appid ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${c.appid}/header.jpg` : null].filter((s): s is string => !!s);

export default function Curators({ data }: { data: HomeCurators | null }) {
  if (!data) return null;
  return (
    <section className="mn-sec mn-cur" aria-labelledby="mn-curators-title">
      <header className="mn-cur-head">
        <p className="mn-cur-label">큐레이터 아카이브</p>
        <h2 id="mn-curators-title" className="mn-cur-title">인스타에서 봤던 그 게임</h2>
        <p className="mn-cur-desc">저장만 해두고 잊어버린 그 게임, 소개한 계정별로 모아뒀어요.</p>
      </header>
      <ul className="mn-cur-grid">
        {data.cards.map((c) => {
          const shots = c.covers.map(wideSrcs).filter((l) => l.length > 0).slice(0, 3);
          return (
            <li key={c.handle} className="mn-cur-card">
              {shots.length > 0 && (
                <span className={`mn-cur-mosaic n${shots.length}`} aria-hidden="true">
                  {shots.map((srcs, i) => <MosaicImg key={i} srcs={srcs} />)}
                </span>
              )}
              <div className="mn-cur-body">
                <div className="mn-cur-row">
                  {c.avatarUrl
                    // eslint-disable-next-line @next/next/no-img-element -- 이미지 최적화 안 씀(next.config images.unoptimized)
                    ? <img className="mn-cur-av" src={c.avatarUrl} alt="" width={60} height={60} loading="lazy" decoding="async" />
                    : <span className="mn-cur-av mn-cur-av-ph" aria-hidden="true">{[...c.displayName][0]}</span>}
                  <span className="mn-cur-badge">게임 {c.gameCount}개</span>
                </div>
                <h3 className="mn-cur-name"><Link href={`/c/${encodeURIComponent(c.handle)}`} className="mn-cur-link">{c.displayName}</Link></h3>
                <p className="mn-cur-handle">@{c.handle}</p>
                {c.recent.length > 0 && <p className="mn-cur-recent">최근 소개 · {c.recent.join(', ')}</p>}
              </div>
              <div className="mn-cur-foot">
                <span className="mn-cur-more">아카이브 보기 →</span>
                {c.instagramUrl && (
                  <OutboundLink href={c.instagramUrl} curator={c.handle} className="mn-cur-ig">
                    <img src="/brand/instagram-glyph.svg" alt="" width={14} height={14} />인스타그램
                  </OutboundLink>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
