// Shared by the static portfolio and its client-side navigation.
// Only the curated public portfolio is passed in, never a client showcase.
function portfolioSearch(works, studio, cards) {
  const root = 'https://soupiir.com';
  const profiles = {
    Instagram: 'https://www.instagram.com/_soupiir_/',
    LinkedIn: 'https://www.linkedin.com/company/soupiir/',
    Vimeo: 'https://vimeo.com/soupiir',
    YouTube: 'https://www.youtube.com/@_SOUPIIR_'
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
  // Verified Vimeo upload times for the lead films. Key by media ID so
  // replacing a cut can never silently inherit another video's date.
  const uploads = {
    '1115807096': '2025-09-04T12:23:24+00:00',
    '1253603211': '2026-12-08T13:54:52+00:00',
    '1205415698': '2026-06-29T10:19:06+00:00',
    '1184535771': '2026-04-19T12:17:47+00:00',
    '1219541741': '2026-08-19T13:23:26+00:00',
    '1146256025': '2025-12-13T22:46:38+00:00',
    '1140364649': '2025-11-25T10:42:30+00:00',
    '1057626764': '2025-02-17T20:09:07+00:00',
    '1095161817': '2025-06-20T23:53:51+00:00',
    '1141474299': '2025-11-28T16:41:36+00:00'
  };
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pathFor = p => '/work/'+p.url+'/';
  const absolute = path => path.startsWith('https://') ? path : root + '/' + path.replace(/^\//,'');
  const byPath = new Map(works.map(p => [pathFor(p), p]));
  const link = (path, label) => '<a href="'+escape(path)+'" data-route>'+escape(label)+'</a>';
  const outside = ([label,url]) => '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
  const social = Object.entries(profiles).map(outside).join('');
  const collection = works.filter(p=>['lile-bleue-ete','lile-bleue-automne','lile-bleue-le-jardin'].includes(p.url));
  function press(p) {
    const links = (references[p.url] || []).map(outside);
    if (collection.some(item=>item.url===p.url)) {
      for (const other of collection) {
        if (p.url !== other.url) links.push(link(pathFor(other),other.title));
      }
    }
    return links.length ? '<div class="project-sources">'+links.join('')+'</div>' : '';
  }
  const french = [
    "SOUPIIR est un studio de création et de production audiovisuelle fondé en France en 2024 par le réalisateur Bertrand Touchard.",
    "Nous réalisons des films publicitaires, des clips et des courts métrages. Selon les projets, nous mêlons prises de vues réelles, animation, images de synthèse et création générative.",
    "Dans Something Wrong, le clip de DJ Snake et Don Toliver, un entrepôt se transforme en champ de bataille médiéval. Pour la campagne suisse de QoQa, nous avons conçu Otty, la loutre qui apparaît dans les films et sur les affiches.",
    "Quelques rues suffisent à dessiner le royaume d’Idle Kings, une série de six courts métrages. Dans Bleu Mort, la mer se retire et laisse des danseurs sur le sable.",
    "SOUPIIR se prononce « soupir ». Un souffle entre deux temps."
  ];
  const isStudio = path => path === '/studio/' || path === '/fr/studio/';
  const language = fr => fr
    ? '<a class="studio-language" href="/studio/" lang="en" hreflang="en" data-route>English</a>'
    : '<a class="studio-language" href="/fr/studio/" lang="fr" hreflang="fr" data-route>Français</a>';
  const bio = (fr = false) => (fr ? french : studio).map(line => {
    let content = escape(line);
    for (const [title,slug] of [['Something Wrong',snake],['Otty','qoqa'],['Idle Kings','idle-kings'],['Bleu Mort','bleu-mort']]) {
      const path = '/work/'+slug+'/';
      if (byPath.has(path)) content = content.replace(title, link(path,title));
    }
    return '<p>'+content+'</p>';
  }).join('');
  const org = {
    '@type':'Organization', '@id':root+'/#studio', name:'SOUPIIR', url:root+'/',
    description:studio[0]+' '+studio[1], foundingDate:'2024',
    logo:root+'/web-app-manifest-512x512.png',
    founder:{'@type':'Person','@id':root+'/#bertrand-touchard',name:'Bertrand Touchard',
      jobTitle:'Film director',sameAs:['https://www.linkedin.com/in/bertrand-touchard-6b6049322/']},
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
    if (m.id==='1095161817') video.name='Bekar — L’Orchestre (Alba)';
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
      if (video) page.mainEntity = video;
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
    const entity = fr ? {...org,description:french[0]+' '+french[1],
      founder:{...org.founder,jobTitle:'Réalisateur'}} : org;
    return {'@context':'https://schema.org','@graph':[entity,site,page]};
  }
  // The same titles, credits, links and text as the interactive view. This
  // document works before the player loads and when scripts are unavailable.
  function body(path) {
    const p = byPath.get(path);
    let content;
    if (p) {
      const video = videoFor(p);
      const player = video ? '<noscript><iframe title="'+escape(p.title)+'" src="'+escape(video.embedUrl)+'" allowfullscreen></iframe></noscript>' : '';
      content = '<h1>'+escape(p.title)+'</h1>'+player+'<p>'+escape(p.desc)+'</p>'+
        (p.credit.length ? '<dl class="credit">'+p.credit.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>').join('')+'</dl>' : '')+press(p);
    } else if (isStudio(path)) {
      const fr = path === '/fr/studio/';
      content = '<h1>SOUPIIR</h1>'+bio(fr)+'<nav>'+social+language(fr)+'<a href="mailto:hello@soupiir.com">hello@soupiir.com</a></nav>';
    } else if (path === '/showreel/') {
      content = '<h1>One More</h1><p>Showreel · Coming soon</p>';
    } else {
      const title = path === '/' ? 'SOUPIIR' : cards[path][0].split(' — ')[0];
      content = '<h1>'+escape(title)+'</h1><p>'+escape(cards[path][1])+'</p><ul>'+
        selection(path).map(item=>'<li>'+link(pathFor(item),item.title)+'</li>').join('')+'</ul>';
    }
    return '<article class="portfolio-text"><nav aria-label="Portfolio">'+nav+'</nav>'+content+'</article>';
  }
  return {bio,language,social,press,schema,body,videoFor,orderedWorks};
}

if (typeof module !== 'undefined' && module.exports) module.exports = portfolioSearch;
