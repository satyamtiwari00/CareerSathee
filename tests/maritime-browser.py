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
        page.goto(base + '/careers.html', wait_until='domcontentloaded')
        for q, expected in [('nautical engineering', {'Marine Engineer', 'Merchant Navy Officer'}),
                            ('nautical science', {'Merchant Navy Officer'})]:
            page.locator('#career-query').fill(q)
            expect(page.locator('.career-entry:visible')).to_have_count(len(expected))
            assert set(page.locator('.career-entry:visible strong').all_text_contents()) == expected
        c.add_cookies([{'name':'__Host-cs-account','value':fixture(int(time.time())+600),'domain':'localhost','path':'/','secure':True,'httpOnly':True,'sameSite':'Strict'}])
        access = c.request.get(base+'/workspace', max_redirects=0, headers={'Cookie':'__Host-cs-account='+fixture(int(time.time())+600)})
        assert access.status==200 and 'no-store' in access.headers['cache-control']
        assert 'Career Saathi' in access.text()
        page.goto(base+'/workspace',wait_until='domcontentloaded')
        expect(page.get_by_role('heading',name='Find work worth exploring.')).to_be_visible()
        assert not page.locator('#browse').is_visible()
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
        assert not errors, errors
        c.close()
    b.close()
print('Maritime public search and workspace tasks passed at 360 and 1280 px')
