import Image from 'next/image';
import BackLink from './BackLink';
import CuratorBody from './CuratorBody';
import CuratorMagazine from './CuratorMagazine';
import CopyLinkButton from './CopyLinkButton';
import OutboundLink from './OutboundLink';
import type { getCuratorProfile } from '../lib/curators';
import { groupByPost, groupByGame, newsOf } from '../lib/curatorView';
import { buildMagazine, upcomingByMonth } from '../lib/curatorMagazine';
import { getPriceInfo } from '../lib/price';
import { gameName } from '../lib/gameName';
import { withSubjectJosa } from '../lib/josa';
import '../brand-tokens.css';
import './home/mn/mn.css';

type Profile = NonNullable<Awaited<ReturnType<typeof getCuratorProfile>>>;

// 계정 프로필 본문 — 공개 페이지(/c/[handle])와 관리자 비공개 미리보기(/c-preview/[handle])가 같이 쓴다. 공개 여부는 부르는 쪽(getCuratorProfile)이 정한다
// 이 페이지에서 파란 꺾쇠 브래킷은 프로필 사진 하나뿐 (탭·카드에는 쓰지 않는다). 스타일은 app/c/[handle]/curator-mono.css의 .cv-*
export default function CuratorProfileView({ profile }: { profile: Profile }) {
  const { curator, posts, games } = profile;

  // 숨긴 게임은 카드 조회에서 빠진다 → 보이는 게임만 묶는다
  const byId = Object.fromEntries(games.map((g) => [g.id, g]));
  const visible = new Map(games.map((g) => [g.id, gameName(g)]));
  const sections = groupByPost(posts, visible);
  const entries = groupByGame(posts, visible);
  const news = newsOf(posts);
  const saleCount = games.filter((g) => (getPriceInfo(g)?.discount ?? 0) > 0).length;
  // layout='magazine'이면 매거진형 본문과 숫자(게시물 / 출시 예정 게임 / 지금 할인 중). 그 외(기본 'archive')는 기존 화면 그대로
  const magazine = curator.layout === 'magazine';
  const now = new Date();
  const mag = magazine ? buildMagazine(posts, byId, curator.show_news === true) : null;
  const soonCount = mag ? upcomingByMonth(mag.calendar.dated, now).count + mag.calendar.labeled.reduce((n, l) => n + l.items.length, 0) : 0;
  const stats = (mag
    ? [
        { label: '게시물', n: mag.items.length + mag.collections.length, sale: false },
        { label: '출시 예정 게임', n: soonCount, sale: false },
        { label: '지금 할인 중', n: saleCount, sale: true },
      ]
    : [
        { label: '소개한 게임', n: entries.length, sale: false },
        { label: '게시물', n: sections.length + news.length, sale: false },
        { label: '지금 할인 중', n: saleCount, sale: true },
      ]).filter((s) => s.n > 0);
  const bio = curator.bio?.trim();
  const name = curator.display_name;

  return (
    <main className="page mn mn-inner cv">
      <BackLink fallbackHref="/" label="홈으로" />
      <header className="cv-profile">
        <div className="cv-avatar-wrap">
          <i className="cv-br tl" aria-hidden="true" /><i className="cv-br tr" aria-hidden="true" /><i className="cv-br bl" aria-hidden="true" /><i className="cv-br brr" aria-hidden="true" />
          {curator.avatar_url
            ? <Image src={curator.avatar_url} alt="" width={132} height={132} className="cv-avatar" />
            : <span className="cv-avatar cv-avatar-empty" aria-hidden="true">{name.trim().slice(0, 1)}</span>}
        </div>
        <div className="cv-who">
          <p className="cv-eyebrow">인스타그램 큐레이터</p>
          <h1 className="cv-name">{name}</h1>
          <p className="cv-handle">
            <OutboundLink href={curator.instagram_url} curator={curator.handle} className="cv-handle-link">@{curator.handle}</OutboundLink>
            {bio && <><br /><span className="cv-bio">{bio}</span></>}
          </p>
          <div className="cv-actions">
            <OutboundLink href={curator.instagram_url} curator={curator.handle} className="cv-btn cv-btn-cream">
              <img src="/brand/instagram-glyph.svg" alt="" width={16} height={16} />인스타그램에서 보기 ↗
            </OutboundLink>
            <CopyLinkButton path={`/c/${encodeURIComponent(curator.handle)}`} className="cv-btn cv-btn-line" />
          </div>
        </div>
        {stats.length > 0 && (
          <dl className="cv-stats">
            {stats.map((s) => (
              <div key={s.label}><dd className={s.sale ? 'is-sale' : undefined}>{s.n}</dd><dt>{s.label}</dt></div>
            ))}
          </dl>
        )}
      </header>
      {mag ? (
        <CuratorMagazine curator={curator.handle} curatorName={name} posts={posts} games={byId} showNews={curator.show_news === true} nowIso={now.toISOString()} />
      ) : entries.length === 0 && news.length === 0 ? <p className="tl-note">아직 연결된 게임이 없어요.</p> : <CuratorBody curator={curator.handle} games={byId} sections={sections} news={news} />}
      <p className="cv-foot">{withSubjectJosa(name)} 인스타그램에 올린 게시물을 모았어요. 소개 문구와 게시물의 권리는 {name}에 있어요.</p>
    </main>
  );
}
