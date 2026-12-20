import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { inspect, launch, hasMarker } from './cli.mjs';
const project = 'C:/Users/Administrator/Desktop/qunxiong';
const file = path.join(project, 'opencode-relay/.runtime/target-plans/main-ui-v6-asset-handoff-20260930.json');
const sessionID = 'ses_f1fe3aff6ffer3CIRAWQG6BZ53';
if (fs.existsSync(file)) throw new Error('Recovery already recorded; inspect receipt, never resend.');
const lock = path.join(project, 'opencode-relay/.runtime/locks', sessionID + '.lock');
const fd = fs.openSync(lock, 'wx');
try {
 const before = await inspect(sessionID);
 if (path.resolve(before.info.directory).toLowerCase() !== path.resolve(project).toLowerCase()) throw new Error('Directory mismatch');
 const pending = JSON.parse(fs.readFileSync(path.join(project, 'opencode-relay/.runtime/target-plans/main-ui-bronze-cinnabar-direction-pending-20260930.json'), 'utf8'));
 const prompt = fs.readFileSync(path.join(project, 'opencode-relay/.runtime/v6-assets-handoff.txt'),'utf8')  + '\n最新用户明确授权打断旧任务。旧执行PID30144已核对同一session与V5B命令并停止。立即停止继续A/B色差数值微调，按本条新方向执行V6。用户强调是所有整体风格：顶部资源栏、左右栏、底栏、标题、导航、朝议、季报、弹窗、所有主次按钮统一古铜包边实体深度、朱砂漆面重点与暖纸墨字阅读面。避免仍是方正平框加细边；参考图中的斜切/圆转角、凸缘、凹槽、包边厚度和光影体积要落实在真实页面，装饰不能压正文。先交一套完整可打开V6整页，不再让用户重选风格。若CSS/代码难以达到参考图材质，立即用正常回复给Codex具体无字素材清单（用途、尺寸、透明要求、九宫格/分层位置）；用户已授权Codex紧密配合生图，不能自行降级为平框或再等用户许可。参考图只读；可复制到本会话预览。实现与素材接入由你完成，Codex负责生图与验收。保留V4已修功能、地图完整题签和交互、消息更新、窄屏阅读、键盘与按钮全部状态。模块按职责，不向生产巨文件塞逻辑。仅写既定主界面预览及自己sync，地图预览/生产/生成器禁动。记录旧任务被新方向覆盖。尽快提交1536/900/768真实主态、朝议与季报截图和入口，必要回归，视觉不能以测试数字代替。';
 const state = { sessionID, directory: project, prompt, interruption: { authorizedBy: '用户：对，你打断会话按照最新的指导工作', stoppedPID: 31996, previousMessageID: before.messages.at(-1).info.id }, dispatch: {id: randomUUID(), state:'attempting',at:new Date().toISOString()} };
 const save = () => fs.writeFileSync(file, JSON.stringify(state,null,2));
 save();
 const lastUser = before.messages.filter(m=>m.info.role==='user').at(-1);
 const model = lastUser.info.model;
 const run = launch(['run','--session',sessionID,'-m',`${model.providerID}/${model.modelID}`,'--format','json','--agent','build',`[dispatch-relay:${state.dispatch.id}]\n${prompt}`],project,state.dispatch.id);
 Object.assign(state.dispatch,run,{state:'launched'}); save();
 let sent = false;
 for(let i=0;i<12;i++) {
  await new Promise(r=>setTimeout(r,2000));
  const data = await inspect(sessionID);
  const user = data.messages.find(m=>hasMarker(m,`[dispatch-relay:${state.dispatch.id}]`));
  if(user) {Object.assign(state.dispatch,{state:'sent',userMessageID:user.info.id});save();sent=true;break;}
 }
 if(!sent) {state.dispatch.state='uncertain';save();}
 console.log(JSON.stringify(state.dispatch));
} finally {fs.closeSync(fd);fs.unlinkSync(lock);}

