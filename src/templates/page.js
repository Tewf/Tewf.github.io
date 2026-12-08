/* One page, in one language: chrome around rendered blocks, inside the shell. */

import { document } from './document.js';
import { header, footer } from './chrome.js';
import { renderBlocks } from './blocks.js';
import { languageBase } from './links.js';

/** Every language this page exists in, default language first. */
function translations (site, page) {
  return site.languages
    .filter((l) => page[l])
    .sort((a, b) => (a === site.defaultLanguage ? -1 : b === site.defaultLanguage ? 1 : 0))
    .map((l) => ({ lang: l, path: `/${languageBase(l, site.defaultLanguage)}${page.path}` }));
}

/* Structured data for the home page only: a ProfilePage whose subject is the
   person (schema.org/ProfilePage, Google's profile-page guide). It states what
   the page itself shows, nothing more: name, the university, the two links. */
function profile (site, lang, content, canonical) {
  const t = site[lang];
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: site.origin + canonical,
    inLanguage: lang,
    mainEntity: {
      '@type': 'Person',
      name: t.brand,
      url: site.origin + '/',
      description: content.description,
      affiliation: { '@type': 'CollegeOrUniversity', name: 'Université Grenoble Alpes' },
      sameAs: site.contacts.map((c) => c.href).filter((h) => h.startsWith('https://')),
    },
  };
}

export function renderPage ({ site, pages, page, lang }) {
  const base = languageBase(lang, site.defaultLanguage);
  const content = page[lang];
  const links = translations(site, page);

  const other = links.find((l) => l.lang !== lang);
  const alternate = other && { lang: other.lang, href: other.path };

  const body = [
    header(site, pages, page, lang, base, alternate),
    `<main class="wrap">\n${renderBlocks(content.blocks, { base, lang, slug: page.path })}\n</main>`,
    footer(site, lang),
  ].join('\n');

  return document({
    site,
    lang,
    title: page.path === '' ? content.title : `${content.title} | ${site[lang].brand}`,
    description: content.description,
    canonical: `/${base}${page.path}`,
    links,
    body,
    ogAlt: site[lang].ogAlt,
    jsonld: page.path === '' ? profile(site, lang, content, `/${base}`) : null,
  });
}
