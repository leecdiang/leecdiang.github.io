/* Inline before the stylesheet so each document starts in the visit's theme. */
(() => {
  const key = 'studio-theme-visit';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const valid = value => ['system', 'light', 'dark'].includes(value);
  function read() {
    try {
      const value = JSON.parse(sessionStorage.getItem(key));
      if (value && valid(value.preference) && typeof value.systemDark === 'boolean') return value;
    } catch {}
    return null;
  }
  let preference = 'system';
  function select(value) {
    preference = valid(value) ? value : 'system';
    root.dataset.themePreference = preference;
    root.dataset.color = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    try { sessionStorage.setItem(key, JSON.stringify({preference, systemDark: system.matches})); } catch {}
  }
  function sync() {
    const stored = read();
    select(stored && stored.systemDark === system.matches ? stored.preference : 'system');
  }
  const navigation = performance.getEntriesByType('navigation')[0]?.type;
  let internal = false;
  try { internal = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch {}
  // Reloads and fresh entry reset; native links and history share this tab's visit.
  if (navigation !== 'reload' && (navigation === 'back_forward' || internal)) sync();
  else select('system');
  window.StudioThemeState = {get preference() { return preference; }, select, sync};
})();

// Set the direction before the browser captures the new document. Long posts
// can paint before the deferred navigation bundle has run.
if ('onpagereveal' in window) {
  window.addEventListener('pagereveal', event => {
    const types = event.viewTransition?.types;
    const previous = window.navigation?.activation?.from?.url;
    if (!types || !previous) return;
    const from = new URL(previous).pathname;
    const to = location.pathname;
    const detail = (list, page) =>
      (list === '/photography/' && page.startsWith(list) && page !== list) ||
      (list === '/archives/' && /^\/\d{4}\/\d{2}\//.test(page));
    if (detail(from, to)) types.add('open-detail');
    if (detail(to, from)) types.add('close-detail');
  });
}
