// 실행: npm test — "어제 했어?" 보내기. DB와 디스코드는 가짜
import test from 'node:test';
import assert from 'node:assert/strict';
import { isAskable, runAsk } from './discord-ask.mjs';

const NOON = Date.parse('2026-12-28T03:00:00Z'); // 한국 28일 12시
const pot = (extra = {}) => ({
  id: 'p1', code: 'CODE1', status: 'picked', picked_game_id: 'g1', picked_at: '2026-12-27T12:00:00Z',
  discord: { guild_id: 'guild', channel_id: 'ch', asked_at: null }, ...extra,
});

function fake(pots, { fail = false } = {}) {
  const calls = { sent: [], rows: [], claimed: new Map(), messageIds: [], logs: [] };
  const db = {
    pots: async ({ code }) => pots.filter((p) => !code || p.code === code),
    remember: async (row) => { calls.rows.push(row); },
    claim: async (id, at) => !calls.claimed.has(id) && !!calls.claimed.set(id, at),
    release: async (id) => { calls.claimed.delete(id); },
    sent: async (id, messageId) => { calls.messageIds.push(messageId); },
    gameName: async () => 'Game_1',
  };
  const discord = {
    channelGuild: async (id) => (id === 'other' ? 'elsewhere' : 'guild'),
    send: async (channel, body) => {
      if (fail) throw new Error('discord POST 500');
      calls.sent.push({ channel, body });
      return { id: 'ask-1' };
    },
  };
  const run = (options = {}) => runAsk({ db, discord, now: NOON, guildId: 'guild', log: (l) => calls.logs.push(l), ...options });
  return { calls, run };
}

test('대상: 정했고, 새벽 6시가 지났고, 안 물어본 팟만. 정기 실행은 어제 것만', () => {
  assert.ok(isAskable(pot(), NOON));
  assert.ok(isAskable(pot({ picked_at: '2026-12-27T15:12:00Z' }), NOON)); // 한국 28일 00:12
  assert.ok(!isAskable(pot({ picked_at: '2026-12-27T22:00:00Z' }), NOON)); // 오늘 07:00에 정함
  assert.ok(!isAskable(pot({ picked_at: '2026-12-25T12:00:00Z' }), NOON));
  assert.ok(isAskable(pot({ picked_at: '2026-12-25T12:00:00Z' }), NOON, true));
  assert.ok(!isAskable(pot({ status: 'open' }), NOON));
  assert.ok(!isAskable(pot({ discord: { asked_at: '2026-12-28T00:00:00Z' } }), NOON, true));
});

test('미리보기는 보내지도 적지도 않는다', async () => {
  const { calls, run } = fake([pot()]);
  assert.deepEqual(await run(), { targets: 1, sent: 0, failed: 0 });
  assert.equal(calls.sent.length, 0);
  assert.equal(calls.claimed.size, 0);
});

test('보내기: 멘션 알림 없이 한 번만, 두 번 돌려도 한 번', async () => {
  const { calls, run } = fake([pot()]);
  await run({ apply: true });
  await run({ apply: true });
  assert.equal(calls.sent.length, 1);
  const { body } = calls.sent[0];
  assert.equal(body.content, '어제 Game\\_1 했어?');
  assert.deepEqual(body.allowed_mentions, { parse: [] });
  assert.deepEqual(body.components[0].components.map((c) => c.custom_id), ['pot:did:CODE1', 'pot:didnt:CODE1']);
  assert.deepEqual(calls.messageIds, ['ask-1']);
});

test('실패하면 asked_at을 되돌린다', async () => {
  const { calls, run } = fake([pot()], { fail: true });
  assert.deepEqual(await run({ apply: true }), { targets: 1, sent: 0, failed: 1 });
  assert.equal(calls.claimed.size, 0);
});

test('시험 서버가 아니면 보내지 않는다', async () => {
  const { calls, run } = fake([pot({ discord: { guild_id: 'elsewhere', channel_id: 'x', asked_at: null } }), pot({ id: 'p2', code: 'CODE2', discord: null })]);
  await run({ apply: true });
  await run({ apply: true, code: 'CODE2', channelId: 'other' });
  assert.equal(calls.sent.length + calls.rows.length, 0);
});

test('채널 정보가 없는 팟은 --pot과 --channel로만. 로그의 코드는 숨길 수 있다', async () => {
  const { calls, run } = fake([pot({ discord: null })]);
  await run({ apply: true, showCodes: false });
  assert.equal(calls.sent.length, 0);
  await run({ apply: true, code: 'CODE1', channelId: 'ch', showCodes: false });
  assert.deepEqual(calls.rows, [{ pot_id: 'p1', guild_id: 'guild', channel_id: 'ch', message_id: null }]);
  assert.equal(calls.sent.length, 1);
  assert.ok(!calls.logs.join('\n').includes('CODE1'));
});
