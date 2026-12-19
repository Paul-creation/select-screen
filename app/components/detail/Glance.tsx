import type { CSSProperties } from 'react';
import { gradeColor } from '../../lib/reviewGrade';
import { LARGE_LOBBY } from '../../lib/players';

// 상세 "한눈에 보기" — 3열 그리드 2줄: [Steam 평가(2칸) · 지금 동접] / [인원 · 진입장벽 · 한국어]. 데이터가 없는 칸도 숨기지 않고 "정보 없음"
// 스타일은 app/games/[id]/game-detail.css의 .gl-*
export type GlanceData = {
  reviewPercent: number | null; reviewSummary: string | null; reviewTotal: number | null;
  recentPercent: number | null; recentCount: number | null;
  current: number | null; peak: number | null;
  minPlayers: number | null; maxPlayers: number | null; playNote: string;
  barrier: string | null; barrierReason: string | null;
  korean: 'voice' | 'sub' | 'none' | null;
};

const n = (v: number) => v.toLocaleString('ko-KR');
const BARRIER_STEPS = ['낮음', '보통', '높음'] as const;
const BARRIER_COLOR: Record<string, string> = { 낮음: '#3FD68B', 보통: '#F2B544', 높음: '#FF6B5E' };

function Review({ d }: { d: GlanceData }) {
  const pct = d.reviewPercent && d.reviewPercent > 0 ? d.reviewPercent : null;
  if (pct == null) return <div className="gl-card gl-wide"><div className="gl-head"><span className="gl-label">Steam 평가</span></div><div className="gl-big gl-big-none">정보 없음</div></div>;
  const color = gradeColor(d.reviewSummary, pct);
  const gap = d.recentPercent != null ? d.recentPercent - pct : null;
  return (
    <div className="gl-card gl-wide" style={{ '--g': color } as CSSProperties}>
      <div className="gl-head">
        <span className="gl-label">Steam 평가</span>
        {d.reviewSummary && <span className="gl-pill" style={{ color, background: `${color}26` }}>{d.reviewSummary}</span>}
      </div>
      <div className="gl-rev-row">
        <span className="gl-rev-num" style={{ color }}>{pct}%</span>
        <span className="gl-recent">
          <span className="gl-recent-label">최근 30일</span>
          {d.recentPercent != null ? (
            <span className="gl-recent-line">
              <b>{d.recentPercent}%</b>
              {gap != null && gap !== 0 && <span className="gl-gap">{gap < 0 ? '▼' : '▲'} {Math.abs(gap)}%p</span>}
            </span>
          ) : <b className="gl-recent-none">정보 없음</b>}
        </span>
      </div>
      <div className="gl-bar" role="img" aria-label={`추천 ${pct}%`}><span style={{ width: `${Math.min(100, pct)}%`, background: color }} /></div>
      <div className="gl-bar-cap">
        <span>추천 {pct}%</span>
        <span>{[d.reviewTotal ? `리뷰 ${n(d.reviewTotal)}개` : '', d.recentCount ? `최근 ${n(d.recentCount)}개` : ''].filter(Boolean).join(' · ')}</span>
      </div>
    </div>
  );
}

function Live({ d }: { d: GlanceData }) {
  const cur = d.current && d.current > 0 ? d.current : null;
  if (cur == null) return <div className="gl-card"><div className="gl-head"><span className="gl-label">지금 동접</span></div><div className="gl-big gl-big-none">정보 없음</div></div>;
  const peak = d.peak && d.peak > 0 ? d.peak : null;
  const ratio = peak ? Math.min(1, cur / peak) : null;
  const rounded = ratio == null ? 0 : Math.round(ratio * 100);
  return (
    <div className="gl-card">
      <div className="gl-head"><span className="gl-label">지금 동접</span><span className="gl-live"><i aria-hidden="true" />LIVE</span></div>
      <div className="gl-big"><span className="num">{n(cur)}</span><small>명</small></div>
      {ratio != null && peak ? (
        <>
          <div className="gl-bar gl-bar-thin" role="img" aria-label={`역대 최고의 ${rounded}%`}><span style={{ width: `max(6px, ${ratio * 100}%)`, background: '#F4F1EA' }} /></div>
          <p className="gl-cap">역대 최고 {n(peak)}명의 {rounded < 1 ? '1% 미만' : `${rounded}%`}</p>
        </>
      ) : <p className="gl-cap gl-none">역대 최고 정보 없음</p>}
    </div>
  );
}

