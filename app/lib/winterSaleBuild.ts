// 겨울 세일 기획전 데이터 변환(순수) — DB 행을 화면용 게임으로. DB 접근은 winterSaleData.ts
// 다른 파일을 import하지 않는다(테스트가 .ts를 바로 불러옴) — 가격·인원 같은 기존 함수는 deps로 받는다
import { WINTER_GAMES, WINTER_HERO_FIRST_APPID, WINTER_BANNER_APPIDS, WINTER_RANK_APPIDS, countUnder, type WinterCategoryKey } from './winterSale.ts';

export type Cover = { vertical: string | null; appid: string | null; wide: string | null };

export type WinterPrice = { final: number; formattedFinal: string; original: number | null; formattedOriginal: string | null; discount: number };

// 화면으로 넘기는 게임 한 개 — 직렬화 가능한 값만
export type WinterGame = {
  id: string;
  appid: string;
  name: string;           // winterSale.ts에 적은 영어 이름
  comment: string;
  category: WinterCategoryKey;
  players: string;        // "1~6인" 형식이 아니라 playersText 그대로("1-6인")를 화면에서 다듬어 쓴다
  noKorean: boolean;
  image: string | null;   // 가로 카드 이미지
  hero: string | null;    // 트레일러 앞에 깔 정지 이미지(와이드)
  cover: Cover;           // 세로 표지
  video: string | null;   // 스팀 공식 트레일러(HLS) — 없으면 null
  price: WinterPrice | null;
};

export type WinterData = {
  games: WinterGame[];
  priceDate: string | null; // 실제 가격 확인일(ISO) — 게임들의 최신 가격 기록 중 가장 늦은 날
  underTen: number;         // 최종가가 만 원 미만인 게임 수
};

export const WINTER_FIELDS = 'id, steam_appid, min_players, max_players, korean_support, card_image_url, cover_image_url, hero_image_url, cover_vertical_url, video_url, price_type, price_history(price, discount_percent, checked_at, original_price)';

export type Row = {
  id: string; steam_appid: string | number | null; min_players: number | null; max_players: number | null; korean_support: string | null;
  card_image_url: string | null; cover_image_url: string | null; hero_image_url: string | null; cover_vertical_url: string | null; video_url: string | null; price_type: string | null;
  price_history: { price: number; discount_percent: number | null; checked_at: string; original_price: number | null }[] | null;
};

// 가격 기록 중 원화(100 이상)의 가장 최근 확인 시각
function latestCheckedAt(history: Row['price_history']): string | null {
  const krw = (history ?? []).filter((p) => p.price >= 100);
  if (!krw.length) return null;
  return krw.reduce((a, b) => (new Date(b.checked_at) > new Date(a.checked_at) ? b : a)).checked_at;
}

export type Deps = {
  getPriceInfo: (game: unknown) => { final: number; formattedFinal: string; original: number | null; formattedOriginal: string | null; discount: number } | null;
  playersText: (g: { min_players?: number | null; max_players?: number | null }) => string;
  isNoKorean: (s: string | null | undefined) => boolean;
  isSteamVideo: (url: string | null | undefined) => boolean;
};

export function buildWinterData(rows: Row[], deps: Deps): WinterData {
  const { getPriceInfo, playersText, isNoKorean, isSteamVideo } = deps;
  const byAppid = new Map(rows.map((r) => [String(r.steam_appid), r]));
  const games: WinterGame[] = [];
  let priceDate: string | null = null;
  for (const def of WINTER_GAMES) {
    const r = byAppid.get(def.appid);
    if (!r) continue; // DB에 없거나 숨긴 게임 — 카드를 뺀다
    const p = getPriceInfo(r);
    const checked = latestCheckedAt(r.price_history);
    if (checked && (!priceDate || new Date(checked) > new Date(priceDate))) priceDate = checked;
    games.push({
      id: r.id,
      appid: def.appid,
      name: def.name,
      comment: def.comment,
      category: def.category,
      players: playersText(r),
      noKorean: isNoKorean(r.korean_support),
      image: r.cover_image_url || r.card_image_url || null, // 460×215(header) 우선 — 카드 비율과 같다
      hero: r.hero_image_url || r.card_image_url || r.cover_image_url || null,
      cover: { vertical: r.cover_vertical_url, appid: def.appid, wide: r.card_image_url || r.cover_image_url },
      video: isSteamVideo(r.video_url) ? r.video_url : null,
      price: p ? { final: p.final, formattedFinal: p.formattedFinal, original: p.original, formattedOriginal: p.formattedOriginal, discount: p.discount } : null,
    });
  }
  return { games, priceDate, underTen: countUnder(games.map((g) => g.price?.final)) };
}


// ---------- 메인에서 쓰는 모양 ----------
// discount·finalText: 히어로 창 아래 "-25% · ₩16,350" — 가격 기록이 없으면 null/0
export type WinterHomeSlide = { id: string; name: string; hero: string | null; video: string; discount: number; finalText: string | null };
export type WinterHomeThumb = { id: string; name: string; cover: Cover };
export type WinterHomeRank = { id: string; name: string; cover: Cover; discount: number; comment: string };
export type WinterHome = { slides: WinterHomeSlide[]; thumbs: WinterHomeThumb[]; ranks: WinterHomeRank[]; total: number; underTen: number };

export function toWinterHome(d: WinterData): WinterHome {
  const by = new Map(d.games.map((g) => [g.appid, g]));
  const pick = (ids: string[]) => ids.map((a) => by.get(a)).filter((g): g is WinterGame => !!g);
  return {
    // 히어로 트레일러 — 목록 순서대로, 트레일러가 있는 게임만
    slides: [...d.games.filter((g) => g.video)].sort((a, b) => Number(b.appid === WINTER_HERO_FIRST_APPID) - Number(a.appid === WINTER_HERO_FIRST_APPID)).map((g) => ({ id: g.id, name: g.name, hero: g.hero, video: g.video!, discount: g.price?.discount ?? 0, finalText: g.price?.formattedFinal ?? null })),
    thumbs: pick(WINTER_BANNER_APPIDS).map((g) => ({ id: g.id, name: g.name, cover: g.cover })),
    ranks: pick(WINTER_RANK_APPIDS).map((g) => ({ id: g.id, name: g.name, cover: g.cover, discount: g.price?.discount ?? 0, comment: g.comment })),
    total: d.games.length,
    underTen: d.underTen,
  };
}
