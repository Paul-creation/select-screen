// scripts/lib/import-stats.mjs — 새 게임 수집 단계의 추가·실패·못 본 수를 다음 단계(weekly-summary)에 넘기는 파일
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const file = (name, dir) => `${dir}/import-stats-${name}.json`;

export function writeStats(name, stats, dir = 'scripts/.cache') {
  mkdirSync(dir, { recursive: true });
  writeFileSync(file(name, dir), JSON.stringify({ at: new Date().toISOString(), ...stats }, null, 1));
}

// sinceMs보다 먼저 쓴 파일(지난 실행의 것)이나 없는 파일은 null
export function readStats(name, sinceMs = 0, dir = 'scripts/.cache') {
  try {
    const s = JSON.parse(readFileSync(file(name, dir), 'utf8'));
    return Date.parse(s.at) >= sinceMs ? s : null;
  } catch { return null; }
}
