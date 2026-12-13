from playwright.sync_api import sync_playwright
import json

checks=[]
def check(condition, label):
    assert condition, label
    checks.append(label)

def hitbox(el):
    return el.locator('.element-hitbox').evaluate('(r) => ({x:+r.getAttribute("x"), y:+r.getAttribute("y"), w:+r.getAttribute("width"), h:+r.getAttribute("height")})')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1100})
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.goto('http://localhost:5190/search')
    canvas=page.get_by_role('application')
    canvas.wait_for()
    elements=page.locator('.canvas-element')
    # Every palette kind adds and remains accessible.
    for label in ['person','tree','house','building','mountain','water','sky','grass','road','beach','car']:
        page.get_by_role('button',name=f'Add {label}',exact=True).click()
    check(elements.count()==11,'All eleven palette tiles add elements')
    check(page.locator('.resize-handle').count()==4,'Selection has four resize handles')
    check(page.locator('.canvas-label').inner_text().startswith('Car'),'Selection tag names the element')
    page.get_by_role('button',name='Start over',exact=True).click()
    page.get_by_role('button',name='Add person',exact=True).click()
    person=elements.first
    person.focus()
    before=hitbox(person)
    page.keyboard.press('ArrowRight')
    after=hitbox(person)
    check(abs(after['x']-before['x']-10)<.01,'Arrow keys move selected shape')
    page.keyboard.press('Shift+ArrowRight')
    resized=hitbox(person)
    check(abs(resized['w']-after['w']-10)<.01,'Shift and arrows resize selected shape')
    # Real pointer drag, measured in the SVG coordinate system.
    bounds=person.bounding_box()
    page.mouse.move(bounds['x']+bounds['width']/2,bounds['y']+bounds['height']/2)
    page.mouse.down()
    check('is-dragging' in page.locator('.canvas-stage').get_attribute('class'),'Dragging has visible cursor state')
    page.mouse.move(bounds['x']+bounds['width']/2+30,bounds['y']+bounds['height']/2+20,steps=5)
    page.mouse.up()
    moved=hitbox(person)
    check(moved['x']>resized['x'] and moved['y']>resized['y'],'Pointer dragging moves both coordinates')
    for corner,dx,dy in [('se',15,15),('nw',-15,-15),('ne',15,-15),('sw',-15,15)]:
        before=hitbox(person)
        handle=page.locator(f'.resize-{corner}').bounding_box()
        hx=handle['x']+handle['width']/2; hy=handle['y']+handle['height']/2
        page.mouse.move(hx,hy); page.mouse.down(); page.mouse.move(hx+dx,hy+dy,steps=4); page.mouse.up()
        after=hitbox(person)
        check(after['w']>before['w'] and after['h']>before['h'],f'{corner} corner resizes without moving its opposite anchor')
        if 'w' in corner: check(abs(after['x']+after['w']-before['x']-before['w'])<.01,f'{corner} holds right edge')
        else: check(abs(after['x']-before['x'])<.01,f'{corner} holds left edge')
        if 'n' in corner: check(abs(after['y']+after['h']-before['y']-before['h'])<.01,f'{corner} holds bottom edge')
        else: check(abs(after['y']-before['y'])<.01,f'{corner} holds top edge')
    panel=page.locator('.workspace-grid > aside').last
    panel.get_by_role('button',name='red',exact=True).click()
    check('Person · red' in page.locator('.canvas-label').inner_text(),'Colour control updates selected label')
    panel.get_by_role('radio',name='20% sure',exact=True).click()
    check(person.locator('rect[stroke-dasharray]').count()==1,'Low confidence has an explicit dashed outline')
    check(person.locator('g[opacity]').get_attribute('opacity')=='0.52','Confidence preserves existing opacity scale')
    check('unsure' in page.locator('.canvas-label').inner_text(),'Low confidence is also named in the tag')
    page.locator('.drawing-workspace').screenshot(path='preview/selected-unsure.png')
    page.get_by_role('button',name='Remove Person · red',exact=True).click()
    check(elements.count()==0,'On-canvas Remove deletes the selected shape')
    for key in ['Delete','Backspace']:
        page.get_by_role('button',name='Add tree',exact=True).click(); elements.first.focus(); page.keyboard.press(key)
        check(elements.count()==0,f'{key} still deletes')
    # Native HTML drag/drop using Playwright's real mouse movement.
    tile=page.get_by_role('button',name='Add house',exact=True)
    tile.drag_to(canvas,target_position={'x':300,'y':220})
    check(elements.count()==1,'Palette drag/drop adds a shape')
    check('House' in elements.first.get_attribute('aria-label'),'Dragged kind is preserved')
    page.get_by_role('button',name='Load an example memory',exact=True).click()
    check(elements.count()>=1 and 'red' in elements.first.get_attribute('aria-label'),'Load example populates the canvas')
    page.get_by_role('button',name='Search without it',exact=True).wait_for()
    check(True,'Example still produces recovery banner')
    page.get_by_role('button',name='Search without it',exact=True).click()
    check(page.get_by_role('button',name='Colour set aside · use it again',exact=True).count()>0,'Recovery action still sets colour aside')
    page.locator('#describe').fill('a person in red, a tree on the left, a house, mountains and the sea')
    page.get_by_role('button',name='Fill the canvas',exact=True).click()
    check(elements.count()>=4,'Describe in words fills the canvas')
    page.locator('.workspace-grid').screenshot(path='preview/desktop-drawing.png')
    for width in [375,768,1024,1440]:
        page.set_viewport_size({'width':width,'height':1000})
        check(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'No horizontal overflow at {width}px')
        if width==375:
            check(canvas.bounding_box()['width']>=330,'Phone canvas fills available width')
            page.locator('.workspace-grid').screenshot(path='preview/mobile-drawing.png')
    check(not errors,'No runtime page errors')
    # Separate mobile context, real touch events and pointer cancellation.
    mobile=browser.new_context(viewport={'width':375,'height':900},is_mobile=True,has_touch=True,device_scale_factor=1)
    phone=mobile.new_page(); phone.goto('http://localhost:5190/search')
    phone.get_by_role('button',name='Add person',exact=True).tap()
    person=phone.locator('.canvas-element').first
    person.scroll_into_view_if_needed()
    before=hitbox(person); b=person.bounding_box(); x=b['x']+b['width']/2; y=b['y']+b['height']/2
    session=mobile.new_cdp_session(phone)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+20,'y':y+12}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    after=hitbox(person)
    check(after['x']>before['x'],'Touch dragging moves a shape')
    b=person.bounding_box(); x=b['x']+b['width']/2; y=b['y']+b['height']/2
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
    check('is-dragging' not in phone.locator('.canvas-stage').get_attribute('class'),'Touch cancel clears drag state')
    phone.locator('.drawing-workspace').screenshot(path='preview/mobile-selected.png')
    browser.close()
print(json.dumps({'passed':len(checks),'checks':checks},indent=2))

