/* Native scrolling works without JS; enhance focus and hints only when needed. */
(() => {
  const mounted = new WeakSet();
  function update(views) {
    // Measure every diagram before writing attributes. A long article can
    // contain many SVG viewports; interleaved reads/writes force extra layout.
    const measurements = views.filter(view => {
      if (view.isConnected) return true;
      observer?.unobserve(view);
      return false;
    }).map(view => ({view, scrollable: view.scrollWidth > view.clientWidth + 1}));
    for (const {view, scrollable} of measurements) {
      const figure = view.closest('.v-figure');
      if (figure) figure.dataset.scrollable = String(scrollable);
      view.tabIndex = scrollable ? 0 : -1;
    }
  }
  // Hint visibility changes the article height. Defer writes until after the
  // current observer delivery so the table of contents can measure it safely.
  const observer = 'ResizeObserver' in window
    ? new ResizeObserver(entries => requestAnimationFrame(() => update(entries.map(entry => entry.target)))) : null;
  function mount() {
    const added = [];
    document.querySelectorAll('.v-chart-viewport, .arch-plot-wrap').forEach(view => {
      if (mounted.has(view)) return;
      mounted.add(view);
      added.push(view);
      observer?.observe(view);
    });
    update(added);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  document.addEventListener('pjax:success', mount);
})();
