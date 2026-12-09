/* The hover preview. Pointing at a project fills a panel above the list with
   what is actually inside it, pulled from the project's own repository site so
   the pictures cannot drift from the work.

   Hover is not the only way in: focus does the same thing, so a keyboard gets
   the panel too. Where there is no hover at all, the panel keeps its resting
   montage and the cards simply behave as links.

   The set is a carousel, one picture at a time: squeezed side by side, six
   thumbnails are each too small to read. Rotation yields to the reader, the
   W3C pattern way. It stops while the pointer is over the carousel or focus is
   inside it, and the pause button stops it for good. Under reduced motion
   nothing turns by itself; the buttons still move one picture at a time. */

import { SETS, text, UC_NAMED } from './previews.js';

const REST = '__rest__';
const TURN = 4500;

/* Which embeds may run live: only where this page can answer for the address.
   On the real site the coursework is this same origin, and a build given
   VITE_UC_BASE has named the coursework it wants framed. Anywhere else, a
   local page still pointing at the production address, the still stands in:
   that address serves the embed pages only once its deployment publishes
   them, and a frame that cannot load says so in every console. */
function framable(url) {
  if (UC_NAMED) return true;
  try { return new URL(url, location.href).origin === location.origin; }
  catch { return false; }
}

const WORDS = {
  en: { prev: 'Previous picture', next: 'Next picture', pause: 'Pause', play: 'Play' },
  fr: { prev: 'Image précédente', next: 'Image suivante', pause: 'Pause', play: 'Lecture' },
};

const WEST = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.1 3.3 5.4 8l4.7 4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const EAST = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.9 3.3 10.6 8l-4.7 4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BARS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.6 4.2v7.6M10.4 4.2v7.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.6 4v8l6-4z" fill="currentColor"/></svg>';

function control(name, label, glyph) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pv-' + name;
  b.dataset[name] = '';
  b.setAttribute('aria-label', label);
  b.innerHTML = glyph;
  return b;
}

/* One carousel over one set. Everything it owns lives inside the returned
   element, so swapping sets is replacing the element and calling stop().

   A project page's own header (a panel with class "head") can go further than
   pictures: an image carrying an `embed` address is shown as that page, live,
   so the visitor uses the widget in place. The still stays in the slide as the
   no-frames fallback; the index choosers and reduced motion never frame. */
