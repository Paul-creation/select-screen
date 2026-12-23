'use client';

import PosterImage from '../home/mn/PosterImage';
import FrostDefs from './FrostDefs';
import WinterSnow, { CRYSTAL } from './WinterSnow';
import { useWinterActive } from './useWinterActive';
import type { WinterHomeThumb } from '../../lib/winterSaleBuild';
import './winter.css';

// 메인 배너(세일 기간) — 인원별 추천과 3단 리스트 사이. 눈이 내리고, 마우스를 올리면 서리가 번지고, 표지 위에 눈이 쌓여 있다. 누르면 /winter-sale
// 시안: docs/design/WinterMain.dc.html ③. "N개는 만 원도 안 해"의 N은 실제 가격으로 센 값(0이면 그 문장은 뺀다)
// 서리·눈 쌓임 모양은 FrostDefs에 한 번만 정의하고 <use>로 쓴다. 종료 시각이 지나면 브라우저에서 바로 사라진다
const CAP = 'M2 12C2 6 9 6 13 5c6-4 14-4 20-1 7-4 17-3 22 1 6-1 19 0 19 7 0 5-6 5-8 2-2 5-9 5-11 0-3 7-11 7-13 0-3 3-7 3-9 0-3 6-11 5-13 0-3 4-7 4-9 0-3 3-9 3-9-2z';

export default function WinterBanner({ active, thumbs, underTen }: { active: boolean; thumbs: WinterHomeThumb[]; underTen: number }) {
  const on = useWinterActive(active);
  if (!on) return null;
  return (
    <section className="wt-banner-sec wt-vars" aria-label="스팀 겨울 세일">
      <FrostDefs />
      <a className="wt-banner" href="/winter-sale">
        <div className="wt-frost wt-frost-a" aria-hidden="true"><svg viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-2)" strokeLinecap="round" style={{ transform: 'scaleX(-1)' }}><use href="#wt-frost" /></svg></div>
        <div className="wt-frost wt-frost-b" aria-hidden="true"><svg viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-2)" strokeLinecap="round" style={{ transform: 'scaleY(-1)' }}><use href="#wt-frost" /></svg></div>
        <WinterSnow count={26} restMax={220} />
        <div className="wt-banner-body">
          <div className="wt-banner-text">
            <span className="wt-banner-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="var(--wt-ice)" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d={CRYSTAL} /></svg>
              스팀 겨울 세일
            </span>
            <span className="wt-banner-title">이번 겨울에 할 게임</span>
            <span className="wt-banner-desc">협동부터 혼자 즐기는 스토리까지.{underTen > 0 ? ` ${underTen}개는 만 원도 안 해` : ''}</span>
          </div>
          <div className="wt-banner-side">
            {thumbs.map((t) => (
              <span key={t.id} className="wt-cap-wrap" role="img" aria-label={t.name}>
                <span className="wt-cap-img"><PosterImage cover={t.cover} /></span>
                <svg className="wt-cap" viewBox="0 0 76 20" aria-hidden="true"><path d={CAP} fill="#EAF2FF" /></svg>
              </span>
            ))}
            <span className="wt-banner-go">보러 가기 →</span>
          </div>
        </div>
      </a>
    </section>
  );
}
