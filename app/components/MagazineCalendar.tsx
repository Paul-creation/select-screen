'use client';

import { useSyncExternalStore } from 'react';
import GameLink from './GameLink';
import OutboundLink from './OutboundLink';
import { kstDay, upcomingByMonth, type CalEntry, type CalLabel } from '../lib/curatorMagazine';

// 출시 캘린더 — D-day와 "지난 날짜 빼기"는 보는 날 기준이라 브라우저에서 다시 센다 (페이지는 하루 단위로 캐시됨). 처음 그릴 때는 서버가 준 시각으로 그려 어긋남이 없다
function Link({ href, external, curator, children, className }: { href: string; external: boolean; curator: string; children: React.ReactNode; className?: string }) {
  return external ? <OutboundLink href={href} curator={curator} className={className}>{children}</OutboundLink> : <GameLink href={href} className={className}>{children}</GameLink>;
}

export default function MagazineCalendar({ dated, labeled, nowIso, curator, curatorSubject }: { dated: CalEntry[]; labeled: CalLabel[]; nowIso: string; curator: string; curatorSubject: string }) {
  // 오늘(한국 날짜): 서버·hydration 때는 서버가 준 시각, 그 뒤엔 보는 사람의 실제 오늘
  const day = useSyncExternalStore(() => () => {}, () => kstDay(new Date()), () => kstDay(new Date(nowIso)));
  const now = new Date(`${day}T12:00:00+09:00`);
  const { months, count } = upcomingByMonth(dated, now);
  const total = count + labeled.reduce((n, l) => n + l.items.length, 0);
  if (!total) return null;
  return (
    <section className="mg-cal" id="sec-calendar" aria-labelledby="mg-cal-h">
      <h2 className="mg-h" id="mg-cal-h">출시 캘린더 <span className="mg-h-n">{total}</span></h2>
      <p className="mg-sub">{curatorSubject} 소개한 게임의 출시일을 모았어요 · 오늘 기준 D-day</p>
      {months.map((m) => (
        <div key={m.month} className="mg-month">
          <h3 className="mg-month-h">{Number(m.month.slice(0, 4))}년 {Number(m.month.slice(5))}월</h3>
          <ol className="mg-tl">
            {m.entries.map((e) => (
              <li key={e.key} className={e.nearest ? 'mg-tl-item is-near' : 'mg-tl-item'}>
                <span className="mg-dot" aria-hidden="true" />
                <span className="mg-day"><b>{Number(e.date.slice(8, 10))}</b><span className="mg-dd">{e.days === 0 ? 'D-DAY' : `D-${e.days}`}</span></span>
                <Link href={e.href} external={e.external} curator={curator} className="mg-tl-name">{e.name}</Link>
                {e.steam && <span className="mg-plat">Steam</span>}
              </li>
            ))}
          </ol>
        </div>
      ))}
      {labeled.length > 0 && (
        <div className="mg-labeled">
          <h3 className="mg-month-h">시기만 발표된 게임</h3>
          <ul className="mg-lbl-list">
            {labeled.map((l) => (
              <li key={l.label} className="mg-lbl-row">
                <b className="mg-lbl">{l.label}</b>
                <span className="mg-lbl-chips">
                  {l.items.map((it) => <Link key={it.key} href={it.href} external={it.external} curator={curator} className="mg-lbl-chip">{it.name}</Link>)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
