// 디스코드 상호작용 → "우리 팟". 팟 규칙·추천은 potService를 그대로 쓴다
// 디스코드 사용자 번호는 저장하지도 기록하지도 않는다 — DB에는 HMAC한 손님 해시만 들어간다
import { createHmac } from 'crypto';
import { NAME_MAX } from '../pot/potRules.ts';
import { createPot, leave, pick, PotError, react, repick, saveSeat, viewPot, type Identity, type PotDeps } from '../pot/potService.ts';
import { clipReport } from './clip.ts';
import { ERROR_TEXT, gameInfo, mention, mentionedIds, parseCustomId, potMessage } from './potMessage.ts';

export const COMMAND_POT = '팟';
export const COMMAND_CLIP = '우리 팟에 담기';
const NOT_READY = '아직 준비 중이야';
const EPHEMERAL = 64;

type DiscordUser = { id: string; username?: string; global_name?: string | null };
type Message = { content?: string; components?: { components?: { custom_id?: string }[] }[] };
export type Interaction = {
  type: number;
  application_id: string;
  token: string;
  guild_id?: string;
  member?: { nick?: string | null; user?: DiscordUser };
  data?: {
    name?: string;
    custom_id?: string;
    values?: string[];
    target_id?: string;
    resolved?: { messages?: Record<string, { attachments?: Record<string, unknown>[] }> };
  };
  message?: Message;
};

// 상호작용 토큰으로 쓰는 디스코드 API (봇 토큰은 필요 없다)
export type DiscordApi = {
  getOriginal(i: Interaction): Promise<Message | null>;
  editOriginal(i: Interaction, body: unknown): Promise<void>;
  deleteOriginal(i: Interaction): Promise<void>;
  followup(i: Interaction, body: unknown): Promise<void>;
};

export type BotContext = { deps: PotDeps; api: DiscordApi; guildId: string | undefined; secret: string };

// 웹 손님 해시(sha256 16진수 64자)와 겹치지 않게 'd:'를 붙인다
export function discordGuestHash(userId: string, secret: string): string {
  if (!secret) throw new Error('discord hash secret missing');
  return `d:${createHmac('sha256', `discord-guest:${secret}`).update(userId).digest('hex')}`;
}

