/* ─────────────────────────────────────────────────────────────────
   screens.js — Flamboyant interactive table (layout from the V6 PSD).

   Three renderers cover the whole flow:
     • splash   — red ground, FLAMBOYANT wordmark + INÍCIO, 3D star rising
                  from the bottom.
     • menu     — burgundy ground, 3D star at top, a centered row of pills
                  threaded on a hairline, VOLTAR. Reused for both the
                  top-level menu (Vídeos / Fotos) and the Fotos submenu
                  (Plantas / Perspectivas).
     • gallery  — burgundy ground, vertical FLAMBOYANT wordmark on the left
                  rail, category title + hairline, central media frame,
                  gold prev/next chevrons, VOLTAR, 3D star peeking from the
                  right edge. Handles both images and videos by extension.

   Each renderer builds its own chrome — there is no global header/footer.
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const FLAM = (window.FLAM = window.FLAM || {});
  const { el, mountImage, clamp, isVideo, log } = FLAM.util;
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ── helpers ─────────────────────────────────────────────────── */

  function screenEl(name, children) {
    return el(`section.screen.screen--${name}`, { 'data-screen': name }, children);
  }

  function brandStar() {
    const cfg = FLAM.app.config || {};
    const src = (cfg.brand && cfg.brand.star) || 'assets/brand/star.png';
    return el('img.star-img', { src, alt: '', draggable: 'false' });
  }

  function brandName() {
    const cfg = FLAM.app.config || {};
    return (cfg.brand && cfg.brand.name) || 'FLAMBOYANT';
  }

  // Pill button. `action` is the delegated data-action; extra data-* via attrs.
  function pill(label, action, attrs = {}) {
    return el('button.pill', Object.assign({ 'data-action': action }, attrs), String(label).toUpperCase());
  }

  // Bottom-right VOLTAR control, threaded on a footer hairline.
  function footerBack() {
    return el('footer.foot', {}, [
      el('div.foot__line'),
      pill('Voltar', 'back'),
    ]);
  }

  // Inline chevron glyph wrapped in a circle (gallery prev/next).
  function chevronCircle(dir) {
    const wrap = el('div.chevron-circle');
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const circle = document.createElementNS(SVGNS, 'circle');
    circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '10');
    svg.appendChild(circle);
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', dir === 'left' ? 'M14 8 L10 12 L14 16' : 'M10 8 L14 12 L10 16');
    svg.appendChild(path);
    wrap.appendChild(svg);
    return wrap;
  }

  function bailToMenu(reason) {
    log('screens', reason, '→ menu');
    setTimeout(() => FLAM.router.reset(), 360);
  }

  // Fallback display title from a file path (used when an asset is a plain
  // string with no explicit title). Prefer titles set in config.json.
  function titleFromSrc(src) {
    const base = String(src || '').split('/').pop().replace(/\.[^.]+$/, '');
    return base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ════════════════════════════════════════════════════════════════
     splash — red ground, wordmark + INÍCIO, star rising from bottom
     ══════════════════════════════════════════════════════════════ */
  function renderSplash() {
    return screenEl('splash', [
      el('div.splash__head', {}, [
        el('h1.wordmark', {}, brandName()),
        el('div.splash__cta', {}, [pill('Início', 'start')]),
      ]),
      el('div.splash__star', {}, [brandStar()]),
    ]);
  }

  /* ════════════════════════════════════════════════════════════════
     menu / submenu — star at top + pill row threaded on a hairline
       params: { path?: string[] }   (absent → top-level menu)
     ══════════════════════════════════════════════════════════════ */
  function renderMenu(params) {
    const cfg = FLAM.app.config || {};
    const path = Array.isArray(params && params.path) ? params.path : [];

    let items, basePath;
    if (path.length === 0) {
      items = cfg.menu || [];
      basePath = [];
    } else {
      const node = FLAM.app.resolveNode(path);
      if (!node || node.type !== 'submenu' || !Array.isArray(node.items)) {
        bailToMenu(`bad submenu path ${path.join('/')}`);
        return screenEl('menu', []);
      }
      items = node.items;
      basePath = path;
    }

    // Build a centered rail: line — pill — line — pill — … — line.
    const rail = el('div.pill-rail');
    rail.appendChild(el('span.pill-rail__line'));
    items.forEach((it, i) => {
      if (i > 0) rail.appendChild(el('span.pill-rail__line.pill-rail__line--mid'));
      rail.appendChild(
        pill(it.label, 'open', { 'data-path': basePath.concat(it.id).join('/') })
      );
    });
    rail.appendChild(el('span.pill-rail__line'));

    return screenEl('menu', [
      el('div.menu__star', {}, [brandStar()]),
      el('div.menu__body', {}, [rail]),
      footerBack(),
    ]);
  }

  /* ════════════════════════════════════════════════════════════════
     gallery — left vertical wordmark, title + hairline, media frame,
               gold chevrons, VOLTAR, star peeking from the right.
       params: { path: string[], index?: number }
     ══════════════════════════════════════════════════════════════ */
  function renderGallery(params) {
    const path = Array.isArray(params && params.path) ? params.path : [];
    const node = FLAM.app.resolveNode(path);
    if (!node || (node.type !== 'gallery' && node.type !== 'video')) {
      bailToMenu(`bad gallery path ${path.join('/')}`);
      return screenEl('gallery', []);
    }

    // Normalize assets to { src, title }. Each gallery title reflects the
    // current file's name so the visitor knows what they're looking at.
    const rawAssets = Array.isArray(node.assets) ? node.assets : (node.src ? [node.src] : []);
    const items = rawAssets.map((a) =>
      typeof a === 'string' ? { src: a, title: titleFromSrc(a) }
                            : { src: a.src, title: a.title || titleFromSrc(a.src) }
    );
    const srcs = items.map((it) => it.src);
    let idx = clamp(Number(params.index) || 0, 0, Math.max(0, srcs.length - 1));

    const stage = el('div.media__stage');
    const counter = el('div.media__counter');
    const titleEl = el('h2.gallery__title', {}, node.label || '');
    const pad2 = (n) => String(n).padStart(2, '0');
    const SLOT_FADE_MS = 200;

    function placeholder() {
      return el('div.media__placeholder', {}, [
        el('span.media__placeholder-label', {}, 'CONTEÚDO EM BREVE'),
      ]);
    }

    function buildSlot(i) {
      const slot = el('div.media__slot');
      if (!srcs.length) { slot.appendChild(placeholder()); return slot; }
      const url = srcs[i];
      let media;
      if (isVideo(url)) {
        media = el('video.media__video', {
          src: url, controls: 'controls', playsinline: 'playsinline',
          preload: 'metadata', 'data-idx': String(i),
        });
        media.autoplay = true;        // launcher passes --autoplay-policy
        media.muted = false;
      } else {
        media = el('img.media__img', { src: url, alt: '', draggable: 'false' });
      }
      media.addEventListener('error', () => {
        slot.innerHTML = '';
        slot.appendChild(placeholder());
      });
      slot.appendChild(media);
      return slot;
    }

    function show(i) {
      idx = srcs.length ? ((i % srcs.length) + srcs.length) % srcs.length : 0;
      // pause any outgoing video so audio doesn't bleed across slides
      stage.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch (e) {} });
      const slot = buildSlot(idx);
      const outgoing = Array.from(stage.querySelectorAll('.media__slot:not(.is-leaving)'));
      stage.appendChild(slot);
      slot.offsetHeight;
      slot.classList.add('is-active');
      outgoing.forEach((o) => o.classList.add('is-leaving'));
      setTimeout(() => outgoing.forEach((o) => { if (o.parentNode) o.remove(); }), SLOT_FADE_MS + 40);
      counter.textContent = srcs.length ? `${pad2(idx + 1)} / ${pad2(srcs.length)}` : '';
      titleEl.textContent = srcs.length ? (items[idx].title || '') : (node.label || '');
    }

    const prev = el('button.media-nav.media-nav--prev',
      { 'aria-label': 'Anterior', onClick: () => show(idx - 1) }, chevronCircle('left'));
    const next = el('button.media-nav.media-nav--next',
      { 'aria-label': 'Próximo', onClick: () => show(idx + 1) }, chevronCircle('right'));
    if (srcs.length <= 1) { prev.classList.add('is-hidden'); next.classList.add('is-hidden'); counter.classList.add('is-hidden'); }

    const scr = screenEl('gallery', [
      el('div.side-wordmark', {}, el('span.side-wordmark__text', {}, brandName())),
      el('div.gallery__star', {}, [brandStar()]),
      el('div.gallery__body', {}, [
        el('div.gallery__head', {}, [
          titleEl,
          el('div.gallery__rule'),
        ]),
        el('div.media', {}, [
          el('div.media__frame', {}, [stage]),
          el('div.media__nav', {}, [prev, counter, next]),
        ]),
      ]),
      footerBack(),
    ]);

    queueMicrotask(() => show(idx));

    // Exposed for keyboard (← / →) navigation during dev.
    scr._galleryStep = (delta) => show(idx + delta);

    return scr;
  }

  /* ── registry ────────────────────────────────────────────────── */
  const REGISTRY = {
    'splash':  { render: renderSplash  },
    'menu':    { render: renderMenu    },
    'submenu': { render: renderMenu    },  // same layout, different node level
    'gallery': { render: renderGallery },
  };

  function build(name, params = {}) {
    const entry = REGISTRY[name];
    if (!entry) throw new Error(`[screens] no renderer for "${name}"`);
    return entry.render(params);
  }

  function meta(name) { return REGISTRY[name] || null; }

  FLAM.screens = { build, meta };
})();
