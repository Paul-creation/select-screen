// 계정 프로필 페이지의 순수 계산 — 게시물별 묶기, 날짜 글자, 게임 전체 보기의 필터·정렬 (화면·테스트 공용)
// game_id가 null이고 post_type이 'news'인 행 = 게임 없이 게시물만 저장한 뉴스 (게임 카드 대신 뉴스 카드로 그린다)
export type PostRow = { id: string; game_id: string | null; post_url: string; post_type: 'single' | 'collection' | 'news'; post_title?: string | null; posted_at: string; position?: number | null; collection_intro?: string | null; item_note?: string | null; section?: string | null; release_date?: string | null; release_label?: string | null };
// postType: post_type 기준(한 게시물 안에 collection 행이 하나라도 있으면 collection). titled: post_title이 실제로 있는지(없으면 title은 게임 이름·"게임 N개 모음" 대체값)
export type PostSection = { key: string; url: string; postedAt: string; title: string; titled: boolean; postType: 'single' | 'collection'; gameIds: string[]; intro: string; notes: Record<string, string> };
export type GameEntry = { gameId: string; postedAt: string; posts: { id: string; url: string }[] };

// 같은 post_url끼리 한 섹션 (최신 posted_at 순). 보이는 게임이 없는 게시물은 뺀다
// 제목: post_title → 게임 1개면 게임 이름 → "게임 N개 모음"
export function groupByPost(posts: PostRow[], visible: Map<string, string>): PostSection[] {
  const map = new Map<string, PostSection>();
  const pos = new Map<string, Map<string, number>>(); // 게시물 → 게임 → position (없으면 맨 뒤, 같으면 들어온 순서)
  for (const p of posts) {
    if (!p.game_id || !visible.has(p.game_id)) continue;
    const cur = map.get(p.post_url);
    const title = p.post_title?.trim() || '';
    const intro = p.collection_intro?.trim() || '';
    const m = pos.get(p.post_url) ?? new Map<string, number>();
    pos.set(p.post_url, m);
    const prev = m.get(p.game_id);
    const mine = typeof p.position === 'number' ? p.position : Infinity;
    if (prev === undefined || mine < prev) m.set(p.game_id, mine);
    const note = p.item_note?.trim() || '';
    if (!cur) {
      map.set(p.post_url, { key: p.post_url, url: p.post_url, postedAt: p.posted_at, title, titled: !!title, postType: p.post_type === 'collection' ? 'collection' : 'single', gameIds: [p.game_id], intro, notes: {} });
      if (note) map.get(p.post_url)!.notes[p.game_id] = note;
      continue;
    }
    if (note && !cur.notes[p.game_id]) cur.notes[p.game_id] = note;
    if (!cur.intro && intro) cur.intro = intro;
    if (p.posted_at > cur.postedAt) cur.postedAt = p.posted_at;
    if (!cur.title && title) { cur.title = title; cur.titled = true; }
    if (p.post_type === 'collection') cur.postType = 'collection';
    if (!cur.gameIds.includes(p.game_id)) cur.gameIds.push(p.game_id);
  }
  for (const s of map.values()) { const m = pos.get(s.key)!; s.gameIds.sort((a, b) => (m.get(a)! === m.get(b)! ? 0 : m.get(a)! < m.get(b)! ? -1 : 1)); }
  return [...map.values()]
    .map((s) => ({ ...s, title: s.title || (s.gameIds.length === 1 ? visible.get(s.gameIds[0])! : `게임 ${s.gameIds.length}개 모음`) }))
    .sort((a, b) => (a.postedAt < b.postedAt ? 1 : a.postedAt > b.postedAt ? -1 : 0));
}

// 뉴스 카드 — game_id 없이 저장된 게시물. 같은 post_url은 한 장 (최신순)
export type NewsItem = { key: string; url: string; postedAt: string; title: string };
export function newsOf(posts: PostRow[]): NewsItem[] {
  const map = new Map<string, NewsItem>();
  for (const p of posts) {
    if (p.game_id) continue;
    const title = p.post_title?.trim() || '';
    const cur = map.get(p.post_url);
    if (!cur) map.set(p.post_url, { key: p.post_url, url: p.post_url, postedAt: p.posted_at, title });
    else {
      if (p.posted_at > cur.postedAt) cur.postedAt = p.posted_at;
      if (!cur.title && title) cur.title = title;
    }
  }
  return [...map.values()].sort((a, b) => (a.postedAt < b.postedAt ? 1 : a.postedAt > b.postedAt ? -1 : 0));
}

// 게임별로 묶기 — 순서는 게임의 가장 최신 posted_at 기준 (posts는 최신순으로 들어온다)
export function groupByGame(posts: PostRow[], visible: Map<string, string>): GameEntry[] {
  const map = new Map<string, GameEntry>();
  for (const p of posts) {
    if (!p.game_id || !visible.has(p.game_id)) continue;
    const cur = map.get(p.game_id);
    if (!cur) map.set(p.game_id, { gameId: p.game_id, postedAt: p.posted_at, posts: [{ id: p.id, url: p.post_url }] });
    else {
      cur.posts.push({ id: p.id, url: p.post_url });
      if (p.posted_at > cur.postedAt) cur.postedAt = p.posted_at;
    }
  }
  return [...map.values()].sort((a, b) => (a.postedAt < b.postedAt ? 1 : a.postedAt > b.postedAt ? -1 : 0));
}

// "10월 4일" (한국 시간). 올해가 아니면 "2025년 10월 4일"
export function dateLabel(iso: string, now: Date = new Date()) {
  const f = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', ...opts }).format(new Date(iso));
  const year = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(d);
  const md = f({ month: 'long', day: 'numeric' });
  return year(new Date(iso)) === year(now) ? md : `${f({ year: 'numeric' })} ${md}`;
}

export type GameFilter = 'sale' | 'multi' | 'soon';
export type GameSort = 'recent' | 'discount' | 'review';
// 게임 전체 보기 — 필터는 겹쳐 쓰면 모두 만족하는 게임만, 정렬은 안정(같으면 최근 소개순 유지)
type Facts = { discount: number; multi: boolean; soon: boolean; reviewPercent: number; reviewTotal: number };
export function filterSortEntries<T extends GameEntry>(entries: T[], facts: (e: T) => Facts, filters: GameFilter[], sort: GameSort): T[] {
  const ok = (e: T) => {
    const f = facts(e);
    return (!filters.includes('sale') || f.discount > 0) && (!filters.includes('multi') || f.multi) && (!filters.includes('soon') || f.soon);
  };
  const out = entries.filter(ok);
  if (sort === 'discount') return [...out].sort((a, b) => facts(b).discount - facts(a).discount);
  if (sort === 'review') return [...out].sort((a, b) => facts(b).reviewPercent - facts(a).reviewPercent || facts(b).reviewTotal - facts(a).reviewTotal);
  return out;
}
