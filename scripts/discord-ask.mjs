// scripts/discord-ask.mjs
// 어제 게임을 정한 "우리 팟"의 채널에 "어제 {게임} 했어?"를 한 번 보낸다 (시험 서버에만, 멘션 알림 없음)
// 실행: node --env-file=.env.local scripts/discord-ask.mjs                    → 미리보기 (보내지 않고 DB도 안 고침)
//       node --env-file=.env.local scripts/discord-ask.mjs --apply            → 보내기
//       ... --pot=<코드>                                                       → 그 팟만
//       ... --pot=<코드> --channel=<채널 ID>                                    → 채널을 적기 전에 만든 팟
// --apply에 DISCORD_BOT_TOKEN·DISCORD_TEST_GUILD_ID가 없으면 조용히 끝난다
import { createClient } from '@supabase/supabase-js';
import { runAsk } from './lib/discord-ask.mjs';

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const APPLY = process.argv.includes('--apply');
const code = arg('pot');
const channelId = arg('channel');
const { DISCORD_BOT_TOKEN: token, DISCORD_TEST_GUILD_ID: guildId } = process.env;
if (APPLY && (!token || !guildId)) {
  console.log('디스코드 토큰이나 시험 서버 번호가 없어 보내지 않아요.');
  process.exit(0);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const must = ({ data, error }) => {
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data;
};

const store = {
  async pots({ code: only, now }) {
    let q = db.from('pots').select('id, code, status, picked_game_id, picked_at, pot_discord(guild_id, channel_id, asked_at)').eq('status', 'picked');
    q = only ? q.eq('code', only) : q.gte('picked_at', new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString()).order('picked_at');
    return must(await q).map(({ pot_discord: d, ...pot }) => ({ ...pot, discord: (Array.isArray(d) ? d[0] : d) ?? null }));
  },
  async remember(row) {
    must(await db.from('pot_discord').upsert(row, { onConflict: 'pot_id', ignoreDuplicates: true }));
  },
  async claim(potId, at) {
    return must(await db.from('pot_discord').update({ asked_at: at }).eq('pot_id', potId).is('asked_at', null).select('pot_id')).length > 0;
  },
  async release(potId, at) {
    must(await db.from('pot_discord').update({ asked_at: null }).eq('pot_id', potId).eq('asked_at', at));
  },
  async sent(potId, messageId) {
    must(await db.from('pot_discord').update({ recap_message_id: messageId }).eq('pot_id', potId));
  },
  async gameName(id) {
    const game = must(await db.from('games').select('name, display_name').eq('id', id).eq('hidden', false).maybeSingle());
    return game?.display_name || game?.name || '정한 게임';
  },
};

// 오류에는 상태 코드만 남긴다
async function discordRequest(path, method, body) {
  if (!token) throw new Error('DISCORD_BOT_TOKEN이 필요해요');
  const res = await fetch(`https://discord.com/api/v10${path}`, {
    method,
    headers: { authorization: `Bot ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`discord ${method} ${res.status}`);
  return res.json();
}
const discord = {
  channelGuild: async (id) => (await discordRequest(`/channels/${encodeURIComponent(id)}`, 'GET')).guild_id,
  send: (id, body) => discordRequest(`/channels/${encodeURIComponent(id)}/messages`, 'POST', body),
};

try {
  const { failed } = await runAsk({
    db: store, discord, now: Date.now(), guildId, apply: APPLY, code, channelId,
    showCodes: !process.env.GITHUB_ACTIONS,
  });
  if (failed) process.exitCode = 1;
} catch (e) {
  // 표를 만들기 전에는 조용히 끝낸다
  if (e.code === '42P01' || e.code === 'PGRST205' || e.code === 'PGRST200') console.log('pot_discord 표가 아직 없어요 (supabase/migrations/20261227120000_pots_discord.sql).');
  else {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  }
}
