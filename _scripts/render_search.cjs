// Build-time companion to publish_portfolio.py. No network or npm packages.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const portfolioSearch = require('./portfolio_search.cjs');
const {works, studio, cards} = JSON.parse(fs.readFileSync(0, 'utf8'));
const search = portfolioSearch(works, studio, cards);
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
    assert(video.embedUrl.startsWith('https://player.vimeo.com/video/'));
  }
  if (path === '/fr/studio/' || path === '/studio/') {
    const fr = path === '/fr/studio/';
    assert.equal(page.inLanguage, fr ? 'fr' : 'en');
    assert(body.includes(fr ? 'href="/studio/" lang="en"' : 'href="/fr/studio/" lang="fr"'));
    assert(body.includes('Bertrand Touchard'));
  }
  output[path] = {body,schema};
}
process.stdout.write(JSON.stringify(output));
