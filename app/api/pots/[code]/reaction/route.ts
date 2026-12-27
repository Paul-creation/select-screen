import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../../../lib/pot/potHttp';
import { react, viewPot } from '../../../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

// 해봤어·싫어. 본문: { gameId, kind: played|dislike }
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, { write: true }, async ({ me, body }) => {
    await react(potDeps, me, code, body);
    return viewPot(potDeps, me, code);
  });
}
