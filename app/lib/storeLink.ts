// 상점 이름·링크를 보여주는 곳은 모두 여기를 쓴다. steam_appid가 있으면 스팀이고,
// 스팀에서 새로 받을 수 없는 게임(전 세계 또는 한국)만 STORE_OVERRIDES에 적는다. 주소는 공식 사이트·공식 상점만
// label은 구매 버튼·문장용, badge는 카드의 작은 표시용
type Store = { url: string; label: string; badge: string };

export const STORE_OVERRIDES: Record<string, Store> = {
  '252950': { label: '에픽 게임즈', badge: 'Epic', url: 'https://store.epicgames.com/ko/p/rocket-league' }, // Rocket League
  // 아래는 한국 스팀 상점에서 "해당 지역에서 제공되지 않습니다" (2027-01-02 확인)
  '216150': { label: '넥슨', badge: '넥슨', url: 'https://maplestory.nexon.com/Common/PDS/Download' }, // MapleStory
  '2694490': { label: '카카오게임즈', badge: '카카오게임즈', url: 'https://pathofexile2.kakaogames.com/download' }, // Path of Exile 2
  '3393110': { label: 'NC', badge: 'NC', url: 'https://aion2.plaync.com/ko-kr/download/index' }, // AION 2
  '1623660': { label: '위메이드', badge: '위메이드', url: 'https://launcher.mir4.co.kr/' }, // MIR4
  '2357570': { label: '넥슨', badge: '넥슨', url: 'https://overwatch.nexon.com/' }, // 오버워치 (Battle.net으로도 가능)
};

const SOURCE_STORE: Record<string, { label: string; badge: string }> = {
  epic: { label: '에픽 게임즈', badge: 'Epic' },
  battlenet: { label: 'Battle.net', badge: 'Battle.net' },
  riot: { label: '라이엇', badge: 'Riot' },
  ea: { label: '공식 사이트', badge: 'EA app' },
  ubisoft: { label: '공식 사이트', badge: 'Ubisoft Connect' },
  gog: { label: '공식 사이트', badge: 'GOG' },
};

type G = { steam_appid?: string | number | null; source?: string | null; store_url?: string | null };

export function storeLink(game: G): { url: string | null; label: string; badge: string; isSteam: boolean } {
  if (game.steam_appid) {
    const other = STORE_OVERRIDES[String(game.steam_appid)];
    if (other) return { ...other, isSteam: false };
    return { url: `https://store.steampowered.com/app/${game.steam_appid}`, label: 'Steam', badge: 'Steam', isSteam: true };
  }
  const store = SOURCE_STORE[game.source ?? ''] ?? { label: '공식 사이트', badge: '기타 스토어' };
  return { url: game.store_url || null, ...store, isSteam: false };
}
