// 메인 3단 리스트 — 인기 차트 / 출시 예정 / 다시 뜨는 중. 각 5개: 순위 숫자(Inter 900) + 작은 세로 표지 + 이름 + 한 줄 정보
// "더 보기"는 /find의 같은 조건으로 간다 — 인기 차트는 필터 없는 /find(뜨는 순), 출시 예정은 trend=soon, 다시 뜨는 중은 trend=back
// 겨울 세일 기간엔 가운데 "출시 예정" 칸이 "겨울 세일 게임"(할인율 + 코멘트, 전체 링크는 /winter-sale)으로 바뀐다. 두 칸을 다 그려 두고 브라우저가 종료 시각으로 고른다(WinterSwap)
// 서버 컴포넌트. 줄이 하나도 없는 열은 숨긴다
import GameLink from '../../GameLink';
import PosterImage from './PosterImage';
import RankColumns from './RankColumns';
import SectionHead from '../../brand/SectionHead';
import WinterSwap from '../../winter/WinterSwap';
import type { HomeLists, ListRow } from '../../../lib/homeMain';
import type { WinterHome } from '../../../lib/winterSaleBuild';
import '../../winter/winter.css';

const COLUMNS: { key: keyof HomeLists; title: string; href?: string }[] = [
  { key: 'popular', title: '인기 차트', href: '/find?sort=pop' },
  { key: 'upcoming', title: '출시 예정', href: '/find?trend=soon' },
  { key: 'rising', title: '다시 뜨는 중', href: '/find?trend=back' },
];

function Row({ row, rank }: { row: ListRow; rank: number }) {
  return (
    <li>
      <GameLink href={`/games/${row.id}`} className="mn-rank-row">
        <span className="mn-rank-n">{rank}</span>
        <span className="mn-mini sb-host"><PosterImage cover={row.cover} brackets /></span>
        <span className="mn-rank-text">
          <span className="mn-rank-name">{row.name}</span>
          {row.sub.length > 0 && <span className="mn-rank-sub">{row.sub.join(' · ')}</span>}
        </span>
      </GameLink>
    </li>
  );
}

function WinterColumn({ winter }: { winter: WinterHome }) {
  const all = `/winter-sale`;
  return (
    <section className="mn-col wt-col" aria-labelledby="mn-col-winter">
      <SectionHead id="mn-col-winter" label="겨울 세일 게임" more={{ href: all, text: `${winter.total}개 전체`, hard: true }} />
      <ol className="mn-rank-list">
        {winter.ranks.map((r, i) => (
          <li key={r.id}>
            <GameLink href={`/games/${r.id}`} className="mn-rank-row">
              <span className="mn-rank-n">{i + 1}</span>
              <span className="mn-mini sb-host"><PosterImage cover={r.cover} brackets /></span>
              <span className="mn-rank-text">
                <span className="mn-rank-name">{r.name}</span>
                <span className="mn-rank-sub wt-rank-sub">{r.discount > 0 && <><b className="wt-rank-off wt-vars">-{r.discount}%</b> · </>}{r.comment}</span>
              </span>
            </GameLink>
          </li>
        ))}
      </ol>
      <a href={all} className="mn-rank-all">겨울 세일 게임 {winter.total}개 전체 →</a>
    </section>
  );
}

export default function RankLists({ lists, winter = null, winterOn = false }: { lists: HomeLists; winter?: WinterHome | null; winterOn?: boolean }) {
  const hasWinter = !!winter && winter.ranks.length > 0;
  const cols = COLUMNS.filter((c) => lists[c.key].length > 0 || (hasWinter && c.key === 'upcoming'));
  if (!cols.length) return null;
  const normal = (c: (typeof COLUMNS)[number]) => (
    <section key={c.key} className="mn-col" aria-labelledby={`mn-col-${c.key}`}>
      <SectionHead id={`mn-col-${c.key}`} label={c.title} more={c.href ? { href: c.href, text: '전체', hard: true } : undefined} />
      <ol className="mn-rank-list">
        {lists[c.key].map((row, i) => <Row key={row.id} row={row} rank={i + 1} />)}
      </ol>
      {/* 휴대폰: 머리 줄 대신 목록 아래 "○○ 전체 →" (데스크톱은 CSS로 숨김) */}
      {c.href && <a href={c.href} className="mn-rank-all">{c.title} 전체 →</a>}
    </section>
  );
  return (
    <RankColumns
      titles={cols.map((c) => c.title)}
      winterTitles={cols.map((c) => (hasWinter && c.key === 'upcoming' ? '겨울 세일 게임' : null))}
      winterOn={winterOn}
      panels={cols.map((c) => (hasWinter && c.key === 'upcoming'
        ? <WinterSwap key={c.key} active={winterOn} winter={<WinterColumn winter={winter!} />} normal={lists.upcoming.length > 0 ? normal(c) : null} />
        : normal(c)))}
    />
  );
}
