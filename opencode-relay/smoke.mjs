import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { OpenCode, tick } from './relay.mjs';

const root = path.resolve('opencode-relay/.smoke', new Date().toISOString().replace(/[:.]/g, '-'));
for (const dir of ['data', 'state', 'cache', 'config', 'work']) fs.mkdirSync(path.join(root, dir), { recursive: true });
const listener = net.createServer();
await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
const password = randomBytes(24).toString('hex');
const cli = process.env.OPENCODE_EXE || path.join(process.env.APPDATA, 'npm/node_modules/opencode-ai/bin/opencode.exe');
const child = spawn(cli, ['--pure', 'serve', '--hostname', '127.0.0.1', '--port', String(port)], {
  windowsHide: true, cwd: path.join(root, 'work'), stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, XDG_DATA_HOME: path.join(root, 'data'), XDG_STATE_HOME: path.join(root, 'state'), XDG_CACHE_HOME: path.join(root, 'cache'), XDG_CONFIG_HOME: path.join(root, 'config'),
    OPENCODE_CONFIG_DIR: path.join(root, 'config'), OPENCODE_SERVER_USERNAME: 'opencode', OPENCODE_SERVER_PASSWORD: password,
    OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: 'deny' }) },
});
let logs = ''; let spawnError;
child.on('error', e => { spawnError = e; });
for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { logs = (logs + data.toString()).slice(-2000); });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const client = new OpenCode(`http://127.0.0.1:${port}`, path.join(root, 'work'), password);
try {
  let health;
  for (let i = 0; i < 45; i++) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null) throw new Error(`Test server exited ${child.exitCode}: ${logs.replaceAll(password, '[REDACTED]')}`);
    try { health = await client.request('GET', '/global/health'); break; } catch { await pause(1000); }
  }
  if (!health) throw new Error('Isolated server did not become healthy');
  console.log(JSON.stringify({ phase: 'health', health, url: client.url, root }));
  const spec = await client.request('GET', '/doc');
  console.log(JSON.stringify({ phase: 'routes', paths: ['/session', '/session/status', '/permission', '/question', '/session/{sessionID}/prompt_async'].map(p => ({ path: p, exists: Boolean(spec.paths?.[p]) })) }));
  const providers = await client.request('GET', '/provider');
  const provider = providers.all.find(p => p.id === 'opencode');
  const modelID = 'mimo-v2.6-flash-free';
  if (!provider?.models?.[modelID]) throw new Error(`dispatch model unavailable; free candidates: ${Object.keys(provider?.models || {}).filter(k => k.includes('free')).join(', ')}`);
  const model = { providerID: 'opencode', modelID };
  const session = await client.request('POST', '/session', { title: 'Codex 接力验证：独立测试，不修改文件', permission: [{ permission: '*', pattern: '*', action: 'deny' }] });
  const messageID = `msg_${Date.now().toString(16)}${randomBytes(10).toString('hex')}`;
  await client.request('POST', `/session/${session.id}/prompt_async`, { messageID, model, tools: { '*': false }, parts: [{ type: 'text', text: '这是接力协议测试。不要使用任何工具，不要读写文件。请只输出：RELAY_STAGE_ONE_OK' }] });
  const planFile = path.join(root, 'plan.json');
  const plan = { url: client.url, directory: path.join(root, 'work'), sessionID: session.id, expectedUserID: messageID, index: 0, state: 'active', deadline: new Date(Date.now() + 180000).toISOString(), model, tools: { '*': false }, steps: [
    { acceptText: 'RELAY_STAGE_ONE_OK' },
    { prompt: '继续接力协议测试。不要使用任何工具，不要读写文件。请只输出：RELAY_STAGE_TWO_OK', acceptText: 'RELAY_STAGE_TWO_OK' },
  ] };
  fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
  console.log(JSON.stringify({ phase: 'created', sessionID: session.id }));
  for (let i = 0; i < 90; i++) {
    const result = await tick(planFile, client);
    console.log(JSON.stringify({ phase: 'tick', state: result.state, index: result.index, check: result.lastCheck }));
    if (result.state === 'complete') {
      const s = await client.snapshot(session.id);
      const summary = { success: true, health, sessionID: session.id, userMessages: s.messages.filter(m => m.info.role === 'user').length, toolParts: s.messages.flatMap(m => m.parts).filter(p => p.type === 'tool').length, completedAt: new Date().toISOString() };
      fs.writeFileSync(path.join(root, 'result.json'), JSON.stringify(summary, null, 2));
      console.log(JSON.stringify(summary)); break;
    }
    if (['failed', 'review', 'paused', 'blocked', 'uncertain'].includes(result.lastCheck?.state)) throw new Error(`Relay requires attention: ${JSON.stringify(result.lastCheck)}`);
    if (i === 89) throw new Error('Real model test timed out');
    await pause(2000);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { child.kill(); }
