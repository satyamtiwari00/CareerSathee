/* Short career samples. No analytics, account, mentor calls or remote data. */
(() => {
  'use strict';
  const root = document.getElementById('kaam-aazmao');
  if (!root) return;
  const KEY = 'cs.trials.v1';
  const MOODS = ['फिर करना चाहूँगा', 'थोड़ा और आज़माना है', 'अभी नहीं'];
  const VOTES = [
    ['शुक्रवार, दोपहर ३ बजे', 8],
    ['शनिवार, सुबह १० बजे', 14],
    ['शनिवार, दोपहर १२ बजे', 6]
  ];
  const tracks = {
    design: {
      title: 'ग्राफ़िक डिज़ाइन',
      titleLine: 'ऐसा पोस्टर बनाओ जिसे दूर से पढ़ सकें',
      work: 'तुम्हारा स्कूल पुस्तक मेला लगा रहा है। पोस्टर स्कूल की दीवार पर लगेगा। चलते-चलते पढ़ने वाले को तुरंत पता चलना चाहिए कि क्या है, कब है और कहाँ है।',
      first: 'सबसे बड़े अक्षरों में क्या लिखोगे?',
      a: ['स्कूल का नाम', 'पुस्तक मेला', 'सभी का स्वागत है'],
      second: 'समय और जगह कैसे दिखाओगे?',
      b: ['छोटे अक्षरों में सबसे नीचे', 'शीर्षक के नीचे, बड़े और गहरे अक्षरों में', 'रंगीन चित्र के ऊपर हल्के अक्षरों में'],
      correct: [1, 1],
      why: ['पहली नज़र में कार्यक्रम का नाम दिखना चाहिए। स्कूल का नाम और स्वागत की बात उसके बाद आ सकती हैं।', 'समय और जगह को साथ में, साफ़ और बड़े अक्षरों में रखने से अगला कदम समझ आता है।'],
      enjoyed: 'क्या तुम्हें यह तय करना अच्छा लगा कि पहले क्या दिखे? अगली बार एक दोस्त को पोस्टर तीन सेकंड दिखाओ और पूछो कि उसे क्या याद रहा।',
      compare: 'दर्शक की नज़र समझना और जानकारी साफ़ दिखाना'
    },
    data: {
      title: 'डेटा विश्लेषण',
      titleLine: 'मतों के आधार पर मेले का समय सुझाओ',
      work: 'सोचो कि मेले की टीम को समय चुनना है। यह अभ्यास काल्पनिक है: ४० छात्रों से पूछा गया; २८ ने जवाब दिया। नीचे की तालिका देखकर समिति के लिए एक सिफ़ारिश बनाओ।',
      first: 'अभी मिले मतों के आधार पर किस समय का सुझाव दोगे?',
      a: VOTES.map(row => row[0]),
      second: 'समिति को सुझाव की कौन-सी सीमा बताओगे?',
      b: ['कहेंगे कि पूरे स्कूल ने इसी समय को चुना', 'कहेंगे कि तालिका देखने की ज़रूरत नहीं है', 'कहेंगे कि १२ छात्रों का जवाब नहीं आया, इसलिए प्रस्ताव अभी पक्का नहीं है'],
      correct: [1, 2],
      why: ['शनिवार सुबह १० बजे के लिए सबसे ज़्यादा, १४ मत मिले। इसका मतलब बाकी मत गलत नहीं हैं।', '४० में से १२ ने जवाब नहीं दिया। जो नतीजा है, वह जवाब देने वाले २८ छात्रों का है, पूरे स्कूल का नहीं।'],
      enjoyed: 'क्या तुम्हें संख्याओं से निर्णय निकालना अच्छा लगा? अगली बार पूछो कि जवाब न देने वाले छात्रों से राय कैसे ली जाए।',
      compare: 'संख्याओं से सुझाव देना और उसकी सीमा पहचानना'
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
    compare.append(el('h3', 'अपने दोनों अनुभव मिलाकर देखो'));
    if (!shown.length) {
      compare.append(el('p', 'पहला काम करके देखो। दोनों काम पूरे होने पर यहाँ साथ-साथ दिखेंगे।'));
      return;
    }
    const row = el('div', '', 'cs-trial-grid');
    for (const id of Object.keys(tracks)) {
      const t = tracks[id], r = results[id], col = el('article', '', 'cs-trial-card');
      col.append(el('h4', t.title), el('p', t.compare));
      if (r) {
        col.append(el('p', 'तुम्हारा अनुभव: ' + MOODS[r.mood], 'cs-trial-mood'));
        if (id === 'data') col.append(recommendation(r).card);
        else col.append(poster(r).sample);
        if (r.note) col.append(el('p', 'तुम्हारी वजह: ' + r.note, 'cs-trial-note'));
      } else col.append(el('p', 'यह काम अभी नहीं आज़माया।'));
      const open = button(r ? 'फिर से देखो' : 'यह काम आज़माओ');
      open.setAttribute('aria-label', t.title + (r ? ' फिर से देखो' : ' आज़माओ'));
      open.addEventListener('click', () => showTask(id));
      col.append(open);
      row.append(col);
    }
    compare.append(row);
    const tip = shown.length === 2
      ? 'अगला कदम: जिस काम में जिज्ञासा बनी रही, उसका एक अलग काम आज़माओ। अगर काम पसंद आया पर कठिन लगा, तो मदद लेकर फिर करो। यहाँ कोई करियर तय नहीं होता।'
      : 'दूसरा काम भी आज़माओ। तुलना आसान होगी: कहाँ दिल लगा, और कहाँ सिर्फ़ काम आसान लगा?';
    compare.append(el('p', tip));
    const clear = button('इन दोनों अभ्यासों का रिकॉर्ड हटाओ');
    clear.addEventListener('click', () => {
      if (!window.confirm('दोनों अभ्यासों का रिकॉर्ड हटाएँ? बाकी करियर सूची और गतिविधियाँ नहीं बदलेंगी।')) return;
      try {
        localStorage.removeItem(KEY);
      } catch (_) {
        announce.textContent = 'इस ब्राउज़र ने रिकॉर्ड हटाने की अनुमति नहीं दी।';
        return;
      }
      Object.keys(results).forEach(id => delete results[id]);
      panel.hidden = true;
      panel.replaceChildren();
      updateCompare();
      announce.textContent = 'अभ्यासों का रिकॉर्ड हटा दिया गया।';
      root.querySelector('h2').focus();
    });
    compare.append(clear);
  }

  function poster(data) {
    const sample = el('div', '', 'cs-trial-poster');
    const head = el('strong', '', 'cs-trial-poster-head');
    const details = el('span', 'शनिवार, सुबह १० बजे · स्कूल का मैदान', 'cs-trial-poster-details');
    const extra = el('span');
    sample.append(head, extra, details);
    const update = () => {
      head.textContent = data.first < 0 ? 'तुम्हारा शीर्षक यहाँ दिखेगा' : tracks.design.a[data.first];
      extra.textContent = tracks.design.a.filter((_, i) => data.first !== i).join(' · ');
      sample.dataset.details = ['small', 'clear', 'image'][data.second] ?? 'pending';
      const semantic = data.second === 0 ? ' (छोटे अक्षरों में)' : data.second === 2 ? ' (चित्र पर हल्के अक्षरों में)' : '';
      details.textContent = 'शनिवार, सुबह १० बजे · स्कूल का मैदान' + semantic;
    };
    update();
    return { sample, update };
  }

  function recommendation(data) {
    const card = el('div', '', 'cs-trial-recommendation');
    const date = el('p'), limit = el('p'), next = el('p');
    card.append(el('strong', 'समिति के लिए तुम्हारा सुझाव'), date, limit, next);
    const update = () => {
      date.textContent = data.first < 0 ? 'अपना सुझाया समय चुनो।' : 'प्रस्तावित समय: ' + VOTES[data.first][0] + '।';
      limit.textContent = data.second < 0 ? 'बताओ कि समिति को नतीजे के बारे में क्या जानना चाहिए।' : 'समिति से कहूँगा: ' + tracks.data.b[data.second] + '।';
      next.textContent = data.next?.trim() ? 'अगला कदम: ' + data.next.trim() : 'अगला कदम यहाँ दिखेगा।';
    };
    update();
    return {card, update};
  }

  function voteTable() {
    const table = el('table', '', 'cs-trial-table');
    table.append(el('caption', 'अभ्यास के आँकड़े: जवाब देने वाले २८ छात्रों के मत'));
    const head = el('thead'), hr = el('tr');
    for (const name of ['समय', 'मत']) {
      const cell = el('th', name); cell.scope = 'col'; hr.append(cell);
    }
    head.append(hr); table.append(head);
    const body = el('tbody');
    const format = new Intl.NumberFormat('hi-IN-u-nu-deva');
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
    if (preview) form.append(el('p', 'तुम्हारे चुनाव से बना नमूना:', 'cs-trial-note'), preview.sample);
    const nextStep = el('textarea');
    if (memo) {
      const label = el('label', 'समय पक्का करने से पहले समिति क्या करे? एक छोटा कदम लिखो।');
      label.htmlFor = 'cs-trial-next';
      nextStep.id = 'cs-trial-next'; nextStep.rows = 2; nextStep.required = true;
      nextStep.minLength = 8; nextStep.maxLength = 140; nextStep.value = demo.next;
      nextStep.addEventListener('input', () => { nextStep.setCustomValidity(''); demo.next = nextStep.value; update(); });
      form.append(label, nextStep, memo.card);
    }
    choices(form, 'काम करते समय कैसा लगा?', MOODS, 'mood', prior?.mood ?? -1);
    const noteLabel = el('label', 'कौन-सा हिस्सा अच्छा लगा या मुश्किल था? (लिखना ज़रूरी नहीं)');
    noteLabel.htmlFor = 'cs-trial-note';
    const note = el('textarea');
    note.id = 'cs-trial-note'; note.name = 'note'; note.maxLength = 180; note.rows = 2;
    note.value = prior?.note || '';
    form.append(noteLabel, note);
    const privacy = el('p', 'अपना नाम या स्कूल मत लिखो। ये जवाब सिर्फ़ इसी ब्राउज़र में रहते हैं, कहीं भेजे नहीं जाते।', 'cs-trial-note');
    const save = button('अपने काम पर सुझाव देखो', 'submit');
    form.append(privacy, save);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (memo && nextStep.value.trim().length < 8) {
        nextStep.setCustomValidity('कम से कम ८ अक्षरों में अपना अगला कदम लिखो।');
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
      announce.textContent = persistent ? 'तुम्हारे चुनाव इसी ब्राउज़र में सहेजे गए।' : 'ब्राउज़र में सहेज नहीं पाए। इस पन्ने को बंद करने तक तुम्हारे चुनाव दिखेंगे।';
    });
    panel.append(form);
    h.focus();
  }

  const workshop = document.createElement('a');
  workshop.className = 'btn';
  const updateWorkshop = () => {
    const hi = document.documentElement.lang === 'hi';
    workshop.href = './guidance.html?lang=' + (hi ? 'hi' : 'en');
    workshop.lang = hi ? 'hi' : 'en';
    workshop.textContent = hi ? 'दो करियर की तुलना करो' : 'Compare two careers';
  };
  const heroActions = document.querySelector('.hero .cta');
  if (heroActions) {
    updateWorkshop();
    heroActions.append(workshop);
    const account = document.createElement('a');
    account.className = 'btn'; account.href = './account.html';
    const updateAccount = () => {const hi = document.documentElement.lang === 'hi';account.lang=hi?'hi':'en';account.textContent=hi?'खाता':'Account';};
    updateAccount();heroActions.append(account);
    new MutationObserver(() => {updateWorkshop();updateAccount();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }

  function showFeedback(id, r) {
    const t = tracks[id], h = el('h3', t.title + ': तुम्हारे चुनाव पर सुझाव');
    h.tabIndex = -1;
    panel.replaceChildren(h);
    const lines = el('ul', '', 'cs-trial-feedback');
    [r.first, r.second].forEach((v, i) => {
      const options = i === 0 ? t.a : t.b, same = v === t.correct[i];
      const li = el('li');
      li.append(el('strong', (same ? 'अच्छा चुनाव: ' : 'इस चुनाव पर फिर सोचो: ') + options[v]), el('p', t.why[i]));
      lines.append(li);
    });
    panel.append(id === 'data' ? recommendation(r).card : poster(r).sample, lines, el('p', t.enjoyed), el('p', 'ये अभ्यास के सुझाव हैं, योग्यता का अंक या कोई करियर सलाह नहीं। लिखी हुई टिप्पणी की जाँच नहीं होती।', 'cs-trial-note'));
    const edit = button('फिर से आज़माओ'), other = id === 'design' ? 'data' : 'design';
    const next = button('दूसरा काम आज़माओ');
    edit.addEventListener('click', () => showTask(id));
    next.addEventListener('click', () => showTask(other));
    const actions = el('div', '', 'cs-trial-actions'); actions.append(edit, next);
    const guide = el('a', 'इस अनुभव से अगला कदम चुनो', 'btn sm');
    guide.href = './guidance.html?lang=hi&trial=' + id;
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
