import { reviewTone } from '../lib/review';
import { reviewLabel } from '../lib/reviewGrade';

type Props = {
  summary: string | null;
  percent: number | null;
  total: number | null;
  extras?: string[]; // size="lg" 보조 줄 — "Metascore 82", "현재 1,234명"처럼 이미 글자로 만든 조각. 리뷰 수 뒤에 " · "로 이어 붙임
  size?: 'sm' | 'lg';
  comingSoon?: boolean; // size="sm" — 출시 예정이면 그리지 않는다
};

// 스팀 평가 — "매우 긍정적 94%".
// sm(찾기·알아서 골라줘 카드): 등급 색 글자 + 마우스를 올리면 말풍선. 등급이나 %가 없으면 "Steam 평가 없음" (lib/reviewGrade의 reviewLabel)
// 상세(lg)는 뒤에 보조 한 덩어리 "리뷰 N개 · Metascore N · 현재 N명 …"를 같은 기준선에 둔다
// 퍼센트가 없으면 lg는 보조 조각만 그린다
export default function ReviewRating({ summary, percent, total, extras = [], size = 'sm', comingSoon = false }: Props) {
  if (size === 'sm') {
    const label = reviewLabel({ review_summary: summary, review_percent: percent, review_total: total, release_status: comingSoon ? 'coming_soon' : null });
    if (!label) return null;
    return (
      <span className={`rv${label.color ? ' num' : ' is-none'}`} style={label.color ? { color: label.color } : undefined}>
        {label.text}
        {label.tip && <span className="rv-tip" role="tooltip">{label.tip}</span>}
      </span>
    );
  }
  const tone = reviewTone(summary);
  const main = percent ? (
    <span className={`rating-main is-${tone}`} title={total ? `Steam 리뷰 ${total.toLocaleString('ko-KR')}개` : undefined}>
      {summary && <span className="rating-text">{summary}</span>}
      <span className="rating-pct num">{percent}%</span>
    </span>
  ) : null;

  const subs = [percent && total ? `리뷰 ${total.toLocaleString('ko-KR')}개` : '', ...extras].filter(Boolean);
  if (!main && subs.length === 0) return null;
  return (
    <span className="rating is-lg">
      {main}
      {subs.length > 0 && <span className="rating-sub num">{subs.join(' · ')}</span>}
    </span>
  );
}
