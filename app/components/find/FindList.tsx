'use client';

import GameLink from '../GameLink';
import FindPoster from './FindPoster';
import ReviewRating from '../ReviewRating';
import { badgesFor, type AbCtx, type AbQuery } from '../../lib/abSearch';
import { getPriceInfo, PRICE_TYPE_LABEL } from '../../lib/price';
import { playersText } from '../../lib/players';
import { gameName } from '../../lib/gameName';
import { isComingSoon, comingSoonLabel } from '../../lib/release';
import { peopleTotal } from '../../lib/peopleTotal';
import { ROLE_LABEL, type RoleKey, type Strip } from '../../lib/findRank';
import { stripTitle } from '../../lib/findText';
import { winterComment } from '../../lib/winterSale';
import { COMPARE_ENABLED } from '../../lib/compareFlag';

// /find 결과 카드 — 시안: docs/design/FindWinter.dc.html. 이미지는 전부 가로 460:215
//   main(1등, 큰 카드) · side(2·3등) · grid(4등부터, 데스크톱 3열·태블릿 2열·휴대폰 1열). 역할이 없는 정렬은 1등부터 전부 grid
// 호버 브래킷(.fd-brk)은 평소엔 숨기고 호버·포커스 때만 카드 네 모서리에 띄운다. 세일 기간(night)에는 브래킷 대신 카드가 살짝 올라가며 테두리 색이 바뀌고, WINTER_GAMES의 25개 게임만 메인 카드와 같은 서리·눈이 덮이며 한마디가 뜬다(나머지는 표지가 그대로)
// 이름 링크가 카드 전체로 늘어난다(::after) — 버튼(+ 비교, lib/compareFlag가 켜졌을 때)은 그 위에 있어서 따로 눌린다
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 칸은 목록(gameIndex)과 같은 느슨한 모양
type Game = any;

export type CardEnv = {
  q: AbQuery;
  ctx: AbCtx;
  night: boolean;                    // 세일 기간 — 겨울 호버와 겨울 소개 문장
  picked: string[];                  // 비교함에 담긴 id
  onCompare: (g: Game) => void;
  n: number | null;                  // 인원을 한 명수(2~5)로 골랐으면 그 수 — 1등에 "넷이 다 사면 …"
  stats: boolean;                    // 노출·클릭을 기록하는 목록인가 (검색 결과만)
};

// 카드 위에 마우스를 올렸을 때 내리는 작은 눈 (WinterSaleView와 같은 값)
const MINI = Array.from({ length: 12 }, (_, i) => ({
  x: ((i * 61.8 + 6) % 100).toFixed(1) + '%', size: 3 + (i % 3) * 2, o: +(0.5 + (i % 3) * 0.15).toFixed(2),
  rest: (i * 53) % 170, dur: 3 + (i % 4) * 0.8, delay: -(i * 0.7),
}));

function Brackets() {
  return <span className="fd-brk" aria-hidden="true"><i className="tl" /><i className="tr" /><i className="bl" /><i className="br" /></span>;
}

// 이유 배지 — ✓ 최대 3개, ⚠ 최대 1개
const WHY_OK = 3;
const WHY_WARN = 1;
function Why({ g, q, ctx, tour }: { g: Game; q: AbQuery; ctx: AbCtx; tour?: boolean }) {
  const badges = badgesFor(g, q, ctx, WHY_OK, WHY_WARN);
  if (!badges.length) return null;
  return (
    <ul className="fd-why" aria-label="이 게임이 조건에 맞는 이유" data-tour={tour ? 'evidence' : undefined}>
      {badges.map((b) => (
        <li key={b.text} className={b.ok ? 'is-ok' : 'is-warn'}><span aria-hidden="true">{b.ok ? '✓' : '⚠'}</span> <span className="ab-sr">{b.ok ? '맞음: ' : '주의: '}</span>{b.text}</li>
      ))}
    </ul>
  );
}

// 가격 자리 — 출시 예정 · 무료 · 가격 유형 · 할인가
function Price({ g }: { g: Game }) {
  const price = getPriceInfo(g);
  return (
    <>
      {isComingSoon(g) ? <span className="fd-price-now">{comingSoonLabel(g)}</span>
        : g.is_free ? <span className="fd-price-now">무료</span>
        : PRICE_TYPE_LABEL[g.price_type] ? <span className="fd-price-now">{PRICE_TYPE_LABEL[g.price_type]}</span>
        : price ? (
          <>
            {price.discount > 0 && <span className="fd-price-sale"><span className="mn-sale">-{price.discount}%</span></span>}
            <span className="fd-price-now">{price.formattedFinal}</span>
            {price.discount > 0 && <s className="fd-price-was">{price.formattedOriginal}</s>}
          </>
        ) : null}
    </>
  );
}

function Compare({ g, picked, onCompare }: { g: Game; picked: boolean; onCompare: (g: Game) => void }) {
  return (
    <button type="button" className="fd-cmp" aria-pressed={picked} aria-label={`${gameName(g)} ${picked ? '비교에서 빼기' : '비교에 담기'}`} onClick={() => onCompare(g)}>
      {picked ? '✓ 비교 중' : '+ 비교'}
    </button>
  );
}

