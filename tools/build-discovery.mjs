/* dist/ -> dist/sitemap.xml and dist/robots.txt.

   The sitemap is generated rather than written by hand for the same reason the
   pages are: it has to name every page in every language it actually exists in,
   and a hand-kept list goes stale the first time a page is added. It is read
   from the built site itself, after the bundle has written it: every directory
   under dist that holds an index.html is a page, the hand-written lab pages
   included, so the sitemap can only ever equal the pages the build produced.
   Each entry carries the alternates for its own page, which is what tells a
   crawler the English and French URLs are one document rather than two
   competing ones. */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { languageBase } from '../src/templates/links.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'content');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Every page the build wrote, as a site-relative path ("/lab/collusion/", "" for the root). */
async function builtPaths (root) {
  const paths = [];
  async function walk (dir, rel) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) await walk(join(dir, entry.name), `${rel}${entry.name}/`);
      else if (entry.name === 'index.html') paths.push(rel);
    }
  }
  await walk(root, '');
  return paths;
}

/** Built paths grouped into documents: each with every language it exists in, as absolute URLs. */
function documents (site, paths) {
  const docs = new Map();
  for (const path of paths) {
    let lang = site.defaultLanguage, page = path;
    for (const l of site.languages) {
      const base = languageBase(l, site.defaultLanguage);
      if (base && path.startsWith(base)) { lang = l; page = path.slice(base.length); break; }
    }
    if (!docs.has(page)) docs.set(page, []);
    docs.get(page).push({ lang, url: `${site.origin}/${languageBase(lang, site.defaultLanguage)}${page}` });
  }
  return [...docs.values()];
}

function sitemap (site, docs) {
  const entries = docs.flatMap((urls) => {
    const defaultUrl = urls.find((u) => u.lang === site.defaultLanguage) ?? urls[0];
    const alternates = [...urls.map((u) => ({ hreflang: u.lang, href: u.url })),
                        { hreflang: 'x-default', href: defaultUrl.url }];
    return urls.map(({ url }) => [
      '  <url>',
      `    <loc>${escape(url)}</loc>`,
      ...alternates.map((a) =>
        `    <xhtml:link rel="alternate" hreflang="${escape(a.hreflang)}" href="${escape(a.href)}"/>`),
      '  </url>',
    ].join('\n'));
  });

  return ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
          '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
          ...entries, '</urlset>', ''].join('\n');
}

const robots = (site) => `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`;

export async function buildDiscovery ({ out, site, root }) {
  const docs = documents(site, await builtPaths(root));
  await writeFile(join(out, 'sitemap.xml'), sitemap(site, docs));
  await writeFile(join(out, 'robots.txt'), robots(site));
  return { urls: docs.reduce((n, urls) => n + urls.length, 0) };
}

/** The site block of content/site.json, for callers that need it. */
export async function readSite () {
  return JSON.parse(await readFile(join(CONTENT, 'site.json'), 'utf8'));
}
