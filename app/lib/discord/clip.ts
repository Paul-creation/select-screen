// "우리 팟에 담기" 시험 — 저장하지 않는다. 칸이 있는지 없는지만 알려 주고 값은 읽어 내보내지 않는다
const IS_CLIP = 1 << 0; // 첨부 flags
type Attachment = { flags?: number; clip_created_at?: unknown; clip_participants?: unknown; application?: unknown };

export function clipReport(attachments: Attachment[]): string {
  const mark = (yes: boolean) => (yes ? '있음' : '없음');
  const any = (test: (a: Attachment) => boolean) => mark(attachments.some(test));
  return [
    `첨부: ${mark(attachments.length > 0)}`,
    `IS_CLIP 표시: ${any((a) => ((a.flags ?? 0) & IS_CLIP) !== 0)}`,
    `clip_created_at: ${any((a) => a.clip_created_at != null)}`,
    `clip_participants: ${any((a) => a.clip_participants != null)}`,
    `application: ${any((a) => a.application != null)}`,
  ].join('\n');
}
