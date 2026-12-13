from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe', headless=True)
    page = browser.new_page(viewport={'width':1100,'height':910}, device_scale_factor=1)
    page.goto(Path('preview/shapes.html').resolve().as_uri())
    page.screenshot(path='preview/shapes.png', full_page=True)
    page.set_viewport_size({'width':1440,'height':1100})
    page.goto('http://localhost:5190/search')
    page.get_by_role('application').wait_for()
    page.screenshot(path='preview/desktop-empty.png',full_page=True)
    print('Rendered shape sheet and desktop search page')
    browser.close()
