"""Current runtime stylesheet cascade over real view output; not a browser renderer."""
from pathlib import Path
import sys, re, json, math
sys.path.insert(0,r'C:\Users\Administrator\.cache\qx-ui-cascade-libs')
import tinycss2, cssselect2
from lxml import html
ROOT=Path(__file__).resolve().parents[2]
TASK=ROOT/'qunxiong-main-ui.design/preview/style-ref-improve-20261020'
MODE=sys.argv[1] if len(sys.argv)>1 else 'production'
OVERLAY=TASK/('backup' if MODE=='before' else 'candidate') if MODE!='production' else None
def read(p):
    rel=p.relative_to(ROOT); candidate=OVERLAY/rel if OVERLAY and p.name!="game-shell.html" else None
    return (candidate if candidate and candidate.is_file() else p).read_text(encoding='utf8')
PAGE=ROOT/'qunxiong-main-ui.design/pages/game-shell.html'
page=read(PAGE); data=json.loads((TASK/'phase-b/inventory.json').read_text(encoding='utf8'))
sources=[]; parsed=html.fromstring(page)
for link in parsed.xpath('//link[@rel="stylesheet"]'):
    src=(PAGE.parent/link.get('href')).resolve();sources.append((src,tinycss2.parse_stylesheet(read(src),skip_comments=True,skip_whitespace=True)))
issues=[];checks=0;skipped=set(); observations=[]; colorchecks=[]
# Preserve the entire original button feedback CSS, and reject additions.
ui=ROOT/"qunxiong-main-ui.design/assets/ui-unified.css"
old=(TASK/"backup/qunxiong-main-ui.design/assets/ui-unified.css").read_text(encoding="utf8")
current=read(ui)
assert current.startswith(old)
assert not any(p in current[len(old):] for p in (":hover",":active",":focus")), "User excluded button feedback changes"
def ck(name,ok,detail=None):
    global checks
    checks+=1
    if not ok:issues.append(dict(name=name,detail=detail))
def media(text,w,h,reduced=False):
    for op,axis,n in re.findall(r'(max|min)-(width|height)\s*:\s*(\d+)px',text):
        v=w if axis=='width' else h
        if (op=='max' and v>int(n)) or (op=='min' and v<int(n)):return False
    if 'prefers-reduced-motion' in text:return reduced
    if 'prefers-color-scheme: dark' in text:return False
    if 'pointer:coarse' in text or 'pointer: coarse' in text:return False
    return True
def add(matcher,rules,src,w,h,reduced=False):
    for rule in rules:
        if rule.type=='at-rule' and rule.content is not None and rule.lower_at_keyword in ('media','supports','layer'):
            if rule.lower_at_keyword!='media' or media(tinycss2.serialize(rule.prelude),w,h,reduced):add(matcher,tinycss2.parse_rule_list(rule.content,skip_comments=True,skip_whitespace=True),src,w,h,reduced)
        if rule.type!='qualified-rule':continue
        sel=tinycss2.serialize(rule.prelude)
        for pseudo in ('focus-visible','hover','active','focus'):
            sel=re.sub(':'+pseudo+r'(?![\w-])','[data-qa-'+pseudo+']',sel)
        try:sels=cssselect2.compile_selector_list(sel)
        except Exception:skipped.add(sel);continue
        ds=[(d.lower_name,tinycss2.serialize(d.value).strip(),d.important) for d in tinycss2.parse_declaration_list(rule.content,skip_comments=True,skip_whitespace=True) if d.type=='declaration']
        for s in sels:
            if s.pseudo_element is None:matcher.add_selector(s,(ds,str(src)))
