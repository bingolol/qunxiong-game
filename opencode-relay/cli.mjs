import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const base = path.dirname(fileURLToPath(import.meta.url));
const executable = process.env.OPENCODE_EXE || path.join(process.env.APPDATA || '', 'npm/node_modules/opencode-ai/bin/opencode.exe');
const idCheck = id => { if (!/^ses_[a-zA-Z0-9]+$/.test(id || '')) throw new Error('Invalid session ID'); };
function save(file, data) { fs.writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2) + '\n'); fs.renameSync(`${file}.tmp`, file); }
// Windows CLI may preserve a surrounding argument quote in the stored prompt.
export const hasMarker = (message, marker) => message.info.role === 'user' && message.parts.some(p =>
  p.type === 'text' && (p.text.startsWith(marker) || p.text.startsWith(`"${marker}`)));
export function cli(args, cwd = base, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = ''; let stderr = ''; let expired = false;
    const timer = setTimeout(() => { expired = true; child.kill(); }, timeout);
    child.stdout.on('data', b => { stdout += b.toString(); });
    child.stderr.on('data', b => { stderr = (stderr + b.toString()).slice(-4000); });
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.on('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr, expired }); });
  });
}
export function launch(args, cwd = base, id = randomUUID()) {
  const logs = path.join(base, '.runtime', 'logs');
  fs.mkdirSync(logs, { recursive: true });
  const logFile = path.join(logs, `${id}.log`);
  const log = fs.openSync(logFile, 'a');
  try {
    const child = spawn(executable, args, { cwd, windowsHide: true, detached: true, shell: false, stdio: ['ignore', log, log] });
    child.unref();
    return { pid: child.pid, logFile };
  } finally { fs.closeSync(log); }
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function inspect(id) {
  idCheck(id);
  const result = await cli(['export', id]);
  if (result.code !== 0 || result.expired) throw new Error('OpenCode export failed');
  const data = JSON.parse(result.stdout);
  if (data.info?.id !== id || !Array.isArray(data.messages)) throw new Error('Unexpected export format');
  return data;
}
export function readiness(data, afterMessageID) {
  const last = data.messages.at(-1);
  const user = data.messages.filter(m => m.info.role === 'user').at(-1);
  const pendingQuestion = last?.info.role === 'assistant' && last.parts?.find(p => p.type === 'tool' && p.tool === 'question' && ['pending', 'running'].includes(p.state?.status));
  if (pendingQuestion) return { state: 'needs-question', messageID: last.info.id, callID: pendingQuestion.callID,
    questions: pendingQuestion.state.input?.questions || [] };
  if (!last || last.info.role !== 'assistant' || !last.info.time?.completed) return { state: 'waiting' };
  if (last.info.error) return { state: 'failed', reason: last.info.error.name };
  if (!['stop', 'end_turn'].includes(last.info.finish)) return { state: 'waiting', reason: 'No normal terminal reply' };
  if (last.info.parentID !== user?.info.id) return { state: 'waiting' };
  if (last.parts.some(p => p.type === 'tool' && ['pending', 'running'].includes(p.state?.status))) return { state: 'waiting' };
  if (afterMessageID && last.info.id !== afterMessageID) return { state: 'changed', reason: 'The session changed after the result was reviewed' };
  return { state: 'ready', afterMessageID: last.info.id, userMessageID: user.info.id,
    model: user.info.model, agent: user.info.agent,
    text: last.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') };
}
export async function advance(file, execute = false, api = { inspect, cli, launch }) {
  file = path.resolve(file);
  const plan = JSON.parse(fs.readFileSync(file, 'utf8')); idCheck(plan.sessionID);
  const locks = path.join(base, '.runtime', 'locks'); fs.mkdirSync(locks, { recursive: true });
  const lockFile = path.join(locks, `${plan.sessionID}.lock`);
  let lock;
  try { lock = fs.openSync(lockFile, 'wx'); } catch { throw new Error('Session relay is already running, or a stale lock needs inspection'); }
  try {
    const data = await api.inspect(plan.sessionID);
    if (!plan.directory || path.resolve(data.info.directory).toLowerCase() !== path.resolve(plan.directory).toLowerCase()) throw new Error('Project directory mismatch');
    if (plan.dispatch) {
      const marker = `[dispatch-relay:${plan.dispatch.id}]`;
      const user = data.messages.find(m => hasMarker(m, marker));
      if (!user) return { state: 'uncertain', reason: 'No automatic resend. Inspect the previous attempt first.' };
      const current = readiness(data);
      const state = current.userMessageID === user.info.id && current.state === 'ready' ? 'replied' : 'sent';
      if (execute) { plan.dispatch.userMessageID = user.info.id; plan.dispatch.state = state; save(file, plan); }
      return { state, sessionID: plan.sessionID, reply: current.userMessageID === user.info.id ? current : undefined };
    }
    if (!plan.afterMessageID || !plan.prompt?.trim()) throw new Error('A reviewed assistant message ID and next prompt are required');
    if (!plan.expiresAt || !Number.isFinite(Date.parse(plan.expiresAt)) || Date.now() >= Date.parse(plan.expiresAt)) throw new Error('Plan is expired or has no valid expiry');
    const ready = readiness(data, plan.afterMessageID);
    if (ready.state !== 'ready' || !execute) return { ...ready, dryRun: !execute };
    const fresh = await api.inspect(plan.sessionID);
    const checked = readiness(fresh, plan.afterMessageID);
    if (checked.state !== 'ready') return checked;
    const model = plan.model || checked.model;
    if (!model?.providerID || !model?.modelID) throw new Error('No model available for continuation');
    plan.dispatch = { id: randomUUID(), state: 'attempting', at: new Date().toISOString() };
    save(file, plan);
    const args = ['run', '--session', plan.sessionID, '-m', `${model.providerID}/${model.modelID}`, '--format', 'json'];
    const agent = plan.agent || checked.agent;
    if (agent) args.push('--agent', agent);
    args.push(`[dispatch-relay:${plan.dispatch.id}]\n${plan.prompt}`);
    if (api.launch) {
      const launched = api.launch(args, plan.directory, plan.dispatch.id);
      plan.dispatch.pid = launched.pid;
      plan.dispatch.state = 'launched';
      save(file, plan);
      for (let i = 0; i < 12; i++) {
        await pause(2000);
        const current = await api.inspect(plan.sessionID);
        const user = current.messages.find(m => hasMarker(m, `[dispatch-relay:${plan.dispatch.id}]`));
        if (user) {
          plan.dispatch.state = 'sent'; plan.dispatch.userMessageID = user.info.id; save(file, plan);
          return { state: 'sent', sessionID: plan.sessionID, userMessageID: user.info.id, pid: launched.pid };
        }
      }
      return { state: 'uncertain', sessionID: plan.sessionID, reason: 'Started CLI, but no user message was observed; do not resend automatically' };
    }
    // Injectable test path: model a lost synchronous CLI connection.
    await api.cli(args, plan.directory, Math.min(900000, Math.max(30000, plan.timeoutMs || 600000)));
    return { state: 'uncertain', sessionID: plan.sessionID, reason: 'Legacy execution completed without a receipt check' };
  } finally { fs.closeSync(lock); fs.unlinkSync(lockFile); }
}
async function main() {
  const [command, arg] = process.argv.slice(2);
  let result;
  if (command === 'list') {
    const r = await cli(['session', 'list', '--format', 'json', '--max-count', '20']);
    if (r.code !== 0) throw new Error('Session listing failed'); result = JSON.parse(r.stdout);
  } else if (command === 'inspect') {
    const d = await inspect(arg);
    result = { session: { id: d.info.id, title: d.info.title, directory: d.info.directory }, ...readiness(d),
      recent: d.messages.slice(-4).map(m => ({ id: m.info.id, role: m.info.role, finish: m.info.finish, error: m.info.error?.name, text: m.parts.filter(p => p.type === 'text').map(p => p.text).join('\n') })) };
  } else if (command === 'check' || command === 'advance') result = await advance(arg, command === 'advance');
  else throw new Error('Usage: node cli.mjs list | inspect SESSION_ID | check PLAN.json | advance PLAN.json');
  console.log(JSON.stringify(result, null, 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(e => { console.error(e.message); process.exitCode = 1; });
