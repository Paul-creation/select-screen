'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import GameLink from './GameLink';
import FindPoster from './find/FindPoster';
import OutboundLink from './OutboundLink';
import { gameName } from '../lib/gameName';
import { getPriceInfo, PRICE_TYPE_LABEL } from '../lib/price';
import { playersText } from '../lib/players';
import { gradeColor } from '../lib/reviewGrade';
import { isComingSoon, comingSoonLabel, hasDemo } from '../lib/release';
import { type GameFilter, type GameSort, type NewsItem, type PostSection, dateLabel } from '../lib/curatorView';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 카드 칸은 목록(gameIndex)과 같은 느슨한 모양
type Game = any;
export type Tab = 'single' | 'collection' | 'news';
const STEP = 8; // 단일 소개는 처음 8개, "이전 게시물 더 보기"를 누를 때마다 8개씩

const FILTERS: { key: GameFilter; label: string }[] = [
  { key: 'sale', label: '지금 할인 중' },
  { key: 'multi', label: '친구랑 멀티' },
  { key: 'soon', label: '출시 예정' },
];
const SORTS: { key: GameSort; label: string }[] = [
  { key: 'recent', label: '최근 소개순' },
  { key: 'discount', label: '할인 큰 순' },
  { key: 'review', label: '평가순' },
];

const factsOf = (g: Game) => ({
  discount: getPriceInfo(g)?.discount ?? 0,
  multi: (g.max_players ?? 0) >= 2,
  soon: isComingSoon(g),
  reviewPercent: Number(g.review_percent) || 0,
  reviewTotal: Number(g.review_total) || 0,
});
const mmdd = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit' }).format(new Date(iso)).replace(/\.\s*/g, '.').replace(/\.$/, '');
const stripQuotes = (t: string) => t.trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, '');
// 따옴표 한 겹으로 감싸 보여준다 (저장된 제목에 이미 따옴표가 있으면 벗기고 다시)
const quoted = (t: string) => `“${stripQuotes(t)}”`;
// 소개 문구 글자 크기 — 공백 포함 글자 수로 (≤18 21px / ≤26 19px / ≤36 17px / 그 이상 15px)
const quoteSize = (t: string) => { const n = [...stripQuotes(t)].length; return n <= 18 ? 21 : n <= 26 ? 19 : n <= 36 ? 17 : 15; };
// 모음집 제목 글자 크기 (≤24 32px / ≤34 28px / 그 이상 24px)
const collTitleSize = (t: string) => { const n = [...stripQuotes(t)].length; return n <= 24 ? 32 : n <= 34 ? 28 : 24; };

// 스팀 가로 헤더(460:215)를 그대로 — 자르거나 흐리게 늘리지 않는다
export function Wide({ game, eager = false }: { game: Game; eager?: boolean }) {
  return <FindPoster game={game} variant="wide" eager={eager} />;
}

// 가격 줄 — 출시 예정(데모 여부) / 무료 / 월 구독·판매처 / 할인 배지 + 가격 + 정가(있을 때만)
export function PriceLine({ game }: { game: Game }) {
  const price = getPriceInfo(game);
  if (isComingSoon(game)) return <span className="cg-soon">{comingSoonLabel(game)}{hasDemo(game) ? ' · 데모 있음' : ''}</span>;
  if (game.is_free) return <span className="cg-price"><b>무료</b></span>;
  if (PRICE_TYPE_LABEL[game.price_type]) return <span className="cg-price"><b className="cg-price-text">{PRICE_TYPE_LABEL[game.price_type]}</b></span>;
  if (!price) return null;
  return (
    <span className="cg-price">
      {price.discount > 0 && <span className="cg-sale">-{price.discount}%</span>}
      <b>{price.formattedFinal}</b>
      {price.discount > 0 && price.formattedOriginal && <s>{price.formattedOriginal}</s>}
    </span>
  );
}

// 인스타그램 원본 게시물 버튼 — 32×32 원형, 아이콘만(Meta 공식 글리프)
function InstaButton({ url, curator, gameId }: { url: string; curator: string; gameId: string | null }) {
  return (
    <OutboundLink href={url} curator={curator} gameId={gameId} className="cg-ig" aria-label="인스타그램 게시물 보기" title="인스타그램 게시물 보기">
      <img src="/brand/instagram-glyph.svg" alt="" width={14} height={14} />
    </OutboundLink>
  );
}

