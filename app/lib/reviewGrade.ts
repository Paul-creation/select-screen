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
