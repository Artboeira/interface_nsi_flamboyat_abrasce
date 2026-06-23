/* ─────────────────────────────────────────────────────────────────
   app.js — bootstrap + global state (Flamboyant interactive table).

   • loads config.json
   • starts the router on the splash screen
   • wires the single delegated tap handler (data-action="…")
   • runs the idle timeout → back to splash

   Content tree is shallow (single brand, no hub/sub-brands):
     menu → [ Vídeos (gallery) , Fotos (submenu) → Plantas / Perspectivas (gallery) ]
   Nodes are addressed by a `path` of ids, e.g. ['fotos','plantas'].

   Stage scaling is CSS-only: :root font-size = 100vh / 108 so 1rem =
   1% of viewport height — identical at 1080-tall, proportional elsewhere.
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const FLAM = (window.FLAM = window.FLAM || {});
  const { fetchJSON, log } = FLAM.util;

  const state = {
    config: null,
    idleMs: 420000,
  };

  // expose live config under FLAM.app.config (screens/router read it)
  FLAM.app = {
    get config() { return state.config; },
    get idleMs() { return state.idleMs; },
    resolveNode,
  };

  /* ── config lookups ─────────────────────────────────────────────── */
  // Walk the menu tree by an id path. Returns the addressed node, or null.
  function resolveNode(path) {
    const ids = Array.isArray(path) ? path : String(path || '').split('/').filter(Boolean);
    let list = (state.config && state.config.menu) || [];
    let node = null;
    for (const id of ids) {
      node = (list || []).find((n) => n.id === id) || null;
      if (!node) return null;
      list = node.items || [];
    }
    return node;
  }

  // Navigate only if the target screen actually has a renderer registered.
  function goScreen(screen, params) {
    if (!FLAM.screens.meta(screen)) { log('app', `screen "${screen}" not implemented — ignoring`); return; }
    FLAM.router.navigate(screen, params);
  }

  // Open a node addressed by `path`: a submenu branches, anything else
  // (gallery / video) opens the media gallery.
  function openPath(path) {
    const ids = Array.isArray(path) ? path : String(path || '').split('/').filter(Boolean);
    const node = resolveNode(ids);
    if (!node) { log('app', `unknown path ${ids.join('/')}`); return; }
    switch (node.type) {
      case 'submenu': goScreen('submenu', { path: ids }); break;
      case 'gallery':
      case 'video':   goScreen('gallery', { path: ids, index: 0 }); break;
      default:        log('app', `node "${ids.join('/')}" has unhandled type "${node.type}"`);
    }
  }

  /* ── delegated tap handling ─────────────────────────────────────── */
  function onTap(ev) {
    const target = ev.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    switch (action) {
      case 'start':
        FLAM.router.navigate('menu');
        break;
      case 'open': {
        const path = target.getAttribute('data-path');
        if (path) openPath(path);
        break;
      }
      case 'back':
        FLAM.router.back();
        break;
      default:
        log('app', 'unhandled action:', action);
    }
  }

  // keyboard parity for desktop dev — never reaches the kiosk (no keyboard).
  // Esc/Backspace = back; ←/→ = step a gallery prev/next.
  function onKey(ev) {
    if (ev.key === 'Escape' || ev.key === 'Backspace') {
      ev.preventDefault();
      FLAM.router.back();
      return;
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      const cur = FLAM.router.current();
      if (!cur || cur.screen !== 'gallery') return;
      const scr = document.querySelector('.screen--gallery.is-active');
      if (scr && typeof scr._galleryStep === 'function') {
        ev.preventDefault();
        scr._galleryStep(ev.key === 'ArrowLeft' ? -1 : 1);
      }
    }
  }

  /* ── idle timeout ───────────────────────────────────────────────── */
  let idleTimer = null;
  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      const cur = FLAM.router.current();
      if (cur && cur.screen !== 'splash') {
        log('app', `idle ${state.idleMs}ms → splash`);
        FLAM.router.reset();
      } else {
        armIdle(); // already on splash; keep watching
      }
    }, state.idleMs);
  }
  function bumpIdle() { armIdle(); }

  /* ── boot ───────────────────────────────────────────────────────── */
  async function boot() {
    try {
      state.config = await fetchJSON('config.json');
    } catch (e) {
      console.error('[app] could not load config.json — aborting', e);
      document.getElementById('screen-root').innerHTML =
        '<section class="screen is-active" style="align-items:center;justify-content:center;color:var(--fl-cream);font-family:var(--fl-font-display)">CONFIG.JSON NÃO ENCONTRADO</section>';
      return;
    }

    if (typeof state.config.idleTimeoutMs === 'number') state.idleMs = state.config.idleTimeoutMs;

    const qs = new URLSearchParams(location.search);

    // Kiosk mode → hides the cursor (CSS) so a stray pointer doesn't linger
    // on the totem. Triggered by `?kiosk=1` (launcher) or `"kiosk": true`.
    if (qs.has('kiosk') || state.config.kiosk === true) {
      document.body.setAttribute('data-kiosk', '');
      log('app', 'kiosk mode active');
    }

    // global wiring
    document.addEventListener('click', onTap);
    document.addEventListener('keydown', onKey);
    ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach((evt) =>
      document.addEventListener(evt, bumpIdle, { passive: true })
    );

    log('app', `config loaded — ${state.config.menu ? state.config.menu.length : 0} menu items, idle ${state.idleMs}ms`);

    // Dev hook: `?screen=menu` / `?screen=gallery&path=fotos/plantas` boots
    // straight into a screen for design QA. No effect in normal kiosk use.
    const devScreen = qs.get('screen');
    if (devScreen && FLAM.screens.meta(devScreen)) {
      const p = qs.get('path');
      const params = p ? { path: p.split('/').filter(Boolean), index: 0 } : {};
      await FLAM.router.start(devScreen, params);
    } else {
      await FLAM.router.start('splash');
    }
    armIdle();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
