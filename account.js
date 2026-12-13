(() => {
  'use strict';
  const status = document.getElementById('account-status');
  if (!status) return;
  const start = document.getElementById('account-start');
  const adult = document.getElementById('account-adult');
  const next = document.getElementById('account-continue');
  const googleButton = document.getElementById('account-google');
  const logout = document.getElementById('account-logout');
  const endpoint = '/api/account';
  const work = document.getElementById('account-workspace');
  const manage = new URLSearchParams(location.search).get('manage') === '1';
  let scriptPromise;
  let current = 0;
  let activeRequest = false;
  function setStatus(text) { status.textContent = text; }
  function setSignedIn(signedIn) {
    if (signedIn && !manage) { location.replace('/workspace'); return; }
    start.hidden = signedIn;
    logout.hidden = !signedIn;
    work.hidden = !signedIn;
    googleButton.replaceChildren();
    adult.checked = false;
    next.hidden = true;
    document.getElementById('account-title').textContent = signedIn ? 'Your account' : 'Sign in or create an account';
    document.getElementById('account-intro').hidden = signedIn;
    setStatus(signedIn ? 'You are signed in with Google.' : '');
  }
  async function request(body) {
    const options = { cache: 'no-store', credentials: 'same-origin', redirect: 'error', headers: { Accept: 'application/json' } };
    if (body) Object.assign(options, { method: 'POST', headers: { ...options.headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const response = await fetch(endpoint, options);
    if (!response.ok) throw new Error('ACCOUNT_REQUEST');
    return response.json();
  }
  function gis() {
    if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const unavailable = () => { clearTimeout(timeout); script.remove(); scriptPromise = undefined; reject(new Error('GOOGLE_UNAVAILABLE')); };
      const timeout = setTimeout(unavailable, 30000);
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.referrerPolicy = 'strict-origin-when-cross-origin';
      script.onerror = unavailable;
      script.onload = () => {
        const id = window.google?.accounts?.id;
        if (!id) return unavailable();
        clearTimeout(timeout);
        resolve(id);
      };
      document.head.append(script);
    });
    return scriptPromise;
  }
  async function refresh() {
    try {
      const state = await request();
      if (!state.enabled) {
        start.hidden = true;
        logout.hidden = true;
        googleButton.replaceChildren();
        setStatus('Google sign-in is not available yet.');
        return;
      }
      setSignedIn(state.signedIn === true);
    } catch {
      setStatus('Sign-in is unavailable right now. Check your connection and reload.');
    }
  }
  adult.addEventListener('change', () => {
    if (!adult.checked) {
      current++; googleButton.replaceChildren(); next.hidden = true; setStatus('');
    } else if (!activeRequest) openGoogle();
  });
  async function openGoogle() {
    if (!adult.checked || activeRequest) return;
    activeRequest = true;
    next.disabled = true;
    next.hidden = true;
    googleButton.replaceChildren();
    const serial = ++current;
    setStatus('Getting Google sign-in ready…');
    try {
      const tx = await request({ action: 'start', adult: true });
      const id = await gis();
      if (serial !== current || !adult.checked) return;
      id.initialize({
        client_id: tx.clientId, nonce: tx.nonce, ux_mode: 'popup', auto_select: false,
        callback: async ({ credential } = {}) => {
          if (!credential || serial !== current || !adult.checked) return;
          current++;
          googleButton.replaceChildren();
          activeRequest = true;
          next.disabled = true;
          setStatus('Verifying your sign-in…');
          try {
            const result = await request({ action: 'finish', credential });
            if (!result.signedIn) throw new Error('UNSIGNED');
            location.replace('/workspace');
          } catch { setStatus('Sign-in did not finish. Try again.'); next.hidden = false; }
          finally { activeRequest = false; next.disabled = !adult.checked; }
        }
      });
      id.renderButton(googleButton, { theme: 'outline', text: 'continue_with', size: 'large', locale: 'en' });
      setStatus('Choose your Google account.');
    } catch {
      if (serial === current && adult.checked) {
        setStatus('Google sign-in could not open. Try again.'); next.hidden = false;
      }
    } finally {
      activeRequest = false;
      next.disabled = !adult.checked;
      if (serial !== current && adult.checked && !googleButton.childElementCount) next.hidden = false;
    }
  }
  next.addEventListener('click', openGoogle);
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      const id = window.google?.accounts?.id;
      if (id) id.disableAutoSelect();
      await request({ action: 'logout' });
      location.replace('/');
    } catch { setStatus('Sign-out did not finish. Check your connection and try again.'); }
    finally { logout.disabled = false; }
  });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  refresh();
})();
