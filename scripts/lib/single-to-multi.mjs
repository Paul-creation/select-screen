// scripts/lib/single-to-multi.mjs — "싱글만 있던 게임에 멀티가 생겼나" 판정 (순수 함수, DB·네트워크 없음)
// DB의 steam_categories는 영어 이름 배열, 스팀 GetItems는 supported_player_categoryids(숫자)를 준다
const MULTI_NAME = /multi|co-op|pvp|split screen|mmo/i; // enrich-fallback의 isMulti와 같은 기준
export const PLAYER_CATEGORY_NAMES = {
  1: 'Multi-player', 2: 'Single-player', 9: 'Co-op', 20: 'MMO', 24: 'Shared/Split Screen', 27: 'Cross-Platform Multiplayer',
  36: 'Online PvP', 37: 'Shared/Split Screen PvP', 38: 'Online Co-op', 39: 'Shared/Split Screen Co-op', 47: 'LAN PvP', 48: 'LAN Co-op', 49: 'PvP',
};

// DB 카테고리가 "싱글만"인가 — Single-player가 있고 멀티·협동·대전 계열이 하나도 없음
export function isSingleOnlyNames(cats) {
  return Array.isArray(cats) && cats.includes('Single-player') && !cats.some((c) => MULTI_NAME.test(c));
}

// 지금 스팀 값(숫자 id 배열)에 싱글(2) 말고 다른 플레이어 카테고리가 있나
export const hasMultiIds = (ids) => Array.isArray(ids) && ids.some((i) => i !== 2);

export const namesOf = (ids) => (ids || []).map((i) => PLAYER_CATEGORY_NAMES[i] ?? `#${i}`);

// rows: [{ appid, name, steam_categories }], items: GetItems store_items → 멀티가 새로 생긴 게임만
export function findNewMulti(rows, items) {
  const byApp = new Map(items.map((it) => [String(it.appid ?? it.id), it]));
  const out = [];
  for (const r of rows) {
    if (!isSingleOnlyNames(r.steam_categories)) continue;
    const it = byApp.get(String(r.appid));
    const ids = it?.categories?.supported_player_categoryids;
    if (it?.success !== 1 || !hasMultiIds(ids)) continue;
    out.push({ appid: String(r.appid), name: r.name, db: r.steam_categories.filter((c) => /player|co-op|pvp|split|mmo|multi/i.test(c)), steam: namesOf(ids) });
  }
  return out;
}
