'use client';

import { BOARD_NOTE, BOARD_START_DAY, BOARD_TITLE, DRAW, ME_NAME, MEMBERS, NIGHT_LINES, OTHER_TEAMS, OUR_NIGHTS, OUR_TIME, PHOTOS, PHOTO_ALT, PODIUM, POSTS, postImage, PREVIEW_ONLY, REACTIONS, SEALED, SUCCESS_DAY } from '../../lib/mission';
import { Btn, C, Cursor, fade, HEAD, Lines, Logo, Nav, NUM, Photo, Shade, useUi } from './ui';
import type { Ctx } from './state';

// 도전 기록 · 우리 판 · 일요일 발표. 발표를 열기 전(s.rv === false)에는 다른 팀의 시간·순위를 그리지 않는다
export function Feed({ s, set, go, say }: Ctx) {
  const { m, z, fz } = useUi();
  const ids = s.filter === '성공' ? POSTS.filter((p) => p.time) : s.filter === '최신' ? [...POSTS].reverse() : POSTS;
  const po = ids.find((p) => p.id === s.post) ?? ids[0];
  const result = po.time
    ? (s.rv ? <span style={{ ...NUM, fontSize: z(104, 50), color: C.light }}>{po.time}</span> : <div style={{ ...HEAD, fontSize: z(62, 32), color: C.light }}>성공</div>)
    : <div style={{ ...HEAD, fontSize: z(62, 32), color: C.nav }}>실패</div>;
  const send = () => { const t = s.draft.trim(); if (t) set({ draft: '', add: { ...s.add, [po.id]: [...(s.add[po.id] || []), [ME_NAME, t]] } }); };
  const filters = (
    <div style={{ display: 'flex', gap: z(22, 18) }}>
      {['인기', '최신', '성공'].map((t) => <button key={t} type="button" onClick={() => set({ filter: t })} aria-pressed={s.filter === t} style={{ minHeight: 44, border: 0, background: 'none', padding: 0, color: s.filter === t ? C.ink : C.muted, fontSize: fz(19, 16), fontWeight: 900 }}>{t}</button>)}
    </div>
  );
  const grid = (
    <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: z(16, 13) }}>
      {ids.map((p) => (
        <button key={p.id} type="button" data-cur={p.id === po.id ? '1' : undefined} aria-label={p.team} onClick={() => set({ post: p.id, draft: '' })} style={{ position: 'relative', height: z(98, 70), border: 0, borderRadius: 4, overflow: 'hidden', padding: 0, background: C.open }}>
          <Photo src={postImage(p.id)} pos="50% 50%" zoom={false} style={{ opacity: p.id === po.id ? 1 : 0.62 }} />
          {p.time && <span style={{ position: 'absolute', left: 0, bottom: 0, background: C.brand, color: C.bg, fontFamily: 'var(--font-num)', fontWeight: 900, fontSize: fz(16, 14), letterSpacing: '-0.04em', padding: '2px 7px' }}>{s.rv ? p.time : '성공'}</span>}
        </button>
      ))}
      <Cursor size={[22, 16]} out={[9, 6]} stroke={[5, 4]} />
    </div>
  );
  const reactions = (
    <div style={{ display: 'flex', gap: 8 }}>
      {REACTIONS.map(([t, w], i) => {
        const key = `${po.id}-${i}`, on = !!s.rx[key];
        return <button key={t} type="button" aria-pressed={on} onClick={() => set({ rx: { ...s.rx, [key]: !on } })} style={{ flex: 1, height: m ? 44 : `max(40px, ${z(46)})`, border: 0, borderRadius: 4, background: on ? C.ink : C.open, color: on ? C.bg : C.ink, fontSize: fz(17, 15), fontWeight: 900, whiteSpace: 'nowrap' }}>{t} {Math.round(po.base * w) + (on ? 1 : 0)}</button>;
      })}
    </div>
  );
  const picture = (
    <>
      <Photo key={po.id} src={postImage(po.id)} alt={po.cap} pos={`${po.focus} 50%`} zoom={false} />
      <Shade bg={m ? fade('0deg', 8, 66) : fade('0deg', 3, 52)} />
      <Shade bg={`linear-gradient(180deg, rgba(20,19,17,.85), rgba(20,19,17,0) ${m ? 22 : 18}%)`} />
    </>
  );
  const name = <div><div style={{ ...HEAD, fontSize: z(84, 46) }}>{po.team}</div><div style={{ fontSize: fz(23, 16), fontWeight: 700, marginTop: z(12, 6) }}>{po.cap}</div></div>;
  if (m) return (
    <section className="ms-screen">
      <Nav current="feed" go={go} />
      <div style={{ position: 'relative', height: 'min(374px, 44svh)', flex: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, padding: '0 20px 18px' }}>
        <div style={{ position: 'absolute', inset: '0 0 -46px', clipPath: 'polygon(0 0, 100% 0, 100% 90%, 0 100%)' }}>{picture}</div>
        <div style={{ position: 'relative' }}>{name}</div>
        <div style={{ position: 'relative', flex: 'none' }}>{result}</div>
      </div>
      <div style={{ position: 'relative', padding: '0 20px' }}>
        {reactions}
        <div style={{ margin: '12px 0 12px' }}>{filters}</div>
        {grid}
      </div>
    </section>
  );
  const comments = [...po.comments, ...(s.add[po.id] || [])].reverse();
  return (
    <section className="ms-screen">
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '60.4%', clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)' }}>{picture}</div>
      <Nav current="feed" go={go} />
      <div style={{ position: 'absolute', left: z(64), bottom: z(48), maxWidth: '48%' }}>{name}<div style={{ marginTop: z(40) }}>{result}</div></div>
      <div style={{ position: 'relative', marginLeft: 'auto', width: z(476), padding: `${z(92)} ${z(48)} ${z(20)} 0` }}>
        <div style={{ fontSize: fz(16), fontWeight: 700, color: C.light, height: z(32), visibility: s.rv ? 'hidden' : undefined }}>기록은 일요일 밤 9시에 열려요</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: z(24) }}><div style={{ ...HEAD, fontSize: z(46) }}>도전 기록</div>{filters}</div>
        {grid}
        <div style={{ marginTop: z(38) }}>{reactions}</div>
        <div style={{ height: z(104), overflowY: 'auto', margin: `${z(12)} 0 ${z(10)}` }}>
          {comments.map(([n, t], i) => <div key={i} style={{ padding: `${z(9)} 0`, borderTop: `1px solid ${C.line}`, fontSize: fz(16), lineHeight: 1.45 }}><b>{n}</b> <span style={{ color: C.nav }}>{t}</span></div>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: 'flex', gap: 8 }}>
          <input aria-label="댓글" placeholder="한마디 남기기" value={s.draft} onChange={(e) => set({ draft: e.target.value.slice(0, 60) })} style={{ flex: 1, minWidth: 0, height: `max(40px, ${z(48)})`, boxSizing: 'border-box', border: `1px solid ${C.field}`, borderRadius: 4, background: C.bg, color: C.ink, fontSize: fz(16), padding: `0 ${z(13)}` }} />
          <Btn tone="ink" onClick={send} h={`max(40px, ${z(48)})`} fs={fz(16)} style={{ padding: `0 ${z(18)}` }}>남기기</Btn>
        </form>
        <div style={{ display: 'flex', gap: 8, marginTop: z(10) }}>
          <Btn onClick={() => say(PREVIEW_ONLY)} h={`max(42px, ${z(52)})`} fs={fz(17)} style={{ flex: 1 }}>친구한테 보내기</Btn>
          <Btn tone="ink" onClick={() => go('lobby')} h={`max(42px, ${z(52)})`} fs={fz(17)} style={{ flex: 1 }}>우리도 도전</Btn>
        </div>
      </div>
    </section>
  );
}

