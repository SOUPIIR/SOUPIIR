"""Assemble the public site from the curated edit and the current Vimeo feed.
Invoked by Jekyll after writing its pages. No network or API key needed.
"""
from pathlib import Path
import html, json, os, re, shutil, subprocess, sys, zipfile
from urllib.parse import urlencode

base, dest = (Path(s).resolve() for s in sys.argv[1:])
src = base / '_portfolio'
assert base != dest and (dest/'index.html').is_file()
feed = json.load(sys.stdin)
# A private Vimeo setting alone does not remove local previews or stale Jekyll routes.
held_id='1206078561'
catalog = {str(v['id']):v for v in feed['videos'] if str(v['id'])!=held_id}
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
    if mid==held_id:continue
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
record('/','SOUPIIR — Creative & Production Studio','SOUPIIR is a French creative and production studio. Commercials, music videos and short films, including work for DJ Snake, Don Toliver, Bekar and QoQa.')
record('/studio/','Studio — SOUPIIR','SOUPIIR is a French creative studio somewhere between a lab, a mirage, and a film set. It blends the real and the unreal, poetry and code, chaos and precision.')
cards['/showreel/']=['ONE MORE — SOUPIIR','Studio showreel · Coming soon.','/showreel/one-more.jpg','ONE MORE — SOUPIIR']
record('/sketchbook/','Sketchbook — SOUPIIR','Visual studies and experiments from the SOUPIIR studio.')
record('/work/','Film and project index — SOUPIIR','Explore the films, music videos, campaigns and photography of SOUPIIR, a French creative and production studio.')
for cat,label,desc in [('ads','Commercials','Campaign films and photography by SOUPIIR, including the character work for QoQa and the seasonal collections of L’Île Bleue.'),
                       ('short','Short films','Short films and visual experiments by SOUPIIR, including the six episodes of Idle Kings and the choreography of Bleu Mort.'),
                       ('music','Music videos','Music videos and visuals by SOUPIIR, including Something Wrong for DJ Snake and Don Toliver and Alba for Bekar.')]:
    record('/'+('shorts' if cat=='short' else cat)+'/',label+' — SOUPIIR',desc,next((x for x in works if x['cat']==cat),None))
# Captions in the gallery stay intact. Identify the actual film and the
# studio's role in the short descriptions used for search and sharing.
film_descriptions={
    '1115807096':'Something Wrong, a music video for DJ Snake and Don Toliver. SOUPIIR turns a warehouse into a medieval battlefield.',
    '1205415698':'Idle Kings is a series of six short films by SOUPIIR. A parked car, a man waiting and a kingdom that spans a few streets. Watch the complete series.',
    '1184535771':'Bleu Mort, a short dance film by SOUPIIR. The tide recedes, leaving a group of dancers on the shore.',
    '1219541741':'For L’Île Bleue’s summer collection, SOUPIIR blends live action and generated imagery in a series of fashion films set in the garden and by the pool.',
    '1140364649':'Le Jardin, a fashion film by SOUPIIR for L’Île Bleue. Watch the film, La Gloriette and the accompanying collection of images.',
    '1141474299':'The autumn collection from L’Île Bleue. Short fashion films by SOUPIIR, set among the dunes in the changing light.',
    '1146256025':'Léo’s Gift, a Christmas short film by SOUPIIR. In a city where every delivery arrives on time, a child is waiting for something no machine can bring.',
    '1057626764':'Le Cran, a music video directed by SOUPIIR for Cambrure. A layer of gold splinters as the figures move.',
    '1095161817':'L’Orchestre opens this collection of twelve visual pieces for Bekar’s album Alba, created by SOUPIIR with MINO for Panenka Music.'
}
# These describe the work on each page. Vimeo categories stay untouched.
formats={
    'qoqa':'Campaign films','idle-kings':'Six short films',
    'dj-snake-don-toliver-something-wrong':'Music video','bleu-mort':'Dance film',
    'lile-bleue-ete':'Fashion film','lile-bleue-le-jardin':'Fashion film','lile-bleue-automne':'Fashion film',
    'drake-lost-tapes':'Deep Pockets at Le Grand Rex','bekar-alba':'Album visuals',
    'say-it-with-your-chest-not-like-this':'Personal film','mugler':'Concept film',
    'leos-gift':'Christmas short film','a-ghost-tribute':'Sigh of Love',
    'balencaiga':'Fashion film and photography','contours-of-silence':'Photography series',
    'cambrure-le-cran':'Music video','cambrure-eaux-pales':'Music video',
    'la-ruse-skinny-bitch':'Music video','everything-liquid-no-signal':'Music video',
    'kilem-baskets-de-coureur':'Music video','alain-feat-gengar-pixel':'Music video',
    'we-fuck-then-fade':'Short film','enfants-des-lendemains':'Short film',
    'beauty-interrupted':'Moving beauty editorials','sushi-iro':'Six short films',
    'eau-de-toilette':'Perfume concept film','supermarket':'Supermarket'
}
film_descriptions.update({
    '1085327947':'Mugler, a concept film by SOUPIIR. A flash of orange hair against a cloud of black smoke.',
    '1085410388':'Drake — Deep Pockets. Visuals by SOUPIIR for the fifth anniversary of Dark Lane Demo Tapes at Le Grand Rex, Paris, presented by MINO and Views.',
    '1072766882':'Amy — Sigh of Love opens A Ghost Tribute, a monochrome series by SOUPIIR exploring music and memory through generative imagery.',
    '1049418804':'Sushi.iro by SOUPIIR. Watch the trailer and six miniature adventures, including a shrimp on the high seas and a grain of rice with an epic of its own.'
})
for p in works:
    main_id=(p.get('main') or {}).get('id')
    desc=film_descriptions.get(main_id) or p['desc'] or p['title']+' — SOUPIIR'
    kind=formats.get(p['url'],'Short film' if p['cat']=='short' else '')
    title=p['title']+(' · '+kind if kind else '')+' — SOUPIIR'
    record('/work/'+p['url']+'/',title,desc,p)

