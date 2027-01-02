// "우리 팟" 추천 로직 (순수 함수 — 다른 파일을 import하지 않는다)
// 모인 사람 아무도 안 가진 게임 중에서, 평가 좋은 신작(new)과 유명작(famous)을 번갈아 내놓는다
export const NEW_WITHIN_MONTHS = 12;
export const NEW_MIN_REVIEWS = 500;
export const NEW_MAX_REVIEWS = 5000; // 이 수를 넘으면 famous
export const NEW_MIN_PERCENT = 90;
export const NEW_MIN_PERCENT_BIG = 85; // 인원이 BIG_PARTY 이상일 때의 신작 기준
export const BIG_PARTY = 5;
export const FAMOUS_MIN_PERCENT = 85;
// 인원별 친구끼리 최대 인원 상한 (5는 5명 이상, 1명은 상한 없음) — peopleFit.ts의 MAX_CAP과 같은 값 (potPick.test.mjs가 확인)
export const MAX_CAP: Record<number, number> = { 2: 4, 3: 6, 4: 8, 5: 16 };
export const BLOCKED_BARRIER = '높음'; // games.entry_barrier: '낮음' | '보통' | '높음' | null(통과)
// 이름으로 뺀 게임 (steam_appid)
export const EXCLUDED_APPIDS: readonly number[] = [
  3213850, // gogh: Focus with Your Avatar
  3419430, // Bongo Cat
  5266240, // Potato Please
  // 본편이 혼자이고 친구와 협동이 없는 게임
  502500, // ACE COMBAT 7
  200510, // XCOM: Enemy Unknown
  893180, // Catherine Classic
  1782120, // ZERO Sievert
  782330, // DOOM Eternal
  1372810, // 팀파이트 매니저
];
// 순서 섞기 가중치: 최대 인원이 n과 같음 / n+1 / 나머지
export const WEIGHT_EXACT = 3;
export const WEIGHT_ONE_OVER = 2;
export const WEIGHT_OTHER = 1;

export type PotKind = 'new' | 'famous';

export type PotGame = {
  id: string;
  steam_appid?: string | number | null;
  min_players?: number | null;
  max_players?: number | null;
  party_max?: number | null;
  release_status?: string | null;
  release_date?: string | null; // 'YYYY-MM-DD'
  review_total?: number | null;
  review_positive_percent?: number | null;
  hidden?: boolean | null;
  home_excluded?: boolean | null;
  merged_into?: string | null;
  entry_barrier?: string | null;
  has_online_coop?: boolean | null;
  has_pvp?: boolean | null;
};

export type PotInput<T extends PotGame> = {
  games: readonly T[];
  n: number;
  // 모인 사람마다 한 칸. 모르는 사람(로그인 안 함·비공개)은 null 또는 빈 목록
  ownedLists: readonly (readonly (string | number)[] | null | undefined)[];
  rejectedIds?: Iterable<string>; // "해봤어"·"싫어"
  shownIds?: Iterable<string>; // 이미 보여준 게임
  today: string; // 'YYYY-MM-DD'
  seed: string;
};

export type PotResult<T extends PotGame> = {
  items: (T & { kind: PotKind })[];
  // 보유 목록을 모르는 사람 수 — "셋 다 처음 하는 게임" 문구는 0일 때만 쓴다
  ownedUnknownCount: number;
};

