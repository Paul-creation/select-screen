'use client';

import { useEffect, useState } from 'react';

// 섹션 이동 칩 — 누르면 해당 섹션 앵커로, 화면에 보이는 섹션은 크림 채움(aria-current)
export default function MagazineNav({ items }: { items: { id: string; label: string; n: number }[] }) {
  const [active, setActive] = useState('');
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: '-80px 0px -60% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav className="mg-nav" aria-label="섹션 이동">
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} className="cv-chip" aria-current={active === i.id ? 'location' : undefined} onClick={() => setActive(i.id)}>{i.label} <span className="mg-nav-n">{i.n}</span></a>
      ))}
    </nav>
  );
}
