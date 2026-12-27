// "우리 팟" 동작 — DB는 PotStore로 받는다 (실제: potStore.ts, 시험: potService.test.mjs의 메모리 저장소)
// 누구인지는 항상 Identity(서버가 쿠키에서 만든 값)로만 정한다. 요청 본문의 회원·자리 번호는 읽지 않는다
import { potPick, type PotGame, type PotKind } from './potPick.ts';
import {
  CREATE_PER_IP_DAY, JOIN_PER_IP_DAY, MOODS, COMMENT_MAX, isCode, newCode, newSeed, parseSeat, participants, recapWindow, todayKst,
  type Mood, type SeatInput, type Status,
} from './potRules.ts';

export type Identity = { userId: string | null; guestHash: string | null };
type Who = { user_id: string | null; guest_hash: string | null };

export type Pot = {
  id: string; code: string; creator_user_id: string | null; creator_guest_hash: string | null;
  status: 'open' | 'picked'; picked_game_id: string | null; picked_at: string | null; seed: string; created_at: string;
};
export type Member = Who & { id: string; pot_id: string; name: string | null; avatar_no: number; status: Status; from_time: string | null };
export type Reaction = Who & { game_id: string; kind: 'played' | 'dislike' | 'redo' }; // redo는 "다시 고르기"로 무른 게임
export type Offer = { n: number; game_id: string; kind: PotKind };
export type Recap = { member_id: string; played: boolean; mood: Mood | null; comment: string | null };
export type CatalogGame = PotGame & {
  name: string; display_name?: string | null; card_image_url?: string | null; cover_image_url?: string | null;
  // 아래는 games()만 채운다 (게임 정보 한 줄용). 추천 후보(catalog)에는 없다
  review_summary?: string | null; is_free?: boolean | null; price_type?: string | null;
  price_history?: { price: number; discount_percent: number | null; checked_at: string; original_price: number | null; sale_ends_at: string | null }[] | null;
};
export type SeatRow = { name: string | null; avatar_no: number; status: Status; from_time: string | null };

export type PotStore = {
  createPot(row: { code: string; seed: string; creator_user_id: string | null; creator_guest_hash: string | null }): Promise<Pot>;
  findPot(code: string): Promise<Pot | null>;
  deletePot(potId: string): Promise<void>;
  members(potId: string): Promise<Member[]>;
  addMember(potId: string, who: Who, seat: SeatRow): Promise<'ok' | 'full' | 'exists'>;
  updateMember(memberId: string, seat: SeatRow): Promise<void>;
  removeMember(memberId: string): Promise<void>;
  removeClips(potId: string, guestHash: string): Promise<void>; // 그 사람이 이 팟에 담은 클립
  reactions(potId: string): Promise<Reaction[]>;
  addReaction(potId: string, row: Reaction): Promise<'ok' | 'duplicate' | 'dislike_used'>;
  offers(potId: string): Promise<Offer[]>;
  // prev가 null이면 빈 칸에만 넣고, 아니면 그 게임일 때만 바꾼다 (동시 요청은 먼저 온 쪽이 이긴다)
  putOffer(potId: string, offer: Offer, prev: string | null): Promise<void>;
  pickGame(potId: string, gameId: string, at: string): Promise<boolean>; // status가 open일 때만
  reopenPot(potId: string): Promise<boolean>; // status가 picked일 때만
  recaps(potId: string): Promise<Recap[]>;
  putRecap(potId: string, recap: Recap): Promise<void>;
  claimGuest(userId: string, guestHash: string): Promise<boolean>;
  rateHit(ipHash: string, kind: 'create' | 'join', limit: number): Promise<boolean>;
};

export type PotDeps = {
  store: PotStore;
  catalog(): Promise<CatalogGame[]>;
  games(ids: string[]): Promise<CatalogGame[]>; // 숨긴 게임은 빠진다
  users(ids: string[]): Promise<Map<string, { name: string | null; avatarUrl: string | null }>>;
  owned(userId: string): Promise<Set<number> | null>; // 공개 목록만, 아니면 null
  checkName(name: string): string | null; // 문제 있으면 안내 문구
  checkComment(text: string): string | null;
  clean(v: unknown): string;
  now(): number;
};