const monthsBefore = (day: string, months: number) => {
  const [y, m, d] = day.split('-').map(Number);
  const total = y * 12 + (m - 1) - months;
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}-${pad(d)}`;
};

// 시드 + 인원 + 게임 id → 순서 값 (FNV-1a 뒤에 비트 섞기). 입력 목록의 순서와 상관없이 같은 결과가 나온다
const hash = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};

// 친구끼리 같이 할 수 있는 최대 인원: 팀·파티 인원(party_max)이 있으면 그것, 없으면 최대 인원
const friendsMax = (g: Pick<PotGame, 'max_players' | 'party_max'>) => g.party_max ?? g.max_players ?? null;

const weightOf = (g: PotGame, n: number) => {
  const max = friendsMax(g);
  return max === n ? WEIGHT_EXACT : max === n + 1 ? WEIGHT_ONE_OVER : WEIGHT_OTHER;
};

// 가중치 섞기: 게임마다 -ln(u) / 가중치가 작은 순 (u는 0~1) — 가중치가 클수록 앞에 올 확률이 높다
const shuffle = <T extends PotGame>(games: T[], seed: string, n: number) =>
  games
    .map((g) => ({ g, key: -Math.log((hash(`${seed}:${n}:${g.id}`) + 1) / 4294967297) / weightOf(g, n) }))
    .sort((a, b) => a.key - b.key || (a.g.id < b.g.id ? -1 : 1))
    .map((x) => x.g);

type PlayersGame = Pick<PotGame, 'min_players' | 'max_players' | 'party_max' | 'has_online_coop' | 'has_pvp'>;

// n명이 같이 할 수 있는지 — 2명 이상은 온라인 협동이나 대전 + MAX_CAP 이하. 최대 인원을 모르면 통과하지 않는다
export function playsTogether(g: PlayersGame, n: number): boolean {
  if (n >= 2 && g.has_online_coop !== true && g.has_pvp !== true) return false;
  const max = friendsMax(g);
  if (!max || n < (g.min_players || 1) || n > max) return false;
  return n < 2 || max <= MAX_CAP[Math.min(n, 5)];
}

// 오늘 모인 n명이 바로 같이 할 수 있는 게임인지 (보유·반응은 potPick에서 거른다)
function playable(g: PotGame, n: number) {
  if (g.hidden || g.home_excluded || g.merged_into || g.release_status !== 'released') return false;
  if (g.entry_barrier === BLOCKED_BARRIER) return false;
  if (g.steam_appid != null && EXCLUDED_APPIDS.includes(Number(g.steam_appid))) return false;
  return playsTogether(g, n);
}

type FreshGame = PlayersGame & {
  release_date?: string | null;
  review_total?: number | null;
  review_positive_percent?: number | null;
  review_percent?: number | null; // 게임 목록(gameIndex)은 긍정 비율을 이 이름으로 싣는다
  entry_barrier?: string | null;
  steam_appid?: string | number | null;
};

// 안 유명한 신작 — "알아서 골라줘"도 같은 기준을 쓴다. 인원을 모르면(null) BIG_PARTY 미만의 기준
// 2명 이상이면 같이 할 수 있는 게임(playsTogether)만
export function isFreshRelease(g: FreshGame, n: number | null, today: string): boolean {
  if (g.entry_barrier === BLOCKED_BARRIER) return false;
  if (g.steam_appid != null && EXCLUDED_APPIDS.includes(Number(g.steam_appid))) return false;
  if (n != null && n >= 2 && !playsTogether(g, n)) return false;
  const total = g.review_total ?? 0;
  const date = g.release_date?.slice(0, 10);
  if (total < NEW_MIN_REVIEWS || total > NEW_MAX_REVIEWS) return false;
  if (!date || date < monthsBefore(today, NEW_WITHIN_MONTHS) || date > today) return false;
  return (g.review_positive_percent ?? g.review_percent ?? 0) >= (n != null && n >= BIG_PARTY ? NEW_MIN_PERCENT_BIG : NEW_MIN_PERCENT);
}

function kindOf(g: PotGame, n: number, today: string): PotKind | null {
  const total = g.review_total ?? 0;
  const percent = g.review_positive_percent ?? 0;
  if (total > NEW_MAX_REVIEWS) return percent >= FAMOUS_MIN_PERCENT ? 'famous' : null;
  return isFreshRelease(g, n, today) ? 'new' : null;
}

export function potPick<T extends PotGame>({ games, n, ownedLists, rejectedIds = [], shownIds = [], today, seed }: PotInput<T>): PotResult<T> {
  const owned = new Set(ownedLists.flatMap((list) => (list ?? []).map(Number)));
  // 목록 자체가 n보다 적게 들어온 사람도 모르는 사람으로 센다
  const ownedUnknownCount = ownedLists.filter((list) => !list?.length).length + Math.max(0, n - ownedLists.length);
  const skip = new Set([...rejectedIds, ...shownIds]);

  const buckets: Record<PotKind, T[]> = { new: [], famous: [] };
  for (const g of games) {
    if (skip.has(g.id) || !playable(g, n)) continue;
    if (g.steam_appid != null && owned.has(Number(g.steam_appid))) continue;
    const kind = kindOf(g, n, today);
    if (kind) buckets[kind].push(g);
  }

  const fresh = shuffle(buckets.new, seed, n);
  const famous = shuffle(buckets.famous, seed, n);
  const items: (T & { kind: PotKind })[] = [];
  for (let i = 0; i < Math.max(fresh.length, famous.length); i++) {
    if (i < fresh.length) items.push({ ...fresh[i], kind: 'new' });
    if (i < famous.length) items.push({ ...famous[i], kind: 'famous' });
  }
  return { items, ownedUnknownCount };
}
