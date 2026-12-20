// node로 app/lib의 .ts를 바로 불러올 때 쓰는 resolve 훅 — 확장자 없는 상대 경로(import './supabase')에 .ts를 붙여 준다
export async function resolve(specifier, context, next) {
  if (/^\.{1,2}\//.test(specifier) && !/\.[a-z]+$/i.test(specifier)) {
    try { return await next(`${specifier}.ts`, context); } catch { /* 폴더 index 등은 아래 기본 처리 */ }
  }
  return next(specifier, context);
}

// .ts 안의 import x from './x.json'(import 속성 없음)도 읽는다
export async function load(url, context, next) {
  if (url.endsWith('.json')) return next(url, { ...context, importAttributes: { ...context.importAttributes, type: 'json' } });
  return next(url, context);
}