# Use the same public data and templates before and after JS navigation.
studio_line=next(line for line in rest.splitlines() if line.startswith('const STUDIO='))
studio=json.loads(studio_line.partition('=')[2].strip().rstrip(';'))
book_line=next(line for line in rest.splitlines() if line.startswith('const BOOK='))
book=json.loads(book_line.partition('=')[2].strip().rstrip(';'))
check_files(book)
search_source=(base/'_scripts/portfolio_search.cjs').read_text()
render_result=json.loads(subprocess.run(
    ['node',str(base/'_scripts/render_search.cjs')],
    input=json.dumps(dict(works=works,studio=studio,cards=cards,book=book)),text=True,
    check=True,stdout=subprocess.PIPE).stdout)
check_files([{'src':path} for path in render_result['stills']])
rendered=render_result['pages']
assert set(rendered)==set(cards)
assert template.count('<!-- PORTFOLIO_TEXT -->')==1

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
    graph=json.dumps(rendered[path]['schema'],ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    lines.append('<script type="application/ld+json" id="portfolio-schema" data-page="'+quote(path)+'">'+graph+'</script>')
    return '\n'.join(lines)
# Keep browser metadata in sync after navigation without refetching media.
bundle=dest/'film.js'
script=bundle.read_text().replace('/* SHARE_ROUTES */',search_source+'\nconst SHARE_ROUTES='+json.dumps(cards,ensure_ascii=True,separators=(',',':'))+';',1)
bundle.write_text(script)
subprocess.run(['node','--check',str(bundle)],check=True)
import hashlib
def versioned(page):
    page=page.replace('<!-- SOCIAL_ICONS -->',render_result['social'])
    for asset in ('film.js','work.js','seek.js','audience.js','player.js','projection.js','motion.js','gestures.js','signature.js','film.css','motion.css','cinema.css'):
        h=hashlib.sha256((dest/asset).read_bytes()).hexdigest()[:12]
        page=page.replace('/'+asset+'?v=share','/'+asset+'?v='+h)
    return page
template=versioned(template)
assert template.count('<!-- SHARE_HEAD -->')==1
(dest/'404.html').write_text(versioned((src/'404.html').read_text()))
def page_at(path):
    html_page=template.replace('<!-- SHARE_HEAD -->',head(path)).replace('<!-- PORTFOLIO_TEXT -->',rendered[path]['body'])
    return html_page
for path in cards:
    f=dest/path.strip('/')/'index.html'
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_text(page_at(path))

# Preserve old Studio links, query parameters and fragments. GitHub Pages
# serves static files, so also supply an immediate no-script redirect.
legacy_studio = dest/'fr/studio/index.html'
legacy_studio.parent.mkdir(parents=True,exist_ok=True)
legacy_studio.write_text("""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>Studio — SOUPIIR</title>
<link rel="canonical" href="https://soupiir.com/studio/">
<script>location.replace('/studio/'+location.search+location.hash)</script>
<meta http-equiv="refresh" content="0;url=/studio/">
</head><body><a href="/studio/">Studio — SOUPIIR</a></body></html>
""")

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

# Only canonical portfolio pages. The legacy URLs remain accessible. Never
# enumerate the output tree, which also contains unlisted client pages.
from xml.etree import ElementTree as ET
video_ns='http://www.google.com/schemas/sitemap-video/1.1'
ET.register_namespace('video',video_ns)
image_ns='http://www.google.com/schemas/sitemap-image/1.1'
ET.register_namespace('image',image_ns)
public_art={ '/work/'+p['url']+'/':p for p in works }
urlset=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
video_count=0
for path in cards:
    if path=='/showreel/' and 'Coming soon' in cards[path][1]:continue
    entry=ET.SubElement(urlset,'url')
    ET.SubElement(entry,'loc').text=origin+path
    project=public_art.get(path)
    if project:
        # Only the public cover and main poster. Never scan galleries or private routes.
        for image in dict.fromkeys([project['cover'],(project.get('main') or {}).get('src')]):
            if not image or image.startswith('https:'):continue
            img=ET.SubElement(entry,'{'+image_ns+'}image')
            ET.SubElement(img,'{'+image_ns+'}loc').text=origin+'/'+image.lstrip('/')
    main=rendered[path]['schema']['@graph'][-1].get('mainEntity') or {}
    if main.get('@type')!='VideoObject':continue
    video_count+=1
    video=ET.SubElement(entry,'{'+video_ns+'}video')
    for tag,key in [('thumbnail_loc','thumbnailUrl'),('title','name'),('description','description'),
                    ('player_loc','embedUrl'),('publication_date','uploadDate')]:
        ET.SubElement(video,'{'+video_ns+'}'+tag).text=main[key]
sitemap=dest/'sitemap.xml'
ET.ElementTree(urlset).write(sitemap,encoding='utf-8',xml_declaration=True)
assert len(ET.parse(sitemap).getroot())==len(urlset)
print('SOUPIIR sitemap:',len(urlset),'canonical pages,',video_count,'featured films')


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
# The portfolio now requests lightweight peeks or HD clips directly.
# Leave source packs intact and retain the middle rendition if any page needs it.
mid=dest/'preview/2/mid'
if mid.is_dir() and not any('preview/2/mid/' in f.read_text(errors='replace')
                            for f in dest.rglob('*') if f.suffix in ('.html','.css','.js') and f.is_file()):
    unused=[f for f in mid.glob('*.mp4') if f.stem.isdigit() and
            (dest/'peeks'/f.name).is_file() and (dest/'preview/2/hd'/f.name).is_file()]
    print('SOUPIIR redundant preview bytes:',sum(f.stat().st_size for f in unused))
    for f in unused:f.unlink()
# Exclude the retired film's direct URLs and all generated preview sizes.
# The numbered project assets have stable IDs, independent of gallery positions.
paths={'work/air-france-wemby/index.html','videos/air-france-wemby/index.html',
       'air-france-wemby/index.html','share/air-france-wemby.jpg','grid/2.webp',
       'peeks/2.mp4','v5/projection/2.mp4','v5/reels/2.mp4'}
for route,video_id in feed['routes']:
    if str(video_id)==held_id and route.startswith('/videos/'):
        paths.add(route.strip('/')+'/index.html')
for rel in paths:
    target=(dest/rel).resolve()
    assert dest in target.parents
    if target.is_file():target.unlink()
for f in dest.rglob('*'):
    if not f.is_file():continue
    rel=f.relative_to(dest).as_posix()
    if (held_id in f.name or 'air-france-wemby' in f.name or
        re.fullmatch(r'preview/2/[^/]+/2[.](?:webp|mp4|avif|jpg)',rel)):
        f.unlink()
size=sum(f.stat().st_size for f in dest.rglob('*') if f.is_file())
print('SOUPIIR public byte size',size,'media',len(written)+1)
if size>950000000:raise SystemExit('Pages size budget exceeded')