export type Card = { s: PostSection; ids: string[] };

// 펼친 모음집 — 헤더(배지·제목·설명·요약 알약) + 게임 타일 4열 + 마지막 칸 "모음집 전체 보기"(게시물로)
export function CollectionOpen({ card, games, curator, latest }: { card: Card; games: Record<string, Game>; curator: string; latest: boolean }) {
  const { s, ids } = card;
  const list = ids.map((id) => games[id]);
  const sale = list.filter((g) => (getPriceInfo(g)?.discount ?? 0) > 0 && !isComingSoon(g)).length;
  const prices = list.filter((g) => !isComingSoon(g) && !g.is_free && !g.price_type).map((g) => getPriceInfo(g)).filter((p): p is NonNullable<ReturnType<typeof getPriceInfo>> => !!p);
  const low = prices.length ? prices.reduce((a, b) => (b.final < a.final ? b : a)) : null;
  const title = s.titled ? quoted(s.title) : s.title;
  return (
    <section className="cv-coll">
      <div className="cv-coll-top">
        <div className="cv-coll-meta">
          {latest && <span className="cv-badge">최신 모음집</span>}
          <span>게임 {ids.length}개 · {mmdd(s.postedAt)} 소개</span>
        </div>
        <div className="cv-coll-pills">
          {sale > 0 && <span className="cv-pill cv-pill-sale">{sale}개 할인 중</span>}
          {low && <span className="cv-pill">{low.formattedFinal}부터</span>}
          <OutboundLink href={s.url} curator={curator} className="cv-coll-ig"><img src="/brand/instagram-glyph.svg" alt="" width={14} height={14} />게시물 보기 ↗</OutboundLink>
        </div>
      </div>
      <h3 className="cv-coll-title" style={{ fontSize: collTitleSize(s.title) }}>{title}</h3>
      {s.intro && <p className="cv-coll-intro">{s.intro}</p>}
      <ul className="cv-tiles">
        {list.map((g) => (
          <li key={g.id}>
            <GameLink href={`/games/${g.id}`} className="cv-tile">
              <span className="cv-img cv-img-r10"><Wide game={g} /></span>
              <span className="cv-tile-name">{gameName(g)}</span>
              {playersText(g) && <span className="cv-tile-players">{playersText(g)}</span>}
              <PriceLine game={g} />
              {s.notes[g.id] && <span className="cg-coll-tip" role="tooltip"><b>{gameName(g)}</b>{s.notes[g.id]}</span>}
            </GameLink>
          </li>
        ))}
        <li>
          <OutboundLink href={s.url} curator={curator} className="cv-tile-all">모음집 전체 보기 →</OutboundLink>
        </li>
      </ul>
    </section>
  );
}

// 접힌 모음집 — 한 줄: 게임 N개 · 제목 · 미니 썸네일 4개 · 펼치기
export function CollectionRow({ card, games, onOpen }: { card: Card; games: Record<string, Game>; onOpen: () => void }) {
  const { s, ids } = card;
  return (
    <section className="cv-row">
      <span className="cv-row-n">게임 {ids.length}개</span>
      <h3 className="cv-row-title">{s.titled ? quoted(s.title) : s.title}</h3>
      <span className="cv-thumbs" aria-hidden="true">{ids.slice(0, 4).map((id) => <span key={id} className="cv-thumb"><Wide game={games[id]} /></span>)}</span>
      <button type="button" className="cv-row-btn" aria-expanded="false" onClick={onOpen}>펼치기 ↓</button>
    </section>
  );
}

