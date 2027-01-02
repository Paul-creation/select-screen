// 일일 요약 "알아서 골라줘" AI 실패 줄 — ai_pick_log에서 캐시 응답을 뺀 요청만 센다
// 후보가 모자라 AI를 부르지 않은 것(few)은 실패로 세지 않는다 (전체에는 들어감)
import { readAll } from './read-all.mjs';

// 조회에 실패해도 요약의 나머지는 나가야 해서 던지지 않고 null
export async function readPickLog(db, since) {
  try {
    const { data, error } = await readAll(() => db.from('ai_pick_log').select('id, fallback, fallback_reason').eq('cached', false).gte('created_at', since));
    return error ? null : data;
  } catch {
    return null;
  }
}

export function pickFailLine(rows) {
  if (!rows) return '🎲 알아서 골라줘 AI 실패: 확인 불가 (조회 실패)';
  const why = new Map();
  for (const r of rows) {
    if (!r.fallback || r.fallback_reason === 'few') continue;
    const k = r.fallback_reason || '이유 없음';
    why.set(k, (why.get(k) ?? 0) + 1);
  }
  const failed = [...why.values()].reduce((a, b) => a + b, 0);
  const detail = [...why].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
  return `🎲 알아서 골라줘 AI 실패 ${failed}번 / 전체 ${rows.length}번${detail ? ` (${detail})` : ''}`;
}
