/* Keep native documents and their lifecycle; animate only the hand-off. */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Let the browser composite the two documents without delaying the link.
  const crossDocument = 'onpagereveal' in window && 'onpageswap' in window;
  if (crossDocument) {
    function skipTransition(transition) {
      if (!transition) return;
      // A deliberate skip (e.g. Back after Escape) rejects the ready promise.
      transition.ready.catch(() => {});
      transition.skipTransition();
    }
    window.addEventListener('pageswap', event => {
      if (instant() || root.hasAttribute('data-edge-about')) skipTransition(event.viewTransition);
    });
    window.addEventListener('pagereveal', event => {
      if (reduced.matches || root.dataset.routeEnter) skipTransition(event.viewTransition);
    });
  }
  const documents = new Map();
  const resources = new Map();
  const entryKey = 'studio-route-entry';
  const maxDocuments = 6;
  const maxConcurrent = 2;
  const maxDocumentBytes = 1024 * 1024;
  let requests = 0;
  let activeRequests = 0;
  let turn = 0;
  let departure;
  let hoverTimer;
  const main = () => document.getElementById('main-content');
  const instant = () => reduced.matches || root.dataset.input === 'keyboard';

  function destination(anchor) {
    if (!anchor || anchor.hasAttribute('download') || anchor.hasAttribute('data-no-transition') || (anchor.target && anchor.target !== '_self')) return;
    let url;
    try { url = new URL(anchor.href, location.href); } catch { return; }
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (!url.pathname.endsWith('/') && !url.pathname.endsWith('.html')) return;
    return url;
  }
  const galleryPath = '/photography/';
  function previousIsGallery() {
    const nav = window.navigation;
    const previous = nav?.currentEntry
      ? nav.entries()[nav.currentEntry.index - 1]?.url
      : !location.hash && window.history.length > 1 && document.referrer;
    return previous && previous.split(/[?#]/, 1)[0] === location.origin + galleryPath;
  }

  // Store the cover's position on this history entry only. Rotation can change
  // both the number of columns and the height of the preceding photographs.
  if (location.pathname === galleryPath) {
    window.addEventListener('pageshow', () => {
      const {studioCover, ...state} = window.history.state || {};
      if (!studioCover) return;
      window.history.replaceState(state, '');
      const cover = [...document.querySelectorAll('.album-list .album-cover')]
        .find(link => link.pathname === studioCover.path);
      if (!cover) return;
      requestAnimationFrame(() => {
        const delta = cover.getBoundingClientRect().top - studioCover.top * innerHeight;
        if (Math.abs(delta) > 1) window.scrollBy({top: delta, behavior: 'instant'});
      });
    });
  }

  function prefetchStyle(href) {
    if (!href || resources.size >= 8) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/assets/studio/') || resources.has(url.href)) return;
    if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(el => el.href === url.href)) return;
    const link = document.createElement('link');
    // Speculation stays low priority; it must not compete with current-page art.
    link.rel = 'prefetch'; link.as = 'style'; link.href = url.href;
    resources.set(url.href, link);
    document.head.append(link);
  }
  async function readDocument(response, controller) {
    if (!response.body?.getReader || typeof TextDecoder === 'undefined') {
      // Without a streaming bound, leave this link to native navigation.
      controller.abort();
      return '';
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    const parts = [];
    try {
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxDocumentBytes) {
          controller.abort();
          reader.cancel().catch(() => {});
          return '';
        }
        parts.push(decoder.decode(value, {stream: true}));
      }
      parts.push(decoder.decode());
      return parts.join('');
    } finally { reader.releaseLock(); }
  }
  function warm(url) {
    const key = url.pathname + url.search;
    if (documents.has(key)) return documents.get(key).promise;
    if (!canSpeculate() || requests >= maxDocuments || activeRequests >= maxConcurrent || typeof AbortController === 'undefined') return Promise.resolve(false);
    const controller = new AbortController();
    const entry = {ready: false, controller};
    requests++;
    activeRequests++;
    const timeout = setTimeout(() => controller.abort(), 5000);
    entry.promise = fetch(url.href, {credentials: 'same-origin', mode: 'same-origin', priority: 'low', signal: controller.signal}).then(async response => {
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html') ||
          Number(response.headers.get('content-length')) > maxDocumentBytes ||
          (response.url && new URL(response.url).origin !== location.origin)) {
        controller.abort();
        return false;
      }
      const html = await readDocument(response, controller);
      if (html.length > maxDocumentBytes || !html.includes('studio-site') || controller.signal.aborted) return false;
      // A template is inert: examining a head never downloads body images/media.
      const template = document.createElement('template');
      template.innerHTML = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
      for (const style of template.content.querySelectorAll('link[rel="stylesheet"]')) prefetchStyle(style.getAttribute('href'));
      entry.ready = true;
      return true;
    }).catch(() => false).finally(() => {
      clearTimeout(timeout);
      activeRequests--;
      // A failed or timed-out request may retry on a later, explicit approach.
      if (!entry.ready) {
        controller.abort();
        if (documents.get(key) === entry) documents.delete(key);
      }
    });
    documents.set(key, entry);
    return entry.promise;
  }
  window.StudioNavigation = {warmAbout: () => warm(new URL('/about/', location.href))};
  function canSpeculate() {
    const connection = navigator.connection;
    return !document.hidden && (!connection || (!connection.saveData && !/^(slow-2g|2g|3g)$/.test(connection.effectiveType)));
  }
  function approach(event) {
    const anchor = event.target.closest?.('a[href]');
    // Moving between a link's icon and label is still the same hover intent.
    if (anchor?.contains(event.relatedTarget)) return;
    const url = destination(anchor);
    clearTimeout(hoverTimer);
    if (!url || !canSpeculate()) return;
    hoverTimer = setTimeout(() => warm(url), event.type === 'focusin' ? 0 : 90);
  }
  document.addEventListener('pointerover', approach, {passive: true});
  document.addEventListener('focusin', approach);
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = destination(event.target.closest?.('a[href]'));
    if (url) warm(url);
  }, {passive: true});
  document.addEventListener('pointerout', event => {
    if (event.target.closest?.('a[href]') && !event.target.closest('a[href]').contains(event.relatedTarget)) clearTimeout(hoverTimer);
  }, {passive: true});

  function reset() {
    turn++;
    departure?.cancel(); departure = null;
    delete root.dataset.routeLeaving;
    delete root.dataset.routePending;
    delete root.dataset.routeEnter;
  }
  function stopSpeculation() {
    clearTimeout(hoverTimer);
    documents.forEach(entry => { if (!entry.ready) entry.controller.abort(); });
  }
  document.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.('a[href]');
    const url = destination(anchor);
    if (!url) return;
    if (url.pathname === galleryPath && !url.search && !url.hash &&
        document.querySelector('.album-heading') && previousIsGallery()) {
      event.preventDefault();
      window.history.back();
      return;
    }
    if (location.pathname === galleryPath && anchor.matches('.album-list .album-cover')) {
      const studioCover = {path: url.pathname, top: anchor.getBoundingClientRect().top / innerHeight};
      try { window.history.replaceState({...window.history.state, studioCover}, ''); } catch {}
    }
    const about = url.pathname === '/about/';
    const edgeAbout = about && root.hasAttribute('data-edge-about');
    function rememberAboutEntry() {
      if (!about) return;
      try {
        if (edgeAbout) sessionStorage.setItem('studio-edge-about', String(Date.now()));
        else sessionStorage.removeItem('studio-edge-about');
      } catch {}
    }
    if (edgeAbout) {
      // The edge recognizer has finished its own departure, warm or cold.
      rememberAboutEntry();
      try { sessionStorage.setItem(entryKey, JSON.stringify({path:url.pathname, at:Date.now(), edge:'forward'})); } catch {}
      return;
    }
    // A tap on a cold/slow link is ordinary native navigation. In particular,
    // never delay it for an HTML fetch, speculative CSS, or a decorative asset.
    if (crossDocument || instant() || !main()?.animate || !documents.get(url.pathname + url.search)?.ready) {
      reset();
      rememberAboutEntry();
      return;
    }
    event.preventDefault();
    clearTimeout(hoverTimer);
    const current = ++turn;
    departure?.cancel(); departure = null;
    delete root.dataset.routeLeaving;
    if (!instant()) {
      root.dataset.routeLeaving = '';
      departure = main().animate([
        {opacity: 1, transform: 'none'},
        {opacity: 0, transform: 'translate3d(0,-9px,0)'}
      ], {duration: 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'});
      // A lost animation completion event must not strand the navigation.
      let deadline;
      try {
        await Promise.race([departure.finished, new Promise(resolve => { deadline = setTimeout(resolve, 180); })]);
      } catch { return; }
      finally { clearTimeout(deadline); }
      if (current !== turn) return;
    }
    if (!instant()) {
      try { sessionStorage.setItem(entryKey, JSON.stringify({path: url.pathname + url.search, at: Date.now()})); } catch {}
    }
    rememberAboutEntry();
    location.assign(url.href);
  });
  window.addEventListener('pagehide', () => { stopSpeculation(); reset(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeculation(); });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    reset();
    // A persisted Home document does not rerun the early entry bootstrap.
    try {
      const entry = JSON.parse(sessionStorage.getItem(entryKey) || 'null');
      if (entry?.edge === 'back' && entry.path === location.pathname && Date.now() - entry.at < 8000) {
        sessionStorage.removeItem(entryKey);
        if (!reduced.matches) {
          root.dataset.routeEnter = 'back';
          finishEntry();
        }
        return;
      }
    } catch {}
    if (!crossDocument && !instant()) window.StudioMotion?.respond(main(), [{opacity: .4, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 260});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (root.hasAttribute('data-route-pending') || root.hasAttribute('data-route-leaving'))) reset();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) departure?.finish();
  });
  function finishEntry() {
    const node = main();
    if (!node || !root.hasAttribute('data-route-enter')) return;
    const animation = node.getAnimations().find(item => ['studio-content-enter','studio-edge-enter'].includes(item.animationName));
    if (animation) animation.finished.catch(() => {}).then(() => delete root.dataset.routeEnter);
    else delete root.dataset.routeEnter;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', finishEntry, {once: true});
  else finishEntry();
})();
