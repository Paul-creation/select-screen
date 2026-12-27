// "우리 팟에 담기" 판단 (순수 함수). 영상 파일·주소·같이 있던 사람 목록은 읽어 저장하지 않는다
const IS_CLIP = 1 << 0; // 첨부 flags

type Attachment = { flags?: number; content_type?: string; clip_created_at?: unknown };
export type ClipMessage = { author?: { id?: string }; timestamp?: string; attachments?: Attachment[] };

export const CLIP_TEXT = {
  added: '팟에 담았어. 다시 누르면 빠져.',
  removed: '팟에서 뺐어.',
  noMessage: '디스코드가 메시지 정보를 안 보내줘서 못 담았어.',
  noAuthor: '디스코드가 올린 사람 정보를 안 보내줘서 못 담았어.',
  notMine: '영상을 올린 사람만 담을 수 있어.',
  noAttachment: '디스코드가 첨부 정보를 안 보내줘서 못 담았어. 영상을 직접 올린 메시지에서 눌러줘.',
  noType: '디스코드가 첨부 종류를 안 보내줘서 영상인지 알 수 없어. 그래서 안 담았어.',
  notVideo: '영상이나 클립이 있는 메시지만 담을 수 있어.',
  noTime: '디스코드가 찍은 시각도 메시지 시각도 안 보내줘서 못 담았어.',
  noPot: '붙일 팟이 없어.',
  notMember: '그 팟에 있던 사람만 담을 수 있어.',
} as const;

const isVideo = (a: Attachment) => ((a.flags ?? 0) & IS_CLIP) !== 0 || !!a.content_type?.startsWith('video/');

// 담을 수 있으면 찍은 시각(없으면 메시지 시각), 아니면 이유
export function clipTime(message: ClipMessage): { at: number } | { reason: string } {
  const attachments = message.attachments ?? [];
  if (!attachments.length) return { reason: CLIP_TEXT.noAttachment };
  const videos = attachments.filter(isVideo);
  if (!videos.length) {
    return { reason: attachments.every((a) => !a.content_type && a.flags == null) ? CLIP_TEXT.noType : CLIP_TEXT.notVideo };
  }
  const times = [...videos.map((a) => a.clip_created_at), message.timestamp];
  const at = times.map((t) => (typeof t === 'string' ? Date.parse(t) : NaN)).find((t) => !Number.isNaN(t));
  return at === undefined ? { reason: CLIP_TEXT.noTime } : { at };
}

const HOUR = 60 * 60 * 1000;
// 붙일 팟: 정한 뒤 12시간 안에 찍은 팟. 없으면 지금부터 36시간 안에 정한 마지막 팟
export function matchPot<T extends { pickedAt: string }>(pots: readonly T[], at: number, now: number): T | null {
  const latestFirst = [...pots].sort((a, b) => Date.parse(b.pickedAt) - Date.parse(a.pickedAt));
  return latestFirst.find((p) => at >= Date.parse(p.pickedAt) && at - Date.parse(p.pickedAt) <= 12 * HOUR)
    ?? latestFirst.find((p) => now - Date.parse(p.pickedAt) <= 36 * HOUR)
    ?? null;
}
