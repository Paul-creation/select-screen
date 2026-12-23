// 메인 순위 3칸 — 많이 하는 게임 / 출시 예정 / 다시 뜨는 중. 칸마다 4개: 1등은 가로 이미지로 크게(위 이미지 + 아래 순위·이름·한 줄 정보), 2~4등은 작은 줄(순위 숫자 + 가로 썸네일 + 이름 + 한 줄 정보)
// 시안: docs/design/WinterMain2.dc.html. "전체"는 /find의 같은 조건 — 많이 하는 게임은 /find?sort=pop(많이 하는 순), 출시 예정은 trend=soon, 다시 뜨는 중은 trend=back
// 겨울 세일 기간엔 가운데 "출시 예정" 칸이 "겨울 세일 게임"(할인율 + 코멘트, 전체 링크는 /winter-sale)으로 바뀐다. 두 칸을 다 그려 두고 브라우저가 종료 시각으로 고른다(WinterSwap)
// 서버 컴포넌트. 줄이 하나도 없는 열은 숨긴다
import type React from 'react';
import GameLink from '../../GameLink';
import MosaicImg from './MosaicImg';
import RankColumns from './RankColumns';
import SectionHead from '../../brand/SectionHead';
import WinterSwap from '../../winter/WinterSwap';
import { wideSrcs } from './wideSrcs';
import { LIST_SIZE, type HomeLists, type ListRow } from '../../../lib/homeMain';
import type { Cover } from '../../../lib/homeMain';
import type { WinterHome } from '../../../lib/winterSaleBuild';
import '../../winter/winter.css';

const COLUMNS: { key: keyof HomeLists; title: string; href?: string; nowLabel?: boolean }[] = [
  { key: 'popular', title: '많이 하는 게임', href: '/find?sort=pop', nowLabel: true },
  { key: 'upcoming', title: '출시 예정', href: '/find?trend=soon' },
  { key: 'rising', title: '다시 뜨는 중', href: '/find?trend=back' },
];

type Line = { id: string; name: string; cover: Cover; sub: React.ReactNode; off?: number }; // off: 2~4등 이름 오른쪽 할인율(겨울 세일 칸)

function Big({ line }: { line: Line }) {
  return (
    <li>
      <GameLink href={`/games/${line.id}`} className="mn-rank-big">
        <span className="mn-rank-big-img"><MosaicImg srcs={wideSrcs(line.cover)} /></span>
        <span className="mn-rank-big-cap">
          <b className="mn-rank-big-n">1</b>
          <span className="mn-rank-text">
            <span className="mn-rank-big-name">{line.name}</span>
            {line.sub && <span className="mn-rank-big-sub">{line.sub}</span>}
          </span>
        </span>
      </GameLink>
    </li>
  );
}

function Small({ line, rank }: { line: Line; rank: number }) {
  return (
    <li>
      <GameLink href={`/games/${line.id}`} className="mn-rank-row">
        <span className="mn-rank-n">{rank}</span>
        <span className="mn-rank-thumb"><MosaicImg srcs={wideSrcs(line.cover)} /></span>
        <span className="mn-rank-text">
          {line.off ? <span className="mn-rank-title"><span className="mn-rank-name">{line.name}</span><b className="wt-rank-off">-{line.off}%</b></span> : <span className="mn-rank-name">{line.name}</span>}
          {line.sub && <span className="mn-rank-sub">{line.sub}</span>}
        </span>
      </GameLink>
    </li>
  );
}

function List({ lines }: { lines: Line[] }) {
  return (
    <ol className="mn-rank-list">
      {lines.slice(0, LIST_SIZE).map((l, i) => (i === 0 ? <Big key={l.id} line={l} /> : <Small key={l.id} line={l} rank={i + 1} />))}
    </ol>
  );
}

function WinterColumn({ winter }: { winter: WinterHome }) {
  const all = `/winter-sale`;
  // 1등은 큰 칸이라 "-25% · 한마디", 2~4등은 이름 오른쪽에 할인율 + 아랫줄엔 한마디만
  const lines: Line[] = winter.ranks.map((r, i) => (i === 0
    ? { id: r.id, name: r.name, cover: r.cover, sub: <>{r.discount > 0 && <><b className="wt-rank-off">-{r.discount}%</b> · </>}{r.comment}</> }
    : { id: r.id, name: r.name, cover: r.cover, sub: r.comment, off: r.discount > 0 ? r.discount : undefined }));
  return (
    <section className="mn-col wt-col wt-vars" aria-labelledby="mn-col-winter">
      <SectionHead id="mn-col-winter" label="겨울 세일 게임" more={{ href: all, text: `${winter.total}개 전체`, hard: true }} />
      <List lines={lines} />
      <a href={all} className="mn-rank-all">겨울 세일 게임 {winter.total}개 전체 →</a>
    </section>
  );
}

export default function RankLists({ lists, winter = null, winterOn = false }: { lists: HomeLists; winter?: WinterHome | null; winterOn?: boolean }) {
  const hasWinter = !!winter && winter.ranks.length > 0;
  const cols = COLUMNS.filter((c) => lists[c.key].length > 0 || (hasWinter && c.key === 'upcoming'));
  if (!cols.length) return null;
  const normal = (c: (typeof COLUMNS)[number]) => {
    const lines: Line[] = lists[c.key].map((row: ListRow, i) => ({ id: row.id, name: row.name, cover: row.cover, sub: row.sub.length > 0 ? (i === 0 && c.nowLabel ? `지금 ${row.sub.join(' · ')}` : row.sub.join(' · ')) : null }));
    return (
      <section key={c.key} className="mn-col" aria-labelledby={`mn-col-${c.key}`}>
        <SectionHead id={`mn-col-${c.key}`} label={c.title} more={c.href ? { href: c.href, text: '전체', hard: true } : undefined} />
        <List lines={lines} />
        {/* 휴대폰: 머리 줄 대신 목록 아래 "○○ 전체 →" (데스크톱은 CSS로 숨김) */}
        {c.href && <a href={c.href} className="mn-rank-all">{c.title} 전체 →</a>}
      </section>
    );
  };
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