def style(node,matcher,cache):
    if node in cache:return cache[node]
    parent=style(node.parent,matcher,cache) if node.parent is not None else {}
    result={k:v for k,v in parent.items() if k.startswith('--') or k in ('color','font-size','font-weight','font-family','-webkit-text-fill-color')}
    win={}
    def put(k,v,rank):
        if k not in win or rank>=win[k][0]:win[k]=(rank,v)
    for spec,order,_,(ds,src) in matcher.match(node):
        for j,(k,v,important) in enumerate(ds):put(k,v,(important,0,*spec,order,j))
    for j,d in enumerate(tinycss2.parse_declaration_list(node.etree_element.get('style',''),skip_comments=True,skip_whitespace=True)):
        if d.type=='declaration':put(d.lower_name,tinycss2.serialize(d.value).strip(),(d.important,1,0,0,0,0,j))
    result.update({k:v for k,(_,v) in win.items()})
    def sub(v,depth=0):
        if depth>20:return v
        for _ in range(20):
            after=re.sub(r'var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)',lambda m:sub(result.get(m[1],m[2] or ''),depth+1),v)
            if after==v:return v
            v=after
        return v
    result={k:sub(v) for k,v in result.items()}
    for k,v in list(result.items()):
        if v=='inherit':result[k]=parent.get(k,'')
        if v=='currentColor':result[k]=result.get('color','')
    cache[node]=result;return result
def contrast(fg,bg):
    def lum(s):
        c=[int(s[i:i+2],16)/255 for i in (1,3,5)];c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
        return sum(a*b for a,b in zip(c,(.2126,.7152,.0722)))
    a,b=lum(fg),lum(bg);return (max(a,b)+.05)/(min(a,b)+.05)