// 계정 프로필 본문 — 탭 "단일 소개 N / 모음집 N"(post_type 기준) + 필터·정렬(두 탭 모두 적용)
// 탭·필터·정렬은 주소(?view=single|collection, ?f=, ?s=)에 담는다 (읽기는 CuratorBody). 예전 ?view=all은 단일, ?post=<주소>는 그 게시물이 속한 탭으로 본다
export default function CuratorGames({ curator, games, sections, news, tab, filterParam, sortParam }: { curator: string; games: Record<string, Game>; sections: PostSection[]; news: NewsItem[]; tab: Tab; filterParam: string; sortParam: string }) {
  const router = useRouter();
  const filters = filterParam.split(',').filter((x): x is GameFilter => FILTERS.some((f) => f.key === x));
  const sort: GameSort = SORTS.some((s) => s.key === sortParam) ? (sortParam as GameSort) : 'recent';

  const go = (mut: (u: URL) => void) => {
    const url = new URL(window.location.href);
    mut(url);
    router.replace(url.pathname + url.search, { scroll: false });
  };
  const setTab = (t: Tab) => go((u) => { u.searchParams.set('view', t); u.searchParams.delete('post'); });
  const toggle = (f: GameFilter) => go((u) => { const next = filters.includes(f) ? filters.filter((x) => x !== f) : [...filters, f]; if (next.length) u.searchParams.set('f', next.join(',')); else u.searchParams.delete('f'); });
  const setSort = (s: GameSort) => go((u) => { if (s === 'recent') u.searchParams.delete('s'); else u.searchParams.set('s', s); });

  const filterKey = filters.join(',');
  // 탭 숫자는 필터와 상관없는 전체 게시물 수. 목록은 필터에 맞는 게임만 남기고(모음집은 그 게임들만), 남은 게임이 없는 게시물은 숨긴다
  const counts = useMemo(() => ({ news: news.length, single: sections.filter((s) => s.postType === 'single').length, collection: sections.filter((s) => s.postType === 'collection').length }), [sections, news]);
  const cards = useMemo(() => {
    const passes = (id: string) => {
      const f = factsOf(games[id]);
      return (!filters.includes('sale') || f.discount > 0) && (!filters.includes('multi') || f.multi) && (!filters.includes('soon') || f.soon);
    };
    const pick = (id: string) => (sort === 'discount' ? factsOf(games[id]).discount : sort === 'review' ? factsOf(games[id]).reviewPercent : 0);
    const list = sections
      .filter((s) => s.postType === tab)
      .map((s) => {
        const ids = s.gameIds.filter(passes);
        return { s, ids: sort === 'recent' ? ids : [...ids].sort((a, b) => pick(b) - pick(a)) };
      })
      .filter((c) => c.ids.length > 0);
    if (sort !== 'recent') list.sort((a, b) => pick(b.ids[0]) - pick(a.ids[0])); // 게시물 순서는 안 남은 게임 중 최고값 기준 (정렬은 안정)
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- passes는 filters만 읽는다
  }, [sections, games, tab, filterKey, sort]);

  // 탭·필터·정렬이 바뀌면 처음 8개부터
  const resetKey = `${tab}|${filterKey}|${sort}`;
  const [shownState, setShownState] = useState({ key: resetKey, n: STEP });
  const shown = shownState.key === resetKey ? shownState.n : STEP;
  // 모음집: 목록 맨 앞(= 최신) 한 장만 펼쳐 보이고, 나머지는 한 줄로 접어 둔다. 눌러서 펼친 것만 기억
  const [opened, setOpened] = useState<string[]>([]);

  // 최신 모음집 띠 — 단일 소개 탭에서만. 필터와 상관없이 가장 최근 모음집 하나
  const latestColl = sections.find((s) => s.postType === 'collection') ?? null;
  const latestGames = latestColl ? latestColl.gameIds.map((id) => games[id]).filter(Boolean) : [];

  return (
    <>
      {tab === 'single' && latestColl && latestGames.length > 0 && (
        <a className="cv-strip" href="?view=collection" onClick={(e) => { e.preventDefault(); setTab('collection'); }}>
          <span className="cv-badge">최신 모음집</span>
          <span className="cv-strip-title">{latestColl.titled ? quoted(latestColl.title) : latestColl.title}</span>
          <span className="cv-thumbs" aria-hidden="true">{latestGames.slice(0, 4).map((g) => <span key={g.id} className="cv-thumb"><Wide game={g} /></span>)}</span>
          <span className="cv-strip-n">게임 {latestGames.length}개 →</span>
        </a>
      )}

      <div className="cv-controls">
        <div className="cv-tabs" role="tablist" aria-label="보기 전환">
          {([['single', '단일 소개'], ['collection', '모음집'], ['news', '뉴스']] as const).filter(([key]) => key !== 'news' || news.length > 0 || tab === 'news').map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className="cv-tab" onClick={() => setTab(key)}>{label} <span className="cv-tab-n">{counts[key]}</span></button>
          ))}
        </div>
        {tab !== 'news' && <div className="cv-ctl-right">
          <div className="cv-chips" role="group" aria-label="필터">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" className="cv-chip" aria-pressed={filters.includes(f.key)} onClick={() => toggle(f.key)}>{f.label}</button>
            ))}
          </div>
          <span className="cv-vsep" aria-hidden="true" />
          <label className="cv-sort">
            <span>정렬</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as GameSort)}>
              {SORTS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
          </label>
        </div>}
      </div>

      {tab === 'news' ? (
        news.length === 0 ? <p className="tl-note">뉴스 게시물이 없어요.</p> : (
          <ul className="cv-news">
            {news.map((n) => (
              <li key={n.key} className="cv-news-card">
                <span className="cv-news-top"><span className="cv-news-date">{dateLabel(n.postedAt)}</span><span className="cv-news-chip">뉴스</span></span>
                <h3 className="cv-news-title">{n.title || '인스타그램 게시물'}</h3>
                <OutboundLink href={n.url} curator={curator} className="cv-news-link">원본 게시물 보기 ↗</OutboundLink>
              </li>
            ))}
          </ul>
        )
      ) : cards.length === 0 ? (
        <p className="tl-note">{filters.length ? '조건에 맞는 게시물이 없어요.' : tab === 'single' ? '단일 소개 게시물이 없어요.' : '모음집 게시물이 없어요.'}</p>
      ) : tab === 'single' ? (
        <>
        <ul className="cv-single">
          {cards.slice(0, shown).map(({ s, ids }, i) => {
            const g = games[ids[0]];
            const pct = Number(g.review_percent) || 0;
            const color = gradeColor(g.review_summary, pct || null);
            return (
              <li key={s.key} className="cv-card">
                <span className="cv-img"><Wide game={g} eager={i < 3} /></span>
                <span className="cv-card-body">
                  {s.titled && <span className="cv-quote" style={{ fontSize: quoteSize(s.title) }}>{quoted(s.title)}</span>}
                  <span className="cv-meta">
                    <b className="cv-game">{g.name ?? gameName(g)}</b>
                    {playersText(g) && <span>{playersText(g)}</span>}
                    {pct > 0 && <span className="cv-rate"><i style={{ background: color }} aria-hidden="true" />{g.review_summary ? `${g.review_summary} ` : ''}{pct}%</span>}
                  </span>
                  <span className="cv-card-foot">
                    <PriceLine game={g} />
                    <span className="cv-date">{mmdd(s.postedAt)} 소개<InstaButton url={s.url} curator={curator} gameId={g.id} /></span>
                  </span>
                </span>
                {/* 카드 전체가 게임 상세 링크(::after로 덮음), 인스타 버튼만 그 위 */}
                <GameLink href={`/games/${g.id}`} className="cv-cover" aria-label={`${gameName(g)} 게임 정보`} />
              </li>
            );
          })}
        </ul>
        {cards.length > shown && <button type="button" className="cg-more" onClick={() => setShownState({ key: resetKey, n: shown + STEP })}>이전 게시물 더 보기 →</button>}
        </>
      ) : (
        <div className="cv-colls">
          {cards.map((c, i) => {
            const open = i === 0 || opened.includes(c.s.key);
            return open
              ? <CollectionOpen key={c.s.key} card={c} games={games} curator={curator} latest={c.s.key === latestColl?.key} />
              : <CollectionRow key={c.s.key} card={c} games={games} onOpen={() => setOpened((o) => [...o, c.s.key])} />;
          })}
        </div>
      )}
      <p className="curator-note">가격·할인·스팀 평가는 매일 갱신돼요.</p>
    </>
  );
}
