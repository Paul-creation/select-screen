// "어제 {게임} 했어?" 보낼 곳 고르기와 보내기 (DB·디스코드는 인자로 받는다 — discord-ask.mjs와 시험이 같이 쓴다)
import { askMessage } from '../../app/lib/discord/potMessage.ts';
import { recapWindow } from '../../app/lib/pot/potRules.ts';

const DAY = 24 * 60 * 60 * 1000;

// 게임을 정했고, 열렸고, 아직 안 물어본 팟. 정기 실행은 "어제"가 맞는 것만(열린 지 하루 안), --pot은 기록을 받는 7일 안
export function isAskable(pot, now, one = false) {
  if (pot.status !== 'picked' || !pot.picked_at || !pot.picked_game_id || pot.discord?.asked_at) return false;
  const { opensAt, closesAt } = recapWindow(pot.picked_at);
  return now >= opensAt && now < (one ? closesAt : opensAt + DAY);
}

// db: pots({code}) · remember(row) · claim(potId, at) · release(potId, at) · sent(potId, messageId) · gameName(id)
// discord: channelGuild(channelId) · send(channelId, body) → { id }
// showCodes가 거짓이면 팟 코드를 찍지 않는다 (Actions 로그는 누구나 볼 수 있고, 코드는 팟 링크다)
export async function runAsk({ db, discord, now, guildId, apply = false, code, channelId, showCodes = true, log = console.log }) {
  let sent = 0;
  let failed = 0;
  let targets = 0;
  for (const pot of await db.pots({ code, now })) {
    if (!isAskable(pot, now, !!code)) continue;
    let row = pot.discord;
    // 채널을 적기 전에 만든 팟은 --pot과 --channel로만 보낸다
    if (!row && code && channelId) row = { guild_id: await discord.channelGuild(channelId), channel_id: channelId, asked_at: null, isNew: true };
    const label = showCodes ? `${pot.code} ` : '';
    const game = await db.gameName(pot.picked_game_id);
    if (!row) {
      if (code || !apply) log(`${label}${game}: 채널 정보가 없어요. --pot=<코드> --channel=<채널 ID>로 보내세요.`);
      continue;
    }
    if (row.guild_id !== guildId) {
      log(`${label}${game}: 시험 서버가 아니라서 건너뜀`);
      continue;
    }
    targets++;
    if (!apply) {
      log(`[미리보기] ${label}→ "${askMessage(pot.code, game).content}"`);
      continue;
    }
    if (row.isNew) await db.remember({ pot_id: pot.id, guild_id: row.guild_id, channel_id: row.channel_id, message_id: null });
    // 먼저 잡는다 — 동시에 돌아도 두 번 가지 않는다
    const at = new Date(now).toISOString();
    if (!(await db.claim(pot.id, at))) continue;
    let message;
    try {
      message = await discord.send(row.channel_id, askMessage(pot.code, game));
    } catch (e) {
      await db.release(pot.id, at);
      failed++;
      log(`❌ ${label}${game}: ${e instanceof Error ? e.message : '보내지 못함'}`);
      continue;
    }
    await db.sent(pot.id, message.id);
    sent++;
    log(`보냄: ${label}${game}`);
  }
  if (!targets) log('보낼 팟이 없어요.');
  else if (!apply) log('보내지 않았어요. 보내려면 --apply');
  return { targets, sent, failed };
}
