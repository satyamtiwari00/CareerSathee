/* Short career samples. No analytics, account, mentor calls or remote data. */
(() => {
  'use strict';
  const root = document.getElementById('kaam-aazmao');
  if (!root) return;
  const KEY = 'cs.trials.v1';
  const MOODS = ['I would do this again', 'I want to try a little more', 'Not right now'];
  const VOTES = [
    ['Friday at 3 p.m.', 8],
    ['Saturday at 10 a.m.', 14],
    ['Saturday at noon', 6]
  ];
  const tracks = {
    design: {
      title: 'Graphic design',
      titleLine: 'Design a poster people can read from a distance',
      work: 'Your school is holding a book fair. The poster will hang on a school wall. People walking past should be able to tell what the event is, when it happens, and where to go.',
      first: 'What should be in the largest text?',
      a: ['School name', 'Book fair', 'Everyone is welcome'],
      second: 'How would you show the time and place?',
      b: ['In small text at the bottom', 'Below the headline, in large bold text', 'In pale text over a colourful picture'],
      correct: [1, 1],
      why: ['People should notice the event name first. The school name and welcome message can come after it.', 'Putting the time and place together in clear, large text makes it easy to know where and when to go.'],
      enjoyed: 'Did you enjoy deciding what people should notice first? Next time, show a friend the poster for three seconds and ask what they remember.',
      compare: 'Guide the reader’s eye and make key information easy to find.'
    },
    data: {
      title: 'Data analysis',
      titleLine: 'Use votes to recommend a time for the fair',
      work: 'The fair committee needs to pick a time. In this fictional exercise, 40 students were asked and 28 replied. Read the table and make a recommendation.',
      first: 'Which time would you recommend based on the votes so far?',
      a: VOTES.map(row => row[0]),
      second: 'What limitation would you tell the committee about?',
      b: ['The whole school chose this time', 'There is no need to look at the table', '12 students did not respond, so the recommendation is provisional'],
      correct: [1, 2],
      why: ['Saturday at 10 a.m. received the most votes: 14. That does not make the other preferences wrong.', '12 of 40 students did not respond. The result reflects the 28 replies, not the whole school.'],
      enjoyed: 'Did you enjoy using numbers to make a decision? Next time, consider how you would hear from the students who did not reply.',
      compare: 'Make a recommendation from data and explain its limits.'
    }
  };
  const ownTrack = id => Object.prototype.hasOwnProperty.call(tracks, id);
  const valid = (r, t) => r && Number.isInteger(r.first) && r.first >= 0 && r.first < t.a.length &&
    Number.isInteger(r.second) && r.second >= 0 && r.second < t.b.length &&
    Number.isInteger(r.mood) && r.mood >= 0 && r.mood < MOODS.length;
  let persistent = true;
  const results = Object.create(null);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    for (const id of Object.keys(tracks)) {
      const r = saved[id];
      if (valid(r, tracks[id])) results[id] = {
        first: r.first, second: r.second, mood: r.mood,
        note: typeof r.note === 'string' ? r.note.trim().slice(0, 180) : '',
        next: typeof r.next === 'string' ? r.next.trim().slice(0, 140) : ''
      };
    }
  } catch (_) { /* Invalid old data or blocked storage does not prevent practice. */ }

  const el = (tag, text, className) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (className) e.className = className;
    return e;
  };
  const button = (label, type = 'button') => {
    const b = el('button', label, 'btn sm'); b.type = type; return b;
  };
  const announce = root.querySelector('[role="status"]');
  const panel = root.querySelector('.cs-trial-panel');
  const compare = root.querySelector('.cs-trial-compare');

  function updateCompare() {
    compare.replaceChildren();
    const shown = Object.keys(tracks).filter(id => results[id]);
    compare.append(el('h3', 'Your results side by side'));
    if (!shown.length) {
      compare.append(el('p', 'Try your first task. When you finish both, you can compare them here.'));
      return;
    }
    const row = el('div', '', 'cs-trial-grid');
    for (const id of Object.keys(tracks)) {
      const t = tracks[id], r = results[id], col = el('article', '', 'cs-trial-card');
      col.append(el('h4', t.title), el('p', t.compare));
      if (r) {
        col.append(el('p', 'How it felt: ' + MOODS[r.mood], 'cs-trial-mood'));
        if (id === 'data') col.append(recommendation(r).card);
        else col.append(poster(r).sample);
        if (r.note) col.append(el('p', 'Your reason: ' + r.note, 'cs-trial-note'));
      } else col.append(el('p', 'You have not tried this task yet.'));
      const open = button(r ? 'Review task' : 'Try task');
      open.setAttribute('aria-label', (r ? 'Review ' : 'Try ') + t.title);
      open.addEventListener('click', () => showTask(id));
      col.append(open);
      row.append(col);
    }
    compare.append(row);
    const tip = shown.length === 2
      ? 'Next step: try another activity in the area that made you curious. If you liked a difficult task, try it again with help. These exercises do not decide your career.'
      : 'Try the other task too. Then ask yourself: which one held your interest, and which one just felt easier?';
    compare.append(el('p', tip));
    const clear = button('Clear both task records');
    clear.addEventListener('click', () => {
      if (!window.confirm('Clear both task records? Your saved careers and other activity will not change.')) return;
      try {
        localStorage.removeItem(KEY);
      } catch (_) {
        announce.textContent = 'This browser could not clear your records.';
        return;
      }
      Object.keys(results).forEach(id => delete results[id]);
      panel.hidden = true;
      panel.replaceChildren();
      updateCompare();
      announce.textContent = 'Both task records were cleared.';
      root.querySelector('h2').focus();
    });
    compare.append(clear);
  }

  function poster(data) {
    const sample = el('div', '', 'cs-trial-poster');
    const head = el('strong', '', 'cs-trial-poster-head');
    const details = el('span', 'Saturday at 10 a.m. · School grounds', 'cs-trial-poster-details');
    const extra = el('span');
    sample.append(head, extra, details);
    const update = () => {
      head.textContent = data.first < 0 ? 'Your headline will appear here' : tracks.design.a[data.first];
      extra.textContent = tracks.design.a.filter((_, i) => data.first !== i).join(' · ');
      sample.dataset.details = ['small', 'clear', 'image'][data.second] ?? 'pending';
      const semantic = data.second === 0 ? ' (in small text)' : data.second === 2 ? ' (in pale text over the image)' : '';
      details.textContent = 'Saturday at 10 a.m. · School grounds' + semantic;
    };
    update();
    return { sample, update };
  }

  function recommendation(data) {
    const card = el('div', '', 'cs-trial-recommendation');
    const date = el('p'), limit = el('p'), next = el('p');
    card.append(el('strong', 'Your recommendation to the committee'), date, limit, next);
    const update = () => {
      date.textContent = data.first < 0 ? 'Choose a time to recommend.' : 'Suggested time: ' + VOTES[data.first][0];
      limit.textContent = data.second < 0 ? 'Choose what the committee should know about the results.' : 'What I would tell the committee: ' + tracks.data.b[data.second] + '.';
      next.textContent = data.next?.trim() ? 'Next step: ' + data.next.trim() : 'Your next step will appear here.';
    };
    update();
    return {card, update};
  }

  function voteTable() {
    const table = el('table', '', 'cs-trial-table');
    table.append(el('caption', 'Practice data: votes from 28 students'));
    const head = el('thead'), hr = el('tr');
    for (const name of ['Time', 'Votes']) {
      const cell = el('th', name); cell.scope = 'col'; hr.append(cell);
    }
    head.append(hr); table.append(head);
    const body = el('tbody');
    const format = new Intl.NumberFormat('en-IN');
    for (const [time, count] of VOTES) {
      const tr = el('tr'), th = el('th', time); th.scope = 'row';
      tr.append(th, el('td', format.format(count))); body.append(tr);
    }
    table.append(body);
    return table;
  }

  function choices(form, text, labels, name, value, change) {
    const f = el('fieldset');
    f.append(el('legend', text));
    labels.forEach((label, i) => {
      const row = el('label', '', 'cs-trial-choice');
      const input = el('input');
      input.name = name;
      input.type = 'radio';
      input.value = String(i);
      input.required = true;
      input.checked = value === i;
      input.addEventListener('change', () => { if (change) change(i); });
      row.append(input, el('span', label));
      f.append(row);
    });
    form.append(f);
  }

  function showTask(id) {
    if (!ownTrack(id)) return;
    const t = tracks[id], prior = results[id];
    const demo = { first: prior?.first ?? -1, second: prior?.second ?? -1, next: prior?.next || '' };
    const h = el('h3', t.titleLine); h.tabIndex = -1;
    panel.replaceChildren(h, el('p', t.work));
    panel.hidden = false;
    const form = el('form');
    const preview = id === 'design' ? poster(demo) : null;
    const memo = id === 'data' ? recommendation(demo) : null;
    if (memo) form.append(voteTable());
    const update = () => { preview?.update(); memo?.update(); };
    choices(form, t.first, t.a, 'first', demo.first, i => { demo.first = i; update(); });
    choices(form, t.second, t.b, 'second', demo.second, i => { demo.second = i; update(); });
    if (preview) form.append(el('p', 'Preview based on your choices:', 'cs-trial-note'), preview.sample);
    const nextStep = el('textarea');
    if (memo) {
      const label = el('label', 'What should the committee do before fixing the time? Write one small next step.');
      label.htmlFor = 'cs-trial-next';
      nextStep.id = 'cs-trial-next'; nextStep.rows = 2; nextStep.required = true;
      nextStep.minLength = 8; nextStep.maxLength = 140; nextStep.value = demo.next;
      nextStep.addEventListener('input', () => { nextStep.setCustomValidity(''); demo.next = nextStep.value; update(); });
      form.append(label, nextStep, memo.card);
    }
    choices(form, 'How did the task feel?', MOODS, 'mood', prior?.mood ?? -1);
    const noteLabel = el('label', 'What did you enjoy or find difficult? (Optional)');
    noteLabel.htmlFor = 'cs-trial-note';
    const note = el('textarea');
    note.id = 'cs-trial-note'; note.name = 'note'; note.maxLength = 180; note.rows = 2;
    note.value = prior?.note || '';
    form.append(noteLabel, note);
    const privacy = el('p', 'Do not include your name or school. Your answers stay in this browser and are not uploaded.', 'cs-trial-note');
    const save = button('See feedback', 'submit');
    form.append(privacy, save);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (memo && nextStep.value.trim().length < 8) {
        nextStep.setCustomValidity('Write at least 8 characters for your next step.');
        nextStep.reportValidity();
        return;
      }
      const values = new FormData(form);
      const r = {first: Number(values.get('first') ?? -1), second: Number(values.get('second') ?? -1),
        mood: Number(values.get('mood') ?? -1), note: note.value.trim().slice(0, 180),
        next: memo ? nextStep.value.trim().slice(0, 140) : ''};
      if (!valid(r, t)) return;
      results[id] = r;
      try { localStorage.setItem(KEY, JSON.stringify(results)); persistent = true; }
      catch (_) { persistent = false; }
      showFeedback(id, r);
      updateCompare();
      announce.textContent = persistent ? 'Your choices were saved in this browser.' : 'The browser could not save your choices. They will remain visible until you leave this page.';
    });
    panel.append(form);
    h.focus();
  }

  const workshop = document.createElement('a');
  workshop.className = 'btn';
  workshop.href = './guidance.html?lang=en';
  workshop.lang = 'en';
  workshop.textContent = 'Compare two careers';
  const heroActions = document.querySelector('.hero .cta');
  if (heroActions) {
    heroActions.append(workshop);
    const account = document.createElement('a');
    account.className = 'btn'; account.href = './account.html';
    account.lang = 'en'; account.textContent = 'Account';
    heroActions.append(account);
  }

  function showFeedback(id, r) {
    const t = tracks[id], h = el('h3', t.title + ': feedback on your choices');
    h.tabIndex = -1;
    panel.replaceChildren(h);
    const lines = el('ul', '', 'cs-trial-feedback');
    [r.first, r.second].forEach((v, i) => {
      const options = i === 0 ? t.a : t.b, same = v === t.correct[i];
      const li = el('li');
      li.append(el('strong', (same ? 'Good choice: ' : 'Reconsider this choice: ') + options[v]), el('p', t.why[i]));
      lines.append(li);
    });
    panel.append(id === 'data' ? recommendation(r).card : poster(r).sample, lines, el('p', t.enjoyed), el('p', 'This is practice feedback, not an aptitude score or a career recommendation. Your written response is not graded.', 'cs-trial-note'));
    const edit = button('Try again'), other = id === 'design' ? 'data' : 'design';
    const next = button('Try the other task');
    edit.addEventListener('click', () => showTask(id));
    next.addEventListener('click', () => showTask(other));
    const actions = el('div', '', 'cs-trial-actions'); actions.append(edit, next);
    const guide = el('a', 'Choose your next step', 'btn sm');
    guide.href = './guidance.html?lang=en&trial=' + id;
    actions.append(guide);
    panel.append(actions);
    h.focus();
  }

  root.querySelectorAll('[data-trial-start]').forEach(b => b.addEventListener('click', () => showTask(b.dataset.trialStart)));
  document.addEventListener('click', e => {
    const link = e.target instanceof Element && e.target.closest('[data-trial-career]');
    if (!link || !ownTrack(link.dataset.trialCareer)) return;
    e.preventDefault();
    document.getElementById('dlg').close();
    if (location.hash !== '#kaam-aazmao') location.hash = 'kaam-aazmao';
    showTask(link.dataset.trialCareer);
  });
  updateCompare();
})();
