// "우리 팟" DB (service role). 서버 전용
import 'server-only';
import { db } from '../community';
import { readAllPages } from '../paged';
import { selectGames } from '../visibleGames';
import type { CatalogGame, Member, Offer, Pot, PotStore, Reaction, Recap } from './potService.ts';

const POT = 'id, code, creator_user_id, creator_guest_hash, status, picked_game_id, picked_at, seed, created_at';
const MEMBER = 'id, pot_id, user_id, guest_hash, name, avatar_no, status, from_time';
const GAME = 'id, name, display_name, card_image_url, cover_image_url, steam_appid, min_players, max_players, party_max, release_status, release_date, review_total, review_positive_percent, hidden, home_excluded, merged_into, entry_barrier, has_online_coop, has_pvp';

type Result<T> = { data: T; error: { message: string; code?: string } | null };
function must<T>({ data, error }: Result<T>): T {
  if (error) throw new Error(`pot db: ${error.message}`);
  return data;
}

export const potStore: PotStore = {
  async createPot(row) {
    return must(await db.from('pots').insert(row).select(POT).single()) as unknown as Pot;
  },
  async findPot(code) {
    return must(await db.from('pots').select(POT).eq('code', code).maybeSingle()) as unknown as Pot | null;
  },
  async deletePot(potId) {
    must(await db.from('pots').delete().eq('id', potId));
  },
  async members(potId) {
    return must(await db.from('pot_members').select(MEMBER).eq('pot_id', potId).order('created_at').order('id')) as unknown as Member[];
  },
  async addMember(potId, who, seat) {
    const { error } = await db.from('pot_members').insert({ pot_id: potId, ...who, ...seat });
    if (!error) return 'ok';
    if (error.message.includes('pot_full')) return 'full';
    if (error.code === '23505') return 'exists';
    throw new Error(`pot db: ${error.message}`);
  },
  async updateMember(memberId, seat) {
    must(await db.from('pot_members').update(seat).eq('id', memberId));
  },
  async removeMember(memberId) {
    must(await db.from('pot_members').delete().eq('id', memberId));
  },
  async removeClips(potId, guestHash) {
    const { error } = await db.from('pot_clips').delete().eq('pot_id', potId).eq('guest_hash', guestHash);
    // 표를 만들기 전에도 "나가기"는 돼야 한다
    if (error && error.code !== '42P01' && error.code !== 'PGRST205') throw new Error(`pot db: ${error.message}`);
  },
  async reactions(potId) {
    return must(await db.from('pot_reactions').select('user_id, guest_hash, game_id, kind').eq('pot_id', potId)) as unknown as Reaction[];
  },
  async addReaction(potId, row) {
    const { error } = await db.from('pot_reactions').insert({ pot_id: potId, ...row });
    if (!error) return 'ok';
    if (error.code !== '23505') throw new Error(`pot db: ${error.message}`);
    return error.message.includes('_dislike') ? 'dislike_used' : 'duplicate';
  },
  async offers(potId) {
    return must(await db.from('pot_offers').select('n, game_id, kind').eq('pot_id', potId)) as unknown as Offer[];
  },
  async putOffer(potId, offer, prev) {
    if (prev === null) {
      must(await db.from('pot_offers').upsert({ pot_id: potId, ...offer }, { onConflict: 'pot_id,n', ignoreDuplicates: true }));
    } else {
      must(await db.from('pot_offers').update({ game_id: offer.game_id, kind: offer.kind, updated_at: new Date().toISOString() })
        .eq('pot_id', potId).eq('n', offer.n).eq('game_id', prev));
    }
  },
  async pickGame(potId, gameId, at) {
    const rows = must(await db.from('pots').update({ status: 'picked', picked_game_id: gameId, picked_at: at })
      .eq('id', potId).eq('status', 'open').select('id'));
    return (rows?.length ?? 0) > 0;
  },
  async reopenPot(potId) {
    const rows = must(await db.from('pots').update({ status: 'open', picked_game_id: null, picked_at: null })
      .eq('id', potId).eq('status', 'picked').select('id'));
    return (rows?.length ?? 0) > 0;
  },
  async recaps(potId) {
    return must(await db.from('pot_recaps').select('member_id, played, mood, comment').eq('pot_id', potId)) as unknown as Recap[];
  },
  async putRecap(potId, recap) {
    must(await db.from('pot_recaps').upsert({ pot_id: potId, ...recap, updated_at: new Date().toISOString() }, { onConflict: 'member_id' }));
  },
  async claimGuest(userId, guestHash) {
    const { error } = await db.rpc('pot_claim_guest', { p_user: userId, p_guest: guestHash });
    if (error) console.error('pot claim 실패:', error.message);
    return !error;
  },
  async rateHit(ipHash, kind, limit) {
    return must(await db.rpc('pot_rate_hit', { p_ip_hash: ipHash, p_kind: kind, p_limit: limit })) === true;
  },
};

// 게임 하나를 보여줄 때만 읽는 칸 (평가 등급·가격). 추천 후보 전체에는 싣지 않는다
const GAME_DETAIL = `${GAME}, review_summary, is_free, price_type, price_history(price, discount_percent, checked_at, original_price, sale_ends_at)`;

// 추천 후보 — 1,900개 안팎이라 서버 메모리에 5분 둔다
const CACHE_MS = 5 * 60 * 1000;
let cache: { at: number; games: CatalogGame[] } | null = null;
export async function potCatalog(): Promise<CatalogGame[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.games;
  const { data, error } = await readAllPages<CatalogGame>((from, to) =>
    selectGames(GAME, undefined, db).eq('release_status', 'released').order('id').range(from, to) as unknown as PromiseLike<{ data: CatalogGame[] | null; error: { message: string } | null }>);
  if (error || !data) {
    if (cache) return cache.games;
    throw new Error(`pot db: ${error?.message}`);
  }
  cache = { at: Date.now(), games: data };
  return data;
}

export async function potGames(ids: string[]): Promise<CatalogGame[]> {
  if (!ids.length) return [];
  return must(await selectGames(GAME_DETAIL, undefined, db).in('id', ids)) as unknown as CatalogGame[];
}
