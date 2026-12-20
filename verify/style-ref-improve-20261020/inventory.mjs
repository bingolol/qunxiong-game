// Derive current templates and all court labels from actual rules/views; no retired image binder.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const task=path.join(root,'qunxiong-main-ui.design/preview/style-ref-improve-20261020/phase-b');
const asset=path.join(root,'qunxiong-main-ui.design/assets');
const mem=new Map();
const c={console,document:{readyState:'loading',addEventListener(){},querySelector(){return null;}},localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},addEventListener(){},setTimeout(){}};
c.window=c;vm.createContext(c);
for(const f of ['qx-params','qx-util','qx-territory','qx-events','qx-save','qx-economy','qx-ai','qx-settle','qx-turnflow','qx-core','qx-ui-governance','qx-ui-foreign-military','qx-ui-reports','qx-ui'])vm.runInContext(fs.readFileSync(path.join(asset,f+'.js'),'utf8'),c);
const initial=c.QX.flow.newGame(c.localStorage,{});c.QXUI.state=initial;
const panels={};
for(const name of Object.keys(c.QXUI).filter(k=>/^view[A-Z]/.test(k)&&!['viewReport','viewGameOver'].includes(k))){const result=c.QXUI[name]();if(result?.html)panels[name]=result.html;}
const labels=new Set();
function visit(o){if(!o||typeof o!=='object')return;if(Array.isArray(o.options))for(const option of o.options)if(option.label)labels.add(option.label);for(const v of Object.values(o))if(v&&typeof v==='object')visit(v);}
visit(c.QX.PARAMS);visit(initial.deliberations);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
panels.allCourtChoices=[...labels].map(s=>`<button type="button" class="qx-opt" data-qx="delib"><b>${esc(s)}</b><span>动态费用和说明</span></button>`).join('');
let state=initial;
for(let guard=0;c.QX.pendingDeliberations(state).length&&guard<20;guard++){const d=c.QX.pendingDeliberations(state)[0];const r=c.QX.resolveDeliberation(state,d.id,d.options[0].id);if(!r.ok)throw new Error(r.error);state=r.state;}
const policy=c.QX.proposePolicy(state,'gengzhan');if(!policy.ok)throw new Error(policy.error);c.QXUI.state=policy.state;panels.policyDiscussion=c.QXUI.viewReform().html;
const season=c.QX.flow.advance(c.localStorage,state);if(!season.ok)throw new Error(season.error);c.QXUI.state=season.state;panels.seasonalReport=c.QXUI.viewReport(season.report).html;
c.QXUI.state=JSON.parse(JSON.stringify(initial));c.QXUI.state.gameOver={reason:'测试：银两耗尽'};panels.gameOver=c.QXUI.viewGameOver().html;
const nav=fs.readFileSync(path.join(asset,'ui-visual-20261005/scripts/shell/03-navbar-config-init.js'),'utf8');
const items=vm.runInNewContext(nav.match(/const NAV_ITEMS=(\[[\s\S]*?\]);/)[1]);
panels.navbar=items.map(n=>`<button type="button" class="nav-item" data-panel="${n.key}">${n.label}</button>`).join('');
// Current shell-only surfaces, absent from QXUI.view*.
const shellRel='qunxiong-main-ui.design/assets/ui-visual-20261005/scripts/shell/12-nav-tools-resource-fx.js';
const sourceRoot=process.env.QX_STYLE_ROOT||root;
const shellFile=path.join(sourceRoot,shellRel);
const shell=fs.readFileSync(fs.existsSync(shellFile)?shellFile:path.join(root,shellRel),'utf8');
const els=new Map();const get=id=>{if(!els.has(id))els.set(id,{listeners:{},classList:{add(){}},addEventListener(k,f){this.listeners[k]=f;}});return els.get(id);};
const shellContext={$:get,window:{},document:{},toast(){},closePanel(){}};
vm.createContext(shellContext);vm.runInContext(shell,shellContext);get('#btn-help').listeners.click();
panels.legend=get('#mBody').innerHTML;
const tier=fs.readFileSync(path.join(asset,'ui-visual-20261005/scripts/v5/tier-sync.js'),'utf8');
const dock=fs.readFileSync(path.join(asset,'ui-visual-20261005/scripts/v6/preview-v6.js'),'utf8');
if(!tier.includes('data-v3f="all"')||!tier.includes('data-v3f="pending"')||!dock.includes('class="v6-open"'))throw new Error('Shell fixtures no longer match source');
panels.messageControls='<div class="v3-rail-filter"><button data-v3f="all">全部</button><button data-v3f="pending">仅待决</button></div><div class="v3-tier-head"><button class="go">去朝议 ▸</button></div>';
panels.mobileDock='<div id="v6-dock"><div class="v6-dock-row"><button class="v6-open">详情 ▸</button></div></div>';
const result={panels,labels:[...labels],page:fs.readFileSync(path.join(root,'qunxiong-main-ui.design/pages/game-shell.html'),'utf8'),source:'Actual current QX rules and view factories; DOM/static CSS checks only'};
fs.writeFileSync(path.join(task,'inventory.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({panels:Object.keys(panels),courtLabels:labels.size}));
