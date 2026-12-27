// 팟 메시지 모양과 봇 문구 (순수 함수)
export const STATUS_TEXT = { now: '지금 됨', pass: '패스' } as const;

export const ERROR_TEXT: Record<string, string> = {
  not_found: '그 팟은 이제 없어. /팟 으로 새로 만들어.',
  not_member: '먼저 "나도 됨" 눌러.',
  not_creator: '만든 사람만 지울 수 있어.',
  bad_input: '그건 안 돼. 다시 눌러봐.',
  rate_limited: '오늘은 너무 많이 눌렀어. 내일 다시 해.',
  closed: '이미 지난 팟이야. /팟 으로 새로 만들어.',
  full: '팟이 꽉 찼어. 8명까지야.',
  picked: '이미 게임 정했어.',
  stale: '추천이 바뀌었어. 다시 보고 눌러.',
  dislike_used: '"싫어"는 한 번만 쓸 수 있어.',
  passed: '패스한 사람은 게임 못 정해.',
  not_picked: '아직 게임 안 정했어.',
  too_early: '아직 일러. 내일 아침 6시부터 돼.',
  server_error: '뭔가 꼬였어. 잠깐 뒤에 다시 해.',
};

export type MemberLine = { userId: string | null; name: string; status: 'now' | 'later' | 'pass'; fromTime: string | null };
export type Game = { id: string; name: string; image: string | null };
export type MessageState = {
  code: string;
  members: MemberLine[];
  count: number;
  offer: Game | null;
  picked: { game: Game | null } | null;
  askTime: boolean;
  now: number;
};

export const customId = (action: string, code: string, gameId?: string) => ['pot', action, code, gameId].filter(Boolean).join(':');
export function parseCustomId(value: unknown) {
  const [prefix, action, code, gameId] = typeof value === 'string' ? value.split(':') : [];
  return prefix === 'pot' && action && code ? { action, code, gameId } : null;
}

export const mention = (userId: string) => `<@${userId}>`;
export const mentionedIds = (content: string) => [...content.matchAll(/<@!?(\d{5,25})>/g)].map((m) => m[1]);

const button = (label: string, style: number, id: string) => ({ type: 2, style, label, custom_id: id });
const row = (...components: unknown[]) => ({ type: 1, components });

// 지금(한국 시각) 다음 30분 칸부터 12시간
export function timeOptions(now: number) {
  const half = 30 * 60 * 1000;
  const start = Math.floor((now + 9 * 60 * 60 * 1000) / half) + 1;
  return Array.from({ length: 24 }, (_, i) => {
    const time = new Date((start + i) * half).toISOString().slice(11, 16);
    return { label: `${time}부터`, value: time };
  });
}

const embed = (game: Game) => ({ title: game.name.slice(0, 256), ...(game.image?.startsWith('https://') ? { image: { url: game.image } } : {}) });

export function potMessage(s: MessageState) {
  const allowed_mentions = { parse: [] as string[] };
  if (s.picked) {
    const game = s.picked.game;
    return { content: `**오늘은 ${game?.name ?? '정한 게임'}!**`, embeds: game ? [embed(game)] : [], components: [], allowed_mentions };
  }
  const lines = s.members.map((m) => `${m.userId ? mention(m.userId) : m.name} · ${m.status === 'later' ? `${m.fromTime}부터` : STATUS_TEXT[m.status]}`);
  const state = s.count === 0 ? '아직 아무도 없어. 되면 눌러.'
    : s.count === 1 ? '아직 한 명이야. 한 명 더 오면 게임 골라줄게.'
    : s.offer ? `${s.count}명이면 이거 어때?`
    : `${s.count}명한테 맞는 게임이 더 없어.`;
  const components: unknown[] = [row(
    button('나도 됨', 3, customId('now', s.code)),
    button('나중에 됨', 1, customId('later', s.code)),
    button('패스', 2, customId('pass', s.code)),
    button('나가기', 2, customId('leave', s.code)),
  )];
  if (s.offer) {
    components.push(row(
      button('이걸로 시작', 3, customId('start', s.code, s.offer.id)),
      button('해봤어', 2, customId('played', s.code, s.offer.id)),
      button('싫어', 4, customId('dislike', s.code, s.offer.id)),
    ));
  }
  if (s.askTime) {
    components.push(row({ type: 3, custom_id: customId('time', s.code), placeholder: '몇 시부터 돼?', options: timeOptions(s.now) }));
  }
  return {
    content: ['**오늘 할 사람?**', ...lines, '', state].join('\n'),
    embeds: s.offer ? [embed(s.offer)] : [],
    components,
    allowed_mentions,
  };
}
