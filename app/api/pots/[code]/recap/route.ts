import { NextRequest } from 'next/server';
import { handle, potDeps } from '../../../../lib/pot/potHttp';
import { saveRecap, viewPot } from '../../../../lib/pot/potService.ts';

export const dynamic = 'force-dynamic';

// 어제 했어? 본문: { played, mood: great|good|soso|bad|null, comment }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, { write: true }, async ({ me, body }) => {
    await saveRecap(potDeps, me, code, body);
    return viewPot(potDeps, me, code);
  });
}