// 표시 이름 → 팟 이름. 멘션·꾸밈 기호는 빼고 12자, 이름 검사에 걸리면 "플레이어"
export function playerName(deps: Pick<PotDeps, 'clean' | 'checkName'>, raw: string): string {
  const name = [...deps.clean(raw).replace(/[<>@#*_`~|\\[\]]/g, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
  return name && !deps.checkName(name) ? name : '플레이어';
}

const ephemeral = (content: string) => ({ type: 4, data: { content, flags: EPHEMERAL, allowed_mentions: { parse: [] } } });

// 3초 안에 돌려줄 응답과, 응답 뒤(after)에 할 일
export function route(ctx: BotContext, i: Interaction): { response: unknown; task?: () => Promise<void> } {
  if (i.type === 1) return { response: { type: 1 } };
  if (!ctx.guildId || i.guild_id !== ctx.guildId || !i.member?.user?.id) return { response: ephemeral(NOT_READY) };

  if (i.type === 2 && i.data?.name === COMMAND_CLIP) {
    const target = i.data.resolved?.messages?.[i.data.target_id ?? ''];
    return { response: ephemeral(clipReport(target?.attachments ?? [])) };
  }
  if (i.type === 2 && i.data?.name === COMMAND_POT) return { response: { type: 5 }, task: () => open(ctx, i) };
  const id = i.type === 3 ? parseCustomId(i.data?.custom_id) : null;
  if (id) return { response: { type: 6 }, task: () => inOrder(id.code, () => press(ctx, i, id)) };
  return { response: ephemeral(NOT_READY) };
}

// 같은 팟의 버튼은 차례로 처리한다 — 동시에 고치면 앞 사람의 멘션이 지워진다 (한 서버 안에서만 보장)
const queues = new Map<string, Promise<void>>();
function inOrder(key: string, run: () => Promise<void>) {
  const next = (queues.get(key) ?? Promise.resolve()).then(run, run);
  queues.set(key, next);
  return next.finally(() => { if (queues.get(key) === next) queues.delete(key); });
}

function who(ctx: BotContext, i: Interaction) {
  const user = i.member!.user!;
  const hash = discordGuestHash(user.id, ctx.secret);
  const me: Identity = { userId: null, guestHash: hash };
  const name = playerName(ctx.deps, i.member!.nick || user.global_name || user.username || '');
  return { userId: user.id, me, hash, name };
}

// 팟 상태 → 메시지. 사용자 번호는 메시지의 멘션(과 누른 사람)에서만 얻어 해시로 자리를 찾는다
async function render(ctx: BotContext, me: Identity, code: string, knownIds: string[], askTime: boolean) {
  const view = await viewPot(ctx.deps, me, code);
  const pot = await ctx.deps.store.findPot(code);
  const rows = pot ? await ctx.deps.store.members(pot.id) : [];
  const idByHash = new Map(knownIds.map((id) => [discordGuestHash(id, ctx.secret), id]));
  const idByMember = new Map(rows.map((m) => [m.id, idByHash.get(m.guest_hash ?? '') ?? null]));
  const members = view.members.map((m) => ({ userId: idByMember.get(m.id) ?? null, name: m.name ?? '플레이어', status: m.status, fromTime: m.fromTime }));
  const gameId = view.offer?.id ?? view.picked?.game?.id;
  const [game] = gameId ? await ctx.deps.games([gameId]) : [];
  // 정한 뒤에는 offer가 없어서 신작 여부를 저장된 추천에서 찾는다
  const kind = view.offer?.kind ?? (pot && game ? (await ctx.deps.store.offers(pot.id)).find((o) => o.game_id === game.id)?.kind : null);
  const info = game ? gameInfo(game, kind) : '';
  const message = potMessage({ code, members, count: view.count, offer: view.offer, picked: view.picked, info, askTime, now: ctx.deps.now() });
  return { view, members, message };
}

async function open(ctx: BotContext, i: Interaction) {
  try {
    const { userId, me, hash, name } = who(ctx, i);
    const code = await createPot(ctx.deps, me, hash, { name, status: 'now' });
    await ctx.api.editOriginal(i, (await render(ctx, me, code, [userId], false)).message);
  } catch (e) {
    // 미뤄 둔 공개 응답을 지워야 다음 메시지를 본인에게만 보일 수 있다
    await ctx.api.deleteOriginal(i).catch(logError);
    await tell(ctx, i, e);
  }
}

async function press(ctx: BotContext, i: Interaction, { action, code, gameId }: { action: string; code: string; gameId?: string }) {
  try {
    const { userId, me, hash, name } = who(ctx, i);
    const latest = await ctx.api.getOriginal(i).catch(() => null);
    const source = latest ?? i.message;
    const knownIds = [...mentionedIds(`${i.message?.content ?? ''} ${latest?.content ?? ''}`), userId];
    const hadTime = !!source?.components?.some((r) => r.components?.some((c) => parseCustomId(c.custom_id)?.action === 'time'));
    let askTime = hadTime;

    try {
      if (action === 'now' || action === 'pass') await saveSeat(ctx.deps, me, hash, code, { name, status: action });
      else if (action === 'time') {
        await saveSeat(ctx.deps, me, hash, code, { name, status: 'later', fromTime: i.data?.values?.[0] });
        askTime = false;
      } else if (action === 'later') askTime = true;
      else if (action === 'leave') await leave(ctx.deps, me, code);
      else if (action === 'played' || action === 'dislike') await react(ctx.deps, me, code, { kind: action, gameId });
      else if (action === 'start') await pick(ctx.deps, me, code, { gameId });
      else if (action === 'redo') await repick(ctx.deps, me, code, { gameId });
      else throw new PotError('bad_input', '');
    } catch (e) {
      // 화면이 낡아서 난 오류면 메시지도 새로 그린다
      if (e instanceof PotError && (e.code === 'stale' || e.code === 'picked' || e.code === 'redo_closed')) {
        await ctx.api.editOriginal(i, (await render(ctx, me, code, knownIds, false)).message);
      }
      throw e;
    }

    const { view, members, message } = await render(ctx, me, code, knownIds, askTime);
    await ctx.api.editOriginal(i, message);
    if (action === 'start') await call(ctx, i, view.picked?.game?.name, members);
  } catch (e) {
    await tell(ctx, i, e);
  }
}

// 메시지를 고치는 것으로는 알림이 가지 않아서, 게임을 정했을 때만 한 번 새 메시지로 부른다
async function call(ctx: BotContext, i: Interaction, game: string | undefined, members: { userId: string | null; status: string }[]) {
  const users = members.flatMap((m) => (m.userId && m.status !== 'pass' ? [m.userId] : []));
  if (!users.length) return;
  await ctx.api.followup(i, { content: `${users.map(mention).join(' ')} 오늘은 ${game ?? '정한 게임'}! 모여`, allowed_mentions: { parse: [], users } });
}

// 오류 내용만 남긴다 (요청 본문·사용자 번호·토큰은 적지 않는다)
const logError = (e: unknown) => console.error('[discord]', e instanceof Error ? e.message : 'unknown error');

async function tell(ctx: BotContext, i: Interaction, e: unknown) {
  const known = e instanceof PotError ? ERROR_TEXT[e.code] : undefined;
  if (!known) logError(e);
  await ctx.api.followup(i, ephemeral(known ?? ERROR_TEXT.server_error).data).catch(logError);
}
