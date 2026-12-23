'use client';

import GameLink from '../GameLink';
import { useTrailer } from './useTrailer';
import type { WinterHomeSlide } from '../../lib/winterSaleBuild';
import './winter.css';

// 메인 히어로 배경(세일 기간) — 이번 주 대표 게임 이미지 대신 스팀 공식 트레일러(소리 없음)가 차례로 재생된다
// 먼저 정지 이미지(첫 게임 히어로 이미지)를 그리고, 페이지가 다 뜬 뒤에 영상을 불러온다. 정지 이미지만 보이는 조건은 useTrailer 참고
// 오른쪽 아래 링크(게임 이름)는 지금 나오는 영상에 맞춰 바뀐다
export default function WinterHeroBg({ slides }: { slides: WinterHomeSlide[] }) {
  const [boxRef, videoRef, t] = useTrailer(slides);
  const cur = slides[t.i] ?? slides[0];
  return (
    <>
      <div ref={boxRef} className="home-only mn-hero-media" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cur.hero && <img key={cur.id} src={cur.hero} alt="" width={1920} height={620} loading="eager" decoding="async" fetchPriority={t.i === 0 ? 'high' : 'auto'} />}
        {t.armed && <video ref={videoRef} className={t.live ? 'is-live' : undefined} {...t.videoProps} />}
      </div>
      <div className="home-only mn-hero-scrim" aria-hidden="true" />
      <GameLink href={`/games/${cur.id}`} className="wt-hero-credit">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        {cur.name} 트레일러
      </GameLink>
    </>
  );
}
