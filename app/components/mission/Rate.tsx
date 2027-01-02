'use client';

import { FRIEND_ANSWERS, GAME_NAME, MOODS, PHOTOS, PHOTO_ALT, PREVIEW_ONLY, SCORE } from '../../lib/mission';
import { Btn, C, Cursor, fade, HEAD, Nav, NUM, Photo, Shade, useUi } from './ui';
import { Crew } from './Challenge';
import type { Ctx } from './state';

// CONTINUE? → 친구들 답 → 점수
export function Rate({ s, set, go }: Ctx) {
  const { m, z, fz } = useUi();
  const answers = (
    <div style={{ position: 'relative', display: 'flex', flexDirection: m ? 'column' : 'row', gap: z(24, 14) }}>
      {['네, 또 해요', '한 번이면 됐어요'].map((t, i) => (
        <button key={t} type="button" data-cur={s.y === i ? '1' : undefined} aria-pressed={s.y === i} onClick={() => set({ y: i })} style={{ width: m ? '100%' : z(400), height: z(116, 74), border: 0, borderRadius: 4, background: s.y === i ? C.ink : C.open, color: s.y === i ? C.bg : C.ink, fontSize: fz(36, 26), fontWeight: 900, letterSpacing: '-0.045em' }}>{t}</button>
      ))}
      <Cursor size={[28, 18]} out={[12, 8]} stroke={[7, 5]} />
    </div>
  );
  const count = <div style={{ ...NUM, lineHeight: 0.8, fontSize: z(560, 230), color: C.brand }}>{s.cd}</div>;
  return (
    <section className="ms-screen ms-screen-bare">
      <Photo src={PHOTOS.fire} alt={PHOTO_ALT.fire} pos={m ? '30% 50%' : '40% 50%'} />
      <Shade bg="rgba(20,19,17,.58)" />
      <div className="ms-flow" style={{ position: 'relative', padding: m ? '80px 20px 22px' : `${z(170)} ${z(64)} ${z(48)}` }}>
        <div className="ms-l" style={{ fontFamily: 'var(--font-num)', fontWeight: 900, fontSize: z(170, 66), lineHeight: 1, letterSpacing: '-0.075em', marginLeft: z(-6, -3) }}>CONTINUE?</div>
        <div style={{ ...HEAD, fontSize: z(56, 34), marginTop: z(30, 12) }}>친구랑 또 할래요?</div>
        {m ? <div style={{ margin: '20px 0', flex: '0 1 200px' }}>{count}</div> : <div style={{ position: 'absolute', right: z(50), top: z(210) }}>{count}</div>}
        <div style={{ marginTop: m ? 0 : 'auto' }}>{answers}</div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', alignItems: m ? 'stretch' : 'center', gap: z(18, 10), marginTop: z(40, 14) }}>
          {!m && <b style={{ fontSize: fz(18) }}>어떤 밤이었어요?</b>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {MOODS.map((t, i) => <button key={t} type="button" aria-pressed={s.mood === i} onClick={() => set({ mood: i })} style={{ minHeight: m ? 46 : `max(40px, ${z(46)})`, border: 0, borderRadius: 4, padding: `0 ${z(18, 14)}`, background: s.mood === i ? C.ink : C.open, color: s.mood === i ? C.bg : C.ink, fontSize: fz(17, 16), fontWeight: 700 }}>{t}</button>)}
          </div>
        </div>
        <div style={{ marginTop: m ? 'auto' : z(30), paddingTop: m ? 16 : 0 }}><Btn tone="ink" onClick={() => go('rteam')} w={m ? '100%' : z(230)}>친구들 답 보기</Btn></div>
      </div>
    </section>
  );
}

export function RateTeam({ s, go, say }: Ctx) {
  const { m, z, fz } = useUi();
  const no = s.y === 1;
  const tiles = [{ bg: no ? C.open : C.brand, filter: no ? 'grayscale(1) brightness(.5)' : undefined }, { bg: C.ink }, { bg: s.on ? C.light : C.open, filter: 'grayscale(1) brightness(.5)' }, { bg: C.deep }];
  const title = no ? '둘은 하고 둘은 됐대요' : '현우만 안 한대요';
  return (
    <section className="ms-screen">
      <Nav current="team" go={go} />
      <div style={m ? { display: 'flex', gap: 5, height: 'min(330px, 39svh)', margin: '70px -27px 0', flex: 'none' } : { display: 'flex', gap: z(10), height: z(620), margin: `0 ${z(-48)}`, flex: 'none' }}>
        <Crew tiles={tiles} art={{ top: m ? '4%' : '13%', w: z(409, 192), left: m ? undefined : ['56%', '50.8%', '49.1%', '43.76%'] }} />
      </div>
      {!m && <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: z(130), background: fade('180deg', 0, 100) }} />}
      <div className="ms-flow" style={{ padding: m ? '28px 20px 0' : `${z(18)} ${z(64)} ${z(30)}` }}>
        <div style={{ display: 'grid', gridTemplateColumns: m ? '1fr' : 'repeat(4, minmax(0, 1fr))', gap: m ? 1 : z(32) }}>
          {FRIEND_ANSWERS.map((f) => {
            const yes = f.yes ?? !no;
            return (
              <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: m ? 39 : undefined, borderTop: m ? `1px solid ${C.line}` : undefined }}>
                <span style={{ fontSize: fz(28, 17), fontWeight: 900 }}>{f.name}</span><b style={{ fontSize: fz(18, 17), color: yes ? C.light : C.nav }}>{yes ? '또 해요' : '됐어요'}</b>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', justifyContent: 'space-between', alignItems: m ? 'stretch' : 'center', gap: z(30, 14), marginTop: m ? 16 : 'auto' }}>
          <div style={{ ...HEAD, fontSize: z(88, 44) }}>{title}</div>
          <div style={{ display: 'flex', gap: z(12, 10), flex: 'none' }}>
            <Btn onClick={() => say(PREVIEW_ONLY)} h={m ? '54px' : undefined} fs={fz(19, 17)} style={{ flex: m ? 1 : undefined }}>현우한테 보내기</Btn>
            <Btn tone="ink" onClick={() => go('score')} h={m ? '54px' : undefined} fs={fz(19, 17)} style={{ flex: m ? 1 : undefined }}>다른 사람들은?</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Score({ go }: Ctx) {
  const { m, z, fz } = useUi();
  const bars = (
    <div style={{ width: m ? '100%' : z(416), flex: 'none' }}>
      <b style={{ display: 'block', fontSize: fz(23, 18), marginBottom: z(18, 12) }}>{SCORE.bestTitle}</b>
      <div style={{ display: 'flex', flexDirection: 'column', gap: z(13, 9) }}>
        {SCORE.bars.map(([label, v], i) => (
          <div key={label} style={{ display: 'grid', gridTemplateColumns: `${z(56, 44)} minmax(0, 1fr) ${z(56, 44)}`, gap: z(12), alignItems: 'center', fontSize: fz(18, 16), fontWeight: 900 }}>
            <span>{label}</span><span style={{ display: 'block', height: z(16, 13), background: C.open }}><span style={{ display: 'block', height: '100%', width: `${v}%`, background: i === SCORE.bars.length - 1 ? C.brand : C.field }} /></span><span style={{ textAlign: 'right' }}>{v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <section className="ms-screen">
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, ...(m ? { height: 'min(420px, 50svh)' } : { bottom: 0 }) }}>
        <Photo src={PHOTOS.trash} alt={PHOTO_ALT.trash} pos={m ? '54% 50%' : '50% 50%'} />
        {m ? <Shade bg={fade('0deg', 8, 90)} /> : <><Shade bg="linear-gradient(90deg, var(--bg-top) 30%, rgba(20,19,17,.15) 90%)" /><Shade bg={fade('0deg', 2, 40)} /></>}
      </div>
      <Nav current={null} go={go} />
      <div className="ms-flow" style={{ position: 'relative', padding: m ? '82px 20px 0' : `${z(130)} ${z(64)} ${z(60)}` }}>
        <div style={{ ...HEAD, fontSize: z(60, 34) }}>{GAME_NAME}</div>
        {m && <div style={{ height: 'clamp(40px, calc(100svh - 718px), 126px)', flex: 'none' }} />}
        <div className="ms-hit" style={{ display: 'flex', alignItems: 'flex-end', marginTop: z(34, 0), marginLeft: z(-12, -6) }}>
          <span style={{ ...NUM, fontSize: z(400, 190) }}>{SCORE.percent}</span><span style={{ ...NUM, fontSize: z(170, 84), margin: `0 0 ${z(8, 5)} ${z(8, 4)}` }}>%</span>
        </div>
        <div style={{ display: 'flex', flexDirection: m ? 'column' : 'row', justifyContent: 'space-between', alignItems: m ? 'stretch' : 'flex-end', gap: z(40, 14), marginTop: z(34, 10) }}>
          <div>
            <div style={{ ...HEAD, fontSize: z(58, 40) }}>{SCORE.line}</div>
            <div style={{ marginTop: z(16, 10), fontSize: fz(19, 16), lineHeight: 1.55, fontWeight: 500 }}>{SCORE.voters}</div>
            {!m && <div style={{ marginTop: z(48) }}><Btn onClick={() => go('mission')} w={z(220)}>이번 미션 보기</Btn></div>}
          </div>
          {bars}
          {m && <Btn onClick={() => go('mission')} w="100%" h="56px">이번 미션 보기</Btn>}
        </div>
      </div>
    </section>
  );
}
