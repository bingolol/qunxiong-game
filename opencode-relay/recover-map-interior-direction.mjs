import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { inspect, launch, hasMarker } from './cli.mjs';
const project = 'C:/Users/Administrator/Desktop/qunxiong';
const file = path.join(project, 'opencode-relay/.runtime/target-plans/map-heavy-ink-interior-commanderies-20260930.json');
const sessionID = 'ses_f17751d62ffeJSlEoCVB4ALd91';
if (fs.existsSync(file)) throw new Error('Recovery already recorded; inspect receipt, never resend.');
const lock = path.join(project, 'opencode-relay/.runtime/locks', sessionID + '.lock');
const fd = fs.openSync(lock, 'wx');
try {
 const before = await inspect(sessionID);
 if (path.resolve(before.info.directory).toLowerCase() !== path.resolve(project).toLowerCase()) throw new Error('Directory mismatch');
 const pending = JSON.parse(fs.readFileSync(path.join(project, 'opencode-relay/.runtime/target-plans/main-ui-bronze-cinnabar-direction-pending-20260930.json'), 'utf8'));
 const prompt = fs.readFileSync(path.join(project, 'opencode-relay/.runtime/map-interior-new-direction.txt'),'utf8');
 const state = { sessionID, directory: project, prompt, interruption: { authorizedBy: '用户：对，你打断会话按照最新的指导工作', stoppedPID: 12628, previousMessageID: before.messages.at(-1).info.id }, dispatch: {id: randomUUID(), state:'attempting',at:new Date().toISOString()} };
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

