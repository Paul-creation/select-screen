'use client';

import { CHECKS, DEADLINE_LINES, DEADLINE_SHORT, DEMO_NOTE, MEMBERS, MISSIONS, OPEN_RANK, OUR_TEAM, OUR_TIME, PAST_RANK, PHOTOS, PHOTO_ALT, SEALED_RANK, STEAM_NOTE, VS_LIMIT } from '../../lib/mission';
import { Btn, C, Cursor, fade, HEAD, Lines, Nav, NUM, Photo, Shade, useUi } from './ui';
import type { Ctx } from './state';

// 미션 고르기 → 넷이 모이기 → VS → 결과 확인
export function Mission({ s, set, go }: Ctx) {
  const { m, z, fz } = useUi();
  const ms = MISSIONS[s.mi];
  const rank = ms.kind === 'past' ? PAST_RANK : ms.kind === 'current' ? (s.rv ? OPEN_RANK : SEALED_RANK) : null;
  const current = ms.kind === 'current';
  return (
    <section className="ms-screen">
      {(['peak', 'escape', null] as const).map((p, i) => (
        <div key={i} className="ms-fadein" aria-hidden={ms.photo !== p} style={{ position: 'absolute', opacity: ms.photo === p ? 1 : 0, ...(m ? { left: 0, right: 0, top: 0, height: 'min(470px, 56svh)' } : { left: p === 'escape' ? '36.8%' : '30.5%', right: 0, top: 0, bottom: 0 }) }}>
          {p ? <Photo src={PHOTOS[p]} alt={PHOTO_ALT[p]} pos={p === 'peak' ? (m ? '60% 50%' : '52% 50%') : (m ? '32% 50%' : '43% 50%')} zoom={false} /> : <div style={{ position: 'absolute', inset: 0, background: C.surface }} />}
        </div>
      ))}
      {m ? (
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 'min(474px, 56.5svh)' }}>
          <Shade bg={fade('0deg', 0, 52)} />
          <Shade bg="linear-gradient(180deg, rgba(20,19,17,.7), rgba(20,19,17,0) 25%)" />
        </div>
      ) : (<><Shade bg={fade('90deg', 37, 56)} /><Shade bg={fade('0deg', 4, 46)} /></>)}
      <Nav current="mission" go={go} />
      <div className="ms-flow" style={{ padding: m ? '0 20px' : `${z(150)} ${z(64)} ${z(16)}` }}>
        {m && <div style={{ height: 'clamp(120px, calc(100svh - 566px), 292px)', flex: 'none' }} />}
        <div key={s.mi} className="ms-l">
          <b style={{ fontSize: fz(23, 17), color: C.light }}>{ms.label}</b>
          <h1 style={{ ...HEAD, fontSize: z(132, 66), marginTop: z(12, 6), whiteSpace: 'pre-line' }}>{ms.title}</h1>
        </div>
        <div style={{ marginTop: z(22, 8), fontSize: fz(20, 15.5), lineHeight: 1.55, fontWeight: 500, whiteSpace: 'pre-line', minHeight: m ? 92 : z(62), maxWidth: m ? undefined : z(640) }}>{ms.desc}</div>
        <div style={{ marginTop: z(28, 8), display: 'flex', alignItems: 'center', gap: z(30) }}>
          {current && <Btn onClick={() => go('lobby')} w={m ? '100%' : z(270)} h={m ? '56px' : undefined}>친구들이랑 도전하기</Btn>}
          {ms.kind === 'past' && <Btn tone="ink" onClick={() => go('feed')} w={m ? '100%' : z(220)} h={m ? '56px' : undefined}>그때 기록 보기</Btn>}
          {ms.kind === 'locked' && <div style={{ height: m ? 56 : z(60), width: m ? '100%' : undefined, display: 'flex', alignItems: 'center', justifyContent: m ? 'center' : undefined, fontSize: fz(20, 18), fontWeight: 900, color: C.nav, background: m ? C.surface : undefined, borderRadius: 4 }}>아직 못 골라요</div>}
          {current && !m && <div style={{ fontSize: fz(16), lineHeight: 1.5, fontWeight: 700 }}><Lines of={DEADLINE_LINES} /></div>}
        </div>
        <div style={{ marginTop: m ? 20 : 'auto', paddingTop: m ? 0 : z(20), display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: z(40) }}>
          <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: m ? 'repeat(4, minmax(0, 1fr))' : `repeat(4, ${z(212)})`, gap: z(20, 10), width: m ? '100%' : undefined }}>
            {MISSIONS.map((x, i) => (
              <div key={i}>
                <button type="button" data-cur={s.mi === i ? '1' : undefined} aria-pressed={s.mi === i} aria-label={x.thumbLabel} onClick={() => set({ mi: i })} style={{ display: 'block', width: '100%', height: z(120, 58), border: 0, borderRadius: 4, overflow: 'hidden', padding: 0, background: C.open, position: 'relative' }}>
                  {x.thumb ? <Photo src={x.thumb} pos={i === 0 ? '55% 50%' : '45% 50%'} zoom={false} /> : <span style={{ ...NUM, lineHeight: 1, fontSize: z(50, 28), color: '#6E6A60' }}>?</span>}
                </button>
                {!m && <div style={{ marginTop: z(14), fontSize: fz(15), fontWeight: 700, color: s.mi === i ? C.ink : C.muted }}>{x.thumbLabel}</div>}
              </div>
            ))}
            <Cursor size={[26, 16]} out={[11, 7]} stroke={[6, 4]} />
          </div>
          {!m && rank && <RankTable rank={rank} />}
        </div>
        {m && current && <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.55, fontWeight: 700 }}>{DEADLINE_SHORT}</div>}
        <p style={{ margin: 0, marginTop: m ? 'auto' : z(8), paddingTop: m ? 10 : 0, fontSize: m ? 12 : fz(13), lineHeight: 1.4, color: C.nav }}>{DEMO_NOTE}</p>
      </div>
    </section>
  );
}

