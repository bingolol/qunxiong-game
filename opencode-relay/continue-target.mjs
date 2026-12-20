import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect, advance, readiness } from './cli.mjs';

// This entry point is deliberately bound to the one session authorized by the user.
const sessionID = 'ses_f2d2635d1ffeurO8x0WiJu4AFT';
const base = path.dirname(fileURLToPath(import.meta.url));
const afterMessageID = process.argv[2];
try {
  if (!/^msg_[a-zA-Z0-9]+$/.test(afterMessageID || '')) throw new Error('Pass the completed assistant message ID that Codex has reviewed');
  const data = await inspect(sessionID);
  const ready = readiness(data, afterMessageID);
  if (ready.state !== 'ready') { console.log(JSON.stringify(ready)); process.exit(0); }
  const workflowFile = path.join(base, '.runtime', 'audit-workflow.json');
  const workflow = fs.existsSync(workflowFile) ? JSON.parse(fs.readFileSync(workflowFile, 'utf8')) : {};
  if (workflow.organizeSentAt) { console.log(JSON.stringify({ state: 'paused', reason: 'File organization handed off; review/fix workflow owns subsequent work' })); process.exit(0); }
  const organizePending = workflow.organizePending === true;
  const directory = path.join(base, '.runtime', 'target-plans'); fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, `${afterMessageID}.json`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({ sessionID, directory: data.info.directory, afterMessageID,
    expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
    prompt: organizePending ? fs.readFileSync(path.join(base, 'prompts', 'qunxiong-organize.txt'), 'utf8') : '用户已授权继续本会话：请继续按照“日月将沉”既有技术路线逐步复刻。用户已明确决定：这张战国群雄争霸地图中每个不同色块都是独立国家，所有相邻国家之间的陆上边界一律画红色国界线，不再画蓝色内政边界；不要把海岸线画成国界。先核对本会话已有计划、参考资料与当前实际进度，承接刚完成的阶段，选择技术路线中下一项尚未完成的具体工作并落实，不要只回复计划。保持已有成果，避免重复已完成步骤；完成后说明本轮改动、验证结果和下一步。若遇到真实错误、权限限制、缺失资料或确实必须由用户决定的问题，请明确报告，不要绕过限制或虚报完成。',
  }, null, 2));
  const result = await advance(file, true);
  if (organizePending && ['sent', 'replied'].includes(result.state)) {
    workflow.organizePending = false;
    workflow.organizeSentAt = new Date().toISOString();
    workflow.organizeUserMessageID = result.userMessageID || result.reply?.userMessageID;
    fs.writeFileSync(workflowFile, JSON.stringify(workflow, null, 2));
  }
  console.log(JSON.stringify(result, null, 2));
} catch (e) { console.error(e.message); process.exitCode = 1; }
