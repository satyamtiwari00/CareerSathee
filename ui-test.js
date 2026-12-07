// Optional browser test. Needs: npm i playwright, a Chrome/Chromium, and the servers described in tests/browser/README.md.
const { chromium } = require('playwright');
const SHOT = __dirname + '/shots'; require('fs').mkdirSync(SHOT, { recursive: true });
const results = []; const log = (ok, name, extra='') => { results.push(ok); console.log((ok?'PASS ':'FAIL ') + name + (extra?'  -> '+extra:'')); };
const mode = m => fetch('http://127.0.0.1:4010/__mode?m='+m).then(r=>r.text());
const last = () => fetch('http://127.0.0.1:4010/__last').then(r=>r.json());

(async () => {
  const browser = await chromium.launch();

  async function page(url, vp, opts={}) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, colorScheme: opts.dark?'dark':'light', locale: opts.locale||'en-IN', serviceWorkers: 'block', hasTouch: !!opts.touch, isMobile: !!opts.touch });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror: '+e.message));
    p.on('console', m => { if (m.type()==='error') errs.push('console: '+m.text()); });
    await p.goto(url, { waitUntil: 'load' });
    return { ctx, p, errs };
  }
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  /* ===== 1. existing features still work ===== */
  for (const [name, vp] of [['desktop',{width:1280,height:800}],['phone375',{width:375,height:667}],['phone320',{width:320,height:640}]]) {
    const { ctx, p, errs } = await page('http://localhost:3100/', vp, { touch: name!=='desktop' });
    log((await p.locator('.card').count()) === 279, `[${name}] 279 career cards render`, String(await p.locator('.card').count()));
    log((await overflow(p)) <= 0, `[${name}] no horizontal overflow (home)`, String(await overflow(p)));
    await p.fill('#q', 'pilot'); const n = await p.locator('.card').count();
    log(n > 0 && n < 279, `[${name}] search filters careers`, String(n)); await p.fill('#q', '');
    await p.click('#langSeg button[data-lang="hi"]');
    log(/करियर/.test(await p.locator('#h1').innerText()), `[${name}] Hindi switch works`);
    await p.click('#langSeg button[data-lang="en"]');
    await p.locator('.card h3 button').first().click();
    log(await p.locator('#dlg').evaluate(d=>d.open), `[${name}] career dialog opens`);
    log((await overflow(p)) <= 0, `[${name}] no overflow with career dialog`, String(await overflow(p)));
    await p.locator('#dlg .vbtn.y').click();
    log((await p.locator('#mineN').innerText()) === '1', `[${name}] "I enjoyed this" counts to My list`);
    await p.screenshot({ path: `${SHOT}/${name}-career-dialog.png` });
    await p.keyboard.press('Escape');
    log(errs.length === 0, `[${name}] no script errors on load/use`, errs.join(' | '));
    await ctx.close();
  }

  /* ===== 2. mentor happy path (desktop) ===== */
  await mode('ok');
  {
    const { ctx, p, errs } = await page('http://localhost:3100/', { width: 1280, height: 800 });
    const fab = p.locator('#mentorFab');
    log(await fab.isVisible(), 'FAB visible');
    await p.screenshot({ path: `${SHOT}/desktop-home.png` });
    await fab.click();
    await p.waitForSelector('#mentor[open]');
    await p.waitForFunction(() => !document.querySelector('#mInput').disabled);
    log(true, 'Mentor opens and composer enabled (health ok)');
    log((await p.locator('.mt-st').count()) === 5, '5 starter prompts shown');
    await p.screenshot({ path: `${SHOT}/desktop-mentor-empty.png` });

    await p.locator('.mt-st').first().click();
    await p.waitForSelector('.mt-typing, .mt-msg.asst .mt-bub strong');
    await p.waitForSelector('.mt-chip', { timeout: 8000 });
    const reply = await p.locator('.mt-msg.asst .mt-bub').last().innerText();
    log(/General guidance/.test(reply) && /Which subject do you enjoy most\?/.test(reply), 'streamed reply fully rendered', reply.replace(/\n/g,' ').slice(0,70));
    log((await p.locator('.mt-msg.asst .mt-bub ul li').count()) === 2 && (await p.locator('.mt-msg.asst .mt-bub strong').count()) >= 2, 'markdown: bold + bullets rendered');
    const sent = await last();
    log(sent.model === 'meta/llama-3.3-70b-instruct' && sent.stream === true && sent.messages[0].role === 'system' && sent.messages.at(-1).role === 'user', 'server sent system prompt + user turn to (mock) NVIDIA');
    log(JSON.stringify(await p.evaluate(() => document.documentElement.outerHTML)).indexOf('nvapi-test-key') < 0, 'API key not present anywhere in page HTML');
    log(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('nvapi-test-key'), 'API key not in localStorage');
    await p.screenshot({ path: `${SHOT}/desktop-mentor-chat.png` });

    // follow-up chip -> second turn, history sent
    await p.locator('.mt-chip').first().click();
    await p.waitForFunction(() => document.querySelectorAll('.mt-msg.asst').length === 2 && document.querySelector('.mt-chip'), null, { timeout: 8000 });
    const s2 = await last();
    log(s2.messages.filter(m => m.role !== 'system').length === 3, 'follow-up sends conversation history', String(s2.messages.length));

    // type your own with Enter, Hinglish mode
    await p.click('[data-mode="hinglish"]');
    await p.fill('#mInput', 'Mujhe biology pasand hai'); await p.keyboard.press('Enter');
    await p.waitForFunction(() => document.querySelectorAll('.mt-msg.asst').length === 3 && document.querySelector('.mt-chip'), null, { timeout: 8000 });
    log(/Hinglish/.test((await last()).messages[0].content) && /Do not use Devanagari/.test((await last()).messages[0].content), 'Hinglish mode reaches the system prompt');

    // history persists across reload
    await p.reload(); await p.click('#mentorFab'); await p.waitForSelector('#mentor[open]');
    log((await p.locator('.mt-msg').count()) === 6, 'conversation restored after reload', String(await p.locator('.mt-msg').count()));
    await p.click('#mNew');
    log((await p.locator('.mt-msg').count()) === 0, 'New chat starts empty');
    await p.click('#mHist');
    log((await p.locator('.mt-hist li').count()) === 1, 'history lists the saved chat');
    await p.screenshot({ path: `${SHOT}/desktop-mentor-history.png` });
    await p.click('[data-h]'); log((await p.locator('.mt-msg').count()) === 6, 'opening a past chat restores it');
    await p.click('#mHist'); await p.click('[data-d]');
    log((await p.locator('.mt-msg').count()) === 0, 'deleting a chat works');
    log(errs.length === 0, 'no script errors during mentor use', errs.join(' | '));
    await ctx.close();
  }

  /* ===== 3. career context + liked sharing ===== */
  {
    const { ctx, p } = await page('http://localhost:3100/', { width: 1280, height: 800 });
    await p.locator('.card h3 button').first().click();
    const careerName = (await p.locator('#dlg h2').innerText()).trim();
    await p.locator('#dlg .vbtn.y').click();
    await p.locator('[data-mentor-career]').click();
    await p.waitForSelector('#mentor[open]');
    log(!(await p.locator('#dlg').evaluate(d => d.open)), 'career dialog closes when Mentor opens');
    log((await p.locator('.mt-ctx').innerText()).includes(careerName), 'context chip shows the career', careerName);
    await p.waitForFunction(() => !document.querySelector('#mInput').disabled);
    await p.fill('#mInput', 'Is this for me?'); await p.keyboard.press('Enter');
    await p.waitForSelector('.mt-chip', { timeout: 8000 });
    const sys = (await last()).messages[0].content;
    log(sys.includes(careerName) && /APP CONTEXT/.test(sys) && /page \d+/.test(sys), 'career facts reach the prompt');
    log(!/Careers the student marked/.test(sys), 'liked list NOT shared by default');
    await p.check('#mShare');
    await p.fill('#mInput', 'And now?'); await p.keyboard.press('Enter');
    await p.waitForFunction(() => document.querySelectorAll('.mt-msg.asst').length === 2 && document.querySelector('.mt-chip'), null, { timeout: 8000 });
    log(/Careers the student marked/.test((await last()).messages[0].content), 'liked list shared only after opt-in');
    await ctx.close();
  }

  /* ===== 4. errors, retry, stop ===== */
  {
    const { ctx, p } = await page('http://localhost:3100/', { width: 1280, height: 800 });
    await p.click('#mentorFab'); await p.waitForFunction(() => !document.querySelector('#mInput').disabled);
    await mode('500');
    await p.fill('#mInput', 'hello'); await p.keyboard.press('Enter');
    await p.waitForSelector('.mt-err');
    log(/problem|try again/i.test(await p.locator('.mt-err').innerText()), 'upstream 500 shows friendly error + retry');
    log((await p.locator('.mt-msg.user').count()) === 1 && (await p.locator('.mt-msg.asst').count()) === 0, 'no fake/empty AI bubble on error');
    await p.screenshot({ path: `${SHOT}/desktop-mentor-error.png` });
    await mode('ok'); await p.click('#mRetry');
    await p.waitForSelector('.mt-chip', { timeout: 8000 });
    log((await p.locator('.mt-msg.user').count()) === 1 && (await p.locator('.mt-msg.asst').count()) === 1, 'retry succeeds without duplicating the question');
    await mode('429');
    await p.fill('#mInput', 'again'); await p.keyboard.press('Enter');
    await p.waitForSelector('.mt-err');
    log(await p.locator('#mRetry').isDisabled() && /\d/.test(await p.locator('#mRetry').innerText()), 'busy/429 shows retry countdown (button disabled)', await p.locator('#mRetry').innerText());
    await p.waitForFunction(() => !document.querySelector('#mRetry').disabled, null, { timeout: 10000 });
    log(true, 'retry button re-enables after countdown');
    await mode('slow'); await p.click('#mRetry');
    await p.waitForSelector('#mStop:not([hidden])'); await p.waitForTimeout(900);
    await p.click('#mStop'); await p.waitForFunction(() => !document.querySelector('#mStop') || document.querySelector('#mStop').hidden);
    log(/stopped/i.test(await p.locator('.mt-note-i').last().innerText()), 'Stop keeps partial answer and says so');
    // offline
    await mode('ok'); await p.context().setOffline(true);
    await p.fill('#mInput', 'offline test'); await p.keyboard.press('Enter');
    await p.waitForSelector('.mt-err');
    log(/offline|internet/i.test(await p.locator('.mt-err').innerText()), 'offline shows a clear message');
    await ctx.close();
  }

  /* ===== 5. not configured / not connected ===== */
  for (const [url, label, rx] of [['http://localhost:3101/', 'no key on server', /not set up/i], ['http://localhost:3102/', 'no backend at all (static host)', /Cannot reach|नहीं पा रहे/i]]) {
    const { ctx, p } = await page(url, { width: 1280, height: 800 });
    await p.click('#mentorFab'); await p.waitForSelector('.mt-banner');
    log(rx.test(await p.locator('.mt-banner').innerText()), `${label}: clear banner`, (await p.locator('.mt-banner b').innerText()));
    log(await p.locator('#mInput').isDisabled() && await p.locator('#mSend').isDisabled(), `${label}: composer disabled (no fake answers)`);
    log(await p.locator('.mt-empty h3').isVisible() && (await p.locator('#mLog').evaluate(l=>l.scrollTop))===0, `${label}: welcome heading visible (scrolled to top)`);
    await p.screenshot({ path: `${SHOT}/desktop-mentor-off-${label.startsWith('no key')?'nokey':'static'}.png` });
    await ctx.close();
  }

  /* ===== 6. phone layout, Hindi, dark ===== */
  for (const [name, vp, dark, locale] of [['phone375',{width:375,height:667},false,'en-IN'],['phone320',{width:320,height:568},false,'en-IN'],['phone375-hi-dark',{width:375,height:667},true,'hi-IN']]) {
    const { ctx, p, errs } = await page('http://localhost:3100/', vp, { touch: true, dark, locale });
    await p.screenshot({ path: `${SHOT}/${name}-home.png` });
    log(await p.locator('#mentorFab').isVisible(), `[${name}] FAB visible`);
    if (vp.width<=380) { const fb=await p.locator('#mentorFab').boundingBox(); log(fb.width<=50, `[${name}] FAB is icon-only`, String(fb.width)); }
    await p.click('#mentorFab'); await p.waitForSelector('#mentor[open]');
    await p.waitForFunction(() => !document.querySelector('#mInput').disabled);
    const box = await p.locator('#mentor').boundingBox();
    log(Math.abs(box.width - vp.width) < 2 && Math.abs(box.height - vp.height) < 2, `[${name}] Mentor is full-screen`, `${box.width}x${box.height}`);
    log((await overflow(p)) <= 0, `[${name}] no horizontal overflow`);
    const inner = await p.evaluate(() => { const d = document.querySelector('#mentor'); return d.scrollWidth - d.clientWidth; });
    log(inner <= 0, `[${name}] no overflow inside Mentor`, String(inner));
    await p.screenshot({ path: `${SHOT}/${name}-mentor-empty.png` });
    await p.locator('.mt-st').nth(1).tap();
    await p.waitForSelector('.mt-chip', { timeout: 8000 });
    await p.screenshot({ path: `${SHOT}/${name}-mentor-chat.png` });
    const small = await p.evaluate(() => [...document.querySelectorAll('#mentor button, #mentor textarea')].filter(e => e.offsetParent && (e.getBoundingClientRect().height < 28 || e.getBoundingClientRect().width < 28)).map(e => e.id || e.className));
    log(small.length === 0, `[${name}] touch targets at least 28px`, small.join(','));
    const fs = await p.evaluate(() => getComputedStyle(document.querySelector('#mInput')).fontSize);
    log(parseFloat(fs) >= 16, `[${name}] input font >=16px (no iOS zoom)`, fs);
    log(errs.length === 0, `[${name}] no script errors`, errs.join(' | '));
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter(r => !r).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
