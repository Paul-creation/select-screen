// 검색 결과·겨울 세일의 노출·눌림·비교를 "하루 합계"로 남기는 공용 규칙 (브라우저 수집 · /api/stats · 관리자 화면이 같이 쓴다)
// 방문자를 구분하는 값(IP·쿠키·로그인·브라우저 정보·검색어)은 어디에도 담지 않는다
import { HOWS, SORTS } from './abSearch.ts';
import { isUuid } from './outbound.ts';
import { isBot } from './tour.ts';

export const STATS_PATH = '/api/stats';
export const STATS_MAX_ROWS = 60;
export const STATS_MAX_BODY = 20_000;
export const STATS_MIN_SHOWN = 30;   // 이보다 적게 보인 줄은 비율 대신 "아직 적음"
export const SHOWN_RATIO = 0.5;      // 카드가 이만큼 이상
export const SHOWN_MS = 1000;        // 이 시간 넘게 보이면 "보임"
export const RANK_MAX = { find: 24, winter_sale: 60 } as const;
export const N_MAX = 16;

export type StatPlace = keyof typeof RANK_MAX;
export const PLACES: [StatPlace, string][] = [['find', '검색 결과'], ['winter_sale', '겨울 세일']];
export const ROLES_ALLOWED = ['', 'best', 'rising', 'gem'];
const SORTS_ALLOWED: string[] = ['', 'recent', ...SORTS.map(([k]) => k)];
const HOWS_ALLOWED: string[] = ['', ...HOWS.map((h) => h.key)];

export type StatRow = {
  place: StatPlace; game_id: string; rank: number; role: string; sort: string; n: number; how: string;
  shown: number; clicked: number; compared: number;
};
export type StatContext = { sort: string; n: number; how: string };

export const isPlace = (v: unknown): v is StatPlace => v === 'find' || v === 'winter_sale';
const isInt = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
// 브라우저가 보낸 숫자는 믿지 않고 0 또는 1로 자른다
export const clip01 = (v: unknown): 0 | 1 => (Number(v) >= 1 ? 1 : 0);
const keyOf = (r: StatRow) => [r.place, r.game_id, r.rank, r.role, r.sort, r.n, r.how].join('|');

// 요청 본문 검사. 한 줄이라도 틀리면 전부 버린다(null). 같은 줄이 여러 번 오면 하나로 합친다(값은 더하지 않고 큰 쪽) — 한 요청이 한 줄에 더하는 값은 최대 1
export function parseStatRows(body: unknown): StatRow[] | null {
  const rows = (body as { rows?: unknown } | null)?.rows;
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > STATS_MAX_ROWS) return null;
  const out = new Map<string, StatRow>();
  for (const r of rows) {
    if (!r || typeof r !== 'object') return null;
    const { place, game_id, rank, role, sort, n, how } = r as Record<string, unknown>;
    if (!isPlace(place) || !isUuid(game_id) || !isInt(rank, 1, RANK_MAX[place]) || !isInt(n, 0, N_MAX)) return null;
    if (typeof role !== 'string' || !ROLES_ALLOWED.includes(role)) return null;
    if (typeof sort !== 'string' || !SORTS_ALLOWED.includes(sort)) return null;
    if (typeof how !== 'string' || !HOWS_ALLOWED.includes(how)) return null;
    const row: StatRow = {
      place, game_id: game_id.toLowerCase(), rank, role, sort, n, how,
      shown: clip01((r as StatRow).shown), clicked: clip01((r as StatRow).clicked), compared: clip01((r as StatRow).compared),
    };
    if (!row.shown && !row.clicked && !row.compared) continue;
    const prev = out.get(keyOf(row));
    if (prev) { prev.shown = clip01(prev.shown + row.shown); prev.clicked = clip01(prev.clicked + row.clicked); prev.compared = clip01(prev.compared + row.compared); }
    else out.set(keyOf(row), row);
  }
  return [...out.values()];
}

// 저장할 요청인가 — 실서비스에서, 우리 사이트가 보냈고, 봇도 운영자도 아닐 때만 (Vercel 프리뷰·로컬은 저장하지 않는다)
export function shouldRecord(req: { vercelEnv: string | undefined; origin: string | null; host: string | null; userAgent: string; admin: boolean }): boolean {
  if (req.vercelEnv !== 'production' || req.admin) return false;
  if (isBot(req.userAgent) || /headless/i.test(req.userAgent)) return false;
  if (!req.origin || !req.host) return false;
  try { return new URL(req.origin).host === req.host; } catch { return false; }
}

// 한국 시간 날짜 "YYYY-MM-DD"
export const kstDay = (now: number = Date.now()) => new Date(now + 9 * 3600_000).toISOString().slice(0, 10);

// 한 화면에서 같은 조건이면 게임마다 "보임"은 한 번만
export function makeSeen() {
  const seen = new Set<string>();
  return (condKey: string, gameId: string) => {
    const k = `${condKey}|${gameId}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  };
}

// 탭이 열려 있는 동안의 기억 (메모리에만, 기기에 저장하지 않음) — 상세에 갔다가 뒤로 와서 화면이 새로 그려져도 다시 세지 않는다
export const screenSeen = makeSeen();

export type StatKind = 'shown' | 'clicked' | 'compared';
// 이번 일로 더할 값. 눌렀거나 비교에 담았는데 아직 "보임"으로 안 센 게임이면 보임도 같이 1. 더할 게 없으면 null
export function countStat(seen: ReturnType<typeof makeSeen>, condKey: string, gameId: string, kind: StatKind): StatTotal | null {
  const first = seen(condKey, gameId);
  if (kind === 'shown' && !first) return null;
  return { shown: first ? 1 : 0, clicked: kind === 'clicked' ? 1 : 0, compared: kind === 'compared' ? 1 : 0 };
}

export const chunkRows = <T,>(rows: T[], size: number = STATS_MAX_ROWS): T[][] =>
  Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, (i + 1) * size));

// ---------- 관리자 화면 ----------
export type StatTotal = { shown: number; clicked: number; compared: number };
type Counted = { game_id: string; rank: number; role: string } & StatTotal;

function groupBy<K extends string | number>(rows: Counted[], key: (r: Counted) => K): ({ key: K } & StatTotal)[] {
  const map = new Map<K, { key: K } & StatTotal>();
  for (const r of rows) {
    const k = key(r);
    const t = map.get(k) ?? { key: k, shown: 0, clicked: 0, compared: 0 };
    t.shown += r.shown; t.clicked += r.clicked; t.compared += r.compared;
    map.set(k, t);
  }
  return [...map.values()];
}

export const TOP_GAMES = 30;
const roleOrder = (role: string) => (role ? ROLES_ALLOWED.indexOf(role) : ROLES_ALLOWED.length); // 역할 없음은 맨 뒤
export function summarizeStats(rows: Counted[]) {
  return {
    roles: groupBy(rows, (r) => r.role).sort((a, b) => roleOrder(a.key) - roleOrder(b.key)),
    ranks: groupBy(rows, (r) => r.rank).sort((a, b) => a.key - b.key),
    games: groupBy(rows, (r) => r.game_id).sort((a, b) => b.clicked - a.clicked || b.shown - a.shown).slice(0, TOP_GAMES),
  };
}

// 눌린 비율 — 보임이 적으면 "아직 적음"
export const rateText = (t: Pick<StatTotal, 'shown' | 'clicked'>) =>
  t.shown < STATS_MIN_SHOWN ? '아직 적음' : `${((t.clicked / t.shown) * 100).toFixed(1)}%`;
