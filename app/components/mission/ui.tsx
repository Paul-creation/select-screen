'use client';

import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Wordmark from '../brand/Wordmark';

// 크기는 시안 값(PC 1440×900, 휴대폰 390×844)을 그대로 적는다. PC는 --u(화면에 맞춘 1px)를 곱하고, 휴대폰은 px 그대로
export const Mobile = createContext(false);
export function useUi() {
  const m = useContext(Mobile);
  const z = (pc: number, mo: number = pc) => (m ? `${mo}px` : `calc(${pc} * var(--u))`);
  const fz = (pc: number, mo: number = pc) => (m ? `${mo}px` : `max(12.5px, calc(${pc} * var(--u)))`);
  return { m, z, fz };
}

export const C = {
  ink: 'var(--ink)', bg: 'var(--bg-top)', brand: 'var(--brand)', light: 'var(--brand-ink)', nav: 'var(--ink-nav)', muted: 'var(--ink-muted)',
  surface: 'var(--surface)', open: 'var(--surface-open)', line: 'var(--line-strong)', deep: '#1D4FBF', field: '#8A867C',
};
export const NUM: CSSProperties = { display: 'block', fontFamily: 'var(--font-num)', fontWeight: 900, lineHeight: 0.86, letterSpacing: '-0.075em', fontVariantNumeric: 'tabular-nums' };
export const HEAD: CSSProperties = { margin: 0, fontWeight: 900, lineHeight: 1.06, letterSpacing: '-0.055em' };

export function Lines({ of }: { of: readonly string[] }) {
  return <>{of.map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</>;
}

type Tone = 'brand' | 'ink' | 'dark';
export function Btn({ children, onClick, tone = 'brand', w, h, fs, style }: { children: ReactNode; onClick: () => void; tone?: Tone; w?: string; h?: string; fs?: string; style?: CSSProperties }) {
  const { z, fz } = useUi();
  return (
    <button type="button" className="ms-btn" onClick={onClick} style={{ height: h ?? `max(44px, ${z(60)})`, width: w, padding: `0 ${z(28, 14)}`, border: 0, borderRadius: 4, background: tone === 'brand' ? C.brand : tone === 'ink' ? C.ink : C.open, color: tone === 'dark' ? C.ink : C.bg, fontSize: fs ?? fz(19), fontWeight: 900, letterSpacing: '-0.03em', whiteSpace: 'nowrap', ...style }}>{children}</button>
  );
}

// 파란 괄호 커서 — 부모(position: relative) 안에서 data-cur="1"인 것을 따라 미끄러진다. 등장 애니메이션(transform)에 흔들리지 않게 offset으로 잰다
export function Cursor({ size, out, stroke }: { size: [number, number]; out: [number, number]; stroke: [number, number] }) {
  const { m } = useUi();
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ l: number; t: number; w: number; h: number } | null>(null);
  const measure = () => {
    const root = ref.current?.parentElement;
    const el = root?.querySelector<HTMLElement>('[data-cur="1"]');
    if (!root || !el) return;
    let l = 0, t = 0;
    for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) { l += n.offsetLeft; t += n.offsetTop; }
    const next = { l, t, w: el.offsetWidth, h: el.offsetHeight };
    setBox((b) => (b && b.l === next.l && b.t === next.t && b.w === next.w && b.h === next.h ? b : next));
  };
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(measure);
    if (ref.current?.parentElement) ro.observe(ref.current.parentElement);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  const s = size[m ? 1 : 0], o = out[m ? 1 : 0], w = stroke[m ? 1 : 0], a = w / 2;
  const corners: [CSSProperties, string][] = [
    [{ left: -o, top: -o }, `M${a} ${s}V${a}H${s}`], [{ right: -o, top: -o }, `M0 ${a}H${s - a}V${s}`],
    [{ left: -o, bottom: -o }, `M${a} 0V${s - a}H${s}`], [{ right: -o, bottom: -o }, `M${s - a} 0V${s - a}H0`],
  ];
  return (
    <div ref={ref} className="ms-cur" aria-hidden="true" style={box ? { left: box.l, top: box.t, width: box.w, height: box.h } : { visibility: 'hidden' }}>
      {corners.map(([pos, d], i) => <svg key={i} width={s} height={s} viewBox={`0 0 ${s} ${s}`} style={{ position: 'absolute', ...pos }}><path d={d} fill="none" stroke="var(--brand)" strokeWidth={w} /></svg>)}
    </div>
  );
}

export function Logo() {
  const { z } = useUi();
  // eslint-disable-next-line @next/next/no-html-link-for-pages -- 메인은 새로 불러온다(헤더 로고와 같다)
  return <a href="/" aria-label="select screen 홈" className="ms-logo" style={{ display: 'flex', alignItems: 'center', minHeight: 44, width: z(170, 124) }}><Wordmark /></a>;
}

export type Screen = 'mission' | 'lobby' | 'vs' | 'check' | 'story' | 'feed' | 'team' | 'rev' | 'rate' | 'rteam' | 'score';
const NAV: [Screen, string][] = [['mission', '미션'], ['team', '우리 판'], ['feed', '도전 기록'], ['rev', '발표']];

// PC는 위(로고 + 메뉴), 휴대폰은 로고 왼쪽 위 + 메뉴 아래 고정
export function Nav({ current, go }: { current: Screen | null; go: (s: Screen) => void }) {
  const { m, z, fz } = useUi();
  const items = NAV.map(([k, label]) => (
    <button key={k} type="button" onClick={() => go(k)} aria-current={current === k ? 'page' : undefined} style={{ flex: m ? 1 : undefined, minHeight: 46, border: 0, background: 'none', padding: m ? 0 : `0 ${z(16)}`, color: current === k ? C.ink : C.nav, fontSize: fz(18, 16), fontWeight: current === k ? 900 : 700 }}>{label}</button>
  ));
  if (m) return (
    <>
      <div className="ms-mlogo"><Logo /></div>
      <nav aria-label="미션 메뉴" className="ms-tabbar">{items}</nav>
    </>
  );
  return (
    <nav aria-label="미션 메뉴" style={{ position: 'absolute', zIndex: 6, left: z(64), top: z(20), display: 'flex', alignItems: 'center', gap: z(22) }}>
      <Logo />
      <div style={{ display: 'flex' }}>{items}</div>
    </nav>
  );
}

// 화면을 꽉 채우는 사진 + 어둡게 덮는 층
export function Photo({ src, alt = '', pos, style, zoom = true }: { src: string; alt?: string; pos: string; style?: CSSProperties; zoom?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element -- 미리보기의 정적 사진. next/image 최적화 사용량을 늘리지 않는다
  return <img className={zoom ? 'ms-z' : undefined} src={src} alt={alt} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, display: 'block', ...style }} />;
}
export function Shade({ bg }: { bg: string }) {
  return <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: bg }} />;
}
export const fade = (dir: string, solid: number, clear: number) => `linear-gradient(${dir}, var(--bg-top) ${solid}%, rgba(20,19,17,0) ${clear}%)`;
