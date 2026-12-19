// "알아서 골라줘" 결과를 탭(sessionStorage)에 저장 — 상세에 갔다가 뒤로 와도 같은 3장을 다시 그린다 (순수 함수 — 테스트가 .ts를 바로 불러온다, 다른 파일을 import하지 않는다)
// 저장 한 칸만 쓴다: 새 결과·닫기·조건 변경이면 지운다. 30분이 지나면 없는 것으로 본다
export const PICK_KEY = 'ss_ai_pick';
export const PICK_PARAM = 'pick';
export const PICK_TTL_MS = 30 * 60 * 1000;

export type StoredPick<C = unknown, R = unknown> = { id: string; cond: C; result: R; shown: string[]; at: number; lastId?: string | null };

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const newPickId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function savePick<C, R>(s: Store, p: StoredPick<C, R>): void {
  try { s.setItem(PICK_KEY, JSON.stringify(p)); } catch { /* 저장 공간이 없거나 막혀 있으면 복원만 포기 */ }
}

// 주소의 id와 같고 30분 안인 것만 돌려준다. 모양이 다르거나 만료면 null (지우는 건 부르는 쪽 몫)
export function loadPick<C = unknown, R = unknown>(s: Store, id: string, now = Date.now()): StoredPick<C, R> | null {
  try {
    const raw = s.getItem(PICK_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as StoredPick<C, R>;
    if (!p || typeof p !== 'object' || p.id !== id || typeof p.at !== 'number') return null;
    if (now - p.at > PICK_TTL_MS || now < p.at) return null;
    if (!p.result || !Array.isArray((p.result as { picks?: unknown }).picks) || !Array.isArray(p.shown)) return null;
    return p;
  } catch { return null; }
}

export function clearPick(s: Store): void {
  try { s.removeItem(PICK_KEY); } catch { /* 무시 */ }
}

// 누른 카드를 기억 — 돌아오면 그 카드가 보이게 한다
export function rememberLast<C, R>(s: Store, id: string, lastId: string): void {
  const p = loadPick<C, R>(s, id);
  if (p) savePick(s, { ...p, lastId });
}

// 주소에 ?pick=<id>를 붙이거나(id) 떼기(null) — 다른 파라미터·해시는 그대로
export function withPickParam(href: string, id: string | null): string {
  const u = new URL(href, 'http://site.invalid');
  if (id) u.searchParams.set(PICK_PARAM, id); else u.searchParams.delete(PICK_PARAM);
  return u.pathname + u.search + u.hash;
}
