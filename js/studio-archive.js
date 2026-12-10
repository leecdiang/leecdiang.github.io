// Category and keyword controls share a single URL on every archive route.
(() => {
  const register = document.querySelector('.reading-register');
  const tools = register.querySelector('.register-tools');
  const categories = [...tools.querySelectorAll('[data-section]')];
  const toggle = tools.querySelector('.register-search-toggle');
  const form = tools.querySelector('form');
  const input = form.querySelector('input');
  const results = register.querySelector('.register-results');
  const status = results.querySelector('output');
  const empty = results.querySelector('.register-empty');
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, ' ').trim();
  const sectionTerms = new Map(categories.map(link => [link.dataset.section, link.dataset.copyEn || link.textContent]));
  const years = [...results.querySelectorAll('.register-year')].map(group => ({
    group,
    articles: [...group.querySelectorAll('li')].map(row => ({
      row,
      terms: normalize(window.StudioLanguage.searchTerms([
        row.querySelector('.archive-copy').textContent,
        row.dataset.searchDescription,
        row.dataset.searchTags,
        row.querySelector('time').dateTime.slice(0, 10),
        sectionTerms.get(row.dataset.section)
      ].join(' ')))
    }))
  }));
  let selected = 'all';
  let composing = false;

  function setSearch(open) {
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    const label = window.StudioLanguage.t(open ? '关闭搜索' : '查找文章');
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }

  function filterURL(section) {
    const url = new URL(location.href);
    if (section === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', section);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    return url;
  }

  function showResults(historyMode) {
    const terms = normalize(input.value).split(' ').filter(Boolean);
    let total = 0;
    for (const {group, articles} of years) {
      let count = 0;
      for (const {row, terms: indexed} of articles) {
        row.hidden = (selected !== 'all' && row.dataset.section !== selected) || !terms.every(term => indexed.includes(term));
        if (!row.hidden) count++;
      }
      group.hidden = count === 0;
      total += count;
    }
    for (const link of categories) {
      if (link.dataset.section === selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      // Keep native open-in-new-tab and copy-link actions in sync with the input.
      link.setAttribute('href', filterURL(link.dataset.section).href);
    }
    empty.hidden = total > 0;
    status.textContent = selected !== 'all' || input.value.trim() ? window.StudioLanguage.t('找到 ' + total + ' 篇文章') : '';
    if (historyMode) {
      const url = filterURL(selected);
      if (url.href !== location.href) history[historyMode + 'State'](null, '', url);
    }
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const category = params.get('category');
    selected = categories.some(link => link.dataset.section === category) ? category : 'all';
    input.value = params.get('q') || '';
    setSearch(Boolean(input.value));
    showResults();
  }

  function closeSearch() {
    input.value = '';
    setSearch(false);
    showResults('push');
    toggle.focus();
  }

  toggle.addEventListener('click', () => {
    if (!form.hidden) return closeSearch();
    setSearch(true);
    input.focus();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !composing && !event.isComposing) {
      event.preventDefault();
      closeSearch();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!composing) showResults('replace');
  });
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; showResults('replace'); });
  input.addEventListener('input', event => {
    if (!composing && !event.isComposing) showResults('replace');
  });
  for (const link of categories) {
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.StudioMotion.transitionList(results, () => {
        selected = link.dataset.section;
        showResults('push');
      });
    });
  }
  empty.querySelector('button').addEventListener('click', () => {
    selected = 'all';
    input.value = '';
    showResults('push');
    (form.hidden ? categories[0] : input).focus();
  });
  window.addEventListener('studio:language', () => {
    setSearch(!form.hidden);
    showResults();
  });
  window.addEventListener('popstate', restore);
  restore();
  tools.removeAttribute('inert');
})();
