// "어젯밤 기록" 메시지 (순수 함수). 기록으로 확인되는 것만 쓴다
import { RECAP_OPEN_HOUR } from '../pot/potRules.ts';
import { recapButtons } from './potMessage.ts';
import type { ChannelPot } from './types.ts';

const KST = 9 * 60 * 60 * 1000;
const CLIPS_SHOWN = 10;
const ORDINAL = ['', '첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
const ordinal = (n: number) => (ORDINAL[n] ? `${ORDINAL[n]} 번째` : `${n}번째`);
const escape = (text: string) => text.replace(/[\\*_~|`<>[\]#@]/g, '\\$&');
// 새벽 6시 전은 전날 밤
const nightMonth = (iso: string) => new Date(Date.parse(iso) + KST - RECAP_OPEN_HOUR * 60 * 60 * 1000).toISOString().slice(0, 7);
const crew = (p: ChannelPot) => p.members.filter((m) => m.status !== 'pass');
const played = (p: ChannelPot) => p.recaps.some((r) => r.played);

// 우리 기록 한 줄. 이 채널에서 이 팟까지의 기록만 센다
export function ourRecord(history: readonly ChannelPot[], current: ChannelPot): string | null {
  const earlier = history.filter((p) => p.potId !== current.potId && Date.parse(p.pickedAt) < Date.parse(current.pickedAt));
  const n = crew(current).length;
  // "처음으로"는 답이 없는 팟까지 봐도 이만큼 모인 적이 없을 때만
  if (n >= 3 && earlier.some(played) && earlier.every((p) => crew(p).length < n)) return `처음으로 ${COUNT[n] ?? n} 명`;
  const done = earlier.filter(played);
  const sameGame = current.gameId ? done.filter((p) => p.gameId === current.gameId).length + 1 : 0;
  if (sameGame >= 2) return `이 게임만 ${ordinal(sameGame)}`;
  const thisMonth = done.filter((p) => nightMonth(p.pickedAt) === nightMonth(current.pickedAt)).length + 1;
  return thisMonth >= 2 ? `이번 달 ${ordinal(thisMonth)}` : null;
}

export type RecapInput = {
  history: readonly ChannelPot[];
  current: ChannelPot;
  game: string | null;
  names: Map<string, string>; // 자리 id → 이름
};

// 아직 답이 없으면 null (물어본 메시지를 그대로 둔다)
export function recapMessage({ history, current, game, names }: RecapInput) {
  if (!current.recaps.length) return null;
  const base = { embeds: [], components: recapButtons(current.code), allowed_mentions: { parse: [] as string[] } };
  if (!played(current)) return { ...base, content: '다음엔 하자\n같이 할 사람은 `/팟`으로 모아.' };

  const nameOf = (memberId: string) => escape(names.get(memberId) ?? '플레이어');
  const nth = history.filter((p) => played(p) && Date.parse(p.pickedAt) <= Date.parse(current.pickedAt)).length;
  const going = crew(current);
  const creator = going.find((m) => (current.creatorUserId ? m.user_id === current.creatorUserId : !!current.creatorGuestHash && m.guest_hash === current.creatorGuestHash));
  const latest = going.at(-1); // members는 참가한 순서
  const record = ourRecord(history, current);
  const comments = current.recaps.filter((r) => r.played && r.comment).map((r) => `“${escape(r.comment!)}” — ${nameOf(r.member_id)}`);

  const clips = [...current.clips].sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
  const clipLines = clips.slice(0, CLIPS_SHOWN).map((c) => {
    const owner = current.members.find((m) => m.guest_hash === c.guest_hash);
    const time = new Date(Date.parse(c.recorded_at) + KST).toISOString().slice(11, 16);
    return `${time} ${owner ? nameOf(owner.id) : '플레이어'} https://discord.com/channels/${current.guildId}/${c.channel_id}/${c.message_id}`;
  });
  if (clips.length > CLIPS_SHOWN) clipLines.push(`외 ${clips.length - CLIPS_SHOWN}개`);

  const lines = [
    `**${nth}번째 밤**`,
    `게임: ${escape(game ?? '정한 게임')}`,
    `모인 사람: ${going.map((m) => nameOf(m.id)).join(', ')}`,
    creator && `부른 사람: ${nameOf(creator.id)}`,
    going.length >= 3 && latest && latest !== creator && `제일 늦게 온 사람: ${nameOf(latest.id)}`,
    record,
    ...(comments.length ? ['', ...comments] : []),
    ...(clipLines.length ? ['', '담긴 클립', ...clipLines] : []),
  ].filter((l): l is string => typeof l === 'string');
  return { ...base, content: lines.join('\n').slice(0, 2000) };
}
