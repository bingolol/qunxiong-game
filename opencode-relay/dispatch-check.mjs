import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const cli = path.join(process.env.APPDATA, 'npm/node_modules/opencode-ai/bin/opencode.exe');
const work = 'C:\\Users\\Administrator\\Desktop\\dispatch\\adapters';
const model = 'opencode/mimo-v2.6-flash-free';
async function run(text, sessionID) {
  const args = ['run', '-m', model, '--format', 'json', ...(sessionID ? ['--session', sessionID] : ['--title', 'Codex dispatch原环境接力验证']), text];
  return new Promise((resolve, reject) => {
    const child = spawn(cli, args, { cwd: work, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = ''; let errors = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('CLI test timed out')); }, 90000);
    child.stdout.on('data', b => output += b.toString());
    child.stderr.on('data', b => errors += b.toString());
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.on('close', code => {
      clearTimeout(timer);
      const events = output.split('\n').flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
      const id = events.find(e => e.sessionID)?.sessionID;
      const texts = events.filter(e => e.type === 'text').map(e => e.part?.text || e.text || '');
      const failures = events.filter(e => e.type === 'error').map(e => ({ name: e.error?.name, message: e.error?.data?.message }));
      const result = { code, sessionID: id, texts, errors: failures, stderrSummary: code ? errors.slice(-800) : undefined };
      console.log(JSON.stringify(result)); resolve(result);
    });
  });
}
try {
  const first = await run('只输出 DISPATCH_RELAY_ONE_OK。不要使用工具，不要读写文件。');
  if (first.code !== 0 || first.errors.length || first.texts.join('\n').trim() !== 'DISPATCH_RELAY_ONE_OK' || !first.sessionID) throw new Error('Original dispatch environment did not pass stage one');
  const second = await run('只输出 DISPATCH_RELAY_TWO_OK。不要使用工具，不要读写文件。', first.sessionID);
  if (second.code !== 0 || second.errors.length || second.texts.join('\n').trim() !== 'DISPATCH_RELAY_TWO_OK' || second.sessionID !== first.sessionID) throw new Error('Same-session continuation did not pass');
  fs.writeFileSync(new URL('dispatch-check-result.json', import.meta.url), JSON.stringify({ success: true, first, second, at: new Date().toISOString() }, null, 2));
} catch (e) { console.error(e.message); process.exitCode = 1; }
