/* Career Saathi AI Mentor: chat window.
   Talks only to this project's own backend (/api/chat). The NVIDIA key never reaches the browser.
   Chats are saved in this browser (localStorage) and nowhere else. */
(function () {
  'use strict';
  const CS = window.CS;
  if (!CS) return;

  const MAXLEN = 1500;
  const MAX_CHATS = 20, MAX_MSGS = 60;
  const KEY = 'cs.mentor.v1', KEY_SHARE = 'cs.mentor.share';
  const meta = document.querySelector('meta[name="mentor-api"]');
  const BASE = ((meta && meta.content) || '').trim().replace(/\/+$/, '');
  const CHAT_URL = BASE + '/api/chat', HEALTH_URL = BASE + '/api/health';

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- text ---------- */
  const M = {
    en: {
      title: 'AI Mentor', sub: 'Ask about careers, subjects and skills', open: 'Ask the AI Mentor',
      note: 'AI can make mistakes. It does not know current fees, cut-offs or admission rules, so check official websites. Chats stay on this device.',
      placeholder: 'Type your question…', send: 'Send', stop: 'Stop', newChat: 'New chat', history: 'Past chats', close: 'Close',
      replyLang: 'Reply in', auto: 'Auto', hinglish: 'Hinglish',
      hello: 'Hi, I am your Career Mentor',
      helloBody: 'Ask me about careers, subjects after Class 10, skills to build, or how to try a career at home. I explain in simple words and show more than one option.',
      tryAsking: 'Try asking',
      you: 'You', mentor: 'Mentor', typing: 'Mentor is typing',
      retry: 'Try again', retryIn: s => `Try again in ${s}s`, checkAgain: 'Check again', checking: 'Checking…',
      stopped: 'You stopped this answer.', cut: 'This answer was cut off.',
      share: 'Share my “I enjoyed this” list with the Mentor', about: 'About', remove: 'Remove',
      histEmpty: 'No past chats yet.', clearAll: 'Delete all chats', clearConfirm: 'Delete all saved chats on this device?',
      del: 'Delete this chat', untitled: 'New chat', back: 'Back to chat',
      offTitle: 'The Mentor is not set up yet',
      offBody: 'The website owner needs to add the AI key on the server. Everything else in Career Saathi works as usual.',
      unreachTitle: 'Cannot reach the Mentor',
      unreachBody: 'Check your internet. If you are online, the Mentor may not be connected to this website yet.',
      follow: ['Make a roadmap for this', 'Compare with another career', 'Suggest a home activity', 'Explain more simply'],
      starters: {
        auto: ['I like computers and art. What careers could I explore?', 'Compare a Doctor and a Biotechnologist for me.', 'Which subjects can I take after Class 10?', 'Make a skill roadmap for becoming a graphic designer.', 'Give me a small activity to try a career at home.'],
        hi: ['मुझे कंप्यूटर और कला पसंद है। मुझे कौन से करियर देखने चाहिए?', 'डॉक्टर और बायोटेक्नोलॉजिस्ट की तुलना करो।', 'कक्षा 10 के बाद मैं कौन से विषय ले सकता हूँ?', 'ग्राफ़िक डिज़ाइनर बनने का स्किल रोडमैप बनाओ।', 'घर पर कोई करियर आज़माने की छोटी गतिविधि बताओ।'],
        hinglish: ['Mujhe computer aur art pasand hai. Mujhe kaun se career dekhne chahiye?', 'Doctor aur Biotechnologist ka comparison karo.', 'Class 10 ke baad kaun se subjects le sakte hain?', 'Graphic designer banne ka skill roadmap banao.', 'Ghar par career try karne ki ek chhoti activity batao.']
      },
      err: {
        not_configured: 'The Mentor is not set up on this website yet.',
        rate_limited: 'You are sending messages very fast. Please wait a moment.',
        busy: 'The Mentor is busy right now. Please try again in a minute.',
        timeout: 'The Mentor took too long to answer. Please try again.',
        server_misconfigured: 'The Mentor is not set up correctly. Please tell the website owner.',
        model_unavailable: 'The AI model is not available right now. Please tell the website owner.',
        upstream_unreachable: 'The AI service could not be reached. Please try again.',
        upstream_error: 'The AI service had a problem. Please try again.',
        empty_reply: 'The Mentor did not send any answer. Please try again.',
        stream_interrupted: 'The connection broke while the Mentor was answering.',
        offline: 'You are offline. Connect to the internet and try again.',
        network: 'Could not reach the Mentor. Check your internet and try again.',
        not_connected: 'The Mentor is not connected to this website yet.',
        message_too_long: 'That message is too long. Please shorten it.',
        origin_not_allowed: 'This website is not allowed to use the Mentor. Please tell the website owner.',
        generic: 'Something went wrong. Please try again.'
      }
    },
    hi: {
      title: 'AI मेंटर', sub: 'करियर, विषय और स्किल के बारे में पूछो', open: 'AI मेंटर से पूछो',
      note: 'AI गलती कर सकता है। उसे आज की फ़ीस, कट-ऑफ़ या दाख़िले के नियम नहीं पता, इसलिए आधिकारिक वेबसाइट देखो। चैट इसी डिवाइस पर रहती है।',
      placeholder: 'अपना सवाल लिखो…', send: 'भेजो', stop: 'रोको', newChat: 'नई चैट', history: 'पुरानी चैट', close: 'बंद करो',
      replyLang: 'जवाब की भाषा', auto: 'अपने-आप', hinglish: 'Hinglish',
      hello: 'नमस्ते, मैं तुम्हारा करियर मेंटर हूँ',
      helloBody: 'मुझसे करियर, कक्षा 10 के बाद के विषय, सीखने लायक स्किल, या घर पर कोई करियर आज़माने के बारे में पूछो। मैं आसान शब्दों में समझाता हूँ और एक से ज़्यादा रास्ते दिखाता हूँ।',
      tryAsking: 'ये पूछकर देखो',
      you: 'तुम', mentor: 'मेंटर', typing: 'मेंटर लिख रहा है',
      retry: 'फिर कोशिश करो', retryIn: s => `${s} सेकंड बाद फिर कोशिश करो`, checkAgain: 'दोबारा जाँचो', checking: 'जाँच रहे हैं…',
      stopped: 'तुमने यह जवाब रोक दिया।', cut: 'यह जवाब बीच में कट गया।',
      share: 'मेरी “मुझे मज़ा आया” सूची मेंटर के साथ साझा करो', about: 'विषय', remove: 'हटाओ',
      histEmpty: 'अभी कोई पुरानी चैट नहीं है।', clearAll: 'सभी चैट मिटाओ', clearConfirm: 'इस डिवाइस पर सहेजी सभी चैट मिटा दें?',
      del: 'यह चैट मिटाओ', untitled: 'नई चैट', back: 'चैट पर वापस',
      offTitle: 'मेंटर अभी चालू नहीं है',
      offBody: 'वेबसाइट के मालिक को सर्वर पर AI की-की (key) जोड़नी होगी। Career Saathi का बाकी सब पहले जैसा चलता है।',
      unreachTitle: 'मेंटर से जुड़ नहीं पा रहे',
      unreachBody: 'अपना इंटरनेट देखो। अगर इंटरनेट चल रहा है, तो हो सकता है मेंटर इस वेबसाइट से अभी जुड़ा नहीं है।',
      follow: ['इसका रोडमैप बनाओ', 'किसी दूसरे करियर से तुलना करो', 'घर पर करने की गतिविधि बताओ', 'और आसान भाषा में समझाओ'],
      starters: null,
      err: {
        not_configured: 'मेंटर इस वेबसाइट पर अभी चालू नहीं है।',
        rate_limited: 'तुम बहुत तेज़ी से संदेश भेज रहे हो। थोड़ा रुको।',
        busy: 'मेंटर अभी व्यस्त है। एक मिनट बाद फिर कोशिश करो।',
        timeout: 'मेंटर को जवाब देने में बहुत देर लगी। फिर कोशिश करो।',
        server_misconfigured: 'मेंटर ठीक से सेट नहीं है। कृपया वेबसाइट के मालिक को बताओ।',
        model_unavailable: 'AI मॉडल अभी उपलब्ध नहीं है। कृपया वेबसाइट के मालिक को बताओ।',
        upstream_unreachable: 'AI सेवा से जुड़ नहीं पाए। फिर कोशिश करो।',
        upstream_error: 'AI सेवा में दिक्कत आई। फिर कोशिश करो।',
        empty_reply: 'मेंटर ने कोई जवाब नहीं भेजा। फिर कोशिश करो।',
        stream_interrupted: 'मेंटर के जवाब देते समय कनेक्शन टूट गया।',
        offline: 'तुम ऑफ़लाइन हो। इंटरनेट जोड़कर फिर कोशिश करो।',
        network: 'मेंटर से जुड़ नहीं पाए। इंटरनेट देखकर फिर कोशिश करो।',
        not_connected: 'मेंटर इस वेबसाइट से अभी जुड़ा नहीं है।',
        message_too_long: 'यह संदेश बहुत लंबा है। इसे छोटा करो।',
        origin_not_allowed: 'इस वेबसाइट को मेंटर इस्तेमाल करने की अनुमति नहीं है। कृपया वेबसाइट के मालिक को बताओ।',
        generic: 'कुछ गड़बड़ हो गई। फिर कोशिश करो।'
      }
    }
  };
  M.hi.starters = M.en.starters;
  const t = k => { const v = M[CS.lang()][k]; return v === undefined ? M.en[k] : v; };

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function load() {
    const raw = store.get(KEY, null);
    const items = [];
    if (raw && Array.isArray(raw.items)) {
      for (const c of raw.items.slice(0, MAX_CHATS)) {
        if (!c || typeof c.id !== 'string' || !Array.isArray(c.messages)) continue;
        const messages = c.messages.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-MAX_MSGS)
          .map(m => ({ role: m.role, content: m.content, partial: !!m.partial }));
        items.push({ id: c.id, title: String(c.title || '').slice(0, 80), updated: +c.updated || 0, careerId: typeof c.careerId === 'string' ? c.careerId : null, messages });
      }
    }
    return { active: raw && items.some(c => c.id === raw.active) ? raw.active : null, items };
  }
  let data = load();
  let shareLiked = store.get(KEY_SHARE, false) === true;
  function save() {
    data.items.sort((a, b) => b.updated - a.updated);
    data.items = data.items.slice(0, MAX_CHATS);
    store.set(KEY, { active: data.active, items: data.items });
  }
  const blank = careerId => ({ id: uid(), title: '', updated: Date.now(), careerId: careerId || null, messages: [] });
  function cur() {
    let c = data.items.find(x => x.id === data.active);
    if (!c) { c = blank(); data.items.unshift(c); data.active = c.id; }
    return c;
  }

  /* ---------- state ---------- */
  const ui = { mode: store.get('cs.mentor.mode', 'auto'), busy: false, ctrl: null, error: null, health: 'unknown', histOpen: false, countdown: 0, timer: null, healthAt: 0, rendered: false };
  if (!['auto', 'en', 'hi', 'hinglish'].includes(ui.mode)) ui.mode = 'auto';
  const dlg = $('#mentor');
  if (!dlg) return;

  const ICON = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
  };

  /* ---------- safe, small markdown ---------- */
  function md(src) {
    const inl = s => esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    let out = '', list = null;
    const close = () => { if (list) { out += '</' + list + '>'; list = null; } };
    for (const raw of String(src).replace(/\r/g, '').split('\n')) {
      const line = raw.trimEnd(); let m;
      if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { if (list !== 'ul') { close(); out += '<ul>'; list = 'ul'; } out += '<li>' + inl(m[1]) + '</li>'; }
      else if ((m = line.match(/^\s*(\d{1,3})[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); out += '<ol start="' + m[1] + '">'; list = 'ol'; } out += '<li>' + inl(m[2]) + '</li>'; }
      else if (!line.trim()) close();
      else if ((m = line.match(/^#{1,6}\s+(.*)$/))) { close(); out += '<p><strong>' + inl(m[1]) + '</strong></p>'; }
      else { close(); out += '<p>' + inl(line) + '</p>'; }
    }
    close();
    return out;
  }

  /* ---------- build the window once, fill it often ---------- */
  function build() {
    dlg.innerHTML = `<div class="mt">
      <header class="mt-head">
        <div class="mt-title"><i class="mt-logo" aria-hidden="true"></i><div><h2 id="mentorT"></h2><p class="mt-sub" id="mSub"></p></div></div>
        <div class="mt-tools">
          <button type="button" class="mt-ic" id="mHist" aria-expanded="false" aria-controls="mHistPanel">${ICON.list}</button>
          <button type="button" class="mt-ic" id="mNew">${ICON.plus}</button>
          <button type="button" class="mt-ic" id="mClose">${ICON.x}</button>
        </div>
      </header>
      <div class="mt-bar" id="mBar"></div>
      <div id="mBanner"></div>
      <div class="mt-body">
        <div class="mt-log" id="mLog" tabindex="0"></div>
        <section class="mt-hist" id="mHistPanel" hidden></section>
      </div>
      <form class="mt-form" id="mForm" autocomplete="off">
        <label class="sr" for="mInput" id="mInputL"></label>
        <textarea id="mInput" rows="1" maxlength="${MAXLEN}"></textarea>
        <button type="submit" class="btn primary" id="mSend"></button>
        <button type="button" class="btn" id="mStop" hidden></button>
      </form>
      <div class="mt-foot"><p class="mt-note" id="mNote"></p><span class="mt-count" id="mCount" aria-hidden="true"></span></div>
      <div class="sr" id="mLive" role="status" aria-live="polite"></div>
    </div>`;
    ui.rendered = true;
    $('#mClose', dlg).onclick = () => dlg.close();
    $('#mNew', dlg).onclick = newChat;
    $('#mHist', dlg).onclick = () => { ui.histOpen = !ui.histOpen; renderHistory(); };
    $('#mStop', dlg).onclick = () => { if (ui.ctrl) ui.ctrl.abort(); };
    $('#mForm', dlg).addEventListener('submit', e => { e.preventDefault(); const i = $('#mInput', dlg); const v = i.value; if (v.trim()) { i.value = ''; autosize(); send(v); } });
    const input = $('#mInput', dlg);
    input.addEventListener('input', autosize);
    input.addEventListener('keydown', e => {
      const touch = window.matchMedia && matchMedia('(pointer:coarse)').matches;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !touch) { e.preventDefault(); $('#mForm', dlg).requestSubmit(); }
    });
  }
  function autosize() {
    const i = $('#mInput', dlg); if (!i) return;
    i.style.height = 'auto'; i.style.height = Math.min(140, i.scrollHeight) + 'px';
    const n = i.value.length, c = $('#mCount', dlg);
    c.textContent = n > MAXLEN * 0.8 ? n + '/' + MAXLEN : '';
    c.classList.toggle('warn', n >= MAXLEN);
  }

  function renderChrome() {
    $('#mentorT', dlg).textContent = t('title');
    $('#mSub', dlg).textContent = t('sub');
    const set = (id, label, icon) => { const b = $(id, dlg); b.setAttribute('aria-label', label); b.title = label; };
    set('#mHist', t('history')); set('#mNew', t('newChat')); set('#mClose', t('close'));
    $('#mInput', dlg).placeholder = t('placeholder');
    $('#mInputL', dlg).textContent = t('placeholder');
    $('#mSend', dlg).textContent = t('send');
    $('#mStop', dlg).textContent = t('stop');
    $('#mNote', dlg).textContent = t('note');
    renderBar(); renderBanner(); renderComposer();
  }

  function renderBar() {
    const c = cur();
    const modes = [['auto', t('auto')], ['en', 'English'], ['hi', 'हिन्दी'], ['hinglish', 'Hinglish']];
    let html = `<span class="mt-barlabel" id="mModeL">${esc(t('replyLang'))}</span><div class="seg" role="group" aria-labelledby="mModeL">` +
      modes.map(([k, l]) => `<button type="button" data-mode="${k}" aria-pressed="${ui.mode === k}"${k === 'hi' ? ' lang="hi"' : ''}>${esc(l)}</button>`).join('') + '</div>';
    if (c.careerId && CS.careerContext(c.careerId)) {
      html += `<span class="mt-ctx"><span>${esc(t('about'))}: ${esc(CS.careerContext(c.careerId).name)}</span><button type="button" id="mCtxX" aria-label="${esc(t('remove'))}">${ICON.x}</button></span>`;
    }
    if (CS.likedNames().length) {
      html += `<label class="mt-share"><input type="checkbox" id="mShare"${shareLiked ? ' checked' : ''}><span>${esc(t('share'))}</span></label>`;
    }
    const bar = $('#mBar', dlg); bar.innerHTML = html;
    bar.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { ui.mode = b.dataset.mode; store.set('cs.mentor.mode', ui.mode); renderBar(); renderLog(); });
    const x = $('#mCtxX', dlg); if (x) x.onclick = () => { cur().careerId = null; save(); renderBar(); };
    const sh = $('#mShare', dlg); if (sh) sh.onchange = () => { shareLiked = sh.checked; store.set(KEY_SHARE, shareLiked); };
  }

  function renderBanner() {
    const el = $('#mBanner', dlg);
    if (ui.health === 'off' || ui.health === 'unreachable') {
      const off = ui.health === 'off';
      el.innerHTML = `<div class="mt-banner" role="status"><p><b>${esc(off ? t('offTitle') : t('unreachTitle'))}</b></p><p>${esc(off ? t('offBody') : t('unreachBody'))}</p><button type="button" class="btn sm" id="mCheck">${esc(t('checkAgain'))}</button></div>`;
      $('#mCheck', dlg).onclick = () => checkHealth(true);
    } else el.innerHTML = '';
  }
  const usable = () => ui.health === 'ok' || ui.health === 'unknown' || ui.health === 'checking';
  function renderComposer() {
    const input = $('#mInput', dlg), send = $('#mSend', dlg), stop = $('#mStop', dlg);
    const off = !usable();
    input.disabled = off; send.disabled = off || ui.busy;
    send.hidden = ui.busy; stop.hidden = !ui.busy;
  }

  function starters() {
    const set = M.en.starters;
    return ui.mode === 'hinglish' ? set.hinglish : (ui.mode === 'hi' || (ui.mode === 'auto' && CS.lang() === 'hi')) ? set.hi : set.auto;
  }

  function msgHTML(m, i, last) {
    if (m.role === 'user') return `<div class="mt-msg user"><span class="mt-who">${esc(t('you'))}</span><div class="mt-bub">${esc(m.content)}</div></div>`;
    const body = m.content ? md(m.content) : `<span class="mt-typing" role="img" aria-label="${esc(t('typing'))}"><i></i><i></i><i></i></span>`;
    return `<div class="mt-msg asst" data-i="${i}"><span class="mt-who">${esc(t('mentor'))}</span><div class="mt-bub">${body}</div>${m.partial && !(last && ui.busy) ? `<span class="mt-note-i">${esc(m.stopped ? t('stopped') : t('cut'))}</span>` : ''}</div>`;
  }

  function renderLog(stick) {
    const log = $('#mLog', dlg); if (!log) return;
    const c = cur();
    const nearBottom = stick || log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    let html = '';
    if (!c.messages.length) {
      html = `<div class="mt-empty"><h3>${esc(t('hello'))}</h3><p>${esc(t('helloBody'))}</p><div class="mt-starters"><span class="lbl">${esc(t('tryAsking'))}</span>` +
        starters().map((s, i) => `<button type="button" class="mt-st" data-st="${i}"${usable() ? '' : ' disabled'}>${esc(s)}</button>`).join('') + '</div></div>';
    } else {
      html = c.messages.map((m, i) => msgHTML(m, i, i === c.messages.length - 1)).join('');
      if (ui.error) {
        const msg = t('err')[ui.error] || t('err').generic;
        html += `<div class="mt-err" role="alert"><p>${esc(msg)}</p><button type="button" class="btn sm" id="mRetry"${ui.countdown > 0 ? ' disabled' : ''}>${esc(ui.countdown > 0 ? t('retryIn')(ui.countdown) : t('retry'))}</button></div>`;
      } else if (!ui.busy && c.messages[c.messages.length - 1].role === 'assistant' && c.messages[c.messages.length - 1].content) {
        html += `<div class="mt-follow">` + t('follow').map((f, i) => `<button type="button" class="mt-chip" data-fu="${i}"${usable() ? '' : ' disabled'}>${esc(f)}</button>`).join('') + '</div>';
      }
    }
    log.innerHTML = html;
    log.querySelectorAll('[data-st]').forEach(b => b.onclick = () => send(starters()[+b.dataset.st]));
    log.querySelectorAll('[data-fu]').forEach(b => b.onclick = () => send(t('follow')[+b.dataset.fu]));
    const r = $('#mRetry', dlg); if (r) r.onclick = retry;
    if (!c.messages.length) log.scrollTop = 0;            // welcome screen: always show it from the top
    else if (nearBottom) log.scrollTop = log.scrollHeight;
  }
  function updateLast() {
    const log = $('#mLog', dlg), c = cur(); if (!log) return;
    const el = log.querySelector('.mt-msg.asst:last-of-type .mt-bub'); const m = c.messages[c.messages.length - 1];
    if (!el || !m) return renderLog();
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    el.innerHTML = m.content ? md(m.content) : el.innerHTML;
    if (near) log.scrollTop = log.scrollHeight;
  }

  function renderHistory() {
    const p = $('#mHistPanel', dlg), btn = $('#mHist', dlg);
    btn.setAttribute('aria-expanded', String(ui.histOpen));
    p.hidden = !ui.histOpen;
    if (!ui.histOpen) return;
    const items = data.items.filter(c => c.messages.length);
    const fmt = new Intl.DateTimeFormat(CS.lang() === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    p.innerHTML = `<div class="mt-hist-top"><h3>${esc(t('history'))}</h3><button type="button" class="btn sm" id="mBack">${esc(t('back'))}</button></div>` +
      (items.length
        ? `<ul>${items.map(c => `<li class="${c.id === data.active ? 'on' : ''}"><button type="button" class="mt-h-open" data-h="${c.id}"><span class="mt-h-t">${esc(c.title || t('untitled'))}</span><span class="mt-h-d">${esc(fmt.format(new Date(c.updated)))}</span></button><button type="button" class="mt-h-del" data-d="${c.id}" aria-label="${esc(t('del'))}" title="${esc(t('del'))}">${ICON.trash}</button></li>`).join('')}</ul><div class="mt-hist-top"><button type="button" class="btn sm" id="mClear">${esc(t('clearAll'))}</button></div>`
        : `<p class="mt-hist-empty">${esc(t('histEmpty'))}</p>`);
    $('#mBack', dlg).onclick = () => { ui.histOpen = false; renderHistory(); $('#mInput', dlg).focus(); };
    p.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { if (ui.busy) return; data.active = b.dataset.h; ui.error = null; save(); ui.histOpen = false; renderAll(true); });
    p.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      if (ui.busy && b.dataset.d === data.active) return;
      data.items = data.items.filter(c => c.id !== b.dataset.d);
      if (data.active === b.dataset.d) data.active = null;
      save(); ui.error = null; renderHistory(); renderLog(true); renderBar();
    });
    const clr = $('#mClear', dlg); if (clr) clr.onclick = () => { if (ui.busy) return; if (confirm(t('clearConfirm'))) { data = { active: null, items: [] }; save(); ui.error = null; ui.histOpen = false; renderAll(true); } };
  }

  function renderAll(stick) { if (!ui.rendered) build(); renderChrome(); renderLog(stick); renderHistory(); autosize(); }

  /* ---------- health ---------- */
  async function checkHealth(force) {
    if (!force && ui.health === 'ok' && Date.now() - ui.healthAt < 60000) return;
    ui.health = 'checking'; renderBanner(); renderComposer();
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const r = await fetch(HEALTH_URL, { signal: ctrl.signal, cache: 'no-store' });
      const j = r.ok ? await r.json().catch(() => null) : null;
      ui.health = j && j.ok ? (j.configured ? 'ok' : 'off') : 'unreachable';
    } catch (e) { ui.health = 'unreachable'; }
    clearTimeout(timer); ui.healthAt = Date.now();
    renderBanner(); renderComposer(); renderLog();
    if (usable()) { const i = $('#mInput', dlg); if (i && dlg.open && !ui.histOpen) i.focus({ preventScroll: true }); }
  }

  /* ---------- sending ---------- */
  function buildContext(c) {
    const ctx = {};
    if (c.careerId) { const k = CS.careerContext(c.careerId); if (k) ctx.career = k; }
    if (shareLiked) { const l = CS.likedNames(); if (l.length) ctx.liked = l; }
    return ctx.career || ctx.liked ? ctx : undefined;
  }
  function stopTimer() { if (ui.timer) { clearInterval(ui.timer); ui.timer = null; } ui.countdown = 0; }

  async function send(text) {
    text = String(text || '').trim();
    if (!text || ui.busy || !usable()) return;
    if (text.length > MAXLEN) { ui.error = 'message_too_long'; return renderLog(true); }
    const c = cur();
    c.messages.push({ role: 'user', content: text });
    if (!c.title) c.title = text.slice(0, 60);
    c.updated = Date.now(); c.messages = c.messages.slice(-MAX_MSGS);
    ui.error = null; stopTimer(); save();
    await ask();
  }
  function retry() {
    if (ui.busy || ui.countdown > 0) return;
    const c = cur();
    const last = c.messages[c.messages.length - 1];
    if (last && last.role === 'assistant' && last.partial) c.messages.pop(); // drop the cut-off answer and ask again
    if (!c.messages.length || c.messages[c.messages.length - 1].role !== 'user') return;
    ui.error = null; stopTimer(); save(); ask();
  }

  async function ask() {
    const c = cur();
    ui.busy = true; ui.error = null;
    const ctrl = new AbortController(); ui.ctrl = ctrl;
    const reply = { role: 'assistant', content: '', partial: false };
    const history = c.messages.filter(m => m.content).slice(-12).map(m => ({ role: m.role, content: m.content }));
    c.messages.push(reply);
    renderComposer(); renderLog(true);

    let errCode = null, gotDone = false;
    try {
      if (navigator.onLine === false) throw Object.assign(new Error('offline'), { code: 'offline' });
      const res = await fetch(CHAT_URL, {
        method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, replyLanguage: ui.mode, uiLang: CS.lang(), context: buildContext(c) })
      });
      if (res.status === 401) { location.assign('/account.html'); return; }
      if (!res.ok) {
        let code = 'generic', after = 0;
        try { const j = await res.json(); if (j && j.error && j.error.code) code = j.error.code; } catch (e) { code = (res.status === 404 || res.status === 405) ? 'not_connected' : 'generic'; }
        after = parseInt(res.headers.get('retry-after'), 10) || 0;
        const err = new Error(code); err.code = code; err.after = after; throw err;
      }
      if (!res.body || !res.body.getReader) {
        for (const ev of parseEvents(await res.text())) { if (ev.t) reply.content += ev.t; if (ev.done) gotDone = true; if (ev.error) errCode = ev.error; }
      } else {
        const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '', pending = false;
        const flush = () => { pending = false; updateLast(); };
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const parts = buf.split('\n\n'); buf = parts.pop();
          for (const ev of parseEvents(parts.join('\n\n'))) {
            if (ev.t) reply.content += ev.t;
            if (ev.done) gotDone = true;
            if (ev.error) errCode = ev.error;
          }
          if (!pending) { pending = true; requestAnimationFrame(flush); }
        }
      }
      if (!errCode && !gotDone) errCode = reply.content ? 'stream_interrupted' : 'empty_reply';
    } catch (e) {
      if (ctrl.signal.aborted) { reply.stopped = true; if (reply.content) reply.partial = true; }
      else if (e && e.code) { errCode = e.code; if (e.after) ui.after = e.after; }
      else errCode = 'network';
    }

    ui.busy = false; ui.ctrl = null;
    if (!reply.content) c.messages.pop();                     // nothing useful arrived: remove the empty bubble
    else if (errCode) reply.partial = true;
    if (reply.stopped && reply.content) { reply.partial = true; }
    if (errCode) ui.error = errCode;
    if (errCode === 'rate_limited' || errCode === 'busy') startCountdown(ui.after || 15);
    ui.after = 0;
    c.updated = Date.now(); save();
    renderComposer(); renderLog(true);
    if (!errCode && reply.content) $('#mLive', dlg).textContent = reply.content.replace(/\*\*/g, '');
    const i = $('#mInput', dlg); if (i && dlg.open && !ui.histOpen && !i.disabled) i.focus({ preventScroll: true });
  }
  function parseEvents(text) {
    const out = [];
    for (const block of text.split('\n\n')) {
      const line = block.trim(); if (!line.startsWith('data:')) continue;
      try { out.push(JSON.parse(line.slice(5).trim())); } catch (e) {}
    }
    return out;
  }
  function startCountdown(sec) {
    stopTimer(); ui.countdown = Math.min(120, Math.max(1, sec));
    ui.timer = setInterval(() => {
      ui.countdown--;
      const b = $('#mRetry', dlg);
      if (ui.countdown <= 0) { stopTimer(); if (b) { b.disabled = false; b.textContent = t('retry'); } }
      else if (b) b.textContent = t('retryIn')(ui.countdown);
    }, 1000);
  }

  function newChat() {
    if (ui.busy) return;
    const c = cur();
    if (!c.messages.length) { c.careerId = null; } else { const n = blank(); data.items.unshift(n); data.active = n.id; }
    ui.error = null; stopTimer(); ui.histOpen = false; save(); renderAll(true);
    const i = $('#mInput', dlg); if (i && !i.disabled) i.focus();
  }

  /* ---------- opening ---------- */
  function openMentor(careerId) {
    const c = cur();
    if (careerId) {
      if (!c.messages.length) c.careerId = careerId;
      else if (c.careerId !== careerId && !ui.busy) { const n = blank(careerId); data.items.unshift(n); data.active = n.id; }
    }
    ui.error = null; ui.histOpen = false; save();
    renderAll(true);
    if (window.CSWorkspace) window.CSWorkspace.show('mentor-view', false);
    if (!dlg.open) { try { if (window.CSWorkspace) dlg.show(); else dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    checkHealth(false);
    const i = $('#mInput', dlg); if (i && !i.disabled) i.focus({ preventScroll: true });
  }
  dlg.addEventListener('close', () => { if (ui.ctrl) ui.ctrl.abort(); stopTimer(); });

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-mentor-career]');
    if (a) { const d = $('#dlg'); if (d && d.open) d.close(); openMentor(a.dataset.mentorCareer); return; }
    if (e.target.closest('[data-mentor-open]')) openMentor();
  });
  document.addEventListener('cs:lang', () => { if (ui.rendered) renderAll(false); });
  window.addEventListener('online', () => { if (dlg.open && ui.health !== 'ok') checkHealth(true); });

  window.CSMentor = { open: openMentor };
})();
