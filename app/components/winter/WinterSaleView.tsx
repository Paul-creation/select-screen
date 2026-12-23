'use client';

import { useState } from 'react';
import GameLink from '../GameLink';
import GameImage from '../GameImage';
import FrostDefs from './FrostDefs';
import WinterSnow from './WinterSnow';
import ThawOverlay from './ThawOverlay';
import { useTrailer } from './useTrailer';
import { useWinterActive } from './useWinterActive';
import { WINTER_CATEGORIES, filterByCategory, kstMonthDay, winterEndLabel, type WinterCategoryKey } from '../../lib/winterSale';
import type { WinterGame, WinterHomeSlide } from '../../lib/winterSaleBuild';
import './winter.css';

// /winter-sale 화면 — 시안: docs/design/WinterSale.dc.html
// 가격·할인율·인원·한국어 미지원·이미지는 전부 서버가 DB에서 읽어 넘긴 값. 이 파일에는 숫자를 적지 않는다
// 종료 시각이 지나면(서버 판단은 최대 1시간 늦을 수 있어 브라우저에서도 확인) "2026 겨울 세일은 끝났어요"로 바뀌고 눈·전환은 사라진다. 페이지 자체는 남는다

// 카드 위에 마우스를 올렸을 때 내리는 작은 눈
const MINI = Array.from({ length: 12 }, (_, i) => ({
  x: ((i * 61.8 + 6) % 100).toFixed(1) + '%', size: 3 + (i % 3) * 2, o: +(0.5 + (i % 3) * 0.15).toFixed(2),
  rest: (i * 53) % 170, dur: 3 + (i % 4) * 0.8, delay: -(i * 0.7),
}));

function Price({ g }: { g: WinterGame }) {
  const p = g.price;
  if (!p) return <span className="wt-price"><span className="wt-nosale">가격 정보 없음</span></span>;
  if (p.discount > 0) {
    return (
      <span className="wt-price">
        <b className="wt-off">-{p.discount}%</b>
        <b className="wt-final">{p.formattedFinal}</b>
        {p.formattedOriginal && <s className="wt-was">{p.formattedOriginal}</s>}
      </span>
    );
  }
  return <span className="wt-price"><b className="wt-final">{p.formattedFinal}</b><span className="wt-nosale">지금은 세일 안 함</span></span>;
}

function Card({ g }: { g: WinterGame }) {
  return (
    <GameLink href={`/games/${g.id}`} className="wt-card">
      <span className="wt-cv">
        {g.image
          ? <GameImage src={g.image} alt="" className="wt-cv-img" loading="lazy" decoding="async" fallbackWidth={640} />
          : <span className="wt-cv-empty">{g.name}</span>}
        <span className="wt-ov" aria-hidden="false">
          <svg className="wt-gf wt-gf-a" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-3)" strokeLinecap="round" aria-hidden="true"><use href="#wt-frost" /></svg>
          <svg className="wt-gf wt-gf-b" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-3)" strokeLinecap="round" aria-hidden="true"><g transform="translate(240 180) scale(-1 -1)"><use href="#wt-frost" /></g></svg>
          {MINI.map((f, i) => (
            <span key={i} className="wt-gs" aria-hidden="true" style={{ left: f.x, width: f.size, height: f.size, opacity: f.o, transform: `translateY(${f.rest}px)`, animationDuration: f.dur + 's', animationDelay: f.delay + 's' }} />
          ))}
          <span className="wt-say">{g.comment}</span>
        </span>
      </span>
      <span className="wt-name-row">
        <b className="wt-name">{g.name}</b>
        {g.players && <span className="wt-players">{g.players}</span>}
      </span>
      {g.noKorean && <span className="wt-chips"><span className="chip is-static is-down">한국어 미지원</span></span>}
      <Price g={g} />
    </GameLink>
  );
}

