/* One renderer per content block type. Each returns a fragment of HTML and
   knows nothing about the page around it.

   The two interactive pieces, the hover preview and the charts, are emitted as
   plain markup carrying their configuration in data attributes; src/main.js
   finds them and mounts them. No page carries an inline script. */

import { resolve, resolveInHtml } from './links.js';
import { SETS, text } from '../scripts/previews.js';
import { readFileSync } from 'node:fs';

const attr = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* The opening. `lines` sets the name at display scale, one line each, the way
   the reference does; without it the title is an ordinary heading, which is what
   every page except the home page wants.

   Nothing sits above the heading. The course and the university are real
   information the audience needs, so they are the first sentence underneath
   rather than a label announcing the name. */
const hero = (b, ctx) => `
  <section class="hero${b.lines ? ' home' : ''}" id="opening">
    <div class="hero-id">
    ${b.lines
      ? `<h1 class="stacked">${b.lines.map((line, i) =>
          `<span class="line${i ? ' dim' : ''}">${line}</span>`).join('')}</h1>`
      : `<h1${ctx.slug ? vtName(ctx.slug) : ''}>${b.title}</h1>`}
    <p class="lede">${b.lede}</p>
    ${b.actions ? `<p class="actions">${b.actions.map((a, i) =>
      `<a class="btn${i ? '' : ' primary'}" href="${attr(resolve(a.href, ctx.base))}">${a.label}</a>`).join('')}</p>` : ''}
    </div>
    ${b.now ? now(b.now, ctx) : ''}
  </section>`;

/* What is true this term, beside the name: where he studies, what he is looking
   for, and the three ways to reach him. A heading rather than a label, so it is
   a small section of its own and not a kicker above anything. */
const now = (n, ctx) => `
  <aside class="now" aria-labelledby="now-h">
    <h2 id="now-h">${n.title}</h2>
    ${n.lines.map((l) => `<p>${resolveInHtml(l, ctx.base)}</p>`).join('')}
    <ul class="now-links">${n.links.map((l) =>
      `<li><a href="${attr(l.href)}">${l.label}</a></li>`).join('')}</ul>
  </aside>`;

/* The index: every project as one row, its measured result beside its name.
   The result and the picture are not written here: they are the first pin of
   that project in src/scripts/previews.js that carries a result, so the index
   cannot say a number the board does not already show and source.

   The pictures sit in the markup, so without JavaScript every row still has
   one. Where the pointer can hover, CSS shows only the row being pointed at, in
   a viewer column to the right; elsewhere each row keeps a small thumbnail. */
const byRank = (one, other) =>
  (one.still ? 0 : 1) - (other.still ? 0 : 1) || (one.lead ?? Infinity) - (other.lead ?? Infinity);
const asset = (s) => (s.startsWith('http') ? s : '/site/' + s);

/* The name a row's title shares with the title of the page it opens, so a
   browser that supports cross-document view transitions moves the one into the
   other on navigation. It is the last path segment, which both sides know. */
const vtName = (path) => {
  const slug = String(path).split('/').filter(Boolean).pop();
  return slug ? ` style="view-transition-name: t-${attr(slug)}"` : '';
};

const index = (b, ctx) => `
  <section class="index" aria-labelledby="index-h">
    <h2 id="index-h">${b.title}</h2>
    <ul class="rows">${b.projects.map((p) => {
      const images = (SETS[p.key]?.images ?? []).slice().sort(byRank);
      const thumb = images[0];
      const measured = images.find((i) => i.result);
      return `
      <li class="row">
        <a href="${attr(resolve(p.href, ctx.base))}">
          <span class="r-name">
            <span class="r-title"${vtName(p.href)}>${p.title}</span>
            <span class="r-line">${p.line}</span>
          </span>
          ${measured ? `<span class="r-result">${text(measured.result, ctx.lang)}</span>` : '<span class="r-result"></span>'}
          <span class="r-where">${p.where}<span class="r-when">${p.when}</span></span>
          ${thumb ? `<img class="r-thumb" src="${attr(asset(thumb.still ?? thumb.src))}"
               ${thumb.still ? `data-motion="${attr(asset(thumb.src))}"` : ''}
               ${thumb.w ? `width="${attr(thumb.w)}" height="${attr(thumb.h)}"` : ''}
               alt="" loading="lazy" decoding="async">` : ''}
        </a>
      </li>`;
    }).join('')}
    </ul>
  </section>`;