function carousel(set, words, live = false) {
  const n = set.images.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const framing = live && !calm;

  const box = document.createElement('div');
  box.className = 'pv-carousel';
  box.dataset.carousel = '';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-roledescription', 'carousel');
  box.setAttribute('aria-label', set.caption);
  box.dataset.index = '0';

  const track = document.createElement('div');
  track.className = 'pv-track';

  const frames = set.images.map(() => null);
  const slides = set.images.map((shot, i) => {
    const slide = document.createElement('div');
    slide.className = 'pv-slide';
    slide.dataset.slide = '';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${i + 1} / ${n}`);
    slide.setAttribute('aria-hidden', i ? 'true' : 'false');

    const pic = document.createElement('img');
    pic.decoding = 'async';
    // The one in view and the next one; the rest wait for their turn.
    pic.loading = i < 2 ? 'eager' : 'lazy';
    if (shot.w) { pic.width = shot.w; pic.height = shot.h; }
    pic.src = shot.src;
    pic.alt = shot.alt;
    pic.draggable = false;

    // The frame takes the picture's place; its address is given only as the
    // slide comes within one step (go below), so a carousel is never five
    // widgets loading at once. Where the address cannot be answered for
    // (framable above) the picture simply stays the picture.
    if (framing && shot.embed && framable(shot.embed)) {
      slide.dataset.embed = '';
      const frame = document.createElement('iframe');
      frame.className = 'pv-embed';
      frame.title = shot.alt;
      frame.loading = 'lazy';
      frames[i] = frame;
      slide.append(frame);
    }

    // The picture's own words travel under it, its measured result beside them.
    const note = document.createElement('p');
    note.className = 'pv-note';
    note.textContent = shot.alt;
    if (shot.result) {
      const found = document.createElement('span');
      found.className = 'pv-result';
      found.textContent = shot.result;
      note.append(found);
    }

    slide.append(pic, note);
    return slide;
  });
  track.append(...slides);
  box.append(track);
  // A live carousel is taller than its stills; the stylesheet centres the
  // arrows on whatever is showing.
  if (frames.some(Boolean)) box.dataset.live = '';

  let index = 0;
  let timer = null;
  let over = false;   // the pointer is inside
  let keen = false;   // focus is inside
  let halted = false; // the pause button was used
  let busy = false;   // the visitor is using a framed widget
  let count = null;
  let prev = null;
  let next = null;

  if (n > 1) {
    prev = control('prev', words.prev, WEST);
    next = control('next', words.next, EAST);
    const pause = control('pause', words.pause, BARS);
    pause.setAttribute('aria-pressed', 'false');
    count = document.createElement('p');
    count.className = 'pv-count';
    const foot = document.createElement('div');
    foot.className = 'pv-foot';
    foot.append(pause, count);
    box.append(prev, next, foot);

    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));
    pause.addEventListener('click', () => {
      halted = !halted;
      pause.setAttribute('aria-pressed', String(halted));
      pause.setAttribute('aria-label', halted ? words.play : words.pause);
      pause.innerHTML = halted ? PLAY : BARS;
      arm();
    });
  }

  const turning = () => n > 1 && !calm && !halted && !over && !keen && !busy;

  function arm() {
    clearInterval(timer);
    timer = turning() ? setInterval(() => go(index + 1), TURN) : null;
  }

  function go(where) {
    index = ((where % n) + n) % n;
    box.dataset.index = String(index);
    track.style.transform = `translateX(${-index * 100}%)`;
    slides.forEach((s, i) => s.setAttribute('aria-hidden', i === index ? 'false' : 'true'));
    // The slide in view and the next one are the frames worth loading.
    for (const j of [index, (index + 1) % n]) {
      if (frames[j] && !frames[j].src) frames[j].src = set.images[j].embed;
    }
    if (count) {
      count.textContent = `${index + 1} / ${n}`;
      // The picture after this one slides in next, so it should not arrive cold.
      new Image().src = set.images[(index + 1) % n].src;
    }
  }

  box.addEventListener('pointerenter', () => { over = true; arm(); });
  box.addEventListener('pointerleave', () => { over = false; arm(); });
  box.addEventListener('focusin', () => { keen = true; arm(); });
  box.addEventListener('focusout', () => { keen = false; arm(); });

  // Pointer events over a frame do not reach this document, so the frame
  // reports its own arrivals itself; focus reaches the box as focusin.
  for (const frame of frames) {
    if (!frame) continue;
    frame.addEventListener('mouseenter', () => { over = true; arm(); });
    frame.addEventListener('focus', () => { keen = true; arm(); });
  }

  // Clicking inside a frame moves the focus out of this window and onto the
  // frame: the visitor is using the widget, so the carousel stops for good.
  const engaged = () => {
    if (frames.includes(document.activeElement)) { busy = true; arm(); }
  };
  window.addEventListener('blur', engaged);

  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  });

  // A swipe moves one picture: left for the next, right for the one before.
  let x = null;
  let y = 0;
  box.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; });
  box.addEventListener('pointerup', (e) => {
    if (x === null) return;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    x = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
  });
  box.addEventListener('pointercancel', () => { x = null; });

  go(0);
  arm();

  return { box, stop: () => { clearInterval(timer); window.removeEventListener('blur', engaged); } };
}

export function mountPreview(panel, sets, restKey = REST) {
  const frame = panel.querySelector('.pv-frame');
  const cap = panel.querySelector('.pv-cap');
  const lang = document.documentElement.lang || 'en';
  const words = WORDS[lang] ?? WORDS.en;
  let current = null;
  let leaveTimer = null;
  let live = null;

  /* resolveSets hands over only src and alt, resolved for language and motion;
     the width, height, embed address and result a slide needs still come from
     the source list, which keeps the same order. */
  const full = (key) => {
    const set = sets[key];
    const raw = SETS[key];
    if (!set || !raw) return null;
    return {
      caption: set.caption,
      images: set.images.map((im, i) => {
        const one = raw.images[i] ?? {};
        return { ...im, w: one.w, h: one.h, embed: one.embed || null, result: one.result ? text(one.result, lang) : null };
      }),
    };
  };

  // Only the page's own header may frame a project live; a chooser stays stills.
  const headed = panel.classList.contains('head');

  function show(key) {
    if (key === current) return;
    const set = full(key);
    if (!set) return;
    current = key;
    if (live) live.stop();
    live = carousel(set, words, headed);
    frame.replaceChildren(live.box);
    cap.textContent = set.caption;
    panel.dataset.state = key === restKey ? 'rest' : 'active';
  }

  // Preload one set the first time it is pointed at, so the second look is instant.
  const warmed = new Set();
  function warm(key) {
    if (warmed.has(key) || !sets[key]) return;
    warmed.add(key);
    for (const shot of sets[key].images) new Image().src = shot.src;
  }

  for (const el of document.querySelectorAll('[data-preview]')) {
    const key = el.dataset.preview;
    const enter = () => { clearTimeout(leaveTimer); warm(key); show(key); };
    const leave = () => {
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => show(restKey), 260);
    };
    el.addEventListener('mouseenter', enter);
    el.addEventListener('focus', enter);
    el.addEventListener('mouseleave', leave);
    el.addEventListener('blur', leave);
  }

  show(restKey);
}
