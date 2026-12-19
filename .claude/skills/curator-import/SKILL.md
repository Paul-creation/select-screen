---
name: curator-import
description: 인스타 큐레이터(겜로그·게임 큐레이션 등) 게시물을 큐레이터 아카이브에 넣을 때 쓴다. 게시물 링크와 게임 목록을 받아 DB 확인, Steam 후보, 게임 추가, 게시물 연결, 캐시 갱신까지 한 번에 한다.
---

# 큐레이터 게시물 넣기

## 입력 (Paul이 붙여넣는 형식)
- 큐레이터: 겜로그 / 게임 큐레이션 / … (핸들)
- 게시물 링크, 게시일
- 종류: 단일 / 모음집
- 제목, 소개(모음집일 때)
- 게임 목록: "게시물에 적힌 이름 | 게시물 한 줄" 형식, 순서대로

## 순서
1. `curators`에서 핸들로 계정을 찾아 `consent_status`가 `granted`인지 읽기로 확인한다. `granted`가 아니면(pending·revoked) 멈추고 알린다.
2. `curator_posts`에 같은 `post_url`이 있는지 확인한다(링크는 `app/lib/curatorImport.ts`의 `normalizePostUrl` 형태로 맞춘다). 이미 있으면 멈춘다. 대기열에 쌓인 건 `curator_game_queue`도 같이 본다.
3. 게임마다 `games`에 있는지 읽기로 확인한다. `name`, `display_name`, `search_name_ko`(한국어 이름), 영문 이름, `hidden`, `steam_appid`까지 본다. 이름 매칭은 `matchGames`(`app/lib/curatorImport.ts`) 방식과 같게 한다.
4. 없는 게임은 Steam에서 appid를 찾는다.
   - 이름이 정확히 같은 후보가 하나뿐이면 바로 진행한다.
   - 후보가 여럿이거나 정확히 같은 이름이 없으면, 표(appid · 이름 · 개발사 · 출시일 · 인원)로 보여주고 멈춘다. ← 여기서만 Paul 확인을 기다린다.
5. 확정된 appid는 `data/meta/curator-games.json`(`[{ "steam_appid": "...", "name": "..." }]`)에 더하고(이미 있는 항목은 그대로) 실행한다.
   - 미리보기: `node --env-file=.env.local scripts/bulk-import.mjs --curator data/meta/curator-games.json`
   - 반영: 같은 명령에 `--apply`. 끝에서 `fill-new-game`이 자동으로 새 게임만 보강한다(`enrich-itad-heat`로 ITAD 역대 최저가 포함, 출시 예정 게임은 제외). `--no-fill`은 쓰지 않는다.
   - 가격·리뷰·동접은 다음 데일리가 채운다.
6. 게시물을 `curator_posts`에 연결한다. 한 게임당 한 행이고 컬럼은 `curator_id, game_id, post_url, post_type('single'|'collection'), post_title, posted_at, position, collection_intro`이다.
   - `position`: 게시물에 나온 순서대로 1부터 넣는다. 화면은 같은 게시물 안에서 `position` 오름차순으로 보여준다.
   - `post_title`: 게시물 제목이고 그 게시물의 모든 행에 같은 값을 넣는다. 단일 게시물은 게시물 한 줄 문구를 그대로 넣는다(120자 제한이라 넘으면 자르지 말고 알린다).
   - `collection_intro`: 모음집 소개. 같은 게시물의 모든 행에 같은 값을 넣고, 소개가 없거나 단일이면 null이다. 원문 그대로 넣는다.
   - `item_note`: 게임별 큐레이터 한 줄. 게시물에 적힌 게임별 문구를 원문 그대로 넣는다. 글자 수 제한 없이 자르지 않고, 문구가 없으면 null이다. 모음집 카드에서 포스터에 마우스를 올리면 툴팁으로 보인다. (120자 제한은 `post_title`에만 해당)
   - 게임이 5번에서 막 들어와 `game_id`를 알아야 하면 `steam_appid`로 읽어 온다.
   - 쓰기는 SQL로만 한다. 실행하지 말고 채팅에 한 줄로 준다(Paul이 Supabase SQL 에디터에서 실행). 게임이 아직 DB에 없는 경우 대안은 `curator_game_queue`(`appid, curator_id, post_url, post_type, post_title, posted_at`) insert 한 줄이고, 다음 데일리의 `import-curator-queue --apply`가 가져와 연결한다. 대기열 경로는 `position`·`collection_intro`·`item_note`를 아직 안 옮기므로, 이 경우 연결된 뒤 `position`·`collection_intro`·`item_note`를 `update`로 채울 SQL도 같이 준다.
7. SQL 실행 뒤(또는 연결이 끝난 뒤) `/c/[handle]`, 메인, 새 게임 상세 페이지를 갱신한다. `POST {NEXT_PUBLIC_SITE_URL}/api/admin/revalidate`에 `x-admin-key: $ADMIN_REVALIDATE_KEY`, 본문 `{ "curators": ["<handle>"], "ids": ["<game uuid>", ...] }`(`scripts/lib/revalidateGames.mjs`의 `revalidateCurators`와 같음). 키 값은 출력하지 않는다. 키가 없으면 생략하고 하루 안에 저절로 갱신된다고 보고한다.
8. 숨김 게임은 이유(`hidden`, 판정 사유)만 보고한다. 숨김을 풀지 않는다.

## 하지 말 것
- 게시물에 적힌 가격이나 할인 기간을 DB에 넣지 않는다. 가격은 Steam과 ITAD 값만 쓴다.
- 직접 해보지 않은 정보로 문구를 고치지 않는다. 큐레이터 문구는 원문 그대로 둔다.
- 프리뷰 화면 확인은 하지 않는다. Paul이 직접 본다.
- 큐레이터가 직접 소개하지 않은 게임을 그 큐레이터 추천처럼 연결하지 않는다.

## 보고 형식
| # | 게임 | 상태(기존/새로 추가/숨김) | appid | 상세 페이지 |
그 밑에 "정해줄 것"은 정말 필요할 때만 적는다.
