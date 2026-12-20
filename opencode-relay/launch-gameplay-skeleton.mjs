import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, cli } from './cli.mjs';

const base = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(base, '..');
const stateFile = path.join(base, '.runtime', 'gameplay-skeleton.json');
const promptFile = path.join(base, 'prompts', 'qunxiong-gameplay-skeleton.txt');
const marker = '[gameplay-skeleton:2026-09-30]';
if (fs.existsSync(stateFile)) throw new Error(`Existing launch record: ${stateFile}`);
const prompt = `${marker}\n${fs.readFileSync(promptFile, 'utf8').trim()}`;
const title = `群雄长期玩法骨架 ${new Date().toISOString().replace(/[:.]/g, '-')}`;
const startedAt = Date.now();
const state = { title, startedAt, promptFile, marker, phase: 'launching' };
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
const run = launch(['run', '-m', 'opencode/space-bunny-free', '--agent', 'build', '--title', title, '--format', 'json', prompt], project, `gameplay-skeleton-${startedAt}`);
Object.assign(state, { pid: run.pid, logFile: run.logFile });
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
let found;
for (let attempt = 0; attempt < 30; attempt++) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  const result = await cli(['session', 'list', '--format', 'json', '--max-count', '100'], project);
  if (result.code !== 0) continue;
  const sessions = JSON.parse(result.stdout);
  found = sessions.find(s => s.title === title && path.resolve(s.directory).toLowerCase() === project.toLowerCase() && s.created >= startedAt - 3000);
  if (found) break;
}
if (!found) throw new Error(`Launch uncertain: PID ${run.pid}; inspect ${stateFile} before retrying`);
Object.assign(state, { sessionID: found.id, phase: 'working' });
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
console.log(JSON.stringify({ sessionID: found.id, title, directory: found.directory, pid: run.pid, stateFile, marker }, null, 2));
