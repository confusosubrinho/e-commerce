import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const output = path.resolve('dist');
const manifest = JSON.parse(fs.readFileSync(path.join(output, 'seo-manifest.json'), 'utf8'));
const sitemap = new JSDOM(fs.readFileSync(path.join(output, 'sitemap.xml'), 'utf8'), { contentType: 'application/xml' });
const locations = [...sitemap.window.document.querySelectorAll('loc')].map((node) => node.textContent);
assert.equal(new Set(locations).size, manifest.paths.length, 'Sitemap e documentos devem conter as mesmas URLs');
for (const route of manifest.paths) {
  const file = path.join(output, route === '/' ? '' : route.slice(1), 'index.html');
  const dom = new JSDOM(fs.readFileSync(file, 'utf8'));
  const doc = dom.window.document;
  const url = 'https://vanessalimashoes.com.br' + route;
  assert.equal(doc.querySelectorAll('title').length, 1, route + ': título único');
  assert.equal(doc.querySelectorAll('h1').length, 1, route + ': H1 único');
  assert.ok(doc.querySelector('main')?.textContent.trim().length > 30, route + ': conteúdo sem JavaScript');
  assert.equal(doc.querySelectorAll('link[rel="canonical"]').length, 1, route + ': canonical único');
  assert.equal(doc.querySelector('link[rel="canonical"]').href, url, route + ': canonical correto');
  assert.ok(locations.includes(url), route + ': presente no sitemap');
  assert.ok(doc.querySelector('meta[name="robots"]').content.startsWith('index,'), route + ': indexável');
  assert.equal(doc.querySelectorAll('meta[property="og:title"]').length, 1, route + ': OG único');
  const schemas = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
  assert.ok(schemas.some((s) => s['@type'] === 'OnlineStore'), route + ': identidade');
  if (route.startsWith('/produto/')) {
    assert.ok(schemas.some((s) => s['@type'] === 'Product' && s.offers?.price), route + ': preço estruturado');
    assert.ok(schemas.some((s) => s['@type'] === 'BreadcrumbList'), route + ': breadcrumb');
  }
  dom.window.close();
}
const errorDoc = new JSDOM(fs.readFileSync(path.join(output, '404.html'), 'utf8'));
assert.ok(errorDoc.window.document.querySelector('meta[name="robots"]').content.startsWith('noindex'));
errorDoc.window.close();
sitemap.window.close();
console.log(`SEO: ${manifest.paths.length} documentos e sitemap validados; 404 com noindex.`);
