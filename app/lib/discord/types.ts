// 디스코드 쪽 DB 모양 (실제: discordStore.ts, 시험: potBot.test.mjs의 메모리 저장소)
import type { Member, Recap } from '../pot/potService.ts';

export type Clip = { pot_id: string; channel_id: string; message_id: string; guest_hash: string; recorded_at: string };

// 채널에서 게임을 정한 팟 하나
export type ChannelPot = {
  potId: string; code: string; guildId: string; recapMessageId: string | null;
  pickedAt: string; gameId: string | null; creatorUserId: string | null; creatorGuestHash: string | null;
  members: Member[]; // 참가한 순서
  recaps: Recap[];
  clips: Clip[];
};

export type DiscordStore = {
  // 팟 메시지의 위치. 이미 있으면 그대로 둔다
  remember(row: { pot_id: string; guild_id: string; channel_id: string; message_id: string | null }): Promise<void>;
  recapTarget(potId: string): Promise<{ channelId: string; messageId: string } | null>;
  channelPots(channelId: string): Promise<ChannelPot[]>;
  findClips(channelId: string, messageId: string): Promise<Clip[]>;
  addClip(row: Clip): Promise<void>;
  removeClips(channelId: string, messageId: string, guestHash: string): Promise<void>;
};

export class TableMissing extends Error {}
