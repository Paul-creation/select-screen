// 실행: npm test — 디스코드 봇. DB 대신 메모리 저장소, 디스코드 API 대신 가짜를 쓴다
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { verifyDiscordRequest } from './verify.ts';
import { COMMAND_CLIP, COMMAND_POT, discordGuestHash, playerName, route } from './potBot.ts';
import { ERROR_TEXT, gameInfo } from './potMessage.ts';
import { CLIP_TEXT, matchPot } from './clip.ts';
import { ourRecord } from './recap.ts';
import { TableMissing } from './types.ts';

const same = (a, b) => a.user_id === b.user_id && a.guest_hash === b.guest_hash;
function memoryStore() {
  const db = { pots: [], members: [], reactions: [], offers: [], recaps: [], rate: [], discord: [], clips: [] };
  let id = 0;
  const of = (rows, potId) => rows.filter((r) => r.pot_id === potId).map((r) => ({ ...r }));
  return {
    db,
    async createPot(row) {
      const pot = { id: `p${++id}`, status: 'open', picked_game_id: null, picked_at: null, created_at: '', ...row };
      db.pots.push(pot);
      return { ...pot };
    },
    async findPot(code) { const p = db.pots.find((x) => x.code === code); return p ? { ...p } : null; },
    async members(potId) { return of(db.members, potId); },
    async addMember(potId, who, seat) {
      const mine = of(db.members, potId);
      if (mine.length >= 8) return 'full';
      if (mine.some((m) => same(m, who))) return 'exists';
      db.members.push({ id: `m${++id}`, pot_id: potId, ...who, ...seat });
      return 'ok';
    },
    async updateMember(memberId, seat) { Object.assign(db.members.find((m) => m.id === memberId), seat); },
    async removeMember(memberId) { db.members = db.members.filter((m) => m.id !== memberId); },
    async removeClips(potId, hash) { db.clips = db.clips.filter((c) => c.pot_id !== potId || c.guest_hash !== hash); },
    async reactions(potId) { return of(db.reactions, potId); },
    async addReaction(potId, row) {
      const mine = of(db.reactions, potId).filter((r) => same(r, row));
      if (row.kind === 'dislike' && mine.some((r) => r.kind === 'dislike')) return 'dislike_used';
      db.reactions.push({ pot_id: potId, ...row });
      return 'ok';
    },
    async offers(potId) { return of(db.offers, potId); },
    async putOffer(potId, offer, prev) {
      const cur = db.offers.find((o) => o.pot_id === potId && o.n === offer.n);
      if (!cur && prev === null) db.offers.push({ pot_id: potId, ...offer });
      else if (cur && cur.game_id === prev) Object.assign(cur, offer);
    },
    async pickGame(potId, gameId, at) {
      const p = db.pots.find((x) => x.id === potId && x.status === 'open');
      if (p) Object.assign(p, { status: 'picked', picked_game_id: gameId, picked_at: at });
      return !!p;
    },
    async reopenPot(potId) {
      const p = db.pots.find((x) => x.id === potId && x.status === 'picked');
      if (p) Object.assign(p, { status: 'open', picked_game_id: null, picked_at: null });
      return !!p;
    },
    async recaps(potId) { return of(db.recaps, potId); },
    async putRecap(potId, recap) {
      db.recaps = db.recaps.filter((r) => r.member_id !== recap.member_id);
      db.recaps.push({ pot_id: potId, ...recap });
    },
    async rateHit(hash, kind, max) {
      if (db.rate.filter((r) => r === `${hash}:${kind}`).length >= max) return false;
      db.rate.push(`${hash}:${kind}`);
      return true;
    },
  };
}

const GUILD = 'guild-test';
const A = '111111111111111111';
const B = '222222222222222222';
const catalog = Array.from({ length: 10 }, (_, i) => ({
  id: `g${i}`, name: `Game ${i}`, card_image_url: 'https://img.test/p.jpg', steam_appid: 1000 + i, min_players: 1, max_players: 4, party_max: null,
  release_status: 'released', release_date: '2015-01-01', review_total: 9000, review_positive_percent: 95,
  entry_barrier: '낮음', has_online_coop: true, has_pvp: false,
}));

