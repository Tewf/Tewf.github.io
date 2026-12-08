/* Header, breadcrumb and footer, rendered once at build time.

   The old site fetched site/manifest.json and built these in the browser. Doing
   it here means the chrome is in the HTML: no fetch, no flash, and the page
   reads with JavaScript switched off rather than only mostly reading. */

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/* The three sections, the one holding this page marked as current. They replace
   the breadcrumb: no page is more than two levels deep, so the section is the
   whole of where you are. */
function nav (t, page, base) {
  const items = (t.nav ?? []).map((n) => {
    const here = page.path === n.href ? ' aria-current="page"'
      : page.path.startsWith(n.href) ? ' aria-current="true"' : '';
    return `<a href="/${base}${n.href}"${here}>${n.label}</a>`;
  });
  return `<nav class="nav" aria-label="${attr(t.navLabel)}">${items.join('')}</nav>`;
}

export function header (site, pages, page, lang, base, alternate) {
  const t = site[lang];
  const languageLink = alternate
    ? `<a class="lang" href="${attr(alternate.href)}" hreflang="${attr(alternate.lang)}" lang="${attr(alternate.lang)}" rel="alternate">${t.otherLanguageName}</a>`
    : '';
  return `
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/${base}">${t.brand}</a>
    ${nav(t, page, base)}
    <div class="spacer"></div>
    ${languageLink}
    <a class="repo" href="${attr(site.profile)}">${t.profileLabel}</a>
  </div>
</header>`;
}

export function footer (site, lang) {
  const t = site[lang];
  return `
<footer class="site-foot">
  <div class="wrap">
    <h2 class="foot-title">${t.footerTitle}</h2>
    <ul class="foot-links">${(site.contacts ?? []).map((c) =>
      `<li><a href="${attr(c.href)}">${c.label}</a></li>`).join('')}</ul>
    <p class="foot-note">${t.footerNote}<a href="${attr(site.repo)}">${t.footerLink}</a>.</p>
  </div>
</footer>`;
}
