// 디스코드가 보내는 상호작용을 받는 곳 (Gateway·Message Content 권한 없이 HTTP만)
import { after, NextRequest, NextResponse } from 'next/server';
import { discordApi } from '../../../lib/discord/discordApi';
import { discordStore } from '../../../lib/discord/discordStore';
import { route, type Interaction } from '../../../lib/discord/potBot.ts';
import { verifyDiscordRequest } from '../../../lib/discord/verify.ts';
import { potDeps } from '../../../lib/pot/potHttp';
import { SITE_URL } from '../../../lib/site';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKey) return new NextResponse(null, { status: 404 });
  const raw = Buffer.from(await req.arrayBuffer());
  if (!verifyDiscordRequest(publicKey, req.headers.get('x-signature-ed25519'), req.headers.get('x-signature-timestamp'), raw)) {
    return new NextResponse(null, { status: 401 });
  }
  let interaction: Interaction;
  try { interaction = JSON.parse(raw.toString('utf8')); } catch { return new NextResponse(null, { status: 400 }); }

  const { response, task } = route(
    // 손님 해시 비밀 값은 다른 서버 해시(aiClient·IP)와 같이 서비스 키를 용도별로 나눠 쓴다
    {
      deps: potDeps, api: discordApi, store: discordStore, guildId: process.env.DISCORD_TEST_GUILD_ID,
      secret: process.env.SUPABASE_SERVICE_ROLE_KEY || '', baseUrl: process.env.DISCORD_BASE_URL || SITE_URL,
    },
    interaction,
  );
  if (task) after(task);
  return NextResponse.json(response);
}
