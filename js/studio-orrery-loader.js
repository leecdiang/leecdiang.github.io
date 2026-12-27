(() => {
  function mount() {
    const launch = document.querySelector('#orrery [data-orrery-open]');
    if (!launch) {
      // Preserve bookmarks to the former About entry.
      function followBookmark() {
        if (location.hash === '#orrery') location.replace('/links/#orrery');
      }
      window.addEventListener('hashchange', followBookmark);
      followBookmark();
      return;
    }
    const status = document.getElementById('studio-orrery-status');
    const assets = new Map();
    let state = 'idle';

    function render() {
      const english = document.documentElement.dataset.language === 'en';
      if (state === 'loading') status.textContent = english ? 'Loading the orrery…' : '正在加载天象仪…';
      else if (state === 'error') status.textContent = english ? 'Could not load. Click to retry.' : '加载失败，请点击重试。';
      else status.textContent = '';
      launch.setAttribute('aria-busy', String(state === 'loading'));
      launch.setAttribute('aria-disabled', String(state === 'loading'));
    }

    function loadAsset(tag, url) {
      if (assets.has(url)) return assets.get(url);
      const element = document.createElement(tag);
      const pending = new Promise((resolve, reject) => {
        element.onload = () => resolve();
        element.onerror = () => reject(new Error('Could not load ' + url));
        if (tag === 'link') {
          element.rel = 'stylesheet';
          element.href = url;
          // Keep Studio's modal and motion overrides after the legacy stylesheet.
          const studioStyle = document.querySelector('link[data-studio-style]') || document.querySelector('link[rel="stylesheet"][href^="/assets/studio/"]');
          document.head.insertBefore(element, studioStyle);
        } else {
          element.src = url;
          element.async = true;
          document.head.appendChild(element);
        }
      }).catch(error => {
        element.remove();
        assets.delete(url);
        throw error;
      }).finally(() => {
        element.onload = element.onerror = null;
      });
      assets.set(url, pending);
      return pending;
    }

    async function load() {
      if (state === 'loading' || state === 'ready') return;
      state = 'loading';
      render();
      try {
        await Promise.all([
          loadAsset('link', '/css/orrery.css?v=20261227-controls'),
          loadAsset('script', '/js/orrery-sky.js')
        ]);
        await window.StudioTheme.refreshOrreryStyles();
        await loadAsset('script', '/js/orrery.js?v=20261212-earth');

        // The engine now handles clicks on this same button and returns focus to it.
        launch.removeEventListener('click', load);
        state = 'ready';
        render();
        launch.focus({preventScroll: true});
        launch.click();
      } catch (error) {
        state = 'error';
        render();
        console.error('[Studio] Orrery loading failed.', error);
      }
    }

    function onHashChange() {
      if (location.hash === '#orrery') launch.click();
    }

    launch.hidden = false;
    launch.addEventListener('click', load);
    window.addEventListener('studio:language', render);
    window.addEventListener('hashchange', onHashChange);
    render();
    onHashChange();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
