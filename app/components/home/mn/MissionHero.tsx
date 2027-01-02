import Link from 'next/link';
import { HOME_HERO, PHOTOS, PHOTO_ALT } from '../../../lib/mission';
import './mission-hero.css';

// 미션 기간의 메인 히어로 (시안 MissionPc/MissionMo의 is_home). 헤더·검색창은 지금 사이트 것을 그대로 쓴다 (MainHero)
export default function MissionHero() {
  return (
    <>
      <div className="msh-photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 사진. next/image 최적화 사용량을 늘리지 않는다 */}
        <img src={PHOTOS.escape} alt={PHOTO_ALT.escape} loading="eager" fetchPriority="high" />
      </div>
      <div className="mn-wrap msh-text" data-tour="hero">
        <h1>{HOME_HERO.title[0]}<br />{HOME_HERO.title[1]}</h1>
        <p>{HOME_HERO.desc[0]}<br />{HOME_HERO.desc[1]}</p>
        <div className="msh-cta">
          <Link href="/mission">{HOME_HERO.button}</Link>
          <b>{HOME_HERO.due}</b>
        </div>
      </div>
    </>
  );
}