function Trailer({ slides }: { slides: WinterHomeSlide[] }) {
  const [boxRef, videoRef, t] = useTrailer(slides, { allowMobile: true });
  const cur = slides[t.i];
  if (!cur) return null;
  return (
    <div ref={boxRef} className="wt-top-media wt-r2">
      <div className="wt-trailer-wrap">
        <button type="button" className="wt-trailer" onClick={() => (t.armed ? t.next() : t.start())} aria-label={t.armed ? '다음 트레일러' : '트레일러 재생'}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cur.hero && <img key={cur.id} src={cur.hero} alt="" loading="eager" decoding="async" />}
          {t.armed && <video ref={videoRef} className={t.live ? 'is-live' : undefined} {...t.videoProps} />}
          {!t.live && <span className="wt-trailer-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>}
          <span className="wt-trailer-name">{cur.name}</span>
        </button>
        <GameLink href={`/games/${cur.id}`} className="wt-trailer-link">{cur.name} 보러 가기 →</GameLink>
      </div>
    </div>
  );
}

export default function WinterSaleView({ games, slides, priceDate, active }: { games: WinterGame[]; slides: WinterHomeSlide[]; priceDate: string | null; active: boolean }) {
  const on = useWinterActive(active);
  const [tab, setTab] = useState<WinterCategoryKey | null>(null);
  const cats = WINTER_CATEGORIES.map((c) => ({ ...c, games: filterByCategory(games, c.key) })).filter((c) => c.games.length > 0);
  const shown = cats.filter((c) => !tab || c.key === tab);
  const checked = kstMonthDay(priceDate);
  const end = winterEndLabel();
  return (
    <div className="wt-page wt-vars">
      {on && <ThawOverlay />}
      {on && <WinterSnow count={34} restMax={560} />}
      <FrostDefs />
      <div className="wt-page-inner">
        <section className="wt-top">
          <div className="wt-top-text wt-r1">
            <p className="wt-top-eyebrow">{on ? `2026 스팀 겨울 세일 · ${end} 종료` : '2026 스팀 겨울 세일'}</p>
            {on
              ? <h1 className="wt-top-h1">겨울 세일,<br />이번 겨울에 할 게임</h1>
              : <h1 className="wt-top-h1">2026 겨울 세일은<br />끝났어요</h1>}
            <p className="wt-top-sub">
              {on
                ? '할인 페이지는 끝이 없고, 리뷰만 봐서는 친구랑 해도 재밌는지 모르잖아. 그래서 이번 겨울에 할 만한 것만 모았어.'
                : '이번 겨울에 골라 둔 게임이에요. 지금 가격은 아래에서 확인할 수 있어요.'}
            </p>
          </div>
          {slides.length > 0 && <Trailer slides={slides} />}
        </section>

        {games.length > 0 ? (
          <>
            <nav className="wt-tabs wt-r3" aria-label="게임 종류별 분류">
              <button type="button" className="wt-tab" aria-pressed={!tab} onClick={() => setTab(null)}>전체<span className="wt-tab-n">{games.length}</span></button>
              {cats.map((c) => (
                <button key={c.key} type="button" className="wt-tab" aria-pressed={tab === c.key} onClick={() => setTab(c.key)}>{c.label}<span className="wt-tab-n">{c.games.length}</span></button>
              ))}
            </nav>
            {shown.map((c) => (
              <section key={c.key} className="wt-sec" aria-labelledby={`wt-sec-${c.key}`}>
                <div className="wt-sec-head"><h2 id={`wt-sec-${c.key}`}>{c.label}</h2><p>{c.sub}</p></div>
                <div className="wt-grid">{c.games.map((g) => <Card key={g.appid} g={g} />)}</div>
              </section>
            ))}
          </>
        ) : (
          <p className="wt-top-sub">게임을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>
        )}

        <div className="wt-foot">
          <span className="wt-foot-text">
            {on ? <>세일 종료 <b>{end}</b></> : <>세일은 <b>{end}</b>에 끝났어요</>}
            {checked && <> · 가격은 {checked} 기준</>}
          </span>
        </div>
      </div>
    </div>
  );
}
