(() => {
  'use strict';
  const sidebar = document.getElementById('workspace-nav');
  if (!sidebar) return;
  const menu = document.getElementById('ws-menu');
  const nav = [...sidebar.querySelectorAll('[data-view]')];
  const screens = [...document.querySelectorAll('[data-screen]')];
  const labels = Object.fromEntries(nav.map(a => [a.dataset.view, a.textContent]));
  let current = '';
  function drawer(open) {
    menu.setAttribute('aria-expanded', String(open));
    sidebar.classList.toggle('is-open', open);
  }
  function apply(id, openMentor) {
    if (!Object.hasOwn(labels, id)) id = 'overview';
    const changed = current !== id;
    current = id;
    for (const screen of screens) screen.hidden = screen.id !== id;
    for (const a of nav) {
      if (a.dataset.view === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    document.getElementById('ws-current').textContent = labels[id];
    document.getElementById('ws-sources').hidden = id !== 'browse';
    drawer(false);
    const mentor = document.getElementById('mentor');
    if (id !== 'mentor-view' && mentor.open) mentor.close();
    if (changed) window.scrollTo(0, 0);
    if (id === 'mentor-view' && openMentor && !mentor.open) window.CSMentor?.open();
  }
  window.CSWorkspace = { show(id, openMentor = true) {
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    apply(id, openMentor);
  } };
  function route() { apply(location.hash.slice(1), true); }
  addEventListener('hashchange', route);
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  menu.onclick = () => drawer(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { drawer(false); menu.focus(); }
  });
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]:not([data-trial-career])');
    if (!a || !Object.hasOwn(labels, a.hash.slice(1)) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.CSWorkspace.show(a.hash.slice(1));
    const heading = document.querySelector('#' + current + ' h1, #' + current + ' h2');
    if (heading && current !== 'mentor-view') { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
  });
  route();
})();
