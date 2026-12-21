// Shared by the static portfolio and its client-side navigation.
// Only the curated public portfolio is passed in, never a client showcase.
function portfolioSearch(works, studio, cards) {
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
    'leos-gift': [['Full film on YouTube', leoFilm]],
    [snake]: [
      ['Berlin Music Video Awards 2026 · Nominee', 'https://www.berlinmva.com/news/best-ai-2025-nominees-2/'],
      ['Watch on YouTube', 'https://www.youtube.com/watch?v=ArCazzdOKRo']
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
    '1206078561': '2026-07-01T08:54:03+00:00',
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
  function press(p) {
    const links = (references[p.url] || []).map(outside);
    const related = series.find(group => group.includes(p.url)) || [];
    for (const slug of related) {
      const other = byPath.get('/work/'+slug+'/');
      if (other && p !== other) links.push(link(pathFor(other),other.title));
    }
    return links.length ? '<div class="project-sources">'+links.join('')+'</div>' : '';
  }
  const french = [
    "SOUPIIR est un studio créatif français, quelque part entre un laboratoire, un mirage et un plateau de tournage. Il mêle le réel et l’irréel, la poésie et le code, le chaos et la précision.",
    "Nous croisons les formats et les techniques, mêlant prises de vues réelles, images de synthèse, intelligence artificielle et design pour créer des univers visuels à la fois précis et imprévisibles. Des clips aux publicités, des capsules culturelles aux campagnes expérimentales, nous créons des expériences visuelles fortes et inattendues. Une seule règle, surprendre l’œil et toucher quelque chose de plus profond.",
    "SOUPIIR vient du mot français « soupir ». Un souffle. Une pause. Un glitch dans le système. Un espace entre deux battements où des choses étranges peuvent apparaître.",
    "Des icônes mondiales aux talents underground, nous collaborons avec des artistes, des acteurs de la culture et des marques. DJ Snake, Don Toliver, Bekar, Matt Huncke, Sens Unik, Mino Collective…",
    "Le style ? Il mute. Souvent cinématographique sans cinéma, poétique sans poèmes, beau sans demander la permission. Un mélange de peau et d’algorithme. De fantômes, de couleurs, de bruit et de silence. De cette chose qu’on a vue une fois et qu’on n’arrive pas tout à fait à décrire."
  ];
  const isStudio = path => path === '/studio/' || path === '/fr/studio/';
  const language = fr => fr
    ? '<a class="studio-language" href="/studio/" lang="en" hreflang="en" data-route>English</a>'
    : '<a class="studio-language" href="/fr/studio/" lang="fr" hreflang="fr" data-route>Français</a>';
  const bio = (fr = false, layout = false) => {
    const lines = fr ? french : studio;
    const paragraphs = copy => copy.map(line => '<p>'+escape(line)+'</p>').join('');
    if (!layout) return paragraphs(lines);
    return '<div class="studio-lead"><h1>'+escape(lines[0])+'</h1>'+contact+'</div>'+
      '<div class="manifesto">'+paragraphs(lines.slice(1))+'</div>';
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
    ['/shorts/','Short films'],['/studio/','Studio']].map(([url,label])=>link(url,label)).join('');
  // Apply small editorial moves to the live Showcase. Never restore an
  // unpublished project or change the relative order of the other films.
  const moves = {
    all: [
      ['say-it-with-your-chest-not-like-this', 'qoqa'],
      ['balencaiga', 'lile-bleue-ete'],
      ['toxic', 'lile-bleue-ete']
    ],
    ads: [['balencaiga', 'air-france-wemby'], ['beauty-interrupted', 'lile-bleue-le-jardin']],
    short: [['toxic', 'bleu-mort']]
  };
  function orderedWorks(category) {
    const list = works.filter(p => category === 'all' || p.cat === category);
    for (const [slug, before] of moves[category] || []) {
      const from = list.findIndex(p => p.url === slug);
      const to = list.findIndex(p => p.url === before);
      if (from < 0 || to < 0) continue;
      const [item] = list.splice(from, 1);
      list.splice(from < to ? to - 1 : to, 0, item);
    }
    return list;
  }
  function selection(path) {
    if (path === '/') return orderedWorks('all').slice(0,11);
    if (path === '/work/') return orderedWorks('all');
    return orderedWorks(categories[path]);
  }
  function videoFor(p) {
    const m = p.main;
    if (!m || !Object.hasOwn(uploads,m.id) || m.locked || m.embedId || !m.s || !m.src) return null;
    if (!/^[a-z0-9]+$/i.test(m.h || '')) return null;
    const path = pathFor(p);
    const video = {
      '@type':'VideoObject','@id':root+path+'#film',name:p.title,
      description:cards[path][1] || p.desc,thumbnailUrl:absolute(m.src),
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
    const fr = path === '/fr/studio/';
    const page = {
      inLanguage:fr ? 'fr' : 'en',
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
      page.primaryImageOfPage = {'@type':'ImageObject',contentUrl:absolute(video ? work.main.src : work.cover),caption:work.title};
      if (references[work.url]) page.citation = references[work.url].map(pair=>pair[1]);
    } else if (isStudio(path)) {
      page.mainEntity = {'@id':org['@id']};
    } else if (path !== '/showreel/') {
      page.mainEntity = {
        '@type':'ItemList', itemListElement:selection(path).map((p,i)=>({
          '@type':'ListItem',position:i+1,url:root+pathFor(p),name:p.title
        }))
      };
    }
    const entity = fr ? {...org,description:french[0]} : org;
    return {'@context':'https://schema.org','@graph':[entity,site,page]};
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
        (p.credit.length ? '<dl class="credit">'+p.credit.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>').join('')+'</dl>' : '')+press(p);
    } else if (isStudio(path)) {
      const fr = path === '/fr/studio/';
      content = '<h1>SOUPIIR</h1>'+language(fr)+bio(fr)+contact;
    } else if (path === '/showreel/') {
      content = '<h1>Final Cut v4b</h1><p>Showreel · Coming soon</p>';
    } else {
      const title = path === '/' ? 'SOUPIIR' : cards[path][0].split(' — ')[0];
      content = '<h1>'+escape(title)+'</h1><p>'+escape(cards[path][1])+'</p><ul>'+
        selection(path).map(item=>'<li>'+link(pathFor(item),item.title)+'</li>').join('')+'</ul>';
    }
    return '<article class="portfolio-text"><nav aria-label="Portfolio">'+nav+'</nav>'+content+'</article>';
  }
  return {bio,language,social,contact,press,schema,body,videoFor,orderedWorks};
}

if (typeof module !== 'undefined' && module.exports) module.exports = portfolioSearch;
