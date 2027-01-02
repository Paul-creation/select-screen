@AGENTS.md

# Select Screen

친구랑 할 게임을 인원·가격·할인·진입장벽·PC 사양으로 비교하는 한국어 사이트. Next.js + Supabase + Vercel(Hobby). 화면엔 "Select Screen"만 쓰고 옛 이름(JamiDuNow·재밌드나)은 구조화 데이터에만 쓴다.
- 현재 상황·로드맵: docs/STATUS.md (있으면 작업 전에 읽기)
- 디자인 원칙: docs/design.md (UI를 건드리면 먼저 읽기). 시각 디자인 원칙은 재검토 중 — 사용자 지시가 우선.

## 세션과 브랜치
- 세션은 J, K 두 개. 다른 세션의 worktree는 건드리지 않는다. 필요하면 원격 브랜치로 새 worktree를 만든다.
- 작업은 origin/main 기준 새 worktree에서 한다. npm ci부터 하고 심볼릭 링크는 쓰지 않는다.
- 커밋 메시지는 feat(범위): / fix(범위): / docs(범위): / chore(범위): 형식. 지시문 끝에 있는 메시지를 그대로 쓴다.
- 기능 브랜치만 푸시한다. rebase한 기능 브랜치는 --force-with-lease로 푸시해도 된다. main에는 force 금지.
- 다른 브랜치와 같은 파일을 건드려 rebase 중 충돌하면 해결하지 말고 멈춘다. 충돌 파일과 양쪽 내용을 보여주고 지시를 기다린다.

## 머지
- 머지는 /merge <브랜치> 절차를 따른다.
- UI가 바뀌는 브랜치: 사용자가 프리뷰를 확인하고 지시할 때만 머지한다.
- 스크립트·CI·문서만 바뀌는 브랜치(noah/ 브랜치는 제외): build와 test가 통과하면 바로 머지해도 된다. 단, workflow 실행 시간·DB 쓰기·알림에 영향이 있으면 보고하고 기다린다.

## DB
- 읽기는 서비스 키로 해도 된다.
- 쓰기(마이그레이션, insert·update·delete)는 직접 실행하지 않는다. SQL은 주석 없이 보고서에 전문을 적고, 사용자가 Supabase SQL 에디터에서 실행한다.
- 스크립트의 --apply 실행은 지시가 있을 때만 한다. /curator-import 실행 요청은 그 게시물에 대한 bulk-import --apply 허락으로 본다.
- 정기 수집을 수동으로 돌려야 하면 workflow 전체 말고 해당 스크립트만 직접 실행한다.

## 보고
- 보고서는 파일로 저장하지 말고 답변에 바로 적는다.
- 포함할 것: 커밋 해시, build·test 결과, 바뀐 것, 사용자가 정해야 할 것, 프리뷰에서 볼 것.
- "확인하지 못한 것"을 길게 나열하지 않는다. 대신 "프리뷰에서 볼 것"을 최대 3줄로 적는다(어느 URL에서 무엇을 보면 되는지).
- 로그인·권한 때문에 못 한 확인은 막힌 것으로 보고하지 않는다.
- 스크래치·스크린샷은 /workspaces 아래 레포 밖에 둔다(예: /workspaces/shots).

## 프리뷰
- 주소는 추측해서 적지 않는다. GitHub 배포 상태에 실제로 올라온 주소를 확인해서 적는다: `gh api "repos/Paul-creation/select-screen/deployments?sha=<커밋>"`으로 배포 id를 찾고, `repos/Paul-creation/select-screen/deployments/<id>/statuses`의 `environment_url`. 배포가 아직 없거나 실패했으면 그렇게 적는다.
- 프리뷰(Vercel) 접속·로그인·우회·화면 확인을 하지 않는다(Paul이 직접 본다).
- 화면 확인은 로컬(next start)에서만 한다: 스크린샷(1440px·375px), 가로 넘침, 수치 확인. 로그인이 필요한 화면은 가짜 주입으로 로컬에서만 확인한다.
- ISR(revalidate 300) 때문에 데이터를 갱신한 뒤 화면 반영은 5~10분 늦을 수 있다.

## 인스타
- 훅·썸네일·캡션에 '아무도 모르는', '묻혀있는' 같이 인지도를 단정하는 표현 금지 — 친구랑 할 때 생기는 상황으로 훅을 쓸 것
- 한국어 이름만 있는 게임은 영상·캡션에 영어 원제를 괄호로 같이 표기 (예: 프랫폴 (Pratfall))
- 릴스 마지막 멘트는 고정 — 출시 예정은 Trash Island 템플릿, 출시작은 CRACK 템플릿(생성기가 자동 선택)
- CRACK(Rafoli) 원본 클립은 개발사 허락받음(2026-11-02, 인스타 숏폼 한정), 게시 전 개발사에게 영상 먼저 전달
- worktree를 지우기 전에 scripts/insta/cache·out의 내레이션 캐시와 클립 원본을 메인 폴더로 옮길 것

