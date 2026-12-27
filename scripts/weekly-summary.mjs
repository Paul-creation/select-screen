// scripts/weekly-summary.mjs — 매주 갱신 마지막 단계: 수집 결과(추가·실패·못 본 수)와 이번 주에 들어온 게임의 인원 대조를 Actions 요약·디스코드에
// 실행: node --env-file=.env.local scripts/weekly-summary.mjs   (DB 읽기만, AI 안 씀. DISCORD_WEBHOOK_URL이 없으면 화면에만)
// WEEKLY_SINCE(run-steps가 시작 시각을 넣음)가 없으면 최근 7일
import { appendFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { readAll } from './lib/read-all.mjs';
import { fetchIntros, judgeGames } from './lib/players-check.mjs';
import { readStats } from './lib/import-stats.mjs';
import { weeklyMessage } from './lib/weekly-message.mjs';

const since = process.env.WEEKLY_SINCE || new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

let check = null;
let checkError = '';
try {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: games, error } = await readAll(() => db.from('games')
    .select('id, name, steam_appid, min_players, max_players, party_max, has_online_coop, has_local_coop, has_pvp, current_players, review_total')
    .eq('hidden', false).not('steam_appid', 'is', null).gte('created_at', since));
  if (error) throw new Error(error.message);
  check = judgeGames(games, await fetchIntros(games.map((g) => String(g.steam_appid)), { log: console.log }));
} catch (e) { checkError = e.message; }

const sinceMs = Date.parse(since);
const message = weeklyMessage({ bulk: readStats('bulk', sinceMs), coop: readStats('coop', sinceMs), check, checkError });
console.log(message);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${message.replace(/\n/g, '  \n')}\n`);

const url = process.env.DISCORD_WEBHOOK_URL;
if (!url) console.log('DISCORD_WEBHOOK_URL 없음 → 디스코드 전송 건너뜀');
else {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: message, allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(10000) });
    console.log(res.ok ? '디스코드 전송 완료' : `디스코드 전송 실패 (${res.status})`);
  } catch (e) { console.log(`디스코드 전송 실패 (${e.message})`); }
}
