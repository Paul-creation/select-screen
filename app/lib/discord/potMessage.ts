// 팟 메시지 모양과 봇 문구 (순수 함수)
import { playersText } from '../players.ts';
import { getPriceInfo, PRICE_TYPE_LABEL } from '../price.ts';
import { COMMENT_MAX, recapWindow } from '../pot/potRules.ts';
import type { CatalogGame } from '../pot/potService.ts';
import { reviewLabel } from '../reviewGrade.ts';
import { SITE_URL } from '../site.ts';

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
  too_early: '아직 일러. 아침 6시부터 돼.',
  not_going: '모인 사람만 다시 고를 수 있어.',
  redo_closed: '다시 고르기는 아침 6시 전까지만 돼.',
  server_error: '뭔가 꼬였어. 잠깐 뒤에 다시 해.',
};

export type MemberLine = { userId: string | null; name: string; status: 'now' | 'later' | 'pass'; fromTime: string | null };
export type Game = { id: string; name: string; image: string | null };
export type MessageState = {
  code: string;
  members: MemberLine[];
  count: number;
  offer: Game | null;
  picked: { game: Game | null; at: string | null } | null;
  info: string; // 보여주는 게임의 정보 한 줄 (gameInfo). 없으면 ''
  askTime: boolean;
  now: number;
  baseUrl: string; // 배너 이미지 주소의 앞부분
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

// "신작 · 매우 긍정적 93% · 1-4인 · ₩22,000 (-30%)" — 등급·인원·가격은 사이트 게임 카드와 같은 함수. 값이 없는 칸은 뺀다
export function gameInfo(g: CatalogGame, kind: string | null | undefined): string {
  const review = reviewLabel({ review_summary: g.review_summary, review_percent: g.review_positive_percent || null, review_total: g.review_total, release_status: g.release_status });
  const price = getPriceInfo(g);
  const priceText = g.is_free ? '무료'
    : PRICE_TYPE_LABEL[g.price_type ?? ''] ?? (price && `${price.formattedFinal}${price.discount > 0 ? ` (-${price.discount}%)` : ''}`);
  return [kind === 'new' ? '신작' : '', review?.color ? review.text : '', playersText(g), priceText].filter(Boolean).join(' · ');
}

const embed = (game: Game, info: string) => ({
  title: game.name.slice(0, 256),
  ...(info ? { description: info } : {}),
  ...(game.image?.startsWith('https://') ? { image: { url: game.image } } : {}),
});
// 모인 인원만큼 캐릭터가 켜진 배너 (5명부터는 4번 그림)
const banner = (baseUrl: string, count: number) => ({ image: { url: `${baseUrl.replace(/\/$/, '')}/discord/seats-${Math.min(count, 4)}.png` } });
const gameLink = (game: Game) => ({ type: 2, style: 5, label: '게임 보러 가기', url: `${SITE_URL}/games/${encodeURIComponent(game.id)}?from=discord` });
const memberLine = (m: MemberLine) => `${m.userId ? mention(m.userId) : m.name} · ${m.status === 'later' ? `${m.fromTime}부터` : STATUS_TEXT[m.status]}`;

export function potMessage(s: MessageState) {
  const allowed_mentions = { parse: [] as string[] };
  if (s.picked) {
    const { game, at } = s.picked;
    const buttons = [
      ...(game ? [gameLink(game)] : []),
      ...(at && s.now < recapWindow(at).opensAt ? [button('다시 고르기', 2, customId('redo', s.code, game?.id))] : []),
    ];
    return {
      content: [`**오늘은 ${game?.name ?? '정한 게임'}!**`, ...s.members.filter((m) => m.status !== 'pass').map(memberLine)].join('\n'),
      embeds: [banner(s.baseUrl, s.count), ...(game ? [embed(game, s.info)] : [])],
      components: buttons.length ? [row(...buttons)] : [],
      allowed_mentions,
    };
  }
  const lines = s.members.map(memberLine);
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
      gameLink(s.offer),
    ));
  }
  if (s.askTime) {
    components.push(row({ type: 3, custom_id: customId('time', s.code), placeholder: '몇 시부터 돼?', options: timeOptions(s.now) }));
  }
  return {
    content: ['**오늘 할 사람?**', ...lines, '', state].join('\n'),
    embeds: [banner(s.baseUrl, s.count), ...(s.offer ? [embed(s.offer, s.info)] : [])],
    components,
    allowed_mentions,
  };
}

// ── 다음 날 "어제 했어?" ──
export const MOOD_TEXT = { great: '최고였어', good: '재밌었어', soso: '그냥 그랬어', bad: '별로였어' } as const;

export const recapButtons = (code: string) => [row(button('했지', 3, customId('did', code)), button('못 했어', 2, customId('didnt', code)))];

export const askMessage = (code: string, game: string) => ({
  content: `어제 ${game.replace(/[\\*_~|`<>[\]#@]/g, '\\$&')} 했어?`,
  components: recapButtons(code),
  allowed_mentions: { parse: [] as string[] },
});

// 본인에게만 보이는 기분·한마디
export function moodPrompt(code: string, mood: string | null, comment: string | null) {
  return {
    content: ['어땠어?', comment ? `한마디: ${comment.replace(/[\\*_~|`<>[\]#@]/g, '\\$&')}` : ''].filter(Boolean).join('\n'),
    components: [
      row(...Object.entries(MOOD_TEXT).map(([key, label]) => button(label, key === mood ? 1 : 2, customId('mood', code, key)))),
      row(button('한마디 쓰기', 2, customId('memo', code))),
    ],
    allowed_mentions: { parse: [] as string[] },
  };
}

export const commentModal = (code: string) => ({
  custom_id: customId('memosave', code),
  title: '어젯밤 한마디',
  components: [{ type: 18, label: '한마디', component: { type: 4, custom_id: 'comment', style: 1, max_length: COMMENT_MAX, required: true } }],
});