// pot_discord·pot_clips — 팟 저장소와 같은 메모리를 본다
function memoryDiscordStore(db) {
  return {
    async remember(row) { if (!db.discord.some((d) => d.pot_id === row.pot_id)) db.discord.push({ asked_at: null, recap_message_id: null, ...row }); },
    async recapTarget(potId) {
      const d = db.discord.find((x) => x.pot_id === potId);
      return d?.recap_message_id ? { channelId: d.channel_id, messageId: d.recap_message_id } : null;
    },
    async channelPots(channelId) {
      return db.discord.filter((d) => d.channel_id === channelId).flatMap((d) => {
        const p = db.pots.find((x) => x.id === d.pot_id);
        const of = (rows) => rows.filter((r) => r.pot_id === d.pot_id).map((r) => ({ ...r }));
        return p?.status === 'picked' ? [{
          potId: p.id, code: p.code, guildId: d.guild_id, recapMessageId: d.recap_message_id,
          pickedAt: p.picked_at, gameId: p.picked_game_id, creatorUserId: p.creator_user_id, creatorGuestHash: p.creator_guest_hash,
          members: of(db.members), recaps: of(db.recaps), clips: of(db.clips),
        }] : [];
      });
    },
    async findClips(channelId, messageId) { return db.clips.filter((c) => c.channel_id === channelId && c.message_id === messageId); },
    async addClip(row) { db.clips.push(row); },
    async removeClips(channelId, messageId, hash) {
      db.clips = db.clips.filter((c) => c.channel_id !== channelId || c.message_id !== messageId || c.guest_hash !== hash);
    },
  };
}

const CHANNEL = '444444444444444444';
const BASE = 'https://banner.test';

function setup() {
  const store = memoryStore();
  const sent = { edits: [], followups: [], channel: [], deleted: 0 };
  let message = null;
  const api = {
    getOriginal: async () => message,
    editOriginal: async (_, body) => { message = body; sent.edits.push(body); return { id: 'msg-1' }; },
    editMessage: async (channelId, messageId, body) => { sent.channel.push({ channelId, messageId, body }); },
    deleteOriginal: async () => { sent.deleted++; },
    followup: async (_, body) => { sent.followups.push(body); },
  };
  const deps = {
    store,
    catalog: async () => catalog,
    games: async (ids) => catalog.filter((g) => ids.includes(g.id)),
    users: async () => new Map(),
    owned: async () => null,
    checkName: (n) => (n.includes('욕') ? '사용할 수 없는 이름이에요.' : null),
    checkComment: () => null,
    clean: (v) => (typeof v === 'string' ? v.trim() : ''),
    now: () => Date.parse('2026-12-27T12:00:00Z'), // 한국 21시
  };
  const ctx = { deps, api, store: memoryDiscordStore(store.db), guildId: GUILD, secret: 'test-secret', baseUrl: `${BASE}/` };
  const base = (user, extra) => ({ application_id: '1', token: 't', guild_id: GUILD, channel_id: CHANNEL, member: { user: { id: user, username: `u${user[0]}` } }, ...extra });
  const run = async (interaction) => {
    const out = route(ctx, interaction);
    await out.task?.();
    return out.response;
  };
  const command = (user) => run(base(user, { type: 2, data: { name: COMMAND_POT } }));
  const press = (user, label, values) => {
    const items = message.components.flatMap((r) => r.components);
    const item = items.find((c) => (c.label ?? c.placeholder) === label);
    assert.ok(item, `"${label}" 버튼이 없음`);
    return run(base(user, { type: 3, data: { custom_id: item.custom_id, values }, message }));
  };
  const labels = () => message.components.flatMap((r) => r.components).map((c) => c.label);
  return { ctx, deps, store, sent, run, base, command, press, labels, last: () => message };
}

test('서명: 맞으면 통과, 본문·시각이 다르거나 5분이 넘으면 거절', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const key = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');
  const now = Date.parse('2026-12-27T12:00:00Z');
  const ts = String(now / 1000);
  const body = Buffer.from('{"type":1}');
  const sig = sign(null, Buffer.concat([Buffer.from(ts), body]), privateKey).toString('hex');
  assert.ok(verifyDiscordRequest(key, sig, ts, body, now));
  assert.ok(!verifyDiscordRequest(key, sig, ts, Buffer.from('{"type": 1}'), now));
  assert.ok(!verifyDiscordRequest(key, sig, String(now / 1000 + 1), body, now));
  assert.ok(!verifyDiscordRequest(key, sig, ts, body, now + 301_000));
  assert.ok(!verifyDiscordRequest(key, null, ts, body, now));
  assert.ok(!verifyDiscordRequest(key, sig, null, body, now));
  assert.ok(!verifyDiscordRequest('00', sig, ts, body, now));
});

