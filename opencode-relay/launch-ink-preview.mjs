import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cli, launch } from './cli.mjs';

const base = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(base, '..');
const runtime = path.join(base, '.runtime');
const stateFile = path.join(runtime, 'ink-preview.json');
const promptFile = path.join(base, 'prompts', 'ink-main-previews.txt');
fs.mkdirSync(runtime, { recursive: true });
if (fs.existsSync(stateFile)) {
  throw new Error(`Preview launch already recorded in ${stateFile}; inspect before retrying`);
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const title = `群雄主界面水墨预览 ${stamp}`;
const started = Date.now();
const prompt = fs.readFileSync(promptFile, 'utf8').trim();
if (!prompt) throw new Error('Empty preview prompt');
const state = { phase: 'launching', title, promptFile, startedAt: new Date(started).toISOString() };
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
const launched = launch(['run', '-m', 'opencode/mimo-v2.6-flash-free', '--agent', 'build', '--title', title, '--format', 'json', prompt], project, `ink-preview-${stamp}`);
state.pid = launched.pid;
state.logFile = launched.logFile;
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
let found;
for (let i = 0; i < 30; i++) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  const result = await cli(['session', 'list', '--format', 'json', '--max-count', '100'], project);
  if (result.code !== 0) continue;
  found = JSON.parse(result.stdout).find(s => s.title === title && path.resolve(s.directory).toLowerCase() === project.toLowerCase() && s.created >= started - 3000);
  if (found) break;
}
if (!found) throw new Error(`Launched PID ${launched.pid}, but session not observed; inspect ${stateFile} before retrying`);
state.phase = 'designing';
state.sessionID = found.id;
state.messageConfirmedAt = new Date().toISOString();
fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
console.log(JSON.stringify({ sessionID: found.id, title, directory: found.directory, pid: launched.pid, stateFile }, null, 2));
