// /find 순위 — 정렬(abSearch.sortGames) 위에 1~3등 역할·장르 섞기·결과 중간 줄·조건 없는 묶음을 얹는다
// 점수·자격 심사는 abSearch(fitRows), 숫자는 전부 findConst.ts. 다른 곳(abSearch·peopleTotal·findConst)만 불러오는 순수 파일이라 테스트가 .ts를 바로 불러온다
// "알아서 골라줘" 후보는 이 파일을 쓰지 않는다 — 역할과 장르 섞기 없이 sortGames(fit) 점수순만
import { EMPTY_QUERY, fitRows, hasBarConditions, isRising, isSoloStory, priceNow, reviewPercentOf, sortOf, sortGames, wantsGroup, type AbCtx, type AbGame, type AbQuery, type FitRow } from './abSearch.ts';
import { BUNDLE_COUNT, HERO_SLOTS, MIX, ROLES, STRIP } from './findConst.ts';
import { PEOPLE_WORD, peopleTotal } from './peopleTotal.ts';

// ---------- 1~3등 역할 ----------
export type RoleKey = 'best' | 'rising' | 'gem';
export const ROLE_LABEL: Record<RoleKey, string> = { best: '제일 잘 맞아', rising: '지금 뜨는 중', gem: '숨은 명작' };
const ROLE_ORDER: RoleKey[] = ['best', 'rising', 'gem'];

// 숨은 명작 — 긍정 gemMinPercent% 이상, 리뷰 gemMinReviews~gemMaxReviews개
export function isHiddenGem(g: AbGame): boolean {
  const pct = reviewPercentOf(g);
  const n = g.review_total ?? 0;
  return pct != null && pct >= ROLES.gemMinPercent && n >= ROLES.gemMinReviews && n <= ROLES.gemMaxReviews;
}

// 역할을 쓰는 검색인가 — 잘 맞는 순이고, 누구랑·어떻게·뭐 할까 중 하나라도 골랐고, 결과가 minResults개 이상
export const rolesApply = (q: AbQuery, count: number) => sortOf(q) === 'fit' && hasBarConditions(q) && count >= ROLES.minResults;

const genreOf = (g: AbGame): string | null => g.genres?.[0] ?? g.themes?.[0] ?? null;

// 4등부터: window등 안에서 대표 장르가 같은 게임이 run개 연속이면, 점수 차이가 maxGap 이내인 다른 장르 게임(같은 자격 등급)을 그 자리로 올린다
function mixGenres(rows: FitRow[], from: number): FitRow[] {
  const out = [...rows];
  const end = Math.min(MIX.window, out.length);
  for (let i = from + MIX.run - 1; i < end; i++) {
    const key = genreOf(out[i].g);
    if (!key) continue;
    let run = true;
    for (let k = 1; k < MIX.run; k++) if (genreOf(out[i - k].g) !== key) run = false;
    if (!run) continue;
    for (let j = i + 1; j < out.length; j++) {
      const c = out[j];
      const ck = genreOf(c.g);
      if (ck && ck !== key && c.qualified === out[i].qualified && out[i].total - c.total <= MIX.maxGap) {
        out.splice(j, 1);
        out.splice(i, 0, c);
        break;
      }
    }
  }
  return out;
}

export type Ranked = { games: AbGame[]; roles: (RoleKey | null)[]; useRoles: boolean };

