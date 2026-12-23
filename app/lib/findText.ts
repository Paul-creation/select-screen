// /find 화면 문장 — 조건을 한 문장 제목으로, 결과 수 안내. 다른 파일에서 abSearch의 조건 글자만 빌려 쓰는 순수 파일(테스트가 .ts를 바로 불러옴)
import { GENRES, MAX_N, playersRange, type AbQuery } from './abSearch.ts';

const WHO_ADVERB: Record<number, string> = { 1: '혼자서', 2: '둘이서', 3: '셋이서', 4: '넷이서' };

// "넷이서" · "5명 이상이" · "2~4명이" · "4명 이하로" — 인원을 안 골랐으면 ''
function whoPhrase(q: AbQuery): string {
  const [lo, hi] = playersRange(q);
  if (lo <= 0 && hi >= MAX_N) return '';
  if (q.nTo == null) return lo >= 5 ? `${lo}명 이상이` : (WHO_ADVERB[lo] ?? '');
  if (hi >= MAX_N) return `${lo}명 이상이`;
  if (lo <= 0) return `${hi}명 이하로`;
  return `${lo}~${hi}명이`;
}

const HOW_PHRASE: Record<string, string> = { coop: '같이 깨기 좋은', pvp: '서로 붙기 좋은', party: '왁자지껄 파티로 즐기기 좋은', brain: '머리 맞대기 좋은', any: '하기 좋은' };

// "넷이서 같이 깨기 좋은 게임" · "공포 게임" · "조건에 맞는 게임" (필터만 건 경우) · "전체 게임" (아무 조건도 없을 때)
export function findTitle(q: AbQuery, hasOtherFilters = false): string {
  const who = whoPhrase(q);
  const how = q.how ? HOW_PHRASE[q.how] ?? '' : '';
  const what = [...q.genres.map((k) => GENRES.find((g) => g.key === k)?.label ?? k), ...(q.kw ? [`‘${q.kw}’`] : [])].join('·');
  if (!who && !how && !what) return hasOtherFilters ? '조건에 맞는 게임' : '전체 게임';
  const liking = how || (who ? '하기 좋은' : '');
  return [who, liking, what, '게임'].filter(Boolean).join(' ');
}

// 제목 아래 한 줄 — 역할 카드를 보여 줄 때는 "N개 중에 먼저 볼 3개부터", 그 밖엔 개수만
export function findLead(count: number, heroCount: number, allLabeled: boolean): string {
  const n = count.toLocaleString('ko-KR');
  if (heroCount > 0) return allLabeled ? `${n}개 중에 먼저 볼 ${heroCount}개부터. 셋 다 고른 이유가 달라.` : `${n}개 중에 먼저 볼 ${heroCount}개부터.`;
  return `${n}개의 게임을 찾았어요.`;
}

// 결과 중간 줄 제목 — "넷이 다 사도 3만 원 안 넘는 게임"
export const stripTitle = (word: string, max: number) => `${word} 다 사도 ${max % 10000 === 0 ? `${max / 10000}만` : max.toLocaleString('ko-KR')} 원 안 넘는 게임`;
