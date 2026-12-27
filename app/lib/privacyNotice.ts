// 개인정보처리방침 "개정 예정" 공지의 날짜. 병합하는 날로 MERGE_DATE 한 곳만 바꾼다 (시행일 = 병합일 + 8일, 방침 9번의 7일 전 공지)
// 시행일에는 app/privacy/page.tsx의 본문을 고치고, 공지·푸터의 "개정 예정" 표시·이 파일을 지운다
const MERGE_DATE = '2026-12-27';
const NOTICE_DAYS = 8;

function koreanDate(iso: string, addDays = 0) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + addDays));
  return `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`;
}

export const PRIVACY_UPCOMING_NOTICE_DATE = koreanDate(MERGE_DATE);
export const PRIVACY_UPCOMING_EFFECTIVE_DATE = koreanDate(MERGE_DATE, NOTICE_DAYS);
