(() => {
  const viewer = document.querySelector('.photo-viewer');
  const stage = viewer.querySelector('.viewer-stage');
  const image = stage.querySelector('img');
  const prints = [...viewer.parentElement.querySelectorAll('a.photo-print, a.photo-original')];
  viewer.style.setProperty('--frames', prints.length);
  const form = viewer.querySelector('form');
  const previous = viewer.querySelector('.viewer-previous');
  const next = viewer.querySelector('.viewer-next');
  const themeButton = document.getElementById('color-mode');
  const controls = themeButton.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index, requested, idle, motion, touch;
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
      const compact = wall.classList.toggle('is-sheet');
      toggle.setAttribute('aria-pressed', String(compact));
      thumbnails.forEach((img, i) => {
        img.sizes = compact ? '160px' : sizes[i];
      });
      if (!compact && index > 0) {
        prints[index].scrollIntoView({block: 'center', behavior: 'instant'});
        prints[index].focus({preventScroll: true});
      }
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

  function movePhoto(out) {
    const current = getComputedStyle(image).transform;
    motion?.cancel();
    if (reduced.matches || !image.animate) return;
    const thumb = prints[index].querySelector('img').getBoundingClientRect();
    const box = image.getBoundingClientRect();
    if (!thumb.width || !box.width || !box.height) return;
    const scale = Math.max(thumb.width / box.width, thumb.height / box.height);
    const x = thumb.left + thumb.width / 2 - box.left - box.width / 2;
    const y = thumb.top + thumb.height / 2 - box.top - box.height / 2;
    const start = 'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
    motion = image.animate({transform: out ? [current, start] : [start, 'none']},
      {duration: out ? 190 : 245, easing: 'cubic-bezier(.2,.7,.2,1)'});
    return motion;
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
    if (direction && !reduced.matches && image.animate) {
      motion?.cancel();
      const prior = image.cloneNode();
      prior.alt = '';
      prior.setAttribute('aria-hidden', 'true');
      stage.append(prior);
      const timing = {duration: 205, easing: 'cubic-bezier(.25,.7,.25,1)'};
      const fade = prior.animate({opacity: [1, 0], transform: ['none','translateX(' + -14 * direction + 'px)']}, timing);
      fade.onfinish = () => prior.remove();
      motion = image.animate({opacity: [0, 1], transform: ['translateX(' + 14 * direction + 'px)','none']}, timing);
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
    const thumb = print.querySelector('img');
    image.src = thumb.currentSrc || thumb.src;
    index = requested = prints.indexOf(print);
    describe(index);
    form.prepend(themeButton);
    viewer.showModal();
    movePhoto(false);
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
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchend', event => {
    if (!touch || window.visualViewport?.scale > 1) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    const dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      reveal();
      show(requested - Math.sign(dx));
    }
  }, {passive: true});

  function close(event) {
    event.preventDefault();
    if (closing) return;
    closing = true;
    request++;
    clearTimeout(idle);
    const rect = prints[index].getBoundingClientRect();
    if (rect.bottom < 32 || rect.top > innerHeight - 32)
      prints[index].scrollIntoView({block: 'center', behavior: 'instant'});
    const exit = movePhoto(true);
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
    if (reduced.matches) motion?.finish();
    reveal();
  });
  viewer.addEventListener('cancel', close);
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    request++;
    motion?.cancel();
    controls.append(themeButton);
    prints[index].focus({preventScroll:true});
  });
})();
