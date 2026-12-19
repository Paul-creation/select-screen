// scripts/check-single-to-multi.mjs
// 처음엔 싱글만 있었다가 나중에 멀티·협동이 생긴 게임을 찾아 목록만 남김 (매주 갱신)
// 실행: node --env-file=.env.local scripts/check-single-to-multi.mjs
// - 대상: 숨기지 않은 스팀 게임 중 DB steam_categories가 "싱글만"인 게임 (lib/single-to-multi.mjs)
// - 스팀 IStoreBrowseService/GetItems로 100개씩 묶어 조회 (800여 개 ≈ 9번 요청, 순서대로 하나씩 + 요청 사이 1초). appdetails를 게임마다 부르지 않음
// - DB는 읽기만 한다. 고치지 않음 — 목록을 로그와 scripts/.cache/single-to-multi.json에 남기고, 고칠 값은 사람이 SQL로 정한다
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { steamGet, SteamLimitError } from './lib/steam.mjs';
import { isSingleOnlyNames, findNewMulti } from './lib/single-to-multi.mjs';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const OUT = 'scripts/.cache/single-to-multi.json';
const getItemsUrl = (appids) => `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify({ ids: appids.map((a) => ({ appid: Number(a) })), context: { language: 'english', country_code: 'KR' }, data_request: {} }))}`;

async function main() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('games').select('id, name, steam_appid, steam_categories').eq('hidden', false).not('steam_appid', 'is', null).not('steam_categories', 'is', null).range(from, from + 999);
    if (error) throw new Error(`게임 목록을 못 불러옴: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const targets = rows.filter((g) => isSingleOnlyNames(g.steam_categories)).map((g) => ({ id: g.id, appid: g.steam_appid, name: g.name, steam_categories: g.steam_categories }));
  console.log(`싱글 전용으로 저장된 게임 ${targets.length}개 확인 (스팀 100개씩 ${Math.ceil(targets.length / 100)}번 요청)`);

  const items = [];
  let skipped = 0;
  for (let i = 0; i < targets.length; i += 100) {
    try {
      const json = await steamGet(getItemsUrl(targets.slice(i, i + 100).map((t) => t.appid)), { gapMs: 1000 });
      items.push(...(json?.response?.store_items ?? []));
    } catch (e) {
      if (e instanceof SteamLimitError) { console.log(`⛔ ${e.message} — 여기서 멈춤 (다음 주에 다시 확인)`); skipped = targets.length - i; break; }
      console.log(`❌ ${i + 1}~${i + 100}번째 건너뜀: ${e.message}`); skipped += 100;
    }
  }

  const found = findNewMulti(targets, items);
  fs.mkdirSync('scripts/.cache', { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ checkedAt: new Date().toISOString(), checked: targets.length - skipped, found }, null, 2));
  console.log(`\n멀티·협동이 새로 생긴 게임 ${found.length}개 (DB는 안 고침 — 목록: ${OUT})`);
  for (const f of found) console.log(`  ${f.appid} | ${f.name} | DB: ${f.db.join(', ')} → 지금 스팀: ${f.steam.join(', ')}`);
  if (skipped) console.log(`⚠️ ${skipped}개는 못 확인`);
}

main().catch((e) => { console.error(`❌ ${e.message}`); process.exit(1); });