test('PING에는 PONG, 다른 서버·DM은 본인에게만 "준비 중"이고 아무것도 저장 안 함', async () => {
  const { run, base, store, sent } = setup();
  assert.deepEqual(await run({ type: 1 }), { type: 1 });
  for (const guild_id of ['other-guild', undefined]) {
    const res = await run(base(A, { type: 2, guild_id, data: { name: COMMAND_POT } }));
    assert.equal(res.type, 4);
    assert.equal(res.data.content, '아직 준비 중이야');
    assert.equal(res.data.flags, 64);
  }
  assert.equal(store.db.pots.length, 0);
  assert.deepEqual(sent.edits, []);
});

test('/팟 → 혼자 문구 → 둘이면 게임·버튼, 두 번 눌러도 자리는 하나', async () => {
  const { command, press, store, last } = setup();
  assert.deepEqual(await command(A), { type: 5 });
  assert.match(last().content, /아직 한 명/);
  assert.equal(last().components.length, 1);
  assert.deepEqual(await press(B, '나도 됨'), { type: 6 });
  await press(B, '나도 됨');
  assert.equal(store.db.members.length, 2);
  assert.ok(last().content.includes(`<@${A}> · 지금 됨`) && last().content.includes(`<@${B}> · 지금 됨`));
  assert.deepEqual(last().allowed_mentions, { parse: [] });
  assert.equal(last().components.length, 2);
  assert.match(last().embeds[1].title, /^Game \d$/);
  assert.equal(last().embeds[1].image.url, 'https://img.test/p.jpg');
});

test('나중에 됨 → 시각 고르기, 패스, 나가기', async () => {
  const { command, press, store, last } = setup();
  await command(A);
  await press(B, '나중에 됨');
  assert.equal(store.db.members.length, 1);
  assert.equal(last().components.at(-1).components[0].options[0].value, '21:30');
  await press(A, '패스'); // 다른 사람이 눌러도 시각 고르기는 남는다
  assert.equal(last().components.at(-1).components[0].type, 3);
  await press(B, '몇 시부터 돼?', ['22:00']);
  assert.ok(last().content.includes(`<@${B}> · 22:00부터`) && last().content.includes(`<@${A}> · 패스`));
  assert.ok(!last().components.some((r) => r.components[0].type === 3));
  await press(B, '나가기');
  assert.equal(store.db.members.length, 1);
  assert.ok(!last().content.includes(B));
});

test('해봤어·싫어는 게임을 바꾸고, 오류는 본인에게만', async () => {
  const { command, press, sent, last } = setup();
  await command(A);
  await press(B, '나도 됨');
  const first = last().embeds[1].title;
  await press(B, '해봤어');
  assert.notEqual(last().embeds[1].title, first);
  await press(B, '싫어');
  await press(B, '싫어');
  assert.equal(sent.followups.length, 1);
  assert.equal(sent.followups[0].content, ERROR_TEXT.dislike_used);
  assert.equal(sent.followups[0].flags, 64);
  await press('333333333333333333', '이걸로 시작');
  assert.equal(sent.followups[1].content, ERROR_TEXT.not_member);
});

test('이걸로 시작: 모인 사람 목록을 남기고 그 사람들만 한 번 부른다', async () => {
  const { command, press, sent, labels, last } = setup();
  await command(A);
  await press(B, '나도 됨');
  await press('333333333333333333', '패스');
  const title = last().embeds[1].title;
  await press(B, '나중에 됨');
  await press(B, '몇 시부터 돼?', ['22:00']);
  await press(A, '이걸로 시작');
  assert.equal(last().content, `**오늘은 ${title}!**\n<@${A}> · 지금 됨\n<@${B}> · 22:00부터`);
  assert.deepEqual(labels(), ['게임 보러 가기', '다시 고르기']);
  assert.deepEqual(last().allowed_mentions, { parse: [] });
  assert.equal(sent.followups.length, 1);
  assert.deepEqual(sent.followups[0].allowed_mentions, { parse: [], users: [A, B] });
});