// mode "head": the panel is this project's own header, static and at full
// strength. mode "chooser": it sits above a list and previews whatever is
// pointed at, so it rests on the site-wide montage.
const preview = (b) => `
  <div class="preview${b.mode === 'head' ? ' head' : ''}" data-state="rest"
       data-preview-panel${b.key ? ` data-preview-rest="${attr(b.key)}"` : ''}>
    <div class="pv-frame"></div>
    <p class="pv-cap"></p>
  </div>`;

const cards = (b, ctx) => `
  <div class="cards">${b.items.map((c) => `
    <a class="card" href="${attr(resolve(c.href, ctx.base))}"${c.preview ? ` data-preview="${attr(c.preview)}"` : ''}>
      <span class="tag">${c.tag}</span>
      <span class="t">${c.title}</span>
      <span class="d">${c.desc}</span>
    </a>`).join('')}
  </div>`;

/* A chart is drawn by script, so with JavaScript off the figure is an empty box
   and the number it carried is simply gone. The same rows go out as a table
   inside <noscript>. It has no header row on purpose: `beforeAfter` is used for
   before and after in one place and for silent against spoken in another, so a
   column called "before" would assert something the data does not say. The
   figcaption carries the meaning either way. */
const chartRows = (chart) => {
  if (chart.kind === 'beforeAfter') return chart.rows.map((r) => [r.label, r.from, r.to]);
  if (chart.kind === 'logBars') return chart.rows.map((r) => [r.label, r.display ?? r.value]);
  /* The tree's fallback is the trace itself, one row per event, which is what
     the picture is a reading of. A reader without JavaScript gets the run rather
     than a caption describing a box they cannot see. */
  if (chart.kind === 'searchTree') {
    return chart.trace.events.map((e) => [
      e.t, e.op, e.ids[0],
      Object.entries(e.attrs ?? {}).filter(([, v]) => v !== null)
        .map(([k, v]) => `${k} ${v}`).join(', ')]);
  }
  return null;
};

const chartTable = (chart) => {
  const rows = chartRows(chart);
  if (!rows) return '';
  const cells = (row) => row
    .map((cell, i) => `<td${i ? ' class="n"' : ''}>${attr(cell)}</td>`).join('');
  return `<noscript><div class="tw"><table><tbody>${
    rows.map((row) => `<tr>${cells(row)}</tr>`).join('')}</tbody></table></div></noscript>`;
};

const figure = (b) => `
  <figure>
    <div class="chart" data-chart="${attr(JSON.stringify(b.chart))}"></div>
    ${chartTable(b.chart)}
    <figcaption>${b.caption}</figcaption>
  </figure>`;

const caveat = (b) => `
  <div class="caveat">
    <h3>${b.title}</h3>
    <p>${b.html}</p>
  </div>`;

/* The board. Pins come from src/scripts/previews.js, which is the one list of
   what each project shows, so the board and the hover previews cannot disagree.
   Most pins are served from the project's own published site, which is what
   keeps a picture here from outliving the work it depicts.

   A loop of the agent actually playing says more than any still, so the animated
   pins lead the board. The markup ships the *still* and carries the animation in
   `data-motion`; src/main.js upgrades it only when the visitor has not asked for
   reduced motion. Shipping it the other way round meant an animated WebP that
   kept looping under `prefers-reduced-motion: reduce`, because no CSS rule stops
   an animated image playing. The side effect is the honest one: with JavaScript
   off the board is twelve stills rather than twelve moving things.

   The image carries `alt=""` because the description it would have announced is
   the visible caption right under it, inside the same link. Repeating it would
   make a screen reader say the whole thing twice per pin. */
