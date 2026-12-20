import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assess, tick } from './relay.mjs';

const snapshot = () => ({ session: { directory: process.cwd() }, status: 'idle', blocked: false, messages: [
  { info: { id: 'msg_user', role: 'user' }, parts: [] },
  { info: { id: 'msg_reply', role: 'assistant', parentID: 'msg_user', time: { completed: 1 }, finish: 'stop' }, parts: [{ type: 'text', text: 'READY' }] },
] });
test('Idle alone is not success; exact acceptance, normal finish and correct user required', () => {
  assert.equal(assess(snapshot(), 'msg_user', 'READY').state, 'accepted');
  for (const [change, expected] of [
    [s => s.status = 'busy', 'running'], [s => s.blocked = true, 'blocked'],
    [s => s.messages[1].info.finish = 'tool-calls', 'paused'],
    [s => s.messages[1].info.error = { name: 'APIError' }, 'failed'],
    [s => s.messages[1].parts[0].text = 'not READY', 'review'],
    [s => s.messages.push({ info: { id: 'manual', role: 'user' } }), 'paused'],
  ]) { const s = snapshot(); change(s); assert.equal(assess(s, 'msg_user', 'READY').state, expected); }
});
test('Ambiguous timeout persists intent and never automatically resends', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
  const file = path.join(dir, 'plan.json');
  fs.writeFileSync(file, JSON.stringify({ directory: process.cwd(), sessionID: 'ses_test', expectedUserID: 'msg_user', index: 0, deadline: new Date(Date.now() + 60000).toISOString(), steps: [{ acceptText: 'READY' }, { prompt: 'next', acceptText: 'DONE' }] }));
  let sends = 0;
  const client = { snapshot: async () => snapshot(), request: async () => { sends++; throw new Error('timeout'); } };
  try {
    await assert.rejects(tick(file, client), /timeout/);
    const result = await tick(file, client);
    assert.equal(sends, 1); assert.equal(result.lastCheck.state, 'uncertain');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
test('Observed send resumes and completes without duplicate delivery', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
  const file = path.join(dir, 'plan.json');
  fs.writeFileSync(file, JSON.stringify({ directory: process.cwd(), sessionID: 'ses_test', expectedUserID: 'msg_user', index: 0, pending: { messageID: 'msg_next' }, deadline: new Date(Date.now() + 60000).toISOString(), steps: [{ acceptText: 'READY' }, { acceptText: 'DONE' }] }));
  const s = snapshot(); s.messages.push({ info: { id: 'msg_next', role: 'user' }, parts: [] }, { info: { id: 'msg_final', role: 'assistant', parentID: 'msg_next', finish: 'stop', time: { completed: 2 } }, parts: [{ type: 'text', text: 'DONE' }] });
  try { const r = await tick(file, { snapshot: async () => s }); assert.equal(r.state, 'complete'); assert.equal(r.index, 1); }
  finally { fs.rmSync(dir, { recursive: true }); }
});
