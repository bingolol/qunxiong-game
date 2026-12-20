"""Full target/protected-file/actual runtime-reference scan, with read-only restore probes."""
from pathlib import Path
from html.parser import HTMLParser
import json,hashlib,subprocess,re
ROOT=Path(__file__).resolve().parents[2]
TASK=ROOT/'qunxiong-main-ui.design/preview/style-ref-improve-20261020'
m=json.loads((TASK/'backup/MANIFEST.json').read_text(encoding='utf8'))
sha=lambda b:hashlib.sha256(b).hexdigest()
before=json.loads((TASK/'phase-b/protected-before.json').read_text(encoding='utf8'))
current={p:sha((ROOT/p).read_bytes()) for p in before}
managed={e['path'] for e in m['entries']}
assert len(managed)==6
for e in m['entries']:
    assert current[e['path']]==e['candidate_sha256'],e['path']
    assert sha((TASK/'backup'/e['path']).read_bytes())==e['sha256']
changes=[p for p,h in before.items() if current[p]!=h]
assert not any(p.startswith('日月将沉-ref/') for p in changes)
assert not any(Path(p).suffix.lower() in ('.png','.svg','.jpg','.webp','.woff','.woff2','.ttf','.otf') for p in changes)
rel='qunxiong-main-ui.design/assets/ui-unified.css'
old=(TASK/'backup'/rel).read_bytes();new=(ROOT/rel).read_bytes()
assert new.startswith(old)
assert not any(x in new[len(old):] for x in (b':hover',b':active',b':focus',b'animation:'))
for label,cwd in [('workspace',ROOT),('backup',TASK/'backup')]:
    run=subprocess.run(['powershell','-NoProfile','-File',str(TASK/'backup/RESTORE.ps1')],cwd=cwd,capture_output=True,text=True,encoding='utf8')
    (TASK/f'phase-b/restore-dryrun-after-{label}.log').write_text(run.stdout+run.stderr,encoding='utf8')
    assert run.returncode==0,run.stderr
    assert run.stdout.count('WOULD-RESTORE')==6
    assert all(sha((ROOT/e['path']).read_bytes())==current[e['path']] for e in m['entries'])
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,t,a):
        d=dict(a)
        if t=='script' and d.get('src'):self.links.append(d['src'])
        if t=='link' and d.get('rel')=='stylesheet':self.links.append(d['href'])
page=ROOT/'qunxiong-main-ui.design/pages/game-shell.html';parser=Links();parser.feed(page.read_text(encoding='utf8'))
links=[];syntax=[];image_refs=0
for href in parser.links:
    if href.startswith(('http:','https:')):continue
    p=(page.parent/href).resolve();assert p.is_file(),p;links.append(p.relative_to(ROOT).as_posix())
    if p.suffix=='.js':
        run=subprocess.run(['node','--check',str(p)],capture_output=True,text=True);assert run.returncode==0,run.stderr;syntax.append(p.name)
    if p.suffix=='.css':
        text=re.sub(r'/\*.*?\*/','',p.read_text(encoding='utf8'),flags=re.S)
        for url in re.findall(r'url\(\s*[\"\']?([^\"\')]+)[\"\']?\s*\)',text):
            if not url.startswith(('data:','#','http:','https:')):assert (p.parent/url).resolve().is_file(),(p,url);image_refs+=1
result=dict(managed_files=sorted(managed),managed_count=len(managed),all_719_sampled_files=len(before),reference_files_unchanged=sum(p.startswith('日月将沉-ref/') for p in before),external_changes=[p for p in changes if p not in managed],managed_sha256={p:current[p] for p in sorted(managed)},button_feedback_original_css_bytes_unchanged=True,images_fonts_reference_unchanged=True,restore_default_two_cwds=True,restore_apply_executed=False,actual_local_links_scripts=len(links),local_js_syntax_checked=len(syntax),local_css_image_references=image_refs,loaded_references=links,manual_browser_acceptance='User responsible, per explicit instruction')
(TASK/'phase-b/final-scan.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in result.items() if k not in ('managed_files','managed_sha256','loaded_references')},ensure_ascii=False))