test('동시에 눌러도 멘션이 빠지지 않는다', async () => {
  const { ctx, command, base, last } = setup();
  await command(A);
  const message = last();
  const custom_id = message.components[0].components[0].custom_id;
  const tasks = [B, '333333333333333333'].map((u) => route(ctx, base(u, { type: 3, data: { custom_id }, message })).task());
  await Promise.all(tasks);
  for (const u of [A, B, '333333333333333333']) assert.ok(last().content.includes(`<@${u}>`), u[0]);
});

test('사용자 번호는 저장 값과 로그에 남지 않는다', async (t) => {
  const logs = [];
  for (const level of ['log', 'info', 'warn', 'error']) t.mock.method(console, level, (...args) => logs.push(args.join(' ')));
  const { command, press, store } = setup();
  await command(A);
  await press(B, '나도 됨');
  await press(B, '해봤어');
  await press(A, '이걸로 시작');
  store.createPot = async () => { throw new Error('pot db: down'); };
  await command(A);
  const saved = JSON.stringify(store.db);
  assert.ok(store.db.members.every((m) => /^d:[0-9a-f]{64}$/.test(m.guest_hash)));
  assert.ok(store.db.rate.every((r) => r.startsWith('d:')));
  assert.ok(logs.length > 0);
  for (const id of [A, B]) assert.ok(!saved.includes(id) && !logs.join('\n').includes(id));
});

test('/팟 오류는 공개 응답을 지우고 본인에게만', async () => {
  const { command, sent, store } = setup();
  store.rateHit = async () => false;
  await command(A);
  assert.equal(sent.deleted, 1);
  assert.equal(sent.followups[0].content, ERROR_TEXT.rate_limited);
  assert.equal(sent.followups[0].flags, 64);
});

test('손님 해시와 이름', () => {
  assert.equal(discordGuestHash(A, 's'), discordGuestHash(A, 's'));
  assert.notEqual(discordGuestHash(A, 's'), discordGuestHash(A, 'other'));
  assert.throws(() => discordGuestHash(A, ''));
  const deps = setup().ctx.deps;
  assert.equal(playerName(deps, '가나다라마바사아자차카타파하'), '가나다라마바사아자차카타');
  assert.equal(playerName(deps, '욕쟁이'), '플레이어');
  assert.equal(playerName(deps, '<@123>'), '123');
  assert.equal(playerName(deps, '***'), '플레이어');
});

