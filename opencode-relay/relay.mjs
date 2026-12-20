import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export class OpenCode {
  constructor(url, directory, password = process.env.OPENCODE_SERVER_PASSWORD) {
    const parsed = new URL(url);
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname)) throw new Error('Only a local OpenCode server is supported');
    this.url = parsed.origin;
    this.directory = directory;
    this.headers = password ? { Authorization: `Basic ${Buffer.from(`${process.env.OPENCODE_SERVER_USERNAME || 'opencode'}:${password}`).toString('base64')}` } : {};
  }
  async request(method, route, body) {
    const url = new URL(route, this.url);
    if (this.directory) url.searchParams.set('directory', this.directory);
    const response = await fetch(url, { method, headers: { ...this.headers, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`${method} ${url.pathname}: HTTP ${response.status}`);
    if (response.status === 204) return null;
    return response.json();
  }
  async snapshot(id) {
    const [session, status, messages, permissions, questions] = await Promise.all([
      this.request('GET', `/session/${id}`), this.request('GET', '/session/status'),
      this.request('GET', `/session/${id}/message`), this.request('GET', '/permission'), this.request('GET', '/question'),
    ]);
    return { session, status: status[id]?.type || 'idle', messages,
      blocked: [...permissions, ...questions].some(item => item.sessionID === id) };
  }
}

export function assess(snapshot, expectedUserID, acceptText) {
  if (snapshot.blocked) return { state: 'blocked', reason: 'OpenCode is waiting for a permission or an answer' };
  if (snapshot.status !== 'idle') return { state: 'running' };
  const users = snapshot.messages.filter(m => m.info.role === 'user');
  if (!users.length) return { state: 'running' };
  if (users.at(-1)?.info.id !== expectedUserID) return { state: 'paused', reason: 'The latest user message changed; do not override manual input' };
  const replies = snapshot.messages.filter(m => m.info.role === 'assistant' && m.info.parentID === expectedUserID);
  const last = replies.at(-1);
  if (!last?.info.time?.completed) return { state: 'running' };
  if (last.info.error) return { state: 'failed', reason: last.info.error.name || 'Assistant error' };
  if (!['stop', 'end_turn'].includes(last.info.finish)) return { state: 'paused', reason: `No normal final response: ${last.info.finish || 'unknown'}` };
  const text = last.parts.filter(p => p.type === 'text').map(p => p.text).join('\n').trim();
  if (text !== acceptText) return { state: 'review', reason: 'The final output does not exactly match the acceptance text', text };
  return { state: 'accepted', text };
}

function save(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

// A persisted intent prevents automatic retry after an ambiguous HTTP timeout.
// This is at-most-one automatic attempt, not a claim of distributed exactly-once delivery.
export async function tick(file, clientOverride) {
  file = path.resolve(file);
  let lock;
  try { lock = fs.openSync(`${file}.lock`, 'wx'); } catch (e) { if (e.code === 'EEXIST') throw new Error('Relay already running or stale lock; inspect before removing it'); throw e; }
  try {
    const plan = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (plan.state === 'complete' || plan.state === 'paused') return plan;
    if (!plan.deadline || Date.now() >= Date.parse(plan.deadline) || !Number.isFinite(Date.parse(plan.deadline))) throw new Error('A valid future deadline is required');
    if (!plan.sessionID || !plan.expectedUserID || !plan.directory || !Array.isArray(plan.steps) || !plan.steps.length || plan.steps.length > 20) throw new Error('Invalid relay plan');
    const client = clientOverride || new OpenCode(plan.url, plan.directory);
    const snapshot = await client.snapshot(plan.sessionID);
    if (path.resolve(snapshot.session.directory).toLowerCase() !== path.resolve(plan.directory).toLowerCase()) throw new Error('Session project directory differs from plan');
    if (plan.pending) {
      const observed = snapshot.messages.find(m => m.info.id === plan.pending.messageID && m.info.role === 'user');
      if (!observed) {
        plan.lastCheck = plan.pending.acknowledged && Date.now() - Date.parse(plan.pending.at) < 30000
          ? { state: 'submitting', reason: 'Waiting for the acknowledged message to become visible' }
          : { state: 'uncertain', reason: 'Pending send was not observed. No automatic resend; manual reconciliation required.' };
        save(file, plan); return plan;
      }
      plan.expectedUserID = plan.pending.messageID;
      plan.index += 1;
      plan.pending = null;
      save(file, plan);
    }
    const step = plan.steps[plan.index || 0];
    if (!step || typeof step.acceptText !== 'string' || !step.acceptText.trim()) throw new Error('Each step requires exact nonempty acceptText');
    const decision = assess(snapshot, plan.expectedUserID, step.acceptText);
    plan.lastCheck = { ...decision, at: new Date().toISOString() };
    if (decision.state !== 'accepted') { save(file, plan); return plan; }
    const next = plan.steps[(plan.index || 0) + 1];
    if (!next) { plan.state = 'complete'; save(file, plan); return plan; }
    if (typeof next.prompt !== 'string' || !next.prompt.trim()) throw new Error('Next step requires a prompt');
    // Recheck immediately before sending. Manual input can still race after this read;
    // users should not type into a session while its relay is active.
    const again = await client.snapshot(plan.sessionID);
    if (assess(again, plan.expectedUserID, step.acceptText).state !== 'accepted') {
      plan.lastCheck = { state: 'paused', reason: 'Session changed during the check' }; save(file, plan); return plan;
    }
    plan.pending = { messageID: `msg_${Date.now().toString(16)}${randomBytes(10).toString('hex')}`, at: new Date().toISOString() };
    save(file, plan);
    await client.request('POST', `/session/${plan.sessionID}/prompt_async`, {
      messageID: plan.pending.messageID, parts: [{ type: 'text', text: next.prompt }],
      ...(plan.model ? { model: plan.model } : {}), ...(plan.tools ? { tools: plan.tools } : {}),
    });
    plan.pending.acknowledged = true;
    plan.lastCheck = { state: 'sent', at: new Date().toISOString() };
    save(file, plan);
    return plan;
  } finally { fs.closeSync(lock); fs.unlinkSync(`${file}.lock`); }
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'tick') {
    const plan = await tick(args[0]);
    console.log(JSON.stringify({ sessionID: plan.sessionID, state: plan.state, index: plan.index, lastCheck: plan.lastCheck }, null, 2));
  } else if (command === 'probe') {
    const client = new OpenCode(args[0], args[1]);
    const health = await client.request('GET', '/global/health');
    const sessions = await client.request('GET', '/session');
    console.log(JSON.stringify({ health, sessions: sessions.map(s => ({ id: s.id, title: s.title, directory: s.directory })) }, null, 2));
  } else if (command === 'inspect') {
    const s = await new OpenCode(args[0], args[1]).snapshot(args[2]);
    console.log(JSON.stringify({ session: { id: s.session.id, title: s.session.title, directory: s.session.directory }, status: s.status, blocked: s.blocked,
      recent: s.messages.slice(-4).map(m => ({ info: m.info, text: m.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') })) }, null, 2));
  } else throw new Error('Usage: node relay.mjs probe URL DIRECTORY | inspect URL DIRECTORY SESSION_ID | tick PLAN.json');
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(e => { console.error(e.message); process.exitCode = 1; });
