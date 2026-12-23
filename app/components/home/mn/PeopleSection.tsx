'use client';

import { useMemo } from 'react';
import PosterCard, { posterBadge } from './PosterCard';
import { useMyPc } from '../../pcspec/useMyPc';
import { toUserPc } from '../../../lib/myPc';
import { runsOnMyPc } from '../../../lib/specJudge';
import { getPriceInfo } from '../../../lib/price';
import { hasDemo, type ReleaseGame } from '../../../lib/release';
import type { PeopleRecs as Data } from '../../../lib/peopleRecs';
import { choosePeopleGames } from '../../../lib/peopleShow';
import { usePeople } from '../PeopleContext';
import { peopleLabel, peopleHref, trendingHref } from '../PeopleSelect';
import LibraryLink from '../LibraryLink';
import PeopleTabs from './PeopleTabs';
import PeopleChips from './PeopleChips';

// 메인 "오늘 몇 명이야?"(인원별 추천) — 서버가 인원 4종 후보를 한 번에 보냈으므로 인원 탭을 눌러도 이동·추가 요청 없이 바로 바뀐다
// 후보(재부상 + 신작, 날짜 시드 순서)에서 필터 칩(무료·출시 전 데모·지금 할인 중)을 거치고, 내 PC 토글이 켜져 있으면 최소 사양 통과 게임만 거른 뒤(규칙은 lib/peopleShow) 앞 6개를 세로 표지 카드로
// 6장은 컨테이너 폭에 딱 맞는 격자(데스크톱 6열 · 태블릿 3열 · 휴대폰 2~3열) — 가로 스크롤이 없어 잘리는 카드가 없다
const SHOW = 6;

export default function PeopleSection({ recs }: { recs: Data | null }) {
  const { n, myPcOn, setMyPcOn, chips } = usePeople();
  const { pc, ready } = useMyPc();
  const myPcActive = ready && !!pc && myPcOn;
  const chipOn = chips.free || chips.demo || chips.sale || chips.fs;
  const { games, filteredOut } = useMemo(() => {
    if (!recs) return { games: [], filteredOut: false };
    const user = myPcActive && pc ? toUserPc(pc) : null;
    // 우당탕 협동 칩: 후보 8개가 아니라 서버가 전체에서 고른 이 인원 탭의 인기순 6개(recs.fs). 다른 칩은 그 위에 그대로 건다
    const pool = (chips.fs ? recs.fs[n] : recs.ids[n]).map((id) => recs.games[id]).filter((g) =>
      (!chips.free || !!g.is_free) && (!chips.demo || hasDemo(g as ReleaseGame)) && (!chips.sale || (getPriceInfo(g)?.discount ?? 0) > 0));
    return choosePeopleGames(pool, user ? (g) => runsOnMyPc(user, g) : null, SHOW);
  }, [recs, n, myPcActive, pc, chips]);
  // 지금 켜진 칩을 /find 주소에 그대로 실어 "전체 보기"가 같은 조건으로 열리게
  const chipQuery = `${chips.free || chips.sale ? `&o=${[chips.free ? 'free' : '', chips.sale ? 'sale' : ''].filter(Boolean).join(',')}` : ''}${chips.demo ? '&demo=1' : ''}${chips.fs ? '&fs=1' : ''}`;
  // 우당탕 협동 칩이 켜져 있으면 전체 보기는 모음 페이지(/friendslop) — 지금 인원 탭과 무료·할인 칩을 넘긴다 (5는 "5인 이상")
  const fsHref = `/friendslop?players=${n}${chips.free ? '&free=1' : ''}${chips.sale ? '&sale=1' : ''}`;
  const allHref = chips.fs ? fsHref : `${peopleHref(n, myPcActive)}${chipQuery}`;
  // 추천 데이터가 없어도 머리(제목 + 인원 탭)는 그린다 — 탭이 그 인원의 검색 결과로 가는 길이라서
  return (
    <section className="mn-sec mn-sec-people" aria-labelledby="mn-people-title">
      {/* 머리 한 줄: 제목 → 인원 탭 → 세로 구분선 → 빠른 필터 칩 → 맨 오른쪽 "더 보기 →" (좁으면 줄바꿈) */}
      <div className="mn-people-head">
        <div className="mn-people-top">
          <h2 id="mn-people-title" className="mn-people-title">오늘 몇 명이야?</h2>
          <a href={trendingHref(n, myPcActive)} className="sec-more mn-people-more">더 보기 →</a>
        </div>
        <PeopleTabs />
        <span className="mn-vsep" aria-hidden="true" />
        <PeopleChips />
      </div>
      {filteredOut && (
        <p className="mn-note">
          내 PC 사양을 통과한 추천이 없어 전체 추천을 보여줘요
          <button type="button" className="mn-chip" onClick={() => setMyPcOn(false)}>내 PC 필터 끄기</button>
        </p>
      )}
      {!recs ? null : games.length > 0 ? (
        <ul className="mn-grid mn-grid-people" aria-label={`${peopleLabel(n)} 추천 게임 목록`}>
          {games.map((g, i) => <li key={g.id}><PosterCard compact people={n} game={g} eager={i < 3} tourId={i === 0 ? 'first-card' : undefined} badge={posterBadge(g, recs.badges[g.id])} /></li>)}
        </ul>
      ) : (
        <p className="mn-note">
          {chipOn ? '고른 조건에 맞는 추천 게임이 지금은 없어요' : '조건에 맞는 추천 게임이 아직 없어요'}
          {chipOn && <a href={allHref} className="sec-more">이 조건으로 전체 게임 보기 →</a>}
        </p>
      )}
      {recs && <div className="mn-links">
        {/* 위쪽 "더 보기 →"와 겹쳐서 일반 모드에서는 뺀다 — 우당탕 협동 칩일 때만 /friendslop 모음으로 가는 링크 */}
        {chips.fs && <a href={allHref} className="sec-more">우당탕 협동 {recs.fsTotal}개 전체 보기 →</a>}
        <LibraryLink />
      </div>}
    </section>
  );
}
