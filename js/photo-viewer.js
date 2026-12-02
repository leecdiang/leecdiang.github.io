(() => {
  const viewer = document.querySelector('.photo-viewer');
  const image = viewer.querySelector('img');
  const themeButton = document.getElementById('color-mode');
  const controls = themeButton.parentElement;

  document.querySelector('.photo-wall').addEventListener('click', event => {
    const print = event.target.closest('.photo-print');
    if (!print || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const caption = print.closest('figure').querySelector('figcaption');
    image.src = print.href;
    image.alt = print.querySelector('img').alt;
    viewer.querySelector('p').replaceChildren(caption.querySelector('h2').textContent, '　', caption.querySelector('time').cloneNode(true));
    viewer.querySelector('form').append(themeButton);
    viewer.showModal();
  });
  viewer.addEventListener('close', () => controls.append(themeButton));
})();
