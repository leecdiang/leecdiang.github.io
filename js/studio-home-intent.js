/* A native document hand-off at the settled Home / About edge. */
(() => {
  const link = document.querySelector('.studio-home .home-actions a.home-primary[href="/about/"]');
  if (!link && (!document.body.classList?.contains('studio-about') || !gestureEntry())) return;
  const root = document.documentElement;
  const main = document.getElementById('main-content');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const direction = link ? 1 : -1;
  const EDGE = 3, NEW_BURST = 235, RELEASE = 95, REBOUND = 360, LEAVE = 145;
  const clock = () => performance.now();
  let readyAt = clock() + 620, lastWheel = -Infinity, lastScroll = -Infinity;
  let distance = edgeDistance(), gesture = null, timer = 0, frame = 0;
  let wheelContinuation = null;
  let state = 'idle', offset = 0, animation = null;

  function gestureEntry() {
    try {
      const storage = window.sessionStorage;
      const at = Number(storage.getItem('studio-edge-about'));
      storage.removeItem('studio-edge-about');
      if (window.history.state?.studioEdgeAbout === true) return true;
      const age = Date.now() - at;
      if (age < 0 || age >= 8000 || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return false;
      const from = new URL(document.referrer);
      if (from.origin !== window.location.origin || from.pathname !== '/') return false;
      window.history.replaceState({...window.history.state, studioEdgeAbout: true}, '');
      return true;
    } catch { return false; }
  }
  function edgeDistance() {
    const el = document.scrollingElement;
    return link ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop;
  }
  function excluded(target) {
    if (target?.closest?.('.entries,a,button,input,textarea,select,summary,dialog,[role="button"],[role="slider"],[contenteditable],[data-no-transition]')) return true;
    for (let el = target; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.nodeType !== 1) continue;
      const style = getComputedStyle(el);
      if ((/auto|scroll|overlay/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2) ||
          (/auto|scroll|overlay/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2)) return true;
    }
    return false;
  }
  function eligible() {
    return state !== 'committing' && !document.hidden && (link || !window.location.hash) &&
      (window.visualViewport?.scale ?? 1) <= 1.01 && clock() >= readyAt &&
      !root.hasAttribute('data-route-leaving') && !root.hasAttribute('data-route-enter');
  }
  function settled() { return Math.abs(edgeDistance()) <= EDGE && clock() - lastScroll >= 140; }
  function stop() {
    clearTimeout(timer);
    window.cancelAnimationFrame(frame); frame = 0;
    animation?.cancel(); animation = null;
  }
  function reset() {
    stop(); gesture = null; wheelContinuation = null; state = 'idle'; offset = 0;
    root.removeAttribute('data-about-ready');
    main.style.removeProperty('transform');
  }
  function currentOffset() {
    if (!animation) return offset;
    // Sample only when interrupting a transition, never on every input event.
    const transform = getComputedStyle(main).transform;
    return transform && transform !== 'none' ? new DOMMatrixReadOnly(transform).m42 : 0;
  }
  const translate = value => `translate3d(0,${value}px,0)`;
  function release(keepWheel = false) {
    if (keepWheel !== true) wheelContinuation = null;
    if (!gesture) return;
    const previous = gesture, from = offset;
    reset();
    // Wheel devices supply no release event. Rebound promptly, but retain
    // evidence from this qualified burst until its inter-event window ends.
    if (keepWheel === true && previous.kind === 'wheel') wheelContinuation = previous;
    if (!from || reduce.matches || !main.animate) return;
    state = 'returning';
    animation = main.animate([{transform:translate(from)}, {transform:translate(0)}],
      {duration:REBOUND, easing:'cubic-bezier(.17,.78,.22,1)'});
    timer = setTimeout(reset, REBOUND);
  }
  function begin(kind, target) {
    if (!eligible() || distance > EDGE || !settled() || excluded(target)) return false;
    const baseline = currentOffset();
    reset(); state = 'pulling'; offset = baseline;
    gesture = {kind, target, start:clock(), sum:0, peak:0, count:0, paintedFrom:0, baseline, native:false};
    return true;
  }
  function paint(event, resistance) {
    // If the browser owns the overscroll sequence, leave its rubber band alone.
    if (event.cancelable && !gesture.native) event.preventDefault();
    else gesture.native = true;
    if (reduce.matches || gesture.native || edgeDistance() < -EDGE) {
      offset = 0; main.style.removeProperty('transform'); return;
    }
    const travel = 1 - Math.exp(-(gesture.sum - gesture.paintedFrom) / resistance);
    offset = gesture.baseline + (-direction * 42 - gesture.baseline) * travel;
    if (!frame) frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (gesture && !gesture.native) main.style.transform = translate(offset);
    });
  }
  function navigate() {
    if (link) {
      root.setAttribute('data-edge-about', '');
      try { link.click(); } finally { root.removeAttribute('data-edge-about'); }
    } else {
      try { window.sessionStorage.setItem('studio-route-entry', JSON.stringify({path:'/', at:Date.now(), edge:'back'})); } catch {}
      window.history.back();
    }
    // A cancelled/unavailable browser navigation must leave a usable document.
    timer = setTimeout(reset, 800);
  }
  function commit(deadline) {
    if (!gesture || state !== 'armed' || !eligible() || edgeDistance() > EDGE || clock() >= deadline) { release(); return; }
    if (!settled()) { timer = setTimeout(() => commit(deadline), 40); return; }
    const from = offset;
    stop(); gesture = null; state = 'committing'; root.dataset.input = 'pointer';
    if (reduce.matches || !main.animate) { navigate(); return; }
    animation = main.animate([{transform:translate(from), opacity:1},
      {transform:translate(from - direction * 27), opacity:.46}],
      {duration:LEAVE, easing:'cubic-bezier(.28,.12,.65,1)', fill:'forwards'});
    timer = setTimeout(() => {
      if (settled()) navigate();
      else reset();
    }, LEAVE);
  }
  function finish(delay) {
    clearTimeout(timer);
    const deadline = clock() + 1200;
    timer = setTimeout(() => state === 'armed' ? commit(deadline) : release(true), delay);
  }
  function arm() {
    state = 'armed';
    if (link) root.setAttribute('data-about-ready', '');
    if (gesture.armedAt !== undefined) return;
    gesture.armedAt = clock();
    if (link) window.StudioNavigation?.warmAbout();
  }
  function wheel(event) {
    const now = clock(), fresh = now - lastWheel >= NEW_BURST, mode = event.deltaMode;
    const dy = event.deltaY * direction;
    lastWheel = now;
    if (!eligible() || !event.isTrusted || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        !(dy > 0) || Math.abs(event.deltaX) > dy * .5) { release(); return; }
    if (fresh || (!gesture && wheelContinuation)) {
      const previous = fresh ? null : wheelContinuation;
      if (!begin('wheel', event.target)) { release(); return; }
      if (previous && previous.mode === mode) {
        gesture.start = previous.start; gesture.sum = gesture.paintedFrom = previous.sum;
        gesture.peak = previous.peak; gesture.count = previous.count;
      }
      gesture.mode = mode;
    }
    if (gesture?.kind !== 'wheel') return;
    if (edgeDistance() > EDGE || (event.target !== gesture.target && excluded(event.target)) ||
        (state !== 'armed' && now - gesture.start > 500)) { release(); return; }
    gesture.target = event.target;
    gesture.sum += dy * (mode === 1 ? 16 : mode === 2 ? innerHeight : 1);
    gesture.count++; gesture.peak = Math.max(gesture.peak, dy);
    paint(event, mode === 0 ? 100 : 84);
    const deliberatePixels = (gesture.peak >= 28 && gesture.sum >= 156) ||
      (dy >= 18 && dy >= gesture.peak * .85 && gesture.sum >= 205 && gesture.count >= 5);
    if (mode === 2 || (gesture.count >= 2 && (mode === 1 ? gesture.sum >= 128 : deliberatePixels))) arm();
    // Commit as the impulse subsides. A long tail cannot prolong the wait.
    finish(gesture.armedAt ? Math.max(0, Math.min(RELEASE, 145 - (now - gesture.armedAt))) : RELEASE);
  }
  function start(event) {
    if (state === 'committing') return;
    release();
    if (!event.isTrusted || event.defaultPrevented || event.touches.length !== 1) return;
    const p = event.touches[0];
    if (p.clientX < 24 || p.clientX > innerWidth - 24 || !begin('touch', event.target)) return;
    Object.assign(gesture, {id:p.identifier, x:p.clientX, y:p.clientY, high:0});
  }
  function move(event) {
    if (gesture?.kind !== 'touch') return;
    const p = event.touches[0];
    if (!eligible() || !event.isTrusted || event.defaultPrevented || event.touches.length !== 1 || p.identifier !== gesture.id) { release(); return; }
    const dy = (gesture.y - p.clientY) * direction, dx = Math.abs(p.clientX - gesture.x);
    if (dy < -3 || (dx > 7 && dx > dy * .65) || dy < gesture.high - 16 || edgeDistance() > EDGE) { release(); return; }
    if (dy <= 0) return;
    gesture.sum = dy; gesture.high = Math.max(gesture.high, dy);
    paint(event, 72);
    if (dy >= Math.max(94,Math.min(145,innerHeight * .145))) arm();
    else {
      state = 'pulling';
      root.removeAttribute('data-about-ready');
    }
  }
  function end(event) {
    if (gesture?.kind !== 'touch') return;
    const p = [...event.changedTouches].find(p => p.identifier === gesture.id);
    if (!p || !eligible() || !event.isTrusted || event.touches.length || clock() - gesture.start > 1200 ||
        (gesture.y - p.clientY) * direction < gesture.high - 16) { release(); return; }
    finish(gesture.native ? RELEASE : 16);
  }
  function restore() { reset(); distance = edgeDistance(); lastWheel = lastScroll = -Infinity; readyAt = clock() + 620; }
  window.addEventListener('wheel', wheel, {passive:false});
  window.addEventListener('touchstart', start, {passive:true});
  window.addEventListener('touchmove', move, {passive:false});
  window.addEventListener('touchend', end, {passive:true});
  window.addEventListener('touchcancel', release, {passive:true});
  window.addEventListener('scroll', () => {
    distance = edgeDistance(); lastScroll = clock();
    if (distance > EDGE) release();
  }, {passive:true});
  window.addEventListener('resize', restore, {passive:true});
  window.addEventListener('pagehide', restore);
  window.addEventListener('pageshow', restore);
  document.addEventListener('visibilitychange', restore);
  document.addEventListener('keydown', reset);
  document.addEventListener('click', () => { if (!root.hasAttribute('data-edge-about')) reset(); }, true);
  reduce.addEventListener('change', restore);
})();