test('오류 코드마다 문구가 있고, 등록 스크립트의 명령 이름이 같다', () => {
  const source = readFileSync(new URL('../pot/potService.ts', import.meta.url), 'utf8');
  const codes = [...source.matchAll(/PotError\('([a-z_]+)'/g)].map((m) => m[1]);
  for (const code of codes) assert.ok(ERROR_TEXT[code], code);
  const script = readFileSync(new URL('../../../scripts/discord-register.mjs', import.meta.url), 'utf8');
  for (const name of [COMMAND_POT, COMMAND_CLIP]) assert.ok(script.includes(`name: '${name}'`));
});

test('게임 정보 한 줄: 카드와 같은 값, 없는 칸은 뺀다', () => {
  const history = [{ price: 15400, discount_percent: 30, checked_at: '2026-12-27', original_price: 22000, sale_ends_at: null }];
  const full = { min_players: 1, max_players: 4, review_summary: '매우 긍정적', review_positive_percent: 93, price_history: history };
  assert.equal(gameInfo(full, 'new'), '신작 · 매우 긍정적 93% · 1-4인 · ₩15,400 (-30%)');
  assert.equal(gameInfo({ ...full, price_history: [{ ...history[0], discount_percent: 0 }] }, 'famous'), '매우 긍정적 93% · 1-4인 · ₩15,400');
  assert.equal(gameInfo({ ...full, is_free: true, review_summary: null }, null), '1-4인 · 무료');
  assert.equal(gameInfo({ ...full, price_type: 'subscription', min_players: null }, null), '매우 긍정적 93% · 월 구독');
  assert.equal(gameInfo({}, null), '');
});

test('게임 이름 아래 정보와 링크 — 추천 중에도, 정한 뒤에도', async () => {
  const { command, press, labels, last } = setup();
  await command(A);
  await press(B, '나도 됨');
  const link = () => last().components.flatMap((r) => r.components).find((c) => c.style === 5);
  const offered = { description: last().embeds[1].description, url: link().url };
  assert.match(offered.description, /1-4인/);
  assert.match(offered.url, /^https:\/\/select-screen\.com\/games\/g\d\?from=discord$/);
  assert.ok(labels().includes('이걸로 시작'));
  await press(A, '이걸로 시작');
  assert.equal(last().embeds[1].description, offered.description);
  assert.equal(link().url, offered.url);
});

test('다시 고르기: 참가자만, 다른 게임이 나오고, 또 정하면 다시 부른다', async () => {
  const { deps, command, press, sent, labels, last } = setup();
  const C = '333333333333333333';
  await command(A);
  await press(B, '나도 됨');
  await press(C, '패스');
  const first = last().embeds[1].title;
  await press(A, '이걸로 시작');
  const picked = last();
  await press(C, '다시 고르기');
  assert.equal(sent.followups.at(-1).content, ERROR_TEXT.not_going);
  assert.equal(sent.followups.at(-1).flags, 64);
  assert.equal(last(), picked);

  await press(B, '다시 고르기');
  assert.notEqual(last().embeds[1].title, first);
  assert.ok(last().content.includes(`<@${A}> · 지금 됨`) && last().content.includes(`<@${B}> · 지금 됨`));
  assert.ok(labels().includes('이걸로 시작'));
  const second = last().embeds[1].title;
  await press(B, '이걸로 시작');
  assert.equal(sent.followups.at(-1).content, `<@${A}> <@${B}> 오늘은 ${second}! 모여`);

  // 6시가 지나 누르면 버튼이 사라진다
  deps.now = () => Date.parse('2026-12-27T21:00:00Z');
  await press(A, '다시 고르기');
  assert.equal(sent.followups.at(-1).content, ERROR_TEXT.redo_closed);
  assert.deepEqual(labels(), ['게임 보러 가기']);
});

// ── 2단계 ──
const C = '333333333333333333';

test('배너: 모인 인원 그림이 맨 위, 5명부터는 4번', async () => {
  const { command, press, last } = setup();
  const banner = () => last().embeds[0].image.url;
  await command(A);
  assert.equal(banner(), `${BASE}/discord/seats-1.png`);
  await press(B, '패스');
  assert.equal(banner(), `${BASE}/discord/seats-1.png`);
  await press(A, '나가기');
  assert.equal(banner(), `${BASE}/discord/seats-0.png`);
  for (const u of ['5', '6', '7', '8', '9']) await press(u.repeat(18), '나도 됨');
  assert.equal(banner(), `${BASE}/discord/seats-4.png`);
  for (let n = 0; n <= 4; n++) readFileSync(new URL(`../../../public/discord/seats-${n}.png`, import.meta.url));
});

test('표가 없어도 /팟과 버튼은 그대로, 담기는 "준비 중"', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { ctx, command, press, run, base, sent, last } = setup();
  const missing = async () => { throw new TableMissing('x'); };
  for (const key of Object.keys(ctx.store)) ctx.store[key] = missing;
  await command(A);
  await press(B, '나도 됨');
  await press(A, '이걸로 시작');
  assert.match(last().content, /오늘은/);
  assert.match(sent.followups.at(-1).content, /모여$/);
  await run(base(A, { type: 2, data: clipData(A) }));
  assert.equal(last().content, '아직 준비 중이야');
});

const clipData = (author, attachment = { content_type: 'video/mp4' }, extra = {}) => ({
  name: COMMAND_CLIP, target_id: 'm1',
  resolved: { messages: { m1: { author: { id: author }, timestamp: '2026-12-27T13:00:00Z', attachments: attachment ? [attachment] : [], ...extra } } },
});

