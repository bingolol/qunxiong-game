import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { OpenCode, tick } from './relay.mjs';

const base = path.dirname(fileURLToPath(import.meta.url));
const runtime = path.join(base, '.runtime');
const connectionFile = path.join(runtime, 'connection.json');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function connection() { return JSON.parse(fs.readFileSync(connectionFile, 'utf8')); }
function clientFor(c, directory = c.directory) { return new OpenCode(c.url, directory, c.password); }
async function start() {
  if (fs.existsSync(connectionFile)) {
    const c = connection();
    try { const health = await clientFor(c).request('GET', '/global/health'); console.log(JSON.stringify({ url: c.url, health, connectionFile })); return; }
    catch { throw new Error('An existing connection file is present but health failed. Inspect the existing service before restarting.'); }
  }
  for (const name of ['data', 'state', 'cache', 'config', 'work']) fs.mkdirSync(path.join(runtime, name), { recursive: true });
  const c = { url: 'http://127.0.0.1:14912', username: 'opencode', password: randomBytes(24).toString('base64url'), directory: path.join(runtime, 'work') };
  const cli = process.env.OPENCODE_EXE || path.join(process.env.APPDATA, 'npm/node_modules/opencode-ai/bin/opencode.exe');
  const log = fs.openSync(path.join(runtime, 'server.log'), 'a');
  const child = spawn(cli, ['--pure', 'serve', '--hostname', '127.0.0.1', '--port', '14912'], { detached: true, windowsHide: true, cwd: c.directory, stdio: ['ignore', log, log],
    env: { ...process.env, XDG_DATA_HOME: path.join(runtime, 'data'), XDG_STATE_HOME: path.join(runtime, 'state'), XDG_CACHE_HOME: path.join(runtime, 'cache'), XDG_CONFIG_HOME: path.join(runtime, 'config'),
      OPENCODE_CONFIG_DIR: path.join(runtime, 'config'), OPENCODE_SERVER_USERNAME: c.username, OPENCODE_SERVER_PASSWORD: c.password,
      OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: 'ask' }) } });
  let failure;
  child.on('error', e => { failure = e; });
  child.unref(); fs.closeSync(log);
  try {
    let health;
    for (let i = 0; i < 30; i++) {
      if (failure) throw failure;
      if (child.exitCode !== null) throw new Error(`Service exited: ${child.exitCode}`);
      try { health = await clientFor(c).request('GET', '/global/health'); break; } catch { await pause(1000); }
    }
    if (!health) throw new Error('Service health check timed out');
    c.pid = child.pid;
    fs.writeFileSync(connectionFile, JSON.stringify(c, null, 2));
    fs.writeFileSync(path.join(runtime, '桌面连接信息.txt'), `OpenCode 接力测试后台（仅本机）\n地址：${c.url}\n用户名：${c.username}\n密码：${c.password}\n测试项目目录：${c.directory}\n\n这是新建的测试后台，不包含原桌面后台的会话或模型凭据。请保留默认服务器，添加此服务器。\n不要把 connection.json 或本文件提交到代码仓库或公开分享。\n`);
    console.log(JSON.stringify({ url: c.url, health, connectionFile, directory: c.directory }));
  } catch (e) { child.kill(); throw e; }
}
async function main() {
  const [command, arg] = process.argv.slice(2);
  if (command === 'start') return start();
  const c = connection(); const client = clientFor(c);
  if (command === 'status') {
    const health = await client.request('GET', '/global/health');
    const sessions = await client.request('GET', '/session');
    console.log(JSON.stringify({ health, url: c.url, sessions: sessions.map(s => ({ id: s.id, title: s.title, directory: s.directory })) }, null, 2));
  } else if (command === 'create') {
    const session = await client.request('POST', '/session', { title: '接力验证 · 请在桌面版发送第一步', permission: [{ permission: '*', pattern: '*', action: 'deny' }] });
    fs.writeFileSync(path.join(runtime, 'pilot-session.json'), JSON.stringify({ id: session.id, directory: session.directory }, null, 2));
    console.log(JSON.stringify({ id: session.id, title: session.title, directory: session.directory }, null, 2));
  } else if (command === 'inspect') {
    const id = arg || JSON.parse(fs.readFileSync(path.join(runtime, 'pilot-session.json'), 'utf8')).id;
    const s = await client.snapshot(id);
    console.log(JSON.stringify({ id, status: s.status, blocked: s.blocked, messages: s.messages.map(m => ({ id: m.info.id, role: m.info.role, parentID: m.info.parentID, finish: m.info.finish, error: m.info.error ? { name: m.info.error.name, message: m.info.error.data?.message, statusCode: m.info.error.data?.statusCode } : undefined, text: m.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') })) }, null, 2));
  } else if (command === 'verify') {
    const id = arg || JSON.parse(fs.readFileSync(path.join(runtime, 'pilot-session.json'), 'utf8')).id;
    const planFile = path.join(runtime, `verify-${id}.json`);
    if (!fs.existsSync(planFile)) {
      const s = await client.snapshot(id);
      const user = s.messages.filter(m => m.info.role === 'user').at(-1);
      if (!user) throw new Error('First send the test prompt from the desktop app');
      const model = user.info.model;
      if (!model?.providerID || !model?.modelID) throw new Error('No explicit model found on the desktop message');
      fs.writeFileSync(planFile, JSON.stringify({ url: c.url, directory: c.directory, sessionID: id, expectedUserID: user.info.id, model, tools: { '*': false }, index: 0, state: 'active', deadline: new Date(Date.now() + 600000).toISOString(), steps: [
        { acceptText: 'RELAY_STAGE_ONE_OK' },
        { prompt: '继续接力验证。不要使用工具，不要读写文件。只输出：RELAY_STAGE_TWO_OK', acceptText: 'RELAY_STAGE_TWO_OK' },
      ] }, null, 2));
    }
    const result = await tick(planFile, client);
    console.log(JSON.stringify({ state: result.state, index: result.index, lastCheck: result.lastCheck }, null, 2));
  } else throw new Error('Usage: node pilot.mjs start | status | create | inspect [SESSION] | verify [SESSION]');
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
