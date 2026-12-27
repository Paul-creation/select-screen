import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../../../lib/pot/potHttp';
import { pick, viewPot } from '../../../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

// 게임 정하기 (지금 추천 중인 게임만). 본문: { gameId }
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, { write: true }, async ({ me, body }) => {
    await pick(potDeps, me, code, body);
    return viewPot(potDeps, me, code);
  });
}