states=[('normal',{}),('disabled',{'disabled':1})] # User excluded button feedback changes.
views={**data['panels']}
semantic=cssselect2.compile_selector_list('.qx-chip,.qx-policy-state,.qx-voice .stance,.qx-line .amt,.qx-res4 .dl,.qx-risk')
for w,h in [(1920,1080),(1440,900),(1280,720),(1024,600),(900,480),(820,360),(600,400),(1280,320),(560,320)]:
    matcher=cssselect2.Matcher()
    for src,rules in sources:add(matcher,rules,src,w,h)
    for name,markup in views.items():
        doc=html.fromstring(page);doc.get_element_by_id('modal').set('class','on')
        host=doc.body if name=='mobileDock' else doc.get_element_by_id('navItems' if name=='navbar' else 'mBody')
        for child in list(host):host.remove(child)
        host.text=None
        for child in html.fragments_fromstring(markup):
            if not isinstance(child,str):host.append(child)
        surface_nodes=set(host.iter())
        wrapped=cssselect2.ElementWrapper.from_html_root(doc);allnodes=list(wrapped.iter_subtree()); controls=[x for x in allnodes if x.etree_element.tag=='button']
        initial={x:'disabled' in x.etree_element.attrib for x in controls}
        cache={}
        for x in allnodes:
            s=style(x,matcher,cache)
            if (any(sel.test(x) for sel in semantic) or (name=='legend' and x.etree_element in surface_nodes)) and re.fullmatch(r'#[0-9a-fA-F]{6}',s.get('color','')):
                ratios=[contrast(s['color'],bg) for bg in ['#f3e8d6','#ece0cb','#f2e8d6','#f8f1e3','#eae0c8']]
                ck(f'{w}x{h}/{name}/semantic text contrast',min(ratios)>=4.5,dict(text=''.join(x.etree_element.itertext())[:40],color=s['color'],minimum=min(ratios)))
                colorchecks.append(min(ratios))
        stable_cache=dict(cache)
        for button in controls:
            e=button.etree_element;label=''.join(e.itertext())[:40];court='qx-opt' in e.get('class','').split();title=next((x for x in button.iter_subtree() if x.etree_element.tag=='b'),None) if court else None
            history={}
            for state,flags in states:
                for attr in ('hover','active','focus-visible'):e.attrib.pop('data-qa-'+attr,None)
                for attr in flags:
                    if attr!='disabled':e.set('data-qa-'+attr,'1')
                if initial[button] or flags.get('disabled'):e.set('disabled','')
                else:e.attrib.pop('disabled',None)
                descendants=set(button.iter_subtree());cache={k:v for k,v in stable_cache.items() if k not in descendants};s=style(button,matcher,cache);visible=style(title,matcher,cache) if court else s
                ck(f'{w}/{name}/{label}/{state}/shared visible frame',court and title is not None and 'ui-unified-frame.svg' in visible.get('border-image','') or not court and 'ui-unified-frame.svg' in s.get('border-image',''))
                ck(f'{w}/{name}/{label}/{state}/label readable',visible.get('color') not in ('transparent','') and visible.get('font-size') not in ('0','0px') and visible.get('opacity','1')!='0')
                if flags.get('disabled') or initial[button]:ck(f'{w}/{name}/{label}/{state}/disabled priority',s.get('opacity')=='.48' and s.get('cursor')=='not-allowed')
                history[state]=dict(color=visible.get('color'),shadow=visible.get('box-shadow'),outline=visible.get('outline'),rowfilter=s.get('filter'),opacity=s.get('opacity'))
            if court and name=='allCourtChoices':observations.append(dict(viewport=[w,h],label=label,states=history))
        # Reachability contract on desktop short windows: footer outside scrolling content, no shrinking.
        if h<=640:
            geometry_cache={}
            for x in allnodes:
                e=x.etree_element;s=style(x,matcher,geometry_cache)
                if e.get('id')=='mBody':ck(f'{w}x{h}/body scrolls',s.get('min-height')=='0' and s.get('overflow-y')=='auto' and s.get('flex')=='1 1 auto',s)
                if 'modal-foot' in e.get('class','').split():ck(f'{w}x{h}/footer reachable',s.get('flex-shrink')=='0' and s.get('flex-wrap')=='wrap',s)
                if 'modal-card' in e.get('class','').split():ck(f'{w}x{h}/card bounded by viewport',s.get('max-height')=='calc(100dvh - 16px)' and s.get('overflow')=='hidden',s)
        # All declared sea consumers read the same inherited value.
        for x in allnodes:
            if x.etree_element.get('id')=='map':ck('Ocean/matte token is approved warm yellow',style(x,matcher,{}).get('--map-sea-fill')=='#f6e5c7',style(x,matcher,{}).get('--map-sea-fill'))
    # Resources: check all real resource elements in normal/warning/danger/both states.
    doc=html.fromstring(page);wrapped=cssselect2.ElementWrapper.from_html_root(doc)
    resources=[x for x in wrapped.iter_subtree() if 'res-item' in x.etree_element.get('class','').split()]
    for item in resources:
        original=item.etree_element.get('class','')
        for flag,expected in [('', '#211a12'),('is-warn','#7a5410'),('is-danger','#7e2315'),('is-warn is-danger','#7e2315')]:
            item.etree_element.set('class',original+' '+flag)
            # cssselect2 caches class names: create fresh wrappers for each actual class change.
            ws=cssselect2.ElementWrapper.from_html_root(doc)
            target=next(x for x in ws.iter_subtree() if x.etree_element is item.etree_element)
            for x in target.iter_subtree():
                if x.etree_element.tag=='b':
                    color=style(x,matcher,{}).get('color');ck(f'{w}/resource/{flag or "normal"}/status survives unified layer',color==expected,color)
                    if color and re.fullmatch(r'#[0-9a-fA-F]{6}',color):ck('Resource status contrast',contrast(color,'#f3e8d6')>=4.5,contrast(color,'#f3e8d6'))
        item.etree_element.set('class',original)
result=dict(mode=MODE,passed=checks-len(issues),failed=len(issues),checks=checks,issues=issues,sourceCSS=len(sources),courtLabels=len(data['labels']),viewports=9,panels=len(views),courtStates=observations,minimumSemanticTextContrast=min(colorchecks) if colorchecks else None,skippedSelectors=sorted(skipped),browserVerified=False,limitations=['No pixels or physical overflow geometry measured; user performs real-page acceptance.','Text/tailwindcss compilation and pseudo-element paint are not simulated.','Contrast covers flat declared V6 paper swatches, not image pixel sampling.'])
(TASK/f'phase-b/cascade-{MODE}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in result.items() if k not in ('courtStates','issues','skippedSelectors')},ensure_ascii=False));print(json.dumps(issues[:5],ensure_ascii=False))
sys.exit(bool(issues))