// 셋이 모여 정하고(12/27 21:00) "어제 했어?"까지 보낸 상태
async function night() {
  const s = setup();
  await s.command(A);
  await s.press(B, '나도 됨');
  await s.press(C, '나도 됨');
  await s.press(A, '이걸로 시작');
  const pot = s.store.db.pots[0];
  const row = s.store.db.discord[0];
  Object.assign(row, { asked_at: '2026-12-28T03:00:00Z', recap_message_id: 'ask-1' });
  const tomorrow = () => { s.deps.now = () => Date.parse('2026-12-28T03:30:00Z'); };
  // 누가 누른 버튼·입력 창
  const act = (user, action, extra = {}) => s.run(s.base(user, { type: 3, data: { custom_id: `pot:${action}:${pot.code}${extra.mood ? `:${extra.mood}` : ''}` }, message: {} }));
  const write = (user, value) => s.run(s.base(user, { type: 5, data: { custom_id: `pot:memosave:${pot.code}`, components: [{ type: 18, component: { value } }] } }));
  const clip = async (user, data) => {
    await s.run(s.base(user, { type: 2, data }));
    return s.sent.edits.at(-1).content;
  };
  return { ...s, pot, row, tomorrow, act, write, clip };
}

test('팟 메시지 위치를 적는다', async () => {
  const { row } = await night();
  assert.deepEqual([row.guild_id, row.channel_id, row.message_id], [GUILD, CHANNEL, 'msg-1']);
});

test('했지 → 기록 메시지, 본인에게만 기분·한마디, 답마다 갱신하고 먼저 답은 남긴다', async () => {
  const { store, sent, tomorrow, act, write, run, base, pot, last } = await night();
  tomorrow();
  await act(B, 'did');
  const record = sent.edits.at(-1);
  assert.match(record.content, /^\*\*1번째 밤\*\*\n게임: Game \d\n모인 사람: u1, u2, u3\n부른 사람: u1\n제일 늦게 온 사람: u3$/);
  assert.deepEqual(record.allowed_mentions, { parse: [] });
  assert.deepEqual(record.components[0].components.map((c) => c.label), ['했지', '못 했어']);
  const prompt = sent.followups.at(-1);
  assert.equal(prompt.flags, 64);
  assert.equal(prompt.components[0].components.length, 4);

  const modal = await run(base(B, { type: 3, data: { custom_id: `pot:memo:${pot.code}` } }));
  assert.equal(modal.type, 9);
  assert.equal(modal.data.components[0].component.max_length, 60);

  await act(B, 'mood', { mood: 'great' });
  await write(B, '또 하자 @everyone');
  await act(B, 'did'); // 다시 눌러도 기분·한마디는 남는다
  assert.equal(store.db.recaps.length, 1);
  assert.deepEqual([store.db.recaps[0].mood, store.db.recaps[0].comment], ['great', '또 하자 @everyone']);
  const posted = sent.channel.at(-1);
  assert.deepEqual([posted.channelId, posted.messageId], [CHANNEL, 'ask-1']);
  assert.ok(posted.body.content.includes('“또 하자 \\@everyone” — u2'));
  assert.ok(last());
});

test('못 했다고만 하면 다음엔 하자, 팟에 없던 사람은 답 못 함', async () => {
  const { store, sent, tomorrow, act } = await night();
  tomorrow();
  await act(A, 'didnt');
  assert.match(sent.edits.at(-1).content, /^다음엔 하자\n.*\/팟/);
  await act('999999999999999999', 'did');
  assert.equal(sent.followups.at(-1).content, '그 팟에 있던 사람만 답할 수 있어.');
  assert.equal(store.db.recaps.length, 1);
});

test('우리 기록 한 줄은 확인되는 것만', () => {
  const pot = (potId, pickedAt, n, gameId = 'g', done = true) => ({
    potId, pickedAt, gameId, members: Array.from({ length: n }, () => ({ status: 'now' })), recaps: done ? [{ played: true }] : [],
  });
  const dec = (d) => `2026-12-${d}T12:00:00Z`;
  const now = pot('now', dec(27), 4);
  assert.equal(ourRecord([now], now), null);
  assert.equal(ourRecord([pot('a', dec(20), 3, 'x'), now], now), '처음으로 네 명');
  // 답이 없는 팟이라도 네 명이 모인 적이 있으면 "처음"이라고 하지 않는다
  assert.equal(ourRecord([pot('a', dec(20), 3, 'x'), pot('b', dec(21), 4, 'x', false), now], now), '이번 달 두 번째');
  assert.equal(ourRecord([pot('a', dec(20), 4), pot('b', dec(21), 4), now], now), '이 게임만 세 번째');
  assert.equal(ourRecord([pot('a', dec(20), 4, 'x'), pot('b', dec(21), 4, 'y'), now], now), '이번 달 세 번째');
  assert.equal(ourRecord([pot('a', '2026-11-30T12:00:00Z', 4, 'x'), now], now), null);
});

