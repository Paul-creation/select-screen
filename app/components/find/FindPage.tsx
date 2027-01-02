'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AbSearch from '../home/ab/AbSearch';
import FindFilters from './FindFilters';
import { FindGameCard, FindHero, FindStrip, type CardEnv } from './FindList';
import ShareButton from '../ShareButton';
import Loader from '../status/Loader';
import FrostDefs from '../winter/FrostDefs';
import { WinterSky } from '../winter/WinterScenery';
import { SearchCap } from '../winter/WinterCaps';
import { useWinterActive } from '../winter/useWinterActive';
import { useMyPc } from '../pcspec/useMyPc';
import { useOwned } from '../owned/useOwned';
import { useGameIndex } from '../../lib/useGameIndex';
import { makeAbCtx, makeKwMatcher } from '../../lib/abCtx';
import { EMPTY_QUERY, PRICE_ALL, SORTS, isEmptyQuery, parseQuery, queryHref, sortGames, sortOf, type AbQuery, type SortKey } from '../../lib/abSearch';
import { appliedChips, filterGames, findRanked, type FindEnv } from '../../lib/findSearch';
import { BUNDLES, buildStrip, pickDistinct, showBundles } from '../../lib/findRank';
import { FIND_PAGE, HERO_SLOTS, STRIP } from '../../lib/findConst';
import { findLead, findTitle } from '../../lib/findText';
import { MAX_COMPARE, compareBlockReason } from '../../lib/compareRule';
import { readPick, useComparePick, writePick } from '../../lib/compareStore';
import { useFindStats } from '../../lib/useFindStats';
import { gameName } from '../../lib/gameName';
import '../home/ab/ab.css';
import './find.css';
import { COMPARE_ENABLED } from '../../lib/compareFlag';

// 통합 /find — 시안: docs/design/FindWinter.dc.html. 위쪽 제목(조건 문장)·결과 수·검색창(누구랑·어떻게·뭐 할까 + 다시 찾기) → 1~3등 카드 → 가로 필터 칩 + 정렬 → 4등부터 격자
// 모든 조건은 주소 쿼리 하나(lib/abSearch AbQuery)가 들고 있고, 검색창과 필터는 같은 값을 본다 — 필터에서 인원을 바꾸면 검색창 "누구랑"도 바뀐다
// 조건·정렬이 바뀌면 주소만 history.replaceState로 갈아 끼운다(useSearchParams가 따라온다). 필터 펼침·"더 보기" 개수는 주소에 안 싣는다
// 아무 조건도 정렬도 없이 들어오면 순위 대신 묶음(둘이서·넷이서·만 원 이하)을 보인다. 순위·역할·장르 섞기는 lib/findRank, 숫자는 lib/findConst
// 세일 기간(winterOn)에는 메인과 같은 밤 풍경·검색창 눈·카드 호버 서리를 덮는다 — 끝나면 색과 장식만 기본으로 돌아가고 배치와 순위는 그대로
export const HIDE_OWNED_KEY = 'jdn_hide_owned'; // 보유 게임 빼고 보기 — 로컬에만 저장하고 주소엔 안 담는다

// 펼친 필터(더 좁히기 아래쪽)에 걸린 조건이 있나 — 그런 주소(인원별 추천 "더 보기" 등)로 들어오면 필터를 펼쳐서 보여 준다
const hasExpandedFilter = (q: AbQuery) =>
  q.trend.length > 0 || q.mypc || q.mode.length > 0 || q.net.length > 0 || !!q.size || q.story || q.price[0] !== PRICE_ALL[0] || q.price[1] !== PRICE_ALL[1] ||
  q.demo || q.low || (q.barrier.length > 0 && !(q.barrier.length === 1 && q.barrier[0] === '낮음')) || q.rev || q.tv || q.act.length > 0 || q.tags.length > 0 || q.ex.length > 0;

