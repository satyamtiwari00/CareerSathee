// Optional browser test. Needs: npm i playwright, a Chrome/Chromium, and the servers described in tests/browser/README.md.
const { chromium } = require('playwright'); const res=[]; const log=(ok,n,x='')=>{res.push(ok);console.log((ok?'PASS ':'FAIL ')+n+(x?'  -> '+x:''))};
(async()=>{
  // A. files that must NOT be reachable over HTTP
  for (const path of ['/server/mentor-core.js','/server/mentor-prompt.js','/tests/backend.test.js','/package.json','/.env','/.env.example','/vercel.json','/.git/config','/api/chat.js','/%2e%2e/etc/passwd','/fonts/../server/dev-server.js']) {
    const r = await fetch('http://localhost:3100'+path); log(r.status===404||r.status===400, `not public: ${path}`, String(r.status));
  }
  // B. service worker + offline
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:375,height:667}, serviceWorkers:'allow' }); const p = await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto('http://localhost:3100/'); 
  await p.evaluate(()=>navigator.serviceWorker.ready); await p.waitForTimeout(1500);
  const info = await p.evaluate(async()=>{const names=await caches.keys();const c=await caches.open('career-saathi-v2');const keys=(await c.keys()).map(r=>new URL(r.url).pathname);return {names,keys}});
  log(info.names.includes('career-saathi-v2') && !info.names.includes('career-saathi-v1'), 'service worker cache is v2', info.names.join(','));
  log(['/mentor.js','/mentor.css','/index.html'].every(k=>info.keys.includes(k)), 'mentor.js and mentor.css are in the offline cache');
  await p.click('#mentorFab'); await p.waitForSelector('#mentor[open]'); await p.waitForFunction(()=>!document.querySelector('#mInput').disabled);
  const afterOnline = await p.evaluate(async()=>{const c=await caches.open('career-saathi-v2');return (await c.keys()).some(r=>r.url.includes('/api/'))});
  log(!afterOnline, '/api/ calls are never saved in the offline cache');
  await p.keyboard.press('Escape');
  await ctx.setOffline(true);
  await p.reload(); await p.waitForSelector('.card');
  log((await p.locator('.card').count())===279, 'OFFLINE: app reloads from cache with all 279 careers');
  await p.click('#mentorFab'); await p.waitForSelector('#mentor[open]'); await p.waitForSelector('.mt-banner',{timeout:12000});
  log(/Cannot reach/.test(await p.locator('.mt-banner').innerText()) && await p.locator('#mInput').isDisabled(), 'OFFLINE: Mentor says it cannot connect, no fake answers');
  const fab = await p.locator('#mentorFab').getAttribute('aria-label'); 
  await ctx.setOffline(false); await p.waitForFunction(()=>!document.querySelector('#mInput').disabled,null,{timeout:12000});
  log(true,'back online: Mentor recovers by itself (no reload needed)');
  const ctx3 = await b.newContext({viewport:{width:1000,height:700}}); const p3 = await ctx3.newPage(); await p3.goto('http://localhost:3102/'); await p3.click('#mentorFab'); await p3.waitForSelector('#mCheck'); await p3.click('#mCheck'); await p3.waitForSelector('#mCheck');
  log(await p3.locator('#mInput').isDisabled() && /Cannot reach/.test(await p3.locator('.mt-banner').innerText()), '"Check again" with no backend keeps Mentor off and shows the message');
  log(errs.filter(e=>!/net::ERR|Failed to load resource/.test(e)).length===0,'no unexpected script errors', errs.filter(e=>!/net::ERR|Failed to load resource/.test(e)).join(' | '));
  // C. real accessible name of icon-only FAB at narrow width
  const ctx2 = await b.newContext({ viewport:{width:320,height:640} }); const p2 = await ctx2.newPage(); await p2.goto('http://localhost:3100/');
  log((await p2.getByRole('button',{name:/AI Mentor/}).count())>=1, 'icon-only FAB still has an accessible name "AI Mentor"');
  await b.close(); const f=res.filter(x=>!x).length; console.log(`\n${res.length-f}/${res.length} passed`); process.exit(f?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2)});
