"""Browser smoke for the two-track Hindi career practice. Serve root on port 8802."""
import os
from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("CAREER_TEST_URL", "http://127.0.0.1:8802/")


def pick(panel, question, answer):
    group = panel.get_by_role("group", name=question, exact=True)
    group.get_by_role("radio", name=answer, exact=True).check()


with sync_playwright() as p:
    options = {"args": ["--no-sandbox"]}
    if os.environ.get("CHROMIUM_PATH"):
        options["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**options)
    context = browser.new_context(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    page.locator("#langSeg button[data-lang='hi']").click()
    expect(page.locator(".card")).to_have_count(279)
    page.locator(".card").first.locator("[data-save]").click()
    expect(page.locator("#mineN")).to_have_text("1")
    page.get_by_role("link", name="Compare two tasks", exact=True).click()
    expect(page.locator("#kaam-aazmao").get_by_role("heading", name="Compare two tasks", exact=True)).to_be_visible()
    page.get_by_role("button", name="पोस्टर बनाकर देखो").click()
    panel = page.locator(".cs-trial-panel")
    pick(panel, "सबसे बड़े अक्षरों में क्या लिखोगे?", "स्कूल का नाम")
    pick(panel, "समय और जगह कैसे दिखाओगे?", "शीर्षक के नीचे, बड़े और गहरे अक्षरों में")
    expect(panel.locator(".cs-trial-poster-head")).to_have_text("स्कूल का नाम")
    pick(panel, "काम करते समय कैसा लगा?", "फिर करना चाहूँगा")
    user_text = 'रंग चुनना अच्छा लगा <b>सिर्फ़ लिखावट</b>'
    panel.get_by_role("textbox").fill(user_text)
    panel.get_by_role("button", name="अपने काम पर सुझाव देखो").click()
    expect(panel.get_by_text("इस चुनाव पर फिर सोचो: स्कूल का नाम", exact=True)).to_be_visible()
    expect(panel.get_by_text("अच्छा चुनाव: शीर्षक के नीचे, बड़े और गहरे अक्षरों में", exact=True)).to_be_visible()

    panel.get_by_role("button", name="दूसरा काम आज़माओ").click()
    expect(panel.get_by_role("table")).to_contain_text("१४")
    expect(panel.get_by_text("यह अभ्यास काल्पनिक है", exact=False)).to_be_visible()
    pick(panel, "अभी मिले मतों के आधार पर किस समय का सुझाव दोगे?", "शनिवार, सुबह १० बजे")
    pick(panel, "समिति को सुझाव की कौन-सी सीमा बताओगे?", "कहेंगे कि १२ छात्रों का जवाब नहीं आया, इसलिए प्रस्ताव अभी पक्का नहीं है")
    pick(panel, "काम करते समय कैसा लगा?", "अभी नहीं")
    panel.get_by_role("button", name="अपने काम पर सुझाव देखो").click()
    expect(panel.locator("form")).to_be_visible()
    recommendation = "जिन छात्रों ने जवाब नहीं दिया उनसे फिर पूछें।"
    panel.get_by_role("textbox", name="समय पक्का करने से पहले समिति क्या करे? एक छोटा कदम लिखो।").fill(recommendation)
    expect(panel.locator(".cs-trial-recommendation")).to_contain_text(recommendation)
    panel.get_by_role("button", name="अपने काम पर सुझाव देखो").click()
    expect(panel.get_by_text("अच्छा चुनाव: शनिवार, सुबह १० बजे", exact=True)).to_be_visible()
    expect(panel.get_by_text("४० में से १२ ने जवाब नहीं दिया।", exact=False)).to_be_visible()
    comparison = page.locator(".cs-trial-compare")
    expect(comparison.get_by_role("article")).to_have_count(2)
    expect(comparison.get_by_text("तुम्हारा अनुभव: फिर करना चाहूँगा", exact=True)).to_be_visible()
    expect(comparison.get_by_text("तुम्हारा अनुभव: अभी नहीं", exact=True)).to_be_visible()
    expect(comparison.locator(".cs-trial-recommendation")).to_contain_text(recommendation)
    expect(comparison.locator(".cs-trial-poster-head")).to_have_text("स्कूल का नाम")
    expect(comparison.get_by_text(user_text, exact=False)).to_be_visible()
    expect(comparison.locator("b")).to_have_count(0)
    expect(comparison.get_by_text("यहाँ कोई करियर तय नहीं होता।", exact=False)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === document.documentElement.clientWidth")

    # Updates are cached for installed users; run the same flow with no network.
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
    context.set_offline(True)
    page.reload()
    expect(comparison.get_by_text(user_text, exact=False)).to_be_visible()
    expect(comparison.locator(".cs-trial-recommendation")).to_contain_text(recommendation)
    expect(page.locator("#mineN")).to_have_text("1")
    context.set_offline(False)
    page.locator("[data-open=c024]").click()
    expect(page.locator("#dlg")).to_be_visible()
    page.locator("[data-trial-career=design]").click()
    expect(page.locator("#dlg")).to_be_hidden()
    expect(panel.get_by_role("radio", name="स्कूल का नाम")).to_be_checked()
    page.once("dialog", lambda dialog: dialog.accept())
    comparison.get_by_role("button", name="इन दोनों अभ्यासों का रिकॉर्ड हटाओ").click()
    expect(comparison.get_by_text("पहला काम करके देखो", exact=False)).to_be_visible()
    page.reload()
    expect(comparison.get_by_role("article")).to_have_count(0)
    expect(page.locator("#mineN")).to_have_text("1")
    assert not errors, errors

    desktop = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme="dark")
    desktop.goto(URL)
    expect(desktop.get_by_role("button", name="मतों से सुझाव बनाओ")).to_be_visible()
    desktop.get_by_role("button", name="मतों से सुझाव बनाओ").click()
    expect(desktop.get_by_role("table")).to_be_visible()
    assert desktop.evaluate("document.documentElement.scrollWidth === document.documentElement.clientWidth")
    print("Two trials, targeted suggestions, comparison, safe notes, offline reload, history, and 360/1280px passed.")
