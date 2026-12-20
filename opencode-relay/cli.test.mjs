import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readiness, advance, hasMarker } from './cli.mjs';
const sample = () => ({ info: { id: 'ses_test', directory: process.cwd() }, messages: [
  { info: { id: 'msg_u', role: 'user', model: { providerID: 'x', modelID: 'y' } }, parts: [] },
  { info: { id: 'msg_a', role: 'assistant', parentID: 'msg_u', finish: 'stop', time: { completed: 1 } }, parts: [{ type: 'text', text: 'done' }] },
] });
test('CLI readiness refuses unfinished tools, failures and stale reviewed messages', () => {
  assert.equal(readiness(sample(), 'msg_a').state, 'ready');
  assert.equal(readiness(sample(), 'msg_old').state, 'changed');
  const s = sample(); s.messages[1].info.finish = 'tool-calls'; assert.equal(readiness(s).state, 'waiting');
  s.messages[1].info.error = { name: 'APIError' }; assert.equal(readiness(s).state, 'failed');
});

test('CLI inspect identifies an OpenCode question instead of treating it as ordinary work', () => {
  const s = sample();
  s.messages[1].info.time.completed = undefined;
  s.messages[1].parts = [{ type: 'tool', tool: 'question', callID: 'call_1', state: { status: 'running', input: { questions: [{ header: '选择', question: '怎么办？' }] } } }];
  const result = readiness(s);
  assert.equal(result.state, 'needs-question');
  assert.equal(result.callID, 'call_1');
  assert.equal(result.questions[0].header, '选择');
});
test('Recognizes Windows argument quoting without accepting arbitrary embedded markers', () => {
  const m = { info: { role: 'user' }, parts: [{ type: 'text', text: '"[dispatch-relay:test]\nnext"' }] };
  assert.equal(hasMarker(m, '[dispatch-relay:test]'), true);
  m.parts[0].text = 'some unrelated text [dispatch-relay:test]';
  assert.equal(hasMarker(m, '[dispatch-relay:test]'), false);
});
test('CLI persists an attempted send before invoking the process and never retries it', async () => {
  const dir = path.resolve('opencode-relay/.runtime/unit-test'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'plan.json');
  fs.writeFileSync(file, JSON.stringify({ sessionID: 'ses_test', directory: process.cwd(), afterMessageID: 'msg_a', prompt: 'next', expiresAt: new Date(Date.now() + 60000).toISOString() }));
  let calls = 0;
  const api = { inspect: async () => sample(), cli: async () => { calls++; assert.ok(JSON.parse(fs.readFileSync(file)).dispatch.id); throw new Error('connection lost'); } };
  await assert.rejects(advance(file, true, api), /connection lost/);
  assert.equal((await advance(file, true, api)).state, 'uncertain'); assert.equal(calls, 1);
  fs.unlinkSync(file);
});
