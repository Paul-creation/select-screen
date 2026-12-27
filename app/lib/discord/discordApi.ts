// 디스코드 API. 주소에 상호작용 토큰이 들어 있어 오류에는 상태 코드만 남긴다. 서버 전용
import 'server-only';
import type { DiscordApi, Interaction } from './potBot.ts';

const base = (i: Interaction) => `https://discord.com/api/v10/webhooks/${encodeURIComponent(i.application_id)}/${encodeURIComponent(i.token)}`;

async function request(url: string, method: string, body?: unknown, auth?: string) {
  const res = await fetch(url, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(auth ? { authorization: auth } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`discord ${method} ${res.status}`);
  return res;
}

export const discordApi: DiscordApi = {
  getOriginal: async (i) => (await request(`${base(i)}/messages/@original`, 'GET')).json(),
  editOriginal: async (i, body) => (await request(`${base(i)}/messages/@original`, 'PATCH', body)).json(),
  // 상호작용 토큰이 없는 메시지(어젯밤 기록)는 봇 토큰으로 고친다
  editMessage: async (channelId, messageId, body) => {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) return;
    await request(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`, 'PATCH', body, `Bot ${token}`);
  },
  deleteOriginal: async (i) => { await request(`${base(i)}/messages/@original`, 'DELETE'); },
  followup: async (i, body) => { await request(base(i), 'POST', body); },
};
