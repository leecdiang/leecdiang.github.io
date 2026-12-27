(() => {
  const picker = document.getElementById('color-mode');
  const clock = document.querySelector('#landing .wave-clock');
  if (clock) {
    const button = clock.querySelector('.traces');
    const readout = clock.querySelector('time');
    const digits = readout.querySelectorAll('b');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    const samplesPerChip = 40;
    // All three lanes use the same unit-gain Gaussian filter (σ = 0.07 chip).
    const sigma = .07 * samplesPerChip;
    const weights = Array.from({length:2 * samplesPerChip}, (_, k) =>
      Math.exp(-.5 * ((k + .5 - samplesPerChip) / sigma) ** 2));
    const weightSum = weights.reduce((a, b) => a + b);
    const taps = weights.map(w => w / weightSum);
    const parts = date => [date.getHours(), date.getMinutes(), date.getSeconds()];

    // Parallel time bytes at 8 bit/s. BCD, MSB first, Manchester 0 → 01 and 1 → 10.
    function encode(value) {
      const bcd = (Math.floor(value / 10) << 4) | (value % 10);
      let chips = '';
      for (let mask = 128; mask; mask >>= 1) chips += (bcd & mask) ? '10' : '01';
      return chips;
    }

    function plotEye(channel, chips) {
      if (channel.chips === chips) return;
      channel.chips = chips;
      const {amplitude, sweeps, pulse} = channel;
      const levels = Array.from(chips, bit => bit === '1' ? 1 : -1);
      // Center the FIR on each sample to remove its delay. Keep half a chip
      // on either side of the current second, using real adjacent time bytes.
      const n = samplesPerChip;
      const start = (sweeps.length - .5) * n - taps.length / 2;
      const samples = Array.from({length:(sweeps.length + 1) * n + 1}, (_, j) => {
        let y = 0;
        for (let k = 0; k < taps.length; k++) {
          y += taps[k] * levels[Math.floor((start + j + k) / n)];
        }
        return (24 - amplitude * y).toFixed(2);
      });

      // Gate each half of the two-chip sweep separately. Even 0x55 (0110
      // repeated) has both edge directions, but no isolated 010 or 101.
      const context = chips.slice(sweeps.length - 1, 2 * sweeps.length + 1);
      let rise, fall;
      sweeps.forEach((path, i) => {
        const center = context[i + 1];
        const left = context[i] !== center;
        const right = context[i + 2] !== center;
        const points = samples.slice(i * n, (i + 2) * n + 1)
          .map((y, x) => (80 * x / n) + ' ' + y);
        const visible = points.slice(left ? 0 : n, right ? points.length : n + 1);
        path.setAttribute('d', 'M' + visible.join(' '));
        // The phase marker follows the two visible halves of the upper contour.
        if (center === '1') {
          if (left) rise = points.slice(0, n + 1);
          if (right) fall = points.slice(n + 1);
        }
      });
      pulse.setAttribute('d', 'M' + rise.concat(fall).join(' '));
    }

    const channels = Array.from(button.querySelectorAll('.channel'), (group, i) => {
      // Show two hours, four minutes and eight seconds, with now at the right edge.
      const period = [3600000, 60000, 1000][i];
      const cycles = [2, 4, 8][i];
      const half = 80 / cycles;
      const square = group.querySelector('.square');
      square.setAttribute('d', `M0 ${16 * i + 13}` + `v-10h${half}v10h${half}`.repeat(cycles + 1));
      const amplitude = [13, 17, 21][i];
      const sweeps = group.querySelectorAll('.sweep');
      const pulse = group.querySelector('.pulse');
      return {period, square, width:2 * half, amplitude, sweeps, pulse};
    });
    let timer;
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      const fields = parts(now);
      const values = fields.map(n => String(n).padStart(2, '0'));
      readout.dateTime = values.join(':');
      digits.forEach((field, i) => { if (field.textContent !== values[i]) field.textContent = values[i]; });
      if (button.getAttribute('aria-pressed') === 'true') {
        const before = parts(new Date(now.getTime() - 1000));
        const after = parts(new Date(now.getTime() + 1000));
        channels.forEach((channel, i) => {
          plotEye(channel, encode(before[i]) + encode(fields[i]) + encode(after[i]));
        });
      }
      const elapsed = (now.getMinutes() * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
      for (const {period, motion} of channels) {
        motion.playbackRate = reduce.matches ? 0 : 1;
        motion.currentTime = reduce.matches ? 0 : elapsed % period;
      }
      timer = setTimeout(tick, 1000 - now.getMilliseconds());
    }
    function draw(folded) {
      button.setAttribute('aria-pressed', String(folded));
      for (const channel of channels) {
        channel.motion?.cancel();
        const options = {duration:channel.period, iterations:Infinity};
        // The moving highlights track wall-clock phase independently of the data rate.
        channel.motion = folded
          ? channel.pulse.animate({strokeDashoffset:['-25', '-125']}, options)
          : channel.square.animate({transform:['translateX(0)', `translateX(-${channel.width}px)`]}, options);
      }
      tick();
    }
    draw(true);
    button.addEventListener('click', () => draw(button.getAttribute('aria-pressed') !== 'true'));
    window.addEventListener('pageshow', tick);
    document.addEventListener('visibilitychange', tick);
    reduce.addEventListener('change', tick);
  }
  const fullPhoto = document.querySelector('.full-photo');
  if (fullPhoto) {
    const expand = document.querySelector('.enlarge');
    const source = document.querySelector('.print img');
    expand.addEventListener('click', event => {
      if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      let img = fullPhoto.querySelector('img');
      if (!img) {
        img = new Image();
        img.width = 1920;
        img.height = 1275;
        img.src = expand.href;
        fullPhoto.append(img);
      }
      img.alt = source.alt;
      // Safari can focus the enclosing main on click. Give the dialog its actual return target.
      expand.focus({preventScroll: true});
      fullPhoto.classList.remove('closing');
      fullPhoto.showModal();
      window.StudioMotion.zoomPhoto(img, source.getBoundingClientRect());
    });
    function dismiss(event) {
      event.preventDefault();
      if (fullPhoto.classList.contains('closing')) return;
      fullPhoto.classList.add('closing');
      const zoom = window.StudioMotion.zoomPhoto(fullPhoto.querySelector('img'), source.getBoundingClientRect(), true);
      if (zoom) zoom.onfinish = () => fullPhoto.close();
      else fullPhoto.close();
    }
    fullPhoto.addEventListener('click', dismiss);
    fullPhoto.addEventListener('cancel', dismiss);
  }
  const portrait = document.querySelector('.about-terminal');
  const paperFigures = document.querySelectorAll('.paper-study .study-print, .paper-study [data-research-figure]');
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const themeState = window.StudioThemeState;

  // Keep the existing orrery's media-query palette in sync with manual selection.
  const orreryMedia=[];
  const seenMedia=new WeakSet();
  function collectMedia(rules){
    for(const rule of rules){
      if(rule.media && /prefers-color-scheme/.test(rule.media.mediaText) && !seenMedia.has(rule)) {seenMedia.add(rule);orreryMedia.push([rule,rule.media.mediaText]);}
      if(rule.cssRules)collectMedia(rule.cssRules);
    }
  }
  function refreshOrreryStyles(){
    for(const sheet of document.styleSheets){
      if(sheet.href && new URL(sheet.href).pathname==='/css/orrery.css')collectMedia(sheet.cssRules);
    }
    applyTheme();
  }
  window.StudioTheme={refreshOrreryStyles};
  function applyTheme() {
    const preference=themeState.preference;
    const mode=preference==='system'?(mq.matches?'dark':'light'):preference;
    document.documentElement.dataset.color=mode;
    if (portrait) {
      const source = '/images/about/chengzhan-li-terminal.svg#' + mode;
      if (portrait.getAttribute('src') !== source) portrait.src = source;
    }
    for (const figure of paperFigures) {
      figure.hash = 'figure-' + mode;
      const thumbnail = figure.querySelector('img');
      const source = figure.pathname + '#thumb-' + mode;
      if (thumbnail && thumbnail.getAttribute('src') !== source) thumbnail.src = source;
    }
    document.documentElement.dataset.themePreference=preference;
    const label=window.StudioLanguage.t(mode==='dark'?'切换到浅色主题':'切换到深色主题');
    picker.setAttribute('aria-label',label);
    picker.title=label;
    for(const [rule,query] of orreryMedia)rule.media.mediaText=query.replace(/\(prefers-color-scheme:\s*(light|dark)\)/g,(_,scheme)=>scheme===mode?'(min-width: 0px)':'(max-width: -1px)');
    document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || (mode==='dark'?'#0c121b':'#ffffff');
    window.dispatchEvent(new Event('studio:theme'));
  }
  let themeTransitionTimer;
  picker.addEventListener('click',()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){clearTimeout(themeTransitionTimer);document.documentElement.dataset.themeChanging='';themeTransitionTimer=setTimeout(()=>delete document.documentElement.dataset.themeChanging,240)}themeState.select(document.documentElement.dataset.color==='dark'?'light':'dark');applyTheme()});
  // Internal navigation and restored pages share the active visit's selection.
  function followSystem() {
    clearTimeout(themeTransitionTimer);
    delete document.documentElement.dataset.themeChanging;
    themeState.select('system');
    applyTheme();
  }
  function restoreVisit() { themeState.sync(); applyTheme(); }
  mq.addEventListener('change',followSystem);
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreVisit()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')restoreVisit()});
  window.addEventListener('studio:language',applyTheme);
  refreshOrreryStyles();
  // Translate each whole description while preserving the author's Chinese phrase breaks.
  for (const copy of document.querySelectorAll('[data-about-copy]')) {
    const original = copy.textContent;
    const phrases = [...copy.childNodes];
    function localizeAboutCopy() {
      const text = window.StudioLanguage.t(original);
      if (copy.textContent === text) return;
      if (text === original) copy.replaceChildren(...phrases);
      else copy.textContent = text;
    }
    localizeAboutCopy();
    window.addEventListener('studio:language', localizeAboutCopy);
  }
  const widthToggle = document.querySelector('.reading-width-toggle');
  if (widthToggle) {
    const root = document.documentElement;
    const storageKey = 'studio-reading-width';
    function setReadingWidth(wide) {
      root.toggleAttribute('data-reading-wide', wide);
      widthToggle.setAttribute('aria-pressed', String(wide));
    }
    setReadingWidth(root.hasAttribute('data-reading-wide'));
    widthToggle.addEventListener('click', () => {
      const wide = !root.hasAttribute('data-reading-wide');
      setReadingWidth(wide);
      try { localStorage.setItem(storageKey, wide ? 'wide' : 'default'); } catch {}
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === null) setReadingWidth(event.newValue === 'wide');
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        try { setReadingWidth(localStorage.getItem(storageKey) === 'wide'); } catch {}
      }
    });
    widthToggle.hidden = false;
  }
  // A local-only visual comparison. The source photograph is never modified.
  if (['127.0.0.1','localhost'].includes(location.hostname) && new URLSearchParams(location.search).get('portrait')==='mono') document.documentElement.classList.add('portrait-mono');
  document.addEventListener('DOMContentLoaded',()=>{
    if(window.NexT?.utils){
      NexT.utils.wrapTableWithBox();
      NexT.utils.registerCodeblock();
      NexT.utils.registerTabsTag();
      NexT.utils.registerVideoIframe();
      if(window.CONFIG?.exturl)NexT.utils.registerExtURL();
    }
    document.querySelectorAll('.post-body .arch-plot-wrap,.post-body .table-container,.post-body mjx-container[display="true"]').forEach(view=>{
      const table = view.matches('.table-container') && !view.closest('.highlight');
      const edge = () => view.classList.toggle('more-columns', view.scrollWidth - view.clientWidth - view.scrollLeft > 1);
      const update = () => {
        const scrollable = view.scrollWidth > view.clientWidth + 1;
        view.tabIndex = scrollable ? 0 : -1;
        if (view.classList.contains('arch-plot-wrap')) view.closest('.v-figure').dataset.scrollable = String(scrollable);
        if (table) edge();
      };
      if (table) view.addEventListener('scroll', edge, {passive:true});
      update();
      if(window.ResizeObserver)new ResizeObserver(update).observe(view);
    });
    document.querySelectorAll('img[data-src]').forEach(img=>{img.loading='lazy';img.decoding='async';if(img.dataset.srcset)img.srcset=img.dataset.srcset;img.src=img.dataset.src;});
    const copyStatus = document.createElement('span');
    copyStatus.className = 'sr-only';
    copyStatus.setAttribute('role', 'status');
    copyStatus.dataset.siteDynamic = '';
    document.body.append(copyStatus);
    let copyMessage = '';
    function labelCopyButtons() {
      document.querySelectorAll('.copy-btn').forEach(button => button.setAttribute('aria-label', window.StudioLanguage.t('复制代码')));
      copyStatus.textContent = window.StudioLanguage.t(copyMessage);
    }
    labelCopyButtons();
    window.addEventListener('studio:language', labelCopyButtons);
    document.addEventListener('studio:copy-result', event => {
      copyMessage = event.detail.success ? '代码已复制' : '复制失败，请手动选择代码复制。';
      copyStatus.textContent = window.StudioLanguage.t(copyMessage);
    });
    const toc=document.querySelector('.reading-toc details');
    if (toc && !toc.querySelector('.toc-scroll a')) toc.parentElement.hidden = true;
    const readingToc = document.querySelector('.reading-toc');
    if (readingToc && !readingToc.hidden) {
      const desktop = matchMedia('(min-width: 1100px)');
      const layout = readingToc.parentElement;
      const trail = document.querySelector('.reading-breadcrumb');
      const summary = toc.querySelector('summary');
      function positionToc() {
        toc.open = desktop.matches;
        if (trail && !desktop.matches) trail.append(readingToc);
        else layout.prepend(readingToc);
        summary.textContent = window.StudioLanguage.t(desktop.matches ? '文章目录' : '目录');
      }
      desktop.addEventListener('change', positionToc);
      positionToc();
      readingToc.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toc.open) {
          toc.open = false;
          summary.focus();
        }
      });
      const links = [...readingToc.querySelectorAll('.toc-scroll a')];
      const targets = new Map();
      for (const link of links) {
        try {
          const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
          if (target) targets.set(target, link);
        } catch {}
      }
      function markCurrent(link) {
        for (const item of links) {
          if (item === link) item.setAttribute('aria-current', 'location');
          else item.removeAttribute('aria-current');
        }
      }
      trackSection([...targets.keys()], target => markCurrent(targets.get(target)));
      readingToc.addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link) return;
        if (links.includes(link)) markCurrent(link);
        if (innerWidth < 1100) {
          readingToc.querySelector('details').open = false;
          try {
            const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
            if (target) { target.tabIndex = -1; target.focus({preventScroll: true}); }
          } catch {}
        }
      });
    }
  });

  // Cache geometry when layout changes, not on every scroll frame.
  function trackSection(sections, mark) {
    if (!sections.length) return;
    let pending = false;
    let current;
    let positions=[];
    let dirty=true;
    function update() {
      pending = false;
      if(dirty){positions=sections.map(section=>section.getBoundingClientRect().top+scrollY);dirty=false;}
      const line = scrollY + Math.min(160, innerHeight * .22);
      let lo=0,hi=positions.length;
      while(lo<hi){const mid=(lo+hi)>>>1;if(positions[mid]<=line)lo=mid+1;else hi=mid;}
      let next=sections[Math.max(0,lo-1)];
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) next = sections.at(-1);
      if (next !== current) { current = next; mark(next); }
    }
    function schedule() {
      if (!pending) { pending = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', schedule, {passive: true});
    function invalidate(){dirty=true;schedule();}
    window.addEventListener('resize', invalidate);
    window.addEventListener('load', invalidate, {once: true});
    document.addEventListener('load', invalidate, true);
    document.addEventListener('tabs:click', invalidate);
    if(window.ResizeObserver){const observer=new ResizeObserver(invalidate);observer.observe(document.getElementById('main-content'));}
    if (document.fonts) document.fonts.ready.then(invalidate);
    schedule();
  }
})();
