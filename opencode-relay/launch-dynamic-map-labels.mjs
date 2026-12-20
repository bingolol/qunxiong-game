import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, cli } from './cli.mjs';

const base = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(base, '..');
const runtime = path.join(base, '.runtime');
const stateFile = path.join(runtime, 'dynamic-map-labels.json');
const promptFile = path.join(base, 'prompts', 'dynamic-map-label-qa.txt');
const marker = '[dynamic-map-labels:2026-09-29]';
const prompt = `${marker}\n${fs.readFileSync(promptFile, 'utf8').trim()}`;
fs.mkdirSync(runtime, { recursive: true });
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
if (state.sessionID || state.pid || state.startedAt) {
  throw new Error(`Existing launch record at ${stateFile}; inspect it before retrying.`);
}
const title = `群雄动态地图文字校对 ${new Date().toISOString().replace(/[:.]/g, '-')}`;
const startedAt = Date.now();
Object.assign(state, { title, startedAt, promptFile, marker, phase: 'launching' });
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
const run = launch(['run', '-m', 'opencode/space-bunny-free', '--agent', 'build', '--title', title, '--format', 'json', prompt], project, `dynamic-map-labels-${startedAt}`);
state.pid = run.pid;
state.logFile = run.logFile;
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
if (!found) throw new Error(`Launch uncertain: PID ${run.pid}, state ${stateFile}. Inspect before retrying.`);
state.sessionID = found.id;
state.phase = 'working';
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
console.log(JSON.stringify({ sessionID: found.id, title, directory: found.directory, pid: run.pid, stateFile, marker }, null, 2));
