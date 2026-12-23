// 담당: Paul(메인 배너·디자인)
// 서버 컴포넌트 — 메인 첫 HTML에 바로 들어감 (인원별 추천·개인 추천처럼 상태가 있는 부분만 클라이언트 컴포넌트)
// 오늘 몇 명이야?(인원별 추천) → (겨울 세일 기간에만 배너) → 오늘 밤은 어떤 판?(그림 카드 4개) → 3단 리스트(많이 하는 게임·출시 예정·다시 뜨는 중, 세일 기간엔 가운데가 겨울 세일 게임) → 스트리머 협동 → 인스타 큐레이터 → 인기 게시물 → (GameGrid의 cta) 아직도 못 정했어?. 로그인하면 맨 앞에 개인 추천(추천 결과가 있을 때만 그려짐)이 더 붙는다
// 히어로(mn/MainHero)에는 제목과 검색창만 있다. 인원 탭·필터 칩은 인원별 추천 머리에, 숫자는 현황 한 줄(StatsLine)에 있다
import PopularPosts from './PopularPosts';
import PeopleSection from './mn/PeopleSection';
import Situations from './ab/Situations';
import StatsLine from './mn/StatsLine';
import RankLists from './mn/RankLists';
import Streamers from './mn/Streamers';
import Curators from './mn/Curators';
import PersonalRecs from './PersonalRecs';
import WinterBanner from '../winter/WinterBanner';
import type { PostListItem } from '../../lib/community';
import type { PeopleRecs as PeopleRecsData } from '../../lib/peopleRecs';
import type { StreamerTheme } from '../../lib/streamerTheme';
import type { HomeCurators } from '../../lib/curators';
import type { HomeLists, HomeStats } from '../../lib/homeMain';
import type { WinterHome } from '../../lib/winterSaleBuild';
import { preconnect } from 'react-dom';

// 공개 글이 이만큼 이상일 때만 인기 게시물을 보인다 (getPopularPosts는 글이 5개 이상이면 항상 5개를 돌려준다)
const POPULAR_MIN = 5;
// "오늘 밤은 어떤 판?" 상황 그림 카드 — 배너 다음. 다시 숨기려면 이 값을 false로 하고 lib/tour TOUR_HIDDEN에 'situations'를 넣는다
const SHOW_SITUATIONS = true;
// 현황 한 줄(StatsLine) — 숨김 (코드·데이터는 그대로)
const SHOW_STATS = false;

// 첫 화면 래퍼(.mn-fold) 안에 히어로와 함께 들어가는 부분 — 인원별 추천
// member(로그인): 인원별 추천 앞에 개인 추천({닉네임}님 취향)이 먼저
export function HomeFirstSection({ stats = null, peopleRecs = null, member = false, homeExcluded = [] }: { stats?: HomeStats | null; peopleRecs?: PeopleRecsData | null; member?: boolean; homeExcluded?: string[] }) {
  preconnect('https://shared.akamai.steamstatic.com');
  return (
    <>
      {SHOW_STATS && stats && <StatsLine stats={stats} />}
      {member && <PersonalRecs homeExcluded={homeExcluded} />}
      <PeopleSection recs={peopleRecs} />
    </>
  );
}

// 첫 화면 다음 섹션들 (인기 차트 …) — 방문자·로그인 공통
export default function HomeSections({ lists, popularPosts = [], streamerTheme = null, curators = null, winter = null, winterOn = false }: { lists: HomeLists; popularPosts?: PostListItem[]; streamerTheme?: StreamerTheme | null; curators?: HomeCurators | null; winter?: WinterHome | null; winterOn?: boolean }) {
  return (
    <>
      {winter && <WinterBanner active={winterOn} thumbs={winter.thumbs} underTen={winter.underTen} />}
      {SHOW_SITUATIONS && <Situations />}
      <RankLists lists={lists} winter={winter} winterOn={winterOn} />
      <Streamers theme={streamerTheme} />
      <Curators data={curators} />
      {popularPosts.length >= POPULAR_MIN && <PopularPosts posts={popularPosts} />}
    </>
  );
}