export class PotError extends Error {
  status: number;
  code: string;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const notFound = () => new PotError('not_found', '팟을 찾을 수 없어요.', 404);
const notMember = () => new PotError('not_member', '먼저 참가해 주세요.', 403);

const sameWho = (row: Who, me: Identity) =>
  me.userId ? row.user_id === me.userId : !!me.guestHash && row.guest_hash === me.guestHash;
const whoOf = (me: Identity): Who => ({ user_id: me.userId, guest_hash: me.userId ? null : me.guestHash });
const isCreator = (pot: Pot, me: Identity) =>
  me.userId ? pot.creator_user_id === me.userId : !!me.guestHash && pot.creator_guest_hash === me.guestHash;

// 로그인한 요청에 손님 쿠키도 있으면 손님 때의 자리를 이어받는다. 끝났으면 true(쿠키를 지워도 됨)
export async function claimSeats(deps: PotDeps, me: Identity): Promise<boolean> {
  if (!me.userId || !me.guestHash) return false;
  return deps.store.claimGuest(me.userId, me.guestHash);
}

async function load(deps: PotDeps, code: string) {
  const pot = isCode(code) ? await deps.store.findPot(code) : null;
  if (!pot) throw notFound();
  return pot;
}

const seatRow = (me: Identity, s: SeatInput): SeatRow => ({ name: me.userId ? null : s.name, avatar_no: s.avatarNo, status: s.status, from_time: s.fromTime });

function seatInput(deps: PotDeps, me: Identity, body: Record<string, unknown>) {
  const seat = parseSeat(body, !!me.userId, deps.clean);
  if (typeof seat === 'string') throw new PotError('bad_input', seat);
  const problem = seat.name ? deps.checkName(seat.name) : null;
  if (problem) throw new PotError('bad_input', problem);
  return seat;
}

async function limit(deps: PotDeps, ipHash: string, kind: 'create' | 'join') {
  if (await deps.store.rateHit(ipHash, kind, kind === 'create' ? CREATE_PER_IP_DAY : JOIN_PER_IP_DAY)) return;
  throw new PotError('rate_limited', kind === 'create' ? '오늘은 팟을 충분히 만들었어요. 내일 다시 만들어 주세요.' : '참가 요청이 너무 많아요. 내일 다시 해주세요.', 429);
}

export async function createPot(deps: PotDeps, me: Identity, ipHash: string, body: Record<string, unknown>) {
  const seat = seatInput(deps, me, body);
  await limit(deps, ipHash, 'create');
  const who = whoOf(me);
  const pot = await deps.store.createPot({ code: newCode(), seed: newSeed(), creator_user_id: who.user_id, creator_guest_hash: who.guest_hash });
  await deps.store.addMember(pot.id, who, seatRow(me, seat));
  return pot.code;
}

export async function deletePot(deps: PotDeps, me: Identity, code: string) {
  const pot = await load(deps, code);
  if (!isCreator(pot, me)) throw new PotError('not_creator', '만든 사람만 지울 수 있어요.', 403);
  await deps.store.deletePot(pot.id);
}

// 참가하거나, 이미 자리가 있으면 내 자리만 바꾼다
export async function saveSeat(deps: PotDeps, me: Identity, ipHash: string, code: string, body: Record<string, unknown>) {
  const pot = await load(deps, code);
  const seat = seatInput(deps, me, body);
  const mine = (await deps.store.members(pot.id)).find((m) => sameWho(m, me));
  if (mine) return deps.store.updateMember(mine.id, seatRow(me, seat));
  if (pot.picked_at && deps.now() >= recapWindow(pot.picked_at).opensAt) {
    throw new PotError('closed', '이미 지난 팟이에요. 새 팟을 만들어 주세요.', 409);
  }
  await limit(deps, ipHash, 'join');
  const result = await deps.store.addMember(pot.id, whoOf(me), seatRow(me, seat));
  if (result === 'full') throw new PotError('full', '팟이 꽉 찼어요 (최대 8명).', 409);
  // 같은 사람의 요청이 겹친 경우 — 방금 생긴 내 자리를 바꾼다
  if (result === 'exists') {
    const now = (await deps.store.members(pot.id)).find((m) => sameWho(m, me));
    if (now) await deps.store.updateMember(now.id, seatRow(me, seat));
  }
}

export async function leave(deps: PotDeps, me: Identity, code: string) {
  const pot = await load(deps, code);
  const mine = (await deps.store.members(pot.id)).find((m) => sameWho(m, me));
  if (!mine) throw notMember();
  // 클립을 먼저 지운다 — 자리부터 지웠다가 실패하면 다시 지울 길이 없다
  if (mine.guest_hash) await deps.store.removeClips(pot.id, mine.guest_hash);
  await deps.store.removeMember(mine.id);
}

// 이 인원에게 지금 보여줄 게임. 저장된 게임이 아직 괜찮으면 그대로, 아니면 새로 골라 저장한다
async function currentOffer(deps: PotDeps, pot: Pot, members: Member[], reactions: Reaction[]) {
  const going = participants(members);
  const n = going.length;
  const lists = await Promise.all(going.map(async (m) => (m.user_id ? deps.owned(m.user_id) : null)));
  const ownedLists = lists.map((set) => (set ? [...set] : null));
  const ownedUnknownCount = ownedLists.filter((l) => !l?.length).length;
  if (n < 2) return { offer: null, ownedUnknownCount };

  const rejected = new Set(reactions.map((r) => r.game_id));
  const owned = new Set(ownedLists.flatMap((l) => l ?? []));
  const offers = await deps.store.offers(pot.id);
  const saved = offers.find((o) => o.n === n);
  if (saved && !rejected.has(saved.game_id)) {
    const [game] = await deps.games([saved.game_id]);
    if (game && !(game.steam_appid != null && owned.has(Number(game.steam_appid)))) {
      return { offer: { game, kind: saved.kind }, ownedUnknownCount };
    }
  }

  const input = { games: await deps.catalog(), n, ownedLists, rejectedIds: rejected, today: todayKst(deps.now()), seed: pot.seed };
  // 다른 인원에게 보여준 게임은 빼고 고른다. 그러면 남는 게 없을 때만 다시 허용
  let { items } = potPick({ ...input, shownIds: offers.filter((o) => o.n !== n).map((o) => o.game_id) });
  if (!items.length) ({ items } = potPick(input));
  // 바꿔 보여줄 때는 신작·유명작을 번갈아
  const next = (saved && items.find((g) => g.kind !== saved.kind)) || items[0];
  if (!next) return { offer: null, ownedUnknownCount };

  await deps.store.putOffer(pot.id, { n, game_id: next.id, kind: next.kind }, saved?.game_id ?? null);
  const winner = (await deps.store.offers(pot.id)).find((o) => o.n === n);
  const game = winner && winner.game_id !== next.id ? (await deps.games([winner.game_id]))[0] : next;
  return { offer: game ? { game, kind: winner?.kind ?? next.kind } : null, ownedUnknownCount };
}

const gameView = (g: CatalogGame) => ({ id: g.id, name: g.display_name || g.name, image: g.card_image_url || g.cover_image_url || null });

// 응답은 여기서 칸을 하나씩 골라 만든다 — user_id·guest_hash·보유 목록·시드는 넣지 않는다
export async function viewPot(deps: PotDeps, me: Identity, code: string) {
  const pot = await load(deps, code);
  const [members, reactions] = await Promise.all([deps.store.members(pot.id), deps.store.reactions(pot.id)]);
  const [users, recaps, current] = await Promise.all([
    deps.users(members.flatMap((m) => (m.user_id ? [m.user_id] : []))),
    pot.status === 'picked' ? deps.store.recaps(pot.id) : Promise.resolve([] as Recap[]),
    pot.status === 'picked' ? Promise.resolve(null) : currentOffer(deps, pot, members, reactions),
  ]);
  const picked = pot.picked_game_id ? (await deps.games([pot.picked_game_id]))[0] : undefined;
  const mine = members.find((m) => sameWho(m, me));
  const window = pot.picked_at ? recapWindow(pot.picked_at) : null;
  const now = deps.now();
  return {
    code: pot.code,
    status: pot.status,
    count: participants(members).length,
    members: members.map((m) => {
      const user = m.user_id ? users.get(m.user_id) : undefined;
      return {
        id: m.id,
        name: m.user_id ? user?.name ?? 'Steam 사용자' : m.name,
        avatarUrl: user?.avatarUrl ?? null,
        avatarNo: m.avatar_no,
        status: m.status,
        fromTime: m.from_time,
        isMe: m.id === mine?.id,
      };
    }),
    me: {
      memberId: mine?.id ?? null,
      isCreator: isCreator(pot, me),
      dislikeUsed: reactions.some((r) => r.kind === 'dislike' && sameWho(r, me)),
    },
    offer: current?.offer ? { ...gameView(current.offer.game), kind: current.offer.kind } : null,
    ownedUnknownCount: current?.ownedUnknownCount ?? null,
    picked: pot.status === 'picked' ? { game: picked ? gameView(picked) : null, at: pot.picked_at } : null,
    recap: window && {
      open: now >= window.opensAt && now < window.closesAt,
      opensAt: new Date(window.opensAt).toISOString(),
      closesAt: new Date(window.closesAt).toISOString(),
      entries: recaps.map((r) => ({ memberId: r.member_id, played: r.played, mood: r.mood, comment: r.comment })),
    },
  };
}

// 지금 이 인원에게 보여주는 게임인지 확인하고 내 자리를 돌려준다
async function onOffer(deps: PotDeps, me: Identity, code: string, gameId: unknown) {
  const pot = await load(deps, code);
  const members = await deps.store.members(pot.id);
  const mine = members.find((m) => sameWho(m, me));
  if (!mine) throw notMember();
  if (pot.status !== 'open') throw new PotError('picked', '이미 게임을 정했어요.', 409);
  const n = participants(members).length;
  const offer = (await deps.store.offers(pot.id)).find((o) => o.n === n);
  if (!offer || offer.game_id !== gameId) throw new PotError('stale', '추천이 바뀌었어요. 새로고침해 주세요.', 409);
  return { pot, mine, gameId: offer.game_id };
}

export async function react(deps: PotDeps, me: Identity, code: string, body: Record<string, unknown>) {
  const kind = body.kind;
  if (kind !== 'played' && kind !== 'dislike') throw new PotError('bad_input', '잘못된 요청이에요.');
  // "싫어"를 이미 쓴 사람에게는 추천이 바뀐 것보다 먼저 알려 준다
  if (kind === 'dislike') {
    const pot = await load(deps, code);
    if ((await deps.store.reactions(pot.id)).some((r) => r.kind === 'dislike' && sameWho(r, me))) {
      throw new PotError('dislike_used', '"싫어"는 한 번만 쓸 수 있어요.', 409);
    }
  }
  const { pot, gameId } = await onOffer(deps, me, code, body.gameId);
  const result = await deps.store.addReaction(pot.id, { ...whoOf(me), game_id: gameId, kind });
  if (result === 'dislike_used') throw new PotError('dislike_used', '"싫어"는 한 번만 쓸 수 있어요.', 409);
}

export async function pick(deps: PotDeps, me: Identity, code: string, body: Record<string, unknown>) {
  const { pot, mine, gameId } = await onOffer(deps, me, code, body.gameId);
  if (mine.status === 'pass') throw new PotError('passed', '패스한 사람은 게임을 정할 수 없어요.', 403);
  if (!(await deps.store.pickGame(pot.id, gameId, new Date(deps.now()).toISOString()))) {
    throw new PotError('picked', '이미 게임을 정했어요.', 409);
  }
}

// 정한 게임을 무르고 다시 고른다. 모인 사람(패스 제외)만, 그 밤이 끝나는 06:00 전까지
export async function repick(deps: PotDeps, me: Identity, code: string, body: Record<string, unknown>) {
  const pot = await load(deps, code);
  const mine = (await deps.store.members(pot.id)).find((m) => sameWho(m, me));
  if (!mine || mine.status === 'pass') throw new PotError('not_going', '모인 사람만 다시 고를 수 있어요.', 403);
  // 이미 다시 고르는 중이거나, 예전에 정한 게임의 버튼
  if (pot.status !== 'picked' || !pot.picked_at || pot.picked_game_id !== (body.gameId ?? null)) {
    throw new PotError('stale', '추천이 바뀌었어요. 새로고침해 주세요.', 409);
  }
  if (deps.now() >= recapWindow(pot.picked_at).opensAt) throw new PotError('redo_closed', '아침 6시 전까지만 다시 고를 수 있어요.', 409);
  // 방금 정한 게임은 이 팟에서 다시 나오지 않게 한다 — 추천은 반응이 달린 게임을 모두 뺀다.
  // '해봤어'와 섞이지 않게 'redo'로 남긴다. 먼저 남겨야 다시 연 순간에 그 게임이 나오지 않는다
  if (pot.picked_game_id) await deps.store.addReaction(pot.id, { ...whoOf(me), game_id: pot.picked_game_id, kind: 'redo' });
  if (!(await deps.store.reopenPot(pot.id))) throw new PotError('stale', '추천이 바뀌었어요. 새로고침해 주세요.', 409);
}

export async function saveRecap(deps: PotDeps, me: Identity, code: string, body: Record<string, unknown>) {
  const pot = await load(deps, code);
  const mine = (await deps.store.members(pot.id)).find((m) => sameWho(m, me));
  if (!mine) throw notMember();
  if (!pot.picked_at) throw new PotError('not_picked', '아직 게임을 정하지 않았어요.', 409);
  const { opensAt, closesAt } = recapWindow(pot.picked_at);
  if (deps.now() < opensAt) throw new PotError('too_early', '아침 6시부터 남길 수 있어요.', 409);
  if (deps.now() >= closesAt) throw new PotError('closed', '남길 수 있는 기간이 지났어요.', 409);

  const { played, mood = null } = body;
  if (typeof played !== 'boolean' || (mood !== null && !MOODS.includes(mood as Mood))) throw new PotError('bad_input', '잘못된 요청이에요.');
  const comment = deps.clean(body.comment).replace(/\s+/g, ' ');
  if ([...comment].length > COMMENT_MAX) throw new PotError('bad_input', `한마디는 ${COMMENT_MAX}자까지 쓸 수 있어요.`);
  const problem = comment ? deps.checkComment(comment) : null;
  if (problem) throw new PotError('bad_input', problem);
  await deps.store.putRecap(pot.id, { member_id: mine.id, played, mood: mood as Mood | null, comment: comment || null });
}