export function Team({ s, set, go, say }: Ctx) {
  const { m, z, fz } = useUi();
  const who = MEMBERS.filter((_, p) => OUR_NIGHTS[p][s.d] === '1').map((x) => x.name);
  const msg = NIGHT_LINES[s.d] || (who.length === 0 ? '아무도 안 왔어요' : who.length === 1 ? `${who[0]} 혼자 왔어요` : `${['', '', '둘이', '셋이'][who.length]} 왔는데 못 털었어요`);
  const day = (d: number) => BOARD_START_DAY + d;
  const week = (d: number) => '월화수목금토일'[d % 7];
  const days = Array.from({ length: 14 }, (_, d) => d);
  const cell = (d: number, p: number) => (d === SUCCESS_DAY ? C.ink : OUR_NIGHTS[p][d] === '1' ? C.brand : C.surface);
  const tabs = (
    <div style={{ position: 'absolute', zIndex: 7, right: z(64, 20), top: z(20, 16), display: 'flex', gap: z(26, 16) }}>
      {['우리 팀', '다른 팀'].map((t, i) => <button key={t} type="button" onClick={() => set({ gv: i })} aria-pressed={s.gv === i} style={{ minHeight: 44, border: 0, background: 'none', padding: 0, fontSize: fz(18, 15), fontWeight: 900, color: s.gv === i ? C.ink : C.muted }}>{t}</button>)}
    </div>
  );
  const face = (p: (typeof MEMBERS)[number]) => (
    <div style={{ width: m ? '100%' : z(72), height: z(72, 46), overflow: 'hidden', borderRadius: 4, background: p.color, position: 'relative', flex: 'none' }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG */}
      <img src={p.art} alt={m ? p.name : ''} style={{ position: 'absolute', left: '50%', top: m ? '-42%' : '-30%', width: z(79, 63), maxWidth: 'none', transform: 'translateX(-50%)' }} />
    </div>
  );
  const dayButton = (d: number) => (
    <button type="button" aria-label={`${day(d)}일 ${week(d)}요일 밤 보기`} aria-pressed={s.d === d} onClick={() => set({ d })} style={{ border: 0, background: 'none', padding: 0, height: '100%', width: '100%', textAlign: m ? 'left' : 'center', fontFamily: 'var(--font-num)', fontWeight: 900, fontSize: fz(19, 15), color: s.d === d ? C.ink : C.muted }}>{day(d)}</button>
  );
  if (s.gv === 1) return (
    <section className="ms-screen">
      <Nav current="team" go={go} />{tabs}
      <div className="ms-flow" style={{ padding: m ? '62px 20px 0' : `${z(112)} ${z(64)} ${z(30)}` }}>
        <h1 style={{ ...HEAD, fontSize: z(100, 40), maxWidth: m ? 260 : undefined }}>다들 이렇게 덤볐어요</h1>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${m ? 2 : 4}, minmax(0, 1fr))`, gap: m ? '18px 18px' : `${z(34)} ${z(32)}`, marginTop: z(38, 18) }}>
          {OTHER_TEAMS.slice(0, m ? 10 : 12).map((t) => (
            <div key={t.team} style={{ maxWidth: m ? undefined : z(304) }}>
              <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(14, minmax(0, 1fr))', gap: z(4, 2) }}>
                {[0, 1, 2, 3].flatMap((p) => days.map((d) => <span key={`${p}-${d}`} style={{ aspectRatio: '1', borderRadius: 2, background: t.success?.[0] === d ? C.ink : t.nights[p * 14 + d] === '1' ? C.brand : C.open }} />))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: z(12, 7), fontSize: fz(19, 15), fontWeight: 900 }}><span>{t.team}</span><span style={{ color: t.success ? C.ink : C.muted }}>{t.success ? (s.rv ? t.success[1] : '성공') : '실패'}</span></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
  return (
    <section className="ms-screen">
      <Nav current="team" go={go} />{tabs}
      <div className="ms-flow" style={{ padding: m ? '62px 20px 0' : `${z(112)} ${z(64)} ${z(36)}` }}>
        <h1 style={{ ...HEAD, fontSize: z(100, 38), maxWidth: m ? 260 : undefined }}>{BOARD_TITLE}</h1>
        {!m && <div style={{ marginTop: z(16), fontSize: fz(18), lineHeight: 1.55, fontWeight: 500, color: C.nav }}>{BOARD_NOTE}</div>}
        <div style={{ position: 'relative', marginTop: z(44, 12) }}>
          {m ? (
            <div style={{ display: 'grid', gridTemplateColumns: '37px repeat(4, minmax(0, 1fr))', gridTemplateRows: '46px repeat(14, minmax(25px, 1fr))', gap: '6px 7px', height: 'clamp(480px, calc(100svh - 354px), 486px)' }}>
              {MEMBERS.map((p, i) => <div key={p.name} style={{ gridColumn: i + 2, gridRow: 1 }}>{face(p)}</div>)}
              {days.map((d) => <div key={d} style={{ gridColumn: 1, gridRow: d + 2 }}>{dayButton(d)}</div>)}
              {days.flatMap((d) => MEMBERS.map((_, p) => <span key={`${d}-${p}`} onClick={() => set({ d })} style={{ gridColumn: p + 2, gridRow: d + 2, borderRadius: 3, background: cell(d, p) }} />))}
              <span data-cur="1" style={{ gridColumn: '2 / 6', gridRow: s.d + 2, pointerEvents: 'none' }} />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: `${z(156)} repeat(14, ${z(72)})`, gridTemplateRows: `${z(26)} repeat(4, ${z(72)})`, gap: z(10) }}>
              {MEMBERS.map((p, i) => <div key={p.name} style={{ gridColumn: 1, gridRow: i + 2, display: 'flex', alignItems: 'center', gap: z(12) }}>{face(p)}<b style={{ fontSize: fz(22), fontWeight: 900, whiteSpace: 'nowrap' }}>{p.name}</b></div>)}
              {days.map((d) => <div key={d} style={{ gridColumn: d + 2, gridRow: 1 }}>{dayButton(d)}</div>)}
              {days.flatMap((d) => MEMBERS.map((_, p) => <span key={`${d}-${p}`} onClick={() => set({ d })} style={{ gridColumn: d + 2, gridRow: p + 2, borderRadius: 4, background: cell(d, p), cursor: 'pointer' }} />))}
              <span data-cur="1" style={{ gridColumn: s.d + 2, gridRow: '2 / 6', pointerEvents: 'none' }} />
            </div>
          )}
          <Cursor size={[26, 13]} out={[10, 5]} stroke={[6, 4]} />
        </div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', justifyContent: 'space-between', alignItems: m ? 'stretch' : 'flex-end', gap: z(30, 10), marginTop: m ? 12 : 'auto', paddingTop: m ? 0 : z(24) }}>
          <div>
            <b style={{ fontSize: fz(20, 15), color: C.light }}>1월 {day(s.d)}일 {week(s.d)}요일 밤</b>
            <div style={{ ...HEAD, fontSize: z(54, 21), marginTop: z(8, 2) }}>{msg}</div>
          </div>
          <div style={{ display: 'flex', gap: z(12, 10), flex: 'none' }}>
            <Btn tone="ink" onClick={() => say(PREVIEW_ONLY)} h={m ? '54px' : undefined} fs={fz(19, 17)} style={{ flex: m ? 1 : undefined }}>{m ? '자랑하기' : '이 판 자랑하기'}</Btn>
            <Btn onClick={() => go('rev')} h={m ? '54px' : undefined} fs={fz(19, 17)} style={{ flex: m ? 1.5 : undefined }}>일요일 발표 보기</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Reveal(ctx: Ctx) {
  const { s, set, go, draw } = ctx;
  const { m, z, fz } = useUi();
  if (s.rr === 0) {
    const ours = m ? 1 : 2;
    const cards = m ? ['robot', 'cat', 'tv'] : ['robot', 'tv', 'cat', 'knight', 'robot', 'tv'];
    const button = <Btn onClick={() => set({ rr: 1 })} w={m ? '100%' : z(250)} h={m ? '54px' : undefined}>일요일로 가보기</Btn>;
    return (
      <section className="ms-screen">
        <Nav current="rev" go={go} />
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: z(40, 14), padding: m ? '80px 20px 0' : `${z(120)} ${z(64)} 0` }}>
          <h1 style={{ ...HEAD, fontSize: z(128, 54) }}><Lines of={SEALED.title} /></h1>
          <div style={{ width: m ? '100%' : z(416), flex: 'none', paddingTop: z(12, 0) }}>
            <b style={{ fontSize: fz(20, 16), color: C.light }}>결과 발표</b>
            <div style={{ ...HEAD, fontSize: z(52, 36), margin: `${z(8, 4)} 0 ${z(18, 10)}` }}>{SEALED.when}</div>
            <div style={{ fontSize: fz(18, 15.5), lineHeight: 1.55, fontWeight: 500 }}><Lines of={SEALED.desc} /></div>
            {!m && <div style={{ marginTop: z(26) }}>{button}</div>}
          </div>
        </div>
        <div style={{ position: 'relative', marginTop: 'auto', paddingTop: z(20, 16) }}>
          <div style={{ display: 'flex', gap: z(14, 8), margin: `0 ${z(-12, -16)}`, height: m ? 'clamp(140px, calc(100svh - 548px), 260px)' : z(350) }}>
            {cards.map((c, i) => (
              <div key={i} style={{ flex: 1, position: 'relative', overflow: 'hidden', transform: 'skewX(-8deg)', background: i === ours ? C.brand : C.open }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG */}
                <img src={`/mission/${c}.svg`} alt="" style={{ position: 'absolute', left: '50%', top: z(84, 66), width: z(236, 150), maxWidth: 'none', transform: 'translateX(-50%) skewX(8deg)', filter: i === ours ? undefined : 'brightness(0)' }} />
                <div style={{ position: 'absolute', left: z(34, 26), top: z(24, 20), transform: 'skewX(8deg)', color: i === ours ? C.bg : C.field }}><span style={{ ...NUM, fontSize: z(50, 31) }}>{i === ours ? OUR_TIME : '??:??'}</span></div>
                {i === ours && !m && <span style={{ position: 'absolute', left: '50%', bottom: z(12), transform: 'translateX(-50%) skewX(8deg)', whiteSpace: 'nowrap', background: C.bg, color: C.ink, padding: '7px 12px', fontSize: fz(17), fontWeight: 900 }}>우리 팀만 보여요</span>}
              </div>
            ))}
          </div>
          {m && <div style={{ padding: '14px 20px 0' }}><div style={{ fontSize: 15, fontWeight: 500, color: C.nav, marginBottom: 10 }}>지금은 우리 팀 기록만 보여요.</div>{button}</div>}
        </div>
      </section>
    );
  }
  const logo = !m && <div style={{ position: 'absolute', zIndex: 6, left: z(64), top: z(26) }}><Logo /></div>;
  if (s.rr <= PODIUM.length) {
    const p = PODIUM[s.rr - 1];
    const first = s.rr === PODIUM.length;
    return (
      <section key={s.rr} className="ms-screen ms-screen-bare">
        <Photo src={PHOTOS[p.photo]} alt={PHOTO_ALT[p.photo]} pos={`${p.focus} 50%`} />
        <Shade bg={`linear-gradient(0deg, var(--bg-top) ${m ? 34 : 12}%, rgba(20,19,17,.1) 78%)`} />
        {logo}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1, padding: m ? '76px 20px 28px' : `${z(104)} ${z(64)} ${z(46)}` }}>
          <div className="ms-l" style={{ ...HEAD, fontSize: z(150, 78) }}>{p.rank}</div>
          <div className="ms-hit" style={{ marginTop: 'auto', marginLeft: z(-10, -6) }}><span style={{ ...NUM, fontSize: z(330, 134) }}>{p.time}</span></div>
          <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', alignItems: m ? 'stretch' : 'flex-end', justifyContent: 'space-between', gap: z(30, 14), marginTop: z(20, 12) }}>
            <div style={{ position: 'relative', alignSelf: 'flex-start', padding: `4px ${z(12)}`, marginLeft: z(-6, 0) }}>
              <span data-cur={first ? '1' : undefined} style={{ ...HEAD, display: 'inline-block', fontSize: z(70, 42), padding: '2px 8px', marginLeft: -8 }}>{p.team}</span>
              {first && <Cursor size={[26, 18]} out={[8, 8]} stroke={[7, 5]} />}
            </div>
            <div style={{ marginLeft: m ? 0 : 'auto', fontSize: fz(22, 17), fontWeight: 700, paddingBottom: z(16, 30) }}>{p.line}</div>
            <Btn onClick={() => set({ rr: s.rr + 1, rv: s.rv || first })} w={m ? '100%' : z(230)}>{p.next}</Btn>
          </div>
        </div>
        <div className="ms-wp" aria-hidden="true" />
      </section>
    );
  }
  return (
    <section className="ms-screen ms-screen-bare">
      {logo}
      <div className="ms-flow" style={{ padding: m ? '74px 20px 28px' : `${z(112)} ${z(64)} ${z(76)}` }}>
        <div key={String(s.dd)} className={s.dd ? 'ms-hit' : undefined}><h1 style={{ ...HEAD, fontSize: z(92, 46) }}>{m ? <Lines of={s.dd ? DRAW.winnerTitle : DRAW.title} /> : (s.dd ? DRAW.winnerTitle : DRAW.title).join(' ')}</h1></div>
        <div style={{ marginTop: z(22, 10), fontSize: fz(20, 15), lineHeight: 1.55, fontWeight: s.dd ? 700 : 500, color: s.dd ? C.ink : C.nav }}>{m ? <Lines of={s.dd ? DRAW.winnerDesc : DRAW.desc} /> : (s.dd ? DRAW.winnerDesc : DRAW.desc).join(' ')}</div>
        <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${m ? 2 : 4}, minmax(0, 1fr))`, gap: z(16, 8), marginTop: z(54, 16) }}>
          {DRAW.teams.map((t, i) => {
            const win = s.dd && i === DRAW.winner;
            return (
              <div key={t} data-cur={s.di === i ? '1' : undefined} style={{ height: m ? 58 : z(112), borderRadius: 4, background: win ? C.ink : C.open, color: win ? C.bg : i === 0 ? C.field : C.ink, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${z(24, 13)}`, fontWeight: 900, letterSpacing: '-0.04em', fontSize: fz(28, 17) }}>
                <span>{t}</span>{i === 0 && <span style={{ fontSize: fz(17, 14), letterSpacing: 0 }}>1등</span>}
              </div>
            );
          })}
          <Cursor size={[26, 13]} out={[10, 5]} stroke={[6, 4]} />
        </div>
        <div style={{ marginTop: 'auto', paddingTop: z(20, 18) }}>
          {s.dd ? <Btn onClick={() => go('rate')} w={m ? '100%' : z(270)}>이 게임, 또 할래요?</Btn> : <Btn onClick={draw} w={m ? '100%' : z(230)}>뽑기</Btn>}
        </div>
      </div>
    </section>
  );
}
