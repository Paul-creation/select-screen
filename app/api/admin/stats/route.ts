import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/adminAuth';
import { db } from '../../../lib/community';
import { readAllPages } from '../../../lib/paged';
import { gameName } from '../../../lib/gameName';
import { isPlace, kstDay, summarizeStats } from '../../../lib/findStats';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// 검색 통계 조회 (관리자만): ?days=7|30&place=find|winter_sale
export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return fail('Unauthorized', 401);
  const days = Number(req.nextUrl.searchParams.get('days'));
  const place = req.nextUrl.searchParams.get('place');
  if ((days !== 7 && days !== 30) || !isPlace(place)) return fail('잘못된 요청이에요.');
  const from = kstDay(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);

  const { data, error } = await readAllPages<{ game_id: string; rank: number; role: string; shown: number; clicked: number; compared: number }>((a, b) =>
    db.from('find_stats').select('game_id, rank, role, shown, clicked, compared').eq('place', place).gte('day', from)
      .order('day').order('game_id').order('rank').order('role').order('sort').order('n').order('how').range(a, b),
  );
  if (error) return fail(error.message, 500);
  const summary = summarizeStats(data || []);

  const ids = summary.games.map((g) => g.key);
  const names = new Map<string, string>();
  if (ids.length) {
    const res = await db.from('games').select('id, name, display_name').in('id', ids);
    if (res.error) return fail(res.error.message, 500);
    for (const g of res.data || []) names.set(g.id, gameName(g));
  }
  return NextResponse.json({ from, ...summary, games: summary.games.map((g) => ({ ...g, name: names.get(g.key) ?? '(없는 게임)' })) });
}
