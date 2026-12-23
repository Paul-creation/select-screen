import { NextRequest, NextResponse } from 'next/server';
import { getIp } from '../../lib/aiGuard';
import { db } from '../../lib/community';
import { isAdmin } from '../../lib/adminAuth';
import { makeRateLimiter } from '../../lib/outbound';
import { STATS_MAX_BODY, kstDay, parseStatRows, shouldRecord } from '../../lib/findStats';

const allow = makeRateLimiter(60, 60_000);
const done = (status = 204) => new NextResponse(null, { status });

// 검색 결과·겨울 세일 노출·클릭의 하루 합계 (find_stats). sendBeacon 전용이라 응답 본문은 없다
// IP·쿠키·로그인·브라우저 정보는 저장하지 않는다(요청 제한용 IP는 메모리에서만 잠깐). 날짜는 서버가 한국 시간으로 정한다
export async function POST(req: NextRequest) {
  if (!allow(getIp(req.headers))) return done(429);
  if (Number(req.headers.get('content-length') || 0) > STATS_MAX_BODY) return done(413);
  const body = await req.text().then((t) => (t.length <= STATS_MAX_BODY ? JSON.parse(t) : null)).catch(() => null);
  const rows = parseStatRows(body);
  if (!rows) return done(400);

  const record = shouldRecord({
    vercelEnv: process.env.VERCEL_ENV,
    origin: req.headers.get('origin'),
    host: req.headers.get('host'),
    userAgent: req.headers.get('user-agent') || '',
    admin: isAdmin(req),
  });
  if (record && rows.length) {
    try {
      const { error } = await db.rpc('log_find_stats', { p_day: kstDay(), p_rows: rows });
      if (error) console.error('log_find_stats:', error.message);
    } catch (e) {
      console.error('log_find_stats:', e instanceof Error ? e.message : e);
    }
  }
  return done();
}
