import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../lib/pot/potHttp';
import { createPot, viewPot } from '../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

// 팟 만들기 — 만든 사람이 첫 자리에 앉는다. 본문: { name(손님만), avatarNo, status, fromTime }
export function POST(req: NextRequest) {
  return handle(req, { write: true, seat: true }, async ({ me, ipHash, body }) => {
    const code = await createPot(potDeps, me, ipHash, body);
    return viewPot(potDeps, me, code);
  });
}