function RankTable({ rank }: { rank: typeof PAST_RANK }) {
  const { z, fz } = useUi();
  return (
    <div style={{ width: z(336), flex: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: z(9) }}><b style={{ fontSize: fz(20) }}>{rank.head}</b><span style={{ fontSize: fz(15) }}>{rank.sub}</span></div>
      {rank.rows.map(([k, t, v]) => (
        <div key={t} style={{ display: 'grid', gridTemplateColumns: `${z(34)} minmax(0, 1fr) auto`, alignItems: 'baseline', gap: z(8), padding: `${z(7)} 0`, lineHeight: 1.25, borderTop: '1px solid rgba(244,241,234,.28)' }}>
          <b style={{ color: C.light, fontSize: fz(18) }}>{k}</b><b style={{ fontSize: fz(18) }}>{t}</b><span style={{ fontFamily: 'var(--font-num)', fontWeight: 900, fontSize: fz(27), letterSpacing: '-0.05em' }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

// 캐릭터 네 칸 — 기울어진 띠
export function Crew({ tiles, art }: { tiles: { bg: string; filter?: string }[]; art: { top: string; w: string; left?: string[] } }) {
  return (
    <>
      {MEMBERS.map((p, i) => (
        <div key={p.name} className="ms-u" style={{ flex: 1, position: 'relative', overflow: 'hidden', transform: 'skewX(-8deg)', background: tiles[i].bg, animationDelay: `${0.1 + i * 0.06}s` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG */}
          <img src={p.art} alt="" style={{ position: 'absolute', left: art.left?.[i] ?? '50%', top: art.top, width: art.w, maxWidth: 'none', transform: 'translateX(-50%) skewX(8deg)', filter: tiles[i].filter }} />
        </div>
      ))}
    </>
  );
}

export function Lobby({ s, set, go }: Ctx) {
  const { m, z, fz } = useUi();
  const tiles = [{ bg: C.brand }, { bg: C.ink }, { bg: s.on ? C.light : C.open, filter: s.on ? undefined : 'brightness(0)' }, { bg: C.deep }];
  const status = (i: number) => (i === 2 && !s.on ? { t: '아직 안 왔어요', c: C.ink } : { t: '준비됐어요', c: C.light });
  return (
    <section className="ms-screen">
      <Nav current="mission" go={go} />
      <div style={m ? { display: 'flex', gap: 5, height: 'min(350px, 41.5svh)', margin: '70px -29px 0', flex: 'none' } : { display: 'flex', gap: z(10), height: z(670), margin: `0 ${z(-51)}`, flex: 'none' }}>
        <Crew tiles={tiles} art={{ top: m ? '4%' : '13%', w: z(409, 201), left: m ? undefined : ['56%', '50.8%', '49.1%', '43.76%'] }} />
      </div>
      {!m && <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: z(130), background: fade('180deg', 0, 100) }} />}
      <div className="ms-flow" style={{ position: 'relative', padding: m ? '32px 20px 0' : `${z(20)} ${z(64)} ${z(30)}` }}>
        <div style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(4, minmax(0, 1fr))', gap: m ? 1 : z(32) }}>
          {MEMBERS.map((p, i) => (
            <div key={p.name} data-cur={!s.on && i === 2 ? '1' : undefined} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: m ? 43 : z(40), borderTop: m ? `1px solid ${C.line}` : undefined }}>
              <span style={{ fontSize: fz(30, 18), fontWeight: 900, letterSpacing: '-0.04em' }}>{p.name}</span>
              <b style={{ fontSize: fz(17, 16), color: status(i).c }}>{status(i).t}</b>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', alignItems: m ? 'stretch' : 'center', justifyContent: 'space-between', gap: z(30, 14), marginTop: z(36, 14) }}>
          <div key={String(s.on)} className={s.on ? 'ms-hit' : undefined} style={{ ...HEAD, fontSize: z(62, 42) }}>{s.on ? '넷 다 모였어요' : '현우만 오면 시작'}</div>
          {!m && <div style={{ marginLeft: 'auto', fontSize: fz(15), lineHeight: 1.55, fontWeight: 500, color: C.nav }}><Lines of={STEAM_NOTE} /></div>}
          <div data-cur={s.on ? '1' : undefined} style={{ flex: 'none' }}>
            {s.on ? <Btn onClick={() => go('vs')} w={m ? '100%' : z(268)}>시작</Btn> : <Btn tone="ink" onClick={() => set({ on: true })} w={m ? '100%' : z(268)}>현우 부르기</Btn>}
          </div>
        </div>
      </div>
      {!m && <Cursor size={[22, 22]} out={[11, 11]} stroke={[5, 5]} />}
    </section>
  );
}

export function Versus({ go }: Ctx) {
  const { m, z } = useUi();
  const tiles = [{ bg: C.brand }, { bg: C.ink }, { bg: C.light }, { bg: C.deep }];
  const vs = <span style={{ display: 'inline-block', transform: 'skewX(-8deg)' }}>VS</span>;
  const big = { fontFamily: 'var(--font-num)', fontWeight: 900, lineHeight: 1, letterSpacing: '-0.09em', textAlign: 'center' as const };
  const art = { top: m ? '12%' : '20%', w: z(348, 198) };
  const right = <Photo src={PHOTOS.jail} alt={PHOTO_ALT.jail} pos={m ? '48% 30%' : '47% 50%'} zoom={false} />;
  if (m) return (
    <section className="ms-screen ms-screen-bare">
      <div className="ms-l" style={{ position: 'relative', height: 'min(372px, 44svh)', overflow: 'hidden', clipPath: 'polygon(0 0, 100% 0, 100% 84%, 0 100%)', flex: 'none' }}>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: -30, right: -30, display: 'flex', gap: 5 }}><Crew tiles={tiles} art={art} /></div>
      </div>
      <div className="ms-hit" style={{ ...big, position: 'relative', zIndex: 2, fontSize: 112, marginTop: -20 }}>{vs}</div>
      <div style={{ position: 'relative', flex: 1, minHeight: 300, marginTop: -24, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0 20px 22px' }}>
        <div className="ms-r" style={{ position: 'absolute', inset: 0, clipPath: 'polygon(0 15%, 100% 0, 100% 100%, 0 100%)' }}>{right}<Shade bg={fade('0deg', 20, 74)} /></div>
        <div style={{ position: 'relative' }}>
          <div style={{ ...HEAD, fontSize: 32 }}>{OUR_TEAM}</div>
          <span style={{ ...NUM, fontSize: 76, margin: '8px 0 28px' }}>{VS_LIMIT}</span>
          <Btn onClick={() => go('check')} w="100%">끝났어요, 결과 보기</Btn>
        </div>
      </div>
    </section>
  );
  return (
    <section className="ms-screen ms-screen-bare">
      <div className="ms-l" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '45.8%', overflow: 'hidden', clipPath: 'polygon(0 0, 100% 0, 80.8% 100%, 0 100%)' }}>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: z(-77), right: 0, display: 'flex', gap: z(8) }}><Crew tiles={tiles} art={art} /></div>
      </div>
      <div className="ms-r" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '45.2%', clipPath: 'polygon(19.5% 0, 100% 0, 100% 100%, 0 100%)' }}>{right}</div>
      <Shade bg={fade('0deg', 8, 42)} />
      <div className="ms-hit" style={{ ...big, position: 'absolute', left: 0, right: 0, top: '33%', fontSize: z(215), pointerEvents: 'none' }}>{vs}</div>
      <div style={{ position: 'relative', marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'end', gap: z(30), padding: `0 ${z(64)} ${z(50)}` }}>
        <div style={{ ...HEAD, fontSize: z(76), whiteSpace: 'nowrap' }}>{OUR_TEAM}</div>
        <Btn onClick={() => go('check')} w={z(270)}>끝났어요, 결과 보기</Btn>
        <span style={{ ...NUM, fontSize: z(140), justifySelf: 'end' }}>{VS_LIMIT}</span>
      </div>
    </section>
  );
}

