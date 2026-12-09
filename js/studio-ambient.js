/* Called from the inline theme bootstrap with the build's immutable image URLs.
   Theme selection runs first, so the preload never guesses the visitor's theme. */
(variants => {
  const root = document.documentElement;
  const portrait = matchMedia('(orientation: portrait)');
  const hiddenHome = matchMedia('(max-width: 700px) and (orientation: landscape)');
  const home = document.currentScript.hasAttribute('data-studio-home');
  const requested = new Set();

  function prepare() {
    // The existing mobile landscape composition has no halo.
    if (home && hiddenHome.matches) return;
    const color = root.dataset.color === 'dark' ? 'dark' : 'light';
    const key = color + '-' + (portrait.matches ? 'portrait' : 'landscape');
    if (requested.has(key) || !variants[key]) return;
    requested.add(key);
    // Previously selected layers remain available for the existing cross-fade.
    // A new orientation still fetches only the currently selected theme.
    root.dataset.ambientSeen = [...requested].join(' ');
    const preload = document.createElement('link');
    preload.rel = 'preload';
    preload.as = 'image';
    preload.type = 'image/webp';
    preload.href = variants[key];
    preload.dataset.studioAmbient = key;
    document.head.append(preload);
  }

  prepare();
  new MutationObserver(prepare).observe(root, {attributes: true, attributeFilter: ['data-color']});
  portrait.addEventListener('change', prepare);
  hiddenHome.addEventListener('change', prepare);
  window.addEventListener('pageshow', prepare);
})
