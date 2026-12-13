from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
    page=b.new_page(viewport={'width':375,'height':900})
    page.goto('http://localhost:5190/search')
    page.get_by_role('button',name='Add building',exact=True).click()
    panel=page.locator('.workspace-grid > aside').last
    panel.get_by_role('button',name='purple',exact=True).click()
    panel.get_by_role('radio',name='20% sure',exact=True).click()
    item=page.locator('.canvas-element').first
    item.focus()
    for _ in range(35): page.keyboard.press('ArrowRight')
    for _ in range(35): page.keyboard.press('ArrowDown')
    label=page.locator('.canvas-label').bounding_box()
    canvas=page.get_by_role('application').bounding_box()
    assert label['x']+label['width']<=canvas['x']+canvas['width']
    assert label['y']+label['height']<=canvas['y']+canvas['height']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for _ in range(35): page.keyboard.press('Shift+ArrowLeft')
    for _ in range(35): page.keyboard.press('Shift+ArrowUp')
    rect=item.locator('.element-hitbox')
    assert abs(float(rect.get_attribute('width'))-20)<.001
    assert abs(float(rect.get_attribute('height'))-15)<.001
    item.focus(); page.keyboard.press('Escape')
    assert page.locator('.canvas-label').count()==0
    for _ in range(3): page.get_by_role('button',name='Add sky',exact=True).click()
    ids=page.locator('.memory-canvas [id]').evaluate_all('(els)=>els.map(e=>e.id)')
    assert len(ids)==len(set(ids))
    print('Edge checks passed: long tag contained on phone; movement stays bounded; minimum dimensions; Escape; unique gradient IDs.')
    b.close()
