// 담당: Paul(메인 배너·디자인)
'use client';

import AiPickBar from '../ai/AiPickBar';
import MemberHeadline from './MemberHeadline';
import GameLink from '../../GameLink';
import type { HeroFeatured } from '../../../lib/homeMain';
import type { WinterHome } from '../../../lib/winterSaleBuild';
import { winterEndLabel } from '../../../lib/winterSale';
import WinterWindow from '../../winter/WinterWindow';
import { SearchCap } from '../../winter/WinterCaps';
import WinterMemberLine from '../../winter/WinterMemberLine';
import { useWinterActive } from '../../winter/useWinterActive';
import MissionHero from './MissionHero';
import { MISSION_ON } from '../../../lib/mission';

// 메인 상단
// 방문자: 높이 640px 히어로 — 이번 주 대표 게임의 Steam 라이브러리 히어로 이미지 1장(와이드) 위에 좌우·위아래 그라데이션 마스크 → 제목 + 한 줄 설명 → 3칸 검색창. 오른쪽 가장자리에 세로 글씨 "게임 이름 (출시연도)"(누르면 그 게임 상세)
// 로그인(member): 이미지 없이 헤더 아래 멘트(MemberHeadline, 2시간마다) → 검색창. 헤더는 흐름 안에서 아래 1px 선
// 겨울 세일 기간(components/winter): 방문자는 배경이 밤 풍경(GameGrid의 WinterSky)으로 바뀌고, 왼쪽에 세일 제목·설명·버튼, 오른쪽 눈 쌓인 창틀(WinterWindow) 안에 트레일러, 아래에 눈 쌓인 검색창(검색창·알아서 골라줘는 그대로).
// 로그인 사용자는 멘트 아래에 세일 한 줄 + 링크만 더해진다(밤 풍경은 같이 쓴다).
// 종료 시각이 지나면 브라우저에서도 바로 원래 모습으로 돌아간다 (useWinterActive — 메인은 ISR이라 서버 판단만으로는 하루 늦을 수 있다)
// 검색 결과는 /find로 간다 (이 화면에는 결과 모드가 없다)
// 상황 타일("이런 판 어때요?")·인원 탭·필터 칩·현황 숫자는 히어로 밖 섹션에 있다 (HomeSections)
export default function MainHero({ games, hero = null, heroLines = [], member = false, winter = null, winterOn = false }: { games: any[]; hero?: HeroFeatured | null; heroLines?: string[]; member?: boolean; winter?: WinterHome | null; winterOn?: boolean }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const winterActive = useWinterActive(winterOn);
  const sale = !member && winterActive && !!winter; // 방문자 히어로를 세일 모양으로
  const trailers = sale && winter!.slides.length > 0;
  // 검색창은 미션 히어로와 평소 히어로가 같이 쓴다
  const search = member
    ? <div data-tour="welcome-member"><AiPickBar games={games} /></div>
    : <AiPickBar games={games} />;
  // 미션 기간: 방문자·로그인 모두 미션 히어로 (로그인용 멘트 자리를 대신한다)
  if (MISSION_ON) return (
    <div className="mn-hero msh">
      <div className="home-only"><MissionHero /></div>
      <div className="mn-wrap mn-hero-inner">
        <div className="ab-hero" data-tour="cmdbar">{search}</div>
      </div>
    </div>
  );
  return (
    <div className={member ? 'mn-top' : sale ? 'mn-hero wt-hero' : 'mn-hero'}>
      {!member && !sale && hero && (
        <div className="home-only mn-hero-media" aria-hidden="true">
          <img src={hero.src} srcSet={`${hero.srcSmall} 1920w, ${hero.src} 3840w`} sizes="100vw" alt="" width={3840} height={1240} loading="eager" decoding="async" fetchPriority="high" />
        </div>
      )}
      {!member && !sale && hero && <div className="home-only mn-hero-scrim" aria-hidden="true" />}
      {!member && !sale && hero && (
        <div className="home-only mn-hero-credit">
          <GameLink href={`/games/${hero.id}`}>{hero.title}</GameLink>
        </div>
      )}
      <div className="mn-wrap mn-hero-inner">
        {!member && sale && (
          <div className="wt-hero-top">
            <div className="home-only mn-intro wt-intro" data-tour="hero">
              <p className="wt-hero-eyebrow">스팀 겨울 세일 · {winterEndLabel()}까지</p>
              <h1 className="mn-h1">할인 게임 수천 개,<br /> 다 볼 수 없잖아.</h1>
              <p className="mn-hero-sub">그래서 이번 겨울에 할 만한 것만 모았어.</p>
              <a className="wt-hero-link" href="/winter-sale">겨울 세일 게임 보기 →</a>
            </div>
            {trailers && <WinterWindow slides={winter!.slides} />}
          </div>
        )}
        {!member && !sale && (
          <div className="home-only mn-intro" data-tour="hero">
            <h1 className="mn-h1">금요일 밤,<br className="mn-h1-br" /> 친구들이랑 뭐 하지?</h1>
            <p className="mn-hero-sub">몇 명이서, 어떻게 놀지만 고르면 같이 할 게임을 찾아줘요.</p>
          </div>
        )}
        {member && <div className="home-only mn-intro"><MemberHeadline lines={heroLines} />{winter && <WinterMemberLine active={winterOn} />}</div>}
        {/* 3칸 검색창 — 찾기를 누르면 /find로 간다. 검색창 끝의 [✦ 알아서 골라줘]는 질문(조건이 비었을 때) → 로딩 → 결과 3개를 검색창 바로 아래에 펼친다 (components/home/ai/AiPickBar, select-screen-mockups AiPick) */}
        <div className={`ab-hero${sale ? ' wt-search' : ''}`} data-tour="cmdbar">
          {sale && <SearchCap />}
          {search}
        </div>
      </div>
    </div>
  );
}
