/* Integration checks for actual tool handlers, including DOM node identity.
   No browser pixels, native input, or layout is claimed by this DOM model. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const ROOT=path.resolve(__dirname,'..'),override=process.env.QX_STYLE_ROOT;
function source(file){const rel='qunxiong-main-ui.design/assets/ui-visual-20261005/scripts/shell/'+file;const p=override&&path.join(override,rel);return fs.readFileSync(p&&fs.existsSync(p)?p:path.join(ROOT,rel),'utf8');}
let checks=0;
const check=(name,fn)=>{try{fn();checks++;}catch(e){e.message=name+': '+e.message;throw e;}};
class Text {
  constructor(value){this.nodeType=3;this.nodeValue=value;}
  get textContent(){return this.nodeValue;}
  set textContent(v){this.nodeValue=String(v);}
}
class Element {
  constructor(tag='span',attrs={}){this.nodeType=1;this.tagName=tag;this.attrs=attrs;this.childNodes=[];this.listeners={};this.classes=new Set((attrs.class||'').split(/\s+/).filter(Boolean));this.classList={contains:x=>this.classes.has(x),toggle:x=>{if(this.classes.has(x)){this.classes.delete(x);return false;}this.classes.add(x);return true;},add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  appendChild(n){this.childNodes.push(n);return n;}
  insertBefore(n,ref){if(ref===null)this.childNodes.push(n);else{const i=this.childNodes.indexOf(ref);assert(i>=0);this.childNodes.splice(i,0,n);}return n;}
  get firstChild(){return this.childNodes[0]||null;}
  get textContent(){return this.childNodes.map(x=>x.textContent).join('');}
  set textContent(v){this.childNodes=[new Text(String(v))];}
  setAttribute(k,v){this.attrs[k]=v;}
  getAttribute(k){return this.attrs[k]||null;}
  addEventListener(k,fn){(this.listeners[k]||=[]).push(fn);}
  matches(selector){return selector.split(',').some(s=>{s=s.trim();if(s.startsWith('.'))return this.classes.has(s.slice(1));const a=s.match(/^\[([^=\]]+)(?:=['"]?([^'"\]]+)['"]?)?\]$/);if(a)return Object.hasOwn(this.attrs,a[1])&&(a[2]===undefined||this.attrs[a[1]]===a[2]);return s===this.tagName;});}
  querySelector(s){for(const n of this.childNodes)if(n.nodeType===1){if(n.matches(s))return n;const sub=n.querySelector(s);if(sub)return sub;}return null;}
  click(){for(const fn of this.listeners.click||[])fn.call(this,{});}
}
const text=(el,value)=>el.appendChild(new Text(value));
function nodes(el){return el.childNodes.filter(x=>x.nodeType===1).flatMap(x=>[x,...nodes(x)]);}
const variants=['plain','wrapper','nested-label','icon-and-badge-only','explicit-label'];
for(const variant of variants){
  const map=new Map(),preserved=new Map();
  for(const id of ['btn-save','btn-load','btn-orient','btn-audio','btn-help','btn-msgs','btn-theme','modal','mTitle','mSub','mBody'])map.set('#'+id,new Element('button',{id}));
  for(const id of ['btn-orient','btn-audio','btn-theme']){
    const button=map.get('#'+id);let host=button;
    if(variant==='wrapper'||variant==='nested-label')host=button.appendChild(new Element('span',{class:'plaque-face'}));
    const icon=host.appendChild(new Element('span',{class:'ico'}));text(icon,'◆');
    if(variant==='nested-label')host=host.appendChild(new Element('span',{class:'label'}));
    if(variant==='explicit-label')host=host.appendChild(new Element('span',{'data-qx-tool-label':''}));
    if(variant!=='icon-and-badge-only')text(host,'旧文案');
    const badge=button.appendChild(new Element('span',{class:'bdg'}));text(badge,'4');
    badge.addEventListener('click',()=>{});
    preserved.set(id,{elements:nodes(button),badge,icon,badgeListener:badge.listeners.click[0]});
  }
  const storage=new Map();let saves=0,loads=0;
  const c={console,URLSearchParams,location:{search:''},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{documentElement:new Element("html"),body:new Element("body"),querySelector:s=>map.get(s),querySelectorAll:()=>[],createTextNode:s=>new Text(s)},$:s=>map.get(s),toast(){},closePanel(){},collapseLeft(){},requestAnimationFrame:fn=>fn(),QXUI:{save:()=>saves++,loadManual:()=>loads++},addEventListener(){}};
  c.window=c;vm.createContext(c);
  vm.runInContext(source('12-nav-tools-resource-fx.js'),c);
  vm.runInContext(source('13-theme.js'),c);
  for(let turn=0;turn<6;turn++)for(const id of ['btn-orient','btn-audio','btn-theme']){
    const button=map.get('#'+id);button.click();const saved=preserved.get(id);
    check(`${variant}/${id}/${turn} preserves descendants and their handlers`,()=>{
      for(const n of saved.elements)assert(nodes(button).includes(n));
      assert.equal(saved.badge.textContent,'4');assert.equal(saved.icon.textContent,'◆');assert.equal(saved.badge.listeners.click[0],saved.badgeListener);
    });
    const expected=id==='btn-orient'?(button.classList.contains('on')?'屏·横':'屏·竖'):id==='btn-audio'?(button.classList.contains('on')?'乐·开':'乐·关'):['玄墨','鎏金','石青','赭朱','素宣'][turn%5];
    check(`${variant}/${id}/${turn} updates actual label`,()=>assert(button.textContent.includes(expected),button.textContent));
  }
  map.get('#btn-save').click();map.get('#btn-load').click();
  check(`${variant} retains save/load handlers`,()=>{assert.equal(saves,1);assert.equal(loads,1);});
}
console.log(JSON.stringify({passed:checks,failed:0,variants,handlerPaths:['theme','orient','audio','save','load'],browserVerified:false}));
