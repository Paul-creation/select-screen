import GameLink from './GameLink';
import OutboundLink from './OutboundLink';
import FindPoster from './find/FindPoster';
import MagazineNav from './MagazineNav';
import MagazineCalendar from './MagazineCalendar';
import MagazineCollections from './MagazineCollections';
import { PriceLine, Wide } from './CuratorGames';
import { blurbOf } from '../lib/blurb';
import { dateLabel, type PostRow } from '../lib/curatorView';
import { gameName } from '../lib/gameName';
import { withSubjectJosa } from '../lib/josa';
import { buildMagazine, freeEnded, SECTION_LABEL, SECTION_ORDER, type MItem } from '../lib/curatorMagazine';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 카드 칸은 목록(gameIndex)과 같은 느슨한 모양
type Game = any;
const kindOf = (it: MItem) => (it.kind === 'news' ? '뉴스' : '단일 소개');

// 매거진형 본문(layout='magazine') — 프로필 패널 아래: 커버 스토리 → 출시 캘린더 → 섹션 칩 → 신작 발표 → 할인·무료 → 기록·소식 → 모음. 스타일은 curator-mono.css의 .mg-*
export default function CuratorMagazine({ curator, curatorName, posts, games, showNews, nowIso }: { curator: string; curatorName: string; posts: PostRow[]; games: Record<string, Game>; showNews: boolean; nowIso: string }) {
  const m = buildMagazine(posts, games, showNews);
  const g = (it: MItem) => (it.gameId ? games[it.gameId] : null);
  const Original = ({ it }: { it: MItem }) => <OutboundLink href={it.url} curator={curator} gameId={it.gameId} className="mg-link">원본 게시물 보기 ↗</OutboundLink>;
  const GamePage = ({ it }: { it: MItem }) => (it.gameId ? <GameLink href={`/games/${it.gameId}`} className="mg-link">게임 페이지 →</GameLink> : null);
  const Top = ({ it }: { it: MItem }) => <span className="cv-news-top"><span className="cv-news-date">{dateLabel(it.postedAt)}</span><span className="cv-news-chip">{kindOf(it)}</span></span>;
  // 게임 없는 카드 — 뉴스 텍스트 카드 (신작 발표는 4열, 기록·소식은 3열)
  const NewsCard = ({ it }: { it: MItem }) => (
    <li className="cv-news-card">
      <Top it={it} />
      <h3 className="cv-news-title mg-news-title">{it.title}</h3>
      <span className="mg-links"><Original it={it} /></span>
    </li>
  );

  const cover = m.cover;
  const coverItem = cover?.kind === 'item' ? cover.item : null;
  const coverGame = coverItem ? g(coverItem) : cover?.kind === 'collection' ? games[cover.collection.gameIds[0]] : null;
  const coverTitle = coverItem ? coverItem.title : cover?.kind === 'collection' ? cover.collection.title || `게임 ${cover.collection.gameIds.length}개 모음` : '';
  const coverUrl = coverItem ? coverItem.url : cover?.kind === 'collection' ? cover.collection.url : '';
  const coverAt = coverItem ? coverItem.postedAt : cover?.kind === 'collection' ? cover.collection.postedAt : '';
  const coverKind = coverItem ? kindOf(coverItem) : '모음집';

  const newGames = m.bySection.new.filter((i) => i.kind === 'game');
  const newNews = m.bySection.new.filter((i) => i.kind === 'news');
  const saleGames = m.bySection.sale.filter((i) => i.kind === 'game');
  const saleNews = m.bySection.sale.filter((i) => i.kind === 'news');
  const nav = [
    ...SECTION_ORDER.map((k) => ({ id: `sec-${k}`, label: SECTION_LABEL[k], n: m.bySection[k].length })),
    { id: 'sec-collection', label: '모음', n: m.collections.length },
  ].filter((x) => x.n > 0);

  return (
    <div className="mg">
      {cover && (
        <section className={coverGame ? 'mg-cover has-img' : 'mg-cover'} aria-label="커버 스토리">
          {coverGame && <span className="cv-img mg-cover-bg"><Wide game={coverGame} eager /></span>}
          <div className="mg-cover-in">
            <div className="mg-cover-top"><span className="mg-cover-chip">커버 스토리</span><span className="mg-cover-meta">{dateLabel(coverAt)} · {coverKind}</span></div>
            <h2 className="mg-cover-title">{coverTitle}</h2>
            <div className="mg-cover-btns">
              {coverItem?.gameId && <GameLink href={`/games/${coverItem.gameId}`} className="cv-btn cv-btn-cream">게임 페이지 보기 →</GameLink>}
              <OutboundLink href={coverUrl} curator={curator} gameId={coverItem?.gameId ?? null} className="cv-btn cv-btn-line">원본 게시물 보기 ↗</OutboundLink>
            </div>
          </div>
        </section>
      )}

      <MagazineCalendar dated={m.calendar.dated} labeled={m.calendar.labeled} nowIso={nowIso} curator={curator} curatorSubject={withSubjectJosa(curatorName)} />

      {nav.length > 0 && <MagazineNav items={nav} />}

      {m.bySection.new.length > 0 && (
        <section className="mg-sec" id="sec-new" aria-labelledby="mg-new-h">
          <h2 className="mg-h" id="mg-new-h">{SECTION_LABEL.new} <span className="mg-h-n">{m.bySection.new.length}</span></h2>
          {newGames.length > 0 && (
            <ul className="mg-grid mg-grid-3">
              {newGames.map((it) => {
                const game = g(it)!;
                const hook = it.titled && it.title.toLowerCase() !== gameName(game).toLowerCase() && it.title.toLowerCase() !== (game.name ?? '').toLowerCase() ? it.title : blurbOf(null, game.description_ko, game.description);
                return (
                  <li key={it.key} className="mg-hcard">
                    <GameLink href={`/games/${it.gameId}`} className="mg-poster" aria-label={`${gameName(game)} 게임 정보`}><FindPoster game={game} variant="vertical" /></GameLink>
                    <div className="mg-hbody">
                      <Top it={it} />
                      <h3 className="mg-hname">{gameName(game)}</h3>
                      {hook && <p className="mg-hline">{hook}</p>}
                      <span className="mg-links"><GamePage it={it} /><Original it={it} /></span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {newNews.length > 0 && <ul className="mg-grid mg-grid-4 mg-news">{newNews.map((it) => <NewsCard key={it.key} it={it} />)}</ul>}
        </section>
      )}

      {m.bySection.sale.length > 0 && (
        <section className="mg-sec" id="sec-sale" aria-labelledby="mg-sale-h">
          <h2 className="mg-h" id="mg-sale-h">{SECTION_LABEL.sale} <span className="mg-h-n">{m.bySection.sale.length}</span></h2>
          {saleGames.length > 0 && (
            <ul className="mg-grid mg-grid-2">
              {saleGames.map((it) => {
                const game = g(it)!;
                return (
                  <li key={it.key} className="cv-card mg-scard">
                    <GameLink href={`/games/${it.gameId}`} className="cv-img" aria-label={`${gameName(game)} 게임 정보`}><Wide game={game} /></GameLink>
                    <div className="cv-card-body">
                      <Top it={it} />
                      <h3 className="mg-hname">{gameName(game)}</h3>
                      <div className="mg-price"><PriceLine game={game} />{freeEnded(game) && <span className="mg-ended">무료 배포 종료</span>}</div>
                      <span className="mg-links"><GamePage it={it} /><Original it={it} /></span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {saleNews.length > 0 && <ul className="mg-grid mg-grid-3 mg-news">{saleNews.map((it) => <NewsCard key={it.key} it={it} />)}</ul>}
        </section>
      )}

      {m.bySection.record.length > 0 && (
        <section className="mg-sec" id="sec-record" aria-labelledby="mg-record-h">
          <h2 className="mg-h" id="mg-record-h">{SECTION_LABEL.record} <span className="mg-h-n">{m.bySection.record.length}</span></h2>
          <ul className="mg-grid mg-grid-3 mg-news">
            {m.bySection.record.map((it) => (
              <li key={it.key} className="cv-news-card">
                <Top it={it} />
                <h3 className="cv-news-title mg-news-title">{it.title}</h3>
                <span className="mg-links"><GamePage it={it} /><Original it={it} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {m.collections.length > 0 && (
        <section className="mg-sec" id="sec-collection" aria-labelledby="mg-coll-h">
          <h2 className="mg-h" id="mg-coll-h">모음 <span className="mg-h-n">{m.collections.length}</span></h2>
          <MagazineCollections collections={m.collections} games={games} curator={curator} />
        </section>
      )}
      <p className="curator-note">가격·할인·스팀 평가는 매일 갱신돼요.</p>
    </div>
  );
}
