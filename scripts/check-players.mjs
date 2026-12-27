// scripts/check-players.mjs — 멀티 게임 인원 전수 점검 (스팀 영어 소개문 vs DB). DB는 읽기만, AI 안 씀
// 실행: node --env-file=.env.local scripts/check-players.mjs [--since 2026-12-24T00:00:00Z] [--sql 파일.sql]
//  --since: 그 뒤에 들어온 게임만 · --sql: 확실히 틀린 것을 고치는 SQL 한 줄을 저장 (실행은 사람이 Supabase SQL 에디터에서)
// 결과는 scripts/.cache/players-check.json과 players-check.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { readAll } from './lib/read-all.mjs';
import { fetchIntros, judgeGames, fixSql } from './lib/players-check.mjs';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const since = arg('--since');
const sqlFile = arg('--sql');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { data: games, error } = await readAll(() => {
  const q = supabase.from('games').select('id, name, steam_appid, min_players, max_players, party_max, has_online_coop, has_local_coop, has_pvp, current_players, review_total, created_at')
    .eq('hidden', false).not('steam_appid', 'is', null);
  return since ? q.gte('created_at', since) : q;
});
if (error) { console.error(`게임 목록을 못 불러옴: ${error.message}`); process.exit(1); }

const intros = await fetchIntros(games.map((g) => String(g.steam_appid)), { log: console.log });
const res = judgeGames(games, intros);

const range = (g) => `${g.min_players ?? '?'}~${g.max_players ?? '?'}${g.party_max != null ? ` (party ${g.party_max})` : ''}`;
const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ');
const head = (cols) => `| ${cols.join(' | ')} |\n|${cols.map(() => '---').join('|')}|`;
const lines = [
  `# 인원 점검 — 스팀 게임 ${games.length}개 (소개문 ${intros.size}개)`,
  `확실히 틀림 ${res.wrong.length} · 애매 ${res.ambiguous.length} · 비교할 숫자 없음 ${res.none.length} · 일치 ${res.match.length} · 소개문 못 받음 ${res.noIntro.length} · 최대 인원 빈칸 ${res.blank.length}`,
  `\n## 확실히 틀림\n${head(['이름', 'appid', '접속자', 'DB', '고칠 값', '근거'])}`,
  ...res.wrong.map(({ game: g, fix, evidence }) => `| ${cell(g.name)} | ${g.steam_appid} | ${g.current_players ?? '-'} | ${range(g)} | ${range({ ...g, ...fix })} | ${cell(evidence)} |`),
  `\n## 애매함\n${head(['이름', 'appid', '접속자', 'DB', '소개문 숫자', '사유', '근거'])}`,
  ...res.ambiguous.map(({ game: g, values, why, evidence }) => `| ${cell(g.name)} | ${g.steam_appid} | ${g.current_players ?? '-'} | ${range(g)} | ${values.join('/')} | ${why} | ${cell(evidence)} |`),
  `\n## 비교할 숫자 없음\n${res.none.map(({ game: g }) => `${g.name} (${range(g)})`).join(', ')}`,
];
mkdirSync('scripts/.cache', { recursive: true });
writeFileSync('scripts/.cache/players-check.md', lines.join('\n') + '\n');
writeFileSync('scripts/.cache/players-check.json', JSON.stringify(res, null, 1));
console.log(lines.slice(0, 2).join('\n'));
if (sqlFile) { writeFileSync(sqlFile, fixSql(res.wrong) + '\n'); console.log(`SQL ${res.wrong.length}건 → ${sqlFile}`); }
