// scripts/purge-guest-pots.mjs
// 마지막 활동 1년이 지난 "손님만 있는 팟"을 지운다 (자리·반응·추천·기록은 cascade). 개인정보처리방침 보유 기간, run-steps daily에서 --apply로 실행
// - 로그인한 사람이 한 명이라도 있는 팟(만든 사람 포함)은 남긴다
// - pots.last_active_at 칸이 필요 (supabase/migrations/20261227100000_pots_last_active.sql)
// 하루 지난 횟수 제한 행(pot_rate_hits)도 같이 지운다 (요청이 없어도 IP 해시가 남지 않게)
// 실행: node --env-file=.env.local scripts/purge-guest-pots.mjs           → 대상 수만 보여줌 (삭제 안 함)
//       node --env-file=.env.local scripts/purge-guest-pots.mjs --apply   → 삭제
// 한 번에 PURGE_MAX_DELETE(기본 500)개를 넘으면 아무것도 지우지 않고 실패
import { createClient } from '@supabase/supabase-js';
import { isPurgeTarget } from './lib/guest-pots.mjs';
import { readAll } from './lib/read-all.mjs';

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const APPLY = process.argv.includes('--apply');
const MAX_DELETE = Number(process.env.PURGE_MAX_DELETE) || 500;
const cutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();

// 횟수 제한 행 — 24시간 지난 것. pot_rate_hit 함수도 지우지만 다음 요청이 와야 해서 여기서 매일 정리한다
const rateCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
const rate = APPLY
  ? await db.from('pot_rate_hits').delete({ count: 'exact' }).lt('created_at', rateCutoff)
  : await db.from('pot_rate_hits').select('id', { count: 'exact', head: true }).lt('created_at', rateCutoff);
if (rate.error) {
  console.error(`❌ pot_rate_hits ${APPLY ? '삭제' : '조회'}: ${rate.error.message}`);
  process.exitCode = 1; // 팟 정리는 계속한다
}
else console.log(`pot_rate_hits: 24시간 지난 행 ${rate.count ?? 0}개${APPLY ? ' 삭제' : ' (미리보기)'}`);

const { data, error } = await readAll(() => db.from('pots').select('id, creator_user_id, last_active_at, pot_members(user_id)').lt('last_active_at', cutoff));
if (error) {
  console.error(`❌ pots 조회: ${error.message}`);
  process.exit(1);
}
const ids = data.filter((p) => isPurgeTarget(p, cutoff)).map((p) => p.id);
console.log(`기준: ${cutoff} 이전이 마지막 활동인 손님만 있는 팟 ${ids.length}개 (1년 넘게 조용한 팟 ${data.length}개 중)${APPLY ? '' : ' · 미리보기(삭제 안 함)'}`);
if (!APPLY || !ids.length) process.exit();
if (ids.length > MAX_DELETE) {
  console.error(`❌ 대상이 ${MAX_DELETE}개를 넘어서 지우지 않음 → 확인 후 PURGE_MAX_DELETE로 한도를 올려 직접 실행`);
  process.exit(1);
}
for (let i = 0; i < ids.length; i += 100) {
  // 조건을 한 번 더 걸어 그 사이 다시 쓰였거나 로그인 사용자가 만든 팟이 된 것은 남긴다
  const { error: delErr } = await db.from('pots').delete().in('id', ids.slice(i, i + 100)).is('creator_user_id', null).lt('last_active_at', cutoff);
  if (delErr) {
    console.error(`❌ pots 삭제: ${delErr.message}`);
    process.exit(1);
  }
}
console.log(`  → ${ids.length}개 삭제`);
