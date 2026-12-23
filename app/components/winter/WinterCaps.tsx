import './winter.css';

// 눈 쌓임 장식(시안의 SVG 그대로) — 서버에서 그려도 되는 순수 마크업. 전부 aria-hidden, 클릭을 막지 않는다(pointer-events: none, winter.css)
// SearchCap: 메인 히어로 검색창 윗변. 눈 색은 .wt-vars의 --wt-snow
const BAR = 'M7 27Q-2 22 10 19Q57 -3 114 17Q165 6 216 17Q260 5 305 13Q341 -3 377 13Q416 -7 455 12Q482 -4 510 16Q559 -6 608 18Q668 4 727 18Q784 -5 841 14Q874 -2 906 17Q954 -1 1003 17Q1033 5 1063 12Q1112 0 1150 14Q1162 19 1153 27Q1112 58 1063 26Q1033 48 1003 26Q954 48 906 26Q874 28 841 26Q784 34 727 26Q668 28 608 26Q559 58 510 26Q482 28 455 26Q416 58 377 26Q341 58 305 26Q260 34 216 26Q165 28 114 26Q57 34 7 27z';

export function SearchCap() {
  return <svg className="wt-bar-snow" viewBox="0 0 1160 44" preserveAspectRatio="none" aria-hidden="true"><path d={BAR} fill="var(--wt-snow)" /></svg>;
}
