// 시험 서버에만 디스코드 명령 두 개를 등록하고 봇 초대 주소를 보여준다 (토큰은 출력하지 않는다)
// 실행: node --env-file=.env.local scripts/discord-register.mjs
const { DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token, DISCORD_TEST_GUILD_ID: guild } = process.env;
const missing = Object.entries({ DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token, DISCORD_TEST_GUILD_ID: guild }).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`환경 변수가 없어요: ${missing.join(', ')}`);
  process.exit(1);
}

console.log(`봇 초대 주소:\nhttps://discord.com/oauth2/authorize?client_id=${app}&scope=bot+applications.commands&permissions=84992\n`);

// 이름은 app/lib/discord/potBot.ts의 COMMAND_POT·COMMAND_CLIP과 같아야 한다 (potBot.test.mjs가 확인)
const commands = [
  { type: 1, name: '팟', description: '오늘 같이 할 사람 모으기' },
  { type: 3, name: '우리 팟에 담기' },
];
// 서버(guild) 등록 — 전역 등록은 하지 않는다
const res = await fetch(`https://discord.com/api/v10/applications/${app}/guilds/${guild}/commands`, {
  method: 'PUT',
  headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify(commands),
});
if (!res.ok) {
  const { code, message } = await res.json().catch(() => ({}));
  console.error(`명령 등록 실패: HTTP ${res.status} ${code ?? ''} ${message ?? ''}`);
  console.error('403·Missing Access면 위 초대 주소로 봇을 시험 서버에 먼저 초대해 주세요.');
  process.exit(1);
}
console.log('시험 서버에 명령 2개를 등록했어요: /팟, 우리 팟에 담기');
