// 2026 스팀 겨울 세일 기획전 — 기간·카테고리·게임 목록. 다른 파일을 import하지 않는 순수 파일이라 테스트(winterSale.test.mjs)가 .ts를 바로 불러온다
// 종료 시각은 아래 한 곳에만 둔다. 서버(메인·전용 페이지)와 브라우저(useWinterActive)가 모두 이 값으로 판단한다

// 종료: 2027-01-05 03:00 KST
export const WINTER_SALE_END_ISO = '2027-01-04T18:00:00Z';
export const WINTER_SALE_END_MS = Date.parse(WINTER_SALE_END_ISO);

// 세일 기간 중인지 (시작은 따로 없음 — 배포되는 순간부터)
export function isWinterSaleActive(now: Date | number = Date.now()): boolean {
  const t = typeof now === 'number' ? now : now.getTime();
  return t < WINTER_SALE_END_MS;
}

// "1월 5일 새벽 3시" — 종료 시각을 한국 시간으로 풀어 쓴 문구 (상수를 고치면 문구도 같이 바뀐다)
export function winterEndLabel(endMs: number = WINTER_SALE_END_MS): string {
  const kst = new Date(endMs + 9 * 3600_000);
  const h = kst.getUTCHours();
  const part = h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : '밤';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${part} ${h12}시`;
}

export type WinterCategoryKey = 'a' | 'b' | 'c' | 'd' | 'e';
export type WinterCategory = { key: WinterCategoryKey; label: string; sub: string };

export const WINTER_CATEGORIES: WinterCategory[] = [
  { key: 'a', label: '우당탕 협동', sub: '같이 깨야 하는데 자꾸 서로 발목 잡는 게임' },
  { key: 'e', label: '같이 지르는 공포', sub: '무서운데 웃겨서 끌 수가 없는 게임' },
  { key: 'b', label: '탐험·생존 협동', sub: '천천히 돌아다니고, 만들고, 떠드는 게임' },
  { key: 'c', label: '경쟁·파티', sub: '친구를 이겨야 끝나는 게임' },
  { key: 'd', label: '혼자 즐기는 스토리', sub: '약속 없는 날 이불 속에서 하는 게임' },
];

export type WinterGameDef = { appid: string; name: string; comment: string; category: WinterCategoryKey };

// 화면 순서 = 이 배열 순서. 이름은 DB의 한국어 이름 대신 여기 적은 영어 이름을 쓴다
export const WINTER_GAMES: WinterGameDef[] = [
  { appid: '3241660', name: 'R.E.P.O.', comment: '괴물 좀 그만 데려와!!', category: 'e' },
  { appid: '3892270', name: 'Gamble With Your Friends', comment: '휴가 나온 친구랑 보내는 최고의 시간.', category: 'a' },
  { appid: '3811390', name: 'WASD: The Adventure of Tori', comment: 'select-screen 팀 8시간 켠왕.', category: 'a' },
  { appid: '3949040', name: 'RV There Yet?', comment: '말이 필요 없는 갓겜', category: 'a' },
  { appid: '4312190', name: 'CRACK', comment: '친구랑 얘기하다 보니 어느새 새벽', category: 'a' },
  { appid: '1211020', name: 'Wobbly Life', comment: '똑바로 걷기도 힘든데 알바해서 집까지 사야 함', category: 'a' },
  { appid: '1478500', name: 'Big Walk', comment: '올해 최고의 선택', category: 'b' },
  { appid: '3438850', name: 'Sledding Game', comment: '수다 떨다 코스 벗어나면 설인이 발로 참', category: 'b' },
  { appid: '1801110', name: 'BOKURA', comment: '“너도 이거 보여?” “아니?” 둘이서만 되는 겨울 동화', category: 'b' },
  { appid: '427410', name: 'Abiotic Factor', comment: '스테이플러 들고 괴물이랑 싸우는 과학자들의 야근', category: 'b' },
  { appid: '5275590', name: 'Dirt Town', comment: '흙 밀고 길 내는 게 전부인데 왜 하고 싶지?', category: 'b' },
  { appid: '880940', name: 'Pummel Party', comment: 'select-screen 팀도 연말마다 꼭 하는 최고의 게임', category: 'c' },
  { appid: '5053820', name: 'Mimic Party', comment: '애니 대사 잘 따라하는 사람 손?', category: 'c' },
  { appid: '4108000', name: 'Machine Party', comment: '30분밖에 없다고? 머신 파티 들어와!', category: 'c' },
  { appid: '3636770', name: 'Servant of the Lake', comment: '하인으로 취직했는데 이 집안, 뭔가 단단히 이상함', category: 'd' },
  { appid: '3008740', name: 'Winter Burrow', comment: '밖은 눈보라, 안은 뜨개질. 혼자여도 따뜻한 겨울', category: 'd' },
  { appid: '3844970', name: "Burglin' Gnomes", comment: '집주인 몰래 살림살이 다 털어 오는 난쟁이들', category: 'a' },
  { appid: '2916430', name: 'Fast Food Simulator', comment: '여섯이 햄버거집 차렸다가 우정 폐업 위기', category: 'a' },
  { appid: '3989960', name: 'Frog Sqwad', comment: '먹을수록 커지는 개구리, 일단 혀로 잡고 봄', category: 'a' },
  { appid: '2827200', name: 'MIMESIS', comment: '방금 그 목소리, 진짜 너 맞아?', category: 'e' },
  { appid: '1699480', name: 'KLETKA', comment: '밥 안 주면 엘리베이터가 우리를 먹음', category: 'e' },
  { appid: '2001120', name: 'Split Fiction', comment: '둘이 시작하면 엔딩까지 못 끔', category: 'b' },
  { appid: '322330', name: "Don't Starve Together", comment: '겨울 준비 안 하면 진짜 겨울에 죽음', category: 'b' },
  { appid: '892970', name: 'Valheim', comment: '오늘은 집만 짓자 해놓고 새벽 4시', category: 'b' },
  { appid: '2835570', name: 'Buckshot Roulette', comment: '넷이 앉아서 한 명만 일어나는 테이블', category: 'c' },
];

// 게임의 겨울 한마디 — 25개에 없는 게임은 null (/find 카드의 서리 호버·휴대폰 소개 줄)
const WINTER_COMMENT = new Map(WINTER_GAMES.map((g) => [g.appid, g.comment]));
export function winterComment(appid: string | number | null | undefined): string | null {
  return appid == null ? null : WINTER_COMMENT.get(String(appid)) ?? null;
}

// 메인 3단 리스트 "겨울 세일 게임" 칸 — 이 순서로 (DB에 없거나 숨긴 게임은 빠진다)
export const WINTER_RANK_APPIDS = ['1478500', '3241660', '3438850', '5053820', '3636770'];
// 메인 히어로 트레일러는 이 게임부터 시작해서 목록 순서대로 넘어간다
export const WINTER_HERO_FIRST_APPID = '1478500';
// 메인 배너 표지 줄 — 이 순서로
export const WINTER_BANNER_APPIDS = ['1478500', '5053820', '4108000', '3241660', '4312190'];

// "10개는 만 원도 안 해"처럼 문구에 쓰는 개수 — 가격이 있는 게임만 센다
export const CHEAP_LIMIT = 10_000;
export function countUnder(finals: (number | null | undefined)[], limit: number = CHEAP_LIMIT): number {
  return finals.filter((p) => typeof p === 'number' && p > 0 && p < limit).length;
}

// 카테고리 필터 — key가 없으면(전체) 그대로
export function filterByCategory<T extends { category: WinterCategoryKey }>(games: T[], key: WinterCategoryKey | null): T[] {
  return key ? games.filter((g) => g.category === key) : games;
}

// "12월 23일" — ISO 시각을 한국 시간 날짜로 (가격 확인일 표시용). 읽을 수 없으면 null
export function kstMonthDay(iso: string | null | undefined): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return null;
  const kst = new Date(t + 9 * 3600_000);
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}
