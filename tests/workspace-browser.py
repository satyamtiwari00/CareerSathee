"""Local browser test. Use the fixture environment only, never production credentials."""
import base64
import hashlib
import hmac
import json
import os
import time
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('WORKSPACE_TEST_URL', 'http://localhost:8886')
origin = 'https://careersathee.vercel.app'
key = bytes.fromhex('fa' * 32)
def b64(value): return base64.urlsafe_b64encode(value).decode().rstrip('=')
def fixture(exp):
    payload = b64(json.dumps({'exp': exp, 'uid': 'F' * 43}).encode())
    sig = b64(hmac.new(key, ('session:' + origin + ':' + payload).encode(), hashlib.sha256).digest())
    return payload + '.' + sig

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (360, 1280):
        c = b.new_context(viewport={'width': width, 'height': 850}, color_scheme='dark' if width>1000 else 'light')
        page = c.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base, wait_until='domcontentloaded')
        expect(page.get_by_role('heading', name='Try the work. Then choose the career.')).to_be_visible()
        assert page.locator('.card').count() == 0
        for path in ('/workspace','/guidance.html','/api/workspace'):
            denied = c.request.get(base+path, max_redirects=0)
            assert denied.status == 303 and denied.headers['location']=='/account.html'
            assert 'no-store' in denied.headers['cache-control']
        assert c.request.post(base+'/api/chat',data={}).status == 401
        assert c.request.get(base+'/private/workspace.html').status == 404
        page.goto(base + '/careers.html', wait_until='domcontentloaded')
        for q, expected in [('nautical engineering', {'Marine Engineer', 'Merchant Navy Officer'}),
                            ('nautical science', {'Merchant Navy Officer'})]:
            page.locator('#career-query').fill(q)
            expect(page.locator('.career-entry:visible')).to_have_count(len(expected))
            assert set(page.locator('.career-entry:visible strong').all_text_contents()) == expected
        page.goto(base, wait_until='domcontentloaded')
        page.get_by_role('link',name='Try Career Saathi').click()
        expect(page.get_by_role('heading',name='Sign in or create an account')).to_be_visible()
        expect(page.get_by_role('checkbox')).to_be_visible()
        expect(page.get_by_text('Continue without an account')).to_have_count(0)
        # The widget is mocked; the browser session below uses a local signed test fixture.
        page.route('**/api/account', lambda r: r.fulfill(json={'clientId':'test-fixture','nonce':'fixture'}) if r.request.method=='POST' else r.continue_())
        page.route('https://accounts.google.com/gsi/client', lambda r:r.fulfill(content_type='application/javascript',body="window.google={accounts:{id:{initialize(){}, renderButton(el){el.innerHTML='<button>Continue with Google</button>'}}}}"))
        page.get_by_role('checkbox').check()
        expect(page.get_by_role('button', name='Continue with Google')).to_be_visible()
        page.unroute('**/api/account')
        c.add_cookies([{'name':'__Host-cs-account','value':fixture(int(time.time())+600),'domain':'localhost','path':'/','secure':True,'httpOnly':True,'sameSite':'Strict'}])
        access = c.request.get(base+'/workspace', max_redirects=0, headers={'Cookie':'__Host-cs-account='+fixture(int(time.time())+600)})
        assert access.status==200 and 'no-store' in access.headers['cache-control']
        assert 'Career Saathi' in access.text()
        page.goto(base+'/workspace',wait_until='domcontentloaded')
        expect(page.get_by_role('heading',name='Find work worth exploring.')).to_be_visible()
        assert not page.locator('#browse').is_visible()
        if width < 761:
            menu = page.get_by_role('button',name='Menu',exact=True)
            menu.click()
            drawer = page.get_by_role('dialog',name='Workspace navigation')
            expect(drawer).to_be_visible()
            expect(drawer.get_by_role('button',name='Close navigation')).to_be_focused()
            page.keyboard.press('Shift+Tab')
            expect(drawer.get_by_role('link',name='Account',exact=True)).to_be_focused()
            page.keyboard.press('Escape')
            expect(menu).to_be_focused()
            expect(drawer).to_have_count(0)
        else:
            page.get_by_role('button',name='Collapse sidebar').click()
            expect(page.locator('.ws-layout')).to_have_class('ws-layout is-compact')
            page.reload(wait_until='domcontentloaded')
            expect(page.get_by_role('button',name='Expand sidebar')).to_be_visible()
            expect(page.get_by_role('link',name='Career Options',exact=True)).to_be_visible()
            page.get_by_role('button',name='Expand sidebar').click()
            expect(page.locator('.ws-layout')).to_have_class('ws-layout')
        def goto(view):
            if width < 761: page.get_by_role('button',name='Menu',exact=True).click()
            page.get_by_role('navigation',name='Main').get_by_role('link',name=view).click()
        goto('Career Options')
        expect(page.locator('#browse .card')).to_have_count(279)
        page.locator('#q').fill('nautical engineering')
        expect(page.get_by_role('button',name='Marine Engineer',exact=True)).to_be_visible()
        expect(page.get_by_role('button',name='Merchant Navy Officer',exact=True)).to_be_visible()
        page.get_by_role('button',name='Marine Engineer',exact=True).click()
        dlg = page.locator('#dlg')
        expect(dlg.get_by_text('Marine Engineering, Nautical Science, and Naval Architecture',exact=False)).to_be_visible()
        expect(dlg.get_by_role('link',name='NCERT Career Cards Part 2',exact=False)).to_be_visible()
        expect(dlg.get_by_role('heading',name='Write an engine-room watch handover')).to_be_visible()
        dlg.get_by_text('Check your work',exact=True).click()
        expect(dlg.get_by_text('09:20: Cooling water reached',exact=False)).to_be_visible()
        dlg.get_by_role('button',name='Close',exact=True).click()
        page.locator('#q').fill('nautical science')
        expect(page.get_by_role('button',name='Marine Engineer',exact=True)).to_have_count(0)
        page.get_by_role('button',name='Merchant Navy Officer',exact=True).click()
        expect(dlg.get_by_role('heading',name='Choose a route around a charted hazard')).to_be_visible()
        dlg.get_by_text('Check your work',exact=True).click()
        expect(dlg.get_by_text('4 m above',exact=False)).to_be_visible()
        dlg.get_by_role('button',name='Close',exact=True).click()
        goto('AI Mentor')
        expect(page.locator('#mentor[open]')).to_be_visible()
        assert not page.locator('#browse').is_visible()
        goto('Career Workshop')
        expect(page.get_by_role('button',name='Design a poster')).to_be_visible()
        page.get_by_role('link',name='Build a career decision plan',exact=False).click()
        expect(page.locator('#routes article')).to_have_count(2)
        expect(page.get_by_text('Sarthak Gupta',exact=False)).to_have_count(0)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        c.clear_cookies()
        page.goto(base+'/workspace',wait_until='domcontentloaded')
        expect(page.get_by_role('heading',name='Sign in or create an account')).to_be_visible()
        assert not errors, errors
        c.close()
    b.close()
print('PASS: 360/1280 public landing, required account, protected pages and Mentor API, workspace views, 279 cards, IMU/NCERT, removed checklist, and signed-out return.')