const board = (b, ctx) => {

  // Moving first, across projects rather than within them: the board is filled
  // column by column, so grouping by project buries three of the four loops at
  // the bottom of a column where the first screen never reaches them. After
  // those, `lead` from previews.js decides which stills earn the top.
  const rank = (pin) => (pin.still ? 0 : 1);
  const pins = b.projects
    // `board: false` keeps a picture to its project's own carousel: a screen of
    // a live widget explains itself there, not among the board's pictures.
    .flatMap((p) => (SETS[p.key]?.images ?? []).filter((image) => image.board !== false)
      .map((image) => ({ ...image, project: p })))
    .sort((one, other) =>
      rank(one) - rank(other) || (one.lead ?? Infinity) - (other.lead ?? Infinity));

  return `
  ${b.title ? `<h2 class="board-h">${b.title}</h2>` : ''}
  <ul class="board" id="board">${pins.map((pin, i) => `
    <li class="pin">
      <a href="${attr(resolve(pin.project.href, ctx.base))}">
        <img src="${attr(asset(pin.still ?? pin.src))}"
             ${pin.still ? `data-motion="${attr(asset(pin.src))}"` : ''}
             ${pin.w ? `width="${attr(pin.w)}" height="${attr(pin.h)}"` : ''}
             alt="" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">
        <span class="pin-face">
          <span class="pin-what">${text(pin.alt, ctx.lang)}</span>
          ${pin.result ? `<span class="pin-result">${text(pin.result, ctx.lang)}</span>` : ''}
          <span class="pin-where">${pin.project.title}</span>
        </span>
      </a>
    </li>`).join('')}
  </ul>`;
};

/* Pull requests to other people's projects, from content/contributions.json,
   which tools/contributions.mjs refreshes from GitHub before each deploy. The
   page states nothing about them that the list does not hold, so it grows with
   the work instead of being rewritten each time. */
const CONTRIBUTIONS = JSON.parse(readFileSync(new URL('../../content/contributions.json', import.meta.url), 'utf8'));

const contributions = (b, ctx) => {
  if (!CONTRIBUTIONS.length) return '';
  const date = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString(ctx.lang, { year: 'numeric', month: 'long', timeZone: 'UTC' });
  return `
  <section class="contrib" aria-labelledby="contrib-h">
    <h2 id="contrib-h">${b.title}</h2>
    <p class="contrib-lede">${b.lede}</p>
    <ul class="contrib-list">${CONTRIBUTIONS.map((c) => `
      <li>
        <a href="${attr(c.url)}">
          <span class="c-repo">${attr(c.repo)}</span>
          <span class="c-title">${attr(c.title)}</span>
          <span class="c-state">${c.state === 'merged' ? b.merged : b.open}, ${date(c.date)}</span>
        </a>
      </li>`).join('')}
    </ul>
  </section>`;
};

const RENDERERS = {
  contributions,
  hero,
  index,
  board,
  preview,
  cards,
  figure,
  caveat,
  heading: (b) => `<h2>${b.text}</h2>`,
  prose: (b, ctx) => `<p>${resolveInHtml(b.html, ctx.base)}</p>`,
  meta: (b) => `<p class="meta">${b.html}</p>`,
  html: (b, ctx) => resolveInHtml(b.html, ctx.base),
  showcase: (b, ctx) => `
  <section class="showcase">
    ${preview({ ...b.preview, mode: b.preview?.mode ?? 'chooser' })}
    ${renderBlocks(b.blocks, ctx)}
  </section>`,
};

export function renderBlocks (blocks, ctx) {
  return blocks.map((b) => {
    const render = RENDERERS[b.type];
    if (!render) throw new Error(`Unknown block type "${b.type}"`);
    return render(b, ctx);
  }).join('\n');
}
