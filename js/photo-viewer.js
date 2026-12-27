(() => {
  const viewer = document.querySelector('.photo-viewer');
  const stage = viewer.querySelector('.viewer-stage');
  let image = stage.querySelector('img');
  const prints = [...viewer.parentElement.querySelectorAll('a.photo-print, a.photo-original')];
  viewer.style.setProperty('--frames', prints.length);
  const form = viewer.querySelector('form');
  const previous = viewer.querySelector('.viewer-previous');
  const next = viewer.querySelector('.viewer-next');
  const themeButton = document.getElementById('color-mode');
  const controls = themeButton.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index, requested, idle, touch, neighbor, slide;
  let closing = false;
  let request = 0;

  // Albums reuse the same prints in both layouts. Photo essays keep their own flow.
  const toggle = document.querySelector('.album-count');
  if (toggle && prints.length > 1) {
    const wall = document.getElementById('album-prints');
    const thumbnails = prints.map(print => print.querySelector('img'));
    const sizes = thumbnails.map(img => img.sizes);
    toggle.disabled = false;
    toggle.querySelector('.album-total').textContent = prints.length;
    prints[0].setAttribute('aria-current', 'true');
    toggle.addEventListener('click', () => {
      const selected = thumbnails[index || 0];
      const from = selected.getBoundingClientRect();
      const compact = wall.classList.toggle('is-sheet');
      toggle.setAttribute('aria-pressed', String(compact));
      thumbnails.forEach((img, i) => {
        img.sizes = compact ? '160px' : sizes[i];
      });
      if (!compact && index > 0) {
        prints[index].scrollIntoView({block: 'center', behavior: 'instant'});
        prints[index].focus({preventScroll: true});
      }
      if (from.bottom > 0 && from.top < innerHeight) window.StudioMotion.zoomPhoto(selected, from);
    });
  }

  function reveal(keep = false) {
    clearTimeout(idle);
    viewer.classList.remove('quiet');
    if (keep || reduced.matches || !viewer.open) return;
    idle = setTimeout(() => viewer.classList.add('quiet'), 2600);
  }

  function describe(i) {
    const thumb = prints[i].querySelector('img');
    const caption = prints[i].closest('.photo-work')?.querySelector('figcaption');
    const title = caption ? caption.querySelector('h2:not(.untitled)')?.textContent || '' : thumb.alt;
    image.alt = thumb.alt || title;
    if (toggle) {
      viewer.parentElement.querySelector('.photo-print[aria-current]')?.removeAttribute('aria-current');
      prints[i].setAttribute('aria-current', 'true');
    }
    viewer.style.setProperty('--frame', i);
    viewer.querySelector('.viewer-count').textContent = (i + 1) + ' / ' + prints.length;
    const label = viewer.querySelector('p');
    label.replaceChildren(title);
    const date = caption?.querySelector('time');
    if (date) label.append(date.cloneNode(true));
    // Keep focus inside the dialog when the active arrow reaches the end.
    previous.setAttribute('aria-disabled', String(i === 0));
    next.setAttribute('aria-disabled', String(i === prints.length - 1));
  }

  function clearSlide() {
    if (slide) slide.onfinish = null;
    slide?.cancel();
    slide = null;
    stage.style.transform = '';
    neighbor?.remove();
    neighbor = null;
    touch = null;
  }

  function adjacent(src, distance) {
    const frame = new Image();
    frame.alt = '';
    frame.setAttribute('aria-hidden', 'true');
    frame.src = src;
    frame.style.left = distance + 'px';
    stage.append(frame);
    return frame;
  }

  // Decode before changing the caption. A fast series of gestures can finish out of order.
  async function show(i) {
    if (closing || !prints[i]) return;
    requested = i;
    const id = ++request;
    const full = new Image();
    full.src = prints[i].href;
    try {
      await full.decode();
    } catch {
      const thumb = prints[i].querySelector('img');
      full.src = thumb.currentSrc || thumb.src;
      try { await full.decode(); } catch {
        if (id === request) requested = index;
        return;
      }
    }
    if (id !== request || !viewer.open) return;
    const direction = Math.sign(i - index);
    if (direction) {
      clearSlide();
      if (!window.StudioMotion.instant()) {
        neighbor = adjacent(image.src, 0);
        const travel = direction * 18;
        slide = window.StudioMotion.respond(neighbor, {opacity:[1,0], transform:['none','translateX(' + -travel + 'px)']});
        if (slide) slide.onfinish = clearSlide;
        else clearSlide();
        window.StudioMotion.respond(image, {opacity:[0,1], transform:['translateX(' + travel + 'px)','none']});
      }
    }
    image.src = full.src;
    index = i;
    describe(i);
  }

  viewer.parentElement.addEventListener('click', event => {
    const print = event.target.closest('a.photo-print, a.photo-original');
    if (!print || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    closing = false;
    viewer.classList.remove('closing');
    const thumb = print.querySelector('img');
    image.src = thumb.currentSrc || thumb.src;
    index = requested = prints.indexOf(print);
    describe(index);
    form.prepend(themeButton);
    viewer.showModal();
    window.StudioMotion.zoomPhoto(image, thumb.getBoundingClientRect());
    reveal(event.detail === 0);
    if (image.src !== print.href) show(index);
  });
  previous.addEventListener('click', () => show(requested - 1));
  next.addEventListener('click', () => show(requested + 1));
  viewer.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') reveal(!!event.target.closest('button'));
  });
  viewer.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) reveal();
  });
  viewer.addEventListener('click', event => {
    if (viewer.classList.contains('quiet')) reveal();
    else if (!reduced.matches && stage.contains(event.target)) viewer.classList.add('quiet');
  });
  // Preview only the adjacent thumbnail under the finger. A committed swipe
  // promotes that same node, then show() replaces its pixels after decoding.
  stage.addEventListener('touchstart', event => {
    if (closing || event.touches.length !== 1 || window.visualViewport?.scale > 1) return clearSlide();
    // A new drag can catch the previous one before it settles.
    let start = 0;
    if (slide?.effect.target === stage && slide.playState === 'running') {
      const transform = getComputedStyle(stage).transform;
      if (transform !== 'none') start = new DOMMatrixReadOnly(transform).m41;
      slide.onfinish = null;
      slide.cancel();
      slide = null;
      stage.style.transform = 'translateX(' + start + 'px)';
    } else clearSlide();
    const point = event.touches[0];
    touch = {x:point.clientX, y:point.clientY, time:event.timeStamp, stride:stage.clientWidth + 16, start, offset:start};
  }, {passive:true});
  stage.addEventListener('touchmove', event => {
    if (!touch || reduced.matches) return;
    const point = event.touches[0];
    const dx = point.clientX - touch.x;
    const dy = point.clientY - touch.y;
    if (!touch.direction) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 6) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5) return clearSlide();
      if (requested !== index) { request++; requested = index; }
    }
    const distance = touch.start + dx;
    const direction = -Math.sign(distance);
    if (direction !== touch.direction) {
      neighbor?.remove();
      const thumb = direction && prints[index + direction]?.querySelector('img');
      neighbor = thumb ? adjacent(thumb.currentSrc || thumb.src, direction * touch.stride) : null;
      touch.direction = direction;
    }
    touch.offset = neighbor ? distance : distance * .18;
    stage.style.transform = 'translateX(' + touch.offset + 'px)';
  }, {passive:true});
  stage.addEventListener('touchcancel', clearSlide, {passive:true});
  stage.addEventListener('touchend', event => {
    if (!touch || window.visualViewport?.scale > 1) return clearSlide();
    const point = event.changedTouches[0];
    const dx = point.clientX - touch.x;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - touch.time);
    const commit = Math.abs(dx) > 1.5 * Math.abs(point.clientY - touch.y) &&
      (Math.abs(dx) > Math.min(80,touch.stride * .16) || (Math.abs(dx) > 18 && speed > .45));
    const target = index - Math.sign(dx);
    const {offset, direction, stride} = touch;
    touch = null;
    if (commit) reveal();
    if (!offset) {
      if (commit) show(target);
      return;
    }
    let start = offset;
    if (commit && index + direction === target && neighbor?.naturalWidth) {
      [image, neighbor] = [neighbor, image];
      image.style.left = '';
      image.removeAttribute('aria-hidden');
      neighbor.setAttribute('aria-hidden', 'true');
      neighbor.style.left = -direction * stride + 'px';
      start += direction * stride;
      index = target;
      describe(index);
      show(index);
    } else if (commit) show(target);
    stage.style.transform = '';
    slide = window.StudioMotion.respond(stage, {transform:['translateX(' + start + 'px)','none']}, {duration:260});
    if (slide) slide.onfinish = clearSlide;
    else clearSlide();
  }, {passive:true});

  function close(event) {
    event.preventDefault();
    if (closing) return;
    closing = true;
    request++;
    clearSlide();
    clearTimeout(idle);
    const rect = prints[index].getBoundingClientRect();
    if (rect.bottom < 32 || rect.top > innerHeight - 32)
      prints[index].scrollIntoView({block: 'center', behavior: 'instant'});
    viewer.classList.add('closing');
    const exit = window.StudioMotion.zoomPhoto(image, prints[index].querySelector('img').getBoundingClientRect(), true);
    if (exit) exit.onfinish = () => viewer.close();
    else viewer.close();
  }
  form.addEventListener('submit', close);
  viewer.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    reveal(true);
    if (event.key === 'Escape') close(event);
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(requested + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) clearSlide();
    reveal();
  });
  viewer.addEventListener('cancel', close);
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    request++;
    clearSlide();
    controls.append(themeButton);
    prints[index].focus({preventScroll:true});
  });
})();
