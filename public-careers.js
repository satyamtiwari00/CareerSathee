(() => {
  'use strict';
  const form = document.getElementById('career-search');
  const query = document.getElementById('career-query');
  const field = document.getElementById('career-field');
  const list = document.getElementById('career-list');
  const status = document.getElementById('career-results');
  const empty = document.getElementById('career-empty');
  const normalize = x => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const cards = Array.from(list.children, node => ({
    node, field: node.dataset.field,
    words: normalize(node.textContent + ' ' + (node.dataset.aliases || '')).split(' ')
  }));
  function render() {
    const parts = normalize(query.value).split(' ').filter(Boolean);
    let matches = 0;
    for (const item of cards) {
      const shown = (!field.value || item.field === field.value) && parts.every(part => item.words.some(word => part.length <= 2 ? word === part : word.startsWith(part)));
      item.node.hidden = !shown;
      if (!shown) item.node.open = false;
      if (shown) matches++;
    }
    status.textContent = matches + (matches === 1 ? ' career option' : ' career options');
    empty.hidden = matches !== 0;
  }
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  query.addEventListener('input', render);
  field.addEventListener('change', render);
  const initialQuery = new URLSearchParams(window.location.search).get('q');
  if (initialQuery) {
    query.value = initialQuery.slice(0, 120);
    render();
  }
  form.hidden = false;
})();
