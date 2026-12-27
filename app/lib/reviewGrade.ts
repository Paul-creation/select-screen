// Steam 평가 등급 → 색 (상세 "한눈에 보기"와 큐레이터 카드가 같이 쓴다)
// 압도적으로 긍정적·매우 긍정적·긍정적 = 초록, 대체로 긍정적 = 연두, 복합적 = 노랑, 대체로 부정적 이하 = 빨강
export const GRADE_COLOR = { good: '#3FD68B', mostly: '#A8D86B', mixed: '#F2B544', bad: '#FF6B5E' } as const;

export function gradeColor(summary?: string | null, percent?: number | null): string {
  const s = (summary || '').trim();
  if (s) {
    if (s.startsWith('대체로 긍정')) return GRADE_COLOR.mostly;
    if (s.includes('복합')) return GRADE_COLOR.mixed;
    if (s.includes('부정')) return GRADE_COLOR.bad;
    if (s.includes('긍정')) return GRADE_COLOR.good;
  }
  if (percent == null || !(percent > 0)) return GRADE_COLOR.mixed;
  return percent >= 80 ? GRADE_COLOR.good : percent >= 70 ? GRADE_COLOR.mostly : percent >= 40 ? GRADE_COLOR.mixed : GRADE_COLOR.bad;
}

// 찾기·"알아서 골라줘" 카드의 평가 한 줄 — "매우 긍정적 93%". 등급과 %가 다 있어야 하고, 하나라도 없으면 "Steam 평가 없음"(등급을 지어내지 않는다)
export type ReviewFields = { review_summary?: string | null; review_percent?: number | null; review_total?: number | null; release_status?: string | null };
export type ReviewLabel = { text: string; color: string | null; tip: string | null }; // color가 null이면 평가 없음(보조 글자색)

// 출시 예정은 null — 평가 자리를 그리지 않는다
export function reviewLabel(g: ReviewFields): ReviewLabel | null {
  if (g.release_status === 'coming_soon') return null;
  const summary = (g.review_summary || '').trim();
  const percent = g.review_percent;
  if (!summary || percent == null) return { text: 'Steam 평가 없음', color: null, tip: null };
  const total = g.review_total;
  return {
    text: `${summary} ${percent}%`,
    color: gradeColor(summary, percent),
    tip: total ? `Steam 리뷰 ${total.toLocaleString('ko-KR')}개 중 ${percent}%가 추천` : null,
  };
}

// "알아서 골라줘"의 예전 결과(서버 캐시·sessionStorage)에는 평가 칸 자체가 없다 — 그때는 "평가 없음"이 아니라 줄을 숨긴다
export const hasReviewFields = (card: object) => 'review_summary' in card && 'review_percent' in card;
