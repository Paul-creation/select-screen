// 구매 버튼이 보낼 상점 — steam_appid가 있으면 스팀. 스팀 상점 페이지는 남아 있어도 새로 받을 수 없는 게임만 STORE_OVERRIDES에 적는다
export const STORE_OVERRIDES: Record<string, { label: string; url: string }> = {
  '252950': { label: '에픽 게임즈', url: 'https://store.epicgames.com/ko/p/rocket-league' }, // Rocket League
};

const STORE_LABEL: Record<string, string> = { epic: '에픽 게임즈', battlenet: 'Battle.net', riot: '라이엇' };

type G = { steam_appid?: string | number | null; source?: string | null; store_url?: string | null };

export function storeLink(game: G): { url: string | null; label: string; isSteam: boolean } {
  if (game.steam_appid) {
    const other = STORE_OVERRIDES[String(game.steam_appid)];
    if (other) return { ...other, isSteam: false };
    return { url: `https://store.steampowered.com/app/${game.steam_appid}`, label: 'Steam', isSteam: true };
  }
  return { url: game.store_url || null, label: STORE_LABEL[game.source ?? ''] ?? '공식 사이트', isSteam: false };
}
