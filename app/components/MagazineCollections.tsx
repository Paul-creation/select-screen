'use client';

import { useState } from 'react';
import { CollectionOpen, CollectionRow } from './CuratorGames';
import type { MCollection } from '../lib/curatorMagazine';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 카드 칸은 목록(gameIndex)과 같은 느슨한 모양
type Game = any;

// 모음 — 모음집마다 한 줄(제목·게임 수·썸네일), "펼치기"를 누르면 지금 모음집 카드가 그대로 열린다
export default function MagazineCollections({ collections, games, curator }: { collections: MCollection[]; games: Record<string, Game>; curator: string }) {
  const [opened, setOpened] = useState<string[]>([]);
  return (
    <div className="cv-colls">
      {collections.map((c) => {
        const card = { s: { key: c.key, url: c.url, postedAt: c.postedAt, title: c.title, titled: c.titled, postType: 'collection' as const, gameIds: c.gameIds, intro: c.intro, notes: c.notes }, ids: c.gameIds };
        return opened.includes(c.key)
          ? <CollectionOpen key={c.key} card={card} games={games} curator={curator} latest={false} />
          : <CollectionRow key={c.key} card={card} games={games} onOpen={() => setOpened((o) => [...o, c.key])} />;
      })}
    </div>
  );
}
