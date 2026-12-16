"""Run against npm start with the local integration test environment below."""
import base64
import hashlib
import hmac
import json
import os
import time

from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("CS_TEST_URL", "http://localhost:8804")
SECRET = "55" * 32
ORIGIN = "https://fixture.invalid"


def encode(item):
    return base64.urlsafe_b64encode(item).decode().rstrip("=")


body = encode(json.dumps({"uid": "X"*43, "exp": int(time.time())+600}).encode())
sig = encode(hmac.digest(bytes.fromhex(SECRET), f"session:{ORIGIN}:{body}".encode(), hashlib.sha256))
cookie = "__Host-cs-account=" + body + "." + sig

with sync_playwright() as p:
    opts = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        opts["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**opts)
    with browser.new_context() as guest:
        assert guest.request.get(URL + "/workspace", max_redirects=0).status == 303
    for width in [360, 1280]:
        context = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width==360, has_touch=width==360)
        context.route(URL + "/workspace", lambda route: route.fulfill(response=context.request.get(URL + "/workspace", headers={"cookie": cookie}, max_redirects=0)))
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("""localStorage.setItem('cs.v', '{"c029":"y","c077":"y","c001":"y","c024":"n"}');localStorage.setItem('cs.ratings','{"c024":"enjoyed"}');""")
        assert page.goto(URL + "/workspace").status == 200
        assert page.url.endswith("/workspace"), page.url
        if width == 360:
            page.locator('#ws-menu').click()
        page.get_by_role('link', name='Career Options', exact=True).first.click()
        page.locator('#goMine').click()
        panel = page.locator('#cs-shortlist')
        first = panel.get_by_label('Career 1')
        second = panel.get_by_label('Career 2')
        expect(first.locator('option')).to_have_count(4)
        expect(first.locator('option[value=c024]')).to_have_count(0)
        expect(panel.get_by_text('Not yet verified here.', exact=False).first).to_be_visible()
        second.select_option('c077')
        first.select_option('c029')
        expect(panel.get_by_role('heading',name='Marine Engineer',exact=True)).to_be_visible()
        expect(panel.get_by_role('heading',name='Merchant Navy Officer',exact=True)).to_be_visible()
        expect(panel.get_by_text('4 years of study',exact=False)).to_be_visible()
        expect(panel.get_by_text('3 years of study',exact=False)).to_be_visible()
        expect(panel.get_by_role('link',name='IMU programme and fee schedule')).to_have_count(2)
        assert second.locator('option[value=c029]').evaluate('option => option.disabled')
        assert page.evaluate("document.documentElement.scrollWidth === document.documentElement.clientWidth")
        assert page.evaluate("JSON.parse(localStorage.getItem('cs.v')).c024") == "n"
        page.locator('#list [data-save=c077]').click()
        expect(second).to_have_value('')
        expect(panel.locator('article')).to_have_count(0)
        page.locator('#list [data-save=c029]').click()
        expect(panel.get_by_text('Save at least two careers', exact=False)).to_be_visible()
        assert not errors, errors
        context.close()
    print('Shortlist comparison passed on 360px touch and 1280px desktop.')
