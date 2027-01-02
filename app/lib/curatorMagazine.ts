// 큐레이터 매거진형 화면(layout='magazine')의 순수 계산 — 섹션 나누기, 커버 스토리, 출시 캘린더 (화면·테스트 공용)
// 다른 파일은 타입만 가져온다(import type) — curatorMagazine.test.mjs가 .ts를 바로 불러온다
import type { PostRow } from './curatorView';
import { storeLink } from './storeLink.ts';

export type MSection = 'new' | 'sale' | 'record';
export const SECTION_LABEL: Record<MSection, string> = { new: '신작 발표', sale: '할인·무료', record: '기록·소식' };
export const SECTION_ORDER: MSection[] = ['new', 'sale', 'record'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 칸은 목록(gameIndex)과 같은 느슨한 모양
type Game = any;

export type MItem = { key: string; url: string; postedAt: string; title: string; titled: boolean; kind: 'game' | 'news'; gameId: string | null; section: MSection; releaseDate: string | null; releaseLabel: string | null };
export type MCollection = { key: string; url: string; postedAt: string; title: string; titled: boolean; gameIds: string[]; intro: string; notes: Record<string, string> };
export type CalEntry = { key: string; date: string; name: string; href: string; external: boolean; steam: boolean };
export type CalLabel = { label: string; items: { key: string; name: string; href: string; external: boolean }[] };

const sectionOf = (s: string | null | undefined): MSection => (s === 'sale' || s === 'record' ? s : 'new');
const FULL_DATE = /(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/;
const pad = (n: number | string) => String(n).padStart(2, '0');
const isoDate = (s: string | null | undefined) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);
// "2027년 1분기" → "2027 1분기", "2027년" → "2027"
export const normalizeLabel = (t: string) => t.replace(/년/g, '').replace(/\s+/g, ' ').trim();
export const gameTitle = (g: Game): string => g?.display_name ?? g?.name ?? '';

// 한국 날짜(YYYY-MM-DD)
export function kstDay(now: Date): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
// 오늘(한국)부터 date까지 남은 날. 지났으면 음수
export function daysLeft(date: string, now: Date): number {
  const [y, m, d] = date.split('-').map(Number);
  const [ty, tm, td] = kstDay(now).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 864e5);
}

// 게시물(post_url) 하나가 한 항목. 모음집은 따로. 보이는 게임이 없는 게시물과(show_news가 꺼졌을 때) 뉴스는 뺀다
export function buildItems(posts: PostRow[], games: Record<string, Game>, showNews: boolean) {
  const items = new Map<string, MItem>();
  const colls = new Map<string, MCollection>();
  const pos = new Map<string, Map<string, number>>();
  for (const p of posts) {
    const title = p.post_title?.trim() || '';
    if (p.post_type === 'collection') {
      if (!p.game_id || !games[p.game_id]) continue;
      const c = colls.get(p.post_url) ?? { key: p.post_url, url: p.post_url, postedAt: p.posted_at, title, titled: !!title, gameIds: [], intro: '', notes: {} };
      colls.set(p.post_url, c);
      if (p.posted_at > c.postedAt) c.postedAt = p.posted_at;
      if (!c.title && title) { c.title = title; c.titled = true; }
      if (!c.intro && p.collection_intro?.trim()) c.intro = p.collection_intro.trim();
      if (p.item_note?.trim() && !c.notes[p.game_id]) c.notes[p.game_id] = p.item_note.trim();
      const m = pos.get(p.post_url) ?? new Map<string, number>();
      pos.set(p.post_url, m);
      const mine = typeof p.position === 'number' ? p.position : Infinity;
      if (!c.gameIds.includes(p.game_id)) c.gameIds.push(p.game_id);
      if ((m.get(p.game_id) ?? Infinity) > mine || !m.has(p.game_id)) m.set(p.game_id, mine);
      continue;
    }
    if (items.has(p.post_url)) continue;
    const meta = { section: sectionOf(p.section), releaseDate: isoDate(p.release_date), releaseLabel: p.release_label?.trim() || null };
    if (p.game_id) {
      const g = games[p.game_id];
      if (!g) continue;
      items.set(p.post_url, { key: p.post_url, url: p.post_url, postedAt: p.posted_at, title: title || gameTitle(g), titled: !!title, kind: 'game', gameId: p.game_id, ...meta });
    } else if (showNews) {
      items.set(p.post_url, { key: p.post_url, url: p.post_url, postedAt: p.posted_at, title: title || '인스타그램 게시물', titled: !!title, kind: 'news', gameId: null, ...meta });
    }
  }
  for (const c of colls.values()) { const m = pos.get(c.key)!; c.gameIds.sort((a, b) => (m.get(a)! === m.get(b)! ? 0 : m.get(a)! < m.get(b)! ? -1 : 1)); }
  const byRecent = <T extends { postedAt: string }>(a: T, b: T) => (a.postedAt < b.postedAt ? 1 : a.postedAt > b.postedAt ? -1 : 0);
  return { items: [...items.values()].sort(byRecent), collections: [...colls.values()].sort(byRecent) };
}

