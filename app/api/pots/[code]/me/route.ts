import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../../../lib/pot/potHttp';
import { leave, saveSeat, viewPot } from '../../../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ code: string }> };

// 내 자리: 참가·상태 바꾸기. 본문: { name(손님만), avatarNo, status: now|later|pass, fromTime: "21:00" }
export async function PUT(req: NextRequest, { params }: Ctx) {
  const { code } = await params;
  return handle(req, { write: true, seat: true }, async ({ me, ipHash, body }) => {
    await saveSeat(potDeps, me, ipHash, code, body);
    return viewPot(potDeps, me, code);
  });
}

// 나가기
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { code } = await params;
  return handle(req, { write: true }, async ({ me }) => {
    await leave(potDeps, me, code);
    return viewPot(potDeps, me, code);
  });
}