// 화면에 보일 순서. 잘 맞는 순이 아니면 sortGames 그대로(역할·섞기 없음)
export function rankFind(list: AbGame[], q: AbQuery, ctx: AbCtx, now: Date = new Date()): Ranked {
  if (sortOf(q) !== 'fit') return { games: sortGames(list, q, ctx, now), roles: [], useRoles: false };
  let rows = fitRows(list, q, ctx, now);
  const useRoles = rolesApply(q, rows.length);
  const chosenN = q.n != null || q.nTo != null;
  const picked: (FitRow | null)[] = [];
  const roles: (RoleKey | null)[] = [];
  let top: FitRow[] = [];
  if (useRoles) {
    const used = new Set<FitRow>();
    const group = wantsGroup(q); // 2명 이상이면 혼자 하는 게임(story)은 역할 후보에서 뺀다
    const eligible = (r: FitRow) => r.qualified && (!chosenN || r.players >= ROLES.minPlayersFit) && !(group && isSoloStory(r.g));
    const test: Record<RoleKey, (r: FitRow) => boolean> = { best: () => true, rising: (r) => isRising(r.g, now), gem: (r) => isHiddenGem(r.g) };
    for (const k of ROLE_ORDER) {
      const r = rows.find((x) => !used.has(x) && eligible(x) && test[k](x)) ?? null;
      if (r) used.add(r);
      picked.push(r);
    }
    // 맞는 게임이 없는 역할은 라벨 없이 점수 다음 게임으로
    const left = rows.filter((x) => !used.has(x));
    const rest = group ? [...left.filter((x) => !isSoloStory(x.g)), ...left.filter((x) => isSoloStory(x.g))] : left; // 채울 때도 story가 아닌 게임을 먼저
    let next = 0;
    top = picked.map((r, i) => {
      if (r) { roles[i] = ROLE_ORDER[i]; return r; }
      roles[i] = null;
      return rest[next++];
    });
    const inTop = new Set(top);
    rows = [...top, ...rows.filter((x) => !inTop.has(x))];
  }
  const from = HERO_SLOTS; // 1~3등은 건드리지 않는다. 장르를 직접 고른 검색에서는 섞지 않는다
  if (q.genres.length === 0) rows = [...rows.slice(0, from), ...mixGenres(rows, from).slice(from)];
  return { games: rows.map((r) => r.g), roles, useRoles };
}

// ---------- 결과 중간 줄 "넷이 다 사도 3만 원 안 넘는 게임" ----------
// 인원을 한 명수(minN~maxN)로 골랐을 때만. 앞에 나온 게임(before)과 겹치지 않는 유료 게임을 점수순으로 count개, minShow개보다 적으면 null
export type StripGame = { game: AbGame; total: number };
export type Strip = { n: number; word: string; max: number; games: StripGame[] };
export function buildStrip(ranked: AbGame[], q: AbQuery, before: AbGame[]): Strip | null {
  const n = q.n;
  if (n == null || q.nTo != null || n < STRIP.minN || n > STRIP.maxN) return null;
  const seen = new Set(before.map((g) => g.id));
  const games: StripGame[] = [];
  for (const g of ranked) {
    if (seen.has(g.id)) continue;
    const t = peopleTotal(g, priceNow(g), n);
    if (!t || t.total > STRIP.maxTotal) continue;
    games.push({ game: g, total: t.total });
    if (games.length >= STRIP.count) break;
  }
  return games.length >= STRIP.minShow ? { n, word: PEOPLE_WORD[n], max: STRIP.maxTotal, games } : null;
}

// ---------- 조건 없는 /find 묶음 ----------
export type BundleDef = { key: string; title: string; query: AbQuery };
export const BUNDLES: BundleDef[] = [
  { key: 'duo', title: '둘이서', query: { ...EMPTY_QUERY, n: 2 } },
  { key: 'four', title: '넷이서', query: { ...EMPTY_QUERY, n: 4 } },
  { key: 'u10k', title: '만 원 이하', query: { ...EMPTY_QUERY, opts: ['u10k'] } },
];

// 조건 없이(주소에 조건도 정렬도 없이) 들어왔을 때 — 순위 대신 묶음을 보인다
export const showBundles = (q: AbQuery, isEmpty: boolean) => isEmpty && q.sort == null;

// 묶음마다 이미 나온 게임을 빼고 count개씩 (lists는 각 묶음의 순위 순서)
export function pickDistinct<T extends { id: string }>(lists: T[][], count: number = BUNDLE_COUNT): T[][] {
  const used = new Set<string>();
  return lists.map((list) => {
    const out: T[] = [];
    for (const g of list) {
      if (used.has(g.id)) continue;
      used.add(g.id);
      out.push(g);
      if (out.length >= count) break;
    }
    return out;
  });
}
