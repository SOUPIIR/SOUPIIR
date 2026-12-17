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
    if p['n'] in (0,3,5,6):
        assert (dest/'v5/projection'/(str(p['n'])+'.mp4')).is_file()
    for section in p['sections']:
        for media in section['items']:
            clip=media.get('mp4')
            if clip and not (dest/'v5/reels'/Path(clip).name).is_file():
                print('::warning::Using full source as fallback for',clip)
for p in works:
    if p['n']<1000:assert (dest/'peeks'/(str(p['n'])+'.mp4')).is_file()
release='const WORK='+json.dumps(works,ensure_ascii=False,separators=(',',':'))+';\n'+rest
(dest/'work.js').write_text(release)

# Messaging clients fetch HTML without running JavaScript. Publish a real
# document for every copyable URL, keeping the in-app player and transitions.
origin='https://soupiir.com'
template=(src/'index.html').read_text()
cards={}
def description(text):
    text=' '.join((text or '').split())
    if len(text)<=180:return text
    short=text[:178].rsplit(' ',1)[0].rstrip(' ,—-')
    sentences=re.split(r'(?<=[.!?]) ',text)
    first=sentences[0]
    return first if 64<=len(first)<=178 else short+'…'
def record(path,title,desc,p=None):
    slug=p['url'] if p else 'soupiir'
    image='/share/'+slug+'.jpg'
    if not (dest/image.lstrip('/')).is_file():
        # A new Showcase item can appear before its local artwork is exported.
        image=p['cover'] if p else '/share/soupiir.jpg'
        if not image.startswith(('https://','/')):image='/'+image
    alt=p['title']+' — SOUPIIR' if p else 'The SOUPIIR signature on a close-up of jewelled braces'
    cards[path]=[title,description(desc),image,alt]
record('/','SOUPIIR — Films & Images','Independent creative studio in France. Films, music videos, campaigns and photography.')
record('/studio/','Studio — SOUPIIR','About SOUPIIR, our sketchbook and how to get in touch.')
cards['/showreel/']=['One More — SOUPIIR','Studio showreel · 2 min 12 s · English with French subtitles.','/showreel/one-more.jpg','One More — SOUPIIR']
record('/work/','Project index — SOUPIIR','The complete SOUPIIR project index. Films, campaigns, music videos and photography.')
for cat,label,desc in [('ads','Ads','Campaign films and advertising by SOUPIIR.'),
                       ('short','Shorts','Short films and visual experiments by SOUPIIR.'),
                       ('music','Music','Music videos and collaborations with artists by SOUPIIR.')]:
    record('/'+('shorts' if cat=='short' else cat)+'/',label+' — SOUPIIR',desc,next((x for x in works if x['cat']==cat),None))
for p in works:
    record('/work/'+p['url']+'/',p['title']+' — SOUPIIR',p['desc'] or p['title']+' — SOUPIIR',p)

def head(path):
    title,desc,image,alt=cards[path]
    canonical=origin+path
    url=origin+image if image.startswith('/') else image
    quote=lambda s:html.escape(s,quote=True)
    lines=['<title>'+quote(title)+'</title>','<link rel="canonical" href="'+quote(canonical)+'">',
           '<link rel="image_src" href="'+quote(url)+'">']
    props={'description':desc,'og:site_name':'SOUPIIR','og:type':'website','og:locale':'en_US',
           'og:title':title,'og:description':desc,'og:url':canonical,'og:image':url,
           'og:image:secure_url':url,'og:image:alt':alt}
    if image.startswith('/share/'):
        props.update({'og:image:width':'1200','og:image:height':'630','og:image:type':'image/jpeg'})
    props.update({'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,
                  'twitter:image':url,'twitter:image:alt':alt,'twitter:url':canonical})
    for key,value in props.items():
        attr='property' if key.startswith('og:') else 'name'
        lines.append('<meta '+attr+'="'+key+'" content="'+quote(value)+'">')
    return '\n'.join(lines)
# Keep browser metadata in sync after navigation without refetching media.
bundle=dest/'film.js'
script=bundle.read_text().replace('/* SHARE_ROUTES */','const SHARE_ROUTES='+json.dumps(cards,ensure_ascii=True,separators=(',',':'))+';',1)
bundle.write_text(script)
import hashlib
def versioned(page):
    for asset in ('film.js','work.js','audience.js','player.js','projection.js','motion.js','gestures.js','signature.js','film.css','motion.css','cinema.css'):
        h=hashlib.sha256((dest/asset).read_bytes()).hexdigest()[:12]
        page=page.replace('/'+asset+'?v=share','/'+asset+'?v='+h)
    return page
template=versioned(template)
assert template.count('<!-- SHARE_HEAD -->')==1
(dest/'404.html').write_text(versioned((src/'404.html').read_text()))
def page_at(path):
    return template.replace('<!-- SHARE_HEAD -->',head(path))
for path in cards:
    f=dest/path.strip('/')/'index.html'
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_text(page_at(path))

# Old pages keep their public links and metadata. Translate only in the browser,
# preserving any specific cut or carousel that the original URL addressed.
def landing(path,params,p=None):
    if not re.fullmatch(r'/[A-Za-z0-9_./%\-]+/',path) or '..' in path:return
    f=(dest/path.strip('/')/'index.html').resolve()
    assert dest in f.parents
    if not f.is_file():return
    if p:target='/work/'+p['url']+'/'
    elif 'studio' in params:target='/studio/'
    else:target='/'+('shorts' if params.get('category')=='short' else params['category'])+'/'
    if target==path:return
    query=urlencode({k:v for k,v in params.items() if k in ('section','clip')})
    route=target+('?' + query if query else '')
    js='<script>history.replaceState(null,"",'+json.dumps(route)+'+location.hash)</script>'
    f.write_text(page_at(target).replace('</head>',js+'\n</head>',1))

# Add the stable portfolio URLs without indexing clients or technical routes.
sitemap=dest/'sitemap.xml'
if sitemap.exists():
    xml=sitemap.read_text()
    urls=''.join('<url><loc>'+origin+path+'</loc></url>\n' for path in cards if '<loc>'+origin+path+'</loc>' not in xml)
    sitemap.write_text(xml.replace('</urlset>',urls+'</urlset>'))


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

