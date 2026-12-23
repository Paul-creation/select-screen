'use client';

import { useEffect, useState } from 'react';
import { PLACES, STATS_MIN_SHOWN, rateText, type StatPlace, type StatTotal } from '../../lib/findStats';

type Data = {
  from: string;
  roles: (StatTotal & { key: string })[];
  ranks: (StatTotal & { key: number })[];
  games: (StatTotal & { key: string; name: string })[];
};
const ROLE_NAME: Record<string, string> = { best: '제일 잘 맞아', rising: '지금 뜨는 중', gem: '숨은 명작', '': '역할 없음' };

// 관리자 검색 통계 탭: 기간·장소를 고르면 역할별·등수별·게임별(상위 30개) 표
export default function FindStats() {
  const [days, setDays] = useState<7 | 30>(7);
  const [place, setPlace] = useState<StatPlace>('find');
  const [result, setResult] = useState<{ key: string; data?: Data; error?: string } | null>(null);
  const key = `${days}|${place}`;

  useEffect(() => {
    let off = false;
    (async () => {
      const res = await fetch(`/api/admin/stats?days=${days}&place=${place}`).catch(() => null);
      const body = await res?.json().catch(() => null);
      if (off) return;
      setResult(res?.ok && body ? { key, data: body } : { key, error: body?.error || '불러오지 못했어요' });
    })();
    return () => { off = true; };
  }, [days, place, key]);

  const now = result?.key === key ? result : null;
  const data = now?.data;
  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {([7, 30] as const).map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)} style={chip(days === d)}>최근 {d}일</button>)}
        <span style={{ width: 16 }} />
        {PLACES.map(([k, label]) => <button key={k} aria-pressed={place === k} onClick={() => setPlace(k)} style={chip(place === k)}>{label}</button>)}
      </div>
      <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 20 }}>
        {data ? `${data.from}부터 (한국 시간). ` : ''}보임이 {STATS_MIN_SHOWN}회 미만인 줄은 비율 대신 &ldquo;아직 적음&rdquo;으로 보여요.
      </p>
      {!now ? <p style={{ color: 'var(--text-dim)' }}>불러오는 중...</p>
        : now.error ? <p style={{ color: 'var(--sale)' }}>{now.error}</p>
        : !data || data.ranks.length === 0 ? <p style={{ color: 'var(--text-dim)' }}>아직 기록이 없어요.</p>
        : (
          <>
            <Table title="역할별" head="역할" rows={data.roles.map((r) => ({ ...r, label: ROLE_NAME[r.key] ?? r.key }))} />
            <Table title="등수별" head="등수" rows={data.ranks.map((r) => ({ ...r, label: `${r.key}등` }))} />
            <Table title="게임별 상위 30개" head="게임" rows={data.games.map((r) => ({ ...r, label: r.name }))} />
          </>
        )}
    </div>
  );
}

function Table({ title, head, rows }: { title: string; head: string; rows: (StatTotal & { key: string | number; label: string })[] }) {
  return (
    <section style={{ marginBottom: 28 }}>
      <h3 style={{ fontWeight: 800, marginBottom: 8 }}>{title}</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr>{[head, '보임', '눌림', '눌린 비율', '비교'].map((h, i) => <th key={h} style={{ ...cell, textAlign: i ? 'right' : 'left', whiteSpace: 'nowrap' }}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td style={{ ...cell, textAlign: 'left' }}>{r.label}</td>
                <td style={cell}>{r.shown.toLocaleString('ko-KR')}</td>
                <td style={cell}>{r.clicked.toLocaleString('ko-KR')}</td>
                <td style={cell}>{rateText(r)}</td>
                <td style={cell}>{r.compared.toLocaleString('ko-KR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const cell: React.CSSProperties = { padding: '7px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right' };
const chip = (on: boolean): React.CSSProperties => ({ padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700, background: on ? 'var(--accent)' : 'var(--inset)', color: on ? 'var(--accent-ink)' : 'var(--text)' });
