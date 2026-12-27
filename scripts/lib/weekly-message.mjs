// scripts/lib/weekly-message.mjs — 매주 갱신 요약 문장 만들기 (순수 함수)
const LIST_MAX = 10; // 디스코드 한 메시지 2,000자 안에 들어가게
const DISCORD_MAX = 1900;

export function collectLine(label, s) {
  if (!s) return `${label}: 기록 없음 (단계가 끝까지 못 돌았음)`;
  return `${label}: 추가 ${s.added} · 실패 ${s.failed} · 시간 초과로 못 본 ${s.unseen}`;
}

const range = (g) => `${g.min_players ?? '?'}~${g.max_players ?? '?'}`;
function section(title, rows, line) {
  if (!rows.length) return [];
  return [`${title} ${rows.length}개`, ...rows.slice(0, LIST_MAX).map((r) => `· ${line(r)}`), ...(rows.length > LIST_MAX ? [`· 그 밖 ${rows.length - LIST_MAX}개`] : [])];
}

// check: judgeGames 결과(이번 주 게임만) 또는 null(대조 실패)
export function weeklyMessage({ bulk, coop, check, checkError }) {
  const lines = ['🗓️ **매주 갱신 요약**', collectLine('판매 순위', bulk), collectLine('협동 신작', coop)];
  if (!check) lines.push(`인원 대조: 못 함${checkError ? ` (${checkError})` : ''}`);
  else {
    lines.push(
      ...section('⚠️ 소개문과 인원이 어긋남', check.wrong, ({ game, fix }) => `${game.name} (${game.steam_appid}): DB ${range(game)} → ${range({ ...game, ...fix })}`),
      ...section('❓ 소개문 인원을 확인해 볼 것', check.ambiguous, ({ game, values }) => `${game.name} (${game.steam_appid}): DB ${range(game)}, 소개문 ${values.join('/')}`),
      ...section('⬜ 최대 인원이 빔', check.blank, ({ game }) => `${game.name} (${game.steam_appid})`),
    );
    if (!check.wrong.length && !check.ambiguous.length && !check.blank.length) lines.push('인원 대조: 어긋나거나 빈 게임 없음');
  }
  const text = lines.join('\n');
  return text.length > DISCORD_MAX ? `${text.slice(0, DISCORD_MAX)}\n…(전체는 Actions 요약)` : text;
}