export function Check({ s, set, go }: Ctx) {
  const { m, z, fz } = useUi();
  const box = (id: 'k1' | 'k2' | 'k3', label: string) => (
    <label htmlFor={id} style={{ display: 'flex', alignItems: 'center', gap: z(10), minHeight: m ? 42 : z(42), fontSize: fz(16), fontWeight: 700 }}>
      <input id={id} type="checkbox" checked={s[id]} onChange={() => set({ [id]: !s[id] })} style={{ width: 22, height: 22, margin: 0, flex: 'none', accentColor: 'var(--brand)' }} />{label}
    </label>
  );
  const list = (
    <div>
      {CHECKS.map(([head, sub]) => (
        <div key={head} style={{ display: 'flex', gap: z(14), alignItems: 'flex-start', padding: `${z(13, 10)} 0`, borderTop: '1px solid rgba(244,241,234,.3)' }}>
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" style={{ flex: 'none' }}><path d="M3 12.5l6 6L21 6" fill="none" stroke="var(--brand)" strokeWidth="4" /></svg>
          <div><b style={{ fontSize: fz(19, 17) }}>{head}</b><div style={{ fontSize: fz(16, 15), color: C.nav, lineHeight: 1.5 }}>{sub}</div></div>
        </div>
      ))}
    </div>
  );
  return (
    <section className="ms-screen">
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, ...(m ? { height: 'min(400px, 47svh)' } : { bottom: 0 }) }}>
        <Photo src={PHOTOS.roof} alt={PHOTO_ALT.roof} pos={m ? '62% 50%' : '50% 40%'} />
        <Shade bg={m ? fade('0deg', 12, 70) : fade('0deg', 20, 78)} />
        {!m && <Shade bg="linear-gradient(90deg, rgba(20,19,17,.5), rgba(20,19,17,0) 60%)" />}
      </div>
      <Nav current="mission" go={go} />
      <div className="ms-flow" style={{ position: 'relative', padding: m ? '0 20px' : `${z(150)} ${z(64)} ${z(36)}` }}>
        {m && <div style={{ height: 'clamp(150px, calc(100svh - 608px), 236px)', flex: 'none' }} />}
        <div className="ms-hit" style={{ marginLeft: z(-8, -4) }}><span style={{ ...NUM, fontSize: z(330, 128) }}>{OUR_TIME}</span></div>
        <div style={{ ...HEAD, fontSize: z(50, 31), marginTop: z(30, 10) }}>금고 털기 성공</div>
        <div style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : `${z(560)} ${z(300)} ${z(340)}`, justifyContent: 'space-between', alignItems: 'start', gap: z(30, 8), marginTop: m ? 14 : 'auto', paddingTop: m ? 0 : z(24) }}>
          {list}
          <div>{box('k1', '같이 한 친구들도 올려도 된대요')}{!m && box('k2', '만 14세 이상이에요')}{box('k3', '인스타에 소개해도 돼요 (선택)')}</div>
          <div>
            {!m && <><label htmlFor="say" style={{ display: 'block', fontSize: fz(16), fontWeight: 900, marginBottom: z(7) }}>한마디</label>
              <input id="say" value={s.say} onChange={(e) => set({ say: e.target.value.slice(0, 30) })} style={{ boxSizing: 'border-box', width: '100%', height: `max(44px, ${z(54)})`, border: `1px solid ${C.field}`, borderRadius: 4, background: C.bg, color: C.ink, fontSize: fz(17), padding: `0 ${z(14)}`, marginBottom: z(48) }} /></>}
            <Btn onClick={() => go('story')} w="100%">올리고 이야기 보기</Btn>
            {!m && <div style={{ marginTop: z(16), fontSize: fz(15), lineHeight: 1.55, fontWeight: 500, color: C.nav }}>몇 등인지는 일요일 밤 9시에 열려요.<br />실패해도 올릴 수 있어요.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