test('담기: 올린 본인의 영상만, 다시 누르면 빼고, 기록 메시지에 링크', async () => {
  const { store, sent, tomorrow, act, clip } = await night();
  tomorrow();
  await act(A, 'did');
  assert.equal(await clip(B, clipData(A)), CLIP_TEXT.notMine);
  assert.equal(await clip(A, clipData(A, null)), CLIP_TEXT.noAttachment);
  assert.equal(await clip(A, clipData(A, { content_type: 'image/png' })), CLIP_TEXT.notVideo);
  assert.equal(await clip(A, clipData(A, { filename: 'x' })), CLIP_TEXT.noType);
  assert.equal(await clip(A, clipData(undefined)), CLIP_TEXT.noAuthor);
  assert.equal(store.db.clips.length, 0);

  // 찍은 시각이 있으면 그것을 쓴다 (IS_CLIP)
  const attachment = { flags: 1, clip_created_at: '2026-12-27T12:32:00Z', clip_participants: [{ id: B }], url: 'https://cdn.test/secret.mp4' };
  assert.equal(await clip(A, clipData(A, attachment)), CLIP_TEXT.added);
  assert.deepEqual(Object.keys(store.db.clips[0]).sort(), ['channel_id', 'guest_hash', 'message_id', 'pot_id', 'recorded_at']);
  assert.equal(store.db.clips[0].recorded_at, '2026-12-27T12:32:00.000Z');
  assert.ok(sent.channel.at(-1).body.content.includes(`담긴 클립\n21:32 u1 https://discord.com/channels/${GUILD}/${CHANNEL}/m1`));
  const saved = JSON.stringify(store.db);
  for (const secret of [A, B, C, 'secret.mp4']) assert.ok(!saved.includes(secret), secret);

  assert.equal(await clip(A, clipData(A, attachment)), CLIP_TEXT.removed);
  assert.equal(store.db.clips.length, 0);
  assert.ok(!sent.channel.at(-1).body.content.includes('담긴 클립'));
});

test('담기: 팟에 있던 사람만, 붙일 팟이 없으면 알려 준다', async () => {
  const { deps, clip, store } = await night();
  const D = '999999999999999999';
  assert.equal(await clip(D, clipData(D)), CLIP_TEXT.notMember);
  deps.now = () => Date.parse('2026-12-30T12:00:00Z');
  assert.equal(await clip(A, clipData(A, undefined, { timestamp: '2026-12-30T11:00:00Z' })), CLIP_TEXT.noPot);
  assert.equal(store.db.clips.length, 0);
});

test('붙일 팟: 정한 뒤 12시간 안, 없으면 36시간 안의 마지막 팟', () => {
  const at = (h) => Date.parse('2026-12-27T00:00:00Z') + h * 3600_000;
  const pots = [0, 20].map((h) => ({ h, pickedAt: new Date(at(h)).toISOString() }));
  assert.equal(matchPot(pots, at(12), at(30)).h, 0);
  assert.equal(matchPot(pots, at(21), at(30)).h, 20);
  assert.equal(matchPot(pots, at(15), at(30)).h, 20);
  assert.equal(matchPot(pots, at(50), at(57)), null);
});

test('팟에서 나가면 그 사람이 담은 클립도 지운다', async () => {
  const { store, press, command, ctx, last } = setup();
  await command(A);
  await press(B, '나도 됨');
  const potId = store.db.pots[0].id;
  for (const u of [A, B]) await ctx.store.addClip({ pot_id: potId, channel_id: CHANNEL, message_id: `m${u[0]}`, guest_hash: discordGuestHash(u, ctx.secret), recorded_at: '' });
  await press(B, '나가기');
  assert.deepEqual(store.db.clips.map((c) => c.message_id), ['m1']);
  assert.ok(last());
});
