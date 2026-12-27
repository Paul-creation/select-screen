// "우리 팟" 라우트 공통: 쿠키 → 누구인지, Origin 확인, 오류 응답. 서버 전용
import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { getIp } from '../aiGuard';
import { checkText, clean, hasBanned, countLinks, ipHash, isReservedNickname } from '../community';
import { getOwnedAppids, getPublicUsers, getSessionUserId } from '../user';
import { isSameOriginRequest } from '../user/session';
import { GUEST_COOKIE, GUEST_COOKIE_MAX_AGE, guestHash, newGuestToken } from './potRules.ts';
import { claimSeats, PotError, type Identity, type PotDeps } from './potService.ts';
import { potCatalog, potGames, potStore } from './potStore';

export const potDeps: PotDeps = {
  store: potStore,
  catalog: potCatalog,
  games: potGames,
  users: getPublicUsers,
  owned: getOwnedAppids,
  checkName: (name) => (hasBanned(name) || isReservedNickname(name) || countLinks(name) > 0 ? '사용할 수 없는 이름이에요.' : null),
  checkComment: checkText,
  clean,
  now: () => Date.now(),
};

const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api' };
const NO_STORE = { 'cache-control': 'private, no-store' };

export type PotContext = {
  me: Identity;
  ipHash: string;
  body: Record<string, unknown>;
};

// write: Origin 확인 + 본문 읽기. seat: 자리가 생기는 요청(만들기·참가) — 손님이면 쿠키를 발급한다
export async function handle(
  req: NextRequest,
  mode: { write?: boolean; seat?: boolean },
  run: (ctx: PotContext) => Promise<unknown>,
) {
  const fail = (error: string, code: string, status: number) => NextResponse.json({ error, code }, { status, headers: NO_STORE });
  if (mode.write && !isSameOriginRequest(req.headers.get('origin'), req.headers.get('host'))) return fail('잘못된 요청이에요.', 'bad_origin', 403);

  try {
    const body = mode.write ? await req.json().catch(() => ({})) : {};
    const userId = getSessionUserId(req);
    let hash = guestHash(req.cookies.get(GUEST_COOKIE)?.value);
    const claimed = await claimSeats(potDeps, { userId, guestHash: hash });
    let issued: string | null = null;
    if (mode.seat && !userId && !hash) {
      issued = newGuestToken();
      hash = guestHash(issued);
    }
    const result = await run({
      me: { userId, guestHash: userId ? null : hash },
      ipHash: ipHash(getIp(req.headers)),
      body: body && typeof body === 'object' ? (body as Record<string, unknown>) : {},
    });
    const res = NextResponse.json(result, { headers: NO_STORE });
    if (issued) res.cookies.set(GUEST_COOKIE, issued, { ...cookieOptions, maxAge: GUEST_COOKIE_MAX_AGE });
    if (claimed) res.cookies.set(GUEST_COOKIE, '', { ...cookieOptions, maxAge: 0 });
    return res;
  } catch (e) {
    if (e instanceof PotError) return fail(e.message, e.code, e.status);
    console.error('[pot]', e instanceof Error ? e.message : e);
    return fail('처리하지 못했어요. 잠시 후 다시 시도해주세요.', 'server_error', 500);
  }
}
