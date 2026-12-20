/* Independent behavior parity validator. node tests/test-qx-modular-parity.js
 * Optional QX_MODULAR_CANDIDATE_DIR points to a prepared design root.
 * Frozen pre-refactor overrides are the primary source; no historical PASS is trusted.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..');
const TASK = path.join(ROOT, 'qunxiong-main-ui.design/preview/modular-parallel-20261017');
const PROD = path.join(ROOT, 'qunxiong-main-ui.design');
const TARGET = process.env.QX_MODULAR_CANDIDATE_DIR ? path.resolve(process.env.QX_MODULAR_CANDIDATE_DIR) : PROD;
const BACKUP = path.join(TASK, 'backup/qunxiong-main-ui.design');
const oldNames = ['qx-params','qx-util','qx-territory','qx-events','qx-save','qx-settle','qx-turnflow','qx-core'];
const extras = ['qx-economy','qx-ai','qx-ui-governance','qx-ui-foreign-military','qx-ui-reports'];
const report = { target: TARGET, frozenAt: '2026-10-17T00:00:00Z', checks: 0, failures: [], coverage: {}, limitations: ['DOM is an explicit deterministic stub; no real browser pixels, computed style, native keyboard or canvas is claimed.'] };
function ck(v, name) { report.checks++; if (!v) throw new Error(name); }
function eq(a,b,name) { ck(JSON.stringify(a) === JSON.stringify(b), name); }
function bump(k) { report.coverage[k] = (report.coverage[k] || 0) + 1; }
function copy(v) { return JSON.parse(JSON.stringify(v)); }
function storage() { const data={}; return {data, getItem:k=>Object.prototype.hasOwnProperty.call(data,k)?data[k]:null, setItem:(k,v)=>{data[k]=String(v);}, removeItem:k=>{delete data[k];}}; }
function source(name, old) {
  const rel='assets/'+name+'.js';
  const frozen=path.join(BACKUP, rel), candidate=path.join(TARGET,rel);
  return fs.readFileSync(old && fs.existsSync(frozen)?frozen:!old && fs.existsSync(candidate)?candidate:path.join(PROD,rel),'utf8');
}
class FixedDate extends Date { constructor(...a) { super(...(a.length?a:[1792195200000])); } static now() {return 1792195200000;} }
function dom() {
  const els = new Map(), calls=[];
  function element(key) {
    const classes=new Set(), listeners={};
    return {key, textContent:'',innerHTML:'',title:'',disabled:false,dataset:{},children:[],listeners,
      classList:{add:(x)=>classes.add(x),remove:(x)=>classes.delete(x),toggle:(x,v)=>{if(v===undefined)v=!classes.has(x);if(v)classes.add(x);else classes.delete(x);return v;}},
      addEventListener:(k,f)=>{(listeners[k]||(listeners[k]=[])).push(f);},
      querySelector:()=>null,appendChild(x){this.children.push(x);},remove(){calls.push(['remove',key]);},
      setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},classes};
  }
  const get=(k)=>{if(!els.has(k))els.set(k,element(k));return els.get(k);};
  const nav=['court','officials','state','intel','diplo','army','war','trade','reform','settle'].map(k=>{const e=get('nav-'+k);e.dataset.panel=k;return e;});
  return {calls,els,get, document:{querySelector:get,querySelectorAll:k=>k==='#navItems .nav-item'?nav:[],createElement:k=>element('created-'+k)}, snapshot:()=>Array.from(els,([k,e])=>[k,e.textContent,e.innerHTML,e.title,e.disabled,Array.from(e.classes),e.children.map(x=>[x.className,x.textContent])])};
}
function world(old, options={}) {
  const d=dom(), s=storage(), logs=[];
  const c=vm.createContext({Date:FixedDate,console:{log:(...a)=>logs.push(['log',...a]),warn:(...a)=>logs.push(['warn',...a.map(String)]),error:(...a)=>logs.push(['error',...a.map(String)])},document:d.document});
  c.window=c; c.localStorage=options.fallback?{setItem(){throw Error('storage unavailable');}}:s;
  ['toast','pushMsg','openPanel','bumpRes','collapseLeft'].forEach(n=>{c[n]=(...a)=>d.calls.push([n,...a]);});
  c.QXMAP={render:st=>d.calls.push(['map',JSON.stringify(st)])};
  const names=old?oldNames:entryNames();
  names.filter(n=>n!=='qx-ui' && !n.startsWith('qx-ui-')).forEach(n=>{if(n!==options.omit)vm.runInContext(source(n,old),c,{filename:n+'.js'});});
  if(!options.noUI) {
    if(!old) names.filter(n=>n.startsWith('qx-ui-')).forEach(n=>{if(n!==options.omit)vm.runInContext(source(n,false),c,{filename:n+'.js'});});
    vm.runInContext(source('qx-ui',old),c,{filename:'qx-ui.js'});
  }
  return {c,Q:c.QX,U:c.QXUI,S:c.QXSETTLE,d,s,logs};
}
function commonJS(old) {
  const cache=new Map(), c=vm.createContext({Date:FixedDate,console});
  function load(name) {
    if(cache.has(name))return cache.get(name).exports;
    const mod={exports:{}};cache.set(name,mod);
    const wrapped=vm.runInContext('(function(require,module,exports){'+source(name,old)+'\n})',c,{filename:name+'.js'});
    wrapped(rel=>{ck(/^\.\/qx-[a-z-]+\.js$/.test(rel),'only sibling CommonJS requires');return load(path.basename(rel,'.js'));},mod,mod.exports);
    return mod.exports;
  }
  return load('qx-core');
}
function entryNames() {
  const html=fs.readFileSync(path.join(TARGET,'pages/game-shell.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  return Array.from(html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),m=>path.basename(m[1]).replace(/\.js$/,'')).filter(n=>oldNames.includes(n)||extras.includes(n)||n==='qx-ui');
}
function pairCall(a,b,name,args,label) {
  const aa=copy(args), bb=copy(args), beforeA=JSON.stringify(aa),beforeB=JSON.stringify(bb);
  const x=a[name](...aa),y=b[name](...bb);
  eq(x,y,label||name); eq(JSON.stringify(aa),beforeA,name+' baseline input immutable');eq(JSON.stringify(bb),beforeB,name+' candidate input immutable');
  return [x,y];
}
function resolve(a,b,states) {
  let guard=0;
  while(a.pendingDeliberations(states[0]).length) {
    ck(++guard<40,'deliberation bounded');
    const d=a.pendingDeliberations(states[0])[0];
    for(const o of d.options){pairCall(a,b,'resolveDeliberation',[states[0],d.id,o.id],'generated deliberation '+d.id+'/'+o.id);bump('generatedDeliberationOptionBranches');}
    const r=pairCall(a,b,'resolveDeliberation',[states[0],d.id,d.options[0].id]);
    ck(r[0].ok,'resolve fixture succeeds');states=[r[0].state,r[1].state]; bump('resolvedDuringRuns');
  }
  return states;
}
function run() {
  const names=entryNames();
  eq(names.length,new Set(names).size,'no duplicate local core/UI scripts');
  extras.forEach(n=>{ck(names.includes(n),'entry loads '+n);ck(fs.existsSync(path.join(TARGET,'assets',n+'.js')),'candidate exists '+n);});
  [['qx-economy','qx-ai'],['qx-ai','qx-settle'],['qx-settle','qx-turnflow'],['qx-turnflow','qx-core'],['qx-core','qx-ui'],...extras.filter(n=>n.startsWith('qx-ui-')).map(n=>[n,'qx-ui'])].forEach(([a,b])=>ck(names.indexOf(a)<names.indexOf(b),'load order '+a+' before '+b));
  const A=world(true),B=world(false),a=A.Q,b=B.Q;
  ck(!!a&&!!b&&!!A.U&&!!B.U,'classic globals available');
  eq(Object.keys(a),Object.keys(b),'QX keys AND order');ck(Object.keys(b).length===71,'QX 71 keys');
  eq(Object.keys(A.S),Object.keys(B.S),'SETTLE keys AND order');ck(Object.keys(B.S).length===26,'SETTLE 26 keys');
  eq(Object.keys(A.U),Object.keys(B.U),'QXUI keys AND order');ck(Object.keys(B.U).length===41,'QXUI observed baseline 41 keys');
  eq(Object.keys(A.U).filter(k=>typeof A.U[k]==='function'),Object.keys(B.U).filter(k=>typeof B.U[k]==='function'),'QXUI method names/order');
  ck(Object.keys(B.U).filter(k=>typeof B.U[k]==='function').length===37,'QXUI observed baseline 37 methods');
  const ca=commonJS(true), cb=commonJS(false);eq(Object.keys(ca),Object.keys(cb),'CommonJS facade keys/order');
  for(const seed of [1,20260926]){eq(ca.newGame({seed}),cb.newGame({seed}),'CommonJS newGame parity');eq(ca.newGame({seed}),a.newGame({seed}),'CommonJS/classic baseline parity');eq(cb.newGame({seed}),b.newGame({seed}),'CommonJS/classic candidate parity');bump('commonJSCases');}
  for(const seed of [1,20260926,123456789,4294967295]) {
    const st=a.newGame({seed});eq(st,b.newGame({seed}),'newGame seed '+seed);bump('seeds');
    const actions=Object.keys(a.PARAMS.actions);
    for(const id of [...actions,'invalid']) for(const target of [null,'楚','不存在']) {
      pairCall(a,b,'previewAction',[st,id,{target}]);pairCall(a,b,'queueAction',[st,id,{target}]);bump('actionCases');
    }
    for(const d of a.pendingDeliberations(st)) for(const o of d.options) {pairCall(a,b,'resolveDeliberation',[st,d.id,o.id]);bump('deliberationOptions');}
    for(const def of a.PARAMS.policies) {
      const r=pairCall(a,b,'proposePolicy',[st,def.id]);ck(r[0].ok,'valid policy proposal '+def.id);bump('policies');
      pairCall(a,b,'discussionOf',[st,def.id]);pairCall(a,b,'deferPolicy',[r[0].state,def.id]);
      const enacted=pairCall(a,b,'enactPolicy',[r[0].state,def.id]);ck(enacted[0].ok,'policy enact '+def.id);
      pairCall(a,b,'enactPolicy',[enacted[0].state,def.id]);
      const ready=resolve(a,b,[enacted[0].state,enacted[1].state]);const rep=pairCall(a,b,'settleTurn',[ready[0]]);ck(rep[0].ok,'policy settlement');
      if(!rep[0].state.gameOver)pairCall(a,b,'enterNextSeason',[rep[0].state]);
    }
    let states=[st,b.newGame({seed})],ended=false;
    for(let i=0;i<200;i++) {states=resolve(a,b,states);const r=pairCall(a,b,'settleTurn',[states[0]]);ck(r[0].ok,'natural settle');bump('naturalSeasons');states=r.map(x=>x.state);if(states[0].gameOver){ended=true;break;}states=pairCall(a,b,'enterNextSeason',[states[0]]);}
    ck(ended,'natural termination reached '+seed);bump('naturalTerminations');
    states=[st,b.newGame({seed})];
    for(let i=0;i<24;i++) {
      states=states.map(s=>{const v=copy(s),q=a.qin(v);q.silver=10000;q.grain=10000;q.troops=40;q.prestige=100;v.gameOver=null;return v;});
      states=resolve(a,b,states);pairCall(a,b,'previewEconomy',[states[0]]);
      const s1=storage(),s2=storage(),r1=a.flow.advance(s1,states[0]),r2=b.flow.advance(s2,states[1]);eq(r1,r2,'flow advance full result');eq(s1.data,s2.data,'auto save full payload');ck(r1.ok&&!r1.state.gameOver,'refilled fixture survives');states=[r1.state,r2.state];bump('refilledSeasons');
      eq(a.serialize(states[0]),b.serialize(states[1]),'serialized envelope');eq(a.deserialize(a.serialize(states[0])),b.deserialize(b.serialize(states[1])),'deserialize state');
    }
  }
  const st=a.newGame({seed:1});
  for(let seasonIdx=0;seasonIdx<4;seasonIdx++)for(const troops of [0,1,40,1000])for(const popWan of [0,100,1000])for(const mods of [null,{silverMul:.8,grainMul:1.3,upkeepSilverExtra:5}]) {pairCall(a,b,'computeEconomy',[{popWan,troops,seasonIdx,mods}]);bump('economyCases');}
  for(const key of Object.keys(a.AI_ACTIONS))for(const template of [st.nations[0],{...copy(st.nations[0]),silver:0,grain:0,troops:0,prestige:0}]) {
    pairCall(a,b,'aiAffordable',[a.AI_ACTIONS[key],template]);
    const x=copy(template),y=copy(template);eq(a.applyAiAction(x,key),b.applyAiAction(y,key),'AI action label');eq(x,y,'AI entire mutated nation');bump('aiCases');
  }
  for(const n of st.nations)for(const rnd of [0,.1,.5,.9,.999]){const x=copy(n),y=copy(n);eq(a.aiChoose(x,copy(st),()=>rnd),b.aiChoose(y,copy(st),()=>rnd),'AI choice '+n.name+'/'+rnd);eq(x,y,'AI choice nation unchanged parity');bump('aiChoiceCases');}
  for(const rid of [1,2,17,32,0,999,'bad'])pairCall(a,b,'setRegionOwner',[st,rid,'秦',{reason:'parity'}]);
  pairCall(a,b,'annexRegions',[st,'楚','秦',null,{reason:'parity'}]);
  const legacy=copy(st);legacy.version='qx-core/1';delete legacy.territory;eq(a.migrateState(copy(legacy)),b.migrateState(copy(legacy)),'v1 migration');
  for(const val of ['not json',JSON.stringify({app:'qunxiong',state:{version:'qx-core/999'}})]) {
    const errors=[a,b].map(q=>{try {q.deserialize(val);return null;}catch(e){return e.message;}});ck(errors[0]!==null,'invalid save refused');eq(errors[0],errors[1],'invalid save same error');bump('saveRejections');
  }
  uiChecks(A,B);
  for(const name of extras) {
    let refused=false,w;
    try {w=world(false,{omit:name});}catch(e){refused=true;ck(/依赖|missing|undefined|function/i.test(e.message),'explicit missing dependency error '+name);}
    if(!refused)refused=name.startsWith('qx-ui-')?!w.U:!w.Q;
    ck(refused,'absent module fails closed '+name);bump('missingDependencies');
  }
  const ruleNames=names.filter(n=>!n.startsWith('qx-ui'));
  for(const name of ruleNames) {
    const code=source(name,false).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|\s)\/\/[^\n]*/g,'$1');
    ck(!/\b(?:document|localStorage|sessionStorage|setTimeout|setInterval|fetch|XMLHttpRequest)\b|Math\s*\.\s*random\s*\(|\beval\s*\(|new\s+Function\s*\(/.test(code),'pure deterministic actual rule '+name);bump('scannedRuleModules');
  }
  for(const k of ['seeds','actionCases','policies','deliberationOptions','naturalTerminations','refilledSeasons','uiViews','uiHelpers','uiCommands','missingDependencies','scannedRuleModules'])ck(report.coverage[k]>0,'nonzero '+k);
}
function uiChecks(A,B) {
  const a=A.Q,b=B.Q,base=a.newGame({seed:123});
  let ready=resolve(a,b,[base,copy(base)])[0];const rep=a.settleTurn(ready).state;
  const proposed=a.proposePolicy(base,a.PARAMS.policies[0].id).state;
  const enacted=a.enactPolicy(proposed,a.PARAMS.policies[0].id).state;
  const over=copy(base);over.gameOver={resource:'silver',resourceName:'银两',reason:'parity fixture'};a.qin(over).silver=0;
  const scenarios=[['new',base],['resolved',ready],['policy discussion',proposed],['policy enacted',enacted],['report',rep],['gameover',over]];
  for(let lvl=0;lvl<3;lvl++){const x=copy(rep);x.nations.forEach(n=>{x.player.intel[n.name]=lvl;});scenarios.push(['intel '+lvl,x]);}
  const views=['viewCourt','viewOfficials','viewState','viewIntel','viewDiplo','viewArmy','viewWar','viewTrade','viewReform','viewSettle','viewReport','viewGameOver'];
  for(const [label,st] of scenarios) {
    A.U.state=copy(st);B.U.state=copy(st);
    const before=JSON.stringify(st);
    for(const method of views) {
      if(method==='viewReport'&&!st.report)continue;
      if(method==='viewGameOver'&&!st.gameOver)continue;
      eq(A.U[method](A.U.state.report),B.U[method](B.U.state.report),label+' '+method+' full HTML');bump('uiViews');
      report.uiMethods=report.uiMethods||{};report.uiMethods[method]=(report.uiMethods[method]||0)+1;
      eq(JSON.stringify(A.U.state),before,'old view immutable');eq(JSON.stringify(B.U.state),before,'new view immutable');
    }
    for(const [method,args] of [['voicesHtml',[[{off:'<官>',stance:1,reason:'&'}, {off:'x',stance:0,reason:'y'}, {off:'z',stance:-1,reason:'why'}]]],['actionCard',['recruit',null]],['actionCard',['envoy','楚']],['toolbarHtml',[]]]) {eq(A.U[method](...args),B.U[method](...args),label+' '+method);bump('uiHelpers');}
    eq(JSON.stringify(A.U.state),before,'old helpers immutable');eq(JSON.stringify(B.U.state),before,'new helpers immutable');
    for(const n of st.nations){eq(A.U.tipExtra(n),B.U.tipExtra(n),'tip '+label+' '+n.name);A.U.enrichLeft(n);B.U.enrichLeft(n);eq(A.d.snapshot(),B.d.snapshot(),'left DOM '+label+' '+n.name);bump('uiLeftNations');}
  }
  eq(Object.keys(report.uiMethods).sort(),views.slice().sort(),'all 12 actual views exercised');
  for(const fallback of [false,true]) {
    const x=world(true,{fallback}),y=world(false,{fallback});x.U.boot();y.U.boot();x.U.boot();y.U.boot();
    x.U.bindBody();y.U.bindBody();x.U.bindBody();y.U.bindBody();
    eq(x.U.state,y.U.state,'boot state storage '+fallback);eq(x.s.data,y.s.data,'boot storage '+fallback);
    ck(x.d.get('#mBody').listeners.click.length===1&&y.d.get('#mBody').listeners.click.length===1,'delegate bound once');
    const compare=label=>{eq(x.U.state,y.U.state,label+' state');eq(x.d.calls,y.d.calls,label+' shell/map calls');eq(x.d.snapshot(),y.d.snapshot(),label+' DOM');eq(x.s.data,y.s.data,label+' storage');bump('uiCommands');};
    compare('boot '+fallback);
    function command(name,...args){x.U[name](...args);y.U[name](...args);compare(name+' '+fallback);}
    command('save');command('loadManual');command('loadAuto');
    command('doAct','invalid',null);command('doSettle');
    while(x.Q.pendingDeliberations(x.U.state).length){const d=x.Q.pendingDeliberations(x.U.state)[0];command('doDelib',d.id,d.options[0].id);}
    command('doAct','recruit',null);command('doPropose',a.PARAMS.policies[0].id);command('doDefer',a.PARAMS.policies[0].id);
    command('doPropose',a.PARAMS.policies[0].id);command('doEnact',a.PARAMS.policies[0].id);command('doSettle');command('doNext');command('doRestart');
    const route=['delib','act','propose','enact','defer','settle','next','restart','save','load','loadauto','goto'];
    for(const qx of route) {
      const xx=[],yy=[],method={delib:'doDelib',act:'doAct',propose:'doPropose',enact:'doEnact',defer:'doDefer',settle:'doSettle',next:'doNext',restart:'doRestart',save:'save',load:'loadManual',loadauto:'loadAuto'}[qx];
      if(method){x.U[method]=(...args)=>xx.push(args);y.U[method]=(...args)=>yy.push(args);}
      const event={target:{closest:()=>({dataset:{qx,d:'d',o:'o',a:'a',t:'t',p:'p',g:'state'}})}};
      x.d.get('#mBody').listeners.click[0](event);y.d.get('#mBody').listeners.click[0](event);eq(xx,yy,'delegated '+qx);if(method)ck(xx.length===1,'dispatch reached '+qx);else eq(x.d.calls,y.d.calls,'goto shell action');bump('delegatedRoutes');
    }
  }
}
try {run();} catch(e) {report.failures.push({message:e.message,stack:e.stack});}
fs.mkdirSync(path.join(TASK,'qa'),{recursive:true});
report.passed=report.checks-report.failures.length;
fs.writeFileSync(path.join(TASK,'qa',process.env.QX_MODULAR_CANDIDATE_DIR?'candidate-parity-report.json':'formal-parity-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
process.exitCode=report.failures.length?1:0;
