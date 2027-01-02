'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { DRAW } from '../../lib/mission';
import { Mobile, type Screen } from './ui';
import { INITIAL, type Ctx, type State } from './state';
import { Check, Lobby, Mission, Versus } from './Challenge';
import Story from './Story';
import { Feed, Reveal, Team } from './Board';
import { Rate, RateTeam, Score } from './Rate';
import './mission.css';

const SCREENS: Record<Screen, (c: Ctx) => React.ReactNode> = {
  mission: Mission, lobby: Lobby, vs: Versus, check: Check, story: Story, feed: Feed, team: Team, rev: Reveal, rate: Rate, rteam: RateTeam, score: Score,
};
const toScreen = (v: string | null): Screen => (v && Object.prototype.hasOwnProperty.call(SCREENS, v) ? (v as Screen) : 'mission');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const MOBILE = '(max-width: 767px)';
const subscribe = (cb: () => void) => { const mq = window.matchMedia(MOBILE); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); };

// 화면 이동은 ?s= 로 구분한다(뒤로 가기). 주소가 바뀌면 파란 사선이 지나가고, 사선이 덮는 사이(280ms)에 화면을 바꾼다
export default function MissionApp() {
  const target = toScreen(useSearchParams().get('s'));
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(MOBILE).matches, () => null);
  const [s, setState] = useState<State>(INITIAL);
  const [shown, setShown] = useState<Screen>(target);
  const [wipe, setWipe] = useState(0);
  const [prevTarget, setPrevTarget] = useState(target);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);
  const drawTimer = useRef<number | undefined>(undefined);

  if (prevTarget !== target) { setPrevTarget(target); setWipe((w) => w + 1); }

  const set = useCallback<Ctx['set']>((patch) => setState((v) => ({ ...v, ...(typeof patch === 'function' ? patch(v) : patch) })), []);

  useEffect(() => {
    if (target === shown) return;
    const t = window.setTimeout(() => {
      window.clearTimeout(drawTimer.current);
      drawTimer.current = undefined;
      setShown(target);
      setToast('');
      setState((v) => ({ ...v, si: 0, q: null, cd: 9, ...(target === 'rev' ? { rr: v.rv ? 3 : 0, di: v.dd ? DRAW.winner : 1 } : {}) }));
      window.scrollTo(0, 0);
    }, reduced() ? 0 : 280);
    return () => window.clearTimeout(t);
  }, [target, shown]);

  useEffect(() => {
    if (shown !== 'rate') return;
    const t = window.setInterval(() => setState((v) => ({ ...v, cd: Math.max(0, v.cd - 1) })), 1000);
    return () => window.clearInterval(t);
  }, [shown]);

  useEffect(() => () => { window.clearTimeout(toastTimer.current); window.clearTimeout(drawTimer.current); }, []);

  const go = (screen: Screen) => {
    if (screen === target) return;
    window.history.pushState(null, '', screen === 'mission' ? '/mission' : `/mission?s=${screen}`);
  };
  const say = (message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), 1900);
  };
  const draw = () => {
    if (drawTimer.current !== undefined) return;
    if (reduced()) { set({ di: DRAW.winner, dd: true }); return; }
    let n = 0;
    const step = () => {
      set({ di: DRAW.spin[n] });
      n += 1;
      if (n < DRAW.spin.length) drawTimer.current = window.setTimeout(step, 90 + n * n * 2.4);
      else drawTimer.current = window.setTimeout(() => { drawTimer.current = undefined; set({ dd: true }); }, 450);
    };
    step();
  };

  const View = SCREENS[shown];
  return (
    <div className={`ms${mobile ? ' ms-mobile' : ''}`}>
      {mobile !== null && (
        <Mobile.Provider value={mobile}>
          <View key={shown} s={s} set={set} go={go} say={say} draw={draw} />
        </Mobile.Provider>
      )}
      {wipe > 0 && <div key={wipe} className="ms-wp" aria-hidden="true" />}
      {toast && <div role="status" className="ms-toast"><span>{toast}</span></div>}
    </div>
  );
}