// 호버 서리·눈 덮개 — /winter-sale 카드와 같은 마크업(wt-ov·wt-gf·wt-gs·wt-say). 서리 무늬(#wt-frost)는 FindPage가 FrostDefs로 한 번 그린다
function FrostOverlay({ text }: { text: string }) {
  return (
    <span className="wt-ov" aria-hidden="true">
      <svg className="wt-gf wt-gf-a" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-3)" strokeLinecap="round" aria-hidden="true"><use href="#wt-frost" /></svg>
      <svg className="wt-gf wt-gf-b" viewBox="0 0 240 180" fill="none" stroke="var(--wt-ice-3)" strokeLinecap="round" aria-hidden="true"><g transform="translate(240 180) scale(-1 -1)"><use href="#wt-frost" /></g></svg>
      {MINI.map((f, i) => (
        <span key={i} className="wt-gs" style={{ left: f.x, width: f.size, height: f.size, opacity: f.o, transform: `translateY(${f.rest}px)`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }} />
      ))}
      <span className="wt-say">{text}</span>
    </span>
  );
}

export type CardProps = {
  g: Game;
  rank: number;                       // 1부터
  variant: 'main' | 'side' | 'grid';
  env: CardEnv;
  role?: RoleKey | null;
  showRank?: boolean;                 // 이름 앞에 순위 숫자 (grid)
  tour?: boolean;                     // 둘러보기 "왜 이 게임인지" 자리 — 첫 카드 하나에만
  total?: boolean;                    // "넷이 다 사면 ₩…" 줄 — 1등에만
  eager?: boolean;
};

export function FindGameCard({ g, rank, variant, env, role = null, showRank = false, tour = false, total = false, eager = false }: CardProps) {
  const { q, ctx, night, picked, onCompare, n } = env;
  // 세일 기간의 25개 게임만 한마디(winter)가 있다 — 서리 덮개는 이때만, 소개 줄은 한마디가 DB 소개를 대신한다
  const winter = night ? winterComment(g.steam_appid) : null;
  const blurb: string | null = winter ?? g.blurb ?? null;
  const players = playersText(g).replace('-', '~');
  const soon = isComingSoon(g);
  const price = getPriceInfo(g);
  const all = total && n != null ? peopleTotal(g, price?.final, n) : null;
  return (
    // data-stat-*: 노출·클릭 하루 합계(lib/useFindStats)가 읽는 값. 조건 없는 묶음(env.stats=false)에는 달지 않는다
    <li className={`fd-hv fd-gc fd-gc-${variant}`} {...(env.stats ? { 'data-stat-id': g.id, 'data-stat-rank': rank, 'data-stat-role': role ?? '' } : {})}>
      <Brackets />
      {role && <span className="fd-role">{ROLE_LABEL[role]}</span>}
      <span className="fd-gc-img" aria-hidden="true">
        <FindPoster game={g} variant="wide" eager={eager} />
        {winter && <FrostOverlay text={winter} />}
      </span>
      <div className="fd-body">
        <div className="fd-head">
          <div className="fd-namerow">
            {showRank && <b className="fd-rank" aria-label={`${rank}위`}>{rank}</b>}
            <GameLink href={`/games/${g.id}`} className="fd-name">{gameName(g)}</GameLink>
          </div>
          {(!soon || players) && (
            <div className="fd-info">
              {/* 이름 링크가 덮은 카드 위로 올려야 말풍선이 뜬다 — 누르면 똑같이 상세로, 탭 순서에는 넣지 않는다 */}
              {!soon && (
                <GameLink href={`/games/${g.id}`} className="fd-rating" tabIndex={-1}>
                  <ReviewRating summary={g.review_summary} percent={g.review_percent} total={g.review_total} />
                </GameLink>
              )}
              {players && <span className="fd-meta">{players}</span>}
            </div>
          )}
        </div>
        {blurb && <p className={!night ? 'fd-blurb' : winter ? 'fd-tc' : 'fd-tc is-plain'}>{blurb}</p>}
        <Why g={g} q={q} ctx={ctx} tour={tour} />
        <div className="fd-foot">
          <span className="fd-price-line">
            <Price g={g} />
            {all && <span className="fd-all">{all.word} 다 사면 ₩{all.total.toLocaleString('ko-KR')}</span>}
          </span>
          {COMPARE_ENABLED && <Compare g={g} picked={picked.includes(g.id)} onCompare={onCompare} />}
        </div>
      </div>
    </li>
  );
}

// 1~3등 — 데스크톱은 왼쪽 큰 카드 1개 + 오른쪽 2개, 휴대폰은 세로로 쌓기
export function FindHero({ games, roles, env }: { games: Game[]; roles: (RoleKey | null)[]; env: CardEnv }) {
  return (
    <ul className="fd-hero" aria-label="먼저 볼 게임">
      {games.map((g, i) => (
        <FindGameCard key={g.id} g={g} rank={i + 1} variant={i === 0 ? 'main' : 'side'} env={env} role={roles[i] ?? null} tour={i === 0} total={i === 0} eager />
      ))}
    </ul>
  );
}

// 결과 중간 줄 — "넷이 다 사도 3만 원 안 넘는 게임". 겨울 세일 게임 링크는 세일 기간에만
export function FindStrip({ strip, night }: { strip: Strip; night: boolean }) {
  return (
    <li className="fd-strip">
      <div className="fd-strip-head">
        <h2 className="fd-strip-title">{stripTitle(strip.word, strip.max)}</h2>
        {night && <a className="fd-strip-link" href="/winter-sale">겨울 세일 게임 보기 →</a>}
      </div>
      <ul className="fd-strip-list">
        {strip.games.map(({ game, total }) => (
          <li key={game.id} className="fd-hv fd-strip-item">
            <span className="fd-strip-img" aria-hidden="true"><FindPoster game={game} variant="wide" /></span>
            <GameLink href={`/games/${game.id}`} className="fd-strip-name">{gameName(game)}</GameLink>
            <span className="fd-strip-price">{strip.word} <b>₩{total.toLocaleString('ko-KR')}</b></span>
          </li>
        ))}
      </ul>
    </li>
  );
}