## 같이 개발하기 (Paul·노아)
- 작업 하나에 브랜치 하나. 최신 origin/main에서 만들고, 1~3일 안에 끝낼 크기로 나눈다. 머지하면 지운다.
- 이름: Paul은 feat/·fix/·docs/·chore/, 노아의 개발 작업은 noah/<작업이름>, 노아의 인스타 작업은 기존 규칙 그대로.
- 시작할 때 원격 브랜치를 확인하고, 다른 브랜치가 같은 파일을 고치고 있으면 작업을 멈추고 알린다.
- 노아의 개발 브랜치는 푸시한 뒤 PR을 만든다. PR에는 바뀐 것, 확인할 화면, build·test 결과를 쉬운 말로 적는다. 머지는 Paul만 한다.
- 노아의 PR에서는 docs/STATUS.md를 고치지 않는다(충돌 방지). 머지한 뒤 Paul 세션이 반영한다.
- 충돌이 나면 마음대로 해결하지 말고 양쪽 내용을 쉬운 말로 설명하고 묻는다.
- 마이그레이션·DB 쓰기·Vercel 설정·비밀값 변경은 Paul만 한다. 노아 작업에 필요하면 PR에 적어서 요청한다.

## 인스타 담당 (노아)
- 노아(GitHub NoahDyKim)의 세션은 scripts/insta/, data/insta/, docs/insta/, public/insta/ 안에서 자유롭게 수정한다. 바뀐 파일이 전부 이 경로 안이면 "세션과 브랜치"·"머지"의 기능 브랜치 규칙과 달리 main에 직접 머지·푸시해도 된다.
- 이 경로 밖 파일이 하나라도 바뀌면 insta/* 브랜치로 푸시만 하고 Paul에게 넘긴다. 머지하지 않는다.
- 노아는 DB 쓰기·마이그레이션·Vercel 설정·비밀값(Codespaces secrets 포함) 변경을 하지 않는다.
- 인스타용 DB 데이터(curator_game_queue 등)가 필요하면 SQL을 한 줄로 만들어 Paul에게 전달한다. Supabase 입력은 Paul만 한다. Claude가 실행하지 않는다.
- 노아의 Codespace 준비물: .devcontainer/, .env.example 인스타 섹션, scripts/insta/requirements.txt, docs/insta/README.md. 자산(crack 클립·효과음·BGM)은 git에 없고 Google Drive에서 받는다.

## 보안 점검
- security-check는 로그인·세션·쓰기 API·마이그레이션·권한·비밀 키·관리자 변경이 있을 때만 머지 전에 실행한다.

## 내용 원칙
- 화면에는 데이터로 확인되는 사실만 쓴다.
- 큐레이터 페이지는 consent_status=granted가 되기 전까지 공개하지 않는다. 연락 메시지에는 공개 링크가 아니라 스크린샷을 첨부한다(관리자 로그인 후 /c/<handle>?preview=1). 수익화(광고·유료 노출·제휴)를 시작하기 전에는 모든 큐레이터에게 사전 연락해 협의한다. 큐레이터가 직접 소개하지 않은 게임을 그 큐레이터 추천처럼 보이게 하지 않고, 공식 제휴처럼 보이는 표현을 쓰지 않는다.

## 코드·데이터 규칙 (기존 프로젝트 규칙)
위 "세션과 브랜치"·"머지"·"DB"·"보고" 규칙과 겹치거나 어긋나는 항목은 위 규칙이 우선한다.

- AI(Anthropic) 호출은 반드시 `app/lib/aiGuard.ts`의 `guardedClaudeFetch`로만 한다. `fetch`로 `api.anthropic.com`을 직접 부르지 않는다. (`scripts/` 폴더는 예외)
  - 예외 — `/api/pick`(알아서 골라줘)은 공식 SDK(`@anthropic-ai/sdk`)로 직접 부른다. guardedClaudeFetch는 브라우저당 하루 3회·쿠키 필수라 시간당 한도(로그인 전 10·후 30)와 맞지 않아서다. 대신 `aiGuard`의 `checkGlobalAiCap`·`recordAiCall`로 사이트 전체 하루 상한(1000회, 다른 AI 기능과 합산)을 같이 쓰고, 넘으면 AI를 부르지 않고 fallback으로 내보낸다. 캐시에서 나간 응답은 세지 않는다. 새 AI 호출은 이 두 방식 중 하나만 쓴다.
- 로컬에서 /api/pick 등 AI 라우트를 확인할 때는 ANTHROPIC_API_KEY를 비운 채로 서버를 띄우거나 mock을 써서 실제 호출이 나가지 않게 한다. 실제 호출이 꼭 필요하면 먼저 물어본다.
- AI 모델은 기본으로 Haiku를 쓰고, 웹 검색 도구는 꼭 필요할 때만 쓴다. 비용이 드는 작업은 실행 전에 예상 비용을 먼저 알려준다.
- `price_history` 같은 기록 테이블의 데이터를 지우는 코드는 만들지 않는다. 필요하면 먼저 물어본다.
  - 기록 테이블 삭제 금지의 예외 — 개인정보처리방침에 따른 post_reports·feedback 1년 경과분 삭제(`scripts/purge-old-records.mjs`), ip_hash 90일 경과분 비우기(`scripts/purge-ip-hash.mjs`), find_stats 1년 경과분 삭제(`scripts/purge-old-records.mjs`). 그 외 삭제는 여전히 금지
  - 기록 테이블 삭제 금지의 예외 — `user_owned_games`는 스팀 상태의 사본(캐시)이라 동기화할 때 통째로 교체(삭제 후 다시 채움)해도 된다.
  - 기록 테이블 삭제 금지의 예외 — 회원 탈퇴 시 `users`와 그 하위 표(`on delete cascade`로 따라 지워지는 표) 삭제.
  - 기록 테이블 삭제 금지의 예외 — `used_openid_nonces`는 기록 테이블이 아니라 보안용 임시 표라, 하루 지난 행은 로그인 콜백이 지워도 된다.
- 데이터를 채우는 스크립트는 이미 있는 값을 덮어쓰지 않고, 한 번 처리한 항목은 다시 처리하지 않게 만든다.
- 새 영어 태그는 Supabase `tag_map` 표에 번역을 추가한다. 매주 갱신 때 자동 반영되고, 바로 반영하려면 Supabase에서 `select normalize_tags();` 를 실행한다.
- 화면에 보이는 문구는 한국어로 쓴다.
- `.env.local`과 비밀 키는 절대 커밋하지 않는다.
- 코드를 고친 뒤에는 커밋 메시지를 한 줄로 제안한다. 형식: `feat(범위): 설명`
- 커밋 규칙 (여러 세션이 동시에 작업할 수 있음):
  - `git add -A` / `git add .` 금지. 내가 바꾼 파일만 경로를 지정해서 add 한다.
  - `git add`가 하나라도 실패하면 커밋하지 말고 멈춘다. (`git add ... && git commit ...`처럼 이어 붙이기)
  - 커밋 전에 `git diff --cached --stat`으로 들어갈 파일 목록을 확인한다.
  - main에는 force 금지(`--force`, `--force-with-lease` 모두). 기능 브랜치는 rebase 뒤 `--force-with-lease`로 푸시해도 된다.
- 보안 관련 코드를 바꾸면 `scripts/security-check.mjs` 실행을 제안한다.
- 더 빠르거나 간단한 방법이 있으면 먼저 알려준다.
- worktree에서 빌드할 때는 node_modules 심볼릭 링크를 쓰지 말고(Turbopack이 거부함) 처음부터 npm ci로 설치한다. .env.local은 복사하되 커밋하지 않는다.

## 자동 진행 규칙 (묻지 말고 처리)
위의 기존 규칙이 우선한다. 이 섹션은 기존 규칙이 허락하는 범위 안에서만 적용한다.

- lint: 전체 에러 수가 main보다 늘지 않았으면 그냥 진행하고 숫자만 보고한다. 바꾼 파일에 새 에러가 생겼으면 고친다.
- 문서·스크립트·테스트만 바뀐 브랜치(noah/ 브랜치는 제외): build와 test가 통과하면 main에 바로 머지하고 푸시한다. 단, workflow 실행 시간·DB 쓰기·알림에 영향이 있으면 보고하고 기다린다.
- 화면(UI)이 바뀐 브랜치: Paul이 프리뷰를 보고 "머지"라고 할 때까지 머지하지 않는다.
- 머지한 다음: /merge 절차대로 worktree와 로컬·원격 브랜치를 지운다. docs/STATUS.md를 갱신한다.
- 이미 알려진 경고(security-check의 max_players=1, 미동의 큐레이터 생략 등)는 다시 보고하지 않는다. 새로 생긴 경고만 보고한다.
- 되돌릴 수 있는 작은 선택(문구, 기본값, 순서 등)은 더 나은 쪽으로 골라 진행하고 보고서에 한 줄로 적는다. 되돌리기 어려운 것(DB 쓰기, 삭제, 비용이 드는 호출, 보안)만 묻는다.
- 커밋 메시지를 따로 안 받았으면 "종류(범위): 한국어 요약" 형식으로 직접 쓴다.

## 항상 지킬 것
- DB에 쓰는 SQL은 실행하지 말고 채팅에 한 줄로 준다. 미리 확인받은 스크립트(bulk-import 등)만 직접 실행한다.
- 로컬에서 AI 라우트(/api/pick 등)를 실제로 호출하지 않는다.
- 키 값은 출력하거나 커밋하지 않는다(레포가 public).
- 보고서는 "결과 / 바뀐 것 / 정해줄 것" 순서로 쓰고, 정해줄 것이 없으면 그 칸을 뺀다.
