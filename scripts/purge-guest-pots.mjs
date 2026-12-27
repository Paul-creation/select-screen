// scripts/purge-guest-pots.mjs
// 마지막 활동 1년이 지난 "손님만 있는 팟"을 지운다 (자리·반응·추천·기록은 cascade). 개인정보처리방침 보유 기간, run-steps daily에서 --apply로 실행
// - 로그인한 사람이 한 명이라도 있는 팟(만든 사람 포함)은 남긴다
// - pots.last_active_at 칸이 필요 (supabase/migrations/20261227100000_pots_last_active.sql)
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

const { data, error } = await readAll(() => db.from('pots').select('id, creator_user_id, last_active_at, pot_members(user_id)').lt('last_active_at', cutoff));
if (error) {
  console.error(`❌ pots 조회: ${error.message}`);
  process.exit(1);
}
const ids = data.filter((p) => isPurgeTarget(p, cutoff)).map((p) => p.id);
console.log(`기준: ${cutoff} 이전이 마지막 활동인 손님만 있는 팟 ${ids.length}개 (1년 넘게 조용한 팟 ${data.length}개 중)${APPLY ? '' : ' · 미리보기(삭제 안 함)'}`);
if (!APPLY || !ids.length) process.exit(0);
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
