// /find 순위·화면의 숫자 — 한곳에 모았다. 바꿀 땐 여기만 고친다 (다른 파일을 import하지 않는 순수 파일 — 테스트가 .ts를 바로 불러옴)
// 시안(docs/design/FindWinter.dc.html)의 게임·가격·개수는 임시값이라 어디에도 적지 않는다

// ---------- 잘 맞는 순 점수 ----------
// total = players·w + quality·w + how·w + pop·w − koPenalty. 배지(✓·⚠)와 분리돼 있다 — 배지는 표시 전용
export const FIT_WEIGHTS = {
  players: 0.45, // 고른 인원에 얼마나 잘 맞나
  quality: 0.25, // 평가(긍정 비율·평가 수)로 보정한 품질
  how: 0.20,     // 고른 방식에 얼마나 잘 맞나
  pop: 0.10,     // 지금 접속자(current_players)의 로그값
} as const;

export const FIT = {
  koPenalty: 0.05, // 한국어 지원 없음(no_korean === true)이면 total에서 뺀다
  bucket: 0.02,    // total을 이 폭의 구간으로 묶어 구간 안에서 날짜 기준으로 섞는다 (같은 날엔 같은 순서)
} as const;

// 인원 곡선 — 고른 인원 n에 대한 게임의 최대 인원. 서로 붙기·파티는 큰 게임을 덜 깎는다
export type PlayersCurve = { exact: number; near: number; wide: number; far: number };
export const FIT_CURVE_VERSUS: PlayersCurve = { exact: 1.0, near: 0.95, wide: 0.9, far: 0.75 };  // 서로 붙기·파티
export const FIT_CURVE_OTHER: PlayersCurve = { exact: 1.0, near: 0.9, wide: 0.8, far: 0.65 };    // 그 외 (같이 깨기·머리 맞대기·아무거나·방식 없음)
export const FIT_PLAYERS = {
  none: 0.5,          // 인원을 안 골랐을 때 (모든 게임 같음)
  unknown: 0.5,       // 게임의 최대 인원을 모를 때
  nearSpan: 2,        // 최대 = n + 1~nearSpan 이면 near, 최대 ≤ 2n 이면 wide, 그보다 크면 far
  localOnlyMul: 0.5,  // 온라인 협동 없이 로컬 협동만 있으면 곱한다
  soloStory: 1.0,     // n = 1: 혼자 해도 충분(solo_mode story)
  soloPossible: 0.7,  // n = 1: 혼자 가능(possible 또는 solo_playable)
  soloOther: 0.4,
  rangeSupport: 0.6,  // 범위: lo~min(hi, rangeMaxN) 정수 중 게임이 지원하는 비율의 몫
  rangeLo: 0.4,       // 범위: lo 기준 곡선의 몫
  rangeMaxN: 8,
} as const;

// 혼자 하는 게임(solo_mode story) — 2명 이상(범위면 아래쪽이 2명 이상)을 골랐을 때 인원 점수에 곱하고, 1~3등 역할 후보에서 뺀다 (목록에는 그대로)
export const FIT_SOLO = { minN: 2, storyMul: 0.8 } as const;

// 방식 — 협동은 온라인 1.0·로컬만 0.4, 대전 1.0, 파티·머리 맞대기는 근거(장르·테마·태그·활동) 1개 0.6·2개 이상 1.0
export const FIT_HOW = { none: 0.5, onlineCoop: 1.0, localOnly: 0.4, pvp: 1.0, oneReason: 0.6, manyReasons: 1.0 } as const;

// 품질 — 평점을 평가 수로 눌러 준다: b = (긍정% × 평가 수 + priorCount × priorRate) / (평가 수 + priorCount), (b − floor) / span을 0~1로
export const FIT_QUALITY = { priorCount: 50, priorRate: 0.8, missing: 0.75, floor: 0.6, span: 0.4 } as const;

// 인기 — log(접속자) / log(playersMax)를 0~1로. 접속자 정보가 없으면 0
export const FIT_POP = { playersMax: 100_000 } as const;

// ---------- 자격 심사 (잘 맞는 순·뜨는 순) ----------
// 스팀 리뷰가 minReviews개 미만이거나 긍정이 minPercent% 미만이면 자격을 통과한 게임들 뒤로 보낸다 (목록에서 빼지 않는다). 스팀 게임이 아니면 심사하지 않는다
export const QUALIFY = { minReviews: 50, minPercent: 70 } as const;

// ---------- 1~3등 역할 (잘 맞는 순) ----------
export const ROLES = {
  minResults: 6,        // 결과가 이 개수 이상일 때만
  minPlayersFit: 0.7,   // 인원을 골랐으면 인원 점수가 이 값 이상이어야 한다
  newDays: 30,          // "지금 뜨는 중" — 출시 후 이 일수 이내(KST 오늘 기준)이거나 급상승 중
  gemMinPercent: 80,    // "숨은 명작" — 긍정 비율
  gemMinReviews: 50,    // "숨은 명작" — 리뷰 수 범위
  gemMaxReviews: 3000,
} as const;
export const HERO_SLOTS = 3;

// ---------- 4등부터 장르 섞기 ----------
// window등 안에서 대표 장르가 같은 게임이 run개 연속이면 점수 차이가 maxGap 이내인 다른 장르 게임을 올린다
export const MIX = { window: 20, run: 3, maxGap: 0.1 } as const;

// ---------- 결과 중간 줄 · 조건 없는 묶음 · 쪽 크기 ----------
export const STRIP = { afterRank: 9, maxTotal: 30_000, count: 6, minShow: 4, minN: 2, maxN: 5 } as const;
export const BUNDLE_COUNT = 6;
export const FIND_PAGE = 24;
