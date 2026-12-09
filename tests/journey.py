from playwright.sync_api import expect


def check(p, out, w):
    expect(p.locator("#digits")).to_have_text("22:01:00")
    assert "drawer=clocks" in p.locator("#historyChart").get_attribute("href")
    p.screenshot(path=out / f"{w}.png")
    p.click("#before")
    assert "00:00:59" in p.inner_text("#digits")
    p.click("#convert button")
    expect(p.locator("#answer button")).to_have_count(2)
    p.get_by_text("Samoa skips Friday").click()
    p.click("#convert button")
    assert "skipped" in p.inner_text("#answer")
    p.fill("#find", "Kathmandu")
    p.locator("#matches button").first.click()
    assert "Kathmandu" in p.input_value("#zone")
    p.fill("#year", "1985")
    p.press("#year", "Enter")
    p.locator("#year").blur()
    expect(p.locator("#story")).to_contain_text("15 minutes")
    p.reload()
    expect(p.locator("#story")).to_contain_text("15 minutes")
