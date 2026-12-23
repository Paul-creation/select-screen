// 메인 "오늘 몇 명이야?" 카드 아래 "넷이 ₩21,360" — 지금 가격 × 인원 합계. 다른 파일을 import하지 않는 순수 파일(테스트가 .ts를 바로 불러옴)
// 무료·가격 없음·출시 예정·월 구독 같은 가격 유형 게임은 합계가 없다(null). 5는 "5인 이상" 탭이라 5명으로 계산한다
export const PEOPLE_WORD: Record<number, string> = { 2: '둘이', 3: '셋이', 4: '넷이', 5: '다섯이' };

type TotalGame = { is_free?: boolean | null; price_type?: string | null; release_status?: string | null };

export function peopleTotal(game: TotalGame, finalPrice: number | null | undefined, n: number): { word: string; total: number } | null {
  const word = PEOPLE_WORD[n];
  if (!word) return null;
  if (game.is_free || game.price_type || game.release_status === 'coming_soon') return null;
  if (typeof finalPrice !== 'number' || !Number.isFinite(finalPrice) || finalPrice <= 0) return null;
  return { word, total: Math.round(finalPrice * n) };
}

export function peopleTotalLabel(game: TotalGame, finalPrice: number | null | undefined, n: number): string | null {
  const t = peopleTotal(game, finalPrice, n);
  return t ? `${t.word} ₩${t.total.toLocaleString('ko-KR')}` : null;
}