/* Keep the skateboard's direction tied to its painted position, even mid-glide. */
(() => {
  const cat = document.querySelector('#landing .skater');
  const nav = cat?.parentElement;
  if (!nav) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,.64,.36,1)';
  let glide;
  if (cat.animate && !reduce.matches && matchMedia('(hover:none)').matches) {
    glide = cat.animate([{transform:'translateX(-48px)'}, {transform:'none'}],
      {duration:550, easing:ease});
  }

  function move(to, instant = false) {
    const box = nav.getBoundingClientRect();
    if (!box.width) return;
    const x = to == null ? box.width / 2 : Math.max(24, Math.min(to - box.left, box.width - 24));
    const dx = box.left + x - cat.getBoundingClientRect().left;
    if (Math.abs(dx) > .5) cat.classList.toggle('facing-left', dx < 0);
    glide?.cancel();
    cat.style.left = x / box.width * 100 + '%';
    if (instant || reduce.matches || !cat.animate || (to == null && Math.abs(dx) < 2)) return;
    const tilt = cat.classList.contains('facing-left') ? 4 : -4;
    glide = cat.animate([
      {transform: `translateX(${-dx}px)`},
      {transform: `translate(${-dx * .6}px, -3px) rotate(${tilt}deg)`, offset: .4},
      {transform: 'none'}
    ], {duration: Math.min(390, 175 + Math.abs(dx)), easing:ease});
  }
  function visit(link, instant) {
    const start = link.querySelector('svg').getBoundingClientRect().left;
    const end = link.querySelector('span').getBoundingClientRect().right;
    move((start + end) / 2, instant);
  }
  for (const link of nav.querySelectorAll('a')) {
    link.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') visit(link);
    });
    link.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') visit(link);
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) visit(link, true);
    });
  }
  function rest() {
    const focus = nav.querySelector('a:focus-visible');
    if (focus) visit(focus, true);
    else move();
  }
  nav.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch') rest();
  });
  nav.addEventListener('focusout', e => {
    if (!nav.contains(e.relatedTarget)) rest();
  });

  // The gap below the links is a separate drag area. Leave taps and vertical scroll native.
  nav.addEventListener('pointerdown', e => {
    if (e.target !== nav || !e.isPrimary || e.button !== 0) return;
    nav.setPointerCapture(e.pointerId);
    cat.classList.add('dragging');
    move(e.clientX, true);
  });
  nav.addEventListener('pointermove', e => {
    if (nav.hasPointerCapture(e.pointerId)) move(e.clientX, true);
  });
  nav.addEventListener('lostpointercapture', e => {
    if (e.target !== nav) return;
    cat.classList.remove('dragging');
    rest();
  });
  nav.addEventListener('pointercancel', e => { if (e.target !== nav) rest(); });
  window.addEventListener('pageshow', e => { if (e.persisted) move(null, true); });
  window.addEventListener('studio:language', rest);
  window.addEventListener('resize', rest);
  reduce.addEventListener('change', rest);
  const about = nav.querySelector('.home-primary');
  if (about) new MutationObserver(() => {
    if (document.documentElement.hasAttribute('data-about-ready')) visit(about);
    else rest();
  }).observe(document.documentElement, {attributeFilter:['data-about-ready']});
})();
