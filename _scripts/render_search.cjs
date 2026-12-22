// Build-time companion to publish_portfolio.py. No network or npm packages.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const portfolioSearch = require('./portfolio_search.cjs');
const {works, studio, cards, book} = JSON.parse(fs.readFileSync(0, 'utf8'));
const search = portfolioSearch(works, studio, cards, book);
const output = {};
for (const path of Object.keys(cards)) {
  const body = search.body(path);
  const schema = search.schema(path);
  const page = schema['@graph'].at(-1);
  assert.equal(page.url, 'https://soupiir.com'+path);
  assert.equal((body.match(/<h1>/g)||[]).length, 1);
  for (const [,url] of body.matchAll(/href="(\/[^"]+)"/g)) {
    assert(Object.hasOwn(cards,url), 'Missing page '+url+' linked from '+path);
  }
  if (page.mainEntity?.['@type'] === 'VideoObject') {
    const video = page.mainEntity;
    assert(Number.isFinite(Date.parse(video.uploadDate)));
    assert(video.thumbnailUrl.startsWith('https://'));
    assert.equal(page.primaryImageOfPage.contentUrl,video.thumbnailUrl);
    assert.equal(page.breadcrumb.itemListElement.at(-1).item,page.url);
    assert(body.includes(video.embedUrl.replaceAll('&','&amp;')));
    assert(video.description && video.name && /^PT[1-9]\d*S$/.test(video.duration));
    assert(video.embedUrl.startsWith('https://player.vimeo.com/video/'));
  }
  assert.equal(page.inLanguage, 'en');
  assert(!path.startsWith('/fr/') && !/hreflang|studio-language|href="\/fr\//.test(body));
  if (path === '/studio/') {
    assert(body.includes('A glitch in the system.'));
    assert.equal((body.match(/<p>/g)||[]).length,5);
    assert(body.includes('href="tel:') && body.includes('href="mailto:'));
    assert.equal((search.social.match(/<svg /g)||[]).length,3);
    assert(!/youtube/i.test(search.social));
    assert(!/founder|foundingDate|founded|fondé en|linkedin\.com\/in\//i.test(JSON.stringify([body,schema])));
  }
  output[path] = {body,schema};
}
// The wall and the photo rail use additional files outside the film feed.
// Validate both sizes, including resources that stay off-screen at startup.
const stills=new Set(Object.values(search.summerStills));
for (const item of [...search.sketchbook.flatMap(g=>g.items),...search.summerPrints]) {
  if(item.src)stills.add(item.src);
  if(item.thumb)stills.add(item.thumb);
}
process.stdout.write(JSON.stringify({pages:output,social:search.social,stills:[...stills]}));
