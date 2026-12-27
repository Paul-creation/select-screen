// "우리 팟" 추천 로직 (순수 함수 — 다른 파일을 import하지 않는다)
// 모인 사람 아무도 안 가진 게임 중에서, 평가 좋은 신작(new)과 유명작(famous)을 번갈아 내놓는다
export const NEW_WITHIN_MONTHS = 12;
export const NEW_MIN_REVIEWS = 500;
export const NEW_MAX_REVIEWS = 5000; // 이 수를 넘으면 famous
export const NEW_MIN_PERCENT = 90;
export const NEW_MIN_PERCENT_BIG = 85; // 인원이 BIG_PARTY 이상일 때의 신작 기준
export const BIG_PARTY = 5;
export const FAMOUS_MIN_PERCENT = 85;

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

// 시드 + 게임 id → 순서 값 (FNV-1a 뒤에 비트 섞기). 입력 목록의 순서와 상관없이 같은 결과가 나온다
const hash = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};

const shuffle = <T extends PotGame>(games: T[], seed: string) =>
  games
    .map((g) => ({ g, key: hash(`${seed}:${g.id}`) }))
    .sort((a, b) => a.key - b.key || (a.g.id < b.g.id ? -1 : 1))
    .map((x) => x.g);

function kindOf(g: PotGame, n: number, today: string, newSince: string): PotKind | null {
  const total = g.review_total ?? 0;
  const percent = g.review_positive_percent ?? 0;
  if (total > NEW_MAX_REVIEWS) return percent >= FAMOUS_MIN_PERCENT ? 'famous' : null;
  const date = g.release_date?.slice(0, 10);
  if (!date || date < newSince || date > today || total < NEW_MIN_REVIEWS) return null;
  return percent >= (n >= BIG_PARTY ? NEW_MIN_PERCENT_BIG : NEW_MIN_PERCENT) ? 'new' : null;
}

export function potPick<T extends PotGame>({ games, n, ownedLists, rejectedIds = [], shownIds = [], today, seed }: PotInput<T>): PotResult<T> {
  const owned = new Set(ownedLists.flatMap((list) => (list ?? []).map(Number)));
  // 목록 자체가 n보다 적게 들어온 사람도 모르는 사람으로 센다
  const ownedUnknownCount = ownedLists.filter((list) => !list?.length).length + Math.max(0, n - ownedLists.length);
  const skip = new Set([...rejectedIds, ...shownIds]);
  const newSince = monthsBefore(today, NEW_WITHIN_MONTHS);

  const buckets: Record<PotKind, T[]> = { new: [], famous: [] };
  for (const g of games) {
    if (g.hidden || g.release_status !== 'released' || skip.has(g.id)) continue;
    if (g.steam_appid != null && owned.has(Number(g.steam_appid))) continue;
    const max = g.party_max ?? g.max_players;
    if (!max || n < (g.min_players || 1) || n > max) continue;
    const kind = kindOf(g, n, today, newSince);
    if (kind) buckets[kind].push(g);
  }

  const fresh = shuffle(buckets.new, seed);
  const famous = shuffle(buckets.famous, seed);
  const items: (T & { kind: PotKind })[] = [];
  for (let i = 0; i < Math.max(fresh.length, famous.length); i++) {
    if (i < fresh.length) items.push({ ...fresh[i], kind: 'new' });
    if (i < famous.length) items.push({ ...famous[i], kind: 'famous' });
  }
  return { items, ownedUnknownCount };
}
