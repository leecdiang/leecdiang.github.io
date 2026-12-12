/* Two reference studies for the About page. All geometry is evaluated from time. */
(() => {
  'use strict';

  const WIDTH = 560;
  const HEIGHT = 290;
  const openingTime = {refbound: .12, asv: .38};
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b, time) => {
    const t = clamp((time - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const duration = {refbound: 9, asv: 8};
  const pointMix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

  function prefix(curve, t) {
    const [start, p, q, end] = curve;
    const a = pointMix(start, p, t);
    const b = pointMix(p, q, t);
    const c = pointMix(q, end, t);
    const d = pointMix(a, b, t);
    return [start, a, d, pointMix(d, pointMix(b, c, t), t)];
  }

  function strokeCurve(ctx, curve, ink, opacity, thickness) {
    const [start, p, q, end] = curve;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = ink;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.bezierCurveTo(...p, ...q, ...end);
    ctx.stroke();
  }

  function mark(ctx, [x, y], radius, ink, opacity, hollow = false) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (hollow) {
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = ink;
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }

  // The horizontal coordinate is logical operator order in both rows.
  const stations = [113, 154, 225, 272, 318, 376, 420, 535];
  const queryOffsets = [-14, -5, 4, 13];
  const groupedOffsets = [-9, -3, 3, 9];
  const splitOffsets = [-14, -5, 4, 25];

  function loomLanes(local) {
    const centers = local ? [139,137,142,138,138,138,140,138] : [69,69,73,70,70,70,72,70];
    const groups = local
      ? [queryOffsets, groupedOffsets, groupedOffsets, groupedOffsets, splitOffsets, splitOffsets, groupedOffsets, groupedOffsets]
      : [splitOffsets, splitOffsets, splitOffsets, splitOffsets, splitOffsets, splitOffsets, splitOffsets, splitOffsets];
    return queryOffsets.map((_, lane) => centers.map((y, stage) => y + groups[stage][lane]));
  }

  const simpleLanes = loomLanes(false);
  const localLanes = loomLanes(true);

  function fiberHeight(lane, x) {
    const end = stations.findIndex(value => value > x);
    if (end <= 0) return lane[end === 0 ? 0 : lane.length - 1];
    const start = end - 1;
    return mix(lane[start], lane[end], ramp(stations[start], stations[end], x));
  }

  function fiber(ctx, lane, start, end, color, alpha, width) {
    if (end <= start || alpha < .01) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(start, fiberHeight(lane, start));
    for (let x = start + 4; x < end; x += 4) ctx.lineTo(x, fiberHeight(lane, x));
    ctx.lineTo(end, fiberHeight(lane, end));
    ctx.stroke();
  }

  function rule(ctx, start, end, y, color, opacity, weight = 1) {
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.lineTo(end, y);
    ctx.stroke();
  }

  function drawLoom(ctx, palette, time, still) {
    const {ink, event, trace, dark} = palette;
    const annotation = still ? 1 : ramp(.65, 2.65, time) * (1 - ramp(7.7, 9, time));
    const moving = !still && time < finishStart;
    const sweep = mix(stations[0], stations.at(-1), clamp((time + .36) / finishStart));
    const edge = moving ? ramp(0, .12, time) * (1 - ramp(4.05, finishStart, time)) : 0;
    for (const lanes of [simpleLanes, localLanes]) {
      lanes.forEach((lane, index) => {
        const fourth = index === 3;
        const staysSplit = lanes === simpleLanes;
        const color = fourth ? event : ink;
        const density = fourth && !staysSplit ? .56 : dark ? .68 : .62;
        fiber(ctx, lane, stations[0], stations.at(-1), color, density, fourth ? 1.22 : 1.12);
        mark(ctx, [stations[0], lane[0]], fourth ? 2.4 : 1.55, color, .81, fourth);
        mark(ctx, [stations.at(-1), lane.at(-1)], fourth ? 2.4 : 1.55, color, .81, fourth);
        if (!staysSplit && fourth) fiber(ctx, lane, 301, 390, event, .90, 1.35);
        if (!staysSplit) {
          fiber(ctx, lane, 157, 265, trace, annotation * .44, dark ? 2.7 : 2.35);
          fiber(ctx, lane, 421, 530, trace, annotation * .44, dark ? 2.7 : 2.35);
        }
        if (edge > .01) {
          fiber(ctx, lane, Math.max(stations[0], sweep - 45), sweep, color, edge * .78, 1.7);
          const head = [sweep, fiberHeight(lane, sweep)];
          if (dark) mark(ctx, head, 3.8, color, edge * .13);
          mark(ctx, head, 1.75, color, edge);
        }
      });
    }
  }

  const finishStart = 4.30;
  const simpleClock = 2.78;

  function drawFinish(ctx, palette, time, result, still) {
    const alpha = still ? 1 : ramp(finishStart - .20, finishStart + .14, time)
      * (1 - ramp(8.02, 9, time));
    const start = 151;
    const span = 343;
    const localRatio = result.candidateTimeRatio;
    const elapsed = still ? simpleClock : Math.max(0, time - finishStart);
    rule(ctx, 22, 535, 194, palette.rule, .66);
    for (const track of [{y:239, finish:1}, {y:263, finish:localRatio}]) {
      const local = track.finish < 1;
      const progress = Math.min(elapsed / simpleClock, track.finish);
      const stop = start + span * track.finish;
      const head = start + span * progress;
      rule(ctx, start, stop, track.y, palette.trace, .26 + alpha * .22);
      if (alpha < .01) continue;
      rule(ctx, start, head, track.y, palette.ink, alpha * .7, 1.25);
      mark(ctx, [stop, track.y], 2.2, palette.trace, alpha * .54, local);
      if (palette.dark) mark(ctx, [head, track.y], 6.5, palette.ink, alpha * .10);
      mark(ctx, [head, track.y], local ? 3.25 : 2.65, palette.ink, alpha, local);
    }
  }

  // Shuffle the entire published figure in a reproducible, sign-blind order.
  function sampledPairs(observations) {
    const pairs = observations.pairs.slice();
    let seed = 0x2766e9d1;
    for (let i = pairs.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 4294967296) * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return pairs.slice(0, 104).map(([left, right, sign], i) => ({
      left: left / observations.coordinateScale,
      right: right / observations.coordinateScale,
      sign, order: i / 103,
      highlight: sign !== 0 && i % 9 === 0
    })).map(pair => ({...pair, retryCurve: strand(pair, true), crossCurve: strand(pair, false)}));
  }

  const ZERO = 132;

  function strand(pair, retry) {
    const left = ZERO - pair.left * 103;
    const right = ZERO - (retry ? pair.left : pair.right) * 103;
    // The tangents produce a loose weave while retaining both measured endpoints.
    const bend = (pair.order - .5) * .26;
    if (retry) {
      const arc = (ZERO - left) * (.15 + bend);
      return [[46,left],[191,left - arc],[371,right - arc],[514,right]];
    }
    return [[46,left],[207 + 122 * bend,mix(left,right,.05)],[350 + 118 * bend,mix(left,right,.96)],[514,right]];
  }

  function threads(ctx, palette, pairs, time, retry, staticFrame) {
    const enter = retry ? -.64 : 2.04;
    const fade = retry ? ramp(1.98, 2.77, time) : ramp(6.54, 7.97, time);
    const entryFade = retry ? ramp(0, .28, time) : 1;
    for (const pair of pairs) {
      const start = enter + pair.order * (retry ? .49 : .58);
      const age = time - start;
      const progress = staticFrame ? 1 : clamp(age / 1.11);
      const alpha = staticFrame ? 1 : entryFade * ramp(0, .25, age) * (1 - fade);
      if (alpha < .025) continue;
      const emphasis = !retry && pair.highlight;
      const ink = emphasis ? palette.event : palette.ink;
      const shape = retry ? pair.retryCurve : pair.crossCurve;
      const visible = progress === 1 ? shape : prefix(shape, progress);
      const weight = emphasis ? 1.05 : .72;
      const density = emphasis ? .76 : (palette.dark ? .25 : .27);
      strokeCurve(ctx, visible, ink, alpha * density, weight);
      const movingKnot = !staticFrame && Math.round(pair.order * 103) % 13 === 0;
      if (emphasis || (movingKnot && progress < 1)) {
        const head = visible[3];
        const finishing = progress === 1;
        mark(ctx, head, finishing ? 2.55 : 1.85, ink, alpha * (emphasis ? .92 : .41), finishing);
      }
      if (movingKnot && progress === 1) {
        const flow = ((age - 1.11) / 1.8 + pair.order) % 1;
        const visibility = Math.sin(Math.PI * flow) ** 2;
        const at = prefix(shape, flow)[3];
        mark(ctx, at, 1.42, ink, alpha * visibility * .62);
      }
    }
  }

  function asv(ctx, palette, time, pairs, still) {
    ctx.globalAlpha = .91;
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(25, ZERO);
    ctx.lineTo(535, ZERO);
    ctx.stroke();
    if (!still) threads(ctx, palette, pairs, time, true, false);
    threads(ctx, palette, pairs, time, false, still);
    // The left observations hold position as the right measurement changes.
    for (const pair of pairs) mark(ctx, [46, ZERO - pair.left * 103], 1.18, palette.trace, .24);
  }

  function paintStudy(ctx, palette, key, time, data) {
    if (key === 'refbound') {
      drawLoom(ctx, palette, time, false);
      drawFinish(ctx, palette, time, data, false);
    } else {
      asv(ctx, palette, time, data, false);
    }
  }

  // Hexo paints the first frame with exactly the browser's sample and playhead.
  if (typeof document === 'undefined') {
    module.exports = {WIDTH, HEIGHT, openingTime, sampledPairs, paintStudy};
    return;
  }

  const dataURL = document.currentScript?.dataset.researchSource;
  const root = document.documentElement;
  const lifetime = new AbortController();
  const {signal} = lifetime;

  function currentPhase(key, time, still) {
    if (key === 'refbound') return still || time >= finishStart ? 'finish' : time >= 1.88 ? 'regroup' : 'constraint';
    return still || time >= 2.77 ? 'instability' : time >= 1.98 ? 'transition' : 'stability';
  }

  function getPalette(element) {
    const value = getComputedStyle(element);
    return Object.fromEntries(['paper','ink','trace','event','rule'].map(name => [name, value.getPropertyValue('--art-' + name).trim()]));
  }

  class Plate {
    constructor(element, data) {
      this.element = element;
      this.key = element.dataset.researchArt;
      this.button = element.querySelector('.research-playback');
      this.window = element.querySelector('.research-window');
      this.canvas = this.button.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d', {alpha: true});
      this.captions = [...element.querySelectorAll('[data-art-phase]')];
      this.data = this.key === 'asv' ? sampledPairs(data.asv) : data.refbound;
      this.time = openingTime[this.key];
      if (this.key === 'refbound') {
        this.button.querySelector('[data-art-ratio]').textContent = (100 * this.data.candidateTimeRatio).toFixed(2);
      }
      this.paused = false;
      this.visible = false;
      this.ready = false;
      this.contextLost = false;
      this.phase = '';
      this.button.addEventListener('click', () => {
        this.paused = !this.paused;
        this.updateControl();
        reconcile();
      }, {signal});
      this.canvas.addEventListener('contextlost', event => {
        event.preventDefault();
        this.contextLost = true;
        this.fallback();
        reconcile();
      }, {signal});
      this.canvas.addEventListener('contextrestored', () => {
        this.contextLost = false;
        this.ctx = null;
        this.prepare();
        reconcile();
      }, {signal});
    }

    prepare() {
      this.updateControl();
      if (!this.visible || document.hidden || suspended || this.contextLost) return;
      try {
        if (!this.ctx) this.ctx = this.canvas.getContext('2d', {alpha: true});
        if (!this.ctx) throw new Error('Canvas 2D is unavailable');
        if (!this.size(this.window.clientWidth, this.window.clientHeight)) return;
        this.palette = getPalette(this.element);
        this.palette.dark = root.dataset.color === 'dark';
        this.draw();
      } catch (error) {
        this.fallback(error);
        return;
      }
      // Replace the matching vector only after the first successful draw.
      const fallback = this.element.querySelector('.research-fallback');
      delete this.element.dataset.artFailed;
      this.button.hidden = false;
      this.button.disabled = false;
      if (document.activeElement === fallback) this.button.focus({preventScroll: true});
      fallback.hidden = true;
      this.element.querySelector('.research-title-still').setAttribute('aria-hidden', 'true');
      this.element.dataset.artReady = '';
      this.ready = true;
    }

    fallback(error) {
      this.ready = false;
      this.phase = '';
      this.element.dataset.artFailed = '';
      this.button.hidden = true;
      const fallback = this.element.querySelector('.research-fallback');
      fallback.hidden = false;
      if (document.activeElement === this.button) fallback.focus({preventScroll: true});
      delete this.element.dataset.artReady;
      this.element.querySelector('.research-title-still').setAttribute('aria-hidden', 'false');
      for (const caption of this.captions) caption.setAttribute('aria-hidden', 'true');
      if (error) console.warn('[research-art] ' + this.key + ' keeps its publication figure.', error);
    }

    size(width, height) {
      if (width < 1 || height < 1) return false;
      const dpr = Math.min(devicePixelRatio || 1, pixelRatioLimit, 1400 / width, 900 / height);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      return true;
    }

    updateControl() {
      const english = root.dataset.language === 'en';
      const name = this.button.dataset.studyName;
      const play = this.paused;
      this.button.dataset.playback = play ? 'paused' : 'playing';
      const action = english ? (play ? 'Play ' : 'Pause ') : (play ? '播放 ' : '暂停 ');
      this.button.setAttribute('aria-label', action + name);
    }

    draw() {
      // These gentle scientific studies play independently of the OS motion
      // preference, as requested by the author. The native pause button remains.
      const still = false;
      const time = this.time;
      const {ctx, canvas, palette} = this;
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      ctx.globalAlpha = 1;
      // All visible traces are reconstructed from time; clear rather than paint
      // an opaque field so the CSS veil and the existing site halo can show through.
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.lineCap = 'round';
      paintStudy(ctx, palette, this.key, time, this.data);
      if (this.key === 'refbound') {
        const elapsed = time - finishStart;
        const clock = elapsed >= 8.02 - finishStart && !still ? 'reset'
          : still || elapsed >= simpleClock ? 'done'
          : elapsed >= simpleClock * this.data.candidateTimeRatio ? 'local'
          : elapsed >= -.06 ? 'running' : 'waiting';
        if (this.button.dataset.clock !== clock) this.button.dataset.clock = clock;
      }
      const phase = currentPhase(this.key, time, still);
      if (phase !== this.phase) {
        this.phase = phase;
        this.element.dataset.phase = phase;
        for (const caption of this.captions) caption.setAttribute('aria-hidden', String(caption.dataset.artPhase !== phase));
      }
      if (this.key === 'asv') {
        const channel = still || time >= 2.77 ? 'cross' : time >= 1.98 ? 'transition' : 'repeat';
        if (this.button.dataset.channel !== channel) this.button.dataset.channel = channel;
      }
    }
  }

  const plates = [];
  let frame = null;
  let lastTime = null;
  let lastPaint = null;
  let suspended = false;
  let loading = false;
  let data;
  let attempts = 0;
  let retryTimer = null;
  let nearby = false;
  const coarse = matchMedia('(pointer: coarse)').matches;
  let frameInterval = 1000 / (coarse ? 30 : 60);
  let pixelRatioLimit = coarse ? 1.5 : 2;
  let slowFrames = 0;
  let observer;
  let sizes;

  function active(plate) {
    return plate.ready && plate.visible && !plate.paused && !plate.contextLost;
  }

  function canPlay() {
    return !suspended && !document.hidden && plates.some(active);
  }

  function reconcile() {
    if (canPlay()) {
      if (frame === null) frame = requestAnimationFrame(tick);
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = lastTime = lastPaint = null;
    }
  }

  function tick(now) {
    frame = null;
    if (!canPlay()) {
      lastTime = lastPaint = null;
      return;
    }
    const delta = lastTime === null ? 0 : Math.max(0, now - lastTime) / 1000;
    lastTime = now;
    for (const plate of plates) {
      // Slow foreground frames still advance the scientific clock. Lifecycle
      // events reset lastTime, so hidden/bfcache time is never added here.
      if (active(plate)) plate.time = (plate.time + delta) % duration[plate.key];
    }
    if (lastPaint === null || now - lastPaint >= frameInterval - .5) {
      lastPaint = now;
      const start = performance.now();
      for (const plate of plates) {
        if (!active(plate)) continue;
        try {
          plate.draw();
        } catch (error) {
          plate.fallback(error);
        }
      }
      // Retain every published strand; reduce paint frequency and backing-store
      // cost if a desktop-class device repeatedly misses the rendering budget.
      const slow = performance.now() - start > 8 || delta > .035;
      slowFrames = slow ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (frameInterval < 30 && slowFrames >= 8) {
        frameInterval = 1000 / 30;
        pixelRatioLimit = 1.5;
        for (const plate of plates) plate.prepare();
      }
    }
    reconcile();
  }

  function refresh() {
    for (const plate of plates) plate.prepare();
    reconcile();
  }

  function visibleRect(element, margin = 0) {
    const box = element.getBoundingClientRect();
    const width = Math.max(0, Math.min(innerWidth + margin, box.right) - Math.max(-margin, box.left));
    const height = Math.max(0, Math.min(innerHeight + margin, box.bottom) - Math.max(-margin, box.top));
    return box.width > 0 && box.height > 0 && width * height / (box.width * box.height) >= (margin ? .001 : .12);
  }

  function syncVisibility() {
    const wasNearby = nearby;
    nearby = visibleRect(exhibition, 160);
    if (nearby && !wasNearby) attempts = 0;
    if (!nearby) clearRetry();
    for (const plate of plates) {
      const visible = visibleRect(plate.window);
      const entering = visible && !plate.visible;
      plate.visible = visible;
      if (entering || (visible && !plate.ready)) plate.prepare();
    }
    reconcile();
  }

  function installPlates() {
    for (const element of exhibition.querySelectorAll('[data-research-art]')) {
      if (plates.some(plate => plate.element === element)) continue;
      try {
        const plate = new Plate(element, data);
        plates.push(plate);
        plate.visible = visibleRect(plate.window);
        plate.prepare();
        observer?.observe(plate.window);
        sizes?.observe(plate.window);
      } catch (error) {
        // One study cannot prevent the other one from mounting.
        element.dataset.artFailed = '';
        console.warn('[research-art] A study keeps its publication figure.', error);
      }
    }
    reconcile();
  }

  function validData(value) {
    const asv = value?.asv;
    const ratio = value?.refbound?.candidateTimeRatio;
    return value?.version === 1 && Number.isFinite(ratio) && ratio > 0 && ratio <= 1 &&
      Number.isFinite(asv?.coordinateScale) && asv.coordinateScale > 0 &&
      Array.isArray(asv.pairs) && asv.pairs.length >= 104 && asv.pairs.length === asv.firstAcquisition?.steps &&
      asv.pairs.every(pair => Array.isArray(pair) && pair.length === 3 && pair.every(Number.isFinite) &&
        [-1, 0, 1].includes(pair[2]) && Number.isFinite(pair[0] / asv.coordinateScale) && Number.isFinite(pair[1] / asv.coordinateScale));
  }

  function clearRetry() {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  async function mount() {
    if (loading || signal.aborted || suspended || document.hidden || !nearby) return;
    if (data) {
      installPlates();
      return;
    }
    if (attempts >= 3) return;
    loading = true;
    attempts++;
    clearRetry();
    const request = new AbortController();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort, {once: true});
    const timeout = setTimeout(abort, 12000);
    try {
      const response = await fetch(dataURL, {signal: request.signal});
      if (!response.ok) throw new Error('Observation request returned HTTP ' + response.status);
      const value = await response.json();
      if (signal.aborted) return;
      if (!validData(value)) throw new Error('Invalid research observation data');
      data = value;
      installPlates();
      warm?.disconnect();
    } catch (error) {
      if (!signal.aborted && attempts >= 3) {
        for (const element of exhibition.querySelectorAll('[data-research-art]')) element.dataset.artFailed = '';
      }
      if (!signal.aborted) console.warn('[research-art] Publication figures remain available; data load can retry.', error);
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      loading = false;
      if (!data && !signal.aborted && !suspended && !document.hidden && nearby && attempts < 3) {
        retryTimer = setTimeout(mount, attempts === 1 ? 1000 : 4000);
      }
    }
  }

  const exhibition = document.querySelector('.about-studies');
  if (!exhibition || !dataURL) return;
  const warm = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    const entering = !nearby && entries.some(entry => entry.isIntersecting);
    nearby = entries.some(entry => entry.isIntersecting);
    if (entering) attempts = 0;
    if (nearby) mount();
    else clearRetry();
  }, {rootMargin: '160px'}) : null;
  if (warm) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const plate = plates.find(plate => plate.window === entry.target);
        if (!plate) continue;
        plate.visible = entry.isIntersecting && entry.intersectionRatio >= .12;
        if (plate.visible) plate.prepare();
      }
      reconcile();
    }, {threshold: .12});
    warm.observe(exhibition);
  }
  if ('ResizeObserver' in window) {
    sizes = new ResizeObserver(entries => {
      for (const {target} of entries) plates.find(plate => plate.window === target)?.prepare();
      reconcile();
    });
  }

  function resume() {
    if (document.hidden || suspended) {
      clearRetry();
      reconcile();
      return;
    }
    // Observers may report stale geometry after Safari restores a cached page.
    lastTime = lastPaint = null;
    syncVisibility();
    refresh();
    attempts = 0;
    mount();
  }

  if (!warm) {
    syncVisibility();
    mount();
    let geometryFrame = null;
    window.addEventListener('scroll', () => {
      if (geometryFrame !== null || document.hidden || suspended) return;
      geometryFrame = requestAnimationFrame(() => {
        geometryFrame = null;
        syncVisibility();
        mount();
      });
    }, {signal, passive: true});
    signal.addEventListener('abort', () => cancelAnimationFrame(geometryFrame), {once: true});
  }
  document.addEventListener('visibilitychange', resume, {signal});
  window.addEventListener('studio:theme', refresh, {signal});
  window.addEventListener('studio:language', () => plates.forEach(plate => plate.updateControl()), {signal});
  window.addEventListener('resize', () => {
    syncVisibility();
    refresh();
    mount();
  }, {signal, passive: true});
  window.addEventListener('online', resume, {signal});
  window.addEventListener('pagehide', event => {
    suspended = true;
    clearRetry();
    reconcile();
    if (!event.persisted) {
      lifetime.abort();
      warm?.disconnect();
      observer?.disconnect();
      sizes?.disconnect();
    }
  }, {signal});
  window.addEventListener('pageshow', () => {
    suspended = false;
    resume();
  }, {signal});
  root.dataset.research = 'active';
})();
