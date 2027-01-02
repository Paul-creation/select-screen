// 비교 숨김 스위치(compareFlag.ts) — 같은 화면 코드를 false·true 두 값으로 불러와 그려 본다
// 주소에 붙인 ?compare= 값이 가져오는 파일들에 그대로 이어져서, 값마다 모듈이 따로 만들어진다
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks, createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const ts = createRequire(import.meta.url)('typescript');
const stub = (source) => ({ format: 'module', source, shortCircuit: true });
// 담긴 게임이 있는 상태로 고정 — 알약(CompareTray)은 비어 있으면 원래 안 보인다
const STORE = `export const useComparePick = () => ({ ids: ['a', 'b'], bumpAt: 0 });
export const readPick = () => ['a', 'b']; export const readMeta = () => ({}); export const writePick = () => {};`;

registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.startsWith('stub:')) return next(spec, { ...ctx, parentURL: import.meta.url });
    const flag = ctx.parentURL ? new URL(ctx.parentURL).searchParams.get('compare') : null;
    if (spec.endsWith('.css')) return { url: 'stub:css', shortCircuit: true };
    if (spec === 'next/link' || spec === 'next/navigation') return { url: `stub:${spec}`, shortCircuit: true };
    let target = spec;
    if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:')) {
      const base = new URL(spec, ctx.parentURL);
      const ext = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts'].find((e) => existsSync(fileURLToPath(base) + e) && (e || /\.\w+$/.test(spec)));
      if (ext) target = spec + ext;
    }
    const r = next(target, ctx);
    if (!flag || !r.url.startsWith('file:') || r.url.includes('/node_modules/')) return r;
    return { ...r, url: `${r.url.split('?')[0]}?compare=${flag}`, shortCircuit: true };
  },
  load(url, ctx, next) {
    if (url === 'stub:css') return stub('');
    if (url === 'stub:next/link') return stub(`import React from 'react'; export default ({ prefetch, ...p }) => React.createElement('a', p);`);
    if (url === 'stub:next/navigation') return stub(`export const usePathname = () => '/'; export const useRouter = () => ({}); export const useSearchParams = () => new URLSearchParams();`);
    if (!url.startsWith('file:') || url.includes('/node_modules/')) return next(url, ctx);
    const u = new URL(url);
    const path = fileURLToPath(u);
    const flag = u.searchParams.get('compare');
    if (flag && path.endsWith('/lib/compareFlag.ts')) return stub(`export const COMPARE_ENABLED = ${flag};`);
    if (flag && path.endsWith('/lib/compareStore.ts')) return stub(STORE);
    if (path.endsWith('.json')) return stub(`export default ${readFileSync(path, 'utf8')};`);
    if (!/\.tsx?$/.test(path)) return next(url, ctx);
    const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), {
      fileName: path,
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    });
    return stub(outputText);
  },
});

const load = (path, on) => import(`${new URL(path, import.meta.url)}?compare=${on}`);
const html = (type, props) => renderToStaticMarkup(React.createElement(type, props));
const game = { id: 'a', name: 'Game A', max_players: 4 };
const compare = { selected: false, disabled: false, onToggle() {} };

test('실제 값은 꺼짐(false)', async () => {
  assert.equal((await import('./compareFlag.ts')).COMPARE_ENABLED, false);
});

for (const on of [false, true]) {
  const label = on ? '켜면 예전처럼 보임' : '끄면 안 보임';
  const check = (out, re, what) => assert.equal(re.test(out), on, `${what}: ${label}`);

  test(`메뉴 — ${label}`, async () => {
    const { MENU } = await load('../components/home/menuItems.ts', on);
    assert.equal(MENU.some((m) => m.href === '/compare'), on);
  });

  test(`상세 담기 버튼(가격 카드·하단 바)과 알약 — ${label}`, async () => {
    const { default: Add } = await load('../components/AddToCompare.tsx', on);
    check(html(Add, { gameId: 'a', name: 'A' }), /compare-add/, '가격 카드');
    check(html(Add, { gameId: 'a', name: 'A', compact: true }), /dx-buybar-compare/, '하단 바');
    const { default: Tray } = await load('../components/CompareTray.tsx', on);
    check(html(Tray, {}), /ctray/, '알약');
  });

  test(`목록 카드의 + 비교 — ${label}`, async () => {
    const { FindGameCard } = await load('../components/find/FindList.tsx', on);
    const env = { q: { tags: [], ex: [], act: [], barrier: [] }, ctx: {}, night: false, picked: [], onCompare() {}, n: null, stats: false };
    const { parseQuery } = await load('./abSearch.ts', on);
    const { makeAbCtx } = await load('./abCtx.ts', on);
    check(html(FindGameCard, { g: game, rank: 1, variant: 'grid', env: { ...env, q: parseQuery(new URLSearchParams()), ctx: makeAbCtx(null) } }), /fd-cmp/, '/find');
    const { default: GameCard } = await load('../components/home/GameCard.tsx', on);
    check(html(GameCard, { game, compare }), /compare-btn/, 'GameCard');
    const { default: ResultCard } = await load('../components/search/ResultCard.tsx', on);
    check(html(ResultCard, { game, tree: null, view: 'row', compare }), /compare-btn/, 'ResultCard 행');
    check(html(ResultCard, { game, tree: null, compare }), /compare-btn/, 'ResultCard 카드');
  });

  test(`이용 가이드 항목·문구 — ${label}`, async () => {
    const { GUIDE_SECTIONS, GUIDE_META } = await load('./guideCopy.ts', on);
    assert.equal(GUIDE_SECTIONS.some((s) => s.id === 'compare'), on);
    check(JSON.stringify([GUIDE_SECTIONS, GUIDE_META]), /비교, |\/compare/, '가이드');
  });
}

// 통째로 그리기 어려운 곳(DB를 읽는 화면)은 스위치를 거치는지 소스로 확인
test('/find 안내 줄·커뮤니티 비교 링크·소개 페이지도 같은 값을 따름', () => {
  const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  assert.match(src('../components/find/FindPage.tsx'), /\{COMPARE_ENABLED && <p className="fd-toolbar-note"/);
  assert.match(src('../components/community/PostRelatedCard.tsx'), /canCompare = COMPARE_ENABLED && /);
  assert.match(src('../about/page.tsx'), /\{COMPARE_ENABLED && <li><strong>게임 비교/);
});
