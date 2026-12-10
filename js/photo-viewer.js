(() => {
  const viewer = document.querySelector('.photo-viewer');
  const image = viewer.querySelector('img');
  const form = viewer.querySelector('form');
  const themeButton = document.getElementById('color-mode');
  const controls = themeButton.parentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let opener;
  let motion;
  let closing = false;

  function movePhoto(out) {
    // Sample an interrupted opening before measuring the untransformed image.
    const current = getComputedStyle(image).transform;
    motion?.cancel();
    if (reducedMotion.matches) return;
    const thumb = opener.querySelector('img').getBoundingClientRect();
    const box = image.getBoundingClientRect();
    if (!thumb.width || !thumb.height || !box.width || !box.height) return;
    // The dialog image uses object-fit: contain. Map its painted pixels,
    // including the centered letterboxing, back to the original print.
    const scale = Math.max(thumb.width / box.width, thumb.height / box.height);
    const x = thumb.left + thumb.width / 2 - box.left - box.width / 2;
    const y = thumb.top + thumb.height / 2 - box.top - box.height / 2;
    const atPrint = 'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
    motion = image.animate(
      {transform: out ? [current, atPrint] : [atPrint, 'none']},
      {duration: out ? 200 : 260, easing: 'cubic-bezier(.2,.7,.2,1)'}
    );
    return motion;
  }

  viewer.parentElement.addEventListener('click', event => {
    const print = event.target.closest('a.photo-print, a.photo-original');
    if (!print || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = print;
    closing = false;
    const thumb = print.querySelector('img');
    const caption = print.closest('.photo-work')?.querySelector('figcaption');
    image.src = thumb.currentSrc || thumb.src;
    image.alt = thumb.alt;
    const date = caption?.querySelector('time');
    viewer.querySelector('p').replaceChildren(caption?.querySelector('h2')?.textContent || thumb.alt);
    if (date) viewer.querySelector('p').append('　', date.cloneNode(true));
    form.append(themeButton);
    viewer.showModal();
    movePhoto(false);

    // Keep the visible print while the larger viewing copy decodes.
    if (image.src !== print.href) {
      const full = new Image();
      full.src = print.href;
      full.decode().then(() => {
        if (viewer.open && opener === print && !closing) image.src = full.src;
      }).catch(() => {}); // The responsive copy is still available offline.
    }
  });

  function close(event) {
    event.preventDefault();
    if (closing) return;
    closing = true;
    const exit = movePhoto(true);
    if (exit) exit.onfinish = () => viewer.close();
    else viewer.close();
  }
  form.addEventListener('submit', close);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) close(event);
  });
  viewer.addEventListener('cancel', close);
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    motion?.cancel();
    controls.append(themeButton);
    opener?.focus({preventScroll: true});
    opener = null;
  });
})();
