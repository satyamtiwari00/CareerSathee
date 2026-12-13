"""Browser smoke for the two-track English career practice. Serve root on port 8802."""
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
    page.get_by_role("button", name="Design a poster").click()
    panel = page.locator(".cs-trial-panel")
    pick(panel, "What should be in the largest text?", "School name")
    pick(panel, "How would you show the time and place?", "Below the headline, in large bold text")
    expect(panel.locator(".cs-trial-poster-head")).to_have_text("School name")
    pick(panel, "How did the task feel?", "I would do this again")
    user_text = 'I liked choosing colours <b>literal text</b>'
    panel.get_by_role("textbox").fill(user_text)
    panel.get_by_role("button", name="See feedback").click()
    expect(panel.get_by_text("Reconsider this choice: School name", exact=True)).to_be_visible()
    expect(panel.get_by_text("Good choice: Below the headline, in large bold text", exact=True)).to_be_visible()

    panel.get_by_role("button", name="Try the other task").click()
    expect(panel.get_by_role("table")).to_contain_text("14")
    expect(panel.get_by_text("In this fictional exercise", exact=False)).to_be_visible()
    pick(panel, "Which time would you recommend based on the votes so far?", "Saturday at 10 a.m.")
    pick(panel, "What limitation would you tell the committee about?", "12 students did not respond, so the recommendation is provisional")
    pick(panel, "How did the task feel?", "Not right now")
    panel.get_by_role("button", name="See feedback").click()
    expect(panel.locator("form")).to_be_visible()
    recommendation = "Ask the students who did not reply."
    panel.get_by_role("textbox", name="What should the committee do before fixing the time? Write one small next step.").fill(recommendation)
    expect(panel.locator(".cs-trial-recommendation")).to_contain_text(recommendation)
    panel.get_by_role("button", name="See feedback").click()
    expect(panel.get_by_text("Good choice: Saturday at 10 a.m.", exact=True)).to_be_visible()
    expect(panel.get_by_text("12 of 40 students did not respond.", exact=False)).to_be_visible()
    expect(panel.get_by_role("link", name="Choose your next step")).to_have_attribute("href", "./guidance.html?lang=en&trial=data")
    comparison = page.locator(".cs-trial-compare")
    expect(comparison.get_by_role("article")).to_have_count(2)
    expect(comparison.get_by_text("How it felt: I would do this again", exact=True)).to_be_visible()
    expect(comparison.get_by_text("How it felt: Not right now", exact=True)).to_be_visible()
    expect(comparison.locator(".cs-trial-recommendation")).to_contain_text(recommendation)
    expect(comparison.locator(".cs-trial-poster-head")).to_have_text("School name")
    expect(comparison.get_by_text(user_text, exact=False)).to_be_visible()
    expect(comparison.locator("b")).to_have_count(0)
    expect(comparison.get_by_text("These exercises do not decide your career.", exact=False)).to_be_visible()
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
    expect(panel.get_by_role("radio", name="School name")).to_be_checked()
    page.once("dialog", lambda dialog: dialog.accept())
    comparison.get_by_role("button", name="Clear both task records").click()
    expect(comparison.get_by_text("Try your first task", exact=False)).to_be_visible()
    page.reload()
    expect(comparison.get_by_role("article")).to_have_count(0)
    expect(page.locator("#mineN")).to_have_text("1")
    assert not errors, errors

    desktop = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme="dark")
    desktop.goto(URL)
    expect(desktop.get_by_role("button", name="Recommend a time")).to_be_visible()
    desktop.get_by_role("button", name="Recommend a time").click()
    expect(desktop.get_by_role("table")).to_be_visible()
    assert desktop.evaluate("document.documentElement.scrollWidth === document.documentElement.clientWidth")
    print("Two trials, targeted suggestions, comparison, safe notes, offline reload, history, and 360/1280px passed.")

    # The account screen is English and the guest path works with Google disabled.
    guest = browser.new_page(viewport={"width": 360, "height": 800}, service_workers="block")
    guest.route("**/api/account", lambda route: route.fulfill(json={"enabled": False, "signedIn": False}))
    google_requests = []
    guest.on("request", lambda req: google_requests.append(req.url) if "accounts.google.com" in req.url else None)
    guest.goto(URL)
    guest.locator("#langSeg button[data-lang='hi']").click()
    guest.get_by_role("link", name="Account", exact=True).click()
    expect(guest.locator("html")).to_have_attribute("lang", "en")
    expect(guest.get_by_role("heading", name="Account", exact=True)).to_be_visible()
    expect(guest.get_by_text("No account is needed.", exact=False)).to_be_visible()
    expect(guest.get_by_role("status")).to_have_text("Google sign-in is not enabled yet. You can still continue without an account.")
    expect(guest.get_by_role("checkbox")).to_have_count(0)
    guest.get_by_role("link", name="Continue without an account", exact=False).click()
    expect(guest.get_by_role("button", name="Design a poster", exact=True)).to_be_visible()
    assert guest.url.endswith("#kaam-aazmao")
    assert not google_requests, google_requests

    # If sign-in becomes enabled, the adult-only pilot is optional and fully English.
    guest.unroute("**/api/account")
    guest.route("**/api/account", lambda route: route.fulfill(json={"enabled": True, "signedIn": False}))
    guest.get_by_role("link", name="Account", exact=True).click()
    expect(guest.get_by_role("status")).to_have_text("Signing in is optional.")
    expect(guest.get_by_role("checkbox", name="I am 18 or older and am using my own Google account.")).to_be_visible()
    expect(guest.get_by_role("button", name="Open Google sign-in")).to_be_disabled()
    expect(guest.get_by_role("link", name="Continue without an account", exact=False)).to_be_visible()
    assert not google_requests, google_requests
    print("English account, all-ages guest path, and optional adult sign-in UI passed.")
