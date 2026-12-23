// 겨울 세일 기획전 데이터 — winterSale.ts의 목록(25개)을 DB 값과 맞춰 읽는다
// 가격·할인율·인원·한국어 지원·이미지·트레일러는 전부 DB 값(getPriceInfo·playersText·isNoKorean 등 기존 함수). DB에 없거나 숨긴 게임은 목록에서 빠진다
import { selectGames } from './visibleGames';
import { getPriceInfo } from './price';
import { playersText } from './players';
import { isNoKorean } from './cardInfo';
import { isSteamVideo } from './steamVideo';
import { WINTER_GAMES } from './winterSale';
import { buildWinterData, WINTER_FIELDS, type Row, type WinterData } from './winterSaleBuild';

export async function getWinterData(): Promise<WinterData> {
  const { data, error } = await selectGames(WINTER_FIELDS)
    .in('steam_appid', WINTER_GAMES.map((g) => g.appid))
    .gte('price_history.price', 100)
    .order('checked_at', { referencedTable: 'price_history', ascending: false })
    .limit(1, { referencedTable: 'price_history' });
  if (error) throw new Error(`겨울 세일 게임 조회 실패: ${error.message}`);
  return buildWinterData((data ?? []) as unknown as Row[], { getPriceInfo, playersText, isNoKorean, isSteamVideo });
}