function Party({ d }: { d: GlanceData }) {
  const min = d.minPlayers && d.minPlayers > 0 ? d.minPlayers : null;
  const max = d.maxPlayers && d.maxPlayers > 0 ? d.maxPlayers : null;
  if (min == null || max == null) return <div className="gl-card"><div className="gl-head"><span className="gl-label">인원</span></div><div className="gl-big gl-big-none">정보 없음</div></div>;
  const lobby = max > LARGE_LOBBY;
  const lo = Math.min(min, max);
  const text = lobby ? `${lo}–${LARGE_LOBBY}+` : lo === max ? `${max}` : `${lo}–${max}`;
  const dots = Math.max(12, Math.min(max, LARGE_LOBBY));
  return (
    <div className="gl-card">
      <div className="gl-head"><span className="gl-label">인원</span></div>
      <div className="gl-big"><span className="num">{text}</span><small>인</small></div>
      {!lobby && (
        <div className="gl-dots" aria-hidden="true">
          {Array.from({ length: dots }, (_, i) => <i key={i} className={i + 1 >= lo && i + 1 <= max ? 'on' : ''} />)}
        </div>
      )}
      {d.playNote && <p className="gl-cap">{d.playNote}</p>}
    </div>
  );
}

function Barrier({ d }: { d: GlanceData }) {
  const step = d.barrier ? BARRIER_STEPS.indexOf(d.barrier as (typeof BARRIER_STEPS)[number]) : -1;
  if (step < 0) return <div className="gl-card"><div className="gl-head"><span className="gl-label">진입장벽</span></div><div className="gl-big gl-big-none">정보 없음</div></div>;
  const color = BARRIER_COLOR[d.barrier!];
  return (
    <div className="gl-card">
      <div className="gl-head"><span className="gl-label">진입장벽</span></div>
      <div className="gl-big gl-text" style={{ color }}>{d.barrier}</div>
      <div className="gl-steps">
        {BARRIER_STEPS.map((s, i) => (
          <span key={s} className="gl-step"><i style={i === step ? { background: color } : undefined} /><em style={i === step ? { color } : undefined}>{s}</em></span>
        ))}
      </div>
      {d.barrierReason && <p className="gl-cap gl-clamp" title={d.barrierReason}>{d.barrierReason}</p>}
    </div>
  );
}

const KO = [['voice', '음성'], ['sub', '자막'], ['none', '없음']] as const;
const KO_CAP = { voice: '한국어 음성까지 지원해요', sub: '한국어 자막으로 즐길 수 있어요', none: '한국어를 지원하지 않아요' };
function Korean({ d }: { d: GlanceData }) {
  if (!d.korean) return <div className="gl-card"><div className="gl-head"><span className="gl-label">한국어</span></div><div className="gl-big gl-big-none">정보 없음</div></div>;
  const label = KO.find(([k]) => k === d.korean)![1];
  return (
    <div className="gl-card">
      <div className="gl-head"><span className="gl-label">한국어</span></div>
      <div className="gl-big gl-text">{label}</div>
      <div className="gl-seg">
        {KO.map(([k, t]) => <span key={k} className={d.korean === k ? 'on' : ''}>{d.korean === k ? '✓ ' : ''}{t}</span>)}
      </div>
      <p className="gl-cap">{KO_CAP[d.korean]}</p>
    </div>
  );
}

export default function Glance({ data }: { data: GlanceData }) {
  return (
    <div className="gl" data-tour="stat-tiles">
      <div className="gl-grid">
        <Review d={data} />
        <Live d={data} />
        <Party d={data} />
        <Barrier d={data} />
        <Korean d={data} />
      </div>
    </div>
  );
}
