// "많이 하는 게임" 순서 — 메인 "많이 하는 게임" 칸과 /find "많이 하는 순"(sort=pop)이 이 파일 한 곳을 같이 쓴다
// 기준: 지금 실제 동시 접속자(current_players) 많은 순. 접속자가 없거나(0·없음) 리뷰가 50개 미만이면 순위 밖 — 목록에서 빼지 않고 맨 뒤로 보낸다
// 순위 밖끼리는 기존 인기 순서(heat_rank 낮은 순, 없으면 뒤)를 그대로 따른다. 다른 파일을 import하지 않는 순수 파일(테스트가 .ts를 바로 불러옴)
export const POP_MIN_REVIEWS = 50;

type Rankable = { current_players?: number | null; review_total?: number | null; heat_rank?: number | null };

// 순위에 들 수 있는 게임 — 접속자가 있고 리뷰가 50개 이상
export const isPlayerRanked = (g: Rankable): boolean => (g.current_players ?? 0) > 0 && (g.review_total ?? 0) >= POP_MIN_REVIEWS;

const heatOf = (g: Rankable): number => (typeof g.heat_rank === 'number' ? g.heat_rank : Infinity);
const heatDiff = (a: Rankable, b: Rankable): number => {
  const x = heatOf(a), y = heatOf(b);
  return x === y ? 0 : x < y ? -1 : 1;
};

export function byPlayers(a: Rankable, b: Rankable): number {
  const ra = isPlayerRanked(a), rb = isPlayerRanked(b);
  if (ra !== rb) return ra ? -1 : 1;
  if (ra) return (b.current_players ?? 0) - (a.current_players ?? 0) || heatDiff(a, b);
  return heatDiff(a, b);
}

// 정렬된 새 배열 (같으면 받은 순서 유지)
export const rankByPlayers = <T extends Rankable>(list: T[]): T[] => [...list].sort(byPlayers);
