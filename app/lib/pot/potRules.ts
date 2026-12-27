// "우리 팟" 규칙 (순수 함수 — DB·네트워크 없음)
import { createHash, randomBytes } from 'crypto';

export const MAX_MEMBERS = 8; // DB 트리거 pot_members_limit과 같은 값
export const NAME_MAX = 12;
export const COMMENT_MAX = 60;
export const CREATE_PER_IP_DAY = 10;
export const JOIN_PER_IP_DAY = 40; // PC방처럼 IP를 같이 쓰는 곳이 있어 넉넉히
export const RECAP_DAYS = 7;
export const RECAP_OPEN_HOUR = 6;
export const MOODS = ['great', 'good', 'soso', 'bad'] as const;
export const STATUSES = ['now', 'later', 'pass'] as const;
export const GUEST_COOKIE = 'pot_guest';
export const GUEST_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

export type Status = (typeof STATUSES)[number];
export type Mood = (typeof MOODS)[number];

const KST = 9 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export const newCode = () => randomBytes(12).toString('base64url'); // 16자, 96비트
export const newSeed = () => randomBytes(8).toString('hex');
export const isCode = (v: string) => /^[A-Za-z0-9_-]{16}$/.test(v);
export const newGuestToken = () => randomBytes(32).toString('base64url');
// 무작위 32바이트라 비밀 값을 섞지 않아도 되돌릴 수 없다. 형식이 다른 쿠키는 없는 것으로 본다
export const guestHash = (token: string | undefined | null) =>
  token && /^[A-Za-z0-9_-]{43}$/.test(token) ? createHash('sha256').update(`pot-guest:${token}`).digest('hex') : null;

export const todayKst = (now: number) => new Date(now + KST).toISOString().slice(0, 10);

// 하루의 경계는 한국 시각 06:00 — 00:00~05:59에 정한 팟은 전날 밤이다. 그 밤이 끝나는 06:00부터 7일
export function recapWindow(pickedAt: string): { opensAt: number; closesAt: number } {
  const day = Math.floor((Date.parse(pickedAt) + KST - RECAP_OPEN_HOUR * 60 * 60 * 1000) / DAY);
  const opensAt = (day + 1) * DAY + RECAP_OPEN_HOUR * 60 * 60 * 1000 - KST;
  return { opensAt, closesAt: opensAt + RECAP_DAYS * DAY };
}

// 모인 인원 = "지금 됨" + "나중에 됨"
export const participants = <T extends { status: string }>(members: readonly T[]) => members.filter((m) => m.status !== 'pass');

export type SeatInput = { name: string; avatarNo: number; status: Status; fromTime: string | null };

// 참가·상태 바꾸기 입력. 로그인한 사람의 name은 무시한다(users에서 읽음)
export function parseSeat(body: Record<string, unknown>, loggedIn: boolean, clean: (v: unknown) => string): SeatInput | string {
  const name = loggedIn ? '' : clean(body.name).replace(/\s+/g, ' ');
  if (!loggedIn && !name) return '이름을 써주세요.';
  if ([...name].length > NAME_MAX) return `이름은 ${NAME_MAX}자까지 쓸 수 있어요.`;
  const avatarNo = body.avatarNo ?? 1;
  if (!Number.isInteger(avatarNo) || (avatarNo as number) < 1 || (avatarNo as number) > 4) return '캐릭터를 골라주세요.';
  const status = body.status ?? 'now';
  if (!STATUSES.includes(status as Status)) return '상태를 골라주세요.';
  let fromTime: string | null = null;
  if (status === 'later') {
    if (typeof body.fromTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.fromTime)) return '몇 시부터 되는지 골라주세요.';
    fromTime = body.fromTime;
  }
  return { name, avatarNo: avatarNo as number, status: status as Status, fromTime };
}