// 가장 최근 게시물 1개 (같은 시각이면 단일·뉴스가 모음집보다 앞)
export function pickCover(items: MItem[], collections: MCollection[]): { kind: 'item'; item: MItem } | { kind: 'collection'; collection: MCollection } | null {
  const i = items[0];
  const c = collections[0];
  if (i && (!c || i.postedAt >= c.postedAt)) return { kind: 'item', item: i };
  if (c) return { kind: 'collection', collection: c };
  return null;
}

// 출시 캘린더 재료 — 게시물에 적은 날짜·시기가 games보다 우선. 같은 게임은 한 번만(먼저 나온 게시물 기준)
// games 쪽은 출시 예정(release_status='coming_soon') 게임만, 날짜는 release_date_text에 "2027년 1월 21일"처럼 일까지 있을 때만 (release_date 칸은 "2027년"이면 1월 1일로 채워져 있어 믿지 않는다). 숫자가 있는 대략 시기("2027년 1분기")는 시기만 발표된 쪽으로. "출시 예정"·"발표 예정"은 뺀다
export function buildCalendar(items: MItem[], collections: MCollection[], games: Record<string, Game>): { dated: CalEntry[]; labeled: CalLabel[] } {
  const dated = new Map<string, CalEntry>();
  const labeled = new Map<string, CalLabel['items']>();
  const seen = new Set<string>();
  const addDated = (key: string, e: Omit<CalEntry, 'key'>) => { if (!dated.has(key)) dated.set(key, { key, ...e }); };
  const addLabel = (key: string, label: string, it: Omit<CalLabel['items'][number], 'key'>) => {
    const list = labeled.get(label) ?? [];
    if (!list.some((x) => x.key === key)) list.push({ key, ...it });
    labeled.set(label, list);
  };
  const fromGame = (id: string) => {
    const g = games[id];
    if (!g || g.release_status !== 'coming_soon') return;
    const text: string = g.release_date_text ?? '';
    const m = FULL_DATE.exec(text);
    const href = `/games/${id}`;
    if (m) addDated(id, { date: `${m[1]}-${pad(m[2])}-${pad(m[3])}`, name: gameTitle(g), href, external: false, steam: storeLink(g).isSteam });
    else if (/\d/.test(text)) addLabel(id, normalizeLabel(text), { name: gameTitle(g), href, external: false });
  };
  for (const it of items) {
    const g = it.gameId ? games[it.gameId] : null;
    const gid = it.gameId;
    // 이미 나온 게임의 확장팩(DLC) 소식이면 게임 이름 대신 게시물 제목
    const name = g ? (g.release_status === 'coming_soon' ? gameTitle(g) : it.title) : it.title;
    const href = gid ? `/games/${gid}` : it.url;
    const key = gid ?? it.url;
    if (it.releaseDate) { seen.add(key); addDated(key, { date: it.releaseDate, name, href, external: !gid, steam: !!g && storeLink(g).isSteam }); }
    else if (it.releaseLabel) { seen.add(key); addLabel(key, normalizeLabel(it.releaseLabel), { name, href, external: !gid }); }
    else if (gid && !seen.has(gid)) { seen.add(gid); fromGame(gid); }
  }
  for (const c of collections) for (const id of c.gameIds) if (!seen.has(id)) { seen.add(id); fromGame(id); }
  return {
    dated: [...dated.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name))),
    labeled: [...labeled.entries()].map(([label, list]) => ({ label, items: list })).sort((a, b) => a.label.localeCompare(b.label)),
  };
}

// 오늘 이후(오늘 포함)만, 월별로 묶기. 오늘에서 제일 가까운 한 개(= 첫 항목)에 nearest 표시
export function upcomingByMonth(dated: CalEntry[], now: Date) {
  const list = dated.filter((e) => daysLeft(e.date, now) >= 0);
  const months: { month: string; entries: (CalEntry & { days: number; nearest: boolean })[] }[] = [];
  list.forEach((e, i) => {
    const month = e.date.slice(0, 7);
    let g = months[months.length - 1];
    if (!g || g.month !== month) { g = { month, entries: [] }; months.push(g); }
    g.entries.push({ ...e, days: daysLeft(e.date, now), nearest: i === 0 });
  });
  return { months, count: list.length };
}

// 무료 배포가 끝났는지 — 가격 기록에 100% 할인(0원)이 있었는데 지금은 아니고 무료 게임도 아닐 때
export function freeEnded(g: Game): boolean {
  if (g?.is_free) return false;
  const rows: { price: number | null; discount_percent: number | null; checked_at: string; currency?: string | null }[] = (g?.price_history ?? []).filter((r: { currency?: string | null }) => !r.currency || r.currency === 'KRW');
  if (!rows.length) return false;
  const latest = rows.reduce((a, b) => (b.checked_at > a.checked_at ? b : a));
  const wasFree = rows.some((r) => (r.discount_percent ?? 0) >= 100 || r.price === 0);
  return wasFree && (latest.discount_percent ?? 0) < 100 && (latest.price ?? 0) > 0;
}

export function buildMagazine(posts: PostRow[], games: Record<string, Game>, showNews: boolean) {
  const { items, collections } = buildItems(posts, games, showNews);
  const bySection = { new: [] as MItem[], sale: [] as MItem[], record: [] as MItem[] };
  for (const it of items) bySection[it.section].push(it);
  return { items, collections, bySection, cover: pickCover(items, collections), calendar: buildCalendar(items, collections, games) };
}
