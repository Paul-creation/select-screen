// "잘 맞는 순" 기준표 — 인원 × 방식 조합마다 /find와 같은 판정(filterGames)과 정렬(sortGames fit)로 TOP 10 이름을 뽑는다
// 실행: node --env-file=.env.local scripts/fit-snapshot.mjs <저장할 파일>  (읽기 전용, DB에 쓰지 않는다)
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
register('./lib/ts-resolve.mjs', import.meta.url);

const { getGameIndex } = await import('../app/lib/gameIndex.ts');
const { filterGames } = await import('../app/lib/findSearch.ts');
const { sortGames, EMPTY_QUERY, NO_TAGS } = await import('../app/lib/abSearch.ts');

const out = process.argv[2];
if (!out) { console.error('사용법: node --env-file=.env.local scripts/fit-snapshot.mjs <저장할 파일>'); process.exit(1); }

const WHO = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ label: `${n}명`, p: { n } })),
  { label: '5~16명', p: { n: 5, nTo: 16 } },
  { label: '2~4명', p: { n: 2, nTo: 4 } },
];
const HOW = [['없음', null], ['coop', 'coop'], ['pvp', 'pvp'], ['party', 'party'], ['brain', 'brain']];

const games = await getGameIndex();
const env = { tree: null, ctx: NO_TAGS, kw: () => true, myPc: null, owned: null };
const nameOf = (g) => g.display_name || g.name;

const lines = [`# 잘 맞는 순 기준표`, '', `게임 ${games.length}개 · 조합마다 filterGames + sortGames(fit) TOP 10 (태그 나무 없이 판정 — 파티·머리 맞대기·장르 태그 규칙은 테마·장르·활동 칸만 본다)`, ''];
const firsts = new Map();
const top5 = new Set();
let stardew = 0;
let combos = 0;
for (const w of WHO) {
  for (const [hl, how] of HOW) {
    const q = { ...EMPTY_QUERY, ...w.p, how, sort: 'fit' };
    const list = sortGames(filterGames(games, q, env), q, env.ctx);
    combos++;
    const names = list.slice(0, 10).map(nameOf);
    lines.push(`## ${w.label} · ${hl} (후보 ${list.length}개)`, ...names.map((n, i) => `${i + 1}. ${n}`), '');
    if (names[0]) {
      firsts.set(names[0], (firsts.get(names[0]) ?? 0) + 1);
      if (/stardew|스타듀/i.test(names[0]) || /stardew/i.test(list[0].name ?? '')) stardew++;
    }
    names.slice(0, 5).forEach((n) => top5.add(n));
  }
}
lines.push('## 요약', '', `- 조합 ${combos}개`, `- 1등 게임 종류 수: ${firsts.size}`, `- 전체 TOP 5에 나온 서로 다른 게임 수: ${top5.size}`, `- 스타듀 밸리가 1등인 횟수: ${stardew}`, '', '1등 분포:', ...[...firsts].sort((a, b) => b[1] - a[1]).map(([n, c]) => `- ${n}: ${c}회`), '');
writeFileSync(out, lines.join('\n'));
console.log(lines.slice(-(firsts.size + 8)).join('\n'));
