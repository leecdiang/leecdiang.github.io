/* CSS animates the illustrations. JS only manages visibility and user intent. */
(() => {
  'use strict';
  const roots = [...document.querySelectorAll('[data-archive-art]')]
    .filter(root => !root.hasAttribute('data-art-ready'));
  if (!roots.length) return;

  const states = new Map();
  let pageHidden = false;
  let observer;
  let frame = 0;

  const translate = text => window.StudioLanguage?.t(text) || text;
  function sync(state) {
    state.root.dataset.artRunning = String(state.inView && !state.paused && !pageHidden && !document.hidden);
    state.root.dataset.artPaused = String(state.paused);
    const label = translate(state.paused ? '播放图解动画' : '暂停图解动画');
    state.button.setAttribute('aria-label', label);
    state.button.title = label;
  }
  function syncAll() { states.forEach(sync); }
  function measure() {
    frame = 0;
    // Read all geometry together; these reads occur only on navigation or in
    // the legacy no-IntersectionObserver scroll fallback, never per animation.
    const measured = [...states.values()].map(state => [state, state.root.getBoundingClientRect()]);
    for (const [state, rect] of measured) {
      state.inView = rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
      sync(state);
    }
  }
  function scheduleMeasure() {
    if (!frame && !pageHidden && !document.hidden) frame = requestAnimationFrame(measure);
  }

  for (const root of roots) {
    const button = root.querySelector('[data-art-toggle]');
    if (!button) continue;
    const state = {root, button, inView: false, paused: false};
    states.set(root, state);
    root.dataset.artReady = '';
    sync(state);
    button.addEventListener('click', () => {
      state.paused = !state.paused;
      sync(state);
    });
    button.hidden = false;
  }
  if (!states.size) return;

  if (window.IntersectionObserver) {
    try {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const state = states.get(entry.target);
          if (!state) continue;
          state.inView = entry.isIntersecting;
          sync(state);
        }
      }, {threshold: 0});
      states.forEach(state => observer.observe(state.root));
    } catch {
      observer?.disconnect();
      observer = undefined;
    }
  }
  if (!observer) {
    window.addEventListener('scroll', scheduleMeasure, {passive: true});
    window.addEventListener('resize', scheduleMeasure, {passive: true});
    measure();
  }
  function cancelFrame() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelFrame(); syncAll(); }
    else measure();
  });
  window.addEventListener('pagehide', () => {
    pageHidden = true;
    cancelFrame();
    syncAll();
  });
  window.addEventListener('pageshow', () => { pageHidden = false; measure(); });
  window.addEventListener('studio:language', syncAll);
})();
