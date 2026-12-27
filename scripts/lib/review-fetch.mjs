// scripts/lib/review-fetch.mjs
// 새 게임의 리뷰 요약 조회 — 스팀 GetItems(키 없음, 한국 기준). appreviews는 302(상점 첫 화면)로 막혀 매주 수집이 0건이 되어 바꿈
// 큐레이터 경로는 막히면 재시도 없이 null로 건너뜀, 일반 수집 경로는 steamGet 재시도 뒤에도 실패하면 던짐 (리뷰 필수)
// 큐레이터 게임의 review 칸은 비운 채 들어가고, 매일 도는 갱신(데일리)이 채움
import { steamGet } from './steam.mjs';
import { getItemsUrl, parseGetItems } from './review-getitems.mjs';

// 반환: { total_reviews, positive_percent, review_score_desc } 또는 undefined(리뷰 없음). 큐레이터 경로에서 조회가 실패하면 null
export async function fetchReviewSummary(appid, { curator = false, get = steamGet } = {}) {
  const url = getItemsUrl([appid], 'KR');
  const read = async (opts) => parseGetItems(await get(url, opts)).get(String(appid));
  if (!curator) return read({ gapMs: 1000 });
  try {
    return await read({ waits: [], gapMs: 1000 });
  } catch {
    return null;
  }
}
