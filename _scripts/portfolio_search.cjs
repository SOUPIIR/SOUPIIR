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
  const references = {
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
    '1219541741': '2026-08-19T13:23:26+00:00'
  };
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const pathFor = p => '/work/'+p.url+'/';
  const absolute = path => path.startsWith('https://') ? path : root + '/' + path.replace(/^\//,'');
  const byPath = new Map(works.map(p => [pathFor(p), p]));
  const link = (path, label) => '<a href="'+escape(path)+'" data-route>'+escape(label)+'</a>';
  const outside = ([label,url]) => '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
  const social = Object.entries(profiles).map(outside).join('');
  function press(p) {
    const refs = references[p.url];
    return refs ? '<div class="project-sources">'+refs.map(outside).join('')+'</div>' : '';
  }
  const bio = studio.map(line => {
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
    founder:{'@type':'Person',name:'Bertrand Touchard',jobTitle:'Film director'},
    email:'hello@soupiir.com', sameAs:official
  };
  const site = {
    '@type':'WebSite','@id':root+'/#website',url:root+'/',name:'SOUPIIR',
    publisher:{'@id':org['@id']}
  };
  const categories = {'/ads/':'ads','/music/':'music','/shorts/':'short'};
  const nav = [['/','SOUPIIR'],['/work/','All work'],['/ads/','Commercials'],['/music/','Music videos'],
    ['/shorts/','Short films'],['/studio/','Studio']].map(([url,label])=>link(url,label)).join('');
  function selection(path) {
    if (path === '/') return works.slice(0,11);
    if (path === '/work/') return works;
    return works.filter(p => p.cat === categories[path]);
  }
  function videoFor(p) {
    const m = p.main;
    if (!m || !Object.hasOwn(uploads,m.id) || m.locked || m.embedId || !m.s || !m.src) return null;
    if (!/^[a-z0-9]+$/i.test(m.h || '')) return null;
    const path = pathFor(p);
    return {
      '@type':'VideoObject','@id':root+path+'#film',name:p.title,
      description:p.desc || cards[path][1],thumbnailUrl:absolute(m.src),
      uploadDate:uploads[m.id],duration:'PT'+Math.round(m.s)+'S',
      embedUrl:'https://player.vimeo.com/video/'+m.id+'?h='+m.h+'&dnt=1',
      url:root+path, publisher:{'@id':org['@id']}
    };
  }
  function schema(path) {
    const [name,description,image] = cards[path];
    const work = byPath.get(path);
    const page = {
      '@type':work ? 'WebPage' : path === '/studio/' ? 'AboutPage' : 'CollectionPage',
      '@id':root+path+'#page',url:root+path,name,description,image:absolute(image),
      isPartOf:{'@id':site['@id']},publisher:{'@id':org['@id']}
    };
    if (work) {
      const video = videoFor(work);
      if (video) page.mainEntity = video;
      if (references[work.url]) page.citation = references[work.url].map(pair=>pair[1]);
    } else if (path === '/studio/') {
      page.mainEntity = {'@id':org['@id']};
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
      const player = video ? '<noscript><iframe title="'+escape(p.title)+'" src="'+escape(video.embedUrl)+'" allowfullscreen></iframe></noscript>' : '';
      content = '<h1>'+escape(p.title)+'</h1>'+player+'<p>'+escape(p.desc)+'</p>'+
        (p.credit.length ? '<dl class="credit">'+p.credit.map(([k,v])=>'<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>').join('')+'</dl>' : '')+press(p);
    } else if (path === '/studio/') {
      content = '<h1>SOUPIIR</h1>'+bio+'<nav>'+social+'</nav>';
    } else if (path === '/showreel/') {
      content = '<h1>One More</h1><p>Showreel · Coming soon</p>';
    } else {
      const title = path === '/' ? 'SOUPIIR' : cards[path][0].split(' — ')[0];
      content = '<h1>'+escape(title)+'</h1><p>'+escape(cards[path][1])+'</p><ul>'+
        selection(path).map(item=>'<li>'+link(pathFor(item),item.title)+'</li>').join('')+'</ul>';
    }
    return '<article class="portfolio-text"><nav aria-label="Portfolio">'+nav+'</nav>'+content+'</article>';
  }
  return {bio,social,press,schema,body,videoFor};
}

if (typeof module !== 'undefined' && module.exports) module.exports = portfolioSearch;
