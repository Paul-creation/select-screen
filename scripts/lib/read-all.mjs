// scripts/lib/read-all.mjs — Supabase Max rows(지금 2,000)에 잘리지 않고 끝까지 읽기 (app/lib/paged.ts와 같은 규칙)
// - build()는 부를 때마다 새 쿼리를 만들어야 한다 (order·range가 덧붙기 때문)
// - 페이지가 겹치거나 빠지지 않게 마지막 정렬 키로 고유한 칸(orderBy)을 덧붙인다. 호출하는 쪽의 정렬이 먼저 적용된다
// - 서버가 요청보다 적게 줘도 받은 만큼만 옮기고 빈 페이지가 올 때까지 읽는다
// - 오류가 나면 일부만 쓰지 않도록 { data: null, error }
export const PAGE_SIZE = 1000;
const MAX_ROWS = 200000; // 무한 반복 방지

export async function readAll(build, { orderBy = 'id', size = PAGE_SIZE } = {}) {
  const rows = [];
  for (let from = 0; from < MAX_ROWS; ) {
    const { data, error } = await build().order(orderBy).range(from, from + size - 1);
    if (error) return { data: null, error };
    if (!data?.length) break;
    rows.push(...data);
    from += data.length;
  }
  return { data: rows, error: null };
}
