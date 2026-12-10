(() => {
  const room = document.querySelector('.monet-room');
  if (!room) return;

  const overlay = room.querySelector('.monet-pins');
  const view = room.querySelector('.monet-view');
  const description = room.querySelector('.monet-description');
  if (!overlay || !view || !description) return;
  const paintingOnly = view.querySelector('input');
  const pins = [...overlay.children];
  const stops = [...room.querySelectorAll('.monet-stop')];
  const lines = [...room.querySelector('.monet-lines').children];
  const notes = stops.map(stop => stop.querySelector('.monet-note'));
  if (!paintingOnly || pins.length !== stops.length || pins.length !== lines.length || notes.some(note => !note)) return;

  let selected = -1;
  let hovered = -1;
  let focused = -1;
  let dismissed = -1;

  function activeIndex() {
    if (paintingOnly.checked) return -1;
    return [hovered, focused, selected].find(index => index >= 0 && index !== dismissed) ?? -1;
  }

  function render() {
    const index = activeIndex();
    room.classList.toggle('has-location', index >= 0);
    pins.forEach((pin, i) => {
      const active = i === index;
      pin.setAttribute('aria-pressed', String(i === selected));
      for (const element of [pin, stops[i], lines[i]]) element.classList.toggle('is-located', active);
    });
    const note = index < 0 ? '' : notes[index].textContent.trim();
    const text = window.StudioLanguage ? window.StudioLanguage.t(note) : note;
    if (description.textContent !== text) description.textContent = text;
    description.classList.toggle('is-visible', index >= 0);
  }

  pins.forEach((pin, index) => {
    const name = stops[index].querySelector('.monet-name');
    pin.addEventListener('click', () => {
      const clearing = selected === index;
      selected = clearing ? -1 : index;
      hovered = focused = -1;
      // Escape and a second tap dismiss even while focus remains on the pin.
      dismissed = clearing ? index : -1;
      render();
    });
    for (const target of [pin, name]) {
      target.addEventListener('pointerenter', event => {
        // Touch uses explicit pin selection; emulated hover must not stick.
        if (event.pointerType === 'touch') return;
        hovered = index;
        dismissed = -1;
        render();
      });
      target.addEventListener('pointerleave', event => {
        if (event.pointerType === 'touch') return;
        if (hovered === index) hovered = -1;
        render();
      });
      target.addEventListener('focusin', () => {
        focused = index;
        hovered = -1;
        dismissed = -1;
        render();
      });
      target.addEventListener('focusout', event => {
        if (pin.contains(event.relatedTarget) || name.contains(event.relatedTarget)) return;
        if (focused === index) focused = -1;
        render();
      });
    }
  });

  room.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const active = activeIndex();
    if (active < 0 && selected < 0) return;
    selected = -1;
    hovered = -1;
    dismissed = focused;
    render();
    // Keep focus on the control that received Escape; no forced scroll or jump.
    event.preventDefault();
  });

  function setView() {
    overlay.hidden = paintingOnly.checked;
    room.classList.toggle('is-painting-only', paintingOnly.checked);
    selected = hovered = focused = dismissed = -1;
    render();
  }
  paintingOnly.addEventListener('change', setView);
  window.addEventListener('studio:language', render);
  // Browsers may restore checkbox state without dispatching a change event.
  window.addEventListener('pageshow', setView);
  window.addEventListener('pagehide', () => {
    selected = hovered = focused = dismissed = -1;
    render();
  });
  setView();
  view.hidden = false;
})();
