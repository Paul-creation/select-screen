'use client';

import { MEMBERS, OUR_TIME, PHOTOS, PHOTO_ALT, PREVIEW_ONLY, STORY } from '../../lib/mission';
import { Btn, C, Cursor, fade, HEAD, Lines, NUM, Photo, Shade, useUi } from './ui';
import type { Ctx } from './state';

// 이야기 6장 — 왼쪽 1/3은 이전, 나머지는 다음. 퀴즈(2번째 장)는 답을 고른 뒤 넘어간다
export default function Story({ s, set, go, say }: Ctx) {
  const { m, z, fz } = useUi();
  const si = s.si, q = s.q, light = si === 2 || si === 4;
  const next = () => (si === 1 && q === null ? set({ q: STORY.answerIndex }) : si >= 5 ? go('team') : set({ si: si + 1 }));
  const pad = z(64, 20);
  const bottomTitle = (lines: readonly string[], size: number, bottom: number) => (
    <div style={{ position: 'relative', marginTop: 'auto', padding: `0 ${pad} ${z(bottom, bottom === 60 ? 90 : 110)}` }}>
      <div className="ms-l" style={{ ...HEAD, fontSize: z(size, 70) }}><Lines of={lines} /></div>
    </div>
  );
  const picture = (key: 'trash' | 'fire' | 'roof', pos: string, shade: string) => (<><Photo src={PHOTOS[key]} alt={PHOTO_ALT[key]} pos={pos} /><Shade bg={shade} /></>);
  return (
    <section className="ms-screen ms-screen-bare" style={{ background: si === 2 ? C.ink : si === 4 ? C.brand : undefined, color: light ? C.bg : C.ink }}>
      <div key={si} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {si === 0 && <>{picture('trash', m ? '56% 50%' : '50% 50%', fade('0deg', 2, 62))}{bottomTitle(STORY.open, 150, 60)}</>}
        {si === 1 && (
          <div style={{ padding: `${z(140, 104)} ${pad} ${z(40, 40)}` }}>
            <div key={String(q)} className={q === null ? undefined : 'ms-hit'} style={{ ...HEAD, fontSize: z(100, q === null ? 58 : 50), minHeight: m ? 130 : z(106) }}>{q === null ? STORY.question : STORY.answer}</div>
            <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: m ? '1fr 1fr' : 'repeat(4, minmax(0, 1fr))', gap: z(24, 10), marginTop: z(84, 24) }}>
              {MEMBERS.map((p, i) => (
                <button key={p.name} type="button" data-cur={q !== null && i === STORY.answerIndex ? '1' : undefined} aria-label={p.name} onClick={() => { if (q === null) set({ q: i }); }}
                  style={{ position: 'relative', zIndex: 4, height: m ? 'min(196px, 23svh)' : z(480), border: 0, borderRadius: 4, overflow: 'hidden', padding: 0, background: p.color, opacity: q === null || i === STORY.answerIndex ? 1 : 0.22 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG */}
                  <img src={p.art} alt="" style={{ position: 'absolute', left: '50%', top: z(40, 14), width: z(330, 150), maxWidth: 'none', transform: 'translateX(-50%)' }} />
                  <span style={{ position: 'absolute', left: 0, bottom: 0, background: C.bg, color: C.ink, padding: `${z(10, 6)} ${z(18, 12)}`, fontSize: fz(23, 17), fontWeight: 900 }}>{p.name}</span>
                </button>
              ))}
              {q !== null && <Cursor size={[34, 20]} out={[12, 7]} stroke={[8, 5]} />}
            </div>
          </div>
        )}
        {si === 2 && (
          <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', flex: 1, alignItems: m ? 'stretch' : 'flex-end', justifyContent: 'space-between', gap: z(40, 20), padding: `0 ${pad}` }}>
            <div className="ms-l" style={{ ...HEAD, fontSize: z(110, 58), alignSelf: m ? undefined : 'flex-start', paddingTop: z(150, 110) }}><Lines of={STORY.nightsTitle} /></div>
            <div style={{ display: 'flex', gap: z(14, 8), height: m ? 'min(430px, 51svh)' : z(720), width: m ? undefined : z(576), marginTop: m ? 'auto' : 0 }}>
              {MEMBERS.map((p, i) => (
                <div key={p.name} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: z(10) }}>
                  <b style={{ fontSize: fz(24, 17) }}>{p.name}</b>
                  <div className="ms-gr" style={{ height: `${p.nights * 7.75}%`, background: p.color === '#F4F1EA' ? C.bg : p.color, color: p.color === '#F4F1EA' ? C.ink : p.ink, animationDelay: `${0.15 + i * 0.12}s`, display: 'flex', alignItems: 'flex-end', padding: z(16, 8) }}>
                    <span style={{ ...NUM, fontSize: z(64, 38) }}>{p.nights}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {si === 3 && <>{picture('fire', '40% 50%', fade('0deg', 2, 60))}{bottomTitle(STORY.fire, 130, 60)}</>}
        {si === 4 && (
          <div style={{ padding: `${z(150, 160)} ${pad} 0` }}>
            <div style={{ fontSize: fz(26, 18), fontWeight: 700 }}>{STORY.type.desc}</div>
            <div className="ms-hit" style={{ marginTop: z(60, 64), marginLeft: z(-12, -6) }}><span style={{ ...NUM, fontSize: z(430, 142) }}>{STORY.type.time}</span></div>
            <div style={{ ...HEAD, fontSize: z(92, 54), marginTop: z(40, 24), maxWidth: m ? 300 : undefined }}>{STORY.type.name}</div>
          </div>
        )}
        {si === 5 && (
          <>
            {picture('roof', m ? '62% 50%' : '50% 40%', m ? fade('0deg', 34, 80) : fade('0deg', 16, 80))}
            <div style={{ position: 'relative', marginTop: 'auto', padding: `0 ${pad} ${z(50, 44)}` }}>
              <div className="ms-hit" style={{ marginLeft: z(-8, -4) }}><span style={{ ...NUM, fontSize: z(270, 128) }}>{OUR_TIME}</span></div>
              <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', justifyContent: 'space-between', alignItems: m ? 'stretch' : 'center', gap: z(30, 24), marginTop: z(20, 10) }}>
                <div style={{ ...HEAD, fontSize: z(52, 36), whiteSpace: 'pre-line' }}>{m ? STORY.last.replace('등인지는 ', '등인지는\n') : STORY.last}</div>
                <div style={{ position: 'relative', zIndex: 4, display: 'flex', flexDirection: m ? 'column' : 'row', gap: 12 }}>
                  <Btn onClick={() => say(PREVIEW_ONLY)}>스토리에 올리기</Btn>
                  <Btn tone="ink" onClick={() => go('team')}>우리 판 보기</Btn>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', zIndex: 4, left: z(64, 16), right: z(64, 16), top: z(24, 16), display: 'flex', gap: 6 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={{ flex: 1, height: 5, background: i <= si ? (light ? C.bg : C.ink) : light ? 'rgba(20,19,17,.28)' : 'rgba(244,241,234,.34)' }} />)}
      </div>
      <div style={{ position: 'absolute', zIndex: 4, left: z(64, 16), right: z(64, 16), top: z(46, 32), display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ background: C.bg, color: C.ink, padding: '7px 12px', fontWeight: 900, fontSize: fz(16) }}>{STORY.tag}</span>
        <button type="button" onClick={() => go('feed')} style={{ height: 44, border: 0, borderRadius: 4, background: C.bg, color: C.ink, padding: '0 16px', fontSize: fz(16), fontWeight: 900 }}>닫기</button>
      </div>
      <button type="button" aria-label="이전" onClick={() => set({ si: Math.max(0, si - 1) })} style={{ position: 'absolute', zIndex: 3, left: 0, top: 80, bottom: 0, width: '34%', border: 0, background: 'transparent' }} />
      <button type="button" aria-label="다음" onClick={next} style={{ position: 'absolute', zIndex: 3, right: 0, top: 80, bottom: 0, width: '66%', border: 0, background: 'transparent' }} />
    </section>
  );
}
