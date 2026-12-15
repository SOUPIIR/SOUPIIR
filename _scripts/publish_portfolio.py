"""Assemble the public site from the curated edit and the current Vimeo feed.
Invoked by Jekyll after writing its pages. No network or API key needed.
"""
from pathlib import Path
import html, json, os, re, shutil, sys, zipfile
from urllib.parse import urlencode

base, dest = (Path(s).resolve() for s in sys.argv[1:])
src = base / '_portfolio'
assert base != dest and (dest/'index.html').is_file()
feed = json.load(sys.stdin)
catalog = {str(v['id']):v for v in feed['videos']}
old_home = (dest/'index.html').read_text()
order = list(dict.fromkeys(re.findall(r'<div\s+class="grid-item-mosaic[^"]*"[^>]*data-id="([^"]+)"',old_home)))
assert len(order)>1, 'No Showcase grid, preserving the previous release'
data,rest=(src/'work.js').read_text().split('\n',1)
curated=json.loads(data.partition('=')[2].strip().rstrip(';'))
loops={p['loop']:p for p in curated}
by_group = {}
for p in curated:
    for group in catalog.get(p['loop'],{}).get('tags_slugs',[]):
        by_group[group]=p
by_group.update({p['url']:p for p in curated})
works=[]
def make_film(v):
    assert re.fullmatch(r'[0-9]+',str(v['id']))
    assert re.fullmatch(r'[a-zA-Z0-9]*',v.get('hash') or '')
    thumb=str(v['thumbnail_large'])
    assert re.fullmatch(r'https://i\.vimeocdn\.com/[A-Za-z0-9/_.=?&%-]+',thumb)
    return dict(id=str(v['id']),h=v.get('hash') or '',title=v['title'],src=thumb,r=16/9,s=0)
for i,mid in enumerate(order):
    v=catalog.get(mid,{})
    tags=v.get('tags_slugs') or []
    p=loops.get(mid) or next((by_group[t] for t in tags if t in by_group),None)
    cat=next((x for x in v.get('tags_category',[]) if x in ('ads','music','short','shorts')),None)
    if cat=='shorts':cat='short'
    if not p:
        if not cat:
            print('::warning::Missing categorie tag for',mid)
            continue
        film=make_film(v)
        cuts=[make_film(t) for t in catalog.values() if tags and tags[0] in t['tags_slugs'] and str(t['id'])!=mid]
        p=dict(n=1000+i,loop=mid,url='vimeo-'+mid,title=v['title'],desc=v.get('description') or '',credit=[],
               cat=cat,cover=film['src'],main=film,sections=([dict(name='Films',items=cuts)] if cuts else []))
    if cat:p['cat']=cat
    if p not in works:works.append(p)
assert len(works)>=1 and len({p['url'] for p in works})==len(works)
assert all(re.fullmatch('[a-z0-9-]+',p['url']) for p in works)
print('SOUPIIR Showcase:',len(works),'projects')

# Expand binaries only into the output. Never expose the archives themselves.
written=set()
for pack in sorted((src/'packs').glob('*.zip')):
    with zipfile.ZipFile(pack) as z:
        for member in z.infolist():
            f=(dest/member.filename).resolve()
            if dest not in f.parents or f in written or f.suffix not in {'.webp','.avif','.ogg','.mp3','.m4a','.woff2','.ttf','.mp4','.jpg','.png','.jpeg'}:
                raise ValueError(member.filename)
            written.add(f)
            f.parent.mkdir(parents=True,exist_ok=True)
            with z.open(member) as io,f.open('wb') as out:shutil.copyfileobj(io,out)
for f in src.iterdir():
    if f.is_file() and f.suffix in ('.css','.js','.txt','.html'):
        shutil.copy2(f,dest/f.name)
shutil.copytree(src/'motion',dest/'motion',dirs_exist_ok=True)
assert len(written)>=1100
def check_files(obj):
    if isinstance(obj,dict):
        for k,v in obj.items():
            if k in ('cover','src','mp4','music') and isinstance(v,str) and not v.startswith('https:'):
                assert (dest/v).is_file(),v
            check_files(v)
    if isinstance(obj,list):
        for v in obj:check_files(v)
check_files(works)
for p in works:
    if p['n']<1000:assert (dest/'peeks'/(str(p['n'])+'.mp4')).is_file()
release='const WORK='+json.dumps(works,ensure_ascii=False,separators=(',',':'))+';\n'+rest
(dest/'work.js').write_text(release)

# Preserve useful old links, including individual films within a series.
root=(dest/'index.html').read_text()
def landing(path,params,p=None):
    if not re.fullmatch(r'/[A-Za-z0-9_./%\-]+/',path) or '..' in path:return
    f=(dest/path.strip('/')/'index.html').resolve()
    assert dest in f.parents
    if not f.is_file():return
    route='/?'+urlencode(params)
    page=root.replace('<head>', '<head>\n<script>history.replaceState(null,"",'+json.dumps(route)+'+location.hash)</script>',1)
    if p:
        page=page.replace('SOUPIIR — Films & Images',html.escape(p['title'])+' — SOUPIIR')
        cover=p['cover']
        if not cover.startswith('https://'):cover='https://soupiir.com/'+cover
        page=page.replace('https://soupiir.com/grid/0.webp',html.escape(cover))
        if p['desc']:
            page=re.sub(r'<meta name="description" content="[^"]*">',lambda _: '<meta name="description" content="'+html.escape(p['desc'][:240])+'">',page)
    f.write_text(page)
for slug in ('ads','short','shorts','music'):
    landing('/'+slug+'/',dict(category='short' if slug=='shorts' else slug))
for slug in ('about','contact'):
    landing('/'+slug+'/',{'studio':''})
qoqa=next((p for p in works if p['url']=='qoqa'),None)
if qoqa:
    landing('/qoqa/',dict(film='qoqa'),qoqa)
    landing('/qoqa/campaign-films/',dict(film='qoqa',section=0),qoqa)
    landing('/qoqa/shorts/',dict(film='qoqa',section=1),qoqa)
for tag in {t for v in catalog.values() for t in v.get('tags_slugs',[])}:
    p=by_group.get(tag)
    if p and p in works:landing('/'+tag+'/',dict(film=p['url']),p)
films={}
for p in works:
    for s in p['sections']:
        for m in s['items']:
            if m.get('id'):films.setdefault(m['id'],(p,dict(film=p['url'],clip=m['id'])))
for p in works:
    films[p['loop']]=(p,dict(film=p['url']))
for path,mid in feed['routes']:
    if mid in films:
        p,params=films[mid]
        landing(path,params,p)
# Preserve old previews still used on standalone and client pages.
needed={'1072810989'}|{p['loop'] for p in works if p['n']>=1000}
for f in dest.rglob('*.html'):
    txt=f.read_text(errors='replace')
    needed.update(re.findall(r'(?:data-id="|videos/optimized/)([\w-]+)',txt))
for f in (dest/'assets/videos/optimized').glob('*.mp4'):
    if f.stem in catalog and f.stem not in needed:f.unlink()
size=sum(f.stat().st_size for f in dest.rglob('*') if f.is_file())
print('SOUPIIR public byte size',size,'media',len(written)+1)
if size>950000000:raise SystemExit('Pages size budget exceeded')

