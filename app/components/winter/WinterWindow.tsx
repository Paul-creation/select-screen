'use client';

import GameLink from '../GameLink';
import { useTrailer } from './useTrailer';
import type { WinterHomeSlide } from '../../lib/winterSaleBuild';
import './winter.css';

// 눈 쌓인 나무 창틀 — 트레일러를 그 안에 넣는다(메인 히어로 오른쪽, /winter-sale 위쪽). 시안: docs/design/WinterMain2.dc.html·WinterSale2.dc.html
// 먼저 정지 이미지를 그리고 페이지가 다 뜬 뒤에 영상을 불러온다. 정지 이미지만 보이는 조건은 useTrailer 참고(휴대폰·데이터 절약·동작 줄이기는 정지 이미지)
// 창 아래 한 줄: 지금 나오는 게임 이름 + 할인율·가격 — 누르면 게임 상세. 영상이 넘어가면 같이 바뀐다
// button: /winter-sale 위쪽 창 — 사람이 누르면 재생(휴대폰 포함)·다음 트레일러. 메인 히어로는 장식이라 누를 수 없다(영상은 aria-hidden)
const CAP = 'M4 28Q20 6 90 14Q150 0 220 12Q300 0 370 12Q450 2 510 13Q572 14 576 28Q560 42 540 29Q500 46 470 29Q420 38 380 28Q330 48 290 29Q230 38 190 29Q150 44 116 29Q60 40 4 28z';

export default function WinterWindow({ slides, button = false }: { slides: WinterHomeSlide[]; button?: boolean }) {
  const [boxRef, videoRef, t] = useTrailer(slides, { allowMobile: button });
  const cur = slides[t.i] ?? slides[0];
  if (!cur) return null;
  const pane = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cur.hero && <img key={cur.id} className="wt-win-img" src={cur.hero} alt="" width={1280} height={720} loading="eager" decoding="async" fetchPriority={t.i === 0 ? 'high' : 'auto'} />}
      {t.armed && <video ref={videoRef} className={t.live ? 'is-live' : undefined} {...t.videoProps} />}
      <svg className="wt-win-frost wt-win-frost-a" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice)" strokeLinecap="round" aria-hidden="true"><use href="#wt-frost" /></svg>
      <svg className="wt-win-frost wt-win-frost-b" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice)" strokeLinecap="round" aria-hidden="true"><g transform="translate(240 180) scale(-1 -1)"><use href="#wt-frost" /></g></svg>
      {(button || !t.live) && <span className="wt-win-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>}
    </>
  );
  return (
    <div ref={boxRef} className="wt-window wt-vars">
      <svg className="wt-win-snow" viewBox="0 0 580 44" preserveAspectRatio="none" aria-hidden="true"><path d={CAP} fill="var(--wt-snow)" /></svg>
      {button
        ? <button type="button" className="wt-win-pane" onClick={() => (t.armed ? t.next() : t.start())} aria-label={t.armed ? '다음 트레일러' : '트레일러 재생'}>{pane}</button>
        : <div className="wt-win-pane" aria-hidden="true">{pane}</div>}
      <GameLink href={`/games/${cur.id}`} className="wt-win-cap">
        <b className="wt-win-name">{cur.name}</b>
        {(cur.discount > 0 || cur.finalText) && (
          <span className="wt-win-price">{cur.discount > 0 && <>-{cur.discount}%{cur.finalText ? ' · ' : ''}</>}{cur.finalText}</span>
        )}
      </GameLink>
    </div>
  );
}
