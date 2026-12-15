(() => {
  'use strict';
  const sidebar = document.getElementById('workspace-nav');
  if (!sidebar) return;
  const shell = sidebar.closest('.ws-layout');
  const menu = document.getElementById('ws-menu');
  const top = menu.closest('header');
  const nav = [...sidebar.querySelectorAll('[data-view]')];
  const screens = [...document.querySelectorAll('[data-screen]')];
  const labels = Object.fromEntries(nav.map(a => [a.dataset.view, a.textContent]));
  const narrow = matchMedia('(max-width: 760px)');
  const shapes = {
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
    browse: '<path d="M12 7c-2-2-5-3-9-2v14c4-1 7 0 9 2 2-2 5-3 9-2V5c-4-1-7 0-9 2Zm0 0v14"/>',
    'mentor-view': '<path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4A8 8 0 1 1 20 11.5Z"/><path d="M8.5 11.5h7"/>',
    settings: '<path d="M4 7h8m4 0h4M4 12h3m4 0h9M4 17h10m4 0h2"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>',
    'kaam-aazmao': '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6m-6 4h6"/>',
    account: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>'
  };
  const icon = id => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[id]+'</svg>';
  function decorate(a, id) {
    const label = a.textContent.trim(), span = document.createElement('span');
    span.className = 'ws-nav-label'; span.textContent = label;
    a.innerHTML = icon(id); a.append(span); a.title = label;
  }
  nav.forEach(a=>decorate(a,a.dataset.view));
  decorate(sidebar.querySelector('.ws-account'),'account');
  const brand = sidebar.querySelector('.ws-brand');
  const label = document.createElement('span'); label.className='ws-nav-label'; label.textContent='Career Saathi';
  brand.replaceChildren(brand.querySelector('img'),label); brand.title='Career Saathi';
  function button(className, label, glyph) {
    const b=document.createElement('button'); b.type='button'; b.className=className;
    b.setAttribute('aria-label',label); b.title=label; b.innerHTML=icon(glyph); return b;
  }
  const close=button('ws-drawer-close ws-icon','Close navigation','close');
  sidebar.prepend(close);
  const toggle=button('ws-desktop-toggle ws-icon','Collapse sidebar','panel');
  toggle.setAttribute('aria-controls',sidebar.id); top.prepend(toggle);
  // Reuse the same navigation on desktop and in a true mobile top layer.
  const drawerDialog = document.createElement('dialog');
  drawerDialog.id = 'ws-drawer';
  drawerDialog.className = 'ws-drawer';
  drawerDialog.setAttribute('aria-label', 'Workspace navigation');
  document.body.append(drawerDialog);
  const navHome = document.createComment('Desktop workspace navigation');
  sidebar.before(navHome);
  menu.setAttribute('aria-controls', drawerDialog.id);
  menu.setAttribute('aria-haspopup', 'dialog');
  const find = document.createElement('button');
  find.type = 'button';
  find.className = 'ws-find';
  find.textContent = 'Filters';
  find.hidden = true;
  top.append(find);
  find.onclick = () => {
    const search = document.getElementById('q');
    search.scrollIntoView({block:'start', behavior:'instant'});
    search.focus({preventScroll:true});
  };
  const settingsButton = button('ws-settings','Settings','settings');
  const settingsLabel = document.createElement('span');
  settingsLabel.className = 'ws-nav-label';
  settingsLabel.textContent = 'Settings';
  settingsButton.append(settingsLabel);
  sidebar.querySelector('.ws-account').before(settingsButton);
  const settings = document.createElement('dialog');
  settings.className = 'ws-settings-dialog';
  settings.id = 'ws-settings';
  settings.setAttribute('aria-labelledby','ws-settings-title');
  settingsButton.setAttribute('aria-haspopup','dialog');
  settingsButton.setAttribute('aria-controls',settings.id);
  settings.innerHTML = '<div class="ws-settings-body"><div class="ws-settings-heading"><h2 id="ws-settings-title">Settings</h2></div><p>Make the workspace easier to read. These preferences stay on this device.</p><label>Appearance<select id="cs-appearance"><option value="system">System default</option><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Career card density<select id="cs-density"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label></div>';
  const settingsClose = button('ws-icon','Close settings','close');
  settings.querySelector('.ws-settings-heading').append(settingsClose);
  document.body.append(settings);
  const root = document.documentElement;
  const appearance = settings.querySelector('#cs-appearance');
  const density = settings.querySelector('#cs-density');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  function preference(key, choices, fallback) {
    try { const saved = localStorage.getItem(key); return choices.includes(saved) ? saved : fallback; }
    catch { return fallback; }
  }
  appearance.value = preference('cs.ui.appearance',['system','light','dark'],'system');
  density.value = preference('cs.ui.density',['comfortable','compact'],'comfortable');
  function applyAppearance() {
    if (appearance.value === 'system') delete root.dataset.theme;
    else root.dataset.theme = appearance.value;
    const dark = appearance.value === 'dark' || (appearance.value === 'system' && systemDark.matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1e201e' : '#faf9f6');
  }
  function applyDensity() { root.dataset.cardDensity = density.value; }
  function save(key,value) { try { localStorage.setItem(key,value); } catch {} }
  appearance.onchange = () => { applyAppearance(); save('cs.ui.appearance',appearance.value); };
  density.onchange = () => { applyDensity(); save('cs.ui.density',density.value); };
  systemDark.addEventListener('change',applyAppearance);
  applyAppearance();
  applyDensity();
  settingsButton.onclick = () => {
    drawer(false);
    settings.showModal();
    root.classList.add('ws-settings-open');
    appearance.focus();
  };
  settingsClose.onclick = () => settings.close();
  settings.addEventListener('close',() => {
    root.classList.remove('ws-settings-open');
    (narrow.matches ? menu : settingsButton).focus();
  });
  let current='', opened=false, collapsed=false;
  try { collapsed=localStorage.getItem('cs.ui.sidebar')==='compact'; } catch {}
  function setCompact() {
    shell.classList.toggle('is-compact',collapsed);
    const title=collapsed?'Expand sidebar':'Collapse sidebar';
    toggle.setAttribute('aria-label',title); toggle.title=title;
    toggle.setAttribute('aria-expanded',String(!collapsed));
  }
  toggle.onclick=()=>{
    collapsed=!collapsed;
    try { localStorage.setItem('cs.ui.sidebar',collapsed?'compact':'expanded'); } catch {}
    setCompact();
  };
  setCompact();
  function drawer(open, returnFocus=false) {
    open = open && narrow.matches;
    if (open === opened) return;
    opened = open;
    menu.setAttribute('aria-expanded', String(opened));
    document.documentElement.classList.toggle('ws-drawer-open', opened);
    if (opened) {
      drawerDialog.append(sidebar);
      drawerDialog.showModal();
      close.focus();
    } else {
      drawerDialog.close();
      navHome.after(sidebar);
      if (returnFocus && narrow.matches) menu.focus();
    }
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
    find.hidden = id !== 'browse';
    drawer(false);
    const mentor = document.getElementById('mentor');
    if (id !== 'mentor-view' && mentor.open) mentor.close();
    if (changed) window.scrollTo(0, 0);
    if (id === 'mentor-view' && openMentor && !mentor.open) window.CSMentor?.open();
  }
  window.CSWorkspace = { show(id, openMentor = true) {
    if (location.hash !== '#' + id) {
      const url = new URL(location.href);
      url.hash = id;
      history.pushState(null, '', url);
    }
    apply(id, openMentor);
  } };
  function route() { apply(location.hash.slice(1), true); }
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  narrow.addEventListener('change',()=>drawer(false));
  menu.onclick=()=>drawer(!opened);
  close.onclick=()=>drawer(false,true);
  drawerDialog.addEventListener('cancel', event => {
    event.preventDefault();
    drawer(false, true);
  });
  let startedOutside = false;
  drawerDialog.addEventListener('pointerdown', event => { startedOutside = event.target === drawerDialog; });
  drawerDialog.addEventListener('click', event => {
    if (startedOutside && event.target === drawerDialog) drawer(false, true);
    startedOutside = false;
  });
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]:not([data-trial-career])');
    if (!a || !Object.hasOwn(labels, a.hash.slice(1)) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.CSWorkspace.show(a.hash.slice(1));
    if(current==='mentor-view'&&document.activeElement?.closest('#mentor-view'))return;
    const heading = document.querySelector('#' + current + ' h1, #' + current + ' h2');
    if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
  });
  route();
})();
