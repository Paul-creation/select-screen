// "손님만 있는 팟" 고르기 (순수 함수 — purge-guest-pots.mjs와 시험이 같이 쓴다)
// 로그인 사용자가 만든 팟이거나 로그인 자리가 하나라도 있으면 남긴다
export const isGuestOnly = (pot) => !pot.creator_user_id && (pot.pot_members ?? []).every((m) => !m.user_id);
