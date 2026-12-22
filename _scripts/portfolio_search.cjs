// Shared by the static portfolio and its client-side navigation.
// Only the curated public portfolio is passed in, never a client showcase.
function portfolioSearch(works, studio, cards, book=[]) {
  const root = 'https://soupiir.com';
  const profiles = {
    Instagram: 'https://www.instagram.com/_soupiir_/',
    LinkedIn: 'https://www.linkedin.com/company/soupiir/',
    Vimeo: 'https://vimeo.com/soupiir'
  };
  const official = [...Object.values(profiles), 'https://www.tiktok.com/@soupiir', 'https://x.com/soupiir'];
  const snake = 'dj-snake-don-toliver-something-wrong';
  const leoFilm = 'https://www.youtube.com/watch?v=pIwvxkCZusY';
  const references = {
    'bekar-alba': [['Album on Spotify ↗','https://open.spotify.com/album/63jS0Pw5PqB2xXHJVvwTFl']],
    'leos-gift': [['Full film on YouTube', leoFilm]],
    [snake]: [
      ['Berlin Music Video Awards 2026 · Nominee', 'https://www.berlinmva.com/news/best-ai-2025-nominees-2/'],
      ['Watch on YouTube', 'https://www.youtube.com/watch?v=ArCazzdOKRo'],
      ['Listen on Spotify ↗','https://open.spotify.com/track/32lmc59jcCFmVTqWBu1qwM']
    ],
    qoqa: [
      ['Campaign coverage · persoenlich.com', 'https://persoenlich.com/kategorie-werbung/qoqa-schickt-die-otter-gang-ins-rennen']
    ]
  };
  // Verified Vimeo upload times for the main film on each public page. Key by ID so
  // replacing a cut can never silently inherit another video's date.
  const uploads = {
    '1021519094': '2024-10-20T21:18:05+00:00',
    '1032264319': '2024-11-22T09:38:20+00:00',
    '1038026686': '2024-12-11T01:06:45+00:00',
    '1041764653': '2024-12-23T16:38:45+00:00',
    '1049373990': '2025-01-22T17:06:42+00:00',
    '1049374844': '2025-01-22T17:08:56+00:00',
    '1049416751': '2025-01-22T19:17:03+00:00',
    '1049416813': '2025-01-22T19:17:15+00:00',
    '1049416907': '2025-01-22T19:17:29+00:00',
    '1049417077': '2025-01-22T19:17:59+00:00',
    '1049417209': '2025-01-22T19:18:24+00:00',
    '1049417272': '2025-01-22T19:18:38+00:00',
    '1049417328': '2025-01-22T19:18:49+00:00',
    '1049417598': '2025-01-22T19:19:44+00:00',
    '1049417664': '2025-01-22T19:19:59+00:00',
    '1049417883': '2025-01-22T19:20:40+00:00',
    '1049418086': '2025-01-22T19:21:24+00:00',
    '1049418302': '2025-01-22T19:22:03+00:00',
    '1049418554': '2025-01-22T19:22:46+00:00',
    '1049418684': '2025-01-22T19:23:09+00:00',
    '1049418736': '2025-01-22T19:23:25+00:00',
    '1049418804': '2025-01-22T19:23:40+00:00',
    '1049418890': '2025-01-22T19:23:56+00:00',
    '1049419225': '2025-01-22T19:25:08+00:00',
    '1049419504': '2025-01-22T19:26:07+00:00',
    '1049419723': '2025-01-22T19:26:52+00:00',
    '1049419783': '2025-01-22T19:27:04+00:00',
    '1049421356': '2025-01-22T19:31:50+00:00',
    '1055872427': '2025-02-12T08:39:26+00:00',
    '1056318073': '2025-02-13T10:01:18+00:00',
    '1057626764': '2025-02-17T20:09:07+00:00',
    '1067655593': '2025-03-20T09:10:29+00:00',
    '1070703693': '2025-03-30T00:09:24+00:00',
    '1072766882': '2025-04-05T10:06:29+00:00',
    '1079431545': '2025-04-28T15:39:00+00:00',
    '1085327947': '2025-05-17T18:19:41+00:00',
    '1085410388': '2025-05-18T08:37:02+00:00',
    '1091970780': '2025-06-10T00:37:55+00:00',
    '1095161817': '2025-06-20T23:53:51+00:00',
    '1115807096': '2025-09-04T12:23:24+00:00',
    '1118844737': '2025-09-15T18:43:15+00:00',
    '1127850219': '2025-10-16T12:08:48+00:00',
    '1131683404': '2025-10-29T13:12:14+00:00',
    '1140364649': '2025-11-25T10:42:30+00:00',
    '1141474299': '2025-11-28T16:41:36+00:00',
    '1146256025': '2025-12-13T22:46:38+00:00',
    '1177950684': '2026-03-28T10:19:55+00:00',
    '1177995710': '2026-03-28T15:14:11+00:00',
    '1178489047': '2026-03-30T14:50:09+00:00',
    '1184535771': '2026-04-19T12:17:47+00:00',
    '1184948175': '2026-04-20T20:27:22+00:00',
    '1205415698': '2026-06-29T10:19:06+00:00',
    '1219541741': '2026-08-19T13:23:26+00:00',
    '1253603211': '2026-12-08T13:54:52+00:00'
  };
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pathFor = p => '/work/'+p.url+'/';
  const absolute = path => path.startsWith('https://') ? path : root + '/' + path.replace(/^\//,'');
  const byPath = new Map(works.map(p => [pathFor(p), p]));
  const link = (path, label) => '<a href="'+escape(path)+'" data-route>'+escape(label)+'</a>';
  const outside = ([label,url]) => '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
  const icons = {
    Instagram: '<g fill="none" stroke="currentColor" stroke-width="1.85"><rect x="2.4" y="2.4" width="19.2" height="19.2" rx="5.6"/><circle cx="12" cy="12" r="4.65"/></g><circle cx="17.9" cy="6.3" r="1.18"/>',
    LinkedIn: '<path fill-rule="evenodd" d="M3.6 2h16.8A1.6 1.6 0 0 1 22 3.6v16.8a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 20.4V3.6A1.6 1.6 0 0 1 3.6 2ZM5 9.5V19h3V9.5ZM6.5 4.8a1.74 1.74 0 1 0 0 3.48 1.74 1.74 0 1 0 0-3.48ZM10 9.5V19h3v-4.7c0-1.38.29-2.37 1.69-2.37 1.46 0 1.46 1.23 1.46 2.45V19h3v-5.22c0-2.58-.59-4.52-3.51-4.52-1.5 0-2.43.83-2.82 1.56V9.5Z"/>',
    Vimeo: '<path d="M.6 7.7C2.8 5.7 5.1 3 7.1 3c2 0 2.7 1.5 3.1 4.1.6 4.1 1.5 8.1 2.6 8.1.8 0 4.1-4.6 4.3-6.2.2-1.9-1.5-2.2-3.4-1.5 1.3-4 3.9-5.5 6.7-5.3 2.3.2 3.5 2 3 5.1C22.8 11.6 14 21.8 10.1 21.8c-3 0-3.6-4-4.6-8.1C4.8 11 4.2 8.5 3.3 8.5c-.4 0-1 .4-1.7.9Z"/>'
  };
  const social = '<span class="social-icons">'+Object.entries(profiles).map(([name,url]) =>
    '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+name+'" title="'+name+'">'+
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+icons[name]+'</svg></a>'
  ).join('')+'</span>';
  const contact = '<div class="connection"><a href="mailto:hello@soupiir.com">hello@soupiir.com</a>'+
    '<a href="tel:+33682128022">+33 6 82 12 80 22</a>'+social+'</div>';
  const series = [
    ['lile-bleue-ete','lile-bleue-automne','lile-bleue-le-jardin'],
    ['cambrure-le-cran','cambrure-eaux-pales'],
    ['him','her']
  ];
  const posterFiles={"1":"folio/1.webp","3":"folio/3.webp","5":"folio/5.webp","6":"folio/6.webp","7":"folio/7.webp","8":"folio/8.webp","10":"folio/10.webp","11":"folio/11.webp","12":"folio/12.webp","13":"folio/13.webp","14":"folio/14.webp","15":"folio/15.webp","16":"folio/16.webp","17":"folio/17.webp","18":"folio/18.webp","19":"folio/19.webp","20":"folio/20.webp","21":"folio/21.webp","22":"folio/22.webp","23":"folio/23.webp","24":"folio/24.webp","25":"folio/25.webp","26":"folio/26.webp","27":"folio/27.webp","28":"folio/28.webp","29":"folio/29.webp","32":"folio/32.webp","33":"plates/33-53.jpg","35":"folio/35.webp","36":"plates/36-9.jpg","37":"folio/37.webp","38":"folio/38.webp","39":"folio/39.webp","40":"folio/40.webp","42":"folio/42.webp","43":"folio/43.webp","45":"folio/45.webp","47":"plates/47-11.jpg","49":"folio/49.webp","50":"plates/50-19.jpg","52":"folio/52.webp","53":"plates/53-40.jpg","54":"plates/54-41.jpg","9":"plates/9-2.jpg","30":"images/p42_09.avif","34":"plates/34-21.jpg","41":"images/p73_02.avif","44":"images/p47_06.avif","46":"images/p65_02.avif","48":"images/p35_01.avif","51":"images/p85_01.avif","55":"edition/cs24.avif","31":"plates/31-37.jpg","0":"preview/2/wide/0.webp","4":"plates/4-19.jpg"};
  const poster=p=>posterFiles[p.n]||p.main?.src||p.cover;
  const releases={
  "lile-bleue-ete": [
    "L’Île Bleue",
    "https://music.apple.com/us/album/l%C3%AEle-bleue-single/1862612757"
  ],
  "lile-bleue-le-jardin": [
    "L’Île Bleue",
    "https://music.apple.com/us/album/l%C3%AEle-bleue-single/1862612757"
  ],
  "lile-bleue-automne": [
    "L’Île Bleue",
    "https://music.apple.com/us/album/l%C3%AEle-bleue-single/1862612757"
  ],
  "her": [
    "Her",
    "https://music.apple.com/us/album/her-single/1862833480"
  ],
  "him": [
    "Him",
    "https://music.apple.com/us/album/him-ep/1862611983"
  ],
  "spine-sigh-side": [
    "Spine Sigh Side",
    "https://music.apple.com/us/album/spine-sigh-side-single/1762169997"
  ],
  "enfants-des-lendemains": [
    "Enfants des lendemains",
    "https://music.apple.com/us/album/enfants-des-lendemains-original-motion-picture-soundtrack/1764545582"
  ],
  "again": [
    "Again",
    "https://music.apple.com/us/album/again-original-motion-picture-soundtrack-single/1761684280"
  ],
  "the-echo-of-the-sigh": [
    "The Echo of the Sigh",
    "https://music.apple.com/us/album/the-echo-of-the-sigh-single/1761677205"
  ],
  "lost-taipe-004693": [
    "Lost Taipe #004693",
    "https://music.apple.com/us/album/lost-taipe-004693-original-motion-picture-soundtrack/1750931993"
  ],
  "last-summer-in-soupiir-city": [
    "Last Summer in Soupiir City",
    "https://music.apple.com/us/album/last-summer-in-soupiir-city-original-motion-picture/1744150568"
  ],
  "endless-maze": [
    "Endless Maze",
    "https://music.apple.com/us/album/endless-maze-single/1764040683"
  ],
  "sushi-iro": [
    "Sushi.iro",
    "https://music.apple.com/us/album/sushi-iro-single/1792425333"
  ]
};
  function sound(p){
    const release=releases[p.url];
    if(!release)return '';
    const [title,url]=release;
    const search='https://open.spotify.com/search/'+encodeURIComponent('Soupiir '+title);
    return '<div class="soundtrack"><span>Soundtrack</span>'+outside(['Search Spotify ↗',search])+outside(['Apple Music ↗',url])+'</div>';
  }
  function press(p) {
    const links = (references[p.url] || []).map(outside);
    const related = series.find(group => group.includes(p.url)) || [];
    for (const slug of related) {
      const other = byPath.get('/work/'+slug+'/');
      if (other && p !== other) links.push(link(pathFor(other),other.title));
    }
    return links.length ? '<div class="project-sources">'+links.join('')+'</div>' : '';
  }
  const isStudio = path => path === '/studio/';
  const bio = (layout = false) => {
    const paragraphs = copy => copy.map(line => '<p>'+escape(line)+'</p>').join('');
    if (!layout) return paragraphs(studio);
    return '<div class="studio-lead"><h1>'+escape(studio[0])+'</h1>'+contact+'</div>'+
      '<div class="manifesto">'+paragraphs(studio.slice(1))+'</div>';
  };
  const org = {
    '@type':'Organization', '@id':root+'/#studio', name:'SOUPIIR', url:root+'/',
    description:studio[0],
    logo:root+'/web-app-manifest-512x512.png',
    email:'hello@soupiir.com', sameAs:official
  };
  const site = {
    '@type':'WebSite','@id':root+'/#website',url:root+'/',name:'SOUPIIR',
    publisher:{'@id':org['@id']}
  };
  const categories = {'/ads/':'ads','/music/':'music','/shorts/':'short'};
  const nav = [['/','SOUPIIR'],['/work/','All work'],['/ads/','Commercials'],['/music/','Music videos'],
    ['/shorts/','Short films'],['/sketchbook/','Sketchbook'],['/studio/','Studio']].map(([url,label])=>link(url,label)).join('');
  // The same Showcase selection drives the gallery, the static page and its schema.
  // Stable project numbers keep the edit independent from incoming Vimeo positions.
  const byNumber=new Map(works.map(p=>[p.n,p]));
  const leads=[0,6].map(n=>byNumber.get(n)).filter(p=>p?.main);
  const recent=works.filter(p=>p.n>=1000);
  const grid=[5,4,1,3,9,13,10,7,12,8].map(n=>byNumber.get(n)).filter(Boolean);
  const selected=[...leads,...recent,...grid];
  const indexOrder=[5,0,4,1,6,3,13,9,10,7,12,8];
  const index=[...new Set([...recent,...indexOrder.map(n=>byNumber.get(n)).filter(Boolean),...works])];
  function orderedWorks(category) {
    return index.filter(p=>category==='all'||p.cat===category);
  }
  // The pool splash has two nearly identical exports. Use only one here.
  const summerPrints=[43,0,10,50,54,51,52,53,30,31,32,28,29,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27,33,34,35,36,37,38,39,40,41,42,44,45,46,47,48,49].map(i=>{
    const f='p'+String(i).padStart(2,'0')+'.avif';
    const r=({0:1,17:1753/2560,40:1858/2560,44:1760/2560,50:1823/2560})[i]||([4,14,22,23,37,38,39,42].includes(i)?1.5:2/3);
    return {i,r,src:'island/prints/'+f,thumb:'island/proofs/'+f};
  });
  const summerStills={
  "1141474674": "island/cuts/20-2.avif",
  "1141474757": "island/cuts/20-4.avif",
  "1141474878": "island/cuts/20-5.avif",
  "1141475228": "island/cuts/20-7.avif",
  "1141475469": "island/cuts/20-9.avif",
  "1141475628": "island/cuts/20-1.avif",
  "1141475765": "island/cuts/20-3.avif",
  "1141475847": "island/cuts/20-6.avif",
  "1141475946": "island/cuts/20-8.avif",
  "1219541740": "island/cuts/4-11.avif",
  "1219541742": "island/cuts/4-2.avif",
  "1219541743": "island/cuts/4-5.avif",
  "1219541969": "island/cuts/4-10.avif",
  "1219542140": "island/cuts/4-12.avif",
  "1219542422": "island/cuts/4-7.avif",
  "1219542564": "island/cuts/4-6.avif",
  "1219542907": "island/cuts/4-4.avif",
  "1219543052": "island/cuts/4-13.avif",
  "1219543268": "island/cuts/4-1.avif",
  "1219543432": "island/cuts/4-3.avif",
  "1219543704": "island/cuts/4-14.avif",
  "1219543975": "island/cuts/4-8.avif",
  "1219544363": "island/cuts/4-9.avif",
  "1219660708": "island/cuts/4-15.avif"
};
  // The edit follows the public catalogue only. Negative numbers are HD frame
  // grabs. The other numbers select stills from the project's published media.
  const plates=[
    [6,[0,5,11,7,1,15,12,8,2]],
    [4,[0]],
    [0,[0,-2,1,-1,17,15,21]],
    [5,[2,1,4,'island/wall/5-39.avif','island/wall/5-45.avif','island/wall/5-73.avif',3]],
    [9,[3,7,13,17,5,9,1,15]],
    [1,[-1,-3,2,-2,5]],
    [3,[2,0,-1,11,3,5,1,-2]],
    [7,[-1,-2,-3]],
    [13,[7,0,3,1,'island/wall/13-112.avif',4]],
    [10,[5,13,9,14,7,1,0]],
    [8,[7,0,11,12,6,2]],
    [12,['sketchbook/frames/12-55.avif',7,3,'sketchbook/frames/12-7.avif',6,'sketchbook/frames/12-81.avif',2,'sketchbook/frames/12-62.avif']],
    [14,[-1,-3,-2]],
    [29,[-1,-2]],
    [50,[-2,-1]],
    [49,[-1,-2]],
    [11,['sketchbook/frames/11-105.avif','sketchbook/frames/11-3.avif','sketchbook/frames/11-21.avif','sketchbook/frames/11-92.avif','sketchbook/frames/11-49.avif','sketchbook/frames/11-118.avif']],
    [15,[6,5,0,2,1]],
    [16,[-2,-3,-1]],
    [17,[0,9,3,5]],
    [18,[6,0,2,4,3]],
    [19,[4,0,3,5]],
    [20,[9,5,1,2,0,3]],
    [21,[3,7,2,9,8]],
    [22,[4,1,5,0]],
    [23,[4,3,1]],
    [24,[6,17,5,2,9,8,12]],
    [25,[-1,-2]],
    [26,[0,10,3,7,1]],
    [27,['island/wall/27-61.avif','island/wall/27-73.avif','island/wall/27-35.avif','island/wall/27-81.avif','island/wall/27-93.avif',11,'island/wall/27-112.avif','island/wall/27-164.avif']],
    [28,[4,2,6,10,8,12]],
    [30,[5,19,10,3,18]],
    [31,[-1,-2]],
    [32,[-1,'sketchbook/frames/32-111.avif','sketchbook/frames/32-12.avif','sketchbook/frames/32-86.avif']],
    [33,[2,4,0,5,1]],
    [34,[3,0,4]],
    [35,[1,3,4]],
    [36,[1,0]],
    [37,[8,'island/wall/37-9.avif','island/wall/37-28.avif','island/wall/37-43.avif','island/wall/37-59.avif','island/wall/37-117.avif']],
    [38,[3,4,8]],
    [39,[8,1,6,7]],
    [40,['island/wall/40-15.avif','island/wall/40-5.avif','island/wall/40-27.avif']],
    [41,[6,8,4]],
    [42,['island/wall/42-70.avif','island/wall/42-6.avif','island/wall/42-51.avif','island/wall/42-80.avif']],
    [43,[5,4,2,7]],
    [44,[6,4,1,9]],
    [45,[3,6,0,5]],
    [46,[11,1,7,5]],
    [47,[8,10,14]],
    [48,[16,4,8,18]],
    [51,[6,11,9,18]],
    [52,['island/wall/52-40.avif','island/wall/52-11.avif','island/wall/52-28.avif','island/wall/52-49.avif']],
    [53,[-1,-3,-2]],
    [54,[2,4]],
    [55,[2,14,8,22,31,17,27,6,24]]
  ];
  const seen=new Set(),studies=[];
  const selectedIds=new Set(plates.map(([id])=>id));
  for(const [id,picks] of [...works.filter(p=>!selectedIds.has(p.n)).map(p=>[p.n,[]]),...plates]){
    const p=byNumber.get(id);
    if(!p)continue;
    const pool=p.sections.flatMap(section=>section.items);
    const items=[];
    for(const n of picks){
      const m=typeof n==='string'?{src:n,r:({11:4/3,12:1440/778,40:5/3})[id]||16/9}:n<0?{src:'sketchbook/stills/'+id+'-'+(-n)+'.webp',r:16/9}:pool[n];
      if(!m?.src||seen.has(m.src))continue;
      seen.add(m.src);
      items.push({src:summerStills[m.id]||(id===20&&n===0?posterFiles[20]:m.src),r:m.r||16/9});
    }
    if(!items.length&&p.cover)items.push({src:p.cover,r:16/9});
    if(items.length)studies.push({name:p.title,project:p.url,items});
  }
  // The format of the fashion prints differs from that of their export mattes.
  // Keep the intended framing and use the 1080p film stills for the dance study.
  for(const g of studies){
    if(g.project==='bleu-mort'){
      g.items=[88,40,75,142,14,100,169,25,130,157].map(t=>({src:'plates/6-'+t+'.jpg',thumb:'island/wall/6-'+t+'.avif',r:16/9}));
    }
    if(g.project==='balencaiga')g.items.forEach(m=>m.r=9/16);
    if(g.project==='lile-bleue-ete'){
      g.items=[16,43,35,50,0,27,10,18,30,41,46,54].map(i=>summerPrints.find(m=>m.i===i));
    }
  }
  // These motion-blurred prints lose their subject when seen at tile size.
  const excludedPrints=new Set(['images/p79_06.avif','images/p81_02.avif','images/p80_04.avif']);
  const sketchbook=[...studies,...book.map(g=>({...g,items:g.items.filter(m=>!excludedPrints.has(m.src))}))];
  function selection(path) {
    if(path==='/')return selected;
    if(path==='/work/')return index;
    return orderedWorks(categories[path]);
  }
  function videoFor(p) {
    const m = p.main;
    if (!m || !Object.hasOwn(uploads,m.id) || m.locked || m.embedId || !m.s || !m.src) return null;
    if (!/^[a-z0-9]+$/i.test(m.h || '')) return null;
    const path = pathFor(p);
    const video = {
      '@type':'VideoObject','@id':root+path+'#film',name:p.title,
      description:cards[path][1] || p.desc,thumbnailUrl:absolute(poster(p)),
      uploadDate:uploads[m.id],duration:'PT'+Math.round(m.s)+'S',
      embedUrl:'https://player.vimeo.com/video/'+m.id+'?h='+m.h+'&dnt=1',
      url:root+path, mainEntityOfPage:{'@id':root+path+'#page'},publisher:{'@id':org['@id']}
    };
    // The album page opens with one specific film. Keep its title distinct
    // from the collection. Only match the full Christmas film on YouTube.
    const leadTitles = {
      '1095161817':'Bekar — L’Orchestre (Alba)',
      '1085410388':'Drake — Deep Pockets (Lost Tapes)',
      '1072766882':'Amy — Sigh of Love (A Ghost Tribute)',
      '1049418804':'Sushi.iro — Trailer',
      '1049419225':'[Untitled] — Study 2',
      '1049417077':'Dance of the Faded — No. 2',
      '1118844737':'Beauty Interrupted — Study 01'
    };
    if (Object.hasOwn(leadTitles,m.id)) video.name=leadTitles[m.id];
    if (m.id==='1146256025') video.sameAs=leoFilm;
    return video;
  }
  function schema(path) {
    const [name,description,image] = cards[path];
    const work = byPath.get(path);
    const page = {
      inLanguage:'en',
      '@type':work ? 'WebPage' : isStudio(path) ? 'AboutPage' : 'CollectionPage',
      '@id':root+path+'#page',url:root+path,name,description,image:absolute(image),
      isPartOf:{'@id':site['@id']},publisher:{'@id':org['@id']}
    };
    if (work) {
      const video = videoFor(work);
      const section = Object.keys(categories).find(url => categories[url]===work.cat);
      if (section) page.breadcrumb = {
        '@type':'BreadcrumbList',itemListElement:[
          {'@type':'ListItem',position:1,name:'SOUPIIR',item:root+'/'},
          {'@type':'ListItem',position:2,name:cards[section][0].split(' — ')[0],item:root+section},
          {'@type':'ListItem',position:3,name:work.title,item:root+path}
        ]
      };
      if (video) page.mainEntity = video;
      page.primaryImageOfPage = {'@type':'ImageObject',contentUrl:absolute(poster(work)),caption:work.title};
      if (references[work.url]) page.citation = references[work.url].map(pair=>pair[1]);
    } else if (isStudio(path)) {
      page.mainEntity = {'@id':org['@id']};
    } else if(path==='/sketchbook/'){
      page.mainEntity={'@type':'ItemList',itemListElement:sketchbook.map((s,i)=>({
        '@type':'ListItem',position:i+1,name:s.name,image:absolute(s.items[0].src)
      }))};
    } else if (path !== '/showreel/') {
      page.mainEntity = {
        '@type':'ItemList', itemListElement:selection(path).map((p,i)=>({
          '@type':'ListItem',position:i+1,url:root+pathFor(p),name:p.title
        }))
      };
    }
    return {'@context':'https://schema.org','@graph':[org,site,page]};
  }
  // The same titles, credits, links and text as the interactive view. This
  // document works before the player loads and when scripts are unavailable.
  function body(path) {
    const p = byPath.get(path);
    let content;
    if (p) {
      const video = videoFor(p);
      const player = video ? '<noscript><iframe title="'+escape(video.name)+'" src="'+escape(video.embedUrl)+'" allowfullscreen></iframe></noscript>'
        : '<noscript><img src="'+escape(absolute(p.cover))+'" alt="'+escape(p.title)+'"></noscript>';
      content = '<h1>'+escape(p.title)+'</h1>'+player+'<p>'+escape(p.desc)+'</p>'+
        (p.credit.length ? '<dl class="credit">'+p.credit.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>').join('')+'</dl>' : '')+press(p)+sound(p);
      if(p.n===4)content+='<h2>Photographs</h2><p>Mike Palace · <a href="https://18-55.fr/archive/lile-bleue/">18-55</a></p><noscript><div class="book-fallback">'+summerPrints.map((m,i)=>'<a href="'+absolute(m.src)+'"><img loading="lazy" src="'+absolute(m.thumb)+'" alt="L’Île Bleue, photograph '+(i+1)+'"></a>').join('')+'</div></noscript>';
    } else if (isStudio(path)) {
      content = '<h1>SOUPIIR</h1>'+bio()+contact;
    } else if(path==='/sketchbook/'){
      content='<h1>Sketchbook</h1>'+sketchbook.map(s=>'<h2>'+(s.project?link('/work/'+s.project+'/',s.name):escape(s.name))+'</h2><div class="book-fallback">'+
        '<noscript>'+s.items.slice(0,1).map(m=>'<img loading="lazy" src="'+escape(absolute(m.thumb||m.src))+'" alt="'+escape(s.name)+'">').join('')+'</noscript>'+'</div>').join('');
    } else if (path === '/showreel/') {
      content = '<h1>ONE MORE</h1><p>Showreel · Coming soon</p>';
    } else {
      const title = path === '/' ? 'SOUPIIR' : cards[path][0].split(' — ')[0];
      content = '<h1>'+escape(title)+'</h1><p>'+escape(cards[path][1])+'</p><ul>'+
        selection(path).map(item=>'<li>'+link(pathFor(item),item.title)+'</li>').join('')+'</ul>';
    }
    return '<article class="portfolio-text"><nav aria-label="Portfolio">'+nav+'</nav>'+content+'</article>';
  }
  return {bio,social,contact,press,sound,poster,schema,body,videoFor,orderedWorks,leads,selected,sketchbook,summerPrints,summerStills};
}

if (typeof module !== 'undefined' && module.exports) module.exports = portfolioSearch;