// + 비교 — 비교함(lib/compareStore)에 담고 뺀다. 싱글끼리·멀티끼리만, 최대 3개 (lib/compareRule)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useFindCompare(games: any[] | null) {
  const { ids } = useComparePick();
  const [notice, setNotice] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const say = (m: string) => {
    setNotice(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(''), 2500);
  };
  // 새로 담았을 때만 true
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toggle = (g: any): boolean | void => {
    const now = readPick();
    if (now.includes(g.id)) { setNotice(''); writePick(now.filter((id) => id !== g.id), { source: 'find' }); return; }
    if (now.length >= MAX_COMPARE) return say(`최대 ${MAX_COMPARE}개까지 비교할 수 있어요`);
    const list = now.map((id) => games?.find((x) => x.id === id)).filter(Boolean);
    const reason = compareBlockReason(list, g);
    if (reason) return say(reason);
    setNotice('');
    writePick([...now, g.id], { bump: true, meta: [{ id: g.id, name: gameName(g), thumb: g.cover_image_url || g.card_image_url }], source: 'find' });
    return true;
  };
  return { ids, notice, toggle };
}

export default function FindPage({ winterOn = false }: { winterOn?: boolean }) {
  const sp = useSearchParams();
  const index = useGameIndex();
  const q = useMemo(() => parseQuery(sp), [sp]);
  const ctx = useMemo(() => makeAbCtx(index.tree), [index.tree]);
  const kw = useMemo(() => makeKwMatcher(index.tree), [index.tree]);
  const { pc } = useMyPc();
  const owned = useOwned();
  const compare = useFindCompare(index.games);
  const night = useWinterActive(winterOn); // 세일 종료 시각이 지나면 브라우저에서 바로 기본 모습으로

  const [shown, setShown] = useState(FIND_PAGE);
  const [open, setOpen] = useState(() => hasExpandedFilter(q));

  // 보유 게임 빼고 보기 — 로그인했고 공개 보유 목록이 1개 이상일 때만 칩이 보이고 걸린다. 선택은 localStorage(jdn_hide_owned)에만
  const [hideOwned, setHideOwnedState] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 바깥(localStorage)에서 한 번 읽어 오는 초기화
  useEffect(() => { try { setHideOwnedState(localStorage.getItem(HIDE_OWNED_KEY) === '1'); } catch {} }, []);
  const setHideOwned = useCallback((v: boolean) => {
    setHideOwnedState(v);
    try { if (v) localStorage.setItem(HIDE_OWNED_KEY, '1'); else localStorage.removeItem(HIDE_OWNED_KEY); } catch {}
  }, []);
  const ownedAvailable = owned.ready && owned.visibility === 'public' && owned.count > 0;
  const hideOwnedActive = hideOwned && ownedAvailable;

  const env: FindEnv = useMemo(
    () => ({ tree: index.tree, ctx, kw, myPc: pc, owned: hideOwnedActive ? (a) => (a == null ? false : owned.has(a)) : null }),
    [index.tree, ctx, kw, pc, hideOwnedActive, owned],
  );
  const ranked = useMemo(() => (index.games ? findRanked(index.games, q, env) : null), [index.games, q, env]);
  const list = ranked?.games ?? null;
  const bundleMode = showBundles(q, isEmptyQuery(q)); // 조건도 정렬도 없이 들어왔다

  // 조건 없는 /find — 묶음마다 순위 순서로 줄 세우고, 이미 나온 게임을 뺀 6개씩
  const bundles = useMemo(() => {
    if (!bundleMode || !index.games) return null;
    const lists = BUNDLES.map((b) => sortGames(filterGames(index.games!, b.query, env), { ...b.query, sort: 'fit' }, ctx));
    const picked = pickDistinct(lists);
    return BUNDLES.map((def, i) => ({ def, games: picked[i] }));
  }, [bundleMode, index.games, env, ctx]);

  // 1~3등 역할 카드를 쓰는 검색인가 (잘 맞는 순 · 조건 있음 · 결과 6개 이상)
  const heroN = ranked?.useRoles ? HERO_SLOTS : 0;
  // 결과 중간 줄 — 인원 2~5명을 골랐을 때만. 점수순으로 줄 세운 결과에서 앞 9개와 겹치지 않는 유료 게임
  const strip = useMemo(() => {
    if (!list || list.length <= STRIP.afterRank) return null;
    return buildStrip(sortGames(list, { ...q, sort: 'fit' }, ctx), q, list.slice(0, STRIP.afterRank));
  }, [list, q, ctx]);

  // 조건이 바뀌면 처음 24개부터 (정렬만 바뀔 땐 그대로)
  const condKey = queryHref({ ...q, sort: null });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 조건(주소)이 바뀔 때 목록 길이를 되돌리는 동기화
    setShown(FIND_PAGE);
  }, [condKey]);

  const go = useCallback((next: AbQuery) => { window.history.replaceState(null, '', queryHref(next)); }, []);
  const clearAll = () => { go({ ...EMPTY_QUERY, sort: q.sort }); setHideOwned(false); };

  const chips = appliedChips(q, index.tree, hideOwnedActive, () => setHideOwned(false));
  const sort = sortOf(q);
  const countFn = useCallback((next: AbQuery) => (index.games ? filterGames(index.games, next, env).length : null), [index.games, env]);

  const applyFilters = () => {
    document.getElementById('find-h')?.scrollIntoView({ block: 'start' });
    if (window.matchMedia('(max-width: 767px)').matches) setOpen(false);
  };

  const onePerson = q.n != null && q.nTo == null ? q.n : null;
  // 노출·클릭 하루 합계 — 검색어는 보내지 않는다(condKey는 같은 조건인지 가리는 데만 쓰고 브라우저 밖으로 안 나간다)
  const { attach: statsRoot, compared: statsCompared } = useFindStats('find', `${queryHref(q)}|${hideOwnedActive}`, { sort, n: onePerson ?? 0, how: q.how ?? '' });
  const cardEnv: CardEnv = {
    q, ctx, night, picked: compare.ids, n: onePerson, stats: !bundleMode,
    onCompare: (g) => { if (compare.toggle(g)) statsCompared(g.id); },
  };
  const hasFilters = chips.some((c) => !['who', 'how', 'kw'].includes(c.key) && !c.key.startsWith('g-'));
  const title = bundleMode ? '친구랑 할 게임 찾기' : findTitle(q, hasFilters);
  const heroLabeled = ranked ? ranked.roles.length === HERO_SLOTS && ranked.roles.every(Boolean) : false;
  const lead = !list ? '' : bundleMode ? `전체 ${list.length.toLocaleString('ko-KR')}개 중에서 인원·가격으로 먼저 묶어 봤어요.` : findLead(list.length, heroN, heroLabeled);

  // 정렬 — 칩 줄 오른쪽 (묶음 화면에서는 아직 아무 정렬도 고르지 않은 상태)
  const sortBar = (
    <span className="fd-seg" role="group" aria-label="정렬">
      {SORTS.map(([k, label]) => <button key={k} type="button" aria-pressed={!bundleMode && sort === k} onClick={() => go({ ...q, sort: k as SortKey })}>{label}</button>)}
    </span>
  );

  const rest = list ? list.slice(heroN) : [];
  const gridGames = rest.slice(0, shown);

  return (
    <div ref={statsRoot} className={`fd-root wt-vars${night ? ' wt-page wt-night' : ''}`}>
      {night && <><FrostDefs /><WinterSky /></>}
      <div className={`ab-res mn-wrap fd${night ? ' fd-wt' : ''}`}>
        <header className="fd-top">
          <div className="fd-top-text">
            <h1 id="find-h" className="fd-h1">{title}</h1>
            {lead && <p className="fd-lead">{lead}</p>}
          </div>
          <ShareButton variant="text" title="게임 검색 결과" text="이 조건으로 찾은 게임들 같이 보자!" />
        </header>

        <div className={`fd-search${night ? ' wt-search' : ''}`}>
          {night && <SearchCap />}
          <AbSearch games={index.games} initial={q} variant="results" onSubmit={go} countFn={countFn} />
        </div>

        {!list ? (
          index.error ? (
            <div className="results-empty">
              <p className="results-empty-title">게임 목록을 불러오지 못했어요</p>
              <div className="results-empty-actions"><button type="button" className="btn btn-outline" onClick={index.retry}>다시 시도</button></div>
            </div>
          ) : <Loader />
        ) : (
          <>
            {!bundleMode && list.length > 0 && heroN > 0 && <FindHero games={list.slice(0, heroN)} roles={ranked!.roles} env={cardEnv} />}

            <FindFilters
              q={q} go={go} games={index.games} tree={index.tree} count={list.length} loaded={!!index.games}
              open={open} onToggle={() => setOpen((v) => !v)} onApply={applyFilters}
              hideOwned={hideOwnedActive} setHideOwned={setHideOwned} ownedAvailable={ownedAvailable}
              toolbar={sortBar}
            />

            {chips.length > 0 && (
              <div className="fd-applied" aria-label="적용된 필터">
                {chips.map((c) => (
                  <button key={c.key} type="button" className="fd-applied-chip" aria-label={`${c.label} 해제`} onClick={() => go(c.clear(q))}>{c.label} <span aria-hidden="true">×</span></button>
                ))}
                <button type="button" className="fd-clear" onClick={clearAll}>전체 지우기</button>
              </div>
            )}
            {COMPARE_ENABLED && <p className="fd-toolbar-note" role="status">{compare.notice || `+ 비교로 최대 ${MAX_COMPARE}개까지`}</p>}

            {bundleMode && bundles ? (
              <>
                {bundles.map(({ def, games }, bi) => (
                  <section key={def.key} className="fd-bundle" aria-labelledby={`fd-b-${def.key}`}>
                    <div className="fd-bundle-head">
                      <h2 id={`fd-b-${def.key}`} className="fd-bundle-title">{def.title}</h2>
                      <a className="fd-bundle-all" href={queryHref(def.query)} onClick={(e) => { e.preventDefault(); go(def.query); }}>전체 보기 →</a>
                    </div>
                    <ul className="fd-grid">
                      {games.map((g, i) => <FindGameCard key={g.id} g={g} rank={i + 1} variant="grid" env={cardEnv} tour={bi === 0 && i === 0} eager={bi === 0} />)}
                    </ul>
                  </section>
                ))}
                <div className="results-more">
                  <a className="btn btn-outline fd-all-btn" href={queryHref({ ...EMPTY_QUERY, sort: 'hot' })} onClick={(e) => { e.preventDefault(); go({ ...EMPTY_QUERY, sort: 'hot' }); }}>전체 게임 보기</a>
                </div>
              </>
            ) : list.length === 0 ? (
              <div className="results-empty">
                <p className="results-empty-title">맞는 게임을 찾지 못했어요</p>
                <p className="results-empty-summary">조건을 줄이거나 바꿔서 다시 찾아 보세요.</p>
                <div className="results-empty-actions"><button type="button" className="btn btn-outline" onClick={clearAll}>조건 모두 지우기</button></div>
              </div>
            ) : (
              <>
                <ul className="fd-grid" aria-label="검색 결과">
                  {gridGames.map((g, i) => {
                    const rank = heroN + i + 1;
                    return [
                      <FindGameCard key={g.id} g={g} rank={rank} variant="grid" env={cardEnv} showRank tour={heroN === 0 && i === 0} eager={i < 6} />,
                      rank === STRIP.afterRank && strip ? <FindStrip key="strip" strip={strip} night={night} /> : null,
                    ];
                  })}
                </ul>
                <p className="fd-sub">✓ 는 고른 조건에 맞는 이유, ⚠ 는 알아둘 점이에요.</p>
                {rest.length > shown && (
                  <div className="results-more">
                    <button type="button" className="btn btn-outline" onClick={() => setShown((n) => n + FIND_PAGE)}>더 보기 ({heroN + shown}/{list.length})</button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
