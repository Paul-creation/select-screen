// 내리는 눈 — 서버에서 그려도 되는 순수 마크업(값은 번호로 정해서 서버·브라우저가 같다). 시안의 flakes 계산 그대로
// height·drop(떨어지는 거리)은 부모 .wt-snow의 CSS에서 정한다. 휴대폰은 CSS가 짝수 번째를 숨겨 절반만 보인다
const CRYSTAL = 'M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.4 10.4l3.4-.9-.9-3.4M20.6 13.6l-3.4.9.9 3.4M20.6 10.4l-3.4-.9.9-3.4M3.4 13.6l3.4.9-.9 3.4';

export function makeFlakes(count: number, restMax: number) {
  return Array.from({ length: count }, (_, i) => {
    const crystal = i % 4 === 0;
    const dur = (crystal ? 11 : 8) + (i * 7) % 6;
    return {
      crystal,
      x: ((i * 61.8) % 100).toFixed(1) + '%',
      size: (crystal ? 14 + (i % 3) * 5 : 3 + (i % 3)) + 'px',
      o: crystal ? 0.55 : +(0.4 + (i % 4) * 0.13).toFixed(2),
      rest: ((i * 47) % restMax) + 'px',
      dur: dur + 's',
      delay: '-' + ((i * 3.7) % dur).toFixed(1) + 's',
    };
  });
}

export default function WinterSnow({ count, restMax, className = '' }: { count: number; restMax: number; className?: string }) {
  return (
    <div className={`wt-snow ${className}`} aria-hidden="true">
      {makeFlakes(count, restMax).map((f, i) => (
        <span key={i} className="wt-flake" style={{ left: f.x, width: f.size, height: f.size, opacity: f.o, transform: `translateY(${f.rest})`, animationDuration: f.dur, animationDelay: f.delay }}>
          {f.crystal
            ? <svg viewBox="0 0 24 24" fill="none" stroke="var(--wt-ice)" strokeWidth="1.6" strokeLinecap="round"><path d={CRYSTAL} /></svg>
            : <span className="wt-flake-dot" />}
        </span>
      ))}
    </div>
  );
}

export { CRYSTAL };
