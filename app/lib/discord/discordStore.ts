// pot_discord·pot_clips (service role). 서버 전용
import 'server-only';
import { db } from '../community';
import type { Member, Recap } from '../pot/potService.ts';
import { TableMissing, type Clip, type DiscordStore } from './types.ts';

type DbError = { message: string; code?: string } | null;
function must<T>({ data, error }: { data: T; error: DbError }): T {
  if (!error) return data;
  if (error.code === '42P01' || error.code === 'PGRST205') throw new TableMissing('discord tables missing');
  throw new Error(`pot db: ${error.message}`);
}

const CLIP = 'pot_id, channel_id, message_id, guest_hash, recorded_at';
const CHANNEL_POT = `pot_id, guild_id, recap_message_id,
  pots!inner(code, status, picked_game_id, picked_at, creator_user_id, creator_guest_hash,
    pot_members(id, pot_id, user_id, guest_hash, name, avatar_no, status, from_time, created_at),
    pot_recaps(member_id, played, mood, comment), pot_clips(${CLIP}))`;

type Row = {
  pot_id: string; guild_id: string; recap_message_id: string | null;
  pots: {
    code: string; status: string; picked_game_id: string | null; picked_at: string | null;
    creator_user_id: string | null; creator_guest_hash: string | null;
    pot_members: (Member & { created_at: string })[]; pot_recaps: Recap[]; pot_clips: Clip[];
  };
};

export const discordStore: DiscordStore = {
  async remember(row) {
    must(await db.from('pot_discord').upsert(row, { onConflict: 'pot_id', ignoreDuplicates: true }));
  },
  async recapTarget(potId) {
    const row = must(await db.from('pot_discord').select('channel_id, recap_message_id').eq('pot_id', potId).maybeSingle());
    return row?.recap_message_id ? { channelId: row.channel_id as string, messageId: row.recap_message_id as string } : null;
  },
  async channelPots(channelId) {
    const rows = must(await db.from('pot_discord').select(CHANNEL_POT).eq('channel_id', channelId).eq('pots.status', 'picked')) as unknown as Row[];
    return rows.flatMap(({ pot_id, guild_id, recap_message_id, pots: p }) => (p.picked_at ? [{
      potId: pot_id, code: p.code, guildId: guild_id, recapMessageId: recap_message_id,
      pickedAt: p.picked_at, gameId: p.picked_game_id, creatorUserId: p.creator_user_id, creatorGuestHash: p.creator_guest_hash,
      members: [...p.pot_members].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)),
      recaps: p.pot_recaps, clips: p.pot_clips,
    }] : []));
  },
  async findClips(channelId, messageId) {
    return must(await db.from('pot_clips').select(CLIP).eq('channel_id', channelId).eq('message_id', messageId)) as unknown as Clip[];
  },
  async addClip(row) {
    must(await db.from('pot_clips').upsert(row, { onConflict: 'pot_id,message_id', ignoreDuplicates: true }));
  },
  async removeClips(channelId, messageId, guestHash) {
    must(await db.from('pot_clips').delete().eq('channel_id', channelId).eq('message_id', messageId).eq('guest_hash', guestHash));
  },
};
