// scripts/lib/players-check.mjs — 스팀 영어 소개문의 인원과 DB(min_players·max_players·party_max)를 대조 (AI 안 씀, DB 쓰기 없음)
// 판정: wrong(확실히 틀림: 고칠 값 있음) · ambiguous(숫자는 있지만 단정 못 함) · none(비교할 숫자 없음) · match
// - 확실히 틀림은 범위·"up to N"·고정 표현처럼 상한이 분명한 문장 하나로 정해질 때만
// - 최소 인원은 고정 표현 + 스팀에 싱글 플레이 표시가 없을 때만 틀렸다고 봄
import { extractPlayers } from './players-from-store.mjs';
import { steamGet, appdetailsUrl } from './steam.mjs';

export const SINGLE_PLAYER_ID = 2;
const MULTI_IDS = [1, 9, 20, 24, 27, 36, 37, 38, 39, 47, 48, 49];
const CHUNK = 100;

export const bbcodeToText = (s) => String(s || '')
  .replace(/\[(?:\/p|br|\*|\/\*|\/h\d|\/li|\/list|\/olist)\]/gi, '\n')
  .replace(/\[\/?[a-z*][^\]]*\]/gi, ' ');

export function isMultiGame(g, categoryIds = []) {
  return (g.party_max ?? g.max_players ?? 0) >= 2 || !!(g.has_online_coop || g.has_local_coop || g.has_pvp) || categoryIds.some((id) => MULTI_IDS.includes(id));
}

export function comparePlayers(game, intro) {
  const r = extractPlayers([intro.short, intro.full]);
  const friends = game.party_max ?? game.max_players ?? null;
  if (r.status === 'none') return { kind: 'none' };
  const known = [game.party_max, game.max_players].filter((v) => v != null);
  if (r.status === 'pending') {
    // "친구 N명"은 본인 포함 N+1일 수 있어 둘 다 일치로 봄
    const same = r.reason === 'friends' ? r.values.flatMap((v) => [v, v + 1]) : r.values;
    if (same.some((v) => known.includes(v))) return { kind: 'match' };
    return { kind: 'ambiguous', why: r.reason, values: r.values, evidence: r.evidence[0] };
  }
  const n = r.max;
  const solo = (intro.categoryIds || []).includes(SINGLE_PLAYER_ID);
  const fixedParty = r.fixed && !solo;
  const maxOk = r.fixed ? friends === n : known.includes(n);
  const minOk = !fixedParty || game.min_players === n;
  if (maxOk && minOk) return { kind: 'match' };
  const out = { values: [n], evidence: r.proof };
  if (!r.strong) return { kind: 'ambiguous', why: 'plain', ...out };
  const min = fixedParty ? n : r.min != null && (game.min_players == null || game.min_players > n) ? r.min : game.min_players > n ? n : null;
  const fix = { max_players: maxOk ? game.max_players : n };
  if (min != null && min !== game.min_players) fix.min_players = min;
  if (!maxOk && game.party_max != null) fix.party_max = n;
  return { kind: 'wrong', fix, ...out };
}

// 확실히 틀린 것들을 고치는 SQL 한 줄. 확인했던 값이 그대로인 행만 바꾼다
export function fixSql(rows) {
  if (!rows.length) return '';
  const num = (v) => (v == null ? 'null::int' : `${Math.trunc(v)}`);
  const values = rows.map(({ game, fix }) => `('${game.id}'::uuid,${num(fix.min_players)},${num(fix.max_players)},${num(fix.party_max)},${num(game.max_players)})`).join(',');
  return `update games g set min_players=coalesce(v.mn,g.min_players), max_players=coalesce(v.mx,g.max_players), party_max=coalesce(v.pm,g.party_max) from (values ${values}) as v(id,mn,mx,pm,old_max) where g.id=v.id and g.max_players is not distinct from v.old_max;`;
}

// 많이 하는 게임부터: 현재 접속자 → 리뷰 수 → 이름
export const byPlayed = (a, b) => (b.game.current_players ?? -1) - (a.game.current_players ?? -1) || (b.game.review_total ?? 0) - (a.game.review_total ?? 0) || a.game.name.localeCompare(b.game.name);

const getItemsUrl = (appids) => `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify({ ids: appids.map((a) => ({ appid: Number(a) })), context: { language: 'english', country_code: 'KR' }, data_request: { include_basic_info: true, include_full_description: true } }))}`;

export function parseIntro(it) {
  return {
    short: it.basic_info?.short_description || '',
    full: bbcodeToText(it.full_description_bbcode),
    categoryIds: it.categories?.supported_player_categoryids || [],
  };
}

// appid → { short, full, categoryIds }. GetItems로 100개씩, 못 받은 게임만 appdetails(최대 fallbackMax개)
export async function fetchIntros(appids, { get = steamGet, fallbackMax = 60, log = () => {} } = {}) {
  const out = new Map();
  for (let i = 0; i < appids.length; i += CHUNK) {
    try {
      const json = await get(getItemsUrl(appids.slice(i, i + CHUNK)), { gapMs: 1000 });
      for (const it of json?.response?.store_items ?? []) if (it.success === 1) out.set(String(it.appid ?? it.id), parseIntro(it));
    } catch (e) { log(`⚠️ GetItems 묶음 실패: ${e.message}`); }
  }
  for (const appid of appids.filter((a) => !out.has(String(a))).slice(0, fallbackMax)) {
    try {
      const d = (await get(appdetailsUrl(appid, 'english'), { waits: [] }))?.[appid];
      if (d?.success) out.set(String(appid), { short: d.data.short_description || '', full: d.data.about_the_game || '', categoryIds: (d.data.categories || []).map((c) => c.id) });
    } catch (e) { log(`⚠️ appdetails 실패 ${appid}: ${e.message}`); }
  }
  return out;
}

// games 행 목록 → { wrong, ambiguous, none, match, noIntro, blank }
export function judgeGames(games, intros) {
  const out = { wrong: [], ambiguous: [], none: [], match: [], noIntro: [], blank: [] };
  for (const game of games) {
    const intro = intros.get(String(game.steam_appid));
    if (!isMultiGame(game, intro?.categoryIds) && game.max_players != null) continue;
    if (game.max_players == null) out.blank.push({ game });
    if (!intro) { out.noIntro.push({ game }); continue; }
    if (!isMultiGame(game, intro.categoryIds)) continue;
    const r = comparePlayers(game, intro);
    out[r.kind].push({ game, ...r });
  }
  for (const list of Object.values(out)) list.sort(byPlayed);
  return out;
}
