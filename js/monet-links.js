(() => {
  function redirectOrrery() {
    if (location.hash === '#orrery') location.replace('/about/#orrery');
  }
  window.addEventListener('hashchange', redirectOrrery);
  redirectOrrery();

  const room = document.querySelector('.monet-room');
  if (!room) return;

  const overlay = room.querySelector('.monet-pins');
  const pins = [...overlay.children];
  const stops = [...room.querySelectorAll('.monet-stop')];
  const lines = [...room.querySelector('.monet-lines').children];
  const view = room.querySelector('.monet-view');
  const paintingOnly = view.querySelector('input');
  let selected = -1;

  function select(index) {
    selected = index;
    pins.forEach((pin, i) => {
      const active = i === index;
      pin.setAttribute('aria-pressed', String(active));
      stops[i].classList.toggle('is-selected', active);
      lines[i].classList.toggle('is-selected', active);
      stops[i].querySelector('.monet-note').hidden = !active;
    });
  }

  pins.forEach((pin, index) => {
    const name = stops[index].querySelector('.monet-name');
    pin.addEventListener('click', () => {
      select(selected === index ? -1 : index);
      if (selected === index) name.querySelector('a').focus({preventScroll: true});
    });
    function locate() {
      const active = pin.matches(':hover, :focus-visible') || name.matches(':hover, :focus-within');
      lines[index].classList.toggle('is-located', active);
      stops[index].classList.toggle('is-located', active);
      pin.classList.toggle('is-located', active);
    }
    for (const target of [pin, name]) {
      for (const event of ['pointerenter','pointerleave','focusin','focusout']) {
        target.addEventListener(event, locate);
      }
    }
  });
  room.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected !== -1) {
      const pin = pins[selected];
      select(-1);
      pin.focus({preventScroll: true});
    }
  });
  function setView() {
    overlay.hidden = paintingOnly.checked;
    select(-1);
  }
  paintingOnly.addEventListener('change', setView);
  setView();
  view.hidden = false;
})();
