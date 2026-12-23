import Link from 'next/link';
import { SITUATIONS, HOME_SITUATIONS, queryHref } from '../../../lib/abSearch';
import './ab.css';

// 메인 "오늘 밤은 어떤 판?" — 그림 카드 4개(둘이서 밤샘·4명 첫 협동·우정 파괴 대전·만 원으로 끝). 누르면 그 조건이 채워진 결과(/find)로 이동. 서버에서 그려도 되는 링크 묶음
// 시안: docs/design/WinterMain2.dc.html. 그림은 public/situations/*.svg(정적 파일) — 겨울 세일 기간이 아니어도 그대로 쓴다. 조건은 lib/abSearch SITUATIONS
const PIC: Record<(typeof HOME_SITUATIONS)[number], string> = {
  'duo-night': '/situations/duo.svg',
  'four-coop': '/situations/four.svg',
  'friendship-break': '/situations/pvp.svg',
  u10k: '/situations/u10k.svg',
};

export default function Situations() {
  const items = HOME_SITUATIONS.map((k) => SITUATIONS.find((s) => s.key === k)).filter((s): s is (typeof SITUATIONS)[number] => !!s);
  return (
    <section className="mn-sec ab-sit" aria-labelledby="ab-sit-h" data-tour="situations">
      <h2 id="ab-sit-h" className="mn-h2">오늘 밤은 어떤 판?</h2>
      <ul className="ab-sit-grid">
        {items.map((s) => (
          <li key={s.key}>
            <Link href={queryHref(s.query)} className="ab-sit-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- 정적 SVG */}
              <img className="ab-sit-pic" src={PIC[s.key as keyof typeof PIC]} alt="" width={460} height={215} loading="lazy" decoding="async" />
              <span className="ab-sit-cap"><strong>{s.title}</strong><span>{s.desc}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
