import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../../lib/pot/potHttp';
import { deletePot, viewPot } from '../../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ code: string }> };

// 팟 보기
export async function GET(req: NextRequest, { params }: Ctx) {
  const { code } = await params;
  return handle(req, {}, ({ me }) => viewPot(potDeps, me, code));
}

// 팟 지우기 (만든 사람만)
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { code } = await params;
  return handle(req, { write: true }, async ({ me }) => {
    await deletePot(potDeps, me, code);
    return { ok: true };
  });
}
